import assert from 'node:assert/strict'
import {quality} from '../quality.mjs'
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
