import {mkdtempSync,rmSync,copyFileSync,mkdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {selectTools} from '../library/toolset.mjs'
assert.equal(selectTools(null).length,7)
assert.equal(selectTools(null,' glb,stream,glb ').length,2)
for(const bad of ['all','glb,','../glb','constructor','__proto__'])assert.throws(()=>selectTools(null,bad))
const dir=mkdtempSync(join(tmpdir(),'toolset-test-'))
try{
 const copy=path=>{
  mkdirSync(dirname(join(dir,path)),{recursive:true})
  copyFileSync(path,join(dir,path))
 }
 for(const file of ['package.json','mcp.mjs','library/usage.mjs','library/stdio.mjs','library/toolset.mjs','library/tool-list.json'])copy(file)
 const run=(selected,requests)=>execFileSync(process.execPath,['mcp.mjs'],{cwd:dir,encoding:'utf8',env:{FARSHORE_INTERNAL:'1',FARSHORE_TOOLS:selected},input:requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',method,id,params})).join('\n')+'\n'}).trim().split('\n').map(line=>JSON.parse(line))
 const list=['tools/list']
 // No implementations present. Listing must still work.
 assert.equal(run('',[list])[0].result.tools.length,7)
 copy('streaming/tool.mjs')
 copy('streaming/plan.mjs')
 const [names,disabled,ok]=run('stream',[list,['tools/call',{name:'farshore_start_3d',arguments:{create:true,goal:'city'}}],['tools/call',{name:'plan_world_streaming',arguments:{size:64,radius:1,tileMiB:2,budgetMiB:32,route:[[1,1]]}}]])
 assert.deepEqual(names.result.tools.map(x=>x.name),['plan_world_streaming'])
 assert.equal(disabled.error.code,-32602)
 assert.equal(ok.result.structuredContent.requested.loads,9)
 console.log('PASS listing without implementations and isolated streaming')
}finally{rmSync(dir,{recursive:true,force:true})}
