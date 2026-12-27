import assert from 'node:assert/strict'
import {ttl} from '../ttl.mjs'
let now=0
const c=ttl(()=>now)
c.set('k','old',10)
now=9
assert.equal(c.get('k'),'old')
c.set('k','new',10)
now=10
assert.equal(c.get('k'),'new')
now=19
assert.equal(c.get('k'),undefined)
now=20
assert.equal(c.get('k'),undefined)
c.set('tmp',undefined,5)
assert(c.has('tmp'));now+=5
assert.equal(c.prune(),1)
assert.throws(()=>c.set('a',1,-1))
