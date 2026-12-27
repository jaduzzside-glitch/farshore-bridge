import assert from 'node:assert/strict'
import {spatial} from './spatial.mjs'
const grid=spatial(10)
grid.set('a',-1,-1);grid.set('b',3,4)
assert.deepEqual(grid.near(0,0,5).sort(),['a','b'])
grid.set('a',20,0);grid.set('b',3,4)
assert.deepEqual(grid.near(0,0,5),['b'])
