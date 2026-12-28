// Draw on demand only. No app state, asset requests or animation loop.
import {alignZones} from '../bridge.mjs'
const ui=document.querySelector('#align-demo')
const status=ui.querySelector('output')
const launch=ui.querySelector('button')
launch.onclick=async()=>{
 launch.disabled=true
 status.textContent='3D 준비 중…'
 try{show(await import('../three.module.js'))}
 catch{status.textContent='WebGL을 확인한 뒤 다시 시도하세요.';launch.disabled=false}
}
function show(T){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 const renderer=new T.WebGLRenderer({antialias:true})
 const canvas=renderer.domElement
 canvas.style.cssText='display:block;width:100%;aspect-ratio:2;border-radius:16px;margin:1em 0'
 canvas.setAttribute('aria-label','두 구역의 입구와 연결 상태 · Doorway alignment')
 renderer.setSize(1200,600,false)
 renderer.setClearColor(0x102a30)
 const light=new T.DirectionalLight(0xffeac1,2.5)
 light.position.set(5,12,6)
 scene.add(light,new T.HemisphereLight(0xfff8dd,0x668898,1.8))
 const materials=new Map()
 const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7)
 function shape(root,geometry,color,x,y,z,w,h,d){
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
   const obj=new T.Mesh(geometry,materials.get(color))
   obj.position.set(x,y,z)
   obj.scale.set(w,h,d)
   root.add(obj)
   return obj
 }
 function district(forest){
   const root=new T.Group(),gate=new T.Object3D()
   root.add(gate)
   const floor=shape(root,cube,forest?0x449e83:0xd07a53,0,-.6,7,17,1,14)
   const road=shape(root,cube,0xf6dcb0,0,-.1,7,8,.2,14)
   for(const sign of [-1,1]){
     shape(root,cube,0x15353b,4.15*sign,.85,.28,.48,1.7,.5)
     shape(root,cube,0x95ffe1,4.15*sign,1.9,.28,.68,.45,.68)
     for(let j=0;j<3;j++){
       const x=sign*(5.9+.45*(j%2)),z=2.8+4.2*j,h=2.5+((j+sign+1)%3)
       if(forest){
         shape(root,cube,0x70473a,x,.65,z,.5,1.5,.5)
         shape(root,cone,0x104d48,x,1.8,z,3.5,h,3.5)
         shape(root,cone,0x78bf76,x,3,z,2.7,h,2.7)
       }else{
         shape(root,cube,0xffbd79,x,h/2,z,2.9,h,3.1)
         shape(root,cube,0x8e4339,x,h,z,3.1,.5,3.4)
         for(let k=0;k<2;k++)shape(root,cube,0x274855,x+(k-.5)*1.35,h-.98,z+1.57,.76,.92,.08)
       }
     }
   }
   for(let j=0;j<5;j++)shape(root,cube,0xc68552,0,.02,1.5+2.6*j,.18,.04,1.3)
   shape(root,cube,0x136e64,0,.03,.14,7.8,.05,.28)
   return {root,gate,proxies:[floor,road]}
 }
 const a=district(true),b=district(false)
 const wall=shape(b.root,cube,0xe73b35,0,1,.75,7.5,2,.6)
 wall.visible=false
 a.root.position.set(-6,0,0)
 b.root.position.set(7,1,-6)
 b.root.rotation.y=.45
 b.root.scale.setScalar(.8)
 scene.add(a.root,b.root)
 function draw(){
   const box=new T.Box3().setFromObject(scene)
   const center=box.getCenter(new T.Vector3())
   camera.position.copy(center).add(new T.Vector3(27,32,19))
   camera.lookAt(center)
   camera.updateMatrixWorld()
   const projected=box.applyMatrix4(camera.matrixWorldInverse)
   const size=projected.getSize(new T.Vector3())
   const h=Math.max(size.x/2,size.y)*.55
   Object.assign(camera,{top:h,bottom:-h,right:2*h,left:-2*h})
   camera.updateProjectionMatrix()
   renderer.render(scene,camera)
 }
 let handle
 function run(block){
   if(handle?.ok)handle.undo()
   scene.remove(b.root)
   wall.visible=block
   b.proxies.length=2
   if(block)b.proxies.push(wall)
   handle=alignZones(T,a,b,{mount:true})
   if(!handle.ok)scene.add(b.root)
   status.textContent=handle.ok?'연결 완료 · 입구 일치 / Joined':'연결 중단 · '+handle.code+' · 구역 '+handle.input+' / row '+handle.rowIndex
   draw()
 }
 ui.querySelector('[data-fit]').onclick=()=>run(false)
 ui.querySelector('[data-wall]').onclick=()=>run(true)
 ui.querySelector('[data-reset]').onclick=()=>{
   if(handle?.ok)handle.undo()
   handle=null
   wall.visible=false
   scene.add(b.root)
   status.textContent='정렬 전 · 위치, 높이, 방향이 다른 두 구역 / Separate'
   draw()
 }
 launch.replaceWith(canvas)
 ui.querySelector('div').hidden=false
 ui.querySelector('[data-reset]').click()
}
