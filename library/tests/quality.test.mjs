import assert from 'node:assert/strict'
import {quality,probe,measurePage} from '../quality.mjs'
const frame=quality({width:1440,height:900,dpr:2})
const feed=(count,ms)=>{let r;while(count--)r=frame(ms);return r}
const start=frame(0).ratio
assert.equal(frame(3000).ratio,start)
assert.equal(feed(10,50).ratio,start)
assert(feed(10,50).ratio<start)
const slow=feed(160,50)
assert(slow.checkOtherCosts&&slow.fps===20&&slow.p95===50)
assert.equal(feed(30,16).ratio,slow.ratio)
assert(feed(450,16).ratio>slow.ratio)
for(const profile of ['smooth','auto','sharp']){
 const ratio=quality({width:3840,height:2160,dpr:3,profile})(0).ratio
 assert(3840*2160*ratio**2<=4200001)
}
assert(quality({profile:'sharp'})(0).ratio>quality({profile:'smooth'})(0).ratio)
assert.throws(()=>quality({profile:'unknown'}))
assert.throws(()=>quality({width:0}))


globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
let stamp=0,wait,ratio=1
const renderer={
 info:{render:{frame:0}},domElement:{width:800,height:600},
 getPixelRatio:()=>ratio,
 setPixelRatio:value=>{ratio=value;renderer.domElement.width=Math.floor(800*value);renderer.domElement.height=Math.floor(600*value)}
}
globalThis.cancelAnimationFrame=clearImmediate
globalThis.requestAnimationFrame=fn=>setImmediate(()=>{
 renderer.info.render.frame++
 stamp+=wait()
 fn(stamp)
})
wait=()=>ratio===1?32:16
const result=await probe(renderer)
assert.equal(result.verdict,'pixel-sensitive')
assert.equal(result.reduced.width,560)
assert.equal(result.after.width,800)
wait=()=>20
assert.equal((await probe(renderer)).verdict,'no-clear-gain')
let recovered=false
wait=()=>{if(ratio<1)recovered=true;return recovered?20:40}
assert.equal((await probe(renderer)).verdict,'inconclusive')
const controller=new AbortController()
wait=()=>{if(ratio<1)controller.abort();return 32}
await assert.rejects(probe(renderer,{signal:controller.signal}),/interrupted/)
assert.equal(ratio,1)
wait=()=>{if(ratio<1)renderer.setPixelRatio(.9);return 32}
await assert.rejects(probe(renderer),/interrupted/)
assert.equal(ratio,.9)
wait=()=>25
assert.deepEqual(await measurePage({duration:500}),{durationMs:500,intervals:20,p95ms:25,largestGapMs:25,over50ms:0})
wait=()=>100
assert.equal((await measurePage({duration:500})).over50ms,5)
assert.throws(()=>measurePage({duration:0}))
await assert.rejects(measurePage({signal:AbortSignal.abort()}))
