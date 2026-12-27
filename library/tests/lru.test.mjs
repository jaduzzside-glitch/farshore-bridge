import {lru} from '../lru.mjs'
import assert from 'node:assert/strict'
const retired=[],c=lru(2,v=>retired.push(v))
c.set('a',1);c.set('b',2);c.get('a');c.set('c',3)
assert.equal(c.get('b'),undefined)
c.set('c',4);c.clear();assert.equal(c.size,0)
assert.deepEqual(retired,[2,3,1,4])
