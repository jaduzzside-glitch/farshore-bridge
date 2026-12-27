import assert from 'node:assert/strict'
import {manifest,inspectPair} from '../bridge.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const floor=[0,0,-.5,1,8,1,2,123]
const buf=rows=>Buffer.from(manifest(rows))
const other=buf([[0,0,-.5,-1,8,1,2,123]])
const test=rows=>inspectPair(buf(rows),other)
assert.deepEqual(test([floor]).sides,[1,-1])
assert.equal(inspectPair(other,other).code,'SIDE')
assert.equal(inspectPair(other,Buffer.from('[]')).input,2)
assert.equal(test([[0,0,-.5,0,8,1,3,123]]).code,'OVERLAP')
assert.equal(test([[0,0,-.7,1,8,1,2,123]]).code,'FLOOR')
const left=[0,-2,-.5,1,4,1,2,123],right=[0,2,-.5,1,4,1,2,123]
assert(test([left,right]).ok)
assert.equal(test([left,[0,2.001,-.5,1,4,1,2,123]]).code,'GAP')
assert.equal(test([[0,0,-.5,.5,8,1,1,123],[0,0,-.5,1.501,8,1,1,123]]).code,'GAP')
assert.equal(test([floor,[2,0,1.9,1,1,.3,1,0]]).rowIndex,1)
assert(test([floor,[0,0,2.5,1,1,1,1,0]]).ok)
const files=['docs/pine/farshore.json','docs/mesa/farshore.json']
const sizes=files.map(f=>readFileSync(f).length)
for(const entry of ['check.mjs','skills/farshore/scripts/check.mjs']){
 const output=execFileSync(process.execPath,[entry,'--pair',...files])
 assert(JSON.parse(output).ok&&output.length<400)
 console.log('Pair inspection bytes',sizes,'→',output.length)
}
