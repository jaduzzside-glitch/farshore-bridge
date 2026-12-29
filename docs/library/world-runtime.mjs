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

// Use one scheduler per simulation. Combine observers before dispatching.
export function simulation(grid,{radius=2,interval=10,start=0}={}){
 requireValue(tick(interval)&&interval>0&&tick(start)&&tick(radius)&&radius<=64,'Invalid schedule')
 const last=new Map()
 let now=start
 return function advance(t,observers,run,urgent=[]){
  requireValue(tick(t)&&t>=now&&typeof run==='function','Invalid simulation tick')
  const active=new Map()
  function include(entry){
   if((active.get(entry.scope)?.distance??Infinity)>entry.distance)active.set(entry.scope,entry)
  }
  for(const [x,z] of observers)for(const entry of grid.nearby(x,z,radius))include(entry)
  for(const [x,z] of urgent)for(const entry of grid.nearby(x,z,0))include(entry)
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
