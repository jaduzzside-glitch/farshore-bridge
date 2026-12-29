// Fixed local examples. Never execute source supplied by a caller.
import * as memory from '../docs/library/world-memory.mjs'
import * as runtime from '../docs/library/world-runtime.mjs'
import {deepStrictEqual} from 'node:assert'

// Explain what the checked values mean and when the extra machinery loses.
const criteria={
 replayRecorder:['Reuse one event buffer across three ticks and retain the reward at tick 1.','Use an existing immutable trace if available. Limit each run to 1 MiB.'],
 compareSchedules:['Quest event at tick 6, visit at 10. Compare distance alone, duplicate rewards and correct wake.','Only supplied facts and ordered events are checked. Replay isolated worlds with identical inputs and seeds.'],
 npcSimulation:['Adjacent X at ticks 0,5 and authoritative X at entry 6','Read a few known actors directly. Sparse updates can be smaller.'],
 ambientCrowd:['Remaining walkers and same position after promotion','Use individual actors for unique histories or obstacle avoidance.'],
 worldMemory:['Same gate ID keeps independent open flags in two zones','Keep existing saves if IDs are already scoped.'],
 simulation:['Near, adjacent and sleeping calls over 11 ticks vs 11 each','Profile rendering first if GPU-bound. Keep urgent cells active.'],
 timeline:['Reconstructed X before and at a stop','Use current state for live queries. Unrecorded history is unavailable.'],
 deliveries:['Full recovery after history overflow and gate open flag','Use existing replication if it already repairs gaps.'],
 worldGrid:['Nearby cell indices including negative X','Prefer a direct lookup in a small fixed scene.'],
 visualSample:['Emit initial sample, suppress jitter, send correction','Never approximate collision or authoritative state.'],
 patrol:['X at start, turnaround and return','Use pathfinding for obstacles.'],
 movementHost:['Accept wrong owner, valid owner and duplicate respectively','Requires trusted ticks, authentication and swept collision.']
}
const examples={
 replayRecorder:[['replayRecorder'],({replayRecorder})=>{
  const log=replayRecorder(7),facts={quest:false},events=[]
  for(let t=0;t<3;t++){
   events.length=0
   if(t===1){facts.quest=true;events.push('reward')}
   log.record(t,{input:'idle',calls:3,facts,events})
  }
  return JSON.parse(log.json(3)).map(r=>[r.facts.quest,r.events.length])
 },[[false,0],[true,1],[true,0]]],
 compareSchedules:[['compareSchedules','worldGrid','simulation'],({compareSchedules,worldGrid,simulation})=>{
  function run(mode){
   const grid=worldGrid('demo',{size:10})
   const zones=[[0,0],[10,0],[20,0]]
   for(const pos of zones)grid.cell(...pos)
   const step=simulation(grid,{radius:1,interval:5})
   let quest=false
   return t=>{
    const party=[zones[t===10?2:0]]
    const events=[]
    const urgent=mode!=='distance'&&mode!=='full'&&t===6?[zones[2]]:[]
    const calls=step(t,mode==='full'?zones:party,({x})=>{
     if(t===6&&x===2){
      quest=true
      events.push('reward')
      if(mode==='duplicate')events.push('reward')
     }
    },urgent)
    return {calls,facts:{quest},events,input:t===10?'visit':'wait',seed:7}
   }
  }
  return ['distance','duplicate','wake'].map(mode=>compareSchedules(11,run('full'),run(mode),{requiredFacts:['quest'],requireEvents:true,requireReplay:true}))
 },[{before:33,after:14,firstMismatch:{t:6,eventIndex:0},verdict:'mismatch'},
    {before:33,after:15,firstMismatch:{t:6,eventIndex:1},verdict:'mismatch'},
    {before:33,after:15,firstMismatch:null,verdict:'fewer-calls'}]],
 npcSimulation:[['worldGrid','npcSimulation'],({worldGrid,npcSimulation})=>{
  const grid=worldGrid('lane',{size:10})
  grid.cell(10,0).npc('guard',0,'walk',[12,0,0],[1,0,0])
  const positions=[]
  const step=npcSimulation(grid,{
   motion:({view,t})=>positions.push(view.at('guard',t)[0]),
   detail:({memory,t})=>positions.push(memory.at('guard',t).x)
  })
  step(0,[[0,0]])
  step(5,[[0,0]])
  step(6,[[10,0]])
  return positions
 },[12,17,18]],
 ambientCrowd:[['ambientCrowd','worldGrid'],({ambientCrowd,worldGrid})=>{
  const crowd=ambientCrowd({count:10000,from:[0,0,0],to:[40,0,0],duration:200})
  const cell=worldGrid('street').cell(0,0)
  const first=crowd.at(17,100)
  crowd.promote(17,100,cell,'guide')
  return [crowd.remaining,cell.at('guide',100).x===first.position[0]]
 },[9999,true]],
 worldMemory:[['worldMemory'],({worldMemory})=>{
  const forest=worldMemory('demo/forest'),town=worldMemory('demo/town')
  forest.object('gate',{open:true})
  town.object('gate',{open:false})
  return [forest,town].map(zone=>zone.read('object','gate').open)
 },[true,false]],
 simulation:[['worldGrid','simulation'],({worldGrid,simulation})=>{
  const grid=worldGrid('demo',{size:10})
  for(const x of [0,10,20])grid.cell(x,0)
  const advance=simulation(grid,{radius:1,interval:5})
  const calls=[0,0,0]
  for(let t=0;t<=10;t++)advance(t,[[0,0]],cell=>calls[cell.x]++)
  return calls
 },[11,3,0]],
 timeline:[['timeline','worldGrid'],({timeline,worldGrid})=>{
  const cell=worldGrid('demo').cell(0,0),history=timeline(cell)
  cell.npc('guide',0,'walk',[0,0,0],[1,0,0])
  history.record(0)
  cell.npc('guide',10,'stop',[10,0,0])
  history.record(10)
  return [5,10].map(t=>history.at(t).npc('guide').x)
 },[5,10]],
 deliveries:[['deliveries','subscriptions','worldGrid'],({deliveries,subscriptions,worldGrid})=>{
  const grid=worldGrid('demo',{history:1}),cell=grid.cell(0,0)
  const client=subscriptions(),view=client.reader(cell.cursor.scope)
  const send=()=>deliveries(grid.nearby(0,0),client.cursors()).packets[0]
  cell.object('gate',{open:false})
  client.receive(send())
  cell.object('gate',{open:true})
  cell.object('gate',{locked:false})
  const recovery=send()
  client.receive(recovery)
  return [recovery.base===null,view.read('object','gate').open]
 },[true,true]],
 worldGrid:[['worldGrid'],({worldGrid})=>{
  const grid=worldGrid('demo',{size:8})
  for(const x of [-1,0,80])grid.cell(x,0)
  return grid.nearby(0,0,1).map(cell=>cell.x)
 },[0,-1]],
 visualSample:[['visualSample','worldGrid'],({visualSample,worldGrid})=>{
  const cell=worldGrid('demo').cell(0,0)
  const policy={distance:100,error:.001,limit:.1}
  return [0,1.02,2.5].map((x,t)=>visualSample(cell,'guide',t,'walk',[x,0,0],[1,0,0],policy))
 },[true,false,true]],
 patrol:[['patrol'],({patrol})=>{
  const walk=patrol([0,0,0],[10,0,0],10)
  return [0,10,20].map(t=>walk(t).position[0])
 },[0,10,0]],
 movementHost:[['movementHost','proposeMove','worldGrid'],({movementHost,proposeMove,worldGrid})=>{
  const cell=worldGrid('demo').cell(0,0)
  cell.npc('guide',0,'idle',[0,0,0])
  // Demo corridor only. Use authenticated identities and a real sweep in game.
  const host=movementHost(cell,{speed:1,canTraverse:(_,a,b)=>b[0]<=1})
  const job=host.issue('owner','guide',0,1)
  const proposal=proposeMove(job,[1,0,0])
  return ['other','owner','owner'].map(id=>host.accept(id,proposal,1))
 },[false,true,false]]
}
export function worldExample(api){
 if(typeof api!=='string'||!Object.hasOwn(examples,api))throw Error('Unknown world example')
 const [names,run,expected]=examples[api]
 const live=api==='worldMemory'?memory:runtime
 const result=run(live)
 deepStrictEqual(result,expected)
 const path=api==='worldMemory'?'world-memory':'world-runtime'
 const specifier='./scripts/docs/library/'+path+'.mjs'
 const code="import {"+names.join(',')+"} from '"+specifier+"'\nconst demo="+run.toString()+"\nconsole.log(JSON.stringify(demo({"+names.join(',')+"})))"
 const [fixture,skipIf]=criteria[api]
 return {api,fixture,verified:true,result,skipIf,code}
}
