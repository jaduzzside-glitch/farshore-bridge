import {starterFor,starters,taskFocus,normalizeGoal,recommend,searchModules} from './match.mjs'
const copy=document.querySelector('[data-copy]')
if(copy)copy.onclick=async()=>{
 const url=new URL(copy.dataset.copy,location.href)
 const choice=document.querySelector('[data-start]:not([hidden])')
 const mode=choice&&document.querySelector('#search')?.value?choice.dataset.start:null
 const clarification=document.querySelector('#skill-match:not([hidden])[data-clarify] span')?.textContent
 const skill=document.querySelector('#skill-match:not([hidden]) strong')?.textContent
 const runtime=copy.dataset.runtime||''
 const message=clarification||runtime+ (skill?'Check the '+skill+' skill first if available. ':'')+(mode?'Use the '+mode+' starter. ':'')+'Review '+url+' for my task. Check requirements and limits. Show the smallest suitable example and its test. Ask before installing or editing files. Keep project data local.'
 try{await navigator.clipboard.writeText(message);copy.textContent='Copied · 복사 완료'}
 catch{prompt('Copy · 복사',message)}
}
const search=document.querySelector('#search')
if(search){
 const section=document.querySelector('section')
 let hits,mode,guide
 function filter(){
   const query=normalizeGoal(search.value)
   const result=recommend(search.value)
   const match=result.skill||result.question?result:null
   const panel=document.querySelector('#skill-match')
   panel.hidden=!match
   if(match){
    panel.toggleAttribute('data-clarify',!!match.question)
    panel.querySelector('nav').hidden=!!match.question
    panel.querySelector('strong').textContent=match.skill||'확인 후 선택 · '+match.candidate
    panel.querySelector('span').textContent=match.question?match.question:match.mode?starters[match.mode][1]+' · '+starters[match.mode][0]:'기존 프로젝트 우선 · Keep your project'
    if(match.skill)panel.querySelector('#skill-zip').href='.well-known/agent-skills/'+match.skill+'.zip'
    if(match.guide)panel.querySelector('#skill-guide').href=match.guide
   }
   const focus=taskFocus(query)
   const runtime=focus.startsWith('world:')&&match?.api
   copy.dataset.runtime=runtime?match.use+'\n'+match.next+' '+match.verify+' ':''
   if(runtime)panel.querySelector('span').textContent=match.api+' · '+match.next
   guide=runtime?'memory':({glb:'glb',stream:'streaming',align:'align',pair:true,transition:true})[focus]
   hits=guide||(query&&focus==='skip')||focus==='ambiguous'||match?.question||(!query&&search.value.trim())?[]:searchModules(query)
   mode=guide||(!match&&search.value)?null:starterFor(query,hits[0])
   for(const link of document.querySelectorAll('[data-start]'))link.hidden=!!search.value&&link.dataset.start!==mode
   for(const link of document.querySelectorAll("[data-zip]"))link.parentElement.hidden=!!search.value&&link.dataset.zip!==mode
   copy.dataset.copy=guide==='glb'?'glb/':guide==='streaming'?'solve/threejs-world-streaming.json':guide?'solve/worlds.json':mode?'solve/threejs-game-starter.json':hits[0]&&search.value?'solve/'+hits[0]+'.json':search.value?'solve/index.json':'start.json'
   for(const card of section.children)card.hidden=!hits.includes(card.id)
   for(const id of hits)section.append(document.getElementById(id))
   document.querySelector('#results').textContent=match?.question?'':runtime?match.verify:guide==='glb'?'▶ GLB 분석 · Inspect a Blender export':guide==='streaming'?'▶ 주변 청크 로딩 · Stream nearby tiles':guide==='align'?'▶ 두 입구 정렬 · Align entrances':guide?'▶ 경계 검사와 끊김 진단 · Check two maps and frame drops':mode?'▶ '+starters[mode][1]+' · '+starters[mode][0]:search.value?(hits.length?hits.length+' results · 검색 결과':'No matches · 검색 결과가 없습니다'):''
 }
 search.oninput=filter
 search.form.onsubmit=e=>{e.preventDefault();if(guide==='glb')location.assign('glb/');else if(guide==='streaming')location.assign('solve/threejs-world-streaming.html');else if(guide==='memory')location.assign('https://github.com/jaduzzside-glitch/farshore-bridge#world-memory');else if(guide)location.assign('solve/worlds.html'+(guide==='align'?'#align-demo':''));else if(mode)location.assign(starters[mode][2]);else if(hits.length)document.getElementById(hits[0]).click()}
 filter()
}
