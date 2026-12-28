// MIT · Farshore contributors. Cell-owned assets. Run update once per frame.
import {chunks} from './chunks.mjs'

export function worldStream({size=64,radius=1,parallel=2,load,attach,release,onError=console.error}){
 if(![load,attach,release,onError].every(fn=>typeof fn==='function'))throw new TypeError('Expected load, attach, release and onError')
 if(!Number.isInteger(parallel)||parallel<1||parallel>16)throw new RangeError('parallel must be 1..16')
 const windowAt=chunks(size,radius)
 const wanted=new Map()
 let active=0,closed=false,queue=[],index=0
 const cleanup=(value,cell)=>{
   try{release(value,cell)}catch(error){onError(error,cell)}
 }
 function drop(slot){
   wanted.delete(slot.cell.key)
   if(slot.state==='loading')slot.controller.abort()
   if(slot.state==='ready')cleanup(slot.value,slot.cell)
 }
 const invoke=async (...args)=>load(...args)
 async function begin(slot){
   const {cell}=slot
   const current=()=>!closed&&wanted.get(cell.key)===slot
   active++
   slot.state='loading'
   slot.controller=new AbortController()
   try{
     const value=await invoke(cell,slot.controller.signal)
     if(!current()){cleanup(value,cell);return}
     slot.state='ready'
     slot.value=value
     attach(cell,value)
   }catch(error){
     if(!current())return
     const allocated=slot.state==='ready'
     slot.state='failed'
     if(allocated){cleanup(slot.value,cell);delete slot.value}
     onError(error,cell)
   }finally{
     active--
     slot.controller=null
     pump()
   }
 }
 function pump(){
   while(!closed&&active<parallel&&index<queue.length){
     const slot=queue[index++]
     if(slot.state==='queued'&&wanted.get(slot.cell.key)===slot)void begin(slot)
   }
 }
 function update(x,z){
   if(closed)throw Error('Stream disposed')
   const {enter,leave}=windowAt(x,z)
   if(!enter.length&&!leave.length)return
   queue=[];index=0
   for(const cell of leave)drop(wanted.get(cell.key))
   for(const cell of enter)wanted.set(cell.key,{cell,state:'queued'})
   const cx=Math.floor(x/size),cz=Math.floor(z/size)
   const distance=({cell})=>(cell.x-cx)**2+(cell.z-cz)**2
   queue=Array.from(wanted.values()).filter(s=>s.state==='queued').sort((a,b)=>distance(a)-distance(b))
   pump()
 }
 function stats(){
   const counts={active,queued:0,ready:0,failed:0}
   for(const {state} of wanted.values())if(state!=='loading')counts[state]++
   return counts
 }
 function dispose(){
   if(closed)return
   closed=true
   queue=[]
   for(const slot of wanted.values())drop(slot)
 }
 return {update,stats,dispose}
}
