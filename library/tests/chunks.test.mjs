import {chunks} from '../chunks.mjs'
import assert from 'node:assert/strict'
const update=chunks(10,1)
assert.equal(update(0,0).enter.length,9)
assert.deepEqual(update(9,1),{enter:[],leave:[]})
const a=update(-1,0)
assert.equal(a.enter.length,3);assert.equal(a.leave.length,3)
assert(a.enter.every(c=>c.x===-2))
assert.equal(update(100,100).leave.length,9)
assert.throws(()=>update(Infinity,1))
