// Farshore MIT. Fictional street layout. Axes in meters, Y up.
export function city(T,{seed=1930}={}){
 if(!Number.isSafeInteger(seed))throw TypeError('Expected integer seed')
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const group=new T.Group(),blocks=[],parts=[]
 function box(x,y,z,w,h,d,color,tilt=0){
   parts.push({x,y,z,w,h,d,color,tilt})
 }
 box(0,-.1,0,144,.2,144,0x968675)
 for(const x of [-.72,.72])box(x,.022,0,.09,.04,144,0x40403c)
 for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){
   const x=24*i+12,z=24*j+12
   box(x,.06,z,18,.12,18,0xc7b69f)
   for(const dx of [-4,4])for(const side of [-1,1]){
     const a=x+dx,b=z+side*4,h=3.4+Math.floor(random()*3)*2.65
     blocks.push([a,b])
     const face=[0x9c5140,0xedc797,0xd5b795,0xece0c6][Math.floor(random()*4)]
     const trim=0x52332b,roof=0x374254
     box(a,h/2,b,7.8,h,7.8,face)
     for(const sign of [-1,1]){
       box(a,h+.62,b+sign*2.15,8.45,.24,4.58,roof,sign*.27)
       box(a+sign*3.7,h/2,b+side*3.93,.18,h,.16,trim)
       for(let level=1.7;level<h;level+=2.65){
         for(const k of [-2.25,0,2.25]){
           const glass=random()<.32?0xffdb90:0x345057
           if(sign===1)box(a+k,level,b+side*3.94,1.52,1.52,.13,glass)
           box(a+sign*3.94,level,b+k,.13,1.52,1.52,glass)
         }
       }
     }
     box(a,1.25,b+side*4,.97,2.5,.1,trim)
     box(a,2.91,b+side*4.36,7.55,.14,1.17,random()<.5?0xab4328:0x236763,side*.2)
   }
   box(x-8,.0+2,z-8,.14,4,.14,0x38342e)
   box(x-8,4,z-8,.5,.74,.5,0xffcd73)
 }
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 const mesh=new T.InstancedMesh(geo,mat,parts.length),temp=new T.Object3D()
 parts.forEach(({x,y,z,w,h,d,color,tilt},i)=>{
   temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.x=tilt;temp.updateMatrix()
   mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,new T.Color(color))
 })
 group.add(mesh)
 function walkable(x,z){
   return Math.abs(x)<71&&Math.abs(z)<71&&!blocks.some(([a,b])=>Math.abs(x-a)<4.3&&Math.abs(z-b)<4.3)
 }
 return {group,walkable,dispose(){group.removeFromParent();mesh.dispose();geo.dispose();mat.dispose()}}
}
