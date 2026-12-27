import {pool} from '../pool.mjs'
import assert from 'node:assert/strict'
let peak=0,live=0
const out=await pool([3,1,2],2,async n=>{
 peak=Math.max(peak,++live)
 await new Promise(r=>setTimeout(r,n))
 live--;return n*2
})
assert.deepEqual(out,[6,2,4]);assert.equal(peak,2)
await assert.rejects(pool([1],0,()=>1))
await assert.rejects(pool([1],1,()=>1,AbortSignal.abort()))
await assert.rejects(pool([1],1,()=>{throw Error('worker')}))
