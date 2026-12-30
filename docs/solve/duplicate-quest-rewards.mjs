import {mount} from '../problem-run.mjs'
import {compareSchedules,worldGrid,simulation} from '../library/world-runtime.mjs'
const demo=({compareSchedules,worldGrid,simulation})=>{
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
 }
mount(()=>demo({compareSchedules,worldGrid,simulation}))
