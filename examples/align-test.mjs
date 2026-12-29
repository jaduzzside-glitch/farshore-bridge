import assert from 'node:assert/strict'
import {alignZones} from '../bridge.mjs'
const T=await import((process.env.TEST_THREE_DIR||process.cwd()+'/node_modules/three')+'/build/three.module.js')
const vector=()=>new T.Vector3()
const point=o=>o.getWorldPosition(vector())
function zone(scale,angle,plane){
 const root=new T.Group()
 root.position.set(20,4,13)
 root.rotation.y=angle*.7
 root.scale.setScalar(1.2)
 const parent=new T.Group()
 parent.position.set(-4,2,3)
 parent.rotation.y=angle
 root.add(parent)
 const gate=new T.Object3D()
 gate.position.set(1,1,3)
 gate.scale.setScalar(scale)
 const floor=new T.Mesh(plane?new T.PlaneGeometry(8*scale,4*scale):new T.BoxGeometry(8*scale,scale,4*scale))
 if(plane)floor.rotation.x=-Math.PI/2
 floor.position.copy(gate.position).add(new T.Vector3(0,plane?0:-.5*scale,2*scale))
 parent.add(gate,floor)
 return {root,gate,proxies:[floor]}
}
const snapshot=o=>JSON.stringify(o.toJSON())
for(let i=0;i<20;i++){
 const a=zone(1,i*.31,i%2===0),b=zone([.01,.5,1,100][i%4],-.47*i,i%3===0)
 b.root.position.set(-17,2,30)
 a.root.updateMatrixWorld(true)
 b.root.updateMatrixWorld(true)
 const before=[snapshot(a.root),snapshot(b.root)]
 const plan=alignZones(T,a,b)
 assert(plan.ok,JSON.stringify(plan))
 assert.deepEqual([snapshot(a.root),snapshot(b.root)],before)
 const joined=alignZones(T,a,b,{mount:true})
 assert(joined.ok)
 assert(joined.matrix.equals(plan.matrix))
 assert(point(a.gate).distanceTo(point(b.gate))<1e-7)
 for(const x of [-3.6,0,3.6]){
   const p=a.gate.localToWorld(new T.Vector3(x,0,0))
   const q=b.gate.localToWorld(new T.Vector3(-x,0,0))
   assert(p.distanceTo(q)<1e-7)
 }
 assert(a.gate.getWorldDirection(vector()).dot(b.gate.getWorldDirection(vector()))<-.99999)
 assert.equal(alignZones(T,a,b,{mount:true}).code,'ROOT')
 assert(joined.undo())
 assert(!joined.undo())
 assert.equal(b.root.parent,null)
 assert.deepEqual([snapshot(a.root),snapshot(b.root)],before)
}
for(const [host,incoming] of [[1,100],[100,1],[1000,100],[1,1]]){
 const a=zone(host,.46,false),b=zone(incoming,-.68,true)
 a.gate.scale.setScalar(1);b.gate.scale.setScalar(1)
 a.unitsPerMeter=host;b.unitsPerMeter=incoming
 a.root.updateMatrixWorld(true);b.root.updateMatrixWorld(true)
 const before=[snapshot(a.root),snapshot(b.root)]
 assert(alignZones(T,a,b).ok)
 assert.deepEqual([snapshot(a.root),snapshot(b.root)],before)
 const joined=alignZones(T,a,b,{mount:true})
 assert(joined.ok)
 const p=a.gate.localToWorld(new T.Vector3(host*2,0,0))
 const q=b.gate.localToWorld(new T.Vector3(-incoming*2,0,0))
 assert(p.distanceTo(q)<1e-7)
 assert(joined.undo())
 assert.deepEqual([snapshot(a.root),snapshot(b.root)],before)
 b.proxies[0].position.z+=incoming*.2
 assert.equal(alignZones(T,a,b).code,'GAP')
}
for(const [code,change] of [
 ['UNITS',z=>z.unitsPerMeter=0],
 ['UNITS',z=>z.unitsPerMeter=Infinity],
 ['UNITS',z=>{z.unitsPerMeter=100;z.gate.scale.setScalar(100)}],
 ['GATE',z=>z.gate.scale.x=2],
 ['GATE',z=>z.gate.rotation.x=.4],
 ['GATE',z=>z.gate=new T.Object3D()],
 ['ROOT_TRANSFORM',z=>z.root.scale.y=0],
 ['ROOT_TRANSFORM',z=>z.root.scale.x=-1],
 ['AXES',z=>z.proxies[0].rotation.y=.3],
 ['GAP',z=>z.proxies[0].position.z+=.1],
 ['OBSTRUCTION',z=>z.proxies[0].position.y+=.4],
 ['FLOOR',z=>z.proxies[0].position.y-=.4],
 ['PLANE',z=>z.proxies[0].geometry=new T.PlaneGeometry(4,4)],
 ['PROXY',z=>z.proxies[0].geometry=new T.SphereGeometry()],
 ['COUNT',z=>z.proxies=[]]
]){
 const a=zone(1,1,true),b=zone(1,-1,false)
 change(b)
 assert.equal(alignZones(T,a,b,{mount:true}).code,code)
 assert.equal(b.root.parent,null)
}
const a=zone(1,0,true),b=zone(1,0,true)
a.gate.rotation.y=b.gate.rotation.y=Math.PI
assert.equal(alignZones(T,a,b).code,'FACING')
a.gate.rotation.y=b.gate.rotation.y=0
const handle=alignZones(T,a,b,{mount:true})
const external=new T.Group()
external.add(b.root)
assert(!handle.undo())
assert.equal(b.root.parent,external)
console.log('PASS Three.js',T.REVISION,'20 placements, 4 mixed-unit checks, invalid inputs, facing, no mutation, undo and ownership')
