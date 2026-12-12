import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createEngine, openStore, bindRemote } from './host.mjs';
import { BANK } from './bank.mjs';
import { MANUAL_BANK, gradeMilk } from './manual-bank.mjs';

const config={provider:'demo',model:'test'};
function fixture(t, options={}) {
  const dir=mkdtempSync(join(tmpdir(),'model-checkup-test-')); const calls=[]; let answer=(q)=>q.expected;
  const llm={listProviders:()=>[{id:'demo',name:'Demo'}],listModels:async()=>[{id:'test',name:'Test'}],resolveModelInfo:async()=>({reasoning:{efforts:[{id:'low',name:'Low'}],defaultEffort:'low'}}),resolveCallConfig:async c=>({reasoningEffort:'low',...c}),prepareCall: async c=>({config:c,async *stream(o){
    calls.push(o);const q=[...BANK,...MANUAL_BANK].find(x=>x.prompt===o.messages[0].content[0].text);const result=await answer(q,o,calls.length);
    yield {type:'reasoning-delta',text:'hidden'};
    if(typeof result==='string'){yield {type:'text-delta',index:0,text:result};yield {type:'block-end',index:0,block:{type:'text',text:result}};yield {type:'usage',usage:{inputTokens:4,outputTokens:2}};yield {type:'finish',reason:{kind:'stop'}};}
    else for(const chunk of result)yield chunk;
  }})};
  const engine=createEngine({llm,store:openStore(dir),...options});t.after(async()=>{await engine.close();rmSync(dir,{recursive:true,force:true});});
  let key=0;const go=async(action,b={})=>{const {runId}=await engine.invoke({action,requestId:String(++key),...b});await engine.idle();return (await engine.invoke({action:'state'})).runs.find(x=>x.id===runId);};
  return {engine,calls,dir,go,llm,setAnswer:f=>{answer=f;}};
}
test('真实 SQLite 逐题存储，回退、限流、重试、两次确认分开统计',async t=>{
  const f=fixture(t);const baseline=await f.go('start',{config});assert.equal(baseline.attempts.filter(a=>a.status==='pass').length,8);assert.equal(baseline.comparable,false);
  assert.deepEqual(f.calls[0].messages,[{role:'user',content:[{type:'text',text:BANK[0].prompt}]}]);assert.equal(f.calls[0].tools,undefined);assert.equal(baseline.attempts[0].text,BANK[0].expected);
  await f.engine.invoke({action:'baseline',runId:baseline.id});f.setAnswer(q=>['money','order'].includes(q.id)?'错':q.id==='edge'?[{type:'finish',reason:{kind:'error',failure:{status:429,message:'SECRET=abc'}}}]:q.expected);
  const r=await f.go('retest',{runId:baseline.id});assert.equal(r.comparable,true);assert.equal(r.attempts.filter(a=>a.status==='pass').length,5);assert.equal(r.comparison.filter(c=>c.change==='regressed').length,2);assert.equal(r.attempts.at(-1).finish,'limited');assert.equal(r.attempts.at(-1).usage,null);assert.ok(!JSON.stringify(r).includes('SECRET'));
  await assert.rejects(f.engine.invoke({action:'baseline',runId:r.id}),/有效/);
  const confirm=await f.go('confirm',{runId:r.id,questionIds:['money']});assert.equal(confirm.attempts.length,2);assert.equal(confirm.comparison[0].persistent,true);
  await assert.rejects(f.go('confirm',{runId:r.id,questionIds:['money']}),/已有确认/);
  await assert.rejects(f.go('confirm',{runId:r.id,questionIds:['edge']}),/首次退步/);
  f.setAnswer(q=>q.expected);const retry=await f.go('retry',{runId:r.id,questionIds:['edge']});assert.equal(retry.attempts[0].status,'pass');assert.equal(retry.attempts.length,1);
  const different=await f.go('start',{config:{...config,temperature:1}});assert.equal(different.comparable,false);assert.ok(different.comparison.every(c=>c.change==='unavailable'));
  await f.engine.close();const db=openStore(f.dir);try{assert.equal(db.load().baselineId,baseline.id);assert.equal(db.load().runs[0].id,different.id);}finally{db.close();}
});
test('取消在飞请求，两个同时启动的同一操作只派发一题',async t=>{
  const f=fixture(t);let started;const waiting=new Promise(r=>started=r);
  f.setAnswer((q,o)=>new Promise((_,reject)=>{started();o.signal.addEventListener('abort',()=>reject(o.signal.reason),{once:true});}));
  const b={action:'start',requestId:'same',config};const [a,c]=await Promise.all([f.engine.invoke(b),f.engine.invoke(b)]);assert.deepEqual(a,c);await waiting;
  await assert.rejects(f.engine.invoke({...b,requestId:'different'}),/正在/);await f.engine.invoke({action:'cancel',runId:a.runId});await f.engine.idle();
  assert.equal(f.calls.length,1);const s=await f.engine.invoke({action:'state'});assert.equal(s.activeId,null);assert.equal(s.runs[0].status,'cancelled');assert.equal(s.runs[0].attempts[0].finish,'cancelled');
  assert.deepEqual(await f.engine.invoke(b),a);
});
test('只以同一次确认的两个有效答案形成三票，未完成确认记录保留',async t=>{
  const f=fixture(t);const baseline=await f.go('start',{config});await f.engine.invoke({action:'baseline',runId:baseline.id});f.setAnswer(()=> '错');const source=await f.go('retest',{runId:baseline.id});
  const body={runId:source.id,questionIds:['money']};let n=0;f.setAnswer(()=>++n===1?'错':[]);const partial=await f.go('confirm',body);assert.equal(partial.comparison[0].persistent,false);
  f.setAnswer(q=>q.expected);const complete=await f.go('confirm',body);assert.equal(complete.comparison[0].persistent,false);assert.equal(complete.attempts.filter(a=>a.status==='pass').length,2);
  assert.deepEqual((await f.engine.invoke({action:'state'})).runs.find(r=>r.id===partial.id),partial);await assert.rejects(f.go('confirm',body),/已有确认/);
});
test('revision 增量返回变更记录、基线和 activeId，无效或重启返回全量',async t=>{
  const f=fixture(t);const state=revision=>f.engine.invoke({action:'state',revision});const init=await state();assert.deepEqual(await state(init.revision),{unchanged:true});
  const baseline=await f.go('start',{config});const first=await state(init.revision);assert.equal(first.changes,true);assert.deepEqual(first.runs.map(r=>r.id),[baseline.id]);assert.equal(first.activeId,null);
  await f.engine.invoke({action:'baseline',runId:baseline.id});const meta=await state(first.revision);assert.equal(meta.baselineId,baseline.id);assert.deepEqual(meta.runs,[]);
  let resume;const blocked=new Promise(r=>resume=r);f.setAnswer(async q=>{await blocked;return q.expected;});const {runId}=await f.engine.invoke({action:'retest',requestId:'next',runId:baseline.id});
  const next=await state(meta.revision);assert.equal(next.activeId,runId);assert.equal(next.runs[0].status,'running');resume();await f.engine.idle();const last=await state(next.revision);assert.equal(last.activeId,null);assert.equal(last.runs[0].status,'completed');assert.equal(last.runs.length,1);
  assert.deepEqual(await state(last.revision),{unchanged:true});for(const bad of ['bogus',last.revision.replace(/:[0-9]+$/,':9999999999999999'),false]){const s=await state(bad);assert.equal(s.changes,undefined);assert.equal(s.runs.length,2);}
  await f.engine.close();const revived=createEngine({llm:f.llm,store:openStore(f.dir)});try{const s=await revived.invoke({action:'state',revision:last.revision});assert.equal(s.runs.length,2);assert.equal(s.changes,undefined);assert.notEqual(s.revision,last.revision);}finally{await revived.close();}
});
test('截断、无正文和缺少结束标志不会被判为答错',async t=>{
  const f=fixture(t);f.setAnswer(q=>q.id==='money'?[{type:'text-delta',index:0,text:'部分'},{type:'finish',reason:{kind:'max-tokens'}}]:q.id==='lines'?[]:'');
  const r=await f.go('start',{config});assert.ok(r.attempts.every(a=>a.status==='unavailable'));assert.equal(r.attempts[0].text,'部分');assert.equal(r.attempts[0].finish,'max-tokens');assert.equal(r.attempts[3].finish,'missing');assert.equal(r.attempts[1].finish,'empty');
});
test('重放历史题面；评分版本变化不产生退步判断',async t=>{
  const f=fixture(t);const r=await f.go('start',{config});await f.engine.invoke({action:'baseline',runId:r.id});await f.engine.close();
  const bank=BANK.map((q,i)=>i?q:{...q,version:'2',prompt:'新版提示'});
  const upgraded=createEngine({llm:f.llm,store:openStore(f.dir),bank});
  try {await upgraded.invoke({action:'retest',runId:r.id,requestId:'upgrade'});await upgraded.idle();const replay=(await upgraded.invoke({action:'state'})).runs[0];
    assert.equal(f.calls[8].messages[0].content[0].text,BANK[0].prompt);assert.equal(replay.comparable,false);assert.equal(replay.attempts[0].finish,'unavailable');
    assert.deepEqual((await upgraded.invoke({action:'detail',runId:replay.id})).differences,[{group:'scoring'}]);
  }finally{await upgraded.close();}
});
test('RPC 所有操作都检查调用者身份，非所有者不会触达业务层',async()=>{
  let calls=0;const ctx={};class Service{constructor(context,namespace){this.ctx=context;assert.equal(namespace,'modelCheckup');}}class Err extends Error{constructor(code,message){super(message);this.code=code;}}
  const remote=bindRemote(ctx,{invoke:async b=>{calls++;return b;}},{Remote:()=>{},RemoteError:Err,TypertRemoteService:Service});
  for(const kind of [undefined,'guest']){ctx.invocation={peer:{principal:{kind}}};for(const action of ['catalog','state','detail','exportIndex','start','cancel','baseline','review'])await assert.rejects(remote.invoke({action}),{code:'remote-access/denied'});}
  assert.equal(calls,0);ctx.invocation.peer.principal.kind='owner';assert.deepEqual(await remote.invoke({action:'state'}),{action:'state'});
});
test('崩溃恢复仅标记中断，活跃所有者持锁防止第二宿主接管',async t=>{
  const f=fixture(t); assert.throws(()=>openStore(f.dir),/lock/i);await f.engine.close();
  const db=openStore(f.dir);db.save({id:'crashed',status:'running',attempts:[]});db.close();
  const recovered=createEngine({store:openStore(f.dir),llm:f.llm});try{const state=await recovered.invoke({action:'state'});assert.equal(state.runs[0].status,'interrupted');assert.equal(f.calls.length,0);}finally{await recovered.close();}
});

