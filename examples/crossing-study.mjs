// Local, deliberately paced fixtures. These test classification, not real-world speed.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {measure} from '../library/render-check.mjs'
const files=new Set(['/bridge.mjs','/three.module.js','/three.core.js','/pine/index.html','/pine/local.json','/mesa/index.html','/mesa/local.json','/mesa/farshore.json','/pine/farshore.json'])
const server=createServer((req,res)=>{
 const path=req.url
 if(files.has(path)){
  if(path.endsWith('.js')||path.endsWith('.mjs'))res.setHeader('Content-Type','text/javascript')
  return res.end(readFileSync('docs'+path))
 }
 const mode=path.slice(1)
 if(mode==='floor.json'){
  const data=JSON.stringify({v:1,rows:[[0,0,-.5,-5,8,1,10,1024]]})
  return setTimeout(()=>res.end(data),1000)
 }
 if(!['normal','loading','draws'].includes(mode))return res.writeHead(404).end()
 res.setHeader('Content-Type','text/html')
 res.end(`<a></a><script type="module">
 import * as T from '/three.module.js'
 import {connect3D} from '/bridge.mjs'
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.1,80)
 const renderer=new T.WebGLRenderer()
 renderer.setSize(200,200)
 document.body.append(renderer.domElement)
 camera.position.set(0,1,6)
 const edge=connect3D(T,scene,camera,document.querySelector('a'),{url:location.origin,side:1,continuous:true,range:4,preload:5,path:'${mode==='loading'?'/floor.json':'/mesa/farshore.json'}'})
 window.crossingReport=()=>edge.report()
 const models=Array.from({length:24},(_,i)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(.2,.2,.2),new T.MeshBasicMaterial())
  mesh.position.set(i/12-1,1,-10)
  scene.add(mesh)
  return mesh
 })
 let speed=0,last=0
 onkeydown=e=>{speed=e.code==='KeyW'?-8:e.code==='KeyS'?8:0}
 onkeyup=()=>{speed=0}
 renderer.setAnimationLoop(now=>{
  const busy=${mode==='draws'}&&Math.abs(camera.position.z)<2
  if(busy&&now-last<60)return
  camera.position.z=edge.constrainZ(camera.position.z+speed*Math.min(.1,(now-last)/1000))
  last=now
  for(const [i,mesh] of models.entries())mesh.visible=busy||i===0
  edge.update(now)
  renderer.render(scene,camera)
 })
 </script>`)
})
try{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const runs=process.argv.includes('--study')?3:1
 for(let i=0;i<runs;i++)for(const mode of ['normal','loading','draws']){
  const r=await measure(base+mode,'crossing')
  console.log(mode,JSON.stringify(r))
  assert.equal(r.crossings,2)
  if(mode!=='normal')assert(r.leads.includes(mode))
  else assert.deepEqual(r.leads,[])
 }
 if(runs===3)for(const side of ['pine','mesa'])console.log(side,JSON.stringify(await measure(base+side+'/index.html','crossing')))
}finally{server.close()}
