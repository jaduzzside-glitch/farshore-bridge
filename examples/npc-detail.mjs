// Compare two local representations of the same view. JSON bytes, not FPS.
import assert from 'node:assert/strict'
import {worldGrid,npcSimulation} from 'farshore-web-bridge/world-runtime'
import {memoryReader} from 'farshore-web-bridge/world-memory'
const bytes=p=>Buffer.byteLength(JSON.stringify(p))

function compare(name,n,objects,mode){
 const grid=worldGrid('demo',{size:1024,history:256})
 const cell=grid.cell(1024,0),reader=memoryReader(cell.cursor.scope)
 for(let i=0;i<n;i++)cell.npc('npc'+i,0,'walk',[1024+i,0,0],[0,0,1])
 for(let i=0;i<objects;i++)cell.object('gate'+i,{open:false,quest:'locked'})
 let baseline=0,projected=0,checks=0,view,cursor
 const step=npcSimulation(grid,{interval:5,detail:()=>assert.fail(),motion:e=>{view=e.view}})
 for(let t=0;t<=100;t++){
  if(mode==='sparse'&&t%5===0)cell.npc('npc0',t,'walk',[1024.1234567891234,12345.678912345,t],[0.123456789012345,0.123456789012345,1])
  if(t&&objects)cell.object('gate'+(t%objects),{open:true})
  if(t&&mode==='turns')for(let i=0;i<n;i++)cell.npc('npc'+i,t,'walk',[1024+i,0,t%2],[0,0,t%2?-1:1])
  if(t===50&&mode==='mixed')cell.npc('npc0',t,'wait',[1024,0,50])
  step(t,[[0,0]])
  if(t%5)continue
  if(cell.cursor.rev!==reader.cursor?.rev){
   const old=cell.changes(reader.cursor),next=cell.motionChanges(cursor)
   reader.accept(JSON.parse(JSON.stringify(old)))
   baseline+=bytes(old)
   projected+=bytes(next)
   cursor=next
  }
  for(let i=0;i<n;i++){
   const id='npc'+i
   const {x,y,z}=reader.at(id,t)
   assert.deepEqual(view.at(id,t),[x,y,z])
   checks++
  }
 }
 console.log({name,checks,baseline,projected})
}
compare('quiet',1,0,'linear')
compare('gates and pedestrians',100,100,'mixed')
compare('frequent turns',25,0,'turns')
compare('sparse high-precision updates',1,0,'sparse')
