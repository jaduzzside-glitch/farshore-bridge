import {header,inspect} from './read.mjs'
const $=id=>document.getElementById(id)
let revision=0
async function show(input){
 const ticket=++revision
 $('details').hidden=true
 $('status').textContent='Reading…'
 $('summary').replaceChildren()
 try{
   const file=await input
   const n=header(new Uint8Array(await file.slice(0,20).arrayBuffer()),file.size)
   const r=inspect(await file.slice(20,20+n).arrayBuffer(),file.size)
   if(ticket!==revision)return
   for(const [name,value] of [['Triangles · 삼각형',r.triangles],['Mesh objects · 메시',r.meshes],['File bytes · 파일 크기',r.bytes]]){
     const card=document.createElement('div'),label=document.createElement('small'),v=document.createElement('strong')
     card.className='card';label.textContent=name;v.textContent=value.toLocaleString('en-US')
     card.append(label,v);$('summary').append(card)
   }
   $('meshes').textContent=r.topMeshes.map(m=>'#'+m.index+'  ·  '+m.triangles+' triangles total · '+m.instances+' instance(s) included').join('\n')
   $('status').textContent='External references '+r.external+' · Decoder hints '+(r.decoderHints.join(', ')||'—')
   $('hint').textContent=r.next
   $('report').textContent=JSON.stringify(r,null,2)
   $('details').hidden=false
 }catch{if(ticket===revision)$('status').textContent='Check GLB 2.0 format and metadata size · 파일 형식을 확인하세요.'}
}
$('file').onchange=e=>{if(e.target.files[0])show(e.target.files[0])}
$('sample').onclick=()=>show(fetch('../city/metro.glb').then(r=>r.blob()))
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('report').textContent);$('status').textContent='Copied · 복사 완료'}
 catch{$('status').textContent='Select the report below to copy it.'}
}
