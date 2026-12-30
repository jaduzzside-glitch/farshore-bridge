import {mount} from '../problem-run.mjs'
import {worldMemory} from '../library/world-memory.mjs'
const demo=({worldMemory})=>{
  const forest=worldMemory('demo/forest'),town=worldMemory('demo/town')
  forest.object('gate',{open:true})
  town.object('gate',{open:false})
  return [forest,town].map(zone=>{
   const checkpoint=zone.snapshot()
   return worldMemory(checkpoint.scope,{checkpoint}).read('object','gate').open
  })
 }
mount(()=>demo({worldMemory}))
