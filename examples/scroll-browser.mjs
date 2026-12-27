import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {scrollCheck,compareScroll} from '../skills/threejs-mobile-performance/scripts/scroll.mjs'
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.setContent('<style>body{height:4000px}section{height:200px;overflow:auto;scroll-behavior:smooth}div{height:2000px}</style><section><div></div></section>')
 await page.evaluate(()=>{scrollTo(0,42);document.querySelector('section').scrollTo({top:17,behavior:'instant'})})
 const options={duration:600}
 const a=await page.evaluate(scrollCheck,options)
 await page.evaluate(()=>{
   window.block=()=>{const end=performance.now()+34;while(performance.now()<end){}}
   window.addEventListener('scroll',window.block)
 })
 const loaded=await page.evaluate(scrollCheck,{duration:1200})
 await page.evaluate(()=>window.removeEventListener('scroll',window.block))
 const unloaded=await page.evaluate(scrollCheck,{duration:1200})
 console.log('Synthetic scroll handler removed',compareScroll(loaded,unloaded))
 const b=await page.evaluate(scrollCheck,{...options,selector:'section'})
 for(const x of [a,b]){
   assert.equal(x.status,'ok')
   assert.equal(x.passes.length,3)
   assert(x.passes.every(p=>p.intervals>=10&&p.worstMs>=p.p95ms))
 }
 assert.deepEqual(await page.evaluate(()=>[scrollY,document.querySelector('section').scrollTop]),[42,17])
 assert.equal(compareScroll(a,b).reason,'different-route')
 const sample=(...values)=>({...a,passes:values.map(p95ms=>({p95ms,over50ms:0}))})
 const slow=sample(33,34,33),fast=sample(17,16,17)
 assert.equal(compareScroll(slow,fast).verdict,'lower-p95')
 assert.equal(compareScroll(fast,slow).verdict,'higher-p95')
 assert.equal(compareScroll(fast,fast).verdict,'no-clear-change')
 assert.equal(compareScroll(sample(17,50,16),fast).reason,'unstable-p95')
 fast.passes[1].over50ms++
 assert.equal(compareScroll(slow,fast).verdict,'no-clear-change')
 await page.evaluate(async()=>{
   window.addEventListener('scroll',()=>document.dispatchEvent(new Event('visibilitychange')),{once:true})
 })
 const c=await page.evaluate(scrollCheck,options)
 assert.equal(c.status,'interrupted')
 assert.equal(await page.evaluate(()=>scrollY),42)
 assert.equal(compareScroll(a,c).reason,'incomplete-run')
 await page.setContent('<p>no scroll</p>')
 assert.equal((await page.evaluate(scrollCheck)).status,'insufficient-scroll')
 assert.equal((await page.evaluate(scrollCheck,{selector:'#missing'})).status,'missing-target')
 console.log('PASS document, nested scroll, restore, interruption, comparison and short page',a.passes)
}finally{await browser.close()}
