import {mount} from '../problem-run.mjs'
import {worldGrid,npcSimulation} from '../library/world-runtime.mjs'
const demo=({worldGrid,npcSimulation})=>{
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
 }
mount(()=>demo({worldGrid,npcSimulation}))
