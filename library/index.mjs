#!/usr/bin/env node
import {validate} from "./validate.mjs"
import {readFile,realpath,readdir,lstat,mkdir,rename,writeFile,mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const catalog={
 terrain:{tags:'terrain island mountain 지형 산 섬 높이',origin:'IceCreamYou/THREE.Terrain/cea97f08bd2bd259966d831a24bf52395d345f01/src/generators.js',usage:'const land=terrain(THREE); scene.add(land.mesh); // land.heightAt(x,z), land.dispose()'},
 camera:{tags:'camera follow orbit 카메라 회전 추적',origin:'swift502/Sketchbook/62f4b7986fd1ce1e4f91daba89ef032c20a6ce55/src/ts/core/CameraOperator.ts',usage:'const rig=camera(THREE,view); // per frame: rig.update(target.position,dtSeconds)'}
}
const verified=['0.179.1','0.180.0','0.181.2','0.188.0']
const ids=Object.keys(catalog)
export const tool={name:'farshore_library',description:'Find or plan local Three.js modules. Install or undo only on request. No network.',
 inputSchema:{type:'object',additionalProperties:false,properties:{
 action:{type:'string',enum:['search','presets','plan','install','undo']},query:{type:'string'},modules:{type:'array',items:{type:'string',enum:ids},uniqueItems:true}}}}
const hash=b=>createHash('sha256').update(b).digest('hex')
const source=name=>readFile(new URL(name,import.meta.url))
async function bundle(id){
 const meta=catalog[id], [code,license,own]=await Promise.all([source(id+'.mjs'),source(id+'.LICENSE'),source('../LICENSE.txt')])
 const url='https://github.com/'+meta.origin.replace(/\/([a-f0-9]{40})\//,'/blob/$1/')
 const files={[id+'.mjs']:code,'LICENSE.txt':license,'Farshore.LICENSE':own}
 const receipt={id,url,license:'MIT',three:verified,sha256:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))}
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
export async function library(root,args={}){
 const {action='search',query='',modules}=args
 if(typeof query!=='string'||!['search','presets','plan','install','undo'].includes(action)||
    Object.keys(args).some(k=>!['action','query','modules'].includes(k)))throw Error('Invalid request')
 if(action==='presets'){
   const list=validate(JSON.parse(await source('../docs/library/presets.json')))
   const matches=list.filter(v=>v.id.includes(query.toLowerCase()))
   return {total:matches.length,presets:matches.slice(0,5)}
 }
 if(action==='search'){
   const terms=query.toLowerCase().trim().split(/\s+/)
   return {three:verified,license:'MIT',matches:ids.filter(id=>terms.some(q=>catalog[id].tags.includes(q))).map(id=>({id,tags:catalog[id].tags}))}
 }
 if(!Array.isArray(modules)||!modules.length||modules.some(id=>!ids.includes(id)))throw Error('Choose terrain or camera')
 if(!root)throw Error('Configure FARSHORE_PROJECT or run the CLI in your game folder')
 root=await realpath(root)
 let three=null
 try{const pkg=JSON.parse(await readFile(join(root,'node_modules/three/package.json'),'utf8'));if(pkg.name==='three')three=pkg.version}catch{ /* Unknown version must not pass. */ }
 const tasks=[]
 for(const id of new Set(modules)){
   const files=await bundle(id),dir=join(root,'farshore-'+id)
   tasks.push({id,dir,files,state:await status(dir,files)})
 }
 const states=()=>Object.fromEntries(tasks.map(t=>[t.id,t.state]))
 if(action!=='undo'&&!verified.includes(three))return {ok:false,code:'ENGINE',three,verified,state:states()}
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
 try{
  const result=await library(process.cwd(),['search','presets'].includes(action)?{action,query:args.join(' ')}:{action,modules:args})
  console.log(JSON.stringify(result))
  if(result.ok===false)process.exitCode=1
 }catch(e){console.error(e.message);process.exitCode=1}
}
