// MIT. Call once per visible frame with elapsed milliseconds, before rendering.
// Recreate on viewport, display density or preference changes.
const profiles={
 smooth:{budget:1000000,cap:1.15,floor:.55,target:60},
 auto:{budget:2500000,cap:1.75,floor:.65,target:60},
 sharp:{budget:4200000,cap:2.25,floor:.85,target:40}
}
export function quality({profile='auto',width=1280,height=720,dpr=1}={}){
 if(!Object.hasOwn(profiles,profile)||![width,height,dpr].every(n=>Number.isFinite(n)&&n>0&&n<=65536))throw new RangeError('Invalid rendering profile or viewport')
 const {budget,cap,floor,target}=profiles[profile]
 const max=Math.min(cap,Math.sqrt(budget/(width*height)),profile==='sharp'?Math.max(1.5,dpr):dpr)
 const min=Math.min(max,floor)
 let ratio=max,fast=0,slow=0,total=0,samples=[],hold=0
 let report={profile,ratio,target,fps:null,p95:null}
 return function sample(ms){
   if(!Number.isFinite(ms)||ms<=0||ms>1000){
     samples=[];total=fast=slow=0
     return report
   }
   samples.push(ms);total+=ms
   if(total<500||samples.length<4)return report
   const fps=1000*samples.length/total
   const p95=samples.sort((a,b)=>a-b)[Math.ceil(samples.length*.95)-1]
   const bad=fps<target*.86||p95>1800/target
   slow=bad?slow+1:0
   fast=!bad&&fps>=target*.96&&p95<1250/target?fast+1:0
   if(hold)hold--
   if(slow>=2&&ratio>min){
     ratio=Math.max(min,ratio*.8)
     slow=0;hold=8
   }else if(!hold&&fast>=6&&ratio<max){
     ratio=Math.min(max,ratio+.08)
     fast=0
   }
   report={profile,ratio,target,fps:Math.round(fps),p95:Math.round(p95*10)/10,
     checkOtherCosts:bad&&ratio===min}
   samples=[];total=0
   return report
 }
}

// One explicit test on a running, direct WebGLRenderer. Keep scene and viewport fixed.
// Compare normal → 70% linear resolution → normal, discarding transition frames.
const active=new WeakSet()
export async function probe(renderer,{signal}={}){
 if(active.has(renderer))throw Error('Probe already running')
 const original=renderer.getPixelRatio()
 const info=renderer.info.render
 if(renderer.xr?.isPresenting||!Number.isFinite(info.frame)||!(original>0))throw Error('Expected an active non-XR WebGLRenderer')
 const canvas=renderer.domElement
 const initial=[canvas.width,canvas.height]
 if(initial.some(n=>!(n>=16)))throw Error('Canvas too small')
 let ratio=original,raf,timer,abort
 const stop=()=>{cancelAnimationFrame(raf);clearTimeout(timer);signal?.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',abort);window.removeEventListener('resize',abort)}
 const change=value=>{
   if(renderer.getPixelRatio()!==ratio)throw Error('Another controller changed resolution')
   if(ratio!==value){ratio=value;renderer.setPixelRatio(value)}
 }
 function windowStats(){
   return new Promise((resolve,reject)=>{
     const width=canvas.width,height=canvas.height
     const times=[]
     let last=null,frame=info.frame,skip=4,elapsed=0
     abort=()=>reject(Error('Probe interrupted'))
     if(signal?.aborted||document.hidden)return abort()
     document.addEventListener('visibilitychange',abort)
     window.addEventListener('resize',abort)
     signal?.addEventListener('abort',abort)
     timer=setTimeout(()=>reject(Error('Too few frames to measure')),6500)
     function tick(now){
       if(renderer.xr?.isPresenting||renderer.getPixelRatio()!==ratio||width!==canvas.width||height!==canvas.height)return abort()
       if(frame!==info.frame){
         frame=info.frame
         if(skip--<=0&&last!==null){times.push(now-last);elapsed+=now-last}
         last=now
       }
       if(times.length<12||(times.length<120&&elapsed<900)){
         raf=requestAnimationFrame(tick);return
       }
       const p95=times.sort((a,b)=>a-b)[Math.ceil(times.length*.95)-1]
       resolve({width,height,frames:times.length,fps:Math.round(10000*times.length/elapsed)/10,p95ms:Math.round(p95*10)/10})
     }
     raf=requestAnimationFrame(tick)
   }).finally(stop)
 }
 active.add(renderer)
 try{
   const before=await windowStats()
   change(original*.7)
   const reduced=await windowStats()
   change(original)
   const after=await windowStats()
   const stable=Math.max(before.fps,after.fps)<=1.15*Math.min(before.fps,after.fps)
   const gain=Math.round(100*(2*reduced.fps/(before.fps+after.fps)-1))
   const enoughPixels=reduced.width*reduced.height<=before.width*before.height*.55
   const verdict=!stable||!enoughPixels?'inconclusive':gain>=15&&reduced.p95ms<=Math.max(before.p95ms,after.p95ms)?'pixel-sensitive':'no-clear-gain'
   return {before,reduced,after,gainPercent:gain,verdict}
 }finally{
   try{if(renderer.getPixelRatio()===ratio)change(original)}finally{active.delete(renderer)}
 }
}

// Passive measurement for a page interaction. Counts animation callback gaps,
// not GPU renders or input latency. No renderer, DOM edits or network requests.
export function measurePage({duration=3000,signal}={}){
 if(!Number.isInteger(duration)||duration<500||duration>15000)throw new RangeError('Duration must be 500–15000 ms')
 return new Promise((resolve,reject)=>{
   let first,last,raf,timer
   const gaps=[]
   function stop(){
     cancelAnimationFrame(raf)
     clearTimeout(timer)
     signal?.removeEventListener('abort',cancel)
     document.removeEventListener('visibilitychange',cancel)
   }
   function cancel(){stop();reject(Error('Page measurement interrupted'))}
   function tick(t){
     if(document.hidden)return cancel()
     first??=t
     if(last!==undefined)gaps.push(t-last)
     last=t
     if(t-first<duration){raf=requestAnimationFrame(tick);return}
     stop()
     gaps.sort((a,b)=>a-b)
     const round=n=>Math.round(n*10)/10
     resolve({durationMs:round(t-first),intervals:gaps.length,p95ms:round(gaps[Math.ceil(gaps.length*.95)-1]),
       largestGapMs:round(gaps.at(-1)),over50ms:gaps.filter(x=>x>50).length})
   }
   if(signal?.aborted||document.hidden)return cancel()
   document.addEventListener('visibilitychange',cancel)
   signal?.addEventListener('abort',cancel)
   timer=setTimeout(cancel,duration+2000)
   raf=requestAnimationFrame(tick)
 })
}
