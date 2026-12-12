import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { BANK, grade } from './bank.mjs';
import { MANUAL_BANK, gradeMilk } from './manual-bank.mjs';

export const inject = ['llm', 'typertGateway', 'profileContext'];
class InputError extends Error {}
const check = (v, message) => { if (!v) throw new InputError(message); };
const copy = structuredClone;
const full = run => run?.mode !== 'manual' && (run?.kind === 'start' || run?.kind === 'retest');
const valid = a => a?.status === 'pass' || a?.status === 'fail';
const qfirst = (run, id) => run?.attempts.find(a => a.questionId === id);
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
function configOf(input) {
  check(input && typeof input === 'object' && !Array.isArray(input), '需要模型配置');
  const out = {};
  for (const key of ['provider','model','reasoningEffort']) {
    if (key === 'reasoningEffort' && input[key] == null) continue;
    check(typeof input[key] === 'string' && input[key].length > 0 && input[key].length <= 256, '模型或推理配置无效'); out[key] = input[key];
  }
  if (input.temperature != null) { check(Number.isFinite(input.temperature) && input.temperature >= 0 && input.temperature <= 2, 'temperature 无效'); out.temperature = input.temperature; }
  if (input.maxTokens != null) { check(Number.isSafeInteger(input.maxTokens) && input.maxTokens > 0 && input.maxTokens <= 131072, 'maxTokens 无效'); out.maxTokens = input.maxTokens; }
  return out;
}
const scoreVersion = q => `${q.id}@${q.version}`;
const reasons = { interrupted:'宿主已中断', cancelled:'已取消', timeout:'请求超时', 'max-tokens':'输出被截断', error:'模型请求失败', limited:'渠道限流', empty:'无有效正文', missing:'响应缺少结束标记', unavailable:'评分器版本不可用', oversized:'输出超过存储上限', 'tool-calls':'模型返回了工具调用', aborted:'上游已取消' };
function updateComparison(run, base, source) {
  if(run.mode==='manual')return;
  run.comparison = run.questions.map(({id}) => {
    const first = qfirst(run.kind === 'confirm' ? source : run, id), old = qfirst(base,id);
    const votes = run.kind === 'confirm' ? [first, ...run.attempts.filter(a => a.questionId === id)] : [];
    const change = !run.comparable || !valid(first) || !valid(old) ? 'unavailable' : old.status === first.status ? 'stable' : old.status === 'pass' ? 'regressed' : 'improved';
    return {questionId:id, change, persistent:change === 'regressed' && votes.length === 3 && votes.every(valid) && votes.filter(a=>a.status==='fail').length>=2};
  });
}

// Keep only the fields needed for paging, admission and confirmation checks in memory.
function summaryOf(r) {
  const {id,requestId,kind,mode,status,sourceId,baselineId,comparable,config,startedAt,endedAt}=r;
  return {id,requestId,kind,mode,status,sourceId,baselineId,comparable,config,startedAt,endedAt,
    questions:(r.questions??[]).map(({id})=>({id})),
    attempts:r.attempts.map(({questionId,status})=>({questionId,status}))};
}
const publicSummary = r => {if(!r)return null;const {requestId,...rest}=r;return rest;};
const confirmed = (r,sourceId,id) => r.kind==='confirm' && r.sourceId===sourceId && r.status!=='running' && r.comparable && r.attempts.filter(a=>a.questionId===id&&valid(a)).length===2;
function differences(run,base,source) {
  if(!base || run.comparable)return [];
  const out=[];
  for(const group of ['requested','config'])for(const field of ['provider','model','reasoningEffort','temperature','maxTokens']) {
    const before=base[group]?.[field]??null,after=run[group]?.[field]??null;
    if(before!==after)out.push({group,field,before,after});
  }
  if(base.system!==run.system)out.push({group:'systemPrompt'});
  // A subset retry/confirmation is fingerprinted against its full source, not the subset.
  const questions=full(run)?run.questions:source?.questions;
  const bankKey=qs=>hash(qs.map(q=>[q.id,q.prompt,q.expected,q.version]));
  if(questions && bankKey(questions)!==bankKey(base.questions))out.push({group:'questionBank'});
  if(run.scoring && hash(run.scoring)!==hash(base.scoring??base.questions.map(scoreVersion)))out.push({group:'scoring'});
  if(base.configDrift)out.push({group:'baselineDrift'});
  if(run.configDrift)out.push({group:'actualDrift'});
  return out.length?out:[{group:'fingerprintMismatch'}];
}