test('七题人工模式独立运行，牛奶提示不判分，手动评语持久化且不改变自动基线',async t=>{
  const f=fixture(t), baseline=await f.go('start',{config});await f.engine.invoke({action:'baseline',runId:baseline.id});
  f.setAnswer(q=>q.id==='milk'?'48 inches':'原始回答');
  const r=await f.go('start',{config,mode:'manual'});
  assert.equal(r.mode,'manual');assert.equal(r.baselineId,null);assert.equal(r.comparable,false);assert.deepEqual(r.comparison,[]);
  assert.deepEqual(r.questions.map(q=>q.id),['milk','repeat','japan','person','html','svg','map']);
  assert.deepEqual(f.calls.slice(8).map(c=>c.messages[0].content[0].text),r.questions.map(q=>q.prompt));
  assert.ok(r.attempts.every(a=>a.status==='review'));assert.equal(r.attempts[0].autoHint,gradeMilk('48 inches'));assert.ok(r.attempts.slice(1).every(a=>!('autoHint' in a)));
  const review={action:'review',runId:r.id,questionId:'milk',verdict:'fail',note:'供人工核查'};
  const before=await f.engine.invoke({action:'state'});assert.deepEqual(await f.engine.invoke(review),{runId:r.id});
  const delta=await f.engine.invoke({action:'state',revision:before.revision});const a=delta.runs[0].attempts[0];
  assert.equal(delta.runs.length,1);assert.equal(delta.baselineId,baseline.id);assert.equal(a.status,'review');assert.equal(a.review.verdict,'fail');assert.equal(a.review.note,review.note);assert.ok(Number.isSafeInteger(a.review.updatedAt));
  await f.engine.invoke({...review,verdict:'pending',note:''});await f.engine.invoke({...review,verdict:'pass',note:'已复核'});
  await assert.rejects(f.engine.invoke({...review,runId:baseline.id,questionId:'money'}),/人工模式/);
  await assert.rejects(f.engine.invoke({...review,questionId:'unknown'}),/人工模式/);
  await assert.rejects(f.engine.invoke({...review,verdict:'other'}),/结论/);await assert.rejects(f.engine.invoke({...review,note:33}),/备注/);await assert.rejects(f.engine.invoke({...review,note:'a'.repeat(4097)}),/备注/);
  for(const action of ['baseline','retest','retry','confirm'])await assert.rejects(f.go(action,{runId:r.id,questionIds:['milk']}));
  await f.engine.close();const restored=openStore(f.dir);try{const s=restored.load();assert.equal(s.baselineId,baseline.id);const answer=s.runs[0].attempts[0];assert.equal(answer.text,'48 inches');assert.equal(answer.review.verdict,'pass');assert.equal(answer.review.note,'已复核');assert.equal(answer.status,'review');}finally{restored.close();}
});
test('人工模式指定单题、拒绝无效选择与未完成的评审，允许独立重跑',async t=>{
  const f=fixture(t),request={config,mode:'manual'};
  for(const ids of [[],null,['bogus'],['milk','milk'],['map','bad']])await assert.rejects(f.go('start',{...request,questionIds:ids}));assert.equal(f.calls.length,0);
  const payload={...request,questionIds:['map']};f.setAnswer(()=>[{type:'text-delta',index:0,text:'partial'},{type:'finish',reason:{kind:'max-tokens'}}]);
  const failed=await f.go('start',payload);assert.equal(failed.attempts[0].status,'unavailable');await assert.rejects(f.engine.invoke({action:'review',runId:failed.id,questionId:'map',verdict:'pass',note:''}),/已完成/);
  f.setAnswer(()=> '另一次回答');const second=await f.go('start',payload);assert.deepEqual(second.questions.map(q=>q.id),['map']);assert.notEqual(second.id,failed.id);assert.equal(second.attempts[0].status,'review');assert.equal(f.calls.length,2);assert.equal(failed.attempts[0].text,'partial');
});

