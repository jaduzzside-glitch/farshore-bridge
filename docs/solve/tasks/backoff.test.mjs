import assert from 'node:assert/strict'
import {backoff} from './backoff.mjs'
const waits=[]
let n=0
const options={attempts:4,base:10,cap:15,sleep:async ms=>waits.push(ms),retry:e=>e.message==='busy'}
assert.equal(await backoff(()=>{if(++n<4)throw Error('busy');return n},options),4)
assert.deepEqual(waits,[10,15,15])
await assert.rejects(backoff(()=>1,{...options,signal:AbortSignal.abort()}))
await assert.rejects(backoff(()=>{throw Error('invalid')},options),/invalid/)
assert.equal(waits.length,3)
