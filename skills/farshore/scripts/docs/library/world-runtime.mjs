// MIT License. Local simulation and replication helpers for trusted hosts.
import {worldMemory,memoryReader} from './world-memory.mjs'

function requireValue(condition,message){
 if(!condition)throw new RangeError(message)
}
const tick=t=>Number.isSafeInteger(t)&&t>=0
const finite=n=>Number.isFinite(n)
const xyz=v=>Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>finite(v[i]))

// Stable home cells. Migration between owners is an explicit game decision.
export function worldGrid(session,{size=64,history=256}={}){
 requireValue(typeof session==='string'&&session.length>0&&session.length<=80&&finite(size)&&size>0,'Invalid grid')
 requireValue(tick(history)&&history<=4096,'Invalid history')
 const cells=new Map()
 function index(x){
  const i=Math.floor(x/size)
  requireValue(finite(x)&&Number.isSafeInteger(i)&&Math.abs(i)<Number.MAX_SAFE_INTEGER-64,'Invalid coordinate')
  return i
 }
 function cell(x,z){
  const a=index(x),b=index(z),id=a+','+b
  if(!cells.has(id)){
   const scope=session+'/'+id
   cells.set(id,Object.freeze({x:a,z:b,scope,memory:worldMemory(scope,{history})}))
  }
  return cells.get(id).memory
 }
 function nearby(x,z,radius=1){
  requireValue(tick(radius)&&radius<=64,'Invalid radius')
  const a=index(x),b=index(z),visible=[]
  for(let i=a-radius;i<=a+radius;i++)for(let j=b-radius;j<=b+radius;j++){
   const entry=cells.get(i+','+j)
   if(entry)visible.push({...entry,distance:Math.max(Math.abs(i-a),Math.abs(j-b))})
  }
  return visible.sort((u,v)=>u.distance-v.distance)
 }
 return {cell,nearby,get count(){return cells.size}}
}

// Optional visual approximation. Keep gameplay observations exact.
export function visualSample(memory,id,t,action,position,velocity,{distance=0,error=0,limit=0,refresh=30,critical=false}={}){
 requireValue([distance,error,limit].every(v=>finite(v)&&v>=0)&&tick(refresh)&&refresh>0,'Invalid visual policy')
 const anchor=memory.read('npc',id)
 const tolerance=critical||!anchor||t-anchor.at>=refresh?0:Math.min(limit,distance*error)
 return memory.npc(id,t,action,position,velocity,tolerance)
}

function visibleCells(grid,observers,urgent,radius){
  const active=new Map()
  function include(entry){
   if((active.get(entry.scope)?.distance??Infinity)>entry.distance)active.set(entry.scope,entry)
  }
  for(const [x,z] of observers)for(const entry of grid.nearby(x,z,radius))include(entry)
  for(const [x,z] of urgent)for(const entry of grid.nearby(x,z,0))include(entry)
  return active
}

// Use one scheduler per simulation. Combine observers before dispatching.
export function simulation(grid,{radius=2,interval=10,start=0}={}){
 requireValue(tick(interval)&&interval>0&&tick(start)&&tick(radius)&&radius<=64,'Invalid schedule')
 const last=new Map()
 let now=start
 return function advance(t,observers,run,urgent=[]){
  requireValue(tick(t)&&t>=now&&typeof run==='function','Invalid simulation tick')
  const active=visibleCells(grid,observers,urgent,radius)
  now=t
  let updated=0
  for(const entry of active.values()){
   const previous=last.get(entry.scope)
   const elapsed=t-(previous??start)
   if(previous!==undefined&&(elapsed===0||(entry.distance>0&&elapsed<interval)))continue
   run({...entry,t,elapsed,precise:entry.distance===0})
   last.set(entry.scope,t)
   updated++
  }
  return updated
 }
}

