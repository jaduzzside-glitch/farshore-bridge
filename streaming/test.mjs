import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {plan} from './plan.mjs'
import {chunks} from '../library/chunks.mjs'
const args={route:Array.from({length:20},(_,i)=>[i*64,0]),size:64,radius:2,tileMiB:8,budgetMiB:100}
const fixture=plan(args)
assert.equal(fixture.requested.loads,120)
assert.equal(fixture.smaller.loads,66)
assert.equal(fixture.smaller.residentMiB,72)
assert.equal(plan({...args,budgetMiB:7}).smaller,null)
assert.equal(plan({...args,budgetMiB:200}).fits,true)
for(const bad of [{route:[]},{route:[[1,null]]},{route:[[1e25,2]]},{size:0},{radius:65},{tileMiB:0},{budgetMiB:-1},{extra:true}])assert.throws(()=>plan({...args,...bad}))
for(const radius of [0,1,2,4,8,64]){
 const route=[[0,0],[-1,-1],[-1,-1],[64,0],[100000,100000],[0,0]]
 const update=chunks(64,radius)
 const counts=route.map(p=>update(...p).enter.length)
 const data=plan({...args,route,radius}).requested
 assert.equal(data.loads,counts.reduce((a,b)=>a+b))
 assert.equal(data.peakMove,Math.max(...counts.slice(1)))
}
const params={name:'plan_world_streaming',arguments:args}
const input=[['initialize'],['tools/list'],['tools/call',params],['tools/call',{...params,arguments:{}}]].map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
const result=execFileSync(process.execPath,[process.argv[2]||'streaming/mcp.mjs'],{input,encoding:'utf8'}).trim().split('\n').map(x=>JSON.parse(x))
assert.equal(result[1].result.tools[0].name,params.name)
assert.deepEqual(result[2].result.structuredContent,fixture)
assert.equal(result[3].error.code,-32602)
console.log('PASS streaming MCP and grid parity')
