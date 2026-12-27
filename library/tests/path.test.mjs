import assert from 'node:assert/strict'
import {path} from '../path.mjs'
const map=['...','##.','...']
const expected=[[0,0],[1,0],[2,0],[2,1],[2,2]]
assert.deepEqual(path(map,[0,0],[2,2]),expected)
assert.deepEqual(path(map,[0,0],[0,0]),[[0,0]])
assert.deepEqual(path(['.#.'],[0,0],[2,0]),[])
assert.deepEqual(path(['.#'],[0,0],[1,0]),[])
const ties=['..','..']
assert.deepEqual(path(ties,[0,0],[1,1]),path(ties,[0,0],[1,1]))
assert.deepEqual(map,['...','##.','...'])
assert.deepEqual(path(['.','.', '.'],[0,0],[0,2]),[[0,0],[0,1],[0,2]])
assert.deepEqual(path(['..','..'],[-1,0],[1,1]),[])
assert.throws(()=>path(['..','.'],[0,0],[0,1]))
