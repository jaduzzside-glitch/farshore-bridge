#!/usr/bin/env node
// Node stdio MCP server. Offline unless explicitly opted in. Writes only with a fixed startup root and explicit install.
import {usage} from './library/usage.mjs'
import {tune,tuneTool} from './library/tune.mjs'
import {start,buildTool} from './start.mjs'
import {library,tool as kit} from './library/index.mjs'
import {serve,invalid} from './library/stdio.mjs'
import {streaming} from './streaming/tool.mjs'
import {inspector} from './glb/tool.mjs'
import {readFileSync} from 'node:fs'
import {inspectBoundary,inspectPair} from './bridge.mjs'
import {lstat,mkdir, readFile, writeFile, realpath} from 'node:fs/promises'
import {join} from 'node:path'
const project=process.argv[2] || process.env.FARSHORE_PROJECT
const root=project ? await realpath(project) : null
const check={
 name:'farshore_check_3d',
 description:'Check Three.js map boundaries, floor gaps and blocked corridors. Read public/farshore.json locally, or pass a small public manifest as JSON text without project setup. Set pair=true to check public/farshore.json and public/neighbor.json locally for gaps, headroom and opposite sides. Includes a rechecked proposal for a small, unambiguous floor gap.',
 annotations:{readOnlyHint:true,openWorldHint:false},
 inputSchema:{type:'object',additionalProperties:false,properties:{pair:{type:'boolean',description:'Check the two fixed local files. Omit manifest.'},manifest:{type:'string',maxLength:32768,description:'Optional public JSON text. Prefer the local file for large inputs.'}}}
}
function summarize(bytes){
 const result=inspectBoundary(bytes)
 if(!result.ok)return result
 return {ok:true,bytes:result.bytes,count:result.count,next:'Test placement and anonymous CORS in the browser.'}
}
async function diagnose(manifest,pair){
 if(manifest!==undefined)return summarize(Buffer.from(manifest))
 if(!root)return {ok:false,code:'ROOT',fix:'Pass a small public manifest as JSON text or configure FARSHORE_PROJECT.'}
 const inputs=[]
 for(const name of pair?['farshore.json','neighbor.json']:['farshore.json']){
 const file=join(root,'public',name)
 try{
   const info=await lstat(file)
   if(!info.isFile()||await realpath(file)!==file)return {ok:false,code:'PATH',input:inputs.length+1,fix:'Use a regular file inside public, without symlinks.'}
   const bytes=info.size>32768?{length:info.size}:await readFile(file)
   inputs.push(bytes)
 }catch{return {ok:false,code:'FILE',input:inputs.length+1,fix:'Provide public/'+name+' or use farshore-check --pair with two paths.'}}
 }
 return pair?inspectPair(...inputs):summarize(inputs[0])
}
const tool={
 name:'farshore_connect_3d',
 description:'Connect two cooperating Three.js worlds at z=0. Measure frame drops at boundaries. Reuse the camera, loop and selected public meshes. Returns a local adapter recipe without generating assets or loading another game. Install only on request.',
 inputSchema:{type:'object',additionalProperties:false,required:['url'],properties:{
  url:{type:'string',description:'Approved HTTPS page with farshore.json in the same directory. End directory URLs with /.'},
  install:{type:'boolean',description:'Create farshore/ under the configured project. Default false.'}
 }}
}
async function connect(args){
 if(!args || typeof args.url!=='string'||Object.keys(args).some(k=>!['url','install'].includes(k))||
    ('install' in args && typeof args.install!=='boolean')) throw Error('Invalid arguments')
 const u=new URL(args.url)
 if(u.protocol!=='https:'||u.username||u.password||u.href.includes('?')||u.href.includes('#'))throw Error('Use an HTTPS page without credentials, query or fragment')
 const adapter=`import {connect3D} from './bridge.mjs'
export const connect=(T,scene,camera,anchor,side,continuous=false)=>connect3D(T,scene,camera,anchor,{side,continuous,preload:24,path:'./farshore.json',url:${JSON.stringify(u.href)}})
`
 if(args.install){
   if(!root) throw Error('Start MCP with a project directory to enable install')
   const dir=join(root,'farshore')
   const files=await Promise.all(['bridge.mjs','LICENSE.txt'].map(async file=>[file,await readFile(new URL(file,import.meta.url))]))
   try{await mkdir(dir)}catch(e){if(e.code==='EEXIST')throw Error('farshore exists; no overwrite');throw e}
   for(const [file,body] of [...files,['connect.mjs',adapter]]) await writeFile(join(dir,file),body,{flag:'wx'})
 }
 return (args.install?'Created farshore/connect.mjs + bridge.mjs + LICENSE.txt':'Dry run. Save beside local bridge.mjs as connect.mjs:\n'+adapter)+
 '\nimport {connect} from "./farshore/connect.mjs"; const edge=connect(THREE,scene,camera,exitAnchor,1); side +1 on z>0, -1 opposite. Y up, seam z=0. Only for a matching same-origin walkable corridor pass true after side. Use player.z=edge.constrainZ(player.z) within authored bounds. Call edge.update(now) after movement, edge.report() after crossing, edge.dispose() on teardown. On approval serve edge.publish(publicMeshes) as farshore.json beside the entry page with CORS. Box proxies.'
}
function checkPair(args={}){
 if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!['pair','manifest'].includes(k))||
    ('pair' in args&&typeof args.pair!=='boolean')||(args.pair&&'manifest' in args)||
    ('manifest' in args&&typeof args.manifest!=='string'))throw invalid('Expected {}, {pair:true} or {manifest: JSON text}')
 return diagnose(args.manifest,args.pair)
}
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url)))
await serve({name:'farshore',version},[
 {tool:buildTool,run:args=>start(root,args)},
 {tool:tuneTool,run:args=>tune(root,args)},
 {tool,run:connect},
 {tool:check,run:checkPair},
 {tool:kit,run:args=>library(root,args)},
 inspector(root),streaming
],usage)
