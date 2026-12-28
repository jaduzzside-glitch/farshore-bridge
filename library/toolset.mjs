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
export function selectTools(root,selection=''){
 const names=Object.keys(loaders)
 const chosen=selection.trim()?selection.split(',').map(k=>k.trim()):names
 if(chosen.some(k=>!Object.hasOwn(loaders,k)))throw Error('FARSHORE_TOOLS must be a comma-separated list of '+names.join(', '))
 const schemas=JSON.parse(readFileSync(new URL('./tool-list.json',import.meta.url)))
 return names.filter(id=>chosen.includes(id)).map(id=>{
  const tool=schemas[id]
  let pending
  return {tool,async run(args){
   pending??=loaders[id](root)
   const entry=await pending
   if(entry.tool.name!==tool.name)throw Error('Mismatched tool metadata')
   return entry.run(args)
  }}
 })
}
