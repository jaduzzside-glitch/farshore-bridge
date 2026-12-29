import test from 'node:test'
import assert from 'node:assert/strict'
import {worldMemory,memoryReader} from '../world-memory.mjs'
import * as runtime from '../world-runtime.mjs'

test('only a dirty cell needs a snapshot on history expiry',()=>{
 const g=runtime.worldGrid('test',{size:10})
 for(let i=0;i<10000;i++)g.cell(Math.floor(i/100)*10,0).object('door'+i,{open:false})
 const readers=new Map()
 const sync=()=>{
  let rows=0
  for(const {scope,memory} of g.nearby(500,0,50)){
   const r=readers.get(scope)??memoryReader(scope)
   if(r.cursor?.rev===memory.cursor.rev)continue
   const p=memory.changes(r.cursor)
   r.accept(p)
   readers.set(scope,r)
   rows+=p.rows.length
  }
  return rows
 }
 assert.equal(sync(),10000)
 for(let i=0;i<257;i++)g.cell(0,0).object('door0',{open:i%2===0})
 assert.equal(sync(),100)
 assert.equal(sync(),0)
 for(let i=0;i<10000;i++){
  const m=g.cell(Math.floor(i/100)*10,0)
  assert.equal(readers.get(m.cursor.scope).read('object','door'+i).open,i===0)
 }
 assert.equal(g.nearby(-0.1,0,0).length,0)
 assert.equal(g.count,100)
 assert.notEqual(g.cell(-0.1,0),g.cell(0,0))
 assert.throws(()=>g.nearby(Infinity,0))
})

test('bounded visual error uses the last transmitted anchor, never hides turns or critical updates',()=>{
 const m=worldMemory('fx')
 const sample=(t,x,opts={},action='walk')=>runtime.visualSample(m,'a',t,action,[x,0,0],[1,0,0],{distance:100,error:.001,limit:.1,refresh:5,...opts})
 assert(sample(0,0))
 assert.equal(sample(1,1.05),false)
 assert.equal(sample(2,2.09),false)
 assert(sample(3,3.11))
 assert(sample(4,4.12,{critical:true}))
 assert(sample(5,5.12,{},'run'))
 assert(sample(6,6.13,{distance:1},'run'))
 assert(sample(11,11.14,{},'run'))
 assert.throws(()=>sample(10,10))
 assert.throws(()=>sample(12,12,{limit:Infinity}))
 assert(m.npc('a',12,'run',[12.141,0,0],[1,0,0]))
})

test('observers share work, remote cells sleep and urgent events wake a cell',()=>{
 const g=runtime.worldGrid('world',{size:1})
 for(let i=0;i<3;i++)g.cell(i,0)
 const step=runtime.simulation(g,{radius:1,interval:5})
 const seen=[[],[],[]],run=e=>seen[e.x].push(e.elapsed)
 for(let i=0;i<=10;i++)step(i,[[0,0],[0,0]],run,i===3?[[2,0]]:[])
 assert.deepEqual(seen.map(x=>x.length),[11,3,1])
 step(100,[[1,0],[2,0]],run)
 assert.deepEqual(seen[2],[3,97])
 assert.throws(()=>step(99,[],run))
})

test('direct motion agrees with tick stepping after a long absence',()=>{
 const walk=runtime.patrol([0,0,0],[10,0,0],10)
 let x=0,dx=1
 for(let t=0;t<=10000;t++){
  const p=walk(t)
  assert.equal(p.position[0],x)
  assert.equal(p.velocity[0],dx)
  x+=dx
  if(x===10||x===0)dx=-dx
 }
 assert.deepEqual(runtime.accelerate([0,20,0],[1,0,0],[0,-2,0],4),{position:[4,4,0],velocity:[1,-8,0]})
 assert.deepEqual(runtime.bounce([1,-8,0],[0,2,0],.5),[1,4,0])
 assert.deepEqual(runtime.bounce([1,4,0],[0,2,0]),[1,4,0])
 assert.throws(()=>runtime.bounce([0,0,0],[0,0,0]))
})

test('priority, UTF-8 budget, lost packet repair and unsubscribe',()=>{
 const g=runtime.worldGrid('s',{size:1}),sub=runtime.subscriptions()
 const a=g.cell(0,0),b=g.cell(1,0)
 a.object('a',{name:'숲'})
 b.object('b',{name:'문'})
 const entries=g.nearby(0,0)
 for(const e of entries)sub.reader(e.scope)
 const send=opts=>runtime.deliveries(entries,sub.cursors(),opts)
 const tiny=send({budget:2})
 const only=send({budget:tiny.deferred[1].minimumBytes,priority:e=>e.x})
 assert.equal(only.packets.length,1)
 assert.equal(only.bytes,Buffer.byteLength(JSON.stringify(only.packets)))
 assert.equal(only.packets[0].scope,b.cursor.scope)
 sub.receive(only.packets[0])
 sub.receive(send().packets[0])
 const old=a.cursor
 a.object('a',{name:'길'})
 const lost=a.cursor
 a.object('a',{name:'집'})
 assert.equal(sub.receive(a.changes(lost)),false)
 const repair=send()
 assert.equal(repair.packets.length,1)
 assert.equal(repair.packets[0].base,null)
 sub.receive(repair.packets[0])
 assert.equal(sub.receive(a.changes(old)),false)
 assert.equal(send().packets.length,0)
 sub.forget(a.cursor.scope)
 assert.throws(()=>sub.receive(a.snapshot()))
})

