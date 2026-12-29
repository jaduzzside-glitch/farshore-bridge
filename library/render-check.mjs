// Only open an explicitly supplied, trusted loopback page. No project commands.
import {summary,assess} from './performance.mjs'
import {chromium} from 'playwright-core'
export function local(raw){
 const u=new URL(raw)
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.username||u.password||u.search||u.hash)throw Error('Use http://127.0.0.1:PORT/path without credentials, query or fragment')
 return u.href
}
export async function measure(raw,route,cityProfile,capture){
 const url=local(raw),origin=new URL(url).origin
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']}).catch(()=>chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}))
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,serviceWorkers:'block',acceptDownloads:false})
  page.setDefaultTimeout(12000)
  await page.context().route('**/*',r=>{
   const req=r.request(),u=new URL(req.url())
   return u.origin===origin&&['GET','HEAD'].includes(req.method())?r.continue():r.abort()
  })
  await page.context().routeWebSocket('**/*',ws=>ws.close())
  let errors=0
  page.on('pageerror',()=>errors++)
  await page.addInitScript(()=>{
   const drawn=new WeakMap(),counts=new WeakMap()
   let target
   for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
     const draw=proto[name]
     if(draw)proto[name]=function(...args){
      const value=draw.apply(this,args)
      drawn.set(this.canvas,this)
      counts.set(this.canvas,(counts.get(this.canvas)||0)+1)
      return value
     }
    }
   }
   window.__farshoreSample=(clip=false)=>{
    const canvas=[...document.querySelectorAll('canvas')].filter(c=>drawn.has(c)&&c.clientWidth&&c.clientHeight&&c.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
    if(target&&target!==canvas)return null
    target=canvas
    const gl=drawn.get(canvas)
    if(!gl||gl.isContextLost()||!gl.drawingBufferWidth||!gl.drawingBufferHeight)return null
    if(clip){
     const r=canvas.getBoundingClientRect()
     const x=Math.max(0,Math.ceil(r.left)),y=Math.max(0,Math.ceil(r.top))
     return {clip:{x:x+scrollX,y:y+scrollY,width:Math.floor(Math.min(innerWidth,r.right))-x,height:Math.floor(Math.min(innerHeight,r.bottom))-y}}
    }
    return {antialias:gl.getContextAttributes()?.antialias,draws:counts.get(canvas),css:[canvas.clientWidth,canvas.clientHeight],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
   }
  })
  const response=await page.goto(url,{waitUntil:'domcontentloaded'})
  if(!response?.ok())throw Error('Preview unavailable')
  await page.waitForFunction(()=>window.__farshoreSample(),null,{timeout:10000}).catch(()=>{throw Error('No visible WebGL drawing detected')})
  if(route==='crossing'){
   if(errors||page.url()!==url)throw Error('Page exception or redirect')
   const result=await (await import('./crossing.mjs')).roundTrip(page)
   if(errors||page.url()!==url)throw Error('Page exception or redirect')
   return result
  }
  if(route){
   if(!['idle','walk'].includes(route))throw Error('Unknown benchmark')
   await page.waitForTimeout(800)
   if(cityProfile&&await page.evaluate(()=>document.querySelector('#quality')?.value)!==cityProfile)throw Error('Wrong city profile. Open the generated city/index.html preview.')
   if(capture)await capture(page)
   if(route==='walk')await page.keyboard.down('w')
   const sample=await page.evaluate(async({route,cityProfile})=>{
    const first=window.__farshoreSample()
    if(!first)throw Error('Missing drawing surface')
    const {css,buffer}=first
    let lastBuffer=buffer,resizes=0
    const position=()=>document.querySelector('#pos')?.textContent
    const initial=cityProfile&&position()
    const windows=[[],[],[]]
    let last,draws=first.draws,start
    await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Benchmark timeout')),8500)
     function frame(now){
      const s=window.__farshoreSample()
      if(!s||String(css)!==String(s.css))return reject(Error('Unstable canvas during benchmark'))
      if(String(lastBuffer)!==String(s.buffer)){
       if(!cityProfile)return reject(Error('Unstable drawing buffer'))
       lastBuffer=s.buffer
       resizes++
      }
      if(s.draws!==draws){
       draws=s.draws
       if(last===undefined)start=now
       else{
        const gap=now-last
        windows[Math.min(2,Math.floor((last-start)/1200))].push(gap)
        if(now-start>=3600){clearTimeout(timer);return resolve()}
       }
       last=now
      }
      if(start===undefined)start=now
      if(now-(last??start)>1000)return reject(Error('WebGL animation stopped'))
      requestAnimationFrame(frame)
     }
     requestAnimationFrame(frame)
    })
    if(cityProfile&&route==='walk'&&(!initial||initial===position()))throw Error('No city movement detected')
    return {css,buffer,windows,antialias:first.antialias,...(cityProfile?{cityProfile,lastBuffer,resizes}:{})}
   },{route,cityProfile})
   if(route==='walk')await page.keyboard.up('w')
   if(errors||page.url()!==url)throw Error('Page exception or redirect')
   const {windows,...dimensions}=sample
   return {...dimensions,route,...summary(windows.flat()),windows:windows.map(summary)}
  }
  const result=await page.evaluate(async()=>{
   const samples=[]
   for(let i=0;i<73;i++)samples.push(await Promise.race([new Promise(requestAnimationFrame),new Promise((_,reject)=>setTimeout(()=>reject(Error('Frame timeout')),2000))]))
   const gaps=samples.slice(13).map((v,i)=>v-samples[i+12]).sort((a,b)=>a-b)
   return {...window.__farshoreSample(),rafP95ms:+gaps[56].toFixed(1),over50ms:gaps.filter(n=>n>50).length}
  })
  if(errors||!result.buffer||page.url()!==url)throw Error('Page exception, redirect or lost canvas')
  return result
 }finally{await browser.close()}
}
export async function compare(action,baseline,url,guard){
 if(!baseline||local(url)!==baseline.url)throw Error('Use the same --url as plan')
 let visual
 const capture=guard?async page=>{visual=await guard(page)}:undefined
 const before=baseline.sample,after=await measure(url,before.route,before.cityProfile?action.details.to:undefined,capture)
 if(after.css.some((n,i)=>n!==before.css[i]))throw Error('Canvas layout changed')
 if(action.kind==='cap-dpr'&&(after.buffer.some((n,i)=>n>before.buffer[i])||after.buffer.every((n,i)=>n===before.buffer[i])))throw Error('No reduction in render buffer. Check hot reload and the target page.')
 if(before.route){
  const verdict=assess(before,after)
  const report={before,after,...verdict,scope:'390x844 DPR 3. WebGL draw-bearing animation intervals, not GPU presentation or physical device FPS.'}
  if(visual){
   report.visual=visual
   if(!visual.pass)throw Object.assign(Error('Visual comparison failed'),{report})
  }
  if(action.kind==='antialias'){
   const active=before.antialias===false&&after.antialias===true&&after.buffer.every((x,i)=>x===before.buffer[i])
   const smoother=!guard||(visual?.contrastRatio>0&&visual.contrastRatio<=.98)
   if(!active||!smoother||verdict.decision==='regressed')throw Object.assign(Error('No safe antialias gain'),{report})
   return {...report,decision:'antialias-active'}
  }
  if(verdict.decision!=='improved')throw Object.assign(Error('Performance '+verdict.decision),{report})
  return report
 }
 return {before,after,scope:'390x844 DPR 3. 60 idle animation intervals, not game FPS.'}
}
