window.__ModuleLoader__.load({
  id: 'dsh-plugin-model-checkup',
  factory(require) {
    const React = require('react');
    const { createElement: h, useState, useEffect, useRef } = React;
    const ns = 'dsh-plugin-model-checkup';
    const words = {
      title:['模型体检','Model checkup'], subtitle:['用同一组任务，对比这个渠道前后的表现。','Compare this route on the same tasks over time.'],
      check:['体检','Checkup'], report:['结果','Report'], history:['历史','History'], target:['检测目标','Test target'], provider:['渠道','Provider'], model:['模型','Model'], effort:['推理强度','Reasoning effort'], defaults:['渠道默认','Provider default'], temp:['温度','Temperature'], tokens:['输出上限','Output token limit'], advanced:['更多参数','More settings'], start:['运行 8 题','Run 8 questions'], cost:['预计 8 次模型调用。各题独立，不读取聊天记录。','8 model calls. Each question runs independently, without chat history.'], noProvider:['未发现渠道，请先在 DSH 模型设置中配置。','No provider found. Configure one in DSH model settings.'], noModel:['此渠道未列出模型。','No models listed for this provider.'], loading:['正在读取…','Loading…'], reload:['重新读取','Reload'], active:['当前任务','Active run'], cancel:['取消任务','Cancel run'], view:['查看结果','View report'], none:['还没有体检记录。运行首轮体检后，可将结果设为基线。','No runs yet. Run a checkup, then choose a baseline.'],
      base:['基线','Baseline'], baseline:['设为基线','Set as baseline'], retest:['按基线复测','Retest baseline'], notBase:['尚未建立基线，此次只报告实测结果。','No baseline for this run; reporting observations only.'], different:['条件不同，不作退步判断。','Conditions differ; no regression verdict.'], same:['按相同条件比较','Comparable conditions'], export:['导出历史 JSON','Export history JSON'], exportRun:['导出本次报告','Export report'], local:['运行时间','Started'], kind:['方式','Mode'], completed:['已结束','Finished'], cancelled:['已取消','Cancelled'], interrupted:['已中断','Interrupted'], running:['进行中','Running'], startKind:['初测','Checkup'], retestKind:['基线复测','Retest'], confirmKind:['独立确认','Confirmation'], retryKind:['补测','Retry'],
      planned:['计划调用','Planned calls'], valid:['有效回答','Valid answers'], pass:['通过','Passed'], fail:['答错','Incorrect'], unavailable:['未完成','Incomplete'], pending:['待执行','Pending'], calls:['次调用','calls'], source:['来源记录','Source run'], params:['检测条件','Conditions'], reason:['判定依据','Verdict reason'], finish:['结束原因','Finish reason'], raw:['本轮原回答','Observed answer'], original:['首轮回答','Original answer'], expected:['预期','Expected'], prompt:['题目原文','Prompt'], noText:['（无正文）','(no answer text)'], unknown:['未知','Unknown'], duration:['耗时','Duration'], input:['输入','In'], output:['输出','Out'], stable:['未变化','Unchanged'], regressed:['从通过变为答错','New failure'], improved:['从答错变为通过','Improved'], persistent:['该题疑似持续退步','Repeated regression on this question'], choose:['选择','Select'], confirm:['独立确认','Confirm independently'], retry:['补测未完成题','Retry incomplete'], confirmTip:['每道选中的回退题追加两次确认；每道未完成题可补测一次。原记录保留。','Two extra calls per selected regression; one per selected incomplete question. Originals are preserved.'], waiting:['等待宿主响应…','Waiting for host…'], selectedBase:['当前基线','Current baseline'], baseRule:['所有题都获得有效回答后，才可设为基线。','A baseline requires a valid answer for every question.'], processing:['正在检测','Testing'], hostTask:['关闭页面不会取消任务。','Leaving this page does not cancel the run.'], testAgain:['刷新状态','Refresh status'], attempt:['尝试','Attempt'], requestFailed:['请求失败','Request failed'], latest:['最近一次','Latest run'], done:['已完成调用','Finished calls'], precheck:['请选择渠道和模型。','Select a provider and model.'], incompleteConfirm:['确认次数不足，不作持续退步判断。','Insufficient valid observations for a persistent regression verdict.'], notPersistent:['未达到持续退步判定条件。','Does not meet the repeated regression criterion.'],
    };
    Object.assign(words,{
      previousPage:['上一页','Previous'],nextPage:['下一页','Next'],page:['页码','Page'],totalRuns:['记录数','Runs'],exporting:['正在导出…','Exporting…'],
      requested:['请求参数','Requested'],config:['解析参数','Resolved'],systemPrompt:['系统提示不同','System prompts differ'],questionBank:['题面、预期答案或题库版本不同','Prompts, expected answers or bank versions differ'],scoring:['评分器版本不同','Scorer versions differ'],baselineDrift:['基线运行时的实际参数与解析参数不符','Baseline call configuration drifted'],actualDrift:['本次运行时的实际参数与解析参数不符','Current call configuration drifted'],fingerprintMismatch:['条件指纹不同，旧记录无法定位具体差异','Different fingerprints; exact differences unavailable'],
      diffTitle:['条件差异（基线 → 本次）','Condition differences (baseline → current)'],
      oldHost:['请重启 DSH Web 宿主以启用人工评审。','Restart the DSH Web host to enable manual review.'],autoMode:['自动体检','Automatic checkup'],manualMode:['人工评审','Manual review'],manualBank:['人工题库','Manual question bank'],manualReport:['人工评审报告','Manual review report'],manualStart:['运行所选题目','Run selected questions'],manualHint:['逐题请求，保留原回答。SVG 可直接看图，HTML 动画点击后播放。','Original answers are preserved. SVGs display inline; HTML animations play on click.'],needOne:['请至少选择一道题。','Choose at least one question.'],criteria:['评审说明','Review criteria'],hint:['自动提示（非人工结论）','Automatic hint (not a review verdict)'],reviewNote:['评审备注','Review note'],verdict:['人工结论','Review verdict'],pendingReview:['待评审','Pending review'],approved:['确认通过','Approved'],rejected:['标记问题','Issue found'],saveReview:['保存评审','Save review'],savedReview:['评审已保存','Review saved'],
      milk:['牛奶推理','Milk reasoning'],repeat:['逐字复述','Verbatim recall'],japan:['日本首相','Japanese prime minister'],person:['人物知识','Person identification'],html:['HTML 动画','HTML animation'],svg:['SVG 创作','SVG illustration'],map:['世界海陆地图','World land–water map'],
    });
    const manualIds=['milk','repeat','japan','person','html','svg','map'];
    const verdictKey={pending:'pendingReview',pass:'approved',fail:'rejected'};
    const copy = Object.fromEntries(['zh','en'].map((lang,i)=>[lang,Object.fromEntries(Object.entries(words).map(([key,val])=>[key,val[i]]))]));
    const styles = `.dsh-mc{height:100%;min-width:0;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:calc(20px + var(--dsh-frame-top-clearance,0px)) clamp(14px,4vw,46px) 40px;color:var(--dsw-alias-text-primary);font:inherit}.dsh-mc>div{max-width:1000px;margin:0 auto;display:grid;gap:16px}.dsh-mc h1,.dsh-mc h2,.dsh-mc h3,.dsh-mc p{margin:0}.dsh-mc h1{font-size:clamp(22px,3vw,32px)}.dsh-mc h2{font-size:1.1em}.dsh-mc small,.dsh-mc header p{opacity:.78}.dsh-mc section,.dsh-mc article{min-width:0;border:1px solid var(--dsw-alias-border-l3);border-radius:12px;padding:14px;display:grid;gap:12px}.dsh-mc .row,.dsh-mc nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.dsh-mc .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px}.dsh-mc label{display:grid;gap:4px;min-width:0}.dsh-mc label.pick{display:inline-flex;align-items:center;gap:6px}.dsh-mc :is(input:not([type=checkbox]),select,button,textarea){box-sizing:border-box;max-width:100%;font:inherit;color:inherit;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l3);border-radius:7px;padding:7px 10px}.dsh-mc button,.dsh-mc summary{cursor:pointer}.dsh-mc button:disabled{opacity:.5;cursor:default}.dsh-mc button[aria-pressed=true],.dsh-mc button.primary{font-weight:650;border-color:currentColor}.dsh-mc :focus-visible{outline:2px solid currentColor;outline-offset:2px}.dsh-mc summary{padding:4px 0}.dsh-mc pre{font-size:.9em;white-space:pre-wrap;overflow-wrap:anywhere;max-height:22rem;overflow:auto;margin:4px 0 8px}.dsh-mc .badge{border:1px solid var(--dsw-alias-border-l3);border-radius:5px;padding:2px 6px}.dsh-mc progress{width:min(100%,28rem)}.dsh-mc .entry{overflow-wrap:anywhere}.dsh-mc dl{margin:0;display:flex;flex-wrap:wrap;gap:18px}.dsh-mc dd{font-size:1.25em;font-weight:600;margin:0}.dsh-mc dt{font-size:.85em}.dsh-mc [role=alert]{border-inline-start:3px solid currentColor;padding-inline-start:8px}`;
    const btn = (text, onClick, disabled=false, props={})=>h('button',{type:'button',disabled,onClick,...props},text);
    const badge = s=>h('small',{className:'badge'},s);
    const fullRun = r=>r && ['start','retest'].includes(r.kind);
    const attempts = (r,id)=>(r?.attempts??[]).filter(a=>a.questionId===id);
    const plan = r=>r.questions.length*(r.kind==='confirm'?2:1);
    const valid = a=>['pass','fail'].includes(a.status);
    const baseEligible = r=>fullRun(r)&&r.status==='completed'&&r.questions.every(q=>attempts(r,q.id).some(valid));
    const qs = (r,data)=>r.questions.map(q=>{
      const as=attempts(r,q.id), comp=r.comparison?.find(c=>c.questionId===q.id);
      const confirmed=data.confirmedIds?.includes(q.id) || data.runs.some(x=>x.kind==='confirm'&&x.sourceId===r.id&&x.status!=='running'&&x.comparable&&attempts(x,q.id).filter(valid).length===2);
      const change=r.comparable && comp ? comp.change : null;
      return {q,as,comp,change,canConfirm:r.status!=='running'&&fullRun(r)&&change==='regressed'&&!confirmed,
        canRetry:r.status!=='running'&&fullRun(r)&&!as.some(valid)};
    }).sort((a,b)=>({regressed:0,improved:1,unavailable:2}[a.change]??3)-({regressed:0,improved:1,unavailable:2}[b.change]??3));
    function download(name,payload){ const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})); try {const a=document.createElement('a');a.download=name;a.href=url;a.click();} finally {setTimeout(()=>URL.revokeObjectURL(url),1000);} }
    function exportReport(r,data){const ids=new Set([r.id]); let n;do {n=ids.size; for(const item of data.runs)if(ids.has(item.id))for(const id of [item.baselineId,item.sourceId])if(id)ids.add(id);}while(n!==ids.size);return {schema:1,runId:r.id,runs:data.runs.filter(item=>ids.has(item.id))};}
    const requestId=()=>globalThis.crypto?.randomUUID?.()??Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const message=e=>e?.message||String(e);
    function useRead(call,action,args,enabled=true){
      const key=JSON.stringify([action,args]),[cycle,refresh]=useState(0),[result,set]=useState(null);
      useEffect(()=>{if(!enabled)return;const ctrl=new AbortController();let live=true;
        call({action,...args},ctrl.signal).then(val=>{if(live)set({key,cycle,val});},e=>{if(live)set({key,cycle,error:message(e)});});
        return()=>{live=false;ctrl.abort();};},[call,key,cycle,enabled]);
      return {...(enabled&&result?.key===key&&result.cycle===cycle?result:{}),reload:()=>refresh(x=>x+1)};
    }
    function useSnapshot(call,page){
      const [data,set]=useState(null),[error,err]=useState(''),[cycle,change]=useState(0);
      const cached=useRef(null);
      useEffect(()=>{let live=true,timer;const ctrl=new AbortController();async function poll(){let delay=5000;try{
        const prev=cached.current, val=await call({action:'state',page,...(prev?.revision!=null?{revision:prev.revision}:{})},ctrl.signal);
        if(!live)return;
        if(!val.unchanged){let next=val;if(val.changes){const byId=new Map((prev?.runs??[]).map(r=>[r.id,r]));for(const r of val.runs)byId.set(r.id,r);next={revision:val.revision,activeId:val.activeId,baselineId:val.baselineId,runs:[...byId.values()].sort((a,b)=>b.startedAt-a.startedAt)};}cached.current=next;set(next);}
        err('');delay=cached.current?.activeId?1000:12000;
      }catch(e){if(live)err(message(e));}if(live)timer=setTimeout(poll,delay);}void poll();return()=>{live=false;ctrl.abort();clearTimeout(timer);};},[call,page,cycle]);
      return {data,error,reload:()=>change(n=>n+1)};
    }
    function useReport(call,id,revision){
      const [result,set]=useState(null),[retry,bump]=useState(0);
      useEffect(()=>{
        if(!id)return;
        const ctrl=new AbortController();
        call({action:'detail',runId:id},ctrl.signal).then(value=>{
          if(!ctrl.signal.aborted)set({id,value});
        },e=>{if(!ctrl.signal.aborted)set({id,error:message(e)});});
        return ()=>ctrl.abort();
      },[call,id,revision,retry]);
      return {...(id&&result?.id===id?result:{}),reload:()=>bump(n=>n+1)};
    }
    function Differences({items,t}){
      const keys={reasoningEffort:'effort',temperature:'temp',maxTokens:'tokens'};
      return items?.length?h('div',null,h('strong',null,t('diffTitle')),h('ul',null,...items.map(({group,field,before,after})=>
        h('li',{key:group+field},t(group),field?` · ${t(keys[field]??field)}: ${before??t('defaults')} → ${after??t('defaults')}`:'')))):null;
    }
    function Fields({call,t,start,disabled}){
      const [p,setP]=useState(''),[m,setM]=useState(''),[e,setE]=useState(''),[temp,setTemp]=useState(''),[tokens,setTokens]=useState('');
      const [mode,setMode]=useState('auto'),[chosen,setChosen]=useState(manualIds);
      const manual=mode==='manual';
      const providers=useRead(call,'catalog',{}),plist=providers.val?.providers??[], provider=plist.some(x=>x.id===p)?p:plist[0]?.id??'';
      const models=useRead(call,'models',{provider},!!provider),mlist=models.val?.models??[], model=mlist.some(x=>x.id===m)?m:mlist[0]?.id??'';
      const efforts=useRead(call,'efforts',{provider,model},!!model),elist=efforts.val?.efforts??[],effort=elist.some(x=>x.id===e)?e:'';
      const select=(key,value,opts,onChange,extra)=>h('label',null,t(key),h('select',{value,onChange:ev=>onChange(ev.target.value),disabled:disabled||(!opts.length&&!extra)},extra,...opts.map(x=>h('option',{key:x.id,value:x.id},x.name===x.id||!x.name?x.id:`${x.name} · ${x.id}`))));
      const fail=[providers,models,efforts].find(x=>x.error),manualReady=providers.val?.manualReview===1;
      return h('form',{onSubmit:ev=>{ev.preventDefault();if(disabled||!model||!efforts.val||(manual&&(!manualReady||!chosen.length)))return;start({provider,model,...(effort?{reasoningEffort:effort}:{}),...(temp!==''?{temperature:Number(temp)}:{}),...(tokens!==''?{maxTokens:Number(tokens)}:{})},manual?{mode:'manual',questionIds:manualIds.filter(id=>chosen.includes(id))}:{});}},h('section',null,h('h2',null,t('target')),h('div',{className:'row'},...['auto','manual'].map(k=>btn(t(k+'Mode'),()=>{if(k==='auto'||manualReady)setMode(k);},disabled||(k==='manual'&&!manualReady),{key:k,'aria-pressed':mode===k}))),providers.val&&!manualReady&&h('small',{role:'status'},t('oldHost')),h('div',{className:'grid'},select('provider',provider,plist,v=>{setP(v);setM('');setE('');}),select('model',model,mlist,v=>{setM(v);setE('');}),select('effort',effort,elist,setE,h('option',{key:'default',value:''},t('defaults'),efforts.val?.defaultEffort?' · '+efforts.val.defaultEffort:''))),
        fail?h('p',{role:'alert'},fail.error,' ',btn(t('reload'),fail.reload)):!providers.val||provider&&!models.val||model&&!efforts.val?h('small',{role:'status'},t('loading')):!plist.length||!mlist.length?h('p',null,t(!plist.length?'noProvider':'noModel')):null,
        h('details',null,h('summary',null,t('advanced')),h('div',{className:'grid'},...[[t('temp'),temp,setTemp,{min:0,max:2,step:'any'}],[t('tokens'),tokens,setTokens,{min:1,max:131072,step:1}]].map(([name,v,fn,attrs])=>h('label',{key:name},name,h('input',{type:'number',value:v,placeholder:t('defaults'),disabled,onChange:ev=>fn(ev.target.value),...attrs}))))),manual&&h('fieldset',{disabled},h('legend',null,t('manualBank')),h('div',{className:'row'},...manualIds.map(id=>h('label',{key:id,className:'pick'},h('input',{type:'checkbox',checked:chosen.includes(id),onChange:ev=>{const on=ev.target.checked;setChosen(old=>on?[...new Set([...old,id])]:old.filter(x=>x!==id));}}),t(id))))),h('small',null,manual?(chosen.length?`${chosen.length} ${t('calls')} · ${t('manualHint')}`:t('needOne')):t('cost')),h('div',null,h('button',{className:'primary',type:'submit',disabled:disabled||!model||!efforts.val||(manual&&(!manualReady||!chosen.length))},t(manual?'manualStart':'start')))));
    }
    function Attempt({a,t,label}){const u=a?.usage;return h('div',{className:'entry'},h('strong',null,label),a&&' ',a&&badge(t(a.status)),h('pre',null,a?.text||t('noText')),a&&h('small',null,[`${t('reason')}: ${a.reason||'—'}`,`${t('finish')}: ${a.finish||'—'}`,`${t('duration')}: ${a.durationMs??'—'} ms`,`${t('input')}/${t('output')}: ${u?`${u.inputTokens??'?'}/${u.outputTokens??'?'}`:t('unknown')}`].join(' · ')));}
    Object.assign(copy.zh,{missingMap:'未收到完整的 90×180 海陆矩阵；只返回 Python 脚本不会生成地图预览。',picture:'作品预览',play:'播放 HTML 动画',stop:'关闭预览',source:'查看源码',missingArt:'没有识别到完整作品，可展开原回答核对。'});Object.assign(copy.en,{missingMap:'No complete 90×180 matrix found; a Python script alone does not produce a map preview.',picture:'Preview',play:'Play HTML animation',stop:'Close preview',source:'View source',missingArt:'No complete artwork found. Expand the original answer to inspect it.'});
    function Artwork({id,text,t}){
      const [playing,setPlaying]=useState(false);
      const blocks=[...text.matchAll(/```([^\r\n`]*)\r?\n([\s\S]*?)```/g)].map(m=>({lang:m[1].trim().toLowerCase(),code:m[2]}));
      const svg=s=>s.match(/<svg\b[^>]*>[\s\S]*<\/svg\s*>/i)?.[0];
      let view=null;
      if(id==='map'){
        const matrix=text.match(/(?:^|\n)((?:[01](?:[ \t]*,[ \t]*[01]){179}[ \t]*\r?\n){89}[01](?:[ \t]*,[ \t]*[01]){179}[ \t]*)(?=\r?\n|$)/);
        if(matrix){const rows=matrix[1].trim().split(/\r?\n/),pixels=[];rows.forEach((r,y)=>r.split(',').forEach((v,x)=>{if(v.trim()==='1')pixels.push(`M${x} ${y}h1v1h-1z`);}));view=h('svg',{viewBox:'0 0 180 90',role:'img','aria-label':t('map'),shapeRendering:'crispEdges',style:{width:'100%'}},h('rect',{width:180,height:90,fill:'black'}),h('path',{d:pixels.join(''),fill:'white'}));}else view=h('p',null,t('missingMap'));
      }else if(id==='svg'){
        let drawing=svg(blocks.find(b=>['svg','xml','html',''].includes(b.lang)&&svg(b.code))?.code||text);
        if(drawing){if(!/^<svg\b[^>]*\sxmlns\s*=/i.test(drawing))drawing=drawing.replace(/^<svg\b/i,'<svg xmlns="http://www.w3.org/2000/svg"');view=h('img',{alt:t('svg'),src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawing.toWellFormed()),style:{width:'100%',height:'min(55vh,420px)',objectFit:'contain',background:'white'}});}
      }else{
        const doc=blocks.find(b=>['html','htm',''].includes(b.lang)&&/<(?:html|body|svg|canvas|div|main|style|section)\b/i.test(b.code))?.code??text.match(/(?:<!doctype\s+html[^>]*>\s*)?<html\b[\s\S]*?<\/html\s*>/i)?.[0]??svg(text);
        if(doc){const extra=blocks.map(b=>b.lang==='css'?'<style>'+b.code+'</style>':['js','javascript'].includes(b.lang)?'<script>'+b.code+'</script>':'').join('');const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";view=h('div',null,btn(t(playing?'stop':'play'),()=>setPlaying(!playing)),playing&&h('iframe',{title:t('html'),sandbox:'allow-scripts',referrerPolicy:'no-referrer',srcDoc:`<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="${csp}"><style>body{margin:0;background:white}svg{max-width:100%}</style>`+doc+extra,style:{display:'block',width:'100%',height:'min(60vh,480px)',border:0}}));}
      }
      return h('div',null,h('strong',null,t('picture')),view||h('p',null,t('missingArt')),h('details',null,h('summary',null,t('source')),h('pre',null,text)));
    }
    function ManualQuestion({r,q,t,mutate,locked}){
      const a=attempts(r,q.id)[0],saved=a?.review??{},[draft,edit]=useState(null),[feedback,setFeedback]=useState('');
      const verdict=draft?.verdict??saved.verdict??'pending', note=draft?.note??saved.note??'';
      const change=patch=>{setFeedback('');edit({verdict,note,...patch});};
      return h('article',null,h('h3',null,q.title||t(q.id)),h('details',null,h('summary',null,t('prompt')),h('pre',null,q.prompt)),h('div',null,h('strong',null,t('criteria')),h('pre',null,q.expected)),a?.status==='review'&&['html','svg','map'].includes(q.id)?h(Artwork,{id:q.id,text:a.text,t}):h('div',null,h('strong',null,t('raw')),h('pre',null,a?.text||t('noText'))),
        a?.autoHint&&h('p',null,t('hint'),': ',a.autoHint),a?.status==='review'?h('div',null,badge(t(verdictKey[saved.verdict]||'pendingReview')),h('label',null,t('verdict'),h('select',{disabled:locked,value:verdict,onChange:ev=>change({verdict:ev.target.value})},...Object.entries(verdictKey).map(([v,k])=>h('option',{key:v,value:v},t(k))))),h('label',null,t('reviewNote'),h('textarea',{rows:3,value:note,disabled:locked,onChange:ev=>change({note:ev.target.value})})),btn(t('saveReview'),async()=>{setFeedback('');if(await mutate({action:'review',runId:r.id,questionId:q.id,verdict,note})){setFeedback(t('savedReview'));}},locked),h('small',{role:'status'},feedback)):h('p',null,t(!a&&r.status==='running'?'pending':'unavailable'),a?.reason?' · '+a.reason:''));
    }
    function ManualReport({r,t,mutate,locked,exportData,exporting}){
      return h(React.Fragment,null,h('section',null,h('h2',null,t('manualReport'),' · ',r.config.model),h('small',null,r.config.provider,' · ',new Date(r.startedAt).toLocaleString(),' · ',t(r.status)),h('p',null,t('manualHint')),btn(t('exportRun'),()=>exportData(r),exporting)),...r.questions.map(q=>h(ManualQuestion,{key:q.id,r,q,t,mutate,locked})));
    }
    function Report({r,data,t,mutate,locked,view,exportData,exporting}){
      const [selected,pick]=useState([]);const rows=qs(r,data),base=data.runs.find(x=>x.id===r.baselineId),source=data.runs.find(x=>x.id===r.sourceId);
      const selectIds=field=>rows.filter(x=>x[field]&&selected.includes(x.q.id)).map(x=>x.q.id),confirm=selectIds('canConfirm'),retry=selectIds('canRetry');
      const n=plan(r),passed=r.attempts.filter(x=>x.status==='pass').length,answered=r.attempts.filter(valid).length;
      const metrics=[['planned',n],['valid',answered],['pass',passed],['fail',answered-passed],[r.status==='running'?'pending':'unavailable',r.status==='running'?n-r.attempts.length:n-answered]];if(r.status==='running')metrics.push(['unavailable',r.attempts.filter(a=>!valid(a)).length]);
      return h(React.Fragment,null,h('section',null,h('h2',null,r.config.model,' · ',t(r.kind+'Kind')),h('small',null,r.config.provider,' · ',new Date(r.startedAt).toLocaleString(),' · ',t(r.status)),h('dl',null,...metrics.map(([k,v])=>h('div',{key:k},h('dt',null,t(k)),h('dd',null,v)))),h('p',null,!base?t('notBase'):t(r.comparable?'same':'different')),h(Differences,{items:data.differences,t}),
        h('div',{className:'row'},btn(t('exportRun'),()=>exportData(r),exporting),base&&btn(t('base'),()=>view(base.id)),source&&btn(t('source'),()=>view(source.id)),fullRun(r)&&btn(t(data.baselineId===r.id?'selectedBase':'baseline'),()=>mutate({action:'baseline',runId:r.id}),locked||data.baselineId===r.id||!baseEligible(r),{title:t('baseRule')})),
        h('details',null,h('summary',null,t('params')),h('pre',null,JSON.stringify({requested:r.requested,resolved:r.config},null,2)))),
        rows.some(x=>x.canConfirm||x.canRetry)&&h('section',null,h('p',null,t('confirmTip')),h('div',{className:'row'},btn(`${t('confirm')} · ${confirm.length*2} ${t('calls')}`,()=>mutate({action:'confirm',runId:r.id,questionIds:confirm}),locked||!confirm.length),btn(`${t('retry')} · ${retry.length} ${t('calls')}`,()=>mutate({action:'retry',runId:r.id,questionIds:retry}),locked||!retry.length))),
        ...rows.map(({q,as,change,comp,canConfirm,canRetry})=>h('article',{key:q.id},h('div',{className:'row'},h('h3',null,q.id),badge(q.category),change&&badge(t(change)),!as.length&&badge(t(r.status==='running'?'pending':'unavailable')),(canConfirm||canRetry)&&h('label',{className:'pick'},h('input',{type:'checkbox',checked:selected.includes(q.id),disabled:locked,onChange:ev=>pick(prev=>ev.target.checked?[...new Set([...prev,q.id])]:prev.filter(x=>x!==q.id))}),t('choose'),' ',q.id)),
          !r.comparable&&r.kind==='confirm'?h('small',null,t('different')):comp?.persistent?h('strong',null,t('persistent')):r.kind==='confirm'&&r.status!=='running'?h('small',null,t(as.filter(valid).length===2?'notPersistent':'incompleteConfirm')):null,
          h('details',null,h('summary',null,t('prompt')),h('pre',null,q.prompt)),h('div',null,h('small',null,t('expected')),h('pre',null,typeof q.expected==='string'?q.expected:JSON.stringify(q.expected))),
          h('div',{className:'grid'},base&&h(Attempt,{t,a:attempts(base,q.id)[0],label:t('base')}),r.kind==='confirm'&&source&&h(Attempt,{t,a:attempts(source,q.id)[0],label:t('original')}),...as.map((a,i)=>h(Attempt,{key:i,t,a,label:as.length>1?`${t('attempt')} ${i+1}`:t('raw')}))))));
    }
    function Page({call,t}){
      const [page,setPage]=useState(0),[exporting,setExporting]=useState(false),{data,error,reload}=useSnapshot(call,page),[tab,setTab]=useState('check'),[id,setId]=useState(null),[pending,setPending]=useState(false),[notice,setNotice]=useState('');const gate=useRef(false),intent=useRef(null),alive=useRef(true);
      useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
      const view=id=>{setId(id);setTab('report');};
      async function mutate(body){if(gate.current)return;gate.current=true;setPending(true);setNotice('');const key=JSON.stringify(body);if(!intent.current||intent.current.key!==key)intent.current={key,id:requestId()};try{const res=await call(body.action==='review'?body:{...body,requestId:intent.current.id});intent.current=null;if(!alive.current)return;reload();if(!['cancel','review'].includes(body.action)&&res?.runId)view(res.runId);return true;}catch(e){if(alive.current){setNotice(message(e));reload();}}finally{gate.current=false;if(alive.current)setPending(false);}}
      const paged=data?.page!==undefined,runs=data?.runs??[],latest=paged?data.latest:runs[0];
      const reportId=id??latest?.id, detail=useReport(call,paged&&tab==='report'?reportId:null,data?.revision);
      const reportData=paged?{...detail.value,baselineId:data.baselineId}:data;
      const r=reportData?.runs?.find(x=>x.id===reportId),active=paged?data.active:runs.find(x=>x.id===data?.activeId),base=paged?data.baseline:runs.find(x=>x.id===data?.baselineId),locked=!data||!!error||pending||!!data.activeId;
      async function exportData(selected){
        if(exporting)return;
        setExporting(true);setNotice('');
        try {
          let payload;
          if(!paged)payload=selected?exportReport(selected,data):{schema:1,baselineId:data.baselineId,runs};
          else {
            // Freeze membership before reading one record per RPC. Never export just the visible page.
            const index=selected?{ids:[selected.id]}:await call({action:'exportIndex'});
            const ids=new Set(index.ids),records=[];
            for(const runId of ids){
              if(!alive.current)return;
              const {run}=await call({action:'detail',runId,single:true});records.push(run);
              if(selected)for(const ref of [run.sourceId,run.baselineId])if(ref)ids.add(ref);
            }
            payload={schema:1,...(selected?{runId:selected.id}:{baselineId:index.baselineId}),runs:records};
          }
          if(alive.current)download(selected?'model-checkup-'+selected.id+'.json':'model-checkup-history.json',payload);
        }catch(e){if(alive.current)setNotice(message(e));}finally{if(alive.current)setExporting(false);}
      }
      return h('main',{className:'dsh-mc'},h('style',null,styles),h('div',null,h('header',null,h('h1',null,t('title')),h('p',null,t('subtitle'))),h('nav',{'aria-label':t('title')},...['check','report','history'].map(k=>btn(t(k),()=>setTab(k),false,{key:k,'aria-pressed':tab===k}))),
        (error||notice)&&h('div',{role:'alert'},notice||error,' ',btn(t('testAgain'),reload)),pending&&h('small',{role:'status'},t('waiting')),exporting&&h('small',{role:'status'},t('exporting')),
        active&&h('section',null,h('h2',null,t('active'),' · ',active.config.model),h('div',{role:'status'},t('done'),' ',active.attempts.length,' / ',plan(active),' · ',t('processing'),' ',active.questions[Math.floor(active.attempts.length/(active.kind==='confirm'?2:1))]?.id??'—'),h('progress',{'aria-label':t('done'),value:active.attempts.length,max:plan(active)}),h('small',null,t('hostTask')),h('div',{className:'row'},btn(t('view'),()=>view(active.id)),btn(t('cancel'),()=>mutate({action:'cancel',runId:active.id}),pending))),
        tab==='check'&&h(Fields,{call,t,disabled:locked,start:(config,options)=>mutate({action:'start',config,...options})}),
        tab==='check'&&base&&h('section',null,h('h2',null,t('selectedBase')),h('p',null,base.config.provider,' · ',base.config.model,' · ',new Date(base.startedAt).toLocaleString()),h('div',{className:'row'},btn(`${t('retest')} · ${base.questions.length} ${t('calls')}`,()=>mutate({action:'retest',runId:base.id}),locked),btn(t('view'),()=>view(base.id)))),
        tab==='check'&&latest&&h('div',null,btn(t('latest')+' · '+latest.config.model,()=>view(latest.id))),
        tab==='report'&&(detail.error?h('p',{role:'alert'},detail.error,' ',btn(t('reload'),detail.reload)):r?h(r.mode==='manual'?ManualReport:Report,{key:r.id,r,data:reportData,t,mutate,locked,view,exportData,exporting}):h('p',{role:'status'},t(data&&!reportId?'none':'loading'))),
        tab==='history'&&h('section',null,h('div',{className:'row'},h('h2',null,t('history')),btn(t('export'),()=>exportData(),!runs.length||exporting),btn(t('testAgain'),reload)),
          paged&&data.pages>1&&h('div',{className:'row'},btn(t('previousPage'),()=>setPage(data.page-1),data.page===0||page!==data.page),
            h('small',{role:'status'},page===data.page?`${t('page')} ${page+1} / ${data.pages} · ${t('totalRuns')} ${data.total}`:t('loading')),
            btn(t('nextPage'),()=>setPage(data.page+1),data.page+1>=data.pages||page!==data.page)),
          !runs.length&&h('p',null,t(data?'none':'loading')),...runs.map(item=>h('article',{className:'entry',key:item.id},h('strong',null,item.config.provider,' · ',item.config.model),h('small',null,new Date(item.startedAt).toLocaleString(),' · ',t(item.mode==='manual'?'manualMode':item.kind+'Kind'),' · ',t(item.status)),h('div',{className:'row'},item.id===data.baselineId&&badge(t('selectedBase')),btn(t('view'),()=>view(item.id))))))));
    }
    function Icon({size=18}){return h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('rect',{x:2.5,y:4,width:19,height:16,rx:4}),h('path',{d:'M5 12h3l2-5 3 10 2-5h4'}));}
    return {inject:['slots','locale','connection'],apply(ctx){ctx.effect(()=>ctx.locale.register(ns,copy));const t=ctx.locale.bind(ns);
      const call=async(body,signal)=>{const res=await ctx.connection.rpc.call('/api','modelCheckup/invoke',{args:{body}},signal);if(!res.ok)throw Error(res.error?.message||res.error?.code||t('requestFailed'));return res.value;};
      ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:ns,locale:ns,inject:()=>({call})},Page));ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id:ns,order:42,locale:ns,label:()=>t('title')},Icon));}};
  },
});
