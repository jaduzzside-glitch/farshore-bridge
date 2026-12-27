import assert from 'node:assert/strict'
import {stream} from '../stream.mjs'
const pending=[],released=[],attached=[]
const s=stream({load:key=>new Promise(resolve=>pending.push({key,resolve})),
 attach:(key,resource)=>attached.push(resource),release:resource=>released.push(resource)})
const tick=()=>new Promise(r=>setImmediate(r))
s.update(['a']);s.update(['a']);await tick()
assert.equal(pending.length,1)
s.update([]);s.update(['a']);await tick()
assert.equal(pending.length,2)
pending[1].resolve('new');pending[0].resolve('old')
await tick()
assert.deepEqual(attached,['new'])
assert.deepEqual(released,['old'])
s.update([]);s.update([])
assert.deepEqual(released,['old','new'])
let signal
const errors=[]
const t=stream({load:(key,s)=>{signal=s;return Promise.reject(Error('offline'))},attach:()=>{},release:()=>{},onError:e=>errors.push(e)})
t.update(['b']);await tick()
assert.equal(errors.length,1)
t.update(['b']);t.dispose();await tick()
assert(signal.aborted);assert.equal(errors.length,1)
