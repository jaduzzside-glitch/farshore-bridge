// MIT License. One local writer per world or explicitly shared journey.
const check=(ok,message)=>{if(!ok)throw Error(message)}
function key(s){
 check(typeof s==='string'&&s.length>0&&s.length<=128&&!['__proto__','constructor','prototype'].includes(s),'Invalid memory key')
 return s
}
function tick(t){
 check(Number.isSafeInteger(t)&&t>=0,'Expected a nonnegative simulation tick')
 return t
}
function fields(data){
 check(data&&typeof data==='object'&&!Array.isArray(data)&&Object.getPrototypeOf(data)===Object.prototype,'Expected flat state')
 const entries=Object.entries(data)
 check(entries.length>0&&entries.length<=64,'Expected 1–64 fields')
 for(const [k,v] of entries){
  key(k)
  check(typeof v==='boolean'||Number.isFinite(v)||(typeof v==='string'&&v.length<=512),'Expected finite numbers, flags or short strings')
 }
 return data
}
const axes=['x','y','z']
function motion(state){
 const {at,action}=state
 tick(at)
 key(action)
 check(Object.keys(state).length===8&&axes.every(k=>Number.isFinite(state[k])&&Number.isFinite(state['v'+k])),'Expected XYZ position and velocity')
 return state
}
function predict(state,at){
 check(tick(at)>=state.at,'Stale NPC tick')
 const next={...state,at}
 for(const k of axes)next[k]+=state['v'+k]*(at-state.at)
 return motion(next)
}
function entity(kind,id){
 check(kind==='npc'||kind==='object','Unknown entity kind')
 return kind+'/'+key(id)
}
function merge(previous,kind,set){
 const next=fields({...previous,...fields(set)})
 return kind==='npc'?motion(next):next
}

function access(records){
 return {
  read(kind,id){
   const value=records.get(entity(kind,id))
   return value&&{...value}
  },
  at(id,time){
   const state=records.get(entity('npc',id))
   return state&&predict(state,time)
  }
 }
}

