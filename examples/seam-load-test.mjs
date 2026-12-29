import assert from 'node:assert/strict'
import * as T from 'three'
import {seam} from '../bridge.mjs'
let calls=0,aborts=0
const pending=[]
globalThis.fetch=async(_,opts)=>{
 calls++
 return new Promise((resolve,reject)=>{
  opts.signal.addEventListener('abort',()=>{aborts++;reject(opts.signal.reason)},{once:true})
  pending.push(()=>resolve(new Response(JSON.stringify({v:1,rows:[[0,0,-.5,-5,8,1,10,1024]]}))))
 })
}
const create=(path='/floor.json')=>{
 const scene=new T.Scene()
 const edge=seam(T,scene,{url:'https://example.org/',path})
 edge.update(1)
 return {scene,edge}
}
const step=()=>new Promise(resolve=>setImmediate(resolve))
const a=create(),b=create(),c=create('/other.json')
await step()
console.log('Concurrent requests for two identical URLs and one different URL:',calls)
assert.equal(calls,2)
a.edge.dispose()
assert.equal(aborts,0)
pending.splice(0).forEach(done=>done())
await step()
assert.equal(a.scene.children.length,0)
assert.equal(b.edge.state,'ready')
assert.equal(c.edge.state,'ready')
assert.equal(b.scene.children.length,1)
b.edge.dispose();c.edge.dispose()
const d=create(),e=create()
await step()
assert.equal(calls,3)
d.edge.dispose();e.edge.dispose()
assert.equal(aborts,1)
const f=create(),g=create()
await step()
assert.equal(calls,4)
pending.splice(0).forEach(done=>done())
await step()
assert.equal(f.edge.state,'ready')
assert.equal(g.edge.state,'ready')
assert.notEqual(f.scene.children[0],g.scene.children[0])
f.edge.dispose()
assert.equal(g.scene.children.length,1)
g.edge.dispose()
console.log('PASS disposal, new request after completion, independent models and cancellation')
