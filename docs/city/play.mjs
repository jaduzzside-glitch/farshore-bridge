export function play(T,scene,camera,mode,count=5){
 const status=document.querySelector('#goal')
 const night=mode==='night'||mode==='collect'
 if(night){
   scene.background.setHex(0x161430)
   scene.fog.color.copy(scene.background)
   scene.fog.density=.033
   scene.children.filter(o=>o.isLight).forEach(light=>{light.intensity*=.35;light.color.setHex(0xa5baff)})
   const neon=[0x45efff,0xff568d,0xffba56]
   const objects=[]
   for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){
     for(const s of [-1,1])for(const k of [-4,4]){
       const x=i*24+12,z=j*24+12,c=neon[(i-j+6+(s===1?1:0))%3]
       objects.push([x+k,2.95,z+s*8.95,7.5,.12,.1,c],[x+s*8.03,2.95,z+k,.1,.12,6,c])
       for(const dx of [-2.25,2.25])objects.push([x+k+dx,1.7,z+s*7.99,1.42,1.4,.09,c])
     }
   }
   const neonMesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),objects.length)
   const o=new T.Object3D()
   objects.forEach(([x,y,z,w,h,d,c],i)=>{
     o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix()
     neonMesh.setMatrixAt(i,o.matrix);neonMesh.setColorAt(i,new T.Color(c))
   })
   scene.add(neonMesh)
   const glow=new T.PointLight(0x55ccff,14,9)
   scene.add(glow)
   glow.position.set(-1,2,6)
   if(mode==='night')return ()=>glow.position.copy(camera.position)
 }
 if(mode!=='collect')return ()=>{}
 const spots=[[-1.65,10],[0,0],[24,0],[24,-10],[24,-24]].slice(0,count)
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
   const a=i*Math.PI/5,r=i%2?.28:.66
   shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
 }
 shape.closePath()
 const star=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.12,bevelThickness:.035,bevelSize:.035,bevelSegments:1}),new T.MeshBasicMaterial({color:0xffda52}))
 const light=new T.PointLight(0xffba39,14,6)
 star.add(light);scene.add(star)
 let score=0
 const again=document.querySelector('#again')
 function reset(){
   camera.position.set(-1.65,1.68,16);camera.rotation.set(0,0,0)
   score=0;again.hidden=true;star.visible=true
 }
 again.onclick=reset
 return time=>{
   if(score===spots.length)return
   const [x,z]=spots[score],dx=x-camera.position.x,dz=z-camera.position.z
   const distance=Math.hypot(dx,dz)
   if(distance<1.55){
     score++
     if(score===spots.length){
       star.visible=false;status.textContent='★'.repeat(count)+' '+count+'/'+count+' · 완료!';again.hidden=false
     }
     return
   }
   star.position.set(x,1.55+.15*Math.sin(time*.004),z)
   star.rotation.y=camera.rotation.y+.55*Math.sin(time*.003)
   const angle=Math.atan2(dx,-dz)+camera.rotation.y
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8]
   status.textContent='★ '+score+'/'+count+'   '+arrow+' '+Math.ceil(distance)+'m'
 }
}
