import {mount} from '../problem-run.mjs'
import {ambientCrowd,worldGrid} from '../library/world-runtime.mjs'
const demo=({ambientCrowd,worldGrid})=>{
  const crowd=ambientCrowd({count:10000,from:[0,0,0],to:[40,0,0],duration:200})
  const cell=worldGrid('street').cell(0,0)
  const first=crowd.at(17,100)
  crowd.promote(17,100,cell,'guide')
  return [crowd.remaining,cell.at('guide',100).x===first.position[0]]
 }
mount(()=>demo({ambientCrowd,worldGrid}))
