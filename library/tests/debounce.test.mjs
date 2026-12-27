import {debounce} from '../debounce.mjs'
import assert from 'node:assert/strict'
const seen=[]
const f=debounce(x=>seen.push(x),0)
f(1);f(2);f.flush();f(3);f.cancel();f(4)
await new Promise(r=>setTimeout(r,15))
assert.deepEqual(seen,[2,4])
assert.throws(()=>debounce(()=>{},-1))
