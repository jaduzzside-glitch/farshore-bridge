import assert from 'node:assert/strict'
import {summary,assess} from '../performance.mjs'
const sample=(...times)=>{
 const rows=times.map(t=>Array(Math.round(1200/t)).fill(t))
 return {route:'idle',...summary(rows.flat()),windows:rows.map(summary)}
}
const slow=sample(40,40,40),fast=sample(25,25,25)
assert.equal(assess(slow,fast).decision,'improved')
assert.equal(assess(slow,slow).decision,'inconclusive')
assert.equal(assess(fast,slow).decision,'regressed')
assert.equal(assess(slow,sample(10,40,40)).decision,'inconclusive')
assert.equal(assess(slow,{...fast,over50ms:1}).decision,'regressed')
assert.equal(assess(slow,{...fast,p95ms:55}).decision,'regressed')
assert.equal(assess(slow,{...fast,drawFps:20}).decision,'regressed')
assert.throws(()=>assess(slow,{...fast,route:'walk'}))
assert.throws(()=>summary([10,12,20]))
assert.throws(()=>summary([10,15,0,20,25]))
