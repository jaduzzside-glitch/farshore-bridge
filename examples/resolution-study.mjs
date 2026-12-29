// Optional real-draw study, without injected delays. From the repository root:
// node examples/resolution-study.mjs [--lights]
// Test data stays in a disposable directory. Timing depends on the browser and GPU.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {createServer} from 'node:http'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const heavy=process.argv.includes('--lights')
const root=mkdtempSync(join(tmpdir(),'farshore-natural-'))
const path=join(root,'scene.js')
const scene=`import * as T from 'three'
const renderer=new T.WebGLRenderer()
renderer.setPixelRatio(window.devicePixelRatio)
renderer.setSize(380,700)
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,380/700,.1,200)
camera.position.set(0,4,9)
camera.lookAt(0,2,-10)
const geo=new T.BoxGeometry(2,1,2)
for(let i=0;i<180;i++){
 const block=new T.Mesh(geo,${heavy?'new T.MeshPhysicalMaterial({color:0x507580+i*101,clearcoat:1,sheen:.35,iridescence:.4})':'new T.MeshStandardMaterial({color:0x507580+i*101})'})
 block.position.set((i%2?1:-1)*(3+3*(i%8>>1)),0,-3*Math.floor(i/8))
 block.scale.y=3+i%11
 scene.add(block)
}
for(let j=0;j<${heavy?8:0};j++){
 const lamp=new T.PointLight(0xffbb77,20,16)
 lamp.position.set(j%2?2:-2,3,6-4*Math.floor(j/2));scene.add(lamp)
}
scene.background=new T.Color(0xabccee)
scene.add(new T.HemisphereLight(0xffffff,0xaabbcc,2))
renderer.setAnimationLoop(()=>renderer.render(scene,camera))`
writeFileSync(path,scene)
const server=createServer((req,res)=>{
 if(req.url==='/')return res.end('<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module" src="/scene.js"></script>')
 res.setHeader('Content-Type','text/javascript')
 if(req.url==='/scene.js')return res.end(readFileSync(path))
 if(['/three.module.js','/three.core.js'].includes(req.url))return res.end(readFileSync('node_modules/three/build'+req.url))
 res.writeHead(404).end()
})
try{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const run=async(...args)=>JSON.parse((await promisify(execFile)(process.execPath,[resolve('farshore.mjs'),...args],{cwd:root,env:{...process.env,HOME:root,PLAYWRIGHT_BROWSERS_PATH:chromium.executablePath().split('/chromium-')[0]}})).stdout)
 const result=await run('optimize','--apply','--url','http://127.0.0.1:'+server.address().port+'/','--evidence')
 assert(['unchanged','optimized'].includes(result.status))
 const {evidence,...brief}=result
 console.log(JSON.stringify({heavy,...brief}))
 if(result.status==='optimized')await run('rollback')
 assert.equal(readFileSync(path,'utf8'),scene)
 if(evidence)console.log((await import('../library/feedback.mjs')).feedback({op:'compare',data:evidence}).result)
 console.log('PASS original bytes')
}finally{server.close();rmSync(root,{recursive:true,force:true})}
