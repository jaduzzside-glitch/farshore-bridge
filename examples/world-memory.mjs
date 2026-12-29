// Reconstruct the same 121 observations from full frames and from deltas.
import assert from 'node:assert/strict'
import {worldMemory,memoryReader} from 'farshore-web-bridge/world-memory'
const world=worldMemory('demo/road'),view=memoryReader('demo/road')
const frames=[],packets=[]
for(let t=0;t<=120;t++){
 const position=[Math.min(t,60),0,Math.max(0,Math.min(t-60,30))]
 const velocity=t<60?[1,0,0]:t<90?[0,0,1]:[0,0,0]
 const action=t<90?'patrol':'wait'
 const gate={locked:t<75,health:100}
 const [x,y,z]=position,[vx,vy,vz]=velocity
 const frame={at:t,x,y,z,vx,vy,vz,action}
 frames.push([frame,gate])
 world.npc('guard',t,action,position,velocity)
 world.object('gate',gate)
 if(view.cursor?.rev!==world.cursor.rev){
  const packet=world.changes(view.cursor)
  packets.push([t,packet])
  view.accept(JSON.parse(JSON.stringify(packet)))
 }
 assert.deepEqual(view.at('guard',t),frame)
 assert.deepEqual(view.read('object','gate'),gate)
}
assert.equal(packets.length,4)
if(process.argv.includes('--json'))console.log(JSON.stringify({frames,packets}))
else console.log({ticks:frames.length,packets:packets.length,frameBytes:JSON.stringify(frames).length,packetBytes:JSON.stringify(packets).length})
