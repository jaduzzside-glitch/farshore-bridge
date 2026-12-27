import {strict as assert} from 'node:assert'
import {mkdtemp,writeFile,symlink,rm,readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {check} from '../skills/blender-threejs-glb/scripts/check.mjs'
import {header,inspect} from '../skills/blender-threejs-glb/scripts/read.mjs'
const root=await mkdtemp(join(tmpdir(),'farshore-glb-'))
const entry=process.env.TEST_GLB_ENTRY||'glb/mcp.mjs'
function run(dir,path){
 const requests=[{method:'initialize',params:{protocolVersion:'2025-06-18'}},{method:'tools/list'},{method:'tools/call',params:{name:'inspect_blender_glb',arguments:{path}}}]
 const input=requests.map((r,id)=>JSON.stringify({...r,id,jsonrpc:'2.0'})).join('\n')+'\n'
 const p=spawnSync(process.execPath,[entry],{env:{...process.env,FARSHORE_GLB_ROOT:dir},input,encoding:'utf8'})
 assert.equal(p.status,0,p.stderr)
 const [init,list,result]=p.stdout.trim().split('\n').map(line=>JSON.parse(line).result)
 assert.equal(init.protocolVersion,'2025-06-18')
 assert.equal(list.tools.length,1)
 assert(list.tools[0].annotations.readOnlyHint)
 return result
}
try{
 const real=await check('docs/city','metro.glb')
 assert.equal(real.triangles,45324)
 assert(real.gridMetadata)
 assert.deepEqual(JSON.parse(run('docs','city/metro.glb').content[0].text),real)
 console.log('GLB sample:',real.triangles,'triangles,',real.primitiveInstances,'primitive instances')
 const doc={asset:{version:'2.0'},nodes:[{mesh:0},{mesh:0}],accessors:[{count:9},{count:5}],meshes:[{primitives:[{indices:0},{attributes:{POSITION:1},mode:5}]}],images:[{uri:'https://example.invalid/test.png'}],extensionsUsed:['KHR_draco_mesh_compression']}
 const report=inspect(Buffer.from(JSON.stringify(doc)),1000)
 assert.equal(report.triangles,12)
 assert.equal(report.external,1)
 assert.equal(report.decoderHints.length,1)
 assert(!JSON.stringify(report).includes('example.invalid'))
 const content=await readFile('docs/city/metro.glb')
 content.writeUInt32LE(10000000,12)
 assert.throws(()=>header(content.subarray(0,20),content.length))
 await writeFile(join(root,'bad.glb'),content)
 await symlink(resolve('docs/city/metro.glb'),join(root,'link.glb'))
 await symlink(resolve('docs/city'),join(root,'dir'))
 for(const path of ['bad.glb','link.glb','dir/metro.glb','../metro.glb',resolve('docs/city/metro.glb'),'secret.txt'])assert(run(root,path).isError)
 assert(run('','model.glb').isError)
 assert.deepEqual(await readFile('skills/blender-threejs-glb/scripts/read.mjs'),await readFile('docs/glb/read.mjs'))
 console.log('PASS GLB MCP, CLI core, web parity, metadata limits, invalid paths and links')
}finally{await rm(root,{recursive:true,force:true})}
