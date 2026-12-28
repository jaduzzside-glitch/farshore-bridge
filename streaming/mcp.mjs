#!/usr/bin/env node
import {createInterface} from 'node:readline'
import {plan} from './plan.mjs'
const tool={name:'plan_world_streaming',description:'Estimate open-world chunk loads, teleport bursts and resident tile memory for a Three.js XZ route. Compare a smaller radius under a tile budget. Local math only.',
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
 inputSchema:{type:'object',additionalProperties:false,required:['route','size','radius','tileMiB','budgetMiB'],properties:{
 route:{type:'array',minItems:1,maxItems:4096,description:'Successive player [x,z] positions in world units',items:{type:'array',minItems:2,maxItems:2,items:{type:'number'}}},
 size:{type:'number',exclusiveMinimum:0,description:'Square tile side in world units'},
 radius:{type:'integer',minimum:0,maximum:64,description:'Number of neighbor rings'},
 tileMiB:{type:'number',minimum:0.000001,maximum:1e9,description:'Estimated memory per loaded tile, not download size'},
 budgetMiB:{type:'number',minimum:0.000001,maximum:1e9,description:'Memory allocated for resident tiles only'}
 }}}
const protocols=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
for await(const line of createInterface({input:process.stdin})){
 let req
 const send=body=>console.log(JSON.stringify({jsonrpc:'2.0',id:req?.id??null,...body}))
 try{req=JSON.parse(line)}catch{send({error:{code:-32700,message:'Parse error'}});continue}
 if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'){send({error:{code:-32600,message:'Invalid request'}});continue}
 const {id,method,params}=req
 if(id===undefined)continue
 if(method==='initialize')send({result:{protocolVersion:protocols.includes(params?.protocolVersion)?params.protocolVersion:protocols[0],capabilities:{tools:{}},serverInfo:{name:'farshore-threejs-open-world-streaming',version:'1.0.0'}}})
 else if(method==='ping')send({result:{}})
 else if(method==='tools/list')send({result:{tools:[tool]}})
 else if(method==='tools/call'&&params?.name===tool.name){
  try{
   const data=plan(params.arguments)
   send({result:{structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]}})
  }catch(e){send({error:{code:-32602,message:e.message}})}
 }else send({error:{code:-32601,message:'Unknown method or tool'}})
}