// Each committed question is a complete SQLite record update. A separate SQLite
// ownership lock is released by the OS on crash, before the next host recovers.
export function openStore(profileDir) {
  const dir=join(profileDir,'dsh-plugin-model-checkup'); mkdirSync(dir,{recursive:true,mode:0o700});
  const lease=new DatabaseSync(join(dir,'host-lock.sqlite')); let db;
  try {
    lease.exec('BEGIN IMMEDIATE'); db=new DatabaseSync(join(dir,'history.sqlite'));
    db.exec('PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF; CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS baseline (singleton INTEGER PRIMARY KEY CHECK(singleton=1), id TEXT NOT NULL);');
    // Keep the original table usable by older bundles. Legacy writes invalidate the side index.
    db.exec(`CREATE TABLE IF NOT EXISTS summaries (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS invalidate_summary AFTER UPDATE ON runs BEGIN DELETE FROM summaries WHERE id=OLD.id; END;
      CREATE TRIGGER IF NOT EXISTS remove_summary AFTER DELETE ON runs BEGIN DELETE FROM summaries WHERE id=OLD.id; END;`);
    const write=db.prepare('INSERT INTO runs(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data');
    const index=db.prepare('INSERT OR REPLACE INTO summaries VALUES (?,?)');
    const get=id=>{const row=db.prepare('SELECT data FROM runs WHERE id=?').get(id);return row && JSON.parse(row.data);};
    const putSummary=r=>index.run(r.id,JSON.stringify(summaryOf(r)));
    const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{fn();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}};
    transaction(()=>{
      const missing=db.prepare('SELECT id FROM runs WHERE id NOT IN (SELECT id FROM summaries)').all();
      for(const {id} of missing)putSummary(get(id));
    });
    return {get,load:({summaries=false}={})=>({
      runs:db.prepare(summaries?'SELECT s.data FROM runs r JOIN summaries s ON r.id=s.id ORDER BY r.rowid DESC':'SELECT data FROM runs ORDER BY rowid DESC').all().map(row=>JSON.parse(row.data)),
      baselineId:db.prepare('SELECT id FROM baseline').get()?.id??null}),
      save:r=>transaction(()=>{write.run(r.id,JSON.stringify(r));putSummary(r);}),
      baseline:id=>db.prepare('INSERT OR REPLACE INTO baseline VALUES (1,?)').run(id),close(){try{db.close();}finally{lease.close();}}};
  } catch(e) {db?.close();lease.close();throw e;}
}

