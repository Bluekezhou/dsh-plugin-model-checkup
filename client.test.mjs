import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// No React dependency in the installable bundle: exercise its actual loader,
// slot registrations, rendered controls and handlers against a deterministic hook host.
const source = readFileSync(new URL('./client.js',import.meta.url),'utf8');
const q=(id)=>({id,category:'推理',prompt:'检查 '+id,expected:'正确',version:1});
const a=(id,status)=>({questionId:id,status,reason:status,text:`回答:${id}:${status}`,usage:null,finish:'stop',durationMs:10});
const run=(id,statuses,extra={})=>({id,kind:'start',status:'completed',questions:Object.keys(statuses).map(q),attempts:Object.entries(statuses).map(([id,s])=>a(id,s)),config:{provider:'p',model:'m'},startedAt:Date.now(),comparison:[],comparable:false,...extra});
function setup(initial,overrides={}){
 let slot,tree,dirty=true,frame,ptr=0,queue=[],mounted=new Map(),seen,words;const calls=[],timers=new Map();let tid=0; const slots=[];
 const fragment=Symbol('fragment'),hooks={Fragment:fragment,createElement:(type,props,...children)=>({type,props:props??{},children}),useRef(v){const i=ptr++;return frame[i]??=( {current:v} );},useState(v){const i=ptr++,f=frame;if(!(i in f))f[i]=v;return [f[i],x=>{const next=typeof x==='function'?x(f[i]):x;if(!Object.is(next,f[i])){f[i]=next;dirty=true;}}];},useEffect(cb,deps){const i=ptr++,f=frame;if(f[i]&&deps.every((v,k)=>Object.is(f[i].deps[k],v)))return;const old=f[i];f[i]={deps};queue.push(()=>{old?.stop?.();f[i].stop=cb();});}};
 function render(el,path='page'){
   if(el==null||typeof el==='boolean')return null;if(typeof el!=='object')return String(el);if(Array.isArray(el))return el.map((v,i)=>render(v,path+'.'+i));if(el.type===fragment)return render(el.children,path+'.frag');
   if(typeof el.type==='function'){path+=':'+el.type.name+':'+(el.props.key??'');seen.add(path);if(!mounted.has(path))mounted.set(path,[]);frame=mounted.get(path);ptr=0;return render(el.type(el.props),path+'.child');}
   return {...el,children:render(el.children,path+'.children')};
 }
 const c={window:{__ModuleLoader__:{load(def){slot=def.factory(()=>hooks);}}},crypto:webcrypto,AbortController,clearTimeout:id=>timers.delete(id),setTimeout:(fn)=>{const id=++tid;timers.set(id,fn);return id;}};
 vm.runInNewContext(source,c);const t=k=>words.zh[k]??k;
 const data=structuredClone(initial),rpc={async call(path,method,{args:{body}},signal){assert.equal(path,'/api');assert.equal(method,'modelCheckup/invoke');calls.push(structuredClone(body));if(overrides[body.action])return overrides[body.action](body,data,signal);return {ok:true,value:structuredClone(({state:data,catalog:{providers:[{id:'p',name:'Provider'}]},models:{models:[{id:'m',name:'Model'}]},efforts:{efforts:[{id:'high',name:'High'}]}})[body.action]??{runId:body.runId??'first'})};}};
 slot.apply({effect:f=>f(),locale:{register(_,s){words=s;},bind:()=>t},connection:{rpc},slots:{inject:(_,fn)=>fn(),register:(spec,view)=>slots.push({spec,view})}});
 const panel=slots.find(x=>x.spec.name==='main'),props={...panel.spec.inject(),t};
 async function flush(){for(let k=0;k<32;k++){if(dirty){dirty=false;seen=new Set();tree=render(hooks.createElement(panel.view,props));for(const [key,f] of mounted)if(!seen.has(key)){for(const v of f)v?.stop?.();mounted.delete(key);}const q=queue;queue=[];q.forEach(fn=>fn());}await new Promise(resolve=>setImmediate(resolve));if(!dirty)return;}throw Error('render did not settle');}
 const nodes=(node=tree)=>node==null||typeof node!=='object'?[]:Array.isArray(node)?node.flatMap(v=>nodes(v)):[node,...nodes(node.children)];
 const text=(node=tree)=>node==null?'':typeof node==='string'?node:Array.isArray(node)?node.map(text).join(''):text(node.children);
 const find=(type,label)=>nodes().find(n=>n.type===type&&text(n)===label);
 const click=async(label)=>{const n=find('button',label);assert.ok(n,label);assert.ok(!n.props.disabled,label);n.props.onClick();await flush();};
 return {get tree(){return tree;},slots,calls,data,flush,find,text,nodes,click,close(){for(const f of mounted.values())for(const hook of f)hook?.stop?.();assert.equal(timers.size,0);}};
}
const empty={runs:[],baselineId:null,activeId:null};
test('state revisions retain unchanged snapshots, merge by id, sort, and reset on full response',async()=>{
 const old=run('old',{edge:'pass'},{startedAt:1}),next=run('next',{edge:'fail'},{startedAt:2}),rev=[];
 const responses=[{...empty,runs:[old],revision:'a'},{unchanged:true},{changes:true,runs:[next,{...old,status:'cancelled'}],activeId:null,baselineId:'next',revision:'b'},{...empty,revision:'new-epoch'}];
 const h=setup(empty,{state:async b=>{rev.push(b.revision);return {ok:true,value:responses.shift()};}});await h.flush();await h.click('历史');await h.click('刷新状态');assert.equal(h.nodes().filter(x=>x.type==='article').length,1);await h.click('刷新状态');const articles=h.nodes().filter(x=>x.type==='article');assert.equal(articles.length,2);assert.ok(h.text(articles[0]).includes('当前基线'));assert.ok(h.text(articles[1]).includes('已取消'));await h.click('刷新状态');assert.equal(h.nodes().filter(x=>x.type==='article').length,0);assert.deepEqual(rev,[undefined,'a','a','b']);h.close();
});
test('incomplete or incomparable confirmations do not block another two-call confirmation',async()=>{
 for(const [comparable,statuses,blocked] of [[true,['pass','unavailable'],false],[false,['fail','fail'],false],[true,['fail','pass'],true]]){
  const base=run('base',{edge:'pass'}),src=run('src',{edge:'fail'},{baselineId:'base',comparable:true,comparison:[{questionId:'edge',change:'regressed'}]}),confirm=run('c',{edge:'fail'},{kind:'confirm',sourceId:'src',baselineId:'base',comparable,attempts:statuses.map(s=>a('edge',s))});
  const h=setup({runs:[src,confirm,base],baselineId:'base',activeId:null});await h.flush();await h.click('结果');const checkbox=h.nodes().find(x=>x.type==='input'&&x.props.type==='checkbox');assert.equal(!checkbox,blocked);if(checkbox){checkbox.props.onChange({target:{checked:true}});await h.flush();assert.ok(!h.find('button','独立确认 · 2 次调用').props.disabled);}h.close();
 }
});
test('paired global slots, model cascade, explicit submit and idempotent retry after a lost response',async()=>{
 const h=setup(empty,{start:async(body,data)=>{if(!data.runs.length){data.runs.push(run('first',{money:'pass'}));return {ok:false,error:{message:'上次响应丢失'}};}return {ok:true,value:{runId:'first'}};}});await h.flush();assert.deepEqual(h.slots.map(x=>[x.spec.name,x.spec.id??x.spec.key]),[['main','dsh-plugin-model-checkup'],['sidebar.panellist','dsh-plugin-model-checkup']]);assert.equal(h.calls.filter(x=>x.action==='start').length,0);assert.ok(h.find('button','运行 8 题'));const submit=()=>h.nodes().find(x=>x.type==='form').props.onSubmit({preventDefault(){}});submit();submit();await h.flush();assert.ok(h.text().includes('上次响应丢失'));submit();await h.flush();const starts=h.calls.filter(x=>x.action==='start');assert.equal(starts.length,2);assert.equal(starts[0].requestId,starts[1].requestId);assert.deepEqual(starts[0].config,{provider:'p',model:'m'});assert.ok(h.find('button','设为基线'));h.close();
});
test('recover an active run, show progress, explicitly cancel and preserve unavailable status',async()=>{
 const current=run('live',{money:'pass',edge:'pass'},{status:'running'});current.attempts.pop();const h=setup({runs:[current],baselineId:null,activeId:'live'},{cancel:async(body,data)=>{data.activeId=null;data.runs[0].status='cancelled';return {ok:true,value:{runId:'live'}};}});await h.flush();assert.equal(h.nodes().find(x=>x.type==='progress').props.value,1);assert.ok(h.find('button','运行 8 题').props.disabled);await h.click('取消任务');await h.click('结果');assert.ok(h.text().includes('已取消'));assert.ok(h.find('button','设为基线').props.disabled);h.close();
});
test('regressions first; confirmation and incomplete retry use separate explicit budgets',async()=>{
 const base=run('base',{money:'pass',edge:'pass',trace:'pass'});const sample=run('run',{money:'pass',edge:'fail',trace:'unavailable'},{kind:'retest',baselineId:'base',sourceId:'base',comparable:true,comparison:[{questionId:'edge',change:'regressed'},{questionId:'trace',change:'unavailable'},{questionId:'money',change:'stable'}]});
 const h=setup({runs:[sample,base],baselineId:'base',activeId:null});await h.flush();await h.click('结果');assert.equal(h.nodes().find(x=>x.type==='h3').children[0],'edge');assert.ok(h.text().includes('回答:edge:pass'));assert.ok(h.text().includes('回答:edge:fail'));assert.ok(h.text().includes('未知'));const boxes=h.nodes().filter(x=>x.type==='input'&&x.props.type==='checkbox');boxes.forEach(n=>n.props.onChange({target:{checked:true}}));await h.flush();assert.ok(!h.find('button','独立确认 · 2 次调用').props.disabled);await h.click('补测未完成题 · 1 次调用');assert.deepEqual(h.calls.find(x=>x.action==='retry').questionIds,['trace']);await h.click('独立确认 · 2 次调用');assert.deepEqual(h.calls.find(x=>x.action==='confirm').questionIds,['edge']);h.close();
});
test('incomparable configuration never offers regression confirmation',async()=>{
 const base=run('base',{edge:'pass'}),sample=run('run',{edge:'fail'},{baselineId:'base',comparison:[{questionId:'edge',change:'regressed'}]});const h=setup({runs:[sample,base],baselineId:'base',activeId:null});await h.flush();await h.click('结果');assert.ok(h.text().includes('条件不同'));assert.equal(h.find('button','独立确认 · 0 次调用'),undefined);h.close();
});
