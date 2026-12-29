import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {plan,trackRoute} from './plan.mjs'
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
const {route,...options}=args
const live=trackRoute(options)
assert.throws(()=>live.report())
live.push(0,0)
const first=live.report()
assert.throws(()=>live.push(NaN,0))
for(const [x,z] of route.slice(1))live.push(x,z)
assert.deepEqual(live.report(),fixture)
assert.deepEqual(first,plan({...options,route:[[0,0]]}))
for(let i=0;i<10000;i++)live.push(19*64+1,0)
assert.equal(live.report().requested.loads,120)
assert.equal(live.report().smaller.rebuildEveryStop,10020*9)
assert.throws(()=>plan({...args,route:Array(4097).fill([0,0])}))
const cli=input=>execFileSync(process.execPath,['farshore.mjs','stream','64','2','8','100'],{input,encoding:'utf8',stdio:'pipe'})
assert.deepEqual(JSON.parse(cli(JSON.stringify(route))),fixture)
for(const bad of ['[]','private-trace',' '.repeat(1048577)])assert.throws(()=>cli(bad),err=>err.status===1&&!err.stdout.includes('private-trace'))
const params={name:'plan_world_streaming',arguments:args}
const input=[['initialize'],['tools/list'],['tools/call',params],['tools/call',{...params,arguments:{}}]].map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
const result=execFileSync(process.execPath,[process.argv[2]||'streaming/mcp.mjs'],{input,encoding:'utf8'}).trim().split('\n').map(x=>JSON.parse(x))
assert.equal(result[1].result.tools[0].name,params.name)
assert.deepEqual(result[2].result.structuredContent,fixture)
assert.equal(result[3].error.code,-32602)
console.log('PASS streaming MCP and grid parity')