export function createEngine({llm,store,bank=BANK,judge=grade,timeoutMs=120000}) {
  const state=store.load({summaries:true}); let active=null,starting=false,closed=false,storeFault=false;
  const lifetime=new AbortController(), admissions=new Map();
  const find=id=>typeof id==='string'?(active?.run.id===id?active.run:store.get(id)):undefined;
  for(const item of state.runs) if(item.status==='running'){
    const run=find(item.id);run.status='interrupted';run.endedAt=Date.now();store.save(run);Object.assign(item,summaryOf(run));
  }
  const epoch=randomUUID(), changed=new Map(); let revision=0;
  const save=run=>{try{store.save(run);
    const i=state.runs.findIndex(x=>x.id===run.id), summary=summaryOf(run);
    if(i<0)state.runs.unshift(summary);else state.runs[i]=summary;
  }catch(e){storeFault=true;throw e;}finally{changed.set(run.id,++revision);}};
  function pageSnapshot({page,revision:token}) {
    check(Number.isSafeInteger(page)&&page>=0,'页码无效');
    const size=20,total=state.runs.length,pages=Math.max(1,Math.ceil(total/size));
    check(page<pages,'页码超出范围');
    const version=`${epoch}:${page}:${revision}`;
    if(token===version)return {unchanged:true};
    const lookup=id=>publicSummary(state.runs.find(r=>r.id===id));
    return copy({page,pages,total,revision:version,baselineId:state.baselineId,activeId:active?.run.id??null,
      latest:publicSummary(state.runs[0]),baseline:lookup(state.baselineId),active:lookup(active?.run.id),
      runs:state.runs.slice(page*size,(page+1)*size).map(publicSummary)});
  }
  function detail(id,single) {
    const run=find(id);check(run,'找不到运行记录');
    if(single)return {run:copy(run)};
    const base=find(run.baselineId),source=run.sourceId===base?.id?base:find(run.sourceId);
    const runs=[run,...new Set([base,source].filter(Boolean))];
    const confirmedIds=full(run)?run.questions.filter(q=>state.runs.some(x=>confirmed(x,id,q.id))).map(q=>q.id):[];
    return copy({runs,confirmedIds,differences:differences(run,base,source)});
  }
  // Pre-pagination clients still expect full runs and revision deltas.
  function snapshot(token) {
    const prefix=epoch+':', tail=typeof token==='string' && token.startsWith(prefix)?token.slice(prefix.length):'';
    const since=/^(0|[1-9]\d{0,15})$/.test(tail)?Number(tail):-1;
    if(since===revision)return {unchanged:true};
    const meta={baselineId:state.baselineId,activeId:active?.run.id??null,revision:prefix+revision};
    if(since>=0 && since<revision)return {...meta,changes:true,runs:copy(state.runs.filter(r=>(changed.get(r.id)??0)>since).map(r=>find(r.id)))};
    return {...meta,runs:copy(state.runs.map(r=>find(r.id)))};
  }
  async function attempt(run,q,signal) {
    const since=Date.now(), deadline=AbortSignal.timeout(timeoutMs), joined=AbortSignal.any([signal,deadline]);
    let finish='missing',usage=null,actualConfig=null; const blocks=new Map(); let size=0;
    try {
      const p=await llm.prepareCall(run.config,joined); joined.throwIfAborted();
      actualConfig=configOf(p.config);
      if(hash(actualConfig)!==hash(run.config)) {run.comparable=false;run.configDrift=true;}
      const messages=[{role:'user',content:[{type:'text',text:q.prompt}]}];
      for await(const c of p.stream({...p.config,messages,signal:joined})) {
        joined.throwIfAborted();
        if(c.type==='text-delta' || (c.type==='block-end' && c.block?.type==='text')) {
          const old=blocks.get(c.index)||'', t=c.type==='text-delta'?old+c.text:c.block.text;
          size+=t.length-old.length; if(size>65536){finish='oversized';break;} blocks.set(c.index,t);
        } else if(c.type==='usage') usage=Object.fromEntries(['inputTokens','outputTokens','totalTokens','reasoningTokens','cacheReadTokens','cacheWriteTokens'].filter(k=>Number.isFinite(c.usage?.[k])).map(k=>[k,c.usage[k]]));
        else if(c.type==='finish') {finish=c.reason.failure?.status===429?'limited':c.reason.kind;break;}
      }
    } catch(e) {finish=e?.status===429?'limited':'error';}
    if(signal.aborted) finish='cancelled'; else if(deadline.aborted) finish='timeout';
    const text=[...blocks.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('');
    if(finish==='stop'&&!text.trim())finish='empty';
    if(run.mode==='manual' && finish==='stop') return {questionId:q.id,status:'review',reason:'需人工评审',text,finish,usage,actualConfig,durationMs:Date.now()-since,...(q.id==='milk'?{autoHint:gradeMilk(text)}:{})};
    const current=bank.find(x=>x.id===q.id);
    if(finish==='stop' && (!current || scoreVersion(current)!==scoreVersion(q)))finish='unavailable';
    const g=finish==='stop'?judge(q.id,text):null;
    return {questionId:q.id,status:g?(g.pass?'pass':'fail'):'unavailable',reason:g?.reason??reasons[finish]??'未完成',text,finish,usage,actualConfig,durationMs:Date.now()-since};
  }
  async function execute(job) {
    const {run,ctrl}=job, rounds=run.kind==='confirm'?2:1;
    try {
      for(const q of run.questions) for(let i=0;i<rounds;i++) {
        if(ctrl.signal.aborted)break;
        run.attempts.push(await attempt(run,q,ctrl.signal));
        updateComparison(run,job.base,job.source); save(run);
      }
      run.status=ctrl.signal.aborted?(closed?'interrupted':'cancelled'):'completed';
    } catch {run.status='interrupted';}
    finally {run.endedAt=Date.now();try{save(run);}catch{/* fail closed on further writes */} active=null;}
  }
  async function launch(b) {
    check(typeof b.requestId==='string'&&/^[\w-]{1,100}$/.test(b.requestId),'需要有效的操作编号');
    const prior=state.runs.find(r=>r.requestId===b.requestId);
    if(prior) return {runId:prior.id};
    check(!active&&!starting,'已有检测正在启动或运行'); starting=true;
    try {
      const replay=b.action!=='start', source=replay?find(b.runId):null;
      if(replay)check(source && source.status!=='running','找不到已结束的来源运行');
      if(b.action==='retest')check(full(source)&&source.questions.every(q=>valid(qfirst(source,q.id))),'基线必须是完整有效的运行');
      const manual=!replay && b.mode==='manual';
      const base=manual?null:b.action==='retest'?source:find(replay?source.baselineId:state.baselineId);
      const requested=configOf(replay?source.requested:b.config);
      check(llm.listProviders().some(x=>x.id===requested.provider),'渠道不在当前模型目录');
      check((await llm.listModels(requested.provider)).some(x=>x.id===requested.model),'模型不在当前渠道目录');
      const config=configOf(await llm.resolveCallConfig(replay?source.config:requested,lifetime.signal));
      const selectedBank=manual?MANUAL_BANK:bank;
      let questions=copy(replay?source.questions:selectedBank);
      const subsetReplay=b.action==='confirm'||b.action==='retry';
      if(subsetReplay || (manual && b.questionIds!==undefined)) {
        if(subsetReplay)check(full(source),'请选择自动体检的首测或复测记录');
        check(Array.isArray(b.questionIds)&&b.questionIds.length>0&&b.questionIds.length<=questions.length,'请选择有效题目');
        const ids=new Set(b.questionIds); questions=questions.filter(q=>ids.has(q.id));
        check(questions.length===b.questionIds.length,'题号重复或不存在');
      }
      if(subsetReplay) {
        for(const q of questions) {
          if(b.action==='retry')check(!valid(qfirst(source,q.id)),'只能重试未完成题');
          else {
            check(source.comparable && source.comparison.some(c=>c.questionId===q.id&&c.change==='regressed'),'只能确认同条件下首次退步的题');
            check(!state.runs.some(r=>confirmed(r,source.id,q.id)),'该题已有确认记录');
          }
        }
      }
      const snapshot=replay?source.questions:questions;
      const scoring=snapshot.map(q=>scoreVersion(selectedBank.find(x=>x.id===q.id)??{id:q.id,version:null}));
      const fingerprint=hash([requested,config,'',snapshot.map(q=>[q.id,q.prompt,q.expected,q.version]),scoring]);
      check(!closed,'宿主已停止');
      const run={id:randomUUID(),requestId:b.requestId,kind:b.action,...(manual?{mode:'manual'}:{}),status:'running',sourceId:source?.id??null,baselineId:base?.id??null,comparable:!!base&&!base.configDrift&&base.fingerprint===fingerprint,fingerprint,scoring,comparison:[],config,requested,system:'',questions,attempts:[],startedAt:Date.now(),endedAt:null};
      updateComparison(run,base,source);save(run);
      const job=active={run,base,source,ctrl:new AbortController()};job.done=execute(job);return {runId:run.id};
    } finally {starting=false;}
  }
  async function invoke(b) {
    check(!closed,'宿主已停止');check(b&&typeof b==='object'&&!Array.isArray(b),'请求无效');
    if(b.action==='state')return b.page===undefined?snapshot(b.revision):pageSnapshot(b);
    if(b.action==='detail')return detail(b.runId,b.single===true);
    if(b.action==='exportIndex')return {baselineId:state.baselineId,ids:state.runs.map(r=>r.id)};
    if(b.action==='catalog')return {manualReview:1,providers:llm.listProviders().map(({id,name})=>({id,name}))};
    if(b.action==='models'||b.action==='efforts') {
      check(typeof b.provider==='string'&&llm.listProviders().some(p=>p.id===b.provider),'渠道不存在');
      const models=await llm.listModels(b.provider);
      if(b.action==='models')return {models:models.map(({id,name})=>({id,name}))};
      check(models.some(m=>m.id===b.model),'模型不存在');const info=await llm.resolveModelInfo(b.provider,b.model,lifetime.signal);
      return {efforts:(info.reasoning?.efforts??[]).map(({id,name})=>({id,name})),defaultEffort:info.reasoning?.defaultEffort??null};
    }
    if(b.action==='cancel'){check(active?.run.id===b.runId && active,'此运行不在进行中');active.ctrl.abort();return {runId:b.runId};}
    check(!storeFault,'存储写入失败，已暂停创建检测');
    if(b.action==='review') {
      const r=find(b.runId), a=qfirst(r,b.questionId);
      check(r?.mode==='manual' && a?.status==='review','只能评审人工模式中已完成的回答');
      check(['pass','fail','pending'].includes(b.verdict),'无效评审结论');
      check(typeof b.note==='string' && b.note.length<=4096,'评审备注须为不超过 4096 字符的文本');
      a.review={verdict:b.verdict,note:b.note,updatedAt:Date.now()};save(r);return {runId:r.id};
    }
    if(b.action==='baseline') {
      const r=find(b.runId);check(full(r)&&r.status==='completed'&&r.questions.every(q=>valid(qfirst(r,q.id))),'只有全部题获得有效回答才可设为基线');
      if(state.baselineId!==r.id){store.baseline(r.id);state.baselineId=r.id;revision++;}return {runId:r.id};
    }
    check(['start','retest','confirm','retry'].includes(b.action),'未知操作');
    const existing=admissions.get(b.requestId);if(existing)return existing;
    const admission=launch(b); admissions.set(b.requestId,admission);
    try{return await admission;}finally{admissions.delete(b.requestId);}
  }
  return {invoke,idle:async()=>{await active?.done;},async close(){if(closed)return;closed=true;lifetime.abort();active?.ctrl.abort();await active?.done;store.close();}};
}

export function bindRemote(ctx, engine, {Remote, RemoteError, TypertRemoteService}) {
  class ModelCheckup extends TypertRemoteService {
    constructor(context) {
      super(context,'modelCheckup');
      Remote(ModelCheckup.prototype.invoke,{kind:'method',name:'invoke',static:false,private:false,addInitializer:fn=>fn.call(this)});
    }
    async invoke(body) {
      if(this.ctx.invocation?.peer?.principal?.kind!=='owner')throw new RemoteError('remote-access/denied','模型体检仅对当前 profile 所有者开放',{action:'modelCheckup/invoke',reason:'owner-only'});
      try{return await engine.invoke(body);}catch(e){throw new RemoteError('model-checkup/rejected',e instanceof InputError?e.message:'宿主或模型配置不可用，请检查服务状态。',{});}
    }
  }
  return new ModelCheckup(ctx);
}

export async function apply(ctx) {
  const protocol=await import('@deepseek-ai/dsh-typert-protocol');
  const store=openStore(ctx.profileContext.dir);let engine;
  try {engine=createEngine({llm:ctx.llm,store});}catch(e){store.close();throw e;}
  ctx.effect(()=>()=>engine.close());
  bindRemote(ctx,engine,protocol);
}
