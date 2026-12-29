import test from 'node:test'
import assert from 'node:assert/strict'
import {compareSchedules} from '../world-runtime.mjs'
import {worldExample} from '../world-examples.mjs'

test('distance alone misses a quest, explicit wake agrees with full replay',()=>{
 assert(worldExample('compareSchedules').verified)
})
test('a transient discrepancy fails even if the final states agree',()=>{
 const step=t=>({calls:2,facts:{door:true}})
 const report=compareSchedules(4,step,t=>({calls:1,facts:{door:t!==1}}))
 assert.deepEqual(report,{before:8,after:4,firstMismatch:{t:1,key:'door'},verdict:'mismatch'})
 assert.equal(compareSchedules(3,step,t=>step(t)).verdict,'no-reduction')
 assert.equal(compareSchedules(1,step,()=>({calls:0,facts:{other:true}})).verdict,'mismatch')
 for(const facts of [{},{x:NaN},{x:[]},false])assert.throws(()=>compareSchedules(1,step,()=>({calls:1,facts})))
 assert.throws(()=>compareSchedules(0,step,step))
})
