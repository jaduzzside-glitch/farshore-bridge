import {starterFor,starters,boundaryCheck,crossingLag} from './solve/goals.mjs'
import {find} from './solve/find.mjs'
const copy=document.querySelector('[data-copy]')
copy.onclick=async()=>{
 const url=new URL(copy.dataset.copy,location.href)
 const choice=document.querySelector('[data-start]:not([hidden])')
 const mode=choice&&document.querySelector('#search')?.value?choice.dataset.start:null
 const message=(mode?'Use the '+mode+' starter. ':'')+'Review '+url+' for my task. Check requirements and limits. Show the smallest suitable example and its test. Ask before installing or editing files. Keep project data local.'
 try{await navigator.clipboard.writeText(message);copy.textContent='Copied · 복사 완료'}
 catch{prompt('Copy · 복사',message)}
}
const search=document.querySelector('#search')
if(search){
 const catalog=await (await fetch('./solve/catalog.json')).json()
 const section=document.querySelector('section')
 let hits,mode,guide
 function filter(){
   guide=boundaryCheck(search.value)||crossingLag(search.value)
   hits=guide?[]:find(catalog,search.value)
   mode=guide?null:starterFor(search.value,hits[0])
   for(const link of document.querySelectorAll('[data-start]'))link.hidden=!!search.value&&link.dataset.start!==mode
   copy.dataset.copy=guide?'solve/worlds.json':mode?'start.json':hits[0]&&search.value?'solve/'+hits[0]+'.json':search.value?'solve/index.json':'start.json'
   for(const card of section.children)card.hidden=!hits.includes(card.id)
   for(const id of hits)section.append(document.getElementById(id))
   document.querySelector('#results').textContent=guide?'▶ 경계 검사와 끊김 진단 · Check two maps and frame drops':mode?'▶ '+starters[mode][1]+' · '+starters[mode][0]:search.value?(hits.length?hits.length+' results · 검색 결과':'No matches · 검색 결과가 없습니다'):''
 }
 search.oninput=filter
 search.form.onsubmit=e=>{e.preventDefault();if(guide)location.assign('solve/worlds.html');else if(mode)location.assign(starters[mode][2]);else if(hits.length)document.getElementById(hits[0]).click()}
 filter()
}