// Each scope includes a unique session ID. Do not reuse it after a reset.
export function worldMemory(scope,{history=256,checkpoint}={}){
 key(scope)
 check(Number.isInteger(history)&&history>=0&&history<=4096,'Invalid history size')
 const records=new Map(),log=[],seen=new Map()
 let revision=0
 if(checkpoint!==undefined){
  check(checkpoint?.scope===scope&&checkpoint.v===1&&checkpoint.base===null&&Array.isArray(checkpoint.rows),'Expected matching checkpoint')
  revision=tick(checkpoint.rev)
  for(const [kind,id,set] of checkpoint.rows){
   const k=entity(kind,id)
   check(!records.has(k),'Duplicate checkpoint entry')
   records.set(k,merge(undefined,kind,set))
   if(kind==='npc')seen.set(id,set.at)
  }
  check(records.size<=revision,'Invalid checkpoint revision')
 }
 let lastMotion=revision
 const moved=(kind,patch)=>kind==='npc'&&(!patch||Object.keys(patch).some(field=>field!=='action'))
 function commit(kind,id,set){
  const k=entity(kind,id),old=records.get(k)
  if(set===null&&!old)return false
  const next=set===null?null:merge(old,kind,set)
  const patch=next&&Object.fromEntries(Object.entries(next).filter(([field,value])=>old?.[field]!==value))
  if(patch&&!Object.keys(patch).length)return false
  tick(revision+1)
  if(next)records.set(k,next)
  else records.delete(k)
  if(history)log[revision%history]=[kind,id,patch]
  revision++
  if(moved(kind,patch))lastMotion=revision
  return true
 }
 // Projection for adjacent cells. Reuse the NPC index and the bounded edit log.
 // Each changed NPC gets an absolute anchor so missed intermediate turns cannot drift.
 function motionChanges(cursor){
  if(cursor)check(cursor.scope===scope,'Wrong motion stream')
  const rev=cursor?.motionRev
  if(Number.isSafeInteger(rev)&&rev>=lastMotion&&rev<=revision)return {scope,motionRev:revision,base:rev,rows:[]}
  const full=!Number.isSafeInteger(rev)||rev<revision-log.length||rev>revision
  const ids=full?seen.keys():new Set()
  if(!full)for(let i=rev;i<revision;i++){
   const [kind,id,patch]=log[i%history]
   if(moved(kind,patch))ids.add(id)
  }
  const rows=[]
  for(const id of ids){
   const s=records.get('npc/'+id)
   rows.push(s?[id,s.at,s.x,s.y,s.z,s.vx,s.vy,s.vz]:[id])
  }
  return {scope,motionRev:revision,base:full?null:rev,rows}
 }
 function snapshot(){
  const rows=[]
  for(const [k,state] of records){
   const i=k.indexOf('/')
   rows.push([k.slice(0,i),k.slice(i+1),{...state}])
  }
  return {v:1,scope,base:null,rev:revision,rows}
 }
 function changes(cursor){
  if(cursor)check(cursor.scope===scope,'Wrong memory stream')
  if(!cursor||!Number.isSafeInteger(cursor.rev)||cursor.rev<revision-log.length||cursor.rev>revision)return snapshot()
  const rows=[]
  for(let i=cursor.rev;i<revision;i++){
   const [kind,id,set]=log[i%history]
   rows.push([kind,id,set&&{...set}])
  }
  return {v:1,scope,base:cursor.rev,rev:revision,rows}
 }
 return {
  snapshot,changes,motionChanges,
  observedAt(id){
   const state=records.get(entity('npc',id))
   return seen.get(id)??state?.at
  },
  get cursor(){return {scope,rev:revision}},
  ...access(records),
  object(id,patch){fields(patch);return commit('object',id,patch)},
  remove(kind,id){
   const changed=commit(kind,id,null)
   if(changed&&kind==='npc')seen.delete(id)
   return changed
  },
  npc(id,at,action,position,velocity=[0,0,0],tolerance=0){
   check(Number.isFinite(tolerance)&&tolerance>=0,'Invalid tolerance')
   check([position,velocity].every(v=>Array.isArray(v)&&v.length===3),'Expected two XYZ vectors')
   const [x,y,z]=position,[vx,vy,vz]=velocity
   const next=motion({at,action,x,y,z,vx,vy,vz})
   const old=records.get(entity('npc',id))
   if(old)check(at>=(seen.get(id)??old.at),'Stale NPC tick')
   if(old&&old.action===action&&old.vx===vx&&old.vy===vy&&old.vz===vz){
    const expected=predict(old,at)
    if(Math.hypot(expected.x-x,expected.y-y,expected.z-z)<=tolerance){seen.set(id,at);return false}
   }
   const changed=commit('npc',id,next)
   seen.set(id,at)
   return changed
  },

 }
}

// Read-only receiver. Validate a whole packet before committing any row.
export function memoryReader(scope){
 key(scope)
 const records=new Map()
 let rev=-1
 return {
  get cursor(){return rev<0?undefined:{scope,rev}},
  ...access(records),
  accept(packet){
   check(packet?.v===1&&packet.scope===scope,'Wrong memory stream')
   const {base,rows}=packet,end=tick(packet.rev)
   if(end<=rev)return false
   const full=base===null
   check(Array.isArray(rows)&&(full?rows.length<=end:rev>=0&&base===rev&&end-rev===rows.length),'Missing memory update. Request a snapshot')
   const staged=new Map()
   for(const [kind,id,set] of rows){
    const k=entity(kind,id)
    if(full)check(set!==null&&!staged.has(k),'Invalid snapshot row')
    const old=staged.has(k)?staged.get(k):full?undefined:records.get(k)
    if(set===null)check(old,'Unknown deletion')
    staged.set(k,set===null?null:merge(old,kind,set))
   }
   if(full)records.clear()
   for(const [k,state] of staged)if(state)records.set(k,state);else records.delete(k)
   rev=end
   return true
  }
 }
}
