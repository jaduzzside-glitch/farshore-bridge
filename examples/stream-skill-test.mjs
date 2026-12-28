import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {worldStream} from '../library/world-stream.mjs'
import {library} from '../library/index.mjs'
import {start} from '../start.mjs'
import {streamingTask} from '../library/goals.mjs'
import * as T from 'three'
const skill='threejs-world-streaming'
const packet=JSON.parse(readFileSync('docs/solve/'+skill+'.json'))
const archive='docs/.well-known/agent-skills/'+skill+'.zip'
assert.equal(packet.sha256,createHash('sha256').update(readFileSync(archive)).digest('hex'))
const cwd=mkdtempSync(join(tmpdir(),'farshore-stream-'))
try{
 execFileSync('python3',['-m','zipfile','-e',archive,cwd])
 const run=script=>execFileSync(process.execPath,['scripts/'+script+'.mjs'],{cwd,encoding:'utf8'})
 assert.deepEqual(JSON.parse(run('bench')),packet.fixture)
 run('test')
}finally{rmSync(cwd,{recursive:true,force:true})}
for(const query of ['맵이 커지니 버벅여','기존 월드에서 가까운 구역만 불러줘','threejs chunk streaming','load only nearby terrain tiles','unload distant tiles around the player','old tiles remain in a world after teleport, stream terrain']){
 const result=await start(null,{goal:query,create:true})
 assert(!result.created&&result.skill===skill,query)
 assert.equal((await library(null,{action:'pick',query})).skill,skill)
}
for(const q of ['stream music','a single GLB in a massive scene is slow','first render of a large world is slow','load a 2D map around the player','미니맵 주변 상점 보여줘','내 캐릭터를 회전해줘','Unity terrain streaming'])assert(!streamingTask(q),q)
const scene=new T.Scene()
const shared=new T.MeshBasicMaterial()
let freed=0,loads=0
const s=worldStream({
 load:async ({x,z})=>{
   loads++
   const g=new T.BoxGeometry()
   g.addEventListener('dispose',()=>freed++)
   const m=new T.Mesh(g,shared)
   m.position.set(x*64,0,z*64)
   return m
 },
 attach:(cell,m)=>scene.add(m),
 release:m=>{m.removeFromParent();m.geometry.dispose()}
})
for(let i=0;i<20;i++){
 s.update(i*64,0)
 await new Promise(r=>setImmediate(r))
 assert.equal(scene.children.length,9)
 assert.equal(s.stats().active,0)
}
s.dispose()
assert.deepEqual([loads,freed,scene.children.length],[66,66,0])
shared.dispose()
console.log('PASS streaming ZIP, intent, 20 Three.js stops, 66 meshes loaded and released')
