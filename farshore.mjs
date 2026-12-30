#!/usr/bin/env node
import {readFileSync,writeFileSync,realpathSync,renameSync,unlinkSync,mkdirSync,lstatSync,existsSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {parseArgs} from 'node:util'
import {analyze,hash,read,verify} from './library/project.mjs'

const root=realpathSync(process.cwd())
const home=join(realpathSync(homedir()),'.farshore-local')
const state=join(home,hash(root)+'.json')
const commands=['diagnose','plan','apply','verify','rollback','optimize','enhance']
const next=action=>'farshore '+action
const out=data=>console.log(JSON.stringify(data))
function atomic(path,text,mode,guard){
 const tmp=path+'.'+randomUUID()+'.tmp'
 writeFileSync(tmp,text,{flag:'wx',mode:0o600})
 try{
  chmodSync(tmp,mode)
  guard?.()
  renameSync(tmp,path)
 }finally{if(existsSync(tmp))unlinkSync(tmp)}
}
function checkHome(create){
 if(!existsSync(home)){
  if(!create)return
  mkdirSync(home,{mode:0o700})
 }
 const s=lstatSync(home)
 if(!s.isDirectory()||realpathSync(home)!==home||(process.getuid&&(s.uid!==process.getuid()||(s.mode&0o077))))throw Error('Expected private ~/.farshore-local')
}
function load(){
 if(!existsSync(state))return {history:[]}
 const s=lstatSync(state)
 if(!s.isFile()||s.nlink!==1||s.size>33554432)throw Error('Invalid local state')
 return JSON.parse(readFileSync(state,'utf8'))
}
function save(data){
 const text=JSON.stringify(data)
 if(Buffer.byteLength(text)>33554432)throw Error('Local state too large')
 atomic(state,text,0o600)
}
function replace(a,expected,text){
 const path=join(root,a.path)
 const unchanged=()=>{
  if(hash(read(root,a.path))!==expected)throw Error('File changed. No overwrite.')
 }
 unchanged()
 atomic(path,text,lstatSync(path).mode&0o777,unchanged)
}
async function locked(a,run){
 if(a.kind!=='city-quality')return run()
 read(root,a.path)
 const lock=join(root,a.path)+'.lock'
 writeFileSync(lock,'',{flag:'wx',mode:0o600})
 try{return await run()}finally{unlinkSync(lock)}
}
async function undo(db){
 const item=db.history.at(-1)
 if(!item)throw Error('No saved change')
 const {action:a,original}=item
 if(hash(original)!==a.before)throw Error('Backup mismatch')
 await locked(a,async()=>{
  if(hash(read(root,a.path))!==a.before)replace(a,a.after,original)
  if(hash(read(root,a.path))!==a.before)throw Error('Restore failed')
  db.history.pop();delete db.plan;save(db)
 })
 return {status:'rolled-back',path:a.path,originalBytes:true,next:next('diagnose')}
}
function planId(action,baseline){
 return hash(JSON.stringify(baseline?.sample.route?{action,baseline}:action)).slice(0,16)
}
function restored(error){
 return Object.assign(Error('Check failed. Restored original. '+error.message),{restored:true,report:error.report})
}
async function execute(cmd,opts,db=cmd==='diagnose'?null:load(),guard){
 if(cmd==='optimize'||cmd==='enhance'){
  const {optimize}=await import('./library/optimize.mjs')
  const history=db.history.slice()
  return optimize(root,{...opts,enhance:cmd==='enhance'},async(phase,plan,check)=>{
   if(phase==='apply')db.plan=plan
   try{return await execute(phase,{url:opts.url},db,check)}
   catch(error){
    if(error.restored&&db.history.length<history.length){db.history=history.slice();save(db)}
    throw error
   }
  })
 }
 if(cmd==='diagnose'||cmd==='plan'){
  if(cmd==='plan'&&db.plan){delete db.plan;save(db)}
  const {intent,findings,actions,selection,match}=await analyze(root,opts)
  const candidates=actions.map(({action:a})=>({kind:a.kind,path:a.path,...a.details}))
  const result={status:cmd==='diagnose'?'diagnosed':actions.length===1?'planned':actions.length?'choose-file':'no-change',intent,
   findings:findings.slice(0,10),omitted:Math.max(0,findings.length-10),candidates:candidates.slice(0,10),count:actions.length}
  if(opts.goal)result.match=match
  if(cmd==='plan'&&!actions.length&&match?.reuse){
   const {reuse,missing,preserve,verification,next,...source}=match
   return {status:'preview',intent:match.mode?'starter':'connect',match:source,reuse,missing,preserve,verification,next}
  }
  if(cmd==='plan'){
   delete db.plan
   if(actions.length===1){
    const {action}=actions[0]
    db.plan={opts:selection,action}
    if(opts.url){
     const {local,measure}=await import('./library/render-check.mjs')
     const url=local(opts.url)
     const eligible=action.kind==='cap-dpr'||(action.kind==='city-quality'&&action.details.to==='smooth')
     if(opts.benchmark&&!eligible)throw Error('Benchmark requires a DPR cap or smooth city plan')
     const route=opts.benchmark||(eligible&&selection.goal==='lag'?'idle':undefined)
     db.plan.baseline={url,sample:await measure(url,route,action.kind==='city-quality'?action.details.from:undefined)}
     if(route)result.policy='Apply and verify restore the original unless repeatable draw performance improves.'
     result.render=db.plan.baseline.sample
    }
    result.id=planId(action,db.plan.baseline)
   }
   save(db)
  }
  result.next=actions.length>1?'farshore plan --file <relative-path>':actions.length?next(cmd==='plan'?'apply':'plan'):'No automatic edit. Check the goal, file and supported formats.'
  if(cmd==='plan'&&db.plan?.baseline)result.next+=' --url <same-url>'
  if(cmd==='diagnose'&&actions.length===1)result.next=next('plan')+(opts.goal?' --goal <same-goal>':'')+(opts.file?' --file <same-file>':'')
  if(cmd==='diagnose'&&actions.length===1&&selection.goal==='lag')result.benchmark='For a trusted animated local preview add --url <loopback-page> to plan, apply and verify. Optional --benchmark walk on plan holds W. No repeatable gain restores the original.'
  if(actions.length>1&&opts.goal)result.next+=' --goal <same-goal>'
  if(result.match&&!actions.length){
   const guidance={
    'preserve-quality':'Keep resolution unchanged. Profile draw calls, frame gaps and loading before choosing a fix.',
    stream:'Confirm independently loadable tiles. For a local XZ array use farshore stream <size> <radius> <tileMiB> <budgetMiB> < route.json. Otherwise use plan_world_streaming.',
    align:'Preview alignZones with both entrance markers. Verify actual collisions separately.',
    glb:findings.length===1&&findings[0].next?findings[0].next:findings.length?'Review individual metadata reports. Confirm timing in the renderer.':'Supply a local GLB path to inspect_blender_glb.',
    pair:findings.length?'Check the static pair report and test real collision both ways.':'Provide matching v1 boundary exports.'
   }
   result.next=result.match.question||result.match.cli||result.match.scope||(intent.startsWith('world:')&&result.match.next)||guidance[intent]||'Review '+result.match.skill+' for this task. No automatic project edit.'
  }
  return result
 }
 if(cmd==='rollback')return undo(db)
 if(cmd==='verify'){
  const last=db.history.at(-1)
  if(!last)throw Error('Nothing applied')
  const checks=await verify(root,last.action)
  if(last.baseline?.sample.route){
   const {local,compare}=await import('./library/render-check.mjs')
   if(!opts.url||local(opts.url)!==last.baseline.url)throw Error('Repeat the same --url to verify performance')
   try{
    checks.render=await compare(last.action,last.baseline,opts.url,guard)
    await verify(root,last.action)
   }catch(error){
    await undo(db)
    throw restored(error)
   }
  }else if(opts.url)checks.render=await (await import('./library/render-check.mjs')).compare(last.action,last.baseline,opts.url,guard)
  return {status:'verified',path:last.action.path,checks,undo:next('rollback')}
 }
 if(!db.plan)throw Error('Run farshore plan first')
 const {opts:selection,action:a,baseline}=db.plan
 if(baseline&&!opts.url)throw Error('Repeat --url from plan to check the rendered result')
 if(opts.url&&(!baseline||baseline.url!==(await import('./library/render-check.mjs')).local(opts.url)))throw Error('Expected a plan with this --url')
 if(opts.id&&opts.id!==planId(a,baseline))throw Error('Plan ID mismatch')
 const {actions}=await analyze(root,selection)
 if(actions.length!==1||JSON.stringify(actions[0].action)!==JSON.stringify(a))throw Error('Stale plan. Run farshore plan again.')
 const original=read(root,a.path)
 if(hash(original)!==a.before)throw Error('Stale source')
 return locked(a,async()=>{
  const oldest=db.history.length>=8?db.history.shift():null
  db.history.push({action:a,original,baseline});delete db.plan
  save(db)
  replace(a,a.before,actions[0].text)
  try{
   const checks=await verify(root,a)
   if(opts.url)checks.render=await (await import('./library/render-check.mjs')).compare(a,baseline,opts.url,guard)
   if(opts.url)await verify(root,a)
   return {status:'applied',path:a.path,checks,next:next('verify')+(opts.url?' --url <same-url>':''),undo:next('rollback')}
  }catch(error){
   replace(a,a.after,original)
   db.history.pop()
   if(oldest)db.history.unshift(oldest)
   save(db)
   throw restored(error)
  }
 })
}
const streamUsage='farshore stream <size> <radius> <tileMiB> <budgetMiB> < route.json'
async function streamRoute(args){
 if(args.length!==4||args.some(v=>!v.trim()||!Number.isFinite(Number(v)))||process.stdin.isTTY)throw Error(streamUsage)
 const [size,radius,tileMiB,budgetMiB]=args.map(Number)
 const {plan}=await import('./streaming/plan.mjs')
 let bytes=0,text=''
 for await(const chunk of process.stdin){
  bytes+=chunk.length
  if(bytes>1048576)throw Error('Route exceeds 1 MiB')
  text+=chunk.toString()
 }
 let route
 try{route=JSON.parse(text)}catch{throw Error('Expected a JSON array of [x,z] pairs on stdin')}
 return plan({size,radius,tileMiB,budgetMiB,route})
}
const compareUsage='farshore compare [--strict] before.json after.json | farshore compare --select before.json candidate.json [...]'
async function compareLogs(files){
 const select=files[0]==='--select'
 const requireReplay=select||files[0]==='--strict'
 if(requireReplay)files=files.slice(1)
 if(files.length<2||files.length>(select?17:2)||new Set(files).size!==files.length||files.some(f=>!f.endsWith('.json')))throw Error(compareUsage)
 function load(file){
  let rows
  try{rows=JSON.parse(read(root,file))}catch{throw Error('Expected local UTF-8 JSON files up to 1 MiB')}
  if(!Array.isArray(rows)||!rows.length||rows.some((row,t)=>row?.t!==t))throw Error('Expected ticks 0 through N in order')
  return rows
 }
 const a=load(files[0]),keys=Object.keys(a[0].facts??{})
 const {compareSchedules}=await import('./library/world-runtime.mjs')
 function compare(file){
  const b=load(file)
  if(a.length!==b.length)throw Error('Unequal replay lengths')
  if(!keys.length||[a,b].some(rows=>rows.some(({facts})=>Object.keys(facts??{}).length!==keys.length)))
   throw Error('Expected a fixed set of named facts')
  return compareSchedules(a.length,t=>a[t],t=>b[t],{requiredFacts:keys,requireEvents:true,requireReplay})
 }
 if(!select){
  const report=compare(files[1])
  if(report.firstMismatch)process.exitCode=2
  return {ticks:a.length,replayChecked:Object.hasOwn(a[0],'input'),...report}
 }
 // Rank only comparable replays. A malformed candidate invalidates the batch.
 let before,selected=null,best=Infinity
 const candidates=files.slice(1).map((file,i)=>{
  let report
  try{report=compare(file)}catch(e){throw Error('Candidate '+(i+1)+': '+e.message)}
  const {after,verdict,firstMismatch}=report
  before=report.before
  if(verdict==='fewer-calls'&&after<best){selected=i+1;best=after}
  return {after,verdict,...(firstMismatch?{firstMismatch}:{})}
 })
 if(selected===null)process.exitCode=2
 return {ticks:a.length,replayChecked:true,before,selected,candidates}
}
async function main(){
 if(process.argv[2]==='compare')return out(await compareLogs(process.argv.slice(3)))
 if(process.argv[2]==='stream')return out(await streamRoute(process.argv.slice(3)))
 if(process.argv[2]==='feedback')return out(await (await import('./library/feedback.mjs')).cli(process.argv.slice(3)))
 const {positionals,values}=parseArgs({allowPositionals:true,options:{evidence:{type:'boolean'},apply:{type:'boolean'},benchmark:{type:'string'},url:{type:'string'},goal:{type:'string'},file:{type:'string'},id:{type:'string'},help:{type:'boolean'}}})
 if(values.help||!positionals.length)return out({commands:[...commands,'stream','compare'],compare:compareUsage,stream:streamUsage,feedback:'farshore feedback learn or recall [frames|stream|gap|crossing] or pipe JSON into save / compare / suggest / draft / validate',usage:'Inside a project: farshore enhance [--file path] [--apply --url local-url] | optimize [--file path] [--apply --url local-url --benchmark idle|walk --evidence] | diagnose [--benchmark crossing --url local-url] | plan [--url local-url --benchmark idle|walk] [--goal text] [--file relative-path] | apply [--id plan-id] | verify | rollback',scope:'Static by default. Repeat --url http://127.0.0.1:PORT/ on plan, apply and verify for trusted WebGL previews. A lag goal with a URL benchmarks idle by default. A failed benchmark restores the original.'})
 const [cmd]=positionals
 if(!commands.includes(cmd)||positionals.length!==1)throw Error('Expected one of '+commands.join(', '))
 if(cmd==='diagnose'&&values.benchmark==='crossing'){
  if(!values.url||Object.keys(values).some(k=>!['url','benchmark'].includes(k)))throw Error('Use diagnose --benchmark crossing --url <trusted local corridor>')
  return out(await (await import('./library/render-check.mjs')).measure(values.url,'crossing'))
 }
 if(cmd==='optimize'||cmd==='enhance'){
  if((values.apply&&!values.url))throw Error('Use --apply only with a trusted --url http://127.0.0.1:PORT/path')
  if((values.evidence&&(!values.apply||cmd==='enhance'))||values.goal!==undefined||values.id!==undefined||(!values.apply&&(values.url!==undefined||values.benchmark!==undefined)))throw Error('Use '+cmd+' [--file path] [--apply --url local-url --benchmark idle|walk]')
 }else if(values.evidence||values.apply||Object.keys(values).some(k=>k==='benchmark'?cmd!=='plan':k==='url'?!['plan','apply','verify'].includes(cmd):k==='id'?cmd!=='apply':!['plan','diagnose'].includes(cmd)))throw Error('Unexpected option')
 if(values.goal?.length>512||(values.goal!==undefined&&!values.goal.trim())||values.file==='')throw Error('Invalid selection')
 if(values.benchmark!==undefined&&(!values.url||!['idle','walk'].includes(values.benchmark)))throw Error('Use --benchmark idle or walk with --url on plan')
 const write=!!values.apply||['apply','plan','rollback'].includes(cmd)||(cmd==='verify'&&!!values.url)
 if(cmd!=='diagnose')checkHome(write)
 if(write)writeFileSync(state+'.lock',String(process.pid),{flag:'wx',mode:0o600})
 try{out(await execute(cmd,values))}finally{if(write)unlinkSync(state+'.lock')}
}
main().catch(e=>{out({status:'error',error:e.message,restored:e.restored,performance:e.report});process.exitCode=1})
