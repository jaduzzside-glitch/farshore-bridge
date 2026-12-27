#!/usr/bin/env node
import {createInterface} from 'node:readline'
import {check} from '../skills/blender-threejs-glb/scripts/check.mjs'
const root=process.argv[2]||process.env.FARSHORE_GLB_ROOT
const tool={name:'inspect_blender_glb',description:'Inspect a local GLB before Three.js import or mobile optimization. Counts estimated triangles, mesh hotspots, image buffer bytes, external resources and decoder hints. Metadata only. No uploads.',
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
 inputSchema:{type:'object',required:['path'],additionalProperties:false,properties:{path:{type:'string',maxLength:1024,description:'Relative .glb path inside the configured directory, e.g. assets/city.glb'}}}}
const reply=(id,body)=>console.log(JSON.stringify({jsonrpc:'2.0',id,...body}))
for await(const line of createInterface({input:process.stdin})){
 let req
 try{req=JSON.parse(line)}catch{reply(null,{error:{code:-32700,message:'Invalid JSON'}});continue}
 if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'){reply(null,{error:{code:-32600,message:'Invalid request'}});continue}
 const {id,method,params}=req
 if(id===undefined)continue
 if(method==='initialize'){
   const protocols=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
   reply(id,{result:{protocolVersion:protocols.includes(params?.protocolVersion)?params.protocolVersion:protocols[0],capabilities:{tools:{}},serverInfo:{name:'farshore-blender-threejs-glb',version:'1.0.0'}}})
 }else if(method==='ping')reply(id,{result:{}})
 else if(method==='tools/list')reply(id,{result:{tools:[tool]}})
 else if(method==='tools/call'&&params?.name===tool.name){
   const args=params.arguments
   if(!args||Object.keys(args).length!==1||typeof args.path!=='string'){reply(id,{error:{code:-32602,message:'Expected one relative path'}});continue}
   try{
     if(!root)throw Error()
     const data=await check(root,args.path)
     reply(id,{result:{content:[{type:'text',text:JSON.stringify(data)}]}})
   }catch{
     reply(id,{result:{isError:true,content:[{type:'text',text:root?'Check the relative GLB path and file format. Regular files only, no links. Metadata limit 8 MiB.':'Configure FARSHORE_GLB_ROOT to allow inspection.'}]}})
   }
 }else reply(id,{error:{code:-32601,message:'Unknown method or tool'}})
}
