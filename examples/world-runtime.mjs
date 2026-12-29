// Offline experiment. Run from a checkout with node examples/world-runtime.mjs.
import assert from 'node:assert/strict'
import {worldGrid,subscriptions,deliveries,simulation,patrol,visualSample,timeline} from 'farshore-web-bridge/world-runtime'

function recovery(cells){
 const grid=worldGrid('road',{size:1}),client=subscriptions()
 const home=i=>grid.cell(Math.floor(i*cells/10000),0)
 for(let i=0;i<10000;i++)home(i).object('door'+i,{open:false})
 const visible=grid.nearby(50,0,50)
 for(const {scope} of visible)client.reader(scope)
 function sync(){
  const {packets,bytes,deferred}=deliveries(visible,client.cursors(),{budget:500000})
  assert.deepEqual(deferred,[])
  const wire=JSON.stringify(packets)
  assert.equal(bytes,Buffer.byteLength(wire))
  for(const packet of JSON.parse(wire))assert(client.receive(packet))
  return bytes
 }
 const initial=sync()
 for(let i=0;i<257;i++)home(0).object('door0',{open:i%2===0})
 const repair=sync()
 for(let i=0;i<10000;i++){
  const view=client.reader(home(i).cursor.scope)
  assert.equal(view.read('object','door'+i).open,i===0)
 }
 return {cells,initial,repair,total:initial+repair}
}

function patrolStudy(){
 const grid=worldGrid('town',{size:1})
 const route=patrol([0,0,0],[10,0,0],10)
 const targets=Array.from({length:100},(_,i)=>grid.cell(i,0))
 const advance=simulation(grid,{radius:1,interval:10})
 const history=timeline(targets[0])
 let updates=0
 for(let t=0;t<1000;t++){
  const x=t<500?0:99
  updates+=advance(t,[[x,0]],({memory,precise})=>{
   const {position,velocity}=route(t)
   visualSample(memory,'guard',t,'walk',position,velocity,{critical:precise})
  })
  if(x===0)history.record(t)
  assert.equal(targets[x].at('guard',t).x,10-Math.abs(t%20-10))
 }
 assert.equal(history.at(255).npc('guard').x,5)
 return {fullGridCalls:targets.length*1000,scheduledCalls:updates,checkedObserverTicks:1000}
}
console.log(JSON.stringify({bytes:[recovery(1),recovery(100)],simulation:patrolStudy()}))
