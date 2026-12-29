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

test('quest flags can match despite lost, duplicated, reordered or late rewards',()=>{
 const run=(calls,events,when=1)=>t=>({calls,facts:{done:t>=1},events:t===when?events:[]})
 const reward='private-reward'
 const baseline=run(3,[reward,'door'])
 for(const [events,index,when] of [[[reward],1,1],[[reward,reward,'door'],1,1],[['door',reward],0,1],[[reward,'door'],0,2]]){
  const report=compareSchedules(3,baseline,run(1,events,when))
  assert.deepEqual(report,{before:9,after:3,firstMismatch:{t:1,eventIndex:index},verdict:'mismatch'})
  assert(!JSON.stringify(report).includes(reward))
 }
 assert.equal(compareSchedules(3,baseline,run(1,[reward,'door']),{requireEvents:true}).verdict,'fewer-calls')
})
test('incomplete observations cannot silently pass as equivalent',()=>{
 const plain=()=>({calls:3,facts:{done:true}})
 const reduced=()=>({calls:1,facts:{done:true}})
 const traced=()=>({...plain(),events:[]})
 for(const opts of [{requiredFacts:['quest']},{requireEvents:true},{requiredFacts:'a'},{requireEvents:'yes'}])
  assert.throws(()=>compareSchedules(1,plain,reduced,opts))
 assert.throws(()=>compareSchedules(1,traced,reduced))
 assert.throws(()=>compareSchedules(2,traced,t=>t?reduced():traced()))
 for(const events of [null,'id',[''],['   '],[42],Array(1)])
  assert.throws(()=>compareSchedules(1,traced,()=>({...reduced(),events})))
})
test('different inputs invalidate the run even after a gameplay mismatch',()=>{
 const run=(calls,input,seed)=>t=>({calls,input:t?input:'wait',seed,facts:{ok:calls===3}})
 const full=run(3,'left',1)
 assert.throws(()=>compareSchedules(2,full,run(1,'right',1)),/input differs at tick 1/)
 assert.throws(()=>compareSchedules(2,full,run(1,'left',2)),/seed differs at tick 0/)
 assert.throws(()=>compareSchedules(2,t=>({...full(t),seed:t}),t=>({...full(t),seed:t})),/seed differs at tick 1/)
 assert.equal(compareSchedules(2,full,run(1,'left',1),{requireReplay:true}).verdict,'mismatch')
})
