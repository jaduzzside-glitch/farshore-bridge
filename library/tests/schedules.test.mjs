import test from 'node:test'
import assert from 'node:assert/strict'
import {compareSchedules,replayRecorder} from '../world-runtime.mjs'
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

test('reuse preserves past facts and duplicate events through JSON',()=>{
 function run(duplicate){
  const log=replayRecorder(7),facts={quest:false},events=[]
  for(let t=0;t<3;t++){
   events.length=0
   if(t===1){facts.quest=true;events.push('reward');if(duplicate)events.push('reward')}
   log.record(t,{input:'idle',calls:duplicate?1:3,facts,events})
  }
  return JSON.parse(log.json(3))
 }
 const a=run(false),b=run(true)
 assert.equal(a[0].facts.quest,false)
 assert.deepEqual(a.map(r=>r.events.length),[0,1,0])
 const r=compareSchedules(3,t=>a[t],t=>b[t],{requireReplay:true,requireEvents:true})
 assert.deepEqual(r,{before:9,after:3,firstMismatch:{t:1,eventIndex:1},verdict:'mismatch'})
})
test('recorder rejects gaps, changing keys, invalid metadata, partial and oversized output',()=>{
 const log=replayRecorder(0),row={input:0,calls:1,facts:{door:true},events:[]}
 assert.throws(()=>log.json(0))
 assert.throws(()=>log.record(1,row))
 assert.throws(()=>log.record(0,{...row,events:['한'.repeat(350000)]}),/1 MiB/)
 assert.throws(()=>log.record(0,{...row,input:undefined}))
 log.record(0,row)
 assert.throws(()=>log.record(0,row))
 assert.throws(()=>log.record(1,{...row,facts:{other:true}}))
 assert.throws(()=>log.json(2))
 log.record(1,row)
 assert.equal(JSON.parse(log.json(2)).length,2)
})

test('large integer IDs cannot silently merge across recorded or live runs',()=>{
 const row=id=>({calls:1,seed:7,input:0,events:[],facts:{owner:id}})
 for(const id of [2**53,-(2**53),9007199254740993n]){
  const log=replayRecorder(7)
  assert.throws(()=>log.record(0,row(id)),/tick 0.*string/)
  assert.throws(()=>compareSchedules(2,()=>row(1),t=>row(t?id:1)),/tick 1.*string/)
 }
 for(const id of [Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER,3.25,'9007199254740993']){
  const log=replayRecorder(7)
  log.record(0,row(id))
  assert.deepEqual(JSON.parse(log.json(1))[0].facts,{owner:id})
 }
})
