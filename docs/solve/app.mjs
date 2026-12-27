import {find} from './find.mjs'
const $=id=>document.getElementById(id)
const data=await (await fetch('catalog.json')).json()
const tasks=await (await fetch('tasks.json')).json()
let ko=navigator.language.startsWith('ko'),selected='',generation=0
const l=(a,b)=>ko?a:b
const limits={
 pool:'실패하면 새 작업 배정을 멈춥니다. 이미 시작한 작업은 취소 신호를 처리해야 멈춥니다.',
 latest:'화면마다 따로 생성하세요. 최종 화면 갱신은 동기 함수여야 합니다.',
 coalesce:'사용자·권한·요청 조건별로 키를 구분하세요. 완료한 결과는 저장하지 않습니다.',
 lru:'바이트 대신 항목 수를 제한합니다. 필요한 경우 자원 해제 함수를 전달하세요.',
 chunks:'XZ 평면의 정사각형 구역입니다. 구역 데이터 로딩과 해제는 게임이 담당합니다.',
 terrain:'Y축이 위입니다. heightAt은 로컬 좌표를 사용하며 범위를 벗어나면 null을 반환합니다.',
 camera:'부모 객체가 없는 카메라를 사용하세요. 시간은 초, 회전은 도 단위입니다.'
}
const examples={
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
 const hits=find(data,$('q').value)
 if(!hits.includes(selected))selected=hits[0]
 const id=selected
 generation++
 $('title').textContent=l('이미 푼 문제, 바로 가져다 쓰세요.','Reuse a solution. Skip the rewrite.')
 $('intro').textContent=l('작은 예제로 먼저 실행하고 필요한 코드만 프로젝트에 추가하세요.','Try a small example, then add just the module you need.')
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
 $('count').textContent=hits.length+l('개 결과',' results')
 $('items').replaceChildren()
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
 $('run').textContent=row.three?l('섬에서 체험 ↗','Open island ↗'):l('예제 실행 ▶','Run example ▶')
 $('run').hidden=!row.three&&!examples[id]
 $('copy').textContent=l('예제 복사','Copy example')
 $('install').textContent=l('프로젝트 루트에서 실행','From your project root')
 $('cmd').textContent='node "$KIT" plan '+id+'\nnode "$KIT" install '+id
 $('hint').textContent=l('GitHub 저장소를 내려받아 KIT에 library/index.mjs의 절대 경로를 지정하세요.','Download the GitHub repository and set KIT to the absolute path of library/index.mjs.')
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
 if(data[selected].three){location.assign('../library/');return}
 try{const value=await demo(selected);if(n===generation)$('output').textContent=value}
 catch{if(n===generation)$('output').textContent=l('실행 실패','Run failed')}
}
selected=location.hash.slice(1)
render()
