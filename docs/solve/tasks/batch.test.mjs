import assert from 'node:assert/strict'
import {batch} from './batch.mjs'
const seen=[]
const read=batch(async keys=>{seen.push(keys);return new Map([['x',1],['y',2]])})
assert.deepEqual(await Promise.all(['y','x','y'].map(k=>read(k))),[2,1,2])
assert.deepEqual(seen,[['y','x']])
await assert.rejects(read('missing'))
