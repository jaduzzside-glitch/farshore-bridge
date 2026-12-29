// Only these local modules may be loaded. No request ever supplies an import path.
import {readFileSync} from 'node:fs'
const loaders={
 start:async root=>{const {buildTool:tool,start}=await import('../start.mjs');return {tool,run:a=>start(root,a)}},
 tune:async root=>{const {tuneTool:tool,tune}=await import('./tune.mjs');return {tool,run:a=>tune(root,a)}},
 connect:async root=>(await import('./world-tools.mjs')).worldTools(root)[0],
 check:async root=>(await import('./world-tools.mjs')).worldTools(root)[1],
 library:async root=>{const {tool,library}=await import('./index.mjs');return {tool,run:a=>library(root,a)}},
 glb:async root=>(await import('../glb/tool.mjs')).inspector(root),
 stream:async ()=>(await import('../streaming/tool.mjs')).streaming
}
// Generate metadata from actual handlers during catalog builds, never during tools/list.
export async function definitions(){
 const result={}
 for(const [id,load] of Object.entries(loaders))result[id]=(await load(null)).tool
 return result
}
const automatic={
 name:'farshore_library',
 description:'Send a short goal to select a local 3D or JS tool for NPC scheduling, world memory, replay or sync. Preview only. No writes. For a checked world example include inputs.example=true. For local cases set goal=feedback, inputs.op=learn|compare|validate|suggest|draft.',
 annotations:{readOnlyHint:true,openWorldHint:false,destructiveHint:false},
 inputSchema:{type:'object',required:['goal'],additionalProperties:false,properties:{
  goal:{type:'string',minLength:1,maxLength:512},inputs:{type:'object',description:'Set example=true alone for one checked world sample, limits and code. Otherwise omit until requested.'}
 }}
}
export function selectTools(root,selection=''){
 const names=Object.keys(loaders)
 const compact=selection.trim()==='auto'
 const chosen=compact||!selection.trim()?names:selection.split(',').map(k=>k.trim())
 if(chosen.some(k=>!Object.hasOwn(loaders,k)))throw Error('FARSHORE_TOOLS must be auto or a comma-separated list of '+names.join(', '))
 const schemas=JSON.parse(readFileSync(new URL('./tool-list.json',import.meta.url)))
 const entries=new Map()
 for(const id of names.filter(k=>chosen.includes(k))){
  const tool=schemas[id]
  let pending
  entries.set(id,{tool,async run(args){
   pending??=loaders[id](root)
   const entry=await pending
   if(entry.tool.name!==tool.name)throw Error('Mismatched tool metadata')
   return entry.run(args)
  }})
 }
 const dispatch=async args=>{
  const response=await (await import('./auto.mjs')).route(root,args,entries)
  if(!response.kind||!entries.has('library'))return response
  return (await import('./feedback.mjs')).withReference(response)
 }
 if(compact)return [{tool:automatic,run:dispatch}]
 return [...entries].map(([id,entry])=>{
  if(id!=='library')return entry
  const tool=entry.tool
  tool.description='Pass goal (optional inputs.example=true for checked world code) for automatic local tool selection and read-only preview (3D, NPC scheduling, persistent quests, replay, world sync, GLB, streaming, JS). Or use action with query for module search, installation and review. For local cases set goal=feedback, inputs.op=learn|compare|validate|suggest|draft.'
  Object.assign(tool.inputSchema.properties,automatic.inputSchema.properties)
  return {tool,run:args=>args&&Object.hasOwn(args,'goal')?dispatch(args):entry.run(args)}
 })
}