function replaySampler(requiredFacts,requireEvents,requireReplay){
 const validIds=ids=>Array.isArray(ids)&&Array.from(ids).every(id=>typeof id==='string'&&id.trim().length>0)
 requireValue(validIds(requiredFacts)&&typeof requireEvents==='boolean'&&typeof requireReplay==='boolean','Invalid replay requirements')
 // Both streams must agree on the same seed and tick-specific input ID.
 const replayId=v=>Number.isSafeInteger(v)||(typeof v==='string'&&v.trim().length>0)
 let replay=requireReplay?true:undefined,initialSeed
 let trace=requireEvents?true:undefined
 return function sample(row,t){
  const {calls,facts,events,input,seed}=row
  const tagged=Object.hasOwn(row,'input')||Object.hasOwn(row,'seed')
  replay??=tagged
  requireValue(replay===tagged,'Inconsistent replay metadata at tick '+t)
  if(replay){
   requireValue(Object.hasOwn(row,'seed')&&Object.hasOwn(row,'input')&&replayId(input)&&replayId(seed),'Expected input ID and seed at tick '+t)
   initialSeed??=seed
   requireValue(initialSeed===seed,'Replay seed differs at tick '+t)
  }
  requireValue(tick(calls)&&facts&&[Object.prototype,null].includes(Object.getPrototypeOf(facts))&&Object.keys(facts).length>0,'Expected calls and named scalar facts')
  // Validate the snapshot itself so getters cannot change values after the check.
  const snapshot={...facts}
  for(const value of Object.values(snapshot)){
   requireValue(typeof value!=='bigint'&&(!Number.isInteger(value)||Number.isSafeInteger(value)),
    'Unsafe integer fact at tick '+t+'. Supply the original ID as a string before numeric conversion.')
   requireValue(value===null||finite(value)||typeof value==='boolean'||typeof value==='string','Expected calls and named scalar facts')
  }
  requireValue(requiredFacts.every(key=>Object.hasOwn(snapshot,key)),'Missing required fact at tick '+t)
  trace??=events!==undefined
  requireValue(trace?validIds(events):events===undefined,'Expected consistent event arrays from tick zero at tick '+t)
  return {calls,input,seed,facts:snapshot,events:trace?[...events]:[]}
 }
}

// Capture reused tick buffers immediately. No file or network access.
export function replayRecorder(seed){
 const sample=replaySampler([],true,true)
 const rows=[],encoder=new TextEncoder()
 let keys,bytes=2
 function record(t,{input,calls,facts,events}){
  requireValue(t===rows.length,'Expected next tick '+rows.length)
  const snapshot=sample({input,seed,calls,facts,events},t)
  const names=Object.keys(snapshot.facts)
  requireValue(!keys||(keys.length===names.length&&keys.every(k=>Object.hasOwn(snapshot.facts,k))),'Changed facts at tick '+t)
  const row=JSON.stringify({t,...snapshot})
  const total=bytes+(t?1:0)+encoder.encode(row).length
  requireValue(total<=1048576,'Replay exceeds 1 MiB')
  keys??=names
  rows.push(row)
  bytes=total
 }
 function json(expectedTicks){
  requireValue(rows.length>0&&expectedTicks===rows.length,'Incomplete replay')
  return '['+rows.join(',')+']'
 }
 return {record,json}
}

// Compare two isolated, deterministic replays. Only expose the first differing
// field name or event index. Keep event IDs local to each tick.
export function compareSchedules(ticks,reference,candidate,{requiredFacts=[],requireEvents=false,requireReplay=false}={}){
 requireValue(tick(ticks)&&ticks>0&&typeof reference==='function'&&typeof candidate==='function'&&reference!==candidate,'Expected two separate runs')
 const sample=replaySampler(requiredFacts,requireEvents,requireReplay)
 let before=0,after=0,firstMismatch=null
 for(let t=0;t<ticks;t++){
  const a=sample(reference(t),t),b=sample(candidate(t),t)
  requireValue(a.input===b.input,'Replay input differs at tick '+t)
  before+=a.calls
  after+=b.calls
  requireValue(tick(before)&&tick(after),'Call count overflow')
  if(!firstMismatch){
   for(let i=0;i<Math.max(a.events.length,b.events.length);i++){
    if(a.events[i]!==b.events[i]){firstMismatch={t,eventIndex:i};break}
   }
  }
  if(!firstMismatch){
   for(const key of new Set([...Object.keys(a.facts),...Object.keys(b.facts)])){
    if(!Object.hasOwn(a.facts,key)||!Object.hasOwn(b.facts,key)||a.facts[key]!==b.facts[key]){
     firstMismatch={t,key}
     break
    }
   }
  }
 }
 return {before,after,firstMismatch,verdict:firstMismatch?'mismatch':after<before?'fewer-calls':'no-reduction'}
}

