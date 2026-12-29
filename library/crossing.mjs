import {interpretCrossing} from './performance.mjs'

export async function roundTrip(page){
 await page.evaluate(()=>{
  if(typeof window.crossingReport!=='function')throw Error('Expose window.crossingReport = () => edge.report() on a continuous corridor')
  const first=window.__farshoreSample()
  const read=()=>window.crossingReport()
  if(!first||read().crossings!==0)throw Error('Start on the approach side')
  let prev=first
  const counts={approach:[],boundary:[]}
  const seen={}
  const initial=read()
  for(const key of Object.keys(counts))seen[key]=initial.frames[key]?.count||0
  window.__farshoreTrip=()=>{
   const s=window.__farshoreSample(),r=read()
   if(!s||String(s.css)!==String(first.css)||String(s.buffer)!==String(first.buffer)||s.antialias!==first.antialias)throw Error('Canvas or quality changed during crossing')
   if(r.state==='failed'||r.state==='disposed')throw Error('Boundary unavailable')
   for(const key of Object.keys(counts)){
    const n=r.frames[key]?.count||0
    if(n>seen[key]){
     if(s.draws>prev.draws)counts[key].push((s.draws-prev.draws)/(n-seen[key]))
    }
    seen[key]=n
   }
   prev=s
   return r.crossings
  }
  window.__farshoreFinish=()=>{
   const {loadMs,buildMs,crossings,frames,blockedMs=null}=read()
   function phase(key){
    const data=counts[key]
    if(data.length<5)throw Error('Too few WebGL samples on '+key)
    const {count,p95ms,worstMs,over50ms}=frames[key]
    return {count,p95ms,worstMs,over50ms,drawsPerFrame:+(data.reduce((a,b)=>a+b,0)/data.length).toFixed(1)}
   }
   return {crossings,loadMs,buildMs,blockedMs,approach:phase('approach'),boundary:phase('boundary')}
  }
 })
 for(const [key,target] of [['w',1],['s',2]]){
  await page.keyboard.down(key)
  try{
   await page.waitForFunction(target=>{
    if(window.__farshoreTrip()<target)return false
    const now=performance.now()
    if(window.__farshoreMark?.target!==target)window.__farshoreMark={target,now}
    return now-window.__farshoreMark.now>=450
   },target,{timeout:15000})
  }finally{await page.keyboard.up(key)}
 }
 return interpretCrossing(await page.evaluate(()=>window.__farshoreFinish()))
}
