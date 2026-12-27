// GLB 2.0 metadata only. Skip binary payload, names and URIs in reports.
const bad=()=>{throw Error('Invalid or unsupported GLB metadata')}
const uint=n=>Number.isSafeInteger(n)&&n>=0?n:bad()
const array=a=>a===undefined?[]:Array.isArray(a)?a:bad()
const item=(list,i)=>list[uint(i)]??bad()
export function header(bytes,size){
 if(bytes.length!==20)bad()
 const v=new DataView(bytes.buffer,bytes.byteOffset,20)
 const [magic,version,length,n,type]=[0,4,8,12,16].map(i=>v.getUint32(i,true))
 if(magic!==0x46546c67||version!==2||length!==size||type!==0x4e4f534a||n%4||!n||20+n>size)bad()
 if(n>8*1024*1024)throw Error('JSON header exceeds 8 MiB limit')
 return n
}
export function inspect(bytes,size){
 const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
 if(d?.asset?.version!=='2.0')bad()
 const meshes=array(d.meshes),nodes=array(d.nodes),accessors=array(d.accessors)
 const images=array(d.images),buffers=array(d.buffers),views=array(d.bufferViews)
 const external=[...images,...buffers].filter(b=>typeof b.uri==='string'&&!/^data:/i.test(b.uri)).length
 const extensions=new Set([...array(d.extensionsUsed),...array(d.extensionsRequired)])
 const decoderHints=['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].filter(k=>extensions.has(k))
 const imageViews=new Set(images.filter(i=>i.bufferView!==undefined).map(i=>uint(i.bufferView)))
 let imageViewBytes=0
 for(const i of imageViews)imageViewBytes=uint(imageViewBytes+uint(item(views,i).byteLength))
 const costs=meshes.map((m,index)=>{
   let triangles=0
   const primitives=array(m.primitives)
   if(!primitives.length)bad()
   for(const p of primitives){
     const mode=p.mode??4
     if(uint(mode)>6)bad()
     const count=uint(item(accessors,p.indices??p.attributes?.POSITION).count)
     if(mode===4&&count%3)bad()
     triangles=uint(triangles+(mode===4?count/3:mode===5||mode===6?Math.max(0,count-2):0))
   }
   return {index,triangles,primitives:primitives.length,instances:0}
 })
 for(const node of nodes){
   if(node.mesh===undefined)continue
   const cost=item(costs,node.mesh)
   const attrs=node.extensions?.EXT_mesh_gpu_instancing?.attributes
   const n=attrs?uint(item(accessors,Object.values(attrs)[0]).count):1
   cost.instances=uint(cost.instances+n)
 }
 let triangles=0,primitives=0
 for(const c of costs){
   c.triangles=uint(c.triangles*c.instances)
   triangles=uint(triangles+c.triangles)
   primitives=uint(primitives+c.primitives*c.instances)
 }
 const gridMetadata=size<=16000000&&buffers.length===1&&!buffers[0].uri&&!images.length&&!extensions.size&&nodes.length===37&&nodes.every(n=>n.extras?.farshore==='grid-24-v1')
 return {bytes:size,meshes:meshes.length,nodes:nodes.length,triangles,primitiveInstances:primitives,
   imageViewBytes,external,decoderHints,gridMetadata,
   topMeshes:costs.filter(c=>c.instances).sort((a,b)=>b.triangles-a.triangles).slice(0,3).map(({index,triangles,instances})=>({index,triangles,instances})),
   next:external?'Check external resources before deployment.':decoderHints.length?'Check decoder support in the target loader.':imageViewBytes>size/2?'Compare texture sizes before reducing geometry.':primitives>100?'Measure draw calls and test batching static geometry.':'Measure frame time in the target scene.',
   scope:'Metadata only. All mesh nodes, no culling or runtime timing.'}
}