// Trusted local projection. No game actions, object fields or authority cross
// into the motion callback. The next update replaces anchors for changed IDs.
function trackMotion(){
 const anchors=new Map()
 let cursor
 function update(memory){
  if(cursor?.motionRev===memory.cursor.rev)return 0
  const {scope,motionRev,base,rows}=memory.motionChanges(cursor)
  if(base===null)anchors.clear()
  for(const row of rows){
   if(row.length===1)anchors.delete(row[0])
   else anchors.set(row[0],row)
  }
  cursor={scope,motionRev}
  return rows.length
 }
 function at(id,t){
  const a=anchors.get(id)
  if(!a)return
  const dt=t-a[1]
  requireValue(tick(t)&&dt>=0,'Invalid projection time')
  const position=[a[2]+dt*a[5],a[3]+dt*a[6],a[4]+dt*a[7]]
  requireValue(xyz(position),'Position out of range')
  return position
 }
 return {update,clear:()=>anchors.clear(),view:Object.freeze({at,ids:()=>anchors.keys(),get count(){return anchors.size}})}
}

// One host per observer group. Only detail() can touch authoritative state.
// Always supply offscreen interactions in urgent. Never use prediction for hits.
export function npcSimulation(grid,{radius=1,interval=5,start=0,detail,motion,sleep=()=>{}}={}){
 requireValue(tick(interval)&&interval>0&&tick(start)&&tick(radius)&&radius<=64,'Invalid schedule')
 requireValue([detail,motion,sleep].every(fn=>typeof fn==='function'),'Expected simulation callbacks')
 const tracked=new Map(),lastDetail=new WeakMap()
 let now=start
 return function step(t,observers,urgent=[]){
  requireValue(tick(t)&&t>=now,'Invalid simulation tick')
  const active=visibleCells(grid,observers,urgent,radius)
  const counts={detail:0,motion:0,sleep:0,rows:0}
  now=t
  for(const scope of tracked.keys())if(!active.has(scope)){
   tracked.get(scope).track?.clear()
   sleep(scope)
   tracked.delete(scope)
   counts.sleep++
  }
  for(const entry of active.values()){
   const {scope,memory,distance}=entry
   const prior=tracked.get(scope)
   const near=distance>0
   const changed=!prior||near!==!!prior.track
   const elapsed=t-(prior?.at??start)
   if(!changed&&elapsed<(near?interval:1))continue
   if(near){
    const track=prior?.track??trackMotion()
    const rows=track.update(memory)
    motion({scope,t,elapsed,entered:changed,view:track.view,rows})
    tracked.set(scope,{at:t,track})
    counts.rows+=rows
    counts.motion++
   }else{
    detail({...entry,t,elapsed:t-(lastDetail.get(memory)??start),entered:changed})
    prior?.track?.clear()
    lastDetail.set(memory,t)
    tracked.set(scope,{at:t})
    counts.detail++
   }
  }
  return counts
 }
}

// Closed-form motion in world units per tick. Sample directly after sleep.
export function patrol(a,b,duration){
 requireValue(xyz(a)&&xyz(b)&&tick(duration)&&duration>0&&tick(2*duration),'Invalid patrol')
 const from=[...a],to=[...b],v=to.map((x,i)=>(x-from[i])/duration)
 requireValue(xyz(v),'Invalid velocity')
 return elapsed=>{
  requireValue(tick(elapsed),'Invalid elapsed ticks')
  const phase=elapsed%(2*duration)
  const forward=phase<duration
  const velocity=forward?[...v]:v.map(n=>-n||0)
  const position=(forward?from:to).map((x,i)=>x+velocity[i]*(phase%duration))
  return {position,velocity}
 }
}
export function accelerate(position,velocity,acceleration,elapsed){
 requireValue([position,velocity,acceleration].every(xyz)&&tick(elapsed),'Invalid motion')
 const v=velocity.map((x,i)=>x+acceleration[i]*elapsed)
 const p=position.map((x,i)=>x+(velocity[i]+v[i])*.5*elapsed)
 requireValue(xyz(v)&&xyz(p),'Motion out of range')
 return {position:p,velocity:v}
}
export function bounce(velocity,normal,restitution=1){
 requireValue(xyz(velocity)&&xyz(normal)&&finite(restitution)&&restitution>=0&&restitution<=1,'Invalid impact')
 const length=Math.hypot(...normal)
 requireValue(length>0&&finite(length),'Invalid normal')
 const unit=normal.map(x=>x/length)
 const closing=Math.min(0,velocity.reduce((sum,x,i)=>sum+x*unit[i],0))
 const result=velocity.map((x,i)=>x-(1+restitution)*closing*unit[i])
 requireValue(xyz(result),'Impact out of range')
 return result
}

