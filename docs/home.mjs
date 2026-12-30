import {simulation,worldGrid} from './library/world-runtime.mjs'

const hints={
 replayRecorder:'매 틱 버퍼를 비우기 전에 상태와 사건 순서를 기록하고 예상 틱 수를 확인해 JSON을 저장하세요.',
 compareSchedules:'예제에서는 15회씩 갱신한 두 실행 중 한쪽에서만 6틱에 보상이 중복됐습니다. 실제 비교에는 같은 조건의 기록 두 개가 필요합니다.',
 npcSimulation:'옆 구역은 이동 정보로 좌표를 추정합니다. 다시 접근할 때 위치를 비교하고, 충돌 같은 사건은 즉시 처리하세요.',
 ambientCrowd:'익명 행인은 경로별로 묶고 상호작용한 인물은 독립 NPC로 바꾸세요.',
 simulation:'가까운 NPC는 매번, 먼 NPC는 간격을 두고 계산하세요. 같은 경로에서 CPU 시간과 복귀 시 위치를 비교하세요.',
 worldMemory:'예제에서는 같은 ID의 문도 구역별로 저장해 다시 불러오면 열린 문과 닫힌 문이 구별됩니다. 기존 저장 체계가 이미 구분하면 그대로 쓰세요.',
 timeline:'기록한 틱의 상태를 복원하세요. 기록이 없으면 과거 위치를 복원할 수 없습니다.',
 deliveries:'주변 구역의 변경만 보내세요. 패킷을 한 번 누락한 뒤 복구 결과를 비교하세요.',
 patrol:'장애물 없는 두 지점 사이의 순찰을 계산합니다. 양쪽 끝에서 방향을 확인하세요.',
 visualSample:'시각 효과에만 오차를 허용하세요. 충돌과 행동 변경은 즉시 반영해야 합니다.',
 movementHost:'호스트에서 이동 제안을 검증합니다. 인증과 충돌 검사는 게임에서 제공해야 합니다.',
 worldGrid:'사물을 구역 단위로 관리하세요. 음수 좌표와 구역별 복구를 확인하세요.'
}
export function localHint(api){return document.documentElement.lang==='ko'?hints[api]:null}

export function setupHome(search,filter){
 const lang=()=>document.documentElement.lang==='ko'
 const grid=worldGrid('home',{size:10})
 const calls=[[],[],[]]
 for(const x of [0,10,20])grid.cell(x,0)
 const advance=simulation(grid,{radius:1,interval:5})
 for(let tick=0;tick<=10;tick++)advance(tick,[[0,0]],({x,t})=>calls[x].push(t))
 function render(){
  search.placeholder=lang()?'예: 맵을 바꾸면 문이 다시 닫혀요':'Doors reset when I switch maps'
  const labels=lang()?['현재 구역','옆 구역','먼 구역']:['Here','Adjacent','Distant']
  document.querySelector('#ticks').innerHTML=calls.map((list,i)=>'<div>'+labels[i]+Array.from({length:11},(_,t)=>'<i aria-hidden="true" class="'+(list.includes(t)?'on':'')+'"></i>').join('')+'<b>'+list.length+'</b></div>').join('')
  filter()
 }
 document.querySelector('#language').onclick=()=>{
  document.documentElement.lang=lang()?'en':'ko'
  render()
 }
 document.querySelector('#try').onclick=()=>{
  search.value=lang()?'멀리 있는 NPC 때문에 끊겨요':'Update distant NPCs less often'
  filter()
  document.querySelector('#answer').scrollIntoView({block:'nearest'})
 }
 function reveal(){
  const target=document.getElementById(location.hash.slice(1))
  const details=target?.closest('details')
  if(details){details.open=true;target.scrollIntoView()}
 }
 window.addEventListener('hashchange',reveal)
 render()
 reveal()
}
