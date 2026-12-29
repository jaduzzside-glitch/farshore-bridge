#!/usr/bin/env node
// Source files are bundled. Goals are never executed, persisted or sent to a service.
import {readFile,realpath,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {initial,tune} from './library/tune.mjs'
import {library,chooseSkill} from './library/index.mjs'
import {starterPlan,base,starters,preference,offer,unsupported,fixExisting,normalizeGoal} from './library/goals.mjs'

export const buildTool={
 name:'farshore_start_3d',
 description:'Build a playable browser open world from a short goal. Walk a town on mobile, explore downtown at night, collect stars, edit an island or walk between two zones in one renderer with boundary frame timings. 오픈월드, 도시 산책, 별 줍기, 섬, 월드 연결. Bundled Three.js, no downloads. Preview returns a task-specific option, limitations and demo before any writes. Set create only for an authorized new project.',
 annotations:{destructiveHint:false,openWorldHint:false},
 inputSchema:{type:'object',required:['goal'],additionalProperties:false,properties:{
   goal:{type:'string',minLength:1,maxLength:512,description:'Short task in the user’s language, omit private details.'},
   mode:{type:'string',enum:Object.keys(starters),description:'Optional semantic match for any language. walk = village, metro = high rises, night = neon streets, collect = pickup game, island = terrain editor, cross = two connected scenes. Omit if unclear.'},
   create:{type:'boolean',default:false,description:'Create a fresh farshore-world folder in the configured project. Never overwrite.'}
 }}
}
const common=['three.module.js','three.core.js','THREE-LICENSE.txt','LICENSE.txt']
const island=['index.html','presets.json','terrain.mjs','camera.mjs','validate.mjs','terrain.LICENSE','camera.LICENSE'].map(x=>'library/'+x)
const portals=['bridge.mjs','library/world-memory.mjs','library/world-runtime.mjs',...['pine','mesa'].flatMap(dir=>['index.html','local.json','farshore.json'].map(x=>dir+'/'+x))]
const city=['solve/quality.mjs','solve/quality.LICENSE','solve/city.mjs','solve/city.LICENSE',...['index.html','play.mjs','view.mjs','GLTFLoader.js','BufferGeometryUtils.js','metro.glb'].map(x=>'city/'+x)]
// The standalone skill compresses its larger assets. Both layouts use
// the same loader and the same fixed file lists above.
async function asset(name){
 const url=new URL('./docs/'+name,import.meta.url)
 try{return await readFile(url)}
 catch(error){
  if(error.code!=='ENOENT')throw error
  const {gunzipSync}=await import('node:zlib')
  return gunzipSync(await readFile(new URL(url.href+'.gz')),{maxOutputLength:8388608})
 }
}
export async function start(root,args){
 if(!args||typeof args.goal!=='string'||!args.goal.trim()||args.goal.length>512||
    ('mode' in args&&(!Object.hasOwn(starters,args.mode)||typeof args.mode!=='string'))||
    Object.keys(args).some(k=>!['goal','mode','create'].includes(k))||('create' in args&&typeof args.create!=='boolean'))throw Error('Expected {goal:string, create?:boolean}')
 if(/\b(?:unity|godot|unreal|roblox|minecraft|2d)\b|유니티|언리얼|고도엔진|웹 제외|플러그인 없이 직접/i.test(args.goal))return {created:false,reason:'These starters target Three.js browser projects.'}
 args={...args,goal:normalizeGoal(args.goal)}
 const result=await library(null,{action:'pick',query:args.goal})
 if(result.status==='clarify'||result.status==='skip')return {created:false,...result}
 if(result.id==='world-memory'||result.id==='world-runtime'||result.api==='worldStream'||result.id==='glb')return {created:false,...result}
 if(!(result.id==='bridge'&&result.diagnose)&&!args.mode&&/(기존|현재|existing|already built|my current)/i.test(args.goal)&&!fixExisting(args.goal)&&!unsupported(args.goal)){
   return {created:false,code:'EXISTING',next:'Inspect the existing project before choosing a targeted change.'}
 }
 const missing=unsupported(args.goal)
 if(missing)return {created:false,code:'UNSUPPORTED',missing,reason:'These starter scenes do not implement that feature.'}
 if(result.id==='bridge'&&result.diagnose)return {created:false,module:'bridge',check:result.diagnose,demo:result.demo,...(result.api?{api:result.api,guide:result.guide}:result.tool?{tool:result.tool,guide:result.guide}:{})}
 if(result.mode!=='cross'&&fixExisting(args.goal))return {created:false,tool:'farshore_library',module:'quality',check:result.diagnose,skill:'threejs-mobile-performance',guide:base+'solve/quality.html'}
 const mode=args.mode||result.mode
 const demo=mode?base+starters[mode][2]:null
 if(!mode)return result.id?{created:false,tool:'farshore_library',module:result.id}:{created:false,question:result.question}
 const editable=mode!=='island'&&mode!=='cross'
 const settings=editable?{...initial(mode),quality:preference(args.goal)||'auto'}:null
 const path=editable?'city/index.html':starters[mode][2]
 const files=[...common,...(mode==='island'?island:mode==='cross'?portals:city)]
 const plan={mode,demo,...(!args.create&&editable?starterPlan(args.goal,mode):{}),...(!args.create?{option:offer(args.goal,mode)}:{}),created:false,folder:'farshore-world',files:files.length+1+Number(editable),
   scope:mode==='island'?'Terrain editor, not a walking game':mode==='cross'?'Two local static zones sharing one renderer. Inspect window.crossingReport(). No remote gameplay sync.':mode==='collect'?'Collect five stars on foot. Fixed collision grid.':'Walking prototype, fixed building footprints. No NPCs or vehicles.'}
 const cli='farshore-start --create --mode '+mode
 if(!root)return {...plan,...(args.create?{code:'NO_ROOT'}:{}),cli,package:base+'start.json'}
 if(!args.create)return {...plan,next:'Use create=true to write the starter.'}
 const dir=join(await realpath(root),plan.folder)
 const bodies=await Promise.all(files.map(async name=>{
   const data=await asset(name)
   return [name,name==='city/index.html'?data.toString().replace(/<a href=.*?<\/a>/g,'').replace('null // STARTER_SETTINGS',`JSON.parse((await (await fetch('../farshore-settings.jsonl',{cache:'no-store'})).text()).trimEnd().split('\\n').at(-1))`):data]
 }))
 try{await mkdir(dir)}catch(e){if(e.code==='EEXIST')return {...plan,code:'EXISTS'};throw e}
 for(const sub of new Set(files.map(dirname)))if(sub!=='.')await mkdir(join(dir,sub))
 for(const [name,data] of bodies)await writeFile(join(dir,name),data,{flag:'wx'})
 if(editable)await writeFile(join(dir,'farshore-settings.jsonl'),JSON.stringify(settings)+'\n',{flag:'wx'})
 await writeFile(join(dir,'index.html'),'<!doctype html><meta charset="utf-8"><title>Farshore</title><meta http-equiv="refresh" content="0;url=./'+path+'"><a href="./'+path+'">Play</a>',{flag:'wx'})
 return {...plan,created:true,...(editable?{tune:'farshore_tune_3d',settings}:{}),run:'cd farshore-world && python3 -m http.server 8000 --bind 127.0.0.1',open:'http://127.0.0.1:8000/',edit:mode==='island'?'library/index.html':mode==='cross'?'pine/index.html':'city/index.html'}
}
export async function runStartCli(entry){
 if(!process.argv[1])return
 const script=await realpath(process.argv[1]).catch(()=>process.argv[1])
 if(entry!==pathToFileURL(script).href)return

 const args=process.argv.slice(2)
 const create=args[0]==='--create'
 if(create)args.shift()
 try{
  if(!create&&args[0]==='--example'){
   if(args.length!==2)throw Error('Expected one world API name')
   const {worldExample}=await import('./library/world-examples.mjs')
   console.log(JSON.stringify(worldExample(args[1])))
   return
  }
  if(!create&&['--match','--try'].includes(args[0])){
   const project=args[1]==='--project'
   const goal=args.slice(project?2:1).join(' ')
   const focus=project?(await import('./library/context.mjs')).localFocus(process.cwd(),goal):undefined
   const match=chooseSkill(goal,focus)
   if(args[0]==='--try'&&match?.example&&match.api){
    const {worldExample}=await import('./library/world-examples.mjs')
    console.log(JSON.stringify({...worldExample(match.api),verify:match.verify}))
    return
   }
   console.log(JSON.stringify(match||{skill:null,next:'Clarify the platform or task. No scoped skill found.'}))
   return
  }
  const request=args[0]==='--mode'?{goal:args[1],mode:args[1],create}:{goal:args.join(' '),create}
  const result=args[0]==='--tune'?await tune(process.cwd(),JSON.parse(args[1]||'{}')):await start(process.cwd(),request)
  console.log(JSON.stringify(result))
  if(create&&!result.created)process.exitCode=1
 }catch(error){
  console.error(error.message)
  process.exitCode=1
 }
}
await runStartCli(import.meta.url)
