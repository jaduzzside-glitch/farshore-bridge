import {find,matchSkill} from './find.mjs'
const $=id=>document.getElementById(id)
const data=await (await fetch('catalog.json')).json()
const tasks=await (await fetch('tasks.json')).json()
let ko=navigator.language.startsWith('ko'),selected='',generation=0
const l=(a,b)=>ko?a:b
const limits={
 quality:'화면 픽셀 부하만 줄입니다. 네트워크나 CPU 지연은 별도로 점검하세요. 화면 크기가 바뀌면 다시 생성하세요.',
 city:'144m 구역, 건물 충돌 위치 고정. Farshore 전용 GLB 16MB까지 지원합니다.',
 path:'상하좌우 같은 비용으로 최대 400만 칸을 탐색합니다. #은 벽이고 길이 없으면 빈 배열을 반환합니다.',
 ttl:'밀리초 단위입니다. 만료 항목은 조회하거나 prune()을 호출할 때 제거됩니다.',
 debounce:'마지막 입력만 실행합니다. 화면을 닫을 때 cancel()을 호출하세요.',
 stream:'필요한 키 전체를 전달하세요. attach와 release는 동기 함수여야 합니다.',
 pool:'실패하면 새 작업 배정을 멈춥니다. 이미 시작한 작업은 취소 신호를 처리해야 멈춥니다.',
 latest:'화면마다 따로 생성하세요. 최종 화면 갱신은 동기 함수여야 합니다.',
 coalesce:'사용자·권한·요청 조건별로 키를 구분하세요. 완료한 결과는 저장하지 않습니다.',
 lru:'바이트 대신 항목 수를 제한합니다. 필요한 경우 자원 해제 함수를 전달하세요.',
 chunks:'XZ 평면의 정사각형 구역입니다. 구역 데이터 로딩과 해제는 게임이 담당합니다.',
 terrain:'Y축이 위입니다. heightAt은 로컬 좌표를 사용하며 범위를 벗어나면 null을 반환합니다.',
 camera:'부모 객체가 없는 카메라를 사용하세요. 시간은 초, 회전은 도 단위입니다.'
}
const examples={
 quality:`const frame=quality({dpr:2})
// Simulate slow frames (50 ms each)
for(let i=0;i<40;i++)frame(50)
console.log(frame(50))`,
 path:"console.log(path(['...','.#.','...'],[0,0],[2,2]))",
 ttl:"let now=0\nconst c=ttl(()=>now)\nc.set('x',1,500)\nnow=500\nconsole.log(c.has('x')) // false",
 debounce:"const run=debounce(console.log,150)\nrun('A'); run('B'); run.flush() // B",
 stream:`const s=stream({load:async k=>k,attach:console.log,release:console.log})
s.update(['A'])
await Promise.resolve()
s.dispose()`,
 coalesce:`const once = coalesce()
let calls = 0
const load = () => ++calls
await Promise.all([once('A', load), once('A', load)])
console.log(calls) // 1`,
 latest:`const task = latest(async x => x, console.log)
await Promise.all([task.run('A'), task.run('B')]) // B`,
 pool:`const values = await pool([3,1,2], 2, async x => x*2)
console.log(values) // [6,2,4]`,
 lru:`const cache = lru(2)
cache.set('A',1)
cache.set('B',2)
cache.set('C',3)
console.log(cache.get('A')) // undefined`,
 chunks:`const update = chunks(64, 2)
update(0, 0)
const {enter, leave} = update(64, 0)
console.log(enter.length, leave.length) // 5 5`
}
async function demo(id){
 const m=await import('./'+id+'.mjs')
 if(id==='quality'){const frame=m.quality({dpr:2});for(let i=0;i<40;i++)frame(50);return 'Simulation · '+JSON.stringify(frame(50))}
 if(id==='path')return JSON.stringify(m.path(['...','.#.','...'],[0,0],[2,2]))
 if(id==='ttl'){let now=0;const c=m.ttl(()=>now);c.set('x',1,500);now=500;return '500ms → '+c.has('x')}
 if(id==='debounce'){const run=m.debounce(x=>x,150);run('A');run('B');return 'A + B → '+run.flush()}
 if(id==='stream'){
   const log=[]
   const s=m.stream({load:async k=>k,attach:k=>log.push('+'+k),release:k=>log.push('-'+k)})
   s.update(['A']);await Promise.resolve();s.dispose();return log.join(' ')
 }
 if(id==='coalesce'){
   const once=m.coalesce();let n=0
   await Promise.all([once('A',()=>++n),once('A',()=>++n)])
   return l('동시 요청 2건 → 실제 실행 ','2 requests → executions: ')+n
 }
 if(id==='pool')return JSON.stringify(await m.pool([3,1,2],2,async x=>x*2))
 if(id==='lru'){const c=m.lru(2);['A','B','C'].forEach(x=>c.set(x,x));return 'A → '+c.get('A')+' · B → '+c.get('B')+' · C → '+c.get('C')}
 if(id==='latest'){let result;const task=m.latest(async x=>x,v=>result=v);await Promise.all([task.run('A'),task.run('B')]);return 'A + B → '+result}
 if(id==='chunks'){const step=m.chunks(64,2);step(0,0);const v=step(64,0);return l('유지 20 · 진입 ','20 kept · enter ')+v.enter.length+l(' · 이탈 ',' · leave ')+v.leave.length}
}
function render(){
 document.documentElement.lang=ko?'ko':'en'
 const query=$('q').value.trim()
 const match=query?matchSkill(data,query):null
 const guides=document.querySelector('.guides')
 const links=[...guides.querySelectorAll('a')]
 const term=query.toLowerCase()
 const exact=links.find(a=>[a.dataset.guide,a.firstChild.textContent,a.querySelector('b').textContent].some(s=>s.toLowerCase()===term))
 const guide=exact?.dataset.guide??match?.api
 const focused=links.some(a=>a.dataset.guide===guide)
 for(const a of links)a.hidden=!!query&&a.dataset.guide!==guide
 $('related').hidden=!!query
 guides.hidden=!!query&&!focused
 guides.classList.toggle('single',focused)
 const hits=focused?[]:find(data,query)
 if(!hits.includes(selected))selected=hits[0]
 const id=selected
 generation++
 $('title').textContent=l('Three.js 게임 문제 해결','Three.js game troubleshooting')
 $('intro').textContent=l('증상으로 찾고 예제와 적용 한계를 확인하세요. 게임 파일은 변경하지 않습니다.','Start with a symptom. Run a local example and check its limits before changing your game.')
 $('language').hidden=false
 $('language').textContent=l('English','한국어')
 $('q').placeholder=l('예: 중복 요청, 동시 실행, 청크','Try duplicate requests, concurrency, chunks')
 $('island').textContent=l('섬 만들기','Island editor')
 $('open').textContent=l('함께 풀 다음 문제','Open contribution ideas')
 $('tasks').replaceChildren()
 for(const task of tasks){
   const d=document.createElement('details'),h=document.createElement('summary'),a=document.createElement('a')
   h.textContent=ko?task.ko:task.title
   a.textContent=l('기여 방법 →','How to contribute →')
   a.href=$('give').href
   const ul=document.createElement('ul')
   for(const text of task.accept){const li=document.createElement('li');li.textContent=text;ul.append(li)}
   const test=document.createElement('a')
   test.href=task.test;test.textContent=l('검증 테스트','Contract test')
   d.append(h,ul,test,' · ',a);$('tasks').append(d)
 }
 $('give').textContent=l('기여하기','Contribute')
 $('suggest').textContent=l('해결할 문제 제안','Suggest a problem')
 $('count').textContent=focused?l('관련 예제 1개','1 matching guide'):hits.length+l('개 모듈',' modules')
 $('items').replaceChildren()
 document.querySelector('main').hidden=focused
 document.querySelector('article').hidden=!id
 if(!id){$('items').textContent=l('일치하는 항목이 없습니다.','No matches.');return}
 for(const key of hits){
   const btn=document.createElement('button'),span=document.createElement('span')
   span.textContent=key
   btn.append(span,ko?data[key].ko:data[key].en)
   btn.setAttribute('aria-pressed',String(key===id))
   btn.onclick=()=>{selected=key;history.replaceState(null,'','#'+key);render();document.querySelector('#items [aria-pressed=true]')?.focus()}
   $('items').append(btn)
 }
 const row=data[id]
 $('key').textContent=id+'.mjs'
 $('tag').textContent=(row.three?'Three.js':'ES module')+' · '+row.bytes+' B · MIT'
 $('name').textContent=ko?row.ko:row.en
 $('limit').textContent=ko?limits[id]||row.limit:row.limit
 $('usage').textContent="import {"+id+"} from './farshore-"+id+"/"+id+".mjs'\n\n"+(examples[id]||row.usage)
 $('output').textContent=''
 $('run').textContent=id==='city'?l('거리 걷기 ↗','Walk city ↗'):row.three?l('섬에서 체험 ↗','Open island ↗'):l('예제 실행 ▶','Run example ▶')
 $('run').hidden=!row.three&&!examples[id]
 $('copy').textContent=l('예제 복사','Copy example')
 $('zip').href=id+'.zip';$('zip').textContent=l('ZIP 다운로드','Download ZIP')
 $('install').textContent=l('ZIP 압축 해제 후','After extracting the ZIP')
 $('cmd').textContent=id==='city'?'cd farshore-city\npython3 -m http.server 8000 --bind 127.0.0.1':row.three?'Three.js · 0.179.1 / 0.180.0 / 0.181.2 / 0.188.0':'node --test farshore-'+id+'/'+id+'.test.mjs'
 $('hint').textContent=id==='city'?'http://127.0.0.1:8000/':l('예제는 압축을 푼 폴더의 상위 경로에서 실행하세요.','Run from the parent of the extracted folder.')
 $('source').textContent=l('소스 보기','Source');$('source').href=id+'.mjs'
 $('license').textContent='MIT';$('license').href=id+'.LICENSE'
 $('tests').textContent=l('테스트 보기','Tests');$('tests').href='https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/'+(row.three?'examples/library-test.mjs':'library/tests/'+id+'.test.mjs')
 $('sum').textContent='SHA-256 · '+row.sha256
}
$('q').oninput=()=>{selected='';render()}
$('language').onclick=()=>{ko=!ko;render()}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('usage').textContent);$('output').textContent=l('복사했습니다.','Copied.')}catch{$('output').textContent=l('예제를 직접 선택해 복사하세요.','Select and copy the snippet manually.')}}
$('run').onclick=async()=>{
 const n=generation
 if(selected==='city'){location.assign('../city/');return}
 if(data[selected].three){location.assign('../library/');return}
 try{const value=await demo(selected);if(n===generation)$('output').textContent=value}
 catch{if(n===generation)$('output').textContent=l('실행 실패','Run failed')}
}
$('q').value=new URLSearchParams(location.search).get('q')||''
selected=location.hash.slice(1)
render()