// Only include authorized scopes. Budget covers the UTF-8 JSON packet array.
export function deliveries(entries,cursors,{budget=65536,priority=()=>0}={}){
 requireValue(tick(budget)&&budget>=2,'Invalid byte budget')
 const packets=[],deferred=[]
 let bytes=2
 const ranked=entries.map(entry=>({entry,rank:priority(entry)}))
 for(const {rank} of ranked)requireValue(finite(rank),'Invalid priority')
 ranked.sort((a,b)=>b.rank-a.rank||a.entry.distance-b.entry.distance)
 const seen=new Set()
 for(const {entry:{scope,memory}} of ranked){
  if(seen.has(scope))continue
  seen.add(scope)
  const cursor=cursors.get(scope)
  requireValue(memory.cursor.scope===scope&&(!cursor||cursor.scope===scope),'Wrong delivery scope')
  if(cursor?.rev===memory.cursor.rev)continue
  const packet=memory.changes(cursor)
  const size=new TextEncoder().encode(JSON.stringify(packet)).length
  const extra=size+(packets.length?1:0)
  if(bytes+extra>budget){deferred.push({scope,minimumBytes:size+2});continue}
  packets.push(packet)
  bytes+=extra
 }
 return {packets,bytes,deferred}
}

// Each acknowledged cursor belongs to one receiver. Lost packets get retried.
// A gap invalidates only that scope's acknowledgment, triggering a snapshot.
export function subscriptions(){
 const readers=new Map(),reset=new Set()
 return {
  reader(scope){
   if(!readers.has(scope))readers.set(scope,memoryReader(scope))
   return readers.get(scope)
  },
  cursors(){
   const out=new Map()
   for(const [scope,r] of readers)if(r.cursor&&!reset.has(scope))out.set(scope,r.cursor)
   return out
  },
  forget(scope){readers.delete(scope);reset.delete(scope)},
  receive(packet){
   const r=readers.get(packet?.scope)
   requireValue(r,'Unsubscribed scope')
   if(packet.base!==null&&packet.rev>(r.cursor?.rev??-1)&&(!r.cursor||packet.base!==r.cursor.rev)){
    reset.add(packet.scope)
    return false
   }
   const applied=r.accept(packet)
   if(applied)reset.delete(packet.scope)
   return applied
  }
 }
}

// Record at the end of each simulation tick. Save sealed segments locally
// before eviction when older states must remain queryable.
export function timeline(memory,{stride=64,keep=4,onEvict=()=>{}}={}){
 requireValue(tick(stride)&&stride>0&&tick(keep)&&keep>0&&typeof onEvict==='function','Invalid retention')
 const segments=[]
 let cursor,last=-1
 function record(t){
  requireValue(tick(t)&&t>last,'Expected increasing tick')
  let segment=segments.at(-1)
  if(cursor?.rev!==memory.cursor.rev){
   const packet=segment&&segment.frames.length<stride?memory.changes(cursor):memory.snapshot()
   if(packet.base===null){
    if(segments.length===keep){
     onEvict(structuredClone(segments[0]))
     segments.shift()
    }
    segment={frames:[]}
    segments.push(segment)
   }
   segment.frames.push({t,packet})
   cursor={scope:packet.scope,rev:packet.rev}
  }
  segment.until=last=t
 }
 function save(){return structuredClone(segments)}
 return {record,save,at:t=>replay(segments,t)}
}

export function replay(segments,t){
 requireValue(tick(t),'Invalid tick')
 const segment=segments.find(s=>s.frames[0].t<=t&&t<=s.until)
 requireValue(segment,'Tick outside retained history')
 const reader=memoryReader(segment.frames[0].packet.scope)
 let last=-1
 for(const frame of segment.frames){
  if(frame.t>t)break
  requireValue(tick(frame.t)&&frame.t>last&&reader.accept(frame.packet),'Invalid recording')
  last=frame.t
 }
 return {read:reader.read,npc:id=>reader.at(id,t)}
}

