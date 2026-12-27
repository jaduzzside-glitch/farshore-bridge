import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,mkdirSync,readFileSync,rmSync,symlinkSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const engine=process.env.TEST_THREE_DIR||process.cwd()+'/node_modules/three'
const T=await import(engine+'/build/three.module.js')
import {library} from '../library/index.mjs'
const root=mkdtempSync(join(tmpdir(),'fs-kit-'))
const run=(action,...modules)=>library(root,{action,modules})
try{
 assert.equal((await run('install','terrain')).code,'ENGINE')
 await assert.rejects(run('install','../evil'))
 mkdirSync(join(root,'node_modules'))
 symlinkSync(engine,join(root,'node_modules/three'))
 const input=JSON.stringify({jsonrpc:'2.0',method:'tools/call',id:1,params:{name:'farshore_library',arguments:{action:'plan',modules:['terrain','camera']}}})+'\n'
 const res=spawnSync(process.execPath,['mcp.mjs',root],{input,encoding:'utf8'})
 assert.equal(JSON.parse(JSON.parse(res.stdout).result.content[0].text).ok,true)
 assert(!existsSync(join(root,'farshore-terrain')))
 await run('install','terrain','camera')
 const code=join(root,'farshore-terrain/terrain.mjs')
 const {terrain}=await import(code)
 const {camera}=await import(join(root,'farshore-camera/camera.mjs'))
 const land=terrain(T),same=terrain(T)
 assert.deepEqual(land.mesh.geometry.attributes.position.array,same.mesh.geometry.attributes.position.array)
 assert.equal(land.heightAt(200,10),null)
 const ray=new T.Raycaster()
 for(let i=0;i<100;i++){
   const x=Math.sin(i)*75,z=Math.cos(i*3)*77
   ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0))
   assert(Math.abs(ray.intersectObject(land.mesh)[0].point.y-land.heightAt(x,z))<1e-4)
 }
 const positions=[30,60,120].map(fps=>{
   const view=new T.PerspectiveCamera(),rig=camera(T,view)
   rig.zoom(40)
   for(let i=0;i<fps;i++)rig.update(new T.Vector3(),1/fps)
   return view.position
 })
 assert(positions.every(p=>p.distanceTo(positions[0])<1e-6))
 land.dispose();same.dispose()
 const receipt=JSON.parse(readFileSync(join(root,'farshore-terrain/source.json')))
 assert(receipt.url.includes('/blob/')&&receipt.sha256['terrain.mjs'])
 assert.equal((await run('install','terrain')).state.terrain,'installed')
 const original=readFileSync(code)
 writeFileSync(code,'local changes')
 assert.equal((await run('undo','camera','terrain')).code,'LOCAL_CHANGES')
 assert.equal(readFileSync(code,'utf8'),'local changes')
 assert(existsSync(join(root,'farshore-camera')))
 writeFileSync(code,original)
 const backup=await run('undo','camera','terrain')
 assert(!existsSync(code)&&existsSync(join(root,backup.archives[1],'terrain.mjs')))
 symlinkSync(root,join(root,'farshore-terrain'))
 assert.equal((await run('install','terrain')).code,'LOCAL_CHANGES')
 console.log(T.REVISION,'PASS: MCP plan, compatibility, install, height/raycast ×100, 30/60/120 fps, local changes, archive, symlink')
}finally{rmSync(root,{recursive:true,force:true})}
const {city}=await import('../library/city.mjs')
const district=city(T),copy=city(T)
assert(district.walkable(0,0))
assert(!district.walkable(8,8))
assert(!district.walkable(72,0))
assert.deepEqual(district.group.children[0].instanceMatrix.array,copy.group.children[0].instanceMatrix.array)
district.dispose();copy.dispose()
console.log('City seed, collision and disposal passed')
