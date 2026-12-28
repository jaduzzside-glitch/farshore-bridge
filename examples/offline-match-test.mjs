import assert from 'node:assert/strict'
import {copyFileSync,readFileSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {recommend} from '../docs/match.mjs'

const dir=mkdtempSync(join(tmpdir(),'farshore-match-'))
const asset='docs/match.mjs'
const meta=JSON.parse(readFileSync('docs/skill-map.json')).offline
const sha=data=>createHash('sha256').update(data).digest('hex')
try{
 const bytes=readFileSync(asset)
 assert.equal(meta.bytes,bytes.length)
 assert.equal(meta.sha256,sha(bytes))
 assert.deepEqual(JSON.parse(readFileSync('docs/start.json')).offline,meta)
 copyFileSync(asset,join(dir,'match.mjs'))
 const run=(q,status=0)=>{
  const r=spawnSync(process.execPath,['match.mjs',q],{cwd:dir,encoding:'utf8',env:{}})
  assert.equal(r.status,status,r.stderr)
  const match=JSON.parse(r.stdout)
  assert.deepEqual(match,recommend(q))
  return match
 }
 for(const q of ['Unity city game','토큰 절약해줘. 스킬 설치 가능','render a still image of a city'])assert.deepEqual(run(q),{status:'skip'})
 for(const q of ['기존 Three.js 게임에서 맵 넘어갈 때만 2초 멈춰','맵 바뀔 때 화면이 멎어','game stalls between zones']){
  const r=run(q)
  assert.match(r.guide,/worlds.json$/)
  assert.match(r.scope,/p95ms/)
  assert.equal(r.mode,undefined)
 }
 for(const q of ['도시 두 개 붙였는데 넘어가면 바닥으로 떨어져','I fall through the floor between two cities']){
  assert.match(run(q).afterReviewInSkillFolder,/--pair/)
 }
 for(const q of ['React Three Fiber에서 GLB 처음 띄울 때만 멈춰','GLB freezes on first render','GLB 불러올 때 끊겨'])assert.equal(run(q).skill,'blender-threejs-glb')
 for(const q of ['블렌더로 만든 건물이 너무 무거워','My Blender model is too heavy']){
  const r=run(q)
  assert.equal(r.status,'clarify')
  assert.match(r.question,/GLB/)
 }
 for(const q of ['유니티 맵 넘어갈 때 멈춰','Unity GLB freezes on load','Blender model is too heavy for a poster'])assert.equal(run(q).status,'skip')
 assert.equal(run('게임 그래픽 렌더링해줘').status,'clarify')
 assert.equal(run('x'.repeat(513),2).status,'invalid')
 assert.deepEqual(readdirSync(dir),['match.mjs'])
 const requests=[
  ['3D 웹게임 만들어줘 토큰 아껴줘','farshore'],
  ['My WebGL game looks blurry','threejs-mobile-performance'],
  ['맵이 커져서 끊겨','threejs-world-streaming'],
  ['inspect GLB','blender-threejs-glb'],
  ['두 맵 바닥 틈 검사해줘','farshore']
 ]
 for(const [i,[goal,name]] of requests.entries()){
  const result=run(goal)
  assert.equal(result.status,'match')
  assert.equal(result.skill,name)
  const zip='docs/.well-known/agent-skills/'+name+'.zip'
  assert.equal(result.zip,'https://jaduzzside-glitch.github.io/farshore-bridge/'+zip.slice(5))
  const archive=readFileSync(zip)
  assert.equal(result.digest,'sha256:'+sha(archive))
  assert.equal(result.bytes,archive.length)
  const cwd=join(dir,String(i))
  execFileSync('python3',['-m','zipfile','-e',zip,cwd])
  const inputs={'<local-model.glb>':'docs/city/metro.glb','<first.json>':'docs/pine/farshore.json','<second.json>':'docs/mesa/farshore.json'}
  const [node,...args]=result.afterReviewInSkillFolder.split(' ')
  assert.equal(node,'node')
  const stdout=execFileSync(process.execPath,args.map(a=>Object.hasOwn(inputs,a)?resolve(inputs[a]):a),{cwd,encoding:'utf8'})
  if(i===0)assert.equal(JSON.parse(stdout).created,false)
  if(i===3)assert.equal(JSON.parse(stdout).triangles,45324)
  if(i===4)assert.equal(JSON.parse(stdout).ok,true)
 }
 console.log('PASS offline selection, 4 archive digests, 5 first commands')
}finally{rmSync(dir,{recursive:true,force:true})}
