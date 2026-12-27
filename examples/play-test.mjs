import assert from 'node:assert/strict'
import * as T from 'three'
import {city} from '../library/city.mjs'
import {play} from '../docs/city/play.mjs'
const goal={},again={hidden:true}
globalThis.document={querySelector:q=>q==='#goal'?goal:again}
const scene=new T.Scene(),camera=new T.PerspectiveCamera()
scene.background=new T.Color()
scene.fog=new T.FogExp2()
const tick=play(T,scene,camera,'collect')
const {walkable,dispose}=city(T)
let time=0
camera.position.set(-1.65,1.68,16)
for(const [i,[x,z]] of [[-1.65,10],[0,0],[24,0],[24,-10],[24,-24]].entries()){
 const start=camera.position.clone()
 for(let n=1;n<=100;n++){
   camera.position.lerpVectors(start,new T.Vector3(x,1.68,z),n/100)
   assert(walkable(camera.position.x,camera.position.z))
   tick(time+=16)
 }
 assert(goal.textContent.includes((i+1)+'/5'))
}
assert.equal(again.hidden,false)
again.onclick()
tick(time+16)
assert(again.hidden&&goal.textContent.includes('0/5'))
dispose()
console.log('PASS continuous walkable route, five pickups, finish and restart')
