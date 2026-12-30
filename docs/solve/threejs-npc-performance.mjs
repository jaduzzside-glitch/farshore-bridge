import {mount} from '../problem-run.mjs'
import {worldGrid,simulation} from '../library/world-runtime.mjs'
const demo=({worldGrid,simulation})=>{
  const grid=worldGrid('demo',{size:10})
  for(const x of [0,10,20])grid.cell(x,0)
  const advance=simulation(grid,{radius:1,interval:5})
  const calls=[0,0,0]
  for(let t=0;t<=10;t++)advance(t,[[0,0]],cell=>calls[cell.x]++)
  return calls
 }
mount(()=>demo({worldGrid,simulation}))
