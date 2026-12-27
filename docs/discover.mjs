import {find} from './solve/find.mjs'
const copy=document.querySelector('[data-copy]')
copy.onclick=async()=>{
 const url=new URL(copy.dataset.copy,location.href)
 const message='Review '+url+' for my task. Check requirements and limits. Show the smallest suitable example and its test. Ask before installing or editing files. Keep project data local.'
 try{await navigator.clipboard.writeText(message);copy.textContent='Copied · 복사 완료'}
 catch{prompt('Copy · 복사',message)}
}
const search=document.querySelector('#search')
if(search){
 const catalog=await (await fetch('./solve/catalog.json')).json()
 const section=document.querySelector('section')
 let hits
 function filter(){
   hits=find(catalog,search.value)
   for(const card of section.children)card.hidden=!hits.includes(card.id)
   for(const id of hits)section.append(document.getElementById(id))
   document.querySelector('#results').textContent=search.value?(hits.length?hits.length+' results · 검색 결과':'No matches · 검색 결과가 없습니다'):''
 }
 search.oninput=filter
 search.form.onsubmit=e=>{e.preventDefault();if(hits.length)document.getElementById(hits[0]).click()}
 filter()
}
