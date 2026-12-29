import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import assert from 'node:assert/strict'
const root=mkdtempSync(join(tmpdir(),'farshore-render-'))
const path=join(root,'app.js')
const scene=`import * as T from 'three'
const renderer=new T.WebGLRenderer()
renderer.setPixelRatio(window.devicePixelRatio)
renderer.setSize(240,160)
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.5,.1,10)
camera.position.z=3
scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshNormalMaterial()))
renderer.render(scene,camera)`
writeFileSync(path,scene)
let stale=false,delay='0',fixed=false,blank=false
const animation=`
const invisible=new T.MeshBasicMaterial({color:0})
let previous=0,walk=false
addEventListener('keydown',e=>{if(e.key==='w')walk=true})
function draw(t){
 if(t-previous>=window.delay(renderer.domElement.width)){
  previous=t
  if(walk)camera.position.x=Math.sin(t/1000)
  if(!window.fixed)scene.rotation.y=t/1000
  if(window.blank&&renderer.domElement.width<500)scene.overrideMaterial=invisible
  renderer.render(scene,camera)
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)`

const server=createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/')return res.end('<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/app.js"></script>')
 res.setHeader('Content-Type','text/javascript')
 if(req.url==='/app.js')return res.end(stale?scene:'window.fixed='+fixed+';window.blank='+blank+';window.delay=width=>'+delay+';\n'+readFileSync(path,'utf8'))
 if(['/three.module.js','/three.core.js'].includes(req.url))return res.end(readFileSync('node_modules/three/build'+req.url))
 res.writeHead(404).end()
})
try{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const url='http://127.0.0.1:'+server.address().port+'/'
 async function run(cmd,...args){
  const {stdout}=await promisify(execFile)(process.execPath,[resolve('farshore.mjs'),cmd,...args],{cwd:root,env:{...process.env,HOME:root,USERPROFILE:root,PLAYWRIGHT_BROWSERS_PATH:chromium.executablePath().split('/chromium-')[0]}})
  return JSON.parse(stdout)
 }
 await assert.rejects(run('plan','--url','https://example.org/'),e=>e.stdout.includes('127.0.0.1'))
 const plan=await run('plan','--url',url)
 assert.deepEqual(plan.render.buffer,[720,480])
 const result=await run('apply','--url',url)
 assert.deepEqual(result.checks.render.after.buffer,[420,280])
 console.log('Three.js render',result.checks.render)
 const check=await run('verify','--url',url)
 assert.deepEqual(check.checks.render.after.buffer,[420,280])
 await run('rollback')
 assert.equal(readFileSync(path,'utf8'),scene)
 stale=true
 await run('plan','--url',url)
 await assert.rejects(run('apply','--url',url),e=>e.stdout.includes('Restored original'))
 assert.equal(readFileSync(path,'utf8'),scene)
 console.log('PASS render and automatic recovery on stale preview')
 stale=false
 await assert.rejects(run('plan','--url',url,'--benchmark','idle'),e=>e.stdout.includes('animation stopped'))
 const animated=scene+'\n'+animation
 writeFileSync(path,animated)
 const same=()=>assert.equal(readFileSync(path,'utf8'),animated)
 const preview=await run('optimize')
 assert.equal(preview.status,'preview')
 assert.deepEqual(preview.policies,[1.75,1.15])
 await assert.rejects(run('optimize','--apply'),e=>e.stdout.includes('trusted'))
 await assert.rejects(run('optimize','--url',url))
 same()
 fixed=true
 const optimize=()=>run('optimize','--apply','--url',url,'--evidence')
 delay='width>500?130:width>300?175:0'
 const kept=await optimize()
 console.log('OPTIMIZE',JSON.stringify(kept))
 assert.equal(kept.status,'optimized')
 assert.equal(kept.kept,1.15)
 const {feedback}=await import('../library/feedback.mjs')
 assert.equal(feedback({op:'compare',data:kept.evidence}).result.decision,'improved')
 assert(!JSON.stringify(kept.evidence).includes('app.js'))
 assert(kept.trials[0].restored&&kept.trials[1].repeat.visual.pass)
 await run('rollback')
 same()
 delay='width>500?130:0'
 blank=true
 const lost=await optimize()
 console.log('VISUAL',JSON.stringify(lost))
 assert(!lost.evidence)
 assert(lost.restored&&!lost.trials[0].first.visual.pass)
 same()
 blank=false
 const jagged=animated.replace('window.devicePixelRatio','1').replace('renderer.render(scene,camera)','scene.rotation.z=.48;renderer.render(scene,camera)')
 writeFileSync(path,jagged)
 delay='0'
 assert.equal((await run('enhance')).status,'preview')
 const enhanced=await run('enhance','--apply','--url',url)
 console.log('ENHANCE',JSON.stringify(enhanced))
 const aa=enhanced.trials[0].first
 assert(aa.visual.pass&&aa.visual.contrastRatio<1)
 if(enhanced.status==='enhanced'){
  assert.equal(enhanced.trials[0].repeat.decision,'antialias-active')
  await run('rollback')
 }else assert(enhanced.restored)
 assert.equal(readFileSync(path,'utf8'),jagged)
 writeFileSync(path,animated)
 fixed=false
 const fails=async(cmd,expected)=>{
  await assert.rejects(run(cmd,'--url',url),e=>{
   const result=JSON.parse(e.stdout)
   assert.equal(result.restored,true,e.stdout)
   console.log(cmd,result.performance?.decision,result.performance?.drawFpsChangePct)
   assert(expected.includes(result.performance.decision),e.stdout)
   return true
  })
  same()
 }
 // Deliberately pace the animated fixture. This tests the decision, not real-world gains.
 delay='width>500?125:0'
 const walk=await run('plan','--goal','lag','--url',url,'--benchmark','walk')
 assert.equal(walk.render.route,'walk')
 const applied=await run('apply','--url',url,'--id',walk.id)
 assert.equal(applied.checks.render.decision,'improved')
 console.log('Controlled draw FPS',walk.render.drawFps,applied.checks.render.after.drawFps)
 await assert.rejects(run('verify'),e=>e.stdout.includes('same --url'))
 await assert.rejects(run('verify','--url',url+'wrong'),e=>e.stdout.includes('same --url'))
 assert.notEqual(readFileSync(path,'utf8'),animated)
 assert.equal((await run('verify','--url',url)).checks.render.decision,'improved')
 delay='180'
 await fails('verify',['regressed'])
 delay='width>500?0:150'
 assert.equal((await run('plan','--url',url,'--goal','lag')).render.route,'idle')
 await fails('apply',['regressed'])
 delay='100'
 await run('plan','--url',url,'--benchmark','idle')
 await fails('apply',['inconclusive','regressed'])
 await assert.rejects(run('rollback'),e=>e.stdout.includes('No saved change'))
 console.log('PASS measured apply, recheck, no gain and rollback')
}finally{server.close();rmSync(root,{recursive:true,force:true})}
