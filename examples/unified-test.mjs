import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
const root=process.argv[2]||'.'
const version=JSON.parse(readFileSync('package.json')).version
const tools=['farshore_start_3d','farshore_tune_3d','farshore_connect_3d','farshore_check_3d','farshore_library','inspect_blender_glb','plan_world_streaming']
const call=(name,args)=>['tools/call',{name,arguments:args}]
const requests=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list'],
 call(tools[5],{path:'docs/city/metro.glb'}),
 call(tools[5],{path:'../metro.glb'}),
 call(tools[6],{route:[[0,0],[64,0]],size:64,radius:2,tileMiB:8,budgetMiB:100}),
 call(tools[0],{goal:'walk downtown',mode:'metro'}),
 call(tools[6],{route:[]}),
 call(tools[4],{goal:'Inspect this GLB',inputs:{path:'docs/city/metro.glb'}}),
 call(tools[4],{goal:'city',action:'install',modules:['path']}),
 call(tools[4],{goal:'기존 Three.js 게임에서 맵 넘어갈 때만 2초 멈춰'}),
 call(tools[4],{goal:'블렌더로 만든 건물이 너무 무거워',inputs:{path:'docs/city/metro.glb'}}),
 call(tools[0],{goal:'기존 Three.js 게임에서 맵 넘어갈 때만 2초 멈춰'}),
 call(tools[4],{goal:'feedback',inputs:{op:'draft',data:{topic:'gap',gapMm:125}}})]
const input=requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
const invoke=(selected,...args)=>execFileSync(process.execPath,[join(root,'mcp.mjs'),...args],{input,encoding:'utf8',env:{...process.env,FARSHORE_TOOLS:selected,FARSHORE_PROJECT:'',FARSHORE_INTERNAL:'1'}}).trim().split('\n').map(line=>JSON.parse(line))
const [init,list,glb,bad,stream,starter,invalid]=invoke('',root)
assert.equal(init.result.serverInfo.version,version)
assert.equal(init.result.protocolVersion,'2025-06-18')
assert.deepEqual(list.result.tools.map(t=>t.name),tools)
assert.equal(glb.result.structuredContent.triangles,45324)
assert(bad.result.isError)
assert.equal(stream.result.structuredContent.smaller.loads,12)
assert.equal(starter.result.structuredContent.created,false)
assert.equal(invalid.error.code,-32602)
assert(invoke('')[2].result.isError)
console.log('PASS',version,root,'seven tools, scope, GLB, streaming and starter')

const subset=invoke('stream,glb',root)
assert.deepEqual(subset[1].result.tools.map(t=>t.name),tools.slice(5))
assert.deepEqual(subset[2].result,glb.result)
assert.deepEqual(subset[4].result,stream.result)
assert.equal(subset[5].error.code,-32602)

const compact=invoke('auto',root)
assert.equal(compact[1].result.tools.length,1)
assert.equal(compact[1].result.tools[0].name,'farshore_library')
assert.equal(compact[5].error.code,-32602)
assert.equal(compact[7].result.structuredContent.result.triangles,45324)
assert(compact[8].result.isError)
assert.equal(compact[9].result.structuredContent.kind,'transition')
assert.equal(compact[10].result.structuredContent.result.triangles,45324)
assert.match(invoke('',root)[11].result.structuredContent.check,/p95ms/)
assert.deepEqual(invoke('',root)[7].result,compact[7].result)

assert.equal(compact[12].result.structuredContent.result.after,'OK')
assert.equal(compact[12].result.structuredContent.known,'seed')
assert.deepEqual(invoke('',root)[12].result,compact[12].result)
