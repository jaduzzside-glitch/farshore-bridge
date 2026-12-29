// Synthetic single-process correctness test, no sockets or remote clients.
import assert from 'node:assert/strict'
import {worldGrid,subscriptions,deliveries,movementHost,proposeMove} from 'farshore-web-bridge/world-runtime'

for(const count of [100,1000,10000]){
 const grid=worldGrid('scale',{size:64,history:32})
 const clients=[],groups=[]
 let repairs=0,dropped=0,commits=0,bytes=0
 const start=performance.now()
 for(let i=0;i<count;i++){
  const cell=Math.floor(i/20),id='actor'+i
  const m=grid.cell(64*cell,0)
  const group=groups[cell]??={m,entries:grid.nearby(64*cell,0,0),host:movementHost(m,{speed:1,canTraverse:(id,a,b)=>b[2]>=0})}
  m.npc(id,0,'idle',[64*cell,0,i%20])
  const client=subscriptions()
  clients.push({i,id,group,client,reader:client.reader(m.cursor.scope)})
 }
 for(let t=0;t<=4;t++){
  if(t){
   const batch=clients.map(({id,group})=>proposeMove(group.host.issue(id,id,t-1,t),[1,0,0]))
   for(let k=batch.length-1;k>=0;k--){
    const p=batch[k],{group,id}=clients[k]
    assert.equal(group.host.accept('wrong',p,t),false)
    assert(group.host.accept(id,p,t))
    assert.equal(group.host.accept(id,p,t),false)
    commits++
   }
  }
  for(const {i,group,client,reader} of clients){
   const d=deliveries(group.entries,client.cursors())
   assert.equal(d.packets.length,1)
   if(t===2&&i%10===0){dropped++;continue}
   const wire=JSON.stringify(d.packets)
   bytes+=Buffer.byteLength(wire)
   const [packet]=JSON.parse(wire)
   if(t&&packet.base===null)repairs++
   assert(client.receive(packet))
   assert.equal(client.receive(packet),false)
   for(let j=0;j<20;j++){
    const cell=Math.floor(i/20),other='actor'+(cell*20+j)
    const p=reader.at(other,t)
    assert.equal(p.x,64*cell+t)
    assert.equal(p.z,j)
   }
  }
 }
 assert.equal(dropped,count/10)
 assert.equal(repairs,dropped)
 console.log({count,commits,dropped,repairs,bytes,ms:Math.round(performance.now()-start)})
}