test('旧库回填后只加载摘要，跨页读取基线和来源，确认记录及导出索引不依赖当前页',async t=>{
  const f=fixture(t);await f.engine.close();
  const db=new DatabaseSync(join(f.dir,'dsh-plugin-model-checkup','history.sqlite'));
  try {
    const put=db.prepare('INSERT INTO runs VALUES (?,?)');
    for(let i=0;i<42;i++){
      const r={id:`r${i}`,requestId:`op${i}`,kind:i===41?'confirm':'start',config,status:'completed',startedAt:1,
        sourceId:i===41?'r1':null,baselineId:i?'r0':null,comparable:!!i,questions:[BANK[0]],
        attempts:Array.from({length:i===41?2:1},()=>({questionId:BANK[0].id,status:'pass',text:'private answer',review:{note:'private note'}}))};
      put.run(r.id,JSON.stringify(r));
    }
    db.exec("INSERT INTO baseline VALUES (1,'r0')");
  } finally {db.close();}
  const store=openStore(f.dir), reads=[];const get=store.get;store.get=id=>{reads.push(id);return get(id);};
  const e=createEngine({store,llm:f.llm});t.after(()=>e.close());
  const page=(page,revision)=>e.invoke({action:'state',page,revision});
  const first=await page(0);assert.equal(first.total,42);assert.equal(first.pages,3);assert.equal(first.runs.length,20);
  assert.equal(first.baseline.id,'r0');assert.equal(first.latest.id,'r41');assert.doesNotMatch(JSON.stringify(first),/private|prompt|expected|requestId/);
  assert.deepEqual(await page(0,first.revision),{unchanged:true});
  const last=await page(2,first.revision);assert.deepEqual(last.runs.map(r=>r.id),['r1','r0']);assert.equal(last.latest.id,'r41');
  for(const n of [-1,0.5,3,'0',null])await assert.rejects(page(n),/页码/);
  const index=await e.invoke({action:'exportIndex'});assert.equal(index.ids.length,42);assert.equal(index.baselineId,'r0');assert.deepEqual(reads,[]);
  const detail=await e.invoke({action:'detail',runId:'r41'});assert.deepEqual(detail.runs.map(r=>r.id),['r41','r0','r1']);
  assert.equal(detail.runs[0].attempts[0].text,'private answer');assert.deepEqual(reads,['r41','r0','r1']);
  assert.deepEqual((await e.invoke({action:'detail',runId:'r1'})).confirmedIds,[BANK[0].id]);
  assert.equal((await e.invoke({action:'detail',runId:'r1',single:true})).run.id,'r1');
  await assert.rejects(e.invoke({action:'detail',runId:'unknown'}),/找不到/);assert.equal(f.calls.length,0);
});

test('比较报告解释请求和解析值、运行漂移；不放松指纹门槛',async t=>{
  const f=fixture(t),base=await f.go('start',{config});await f.engine.invoke({action:'baseline',runId:base.id});
  const r=await f.go('start',{config:{...config,temperature:0,maxTokens:500}});
  const detail=await f.engine.invoke({action:'detail',runId:r.id});
  assert.deepEqual(detail.differences,['requested','config'].flatMap(group=>[
    {group,field:'temperature',before:null,after:0},{group,field:'maxTokens',before:null,after:500}]));
  const prepare=f.llm.prepareCall;f.llm.prepareCall=async c=>prepare({...c,reasoningEffort:'high'});
  const drift=await f.go('retest',{runId:base.id});assert.equal(drift.comparable,false);
  assert.deepEqual((await f.engine.invoke({action:'detail',runId:drift.id})).differences,[{group:'actualDrift'}]);
  assert.ok(drift.comparison.every(x=>x.change==='unavailable'));
});
