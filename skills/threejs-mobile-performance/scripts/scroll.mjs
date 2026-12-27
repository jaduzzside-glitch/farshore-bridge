// Self-contained for page.evaluate. Run on a disposable test page after loading.
export async function scrollCheck({selector='',duration=1200,distance=900}={}){
 if(!Number.isInteger(duration)||duration<500||duration>5000||!Number.isInteger(distance)||distance<100||distance>10000)
   throw RangeError('Use 500–5000 ms and 100–10000 CSS pixels')
 const root=selector?document.querySelector(selector):document.scrollingElement
 if(!root)return {status:'missing-target'}
 const top=root.scrollTop,left=root.scrollLeft
 const travel=Math.floor(Math.min(distance,root.scrollHeight-root.clientHeight-top))
 if(travel<100)return {status:'insufficient-scroll'}
 const dimensions=()=>[innerWidth,innerHeight,devicePixelRatio,root.clientWidth,root.clientHeight]
 const view=dimensions()
 const go=y=>root.scrollTo({top:y,left,behavior:'instant'})
 const passes=[]
 let frame,timer,interrupt
 const result={status:'interrupted',passes,route:{view,top,left,travel,duration,selector}}
 try{
   await new Promise(resolve=>{
     let start,last,expected=top,gaps=[]
     interrupt=()=>{result.status='interrupted';resolve()}
     document.addEventListener('visibilitychange',interrupt)
     timer=setTimeout(interrupt,3*duration+5000)
     function tick(t){
       if(document.hidden||!root.isConnected||dimensions().some((x,i)=>x!==view[i]))return interrupt()
       if(Math.abs(root.scrollTop-expected)>2){result.status='scroll-mismatch';return resolve()}
       if(start===undefined)start=t
       if(last!==undefined)gaps.push(t-last)
       last=t
       const u=(t-start)/duration
       if(u>=1){
         if(gaps.length<10){result.status='too-few-samples';return resolve()}
         gaps.sort((a,b)=>a-b)
         passes.push({intervals:gaps.length,p95ms:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1),
           worstMs:+gaps.at(-1).toFixed(1),over50ms:gaps.filter(x=>x>50).length})
         if(passes.length===3){result.status='ok';return resolve()}
         start=last=undefined
         gaps=[]
         expected=top
       }else expected=top+travel*(1-Math.cos(2*Math.PI*u))/2
       go(expected)
       frame=requestAnimationFrame(tick)
     }
     if(document.hidden)return interrupt()
     frame=requestAnimationFrame(tick)
   })
 }finally{
   clearTimeout(timer)
   cancelAnimationFrame(frame)
   document.removeEventListener('visibilitychange',interrupt)
   go(top)
   if(Math.abs(root.scrollTop-top)>2)result.status='restore-failed'
 }
 return result
}

// Conservative heuristic. A single outlier or a different route cannot win.
export function compareScroll(before,after){
 const unknown=reason=>({verdict:'inconclusive',reason})
 if([before,after].some(x=>x?.status!=='ok'||!x.route||x.passes?.length!==3||
    x.passes.some(p=>!Number.isFinite(p.p95ms)||p.p95ms<=0||!Number.isInteger(p.over50ms)||p.over50ms<0)))
   return unknown('incomplete-run')
 if(JSON.stringify(before.route)!==JSON.stringify(after.route))return unknown('different-route')
 const stats=x=>{
   const [min,median,max]=x.passes.map(p=>p.p95ms).sort((a,b)=>a-b)
   return {min,median,max,stalls:x.passes.reduce((n,p)=>n+p.over50ms,0)}
 }
 const a=stats(before),b=stats(after)
 if(a.max>a.min*1.2||b.max>b.min*1.2)return unknown('unstable-p95')
 const faster=b.max<=a.min*.85&&b.stalls<=a.stalls
 const slower=a.max<=b.min*.85&&a.stalls<=b.stalls
 return {verdict:faster?'lower-p95':slower?'higher-p95':'no-clear-change',
   p95ms:[a.median,b.median],gapsOver50ms:[a.stalls,b.stalls]}
}
