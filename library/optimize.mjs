// Select one file, then try the least aggressive existing policy first.
// All writes go through the same locked transaction as manual apply.
import {analyze} from './project.mjs'

function row(report){
 const {drawFps,p95ms,over50ms}=report.after
 return {drawFps,p95ms,over50ms,decision:report.decision,visual:report.visual}
}
export async function optimize(root,opts,trial){
 const {file,url,benchmark='idle',apply}=opts
 const {actions,findings,selection}=await analyze(root,{goal:'lag',file})
 if(actions.length!==1)return {status:actions.length?'choose-file':'no-change',count:actions.length,
  candidates:actions.slice(0,10).map(x=>x.action.path),findings:findings.slice(0,10),
  next:actions.length?'Select one renderer with --file.':'No supported uncapped renderer or adjustable city. Profile draw calls, assets and loading.'}
 const {action}=actions[0]
 const plans=[{action,opts:selection}]
 if(action.kind==='cap-dpr'){
  const balanced=await analyze(root,{goal:'lag blurry',file:action.path})
  const first=balanced.actions[0]?.action
  if(first?.kind!=='cap-dpr'||first.before!==action.before||first.path!==action.path)throw Error('Renderer changed during selection')
  plans.unshift({action:first,opts:balanced.selection})
 }else if(action.kind!=='city-quality'||action.details.to!=='smooth')throw Error('Unsupported optimization')
 const policy=a=>a.details.cap??a.details.to
 const result={status:'preview',path:action.path,route:benchmark,policies:plans.map(p=>policy(p.action)),
  scope:'390x844 DPR 3. Draw intervals and one startup image. Reduced resolution may soften detail.'}
 if(!apply)return {...result,next:'With edit permission repeat with --apply and --url for a trusted animated local page.'}
 const evidence=opts.evidence?(await import('./feedback.mjs')).fromReport:null
 const {local,measure}=await import('./render-check.mjs')
 const {snapshot,visualDelta}=await import('./visual-check.mjs')
 let reference
 const sample=await measure(local(url),benchmark,action.details.from,async page=>{reference=await snapshot(page)})
 const guard=async page=>visualDelta(reference,await snapshot(page))
 result.before={drawFps:sample.drawFps,p95ms:sample.p95ms,over50ms:sample.over50ms}
 result.trials=[]
 for(const plan of plans){
  const attempt={policy:policy(plan.action)}
  result.trials.push(attempt)
  plan.baseline={url:local(url),sample}
  try{
   const applied=await trial('apply',plan,guard)
   attempt.first=row(applied.checks.render)
   const verified=await trial('verify',plan,guard)
   attempt.repeat=row(verified.checks.render)
   if(evidence)result.evidence=evidence(verified,action.kind==='cap-dpr'?'cap-dpr':'smooth')
   return {...result,status:'optimized',kept:attempt.policy,undo:'farshore rollback'}
  }catch(error){
   if(!error.restored||!error.report)throw error
   attempt[attempt.first?'repeat':'first']=row(error.report)
   attempt.restored=true
   if(!error.report.visual?.pass){delete result.evidence;break}
   if(evidence)result.evidence=evidence({performance:error.report},action.kind==='cap-dpr'?'cap-dpr':'smooth')
  }
 }
 return {...result,status:'unchanged',restored:true,next:'Keep original. Inspect draw calls, asset loading and scene stability.'}
}
