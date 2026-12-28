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
const commands=['diagnose','plan','apply','verify','rollback']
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
async function execute(cmd,opts){
 const db=cmd==='diagnose'?null:load()
 if(cmd==='diagnose'||cmd==='plan'){
  if(cmd==='plan'&&db.plan){delete db.plan;save(db)}
  const {intent,findings,actions,selection,match}=await analyze(root,opts)
  const candidates=actions.map(({action:a})=>({kind:a.kind,path:a.path,...a.details}))
  const result={status:cmd==='diagnose'?'diagnosed':actions.length===1?'planned':actions.length?'choose-file':'no-change',intent,
   findings:findings.slice(0,10),omitted:Math.max(0,findings.length-10),candidates:candidates.slice(0,10),count:actions.length}
  if(opts.goal)result.match=match
  if(cmd==='plan'){
   delete db.plan
   if(actions.length===1){
    const {action}=actions[0]
    db.plan={opts:selection,action}
    if(opts.url){
     const {local,measure}=await import('./library/render-check.mjs')
     const url=local(opts.url)
     db.plan.baseline={url,sample:await measure(url)}
     result.render=db.plan.baseline.sample
    }
    result.id=hash(JSON.stringify(action)).slice(0,16)
   }
   save(db)
  }
  result.next=actions.length>1?'farshore plan --file <relative-path>':actions.length?next(cmd==='plan'?'apply':'plan'):'No automatic edit. Check the goal, file and supported formats.'
  if(cmd==='plan'&&db.plan?.baseline)result.next+=' --url <same-url>'
  if(cmd==='diagnose'&&actions.length===1)result.next=next('plan')+(opts.goal?' --goal <same-goal>':'')+(opts.file?' --file <same-file>':'')
  if(actions.length>1&&opts.goal)result.next+=' --goal <same-goal>'
  if(result.match&&!actions.length){
   const guidance={
    'preserve-quality':'Keep resolution unchanged. Profile draw calls, frame gaps and loading before choosing a fix.',
    stream:'Confirm independently loadable tiles. Supply route, tile size and memory budget to plan_world_streaming.',
    transition:'Compare boundary and approach frame gaps in edge.report() on the same route before editing.',
    align:'Preview alignZones with both entrance markers. Verify actual collisions separately.',
    glb:findings.some(f=>Number.isFinite(f.triangles))?'Inspect mesh hotspots before changing the model.':'Supply a local GLB path to inspect_blender_glb.',
    pair:findings.length?'Check the static pair report and test real collision both ways.':'Provide matching v1 boundary exports.'
   }
   result.next=result.match.question||result.match.scope||guidance[intent]||'Review '+result.match.skill+' for this task. No automatic project edit.'
  }
  return result
 }
 if(cmd==='rollback')return undo(db)
 if(cmd==='verify'){
  const last=db.history.at(-1)
  if(!last)throw Error('Nothing applied')
  const checks=await verify(root,last.action)
  if(opts.url)checks.render=await (await import('./library/render-check.mjs')).compare(last.action,last.baseline,opts.url)
  return {status:'verified',path:last.action.path,checks,undo:next('rollback')}
 }
 if(!db.plan)throw Error('Run farshore plan first')
 const {opts:selection,action:a,baseline}=db.plan
 if(baseline&&!opts.url)throw Error('Repeat --url from plan to check the rendered result')
 if(opts.url&&(!baseline||baseline.url!==(await import('./library/render-check.mjs')).local(opts.url)))throw Error('Expected a plan with this --url')
 if(opts.id&&opts.id!==hash(JSON.stringify(a)).slice(0,16))throw Error('Plan ID mismatch')
 const {actions}=await analyze(root,selection)
 if(actions.length!==1||JSON.stringify(actions[0].action)!==JSON.stringify(a))throw Error('Stale plan. Run farshore plan again.')
 const original=read(root,a.path)
 if(hash(original)!==a.before)throw Error('Stale source')
 return locked(a,async()=>{
  if(db.history.length>=8)db.history.shift()
  db.history.push({action:a,original,baseline});delete db.plan
  save(db)
  replace(a,a.before,actions[0].text)
  try{
   const checks=await verify(root,a)
   if(opts.url)checks.render=await (await import('./library/render-check.mjs')).compare(a,baseline,opts.url)
   return {status:'applied',path:a.path,checks,next:next('verify')+(opts.url?' --url <same-url>':''),undo:next('rollback')}
  }catch(error){
   replace(a,a.after,original)
   db.history.pop();save(db)
   throw Error('Check failed. Restored original. '+error.message)
  }
 })
}
async function main(){
 const {positionals,values}=parseArgs({allowPositionals:true,options:{url:{type:'string'},goal:{type:'string'},file:{type:'string'},id:{type:'string'},help:{type:'boolean'}}})
 if(values.help||!positionals.length)return out({commands,usage:'Inside a project: farshore diagnose | plan [--goal text] [--file relative-path] | apply [--id plan-id] | verify | rollback',scope:'Static by default. Repeat --url http://127.0.0.1:PORT/ on plan, apply and verify for trusted WebGL previews.'})
 const [cmd]=positionals
 if(!commands.includes(cmd)||positionals.length!==1)throw Error('Expected one of '+commands.join(', '))
 if(Object.keys(values).some(k=>k==='url'?!['plan','apply','verify'].includes(cmd):k==='id'?cmd!=='apply':!['plan','diagnose'].includes(cmd)))throw Error('Unexpected option')
 if(values.goal?.length>512||(values.goal!==undefined&&!values.goal.trim())||values.file==='')throw Error('Invalid selection')
 const write=['apply','plan','rollback'].includes(cmd)
 if(cmd!=='diagnose')checkHome(write)
 if(write)writeFileSync(state+'.lock',String(process.pid),{flag:'wx',mode:0o600})
 try{out(await execute(cmd,values))}finally{if(write)unlinkSync(state+'.lock')}
}
main().catch(e=>{out({status:'error',error:e.message});process.exitCode=1})
