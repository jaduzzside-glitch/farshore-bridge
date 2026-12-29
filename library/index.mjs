#!/usr/bin/env node
import {validate} from "./validate.mjs"
import {readFile,realpath,readdir,lstat,mkdir,rename,writeFile,mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {worldPreview,crossingHint,enhanceHint,starterPlan,taskFocus,assetQuestion,base,starterFor,starters,preference,pageTask,normalizeGoal} from './goals.mjs'
import {find,matchSkill} from './find.mjs'
const catalog=JSON.parse(await readFile(new URL('../docs/solve/catalog.json',import.meta.url)))
const verified=['0.179.1','0.180.0','0.181.2','0.188.0']
export const chooseSkill=(goal,focus)=>matchSkill(catalog,goal,focus)
const ids=Object.keys(catalog)
const actions=['pick','tasks','search','inspect','presets','plan','install','undo']
export const tool={name:'farshore_library',description:'Route NPC simulation, world state, replay and selective sync. Stream nearby open world chunks, align Three.js entrances, check map gaps and frame drops during world transitions. Reuse JS modules. Adaptive resolution for lag or blurry graphics, dedupe fetches, concurrency, debounce, TTL, chunks, pathfinding, terrain or camera. Use pick for one fix, search for alternatives. Use farshore_start_3d for a new game.',
 inputSchema:{type:'object',additionalProperties:false,properties:{
 action:{type:'string',enum:actions},query:{type:'string'},offset:{type:'integer',minimum:0},modules:{type:'array',items:{type:'string',enum:ids},uniqueItems:true}}}}
const hash=b=>createHash('sha256').update(b).digest('hex')
const source=name=>readFile(new URL(name,import.meta.url))
async function bundle(id){
 const meta=catalog[id], [code,license,own]=await Promise.all([source(id+'.mjs'),source(id+'.LICENSE'),source('../LICENSE.txt')])
 if(hash(code)!==meta.sha256||hash(license)!==meta.licenseSha256)throw Error('Catalog integrity mismatch: '+id)
 const url=meta.origin?'https://github.com/'+meta.origin.replace(/\/([a-f0-9]{40})\//,'/blob/$1/'):'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/library/'+id+'.mjs'
 const files={[id+'.mjs']:code,'LICENSE.txt':license,...(meta.origin?{'Farshore.LICENSE':own}:{})}
 const receipt={id,url,license:'MIT',three:meta.three?verified:null,sha256:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))}
 files['source.json']=Buffer.from(JSON.stringify(receipt,null,2))
 return files
}
async function status(dir,files){
 try{
  if(!(await lstat(dir)).isDirectory())return 'conflict'
  if((await readdir(dir)).length!==Object.keys(files).length)return 'conflict'
  for(const [key,content] of Object.entries(files)){
    const path=join(dir,key),info=await lstat(path)
    if(!info.isFile()||info.size!==content.length||!(await readFile(path)).equals(content))return 'conflict'
  }
  return 'installed'
 }catch(e){
  if(e.code==='ENOENT'&&e.path===dir)return 'absent'
  return 'conflict'
 }
}
// Keep task selection in goals.mjs. These previews only format the chosen task.
function preview(focus){
 switch(focus){
  case 'enhance': return {id:'quality',...enhanceHint}
  case 'glb': return {id:'glb',skill:'blender-threejs-glb',demo:base+'glb/',guide:base+'.well-known/agent-skills/blender-threejs-glb.zip',diagnose:'Inspect local GLB metadata before editing. Keep the file local. Verify the actual render separately.'}
  case 'stream': return {id:'chunks',api:'worldStream',skill:'threejs-world-streaming',guide:base+'solve/threejs-world-streaming.json',demo:base+'solve/threejs-world-streaming.html',
     diagnose:'Check for independent XZ cells first. Run node scripts/bench.mjs in the standalone skill. Compare 66 vs 180 loads on the example. Profile your own route before editing.'}
  case 'align': return {id:'bridge',api:'alignZones',guide:base+'solve/worlds.json',demo:base+'solve/worlds.html#align-demo',
     diagnose:'Use alignZones(THREE,a,b) from bridge.mjs. Each zone needs {root,gate,proxies}. For different units set unitsPerMeter per unscaled gate (1 for metres, 100 for centimetres). Use a detached incoming Group. +Z points inward. Dry-run first. Recheck collisions after authorized mount.'}
  case 'pair': return {id:'bridge',tool:'farshore_check_3d',guide:base+'solve/worlds.json',demo:base+'#pair',
     diagnose:'For v1 exports only, run farshore-check --pair first.json second.json or use the local browser checker. Verify actual collisions in both directions.'}
  case 'transition': return {id:'bridge',diagnose:crossingHint,demo:base+starters.cross[2],limit:'For other engines instrument the existing loading loop. No automatic install.'}
 }
}

