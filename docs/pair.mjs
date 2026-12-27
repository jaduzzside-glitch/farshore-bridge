import {inspectPair} from './bridge.mjs'
const form=document.querySelector('#pair-check'), output=form.querySelector('output')
let revision=0
form.onchange=()=>{revision++;output.textContent=''}
form.onsubmit=async event=>{
 event.preventDefault()
 const current=++revision
 const files=[...form.querySelectorAll('input')].map(input=>input.files[0])
 output.textContent='검사 중…'
 try{
   const bytes=await Promise.all(files.map(async file=>file.size>32768?{length:file.size}:new Uint8Array(await file.arrayBuffer())))
   if(current!==revision)return
   const report=inspectPair(...bytes)
   output.textContent=(report.ok?'정적 경계 통과':'확인 필요 · 파일 '+report.input)+'\n'+JSON.stringify(report,null,2)
 }catch{
   if(current===revision)output.textContent='파일을 열 수 없습니다. 다시 선택하세요.'
 }
}
