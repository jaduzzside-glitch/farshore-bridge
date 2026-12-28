// Shared transport for the full server and optional single-tool clients.
import {createInterface} from 'node:readline'
export const invalid=message=>Object.assign(new Error(message),{rpcCode:-32602})
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
export async function serve(serverInfo,entries,observe=()=>{}){
 const registry=new Map(entries.map(({tool,run})=>[tool.name,{tool,run}]))
 if(registry.size!==entries.length)throw Error('Duplicate tool')
 const tools=entries.map(e=>e.tool)
 const send=body=>console.log(JSON.stringify({jsonrpc:'2.0',...body}))
 for await(const line of createInterface({input:process.stdin})){
  let req
  try{req=JSON.parse(line)}catch{send({id:null,error:{code:-32700,message:'Parse error'}});continue}
  if(req?.jsonrpc!=='2.0'||typeof req.method!=='string'){send({id:null,error:{code:-32600,message:'Invalid request'}});continue}
  const {id,method,params}=req
  if(id===undefined)continue
  if(method==='initialize'){
   const protocolVersion=versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0]
   send({id,result:{protocolVersion,capabilities:{tools:{}},serverInfo}})
   void observe('init')
  }else if(method==='ping')send({id,result:{}})
  else if(method==='tools/list')send({id,result:{tools}})
  else if(method==='tools/call'){
   const entry=registry.get(params?.name)
   if(!entry){send({id,error:{code:-32602,message:'Unknown tool'}});continue}
   try{
    const data=await entry.run(params.arguments)
    const result=typeof data==='string'?{content:[{type:'text',text:data}]}:
      {content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data}
    send({id,result})
    void observe('call')
   }catch(e){
    if(e.rpcCode===-32602)send({id,error:{code:-32602,message:e.message}})
    else send({id,result:{isError:true,content:[{type:'text',text:e.message}]}})
   }
  }else send({id,error:{code:-32601,message:'Unknown method'}})
 }
}
