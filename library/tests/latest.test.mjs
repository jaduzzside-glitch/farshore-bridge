import {latest} from '../latest.mjs'
import assert from 'node:assert/strict'
const seen=[]
const ui=latest(x=>x,x=>seen.push(x))
let done
const slow=ui.run(new Promise(r=>done=r))
await ui.run(2);done(1)
assert.equal(await slow,false)
const next=ui.run(3);ui.cancel()
assert.equal(await next,false)
assert.deepEqual(seen,[2])
await assert.rejects(ui.run(Promise.reject(Error('error'))))