// Client proposes one straight segment. Only the host commits movement.
// The caller supplies authenticated identities, authoritative ticks and
// swept collision checks. No client object, inventory or action is applied.
export function proposeMove(job,direction){
 requireValue(xyz(direction),'Invalid direction')
 const length=Math.max(1,Math.hypot(...direction))
 const delta=direction.map(n=>n/length*job.range)
 requireValue(xyz(delta),'Invalid displacement')
 return {scope:job.scope,epoch:job.epoch,seq:job.seq,id:job.id,delta}
}
export function movementHost(memory,{speed,canTraverse}){
 requireValue(finite(speed)&&speed>0&&typeof canTraverse==='function','Expected speed and sweep test')
 const pending=new Map()
 const epoch=crypto.getRandomValues(new Uint32Array(4)).join('-')
 let seq=0,knownRev=memory.cursor.rev
 // External writes invalidate pending jobs. Our own commits can coexist
 // because each segment is swept against the current world at acceptance.
 function reconcile(){
  const {rev}=memory.cursor
  if(knownRev!==rev)pending.clear()
  knownRev=rev
 }
 function issue(owner,id,from,to){
  requireValue(typeof owner==='string'&&owner.length>0&&tick(from)&&tick(to)&&to>from,'Invalid assignment')
  requireValue(from>=memory.observedAt(id),'Overlapping ticks')
  const state=memory.at(id,from)
  requireValue(state&&finite((to-from)*speed)&&tick(seq+1),'Invalid movement range')
  const job={scope:memory.cursor.scope,epoch,seq:++seq,id,from,to,range:(to-from)*speed,origin:[state.x,state.y,state.z]}
  reconcile()
  pending.set(id,{job,owner})
  return structuredClone(job)
 }
 function accept(owner,proposal,now){
  reconcile()
  const task=pending.get(proposal?.id)
  if(!task||task.owner!==owner)return false
  const {job}=task,rev=knownRev
  const {scope,seq,delta}=proposal
  if(proposal.epoch!==epoch||seq!==job.seq||scope!==job.scope||now!==job.to||!xyz(delta))return false
  if(memory.observedAt(job.id)>job.from)return false
  if(Math.hypot(...delta)>job.range*(1+Number.EPSILON*4))return false
  const end=job.origin.map((x,i)=>x+delta[i])
  // At large coordinates a rounded endpoint may exceed the permitted range.
  if(!xyz(end)||Math.hypot(...end.map((x,i)=>x-job.origin[i]))>job.range*(1+1e-9))return false
  if(canTraverse(job.id,[...job.origin],[...end],job.from,now)!==true)return false
  if(memory.cursor.rev!==rev||pending.get(job.id)!==task||memory.observedAt(job.id)>job.from)return false
  memory.npc(job.id,now,'idle',end)
  knownRev=memory.cursor.rev
  pending.delete(job.id)
  return true
 }
 return {issue,accept,cancel:id=>pending.delete(id)}
}

// One reversible patrol lane for interchangeable background extras.
// Store exceptions only. An interaction promotes a slot to a real, stopped NPC.
export function ambientCrowd({count,from,to,duration,seed=0,claimed=[]}){
 requireValue(tick(count)&&count>0&&count<=0xffffffff&&tick(seed)&&seed<=0xffffffff,'Invalid crowd')
 const walk=patrol(from,to,duration)
 const a=[...from],b=[...to],period=2*duration
 requireValue(tick(period*2)&&Array.isArray(claimed),'Invalid crowd clock')
 const removed=new Set(claimed)
 const slotValid=i=>tick(i)&&i<count
 requireValue(removed.size===claimed.length&&claimed.every(slotValid),'Invalid crowd slots')
 function at(slot,t){
  requireValue(slotValid(slot)&&tick(t),'Invalid crowd sample')
  if(removed.has(slot))return
  // Fixed phase per slot. Never step the whole crowd when a zone wakes.
  const phase=Math.floor(((Math.imul(slot,2654435761)+seed)>>>0)/4294967296*period)
  return walk(t%period+phase)
 }
 function promote(slot,t,memory,id){
  const sample=at(slot,t)
  requireValue(sample&&!memory.read('npc',id),'Slot or NPC already taken')
  memory.npc(id,t,'idle',sample.position)
  removed.add(slot)
 }
 return {
  at,promote,get remaining(){return count-removed.size},
  snapshot:()=>({count,from:[...a],to:[...b],duration,seed,claimed:[...removed]})
 }
}
