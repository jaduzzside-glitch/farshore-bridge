import {coalesce} from '../coalesce.mjs'
import assert from 'node:assert/strict'
const one=coalesce()
let n=0
const load=()=>++n
assert.deepEqual(await Promise.all([one('a',load),one('a',load),one('b',load)]),[1,1,2])
await assert.rejects(one('a',()=>{throw Error('offline')}))
assert.equal(await one('a',load),3)