export async function library(root,args={}){
 const {action='search',modules,offset=0}=args
 let {query=''}=args
 if(!Number.isSafeInteger(offset)||offset<0||typeof query!=='string'||query.length>512||!actions.includes(action)||
    Object.keys(args).some(k=>!['action','query','modules','offset'].includes(k)))throw Error('Invalid request')
 if(action==='pick'||action==='search'){
  query=normalizeGoal(query)
  const focus=taskFocus(query)
  if(focus==='asset'){
   const question=assetQuestion(query)
   return action==='pick'?{id:null,nextAction:'clarify',...question}:{matches:[],nextAction:'clarify',...question}
  }
  const task=worldPreview(focus,query)??preview(focus)
  if(task?.status==='skip')return action==='pick'?task:{matches:[],...task}
  if(task?.question)return action==='pick'?{id:null,nextAction:'clarify',...task}:{matches:[],nextAction:'clarify',...task}
  if(task&&(action==='pick'||focus!=='transition')){
   return action==='pick'?task:{matches:[task],nextAction:'pick'}
  }
 }
 if(action==='tasks'){
   const tasks=JSON.parse(await source('../docs/solve/tasks.json'))
   const list=tasks.filter(t=>[t.id,t.title,t.ko].some(s=>s.toLowerCase().includes(query.toLowerCase())))
   return {tasks:list.slice(offset,offset+3),guide:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/CONTRIBUTING.md'}
 }
 if(action==='presets'){
   const list=validate(JSON.parse(await source('../docs/library/presets.json')))
   const matches=list.filter(v=>v.id.includes(query.toLowerCase()))
   return {total:matches.length,presets:matches.slice(0,5)}
 }
 if(action==='pick'){
   const [id]=query.trim()?find(catalog,query,offset):[]
   const mode=starterFor(query,id)
   if(mode==='cross')return {id:'bridge',mode,demo:base+starters.cross[2],tool:'farshore_connect_3d',next:'Check Y-up, scale and CORS. For two v1 exports run farshore-check --pair first.json second.json before integration.',guide:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/AGENTS.md'}
   if(!id)return {id:null,nextAction:query.trim()?'clarify':'search',question:/[가-힣]/.test(query)?'어떤 화면에서 무엇을 할 수 있으면 될까요?':'What should the player or user be able to do?'}
   const r=catalog[id]
   if(id==='city')return {id,mode,...starterPlan(query,mode),demo:base+starters[mode][2],starter:base+'solve/city.zip',
     run:'cd farshore-city && python3 -m http.server 8000 --bind 127.0.0.1',
     open:'http://127.0.0.1:8000/?mode='+mode,
     ...(/blender|블렌더|glb/i.test(query)?{blender:base+'solve/farshore-blender.zip',guide:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/BLENDER.md'}:{}),
     limit:r.limit,proof:base+'solve/city.json'}
   if(id==='quality'&&pageTask(query))return {id,diagnose:"import {measurePage} from 'farshore-web-bridge/quality'; const gaps=await measurePage()",limit:'Repeat the same interaction for 3s. Callback gaps do not identify the cause. No renderer changes.',proof:base+'solve/quality.json'}
   if(id==='quality')return {id,diagnose:"import {probe} from 'farshore-web-bridge/quality'; const report=await probe(renderer)",profile:preference(query)||'auto',use:"import {quality} from 'farshore-web-bridge/quality'; "+r.usage.replace("'auto'","'"+(preference(query)||'auto')+"'"),limit:r.limit,proof:base+'solve/quality.json',tune:'farshore_tune_3d for generated cities'}
   return {id,...(mode?{mode,demo:base+starters[mode][2]}:{}),requires:r.three?'Three.js '+verified.join('/'):'JS',
     use:"import {"+id+"} from 'farshore-web-bridge/"+id+"'; "+r.usage,
     limit:r.limit,proof:'https://jaduzzside-glitch.github.io/farshore-bridge/solve/'+id+'.json'}
 }
 if(action==='search'){
   const hits=find(catalog,query,offset)
   if(starterFor(query,hits[0])==='cross')return {matches:[],nextAction:'pick',tool:'farshore_connect_3d',demo:base+starters.cross[2]}
   return {...(!hits.length?{nextAction:'tasks',suggest:'https://github.com/jaduzzside-glitch/farshore-bridge/issues/new?template=solution.yml'}:{}),matches:hits.slice(0,4).map(id=>({id,task:/[가-힣]/.test(query)?catalog[id].ko:catalog[id].en,requires:catalog[id].three?'three':'JS'})),...(hits.length>4?{next:offset+4}:{})}
 }
 if(!Array.isArray(modules)||!modules.length||modules.some(id=>!ids.includes(id)))throw Error('Choose module IDs from search')
 if(action==='inspect')return {items:[...new Set(modules)].map(id=>{
   const {usage,limit,bytes,license,three}=catalog[id]
   return {id,usage,limit,bytes,license,...(three?{verified}:{})}
 })}
 if(!root)throw Error('Configure FARSHORE_PROJECT or run the CLI in your game folder')
 root=await realpath(root)
 let three=null
 const needsThree=modules.some(id=>catalog[id].three)
 if(needsThree)try{const pkg=JSON.parse(await readFile(join(root,'node_modules/three/package.json'),'utf8'));if(pkg.name==='three')three=pkg.version}catch{ /* Unknown version must not pass. */ }
 const tasks=[]
 for(const id of new Set(modules)){
   const files=await bundle(id),dir=join(root,'farshore-'+id)
   tasks.push({id,dir,files,state:await status(dir,files)})
 }
 const states=()=>Object.fromEntries(tasks.map(t=>[t.id,t.state]))
 if(action!=='undo'&&needsThree&&!verified.includes(three))return {ok:false,code:'ENGINE',three,verified,state:states()}
 if(tasks.some(t=>t.state==='conflict'))return {ok:false,code:'LOCAL_CHANGES',state:states()}
 const changed=[]
 try{
  for(const t of tasks){
   if(action==='install'&&t.state==='absent'){
    await mkdir(t.dir)
    changed.push(t)
    for(const [name,bytes] of Object.entries(t.files))await writeFile(join(t.dir,name),bytes,{flag:'wx'})
    if(await status(t.dir,t.files)!=='installed')throw Error('Verification failed')
    t.state='installed'
   }else if(action==='undo'&&t.state==='installed'){
    await preserve(t,root)
    changed.push(t)
    t.state='archived'
   }
  }
 }catch(error){
  for(const t of changed.reverse()){
    if(action==='install')await preserve(t,root)
    else if(await status(t.dir,t.files)==='absent')await rename(t.archive,t.dir)
  }
  throw error
 }
 return {ok:true,three,state:states(),...(action==='undo'?{archives:changed.map(t=>t.archive.slice(root.length+1))}:
 {use:tasks.map(({id})=>"import {"+id+"} from './farshore-"+id+"/"+id+".mjs'; "+catalog[id].usage)})}
}
async function preserve(t,root){
 const parent=await mkdtemp(join(root,'.farshore-backup-'))
 t.archive=join(parent,t.id)
 await rename(t.dir,t.archive)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(await realpath(process.argv[1]).catch(()=>process.argv[1])).href){
 const [, ,action='search',...args]=process.argv
 let offset=0
 if(args[0]==='--offset'){args.shift();offset=Number(args.shift())}
 try{
  const result=await library(process.cwd(),['pick','tasks','search','presets'].includes(action)?{action,offset,query:args.join(' ')}:{action,modules:args})
  console.log(JSON.stringify(result))
  if(result.ok===false)process.exitCode=1
 }catch(e){console.error(e.message);process.exitCode=1}
}
