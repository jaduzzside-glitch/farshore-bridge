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
let stale=false
const server=createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/')return res.end('<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/app.js"></script>')
 res.setHeader('Content-Type','text/javascript')
 if(req.url==='/app.js')return res.end(stale?scene:readFileSync(path))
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
}finally{server.close();rmSync(root,{recursive:true,force:true})}