test('recall before turns, stop, despawn, checkpoint eviction and JSON reload',()=>{
 const m=worldMemory('history',{history:1}),archive=[]
 const h=runtime.timeline(m,{stride:2,keep:1,onEvict:s=>archive.push(s)})
 for(let i=0;i<=10000;i++){
  if(i===0)m.npc('guard',0,'walk',[0,0,0],[1,0,0])
  if(i===2300)m.object('bridge',{open:true})
  if(i===5000)m.npc('guard',i,'stop',[5000,0,0])
  if(i===8000)m.remove('npc','guard')
  h.record(i)
 }
 assert.throws(()=>h.at(2500))
 const saved=JSON.parse(JSON.stringify([...archive,...h.save()]))
 assert.equal(runtime.replay(saved,2500).npc('guard').x,2500)
 assert.equal(runtime.replay(saved,7000).npc('guard').x,5000)
 assert.equal(runtime.replay(saved,2299).read('object','bridge'),undefined)
 assert.equal(h.at(10000).npc('guard'),undefined)
 assert.equal(h.at(10000).read('object','bridge').open,true)
 assert.equal(saved.flatMap(s=>s.frames).length,4)
 assert.throws(()=>h.record(9999))
})

import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
test('worker proposes motion, host rejects replay, blocked segments, stale or unauthorized changes',async()=>{
 const w=worldMemory('town')
 w.npc('g',0,'idle',[0,0,0])
 const host=runtime.movementHost(w,{speed:2,canTraverse:(id,a,b)=>b[2]===0})
 const job=host.issue('alice','g',0,2)
 const worker=new Worker(new URL('./move-worker.mjs',import.meta.url),{workerData:job})
 const [p]=await once(worker,'message')
 assert.equal(host.accept('bob',p,2),false)
 assert.equal(host.accept('alice',p,1),false)
 for(const delta of [[5,0,0],[0,0,1],[NaN,0,0]])assert.equal(host.accept('alice',{...p,delta},2),false)
 assert.equal(w.at('g',2).x,0)
 assert(host.accept('alice',{...p,action:'buy'},2))
 assert.equal(w.at('g',2).x,4)
 assert.equal(w.at('g',2).action,'idle')
 assert.equal(host.accept('alice',p,2),false)
 assert.throws(()=>host.issue('alice','g',1,3))
 const next=host.issue('alice','g',2,3)
 w.object('gate',{locked:true})
 assert.equal(host.accept('alice',runtime.proposeMove(next,[1,0,0]),3),false)
})

test('two independent assignments can commit in one cell in either order',()=>{
 const m=worldMemory('shared')
 for(const id of ['a','b'])m.npc(id,0,'idle',[0,0,0])
 const host=runtime.movementHost(m,{speed:1,canTraverse:()=>true})
 const jobs=['a','b'].map(id=>runtime.proposeMove(host.issue(id,id,0,1),[1,0,0]))
 for(const p of jobs.reverse())assert(host.accept(p.id,p,1))
})

test('stale observations invalidate assignments even when prediction skipped the write',()=>{
 const w=worldMemory('late')
 w.npc('a',0,'walk',[0,0,0],[1,0,0])
 const h=runtime.movementHost(w,{speed:1,canTraverse:()=>true})
 const j=h.issue('a','a',0,1)
 assert.equal(w.npc('a',2,'walk',[2,0,0],[1,0,0]),false)
 assert.equal(h.accept('a',runtime.proposeMove(j,[1,0,0]),1),false)
 assert.throws(()=>h.issue('a','a',1,2))
 assert.equal(w.at('a',2).x,2)
})
test('rounded endpoints, old host packets and cancelled assignments cannot move an actor',()=>{
 const w=worldMemory('large')
 w.npc('a',0,'idle',[1e16,0,0])
 const create=()=>runtime.movementHost(w,{speed:1.1,canTraverse:()=>true})
 const stale=create().issue('a','a',0,1)
 const h=create(),fresh=h.issue('a','a',0,1)
 assert.equal(h.accept('a',runtime.proposeMove(stale,[0,0,1]),1),false)
 assert.equal(h.accept('a',runtime.proposeMove(fresh,[1,0,0]),1),false)
 h.cancel('a')
 assert.equal(h.accept('a',runtime.proposeMove(fresh,[0,0,1]),1),false)
 assert.equal(w.cursor.rev,1)
})

test('evicted segments replay mixed actions, deletion, recreation and log overflow',()=>{
 const w=worldMemory('recorded',{history:2}),older=[]
 const line=runtime.timeline(w,{keep:2,stride:8,onEvict:s=>older.push(s)})
 const expected=[]
 for(let t=0;t<1000;t++){
  if(t%13===0)w.remove('object','flag')
  else if(t%7===0)w.object('flag',{value:t})
  if(t%29===0)w.remove('npc','g')
  else if(t%5===0)w.npc('g',t,'run',[t,1,0],[1,0,0])
  if(t%31===0)for(let j=0;j<4;j++)w.object('switch',{index:j})
  line.record(t)
  expected.push([w.read('object','flag'),w.at('g',t),w.read('object','switch')])
 }
 const log=JSON.parse(JSON.stringify([...older,...line.save()]))
 for(const [t,state] of expected.entries()){
  const past=runtime.replay(log,t)
  assert.deepEqual([past.read('object','flag'),past.npc('g'),past.read('object','switch')],state)
 }
})
