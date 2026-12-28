// Only open an explicitly supplied, trusted loopback page. No project commands.
import {chromium} from 'playwright-core'
export function local(raw){
 const u=new URL(raw)
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.username||u.password||u.search||u.hash)throw Error('Use http://127.0.0.1:PORT/path without credentials, query or fragment')
 return u.href
}
export async function measure(raw){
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
   const drawn=new WeakMap()
   for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
     const draw=proto[name]
     if(draw)proto[name]=function(...args){
      const value=draw.apply(this,args)
      drawn.set(this.canvas,this)
      return value
     }
    }
   }
   window.__farshoreSample=()=>{
    const canvas=[...document.querySelectorAll('canvas')].filter(c=>drawn.has(c)&&c.clientWidth&&c.clientHeight&&c.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
    const gl=drawn.get(canvas)
    if(!gl||gl.isContextLost()||!gl.drawingBufferWidth||!gl.drawingBufferHeight)return null
    return {css:[canvas.clientWidth,canvas.clientHeight],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
   }
  })
  const response=await page.goto(url,{waitUntil:'domcontentloaded'})
  if(!response?.ok())throw Error('Preview unavailable')
  await page.waitForFunction(()=>window.__farshoreSample(),null,{timeout:10000}).catch(()=>{throw Error('No visible WebGL drawing detected')})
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
export async function compare(action,baseline,url){
 if(!baseline||local(url)!==baseline.url)throw Error('Use the same --url as plan')
 const before=baseline.sample,after=await measure(url)
 if(after.css.some((n,i)=>n!==before.css[i]))throw Error('Canvas layout changed')
 if(action.kind==='cap-dpr'&&(after.buffer.some((n,i)=>n>before.buffer[i])||after.buffer.every((n,i)=>n===before.buffer[i])))throw Error('No reduction in render buffer. Check hot reload and the target page.')
 return {before,after,scope:'390x844 DPR 3. 60 idle animation intervals, not game FPS.'}
}
