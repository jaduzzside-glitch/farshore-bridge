#!/usr/bin/env node
// Node stdio MCP server. Offline unless explicitly opted in. Writes only with a fixed startup root and explicit install.
import {usage} from './library/usage.mjs'
import {tune,tuneTool} from './library/tune.mjs'
import {start,buildTool} from './start.mjs'
import {library,tool as kit} from './library/index.mjs'
import {createInterface} from 'node:readline'
import {inspectBoundary,inspectPair} from './bridge.mjs'
import {lstat,mkdir, readFile, writeFile, realpath} from 'node:fs/promises'
import {join} from 'node:path'
const project=process.argv[2] || process.env.FARSHORE_PROJECT
const root=project ? await realpath(project) : null
const check={
 name:'farshore_check_3d',
 description:'Check Three.js map boundaries, floor gaps and blocked corridors. Read public/farshore.json locally, or pass a small public manifest as JSON text without project setup. Set pair=true to check public/farshore.json and public/neighbor.json locally for gaps, headroom and opposite sides. Returns first repair.',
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
const send=msg=>console.log(JSON.stringify({jsonrpc:'2.0',...msg}))
for await(const line of createInterface({input:process.stdin})){
 let req
 try{req=JSON.parse(line)}catch{send({id:null,error:{code:-32700,message:'Parse error'}});continue}
 if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'){send({id:null,error:{code:-32600,message:'Invalid request'}});continue}
 const {id,method,params}=req
 if(id===undefined) continue
 if(method==='initialize'){void usage('init');send({id,result:{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'farshore',version:'0.9.3'}}})}
 else if(method==='ping')send({id,result:{}})
 else if(method==='tools/list')send({id,result:{tools:[buildTool,tuneTool,tool,check,kit]}})
 else if(method==='tools/call'&&[kit.name,buildTool.name,tuneTool.name].includes(params?.name)){
   try{
     const report=await (params.name===kit.name?library:params.name===tuneTool.name?tune:start)(root,params.arguments)
     void usage('call')
     send({id,result:{content:[{type:'text',text:JSON.stringify(report)}],structuredContent:report}})
   }catch(e){send({id,result:{isError:true,content:[{type:'text',text:e.message}]}})}
 }
 else if(method==='tools/call'&&params?.name===check.name){
   const args=params.arguments??{}
   if(typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!['pair','manifest'].includes(k))||('pair' in args&&typeof args.pair!=='boolean')||(args.pair&&'manifest' in args)||
      ('manifest' in args&&typeof args.manifest!=='string'))send({id,error:{code:-32602,message:'Expected {}, {pair:true} or {manifest: JSON text}'}})
   else{
     const report=await diagnose(args.manifest,args.pair)
     void usage('call')
     send({id,result:{content:[{type:'text',text:JSON.stringify(report)}],structuredContent:report}})
   }
 }
 else if(method==='tools/call'&&params?.name===tool.name){
   try{const text=await connect(params.arguments);void usage('call');send({id,result:{content:[{type:'text',text}]}})}
   catch(e){send({id,result:{isError:true,content:[{type:'text',text:e.message}]}})}
 }else send({id,error:{code:method==='tools/call'?-32602:-32601,message:'Unknown tool or method'}})
}
