// One diagnosis per real fixture. EN and KO share the same code and measurements.
import {problemPaths} from '../library/goals.mjs'
import {worldExample,browserExample} from '../library/world-examples.mjs'
const topics=[
 ['simulation',problemPaths.simulation,
  ['NPC frame drops','How to reduce distant NPC updates in Three.js','My Three.js game slows down when hundreds of NPCs update. Replaying the same camera route with NPC logic paused can separate simulation cost from rendering.',
   'Group actors by zone. Update the player zone every tick and its neighbor every five ticks. Explicitly wake a sleeping zone for a quest or collision.',
   'Over 11 ticks the three zones receive 11, 3 and 0 callbacks. Updating all three every tick would take 33. This measures callbacks, not FPS.',
   'If pausing NPC logic barely changes frame time, inspect draw calls and GPU work. Compare p95 frame time on the same route before shipping.'],
  ['NPC 프레임 드롭','Three.js에서 먼 NPC의 갱신 횟수 줄이기','NPC가 많은 곳에서 끊기면 같은 경로에서 행동 계산만 잠시 꺼 보세요. 시뮬레이션 비용과 화면을 그리는 비용을 구분하는 첫 검사입니다.',
   '구역별로 인물을 묶어 현재 구역은 매 틱, 옆 구역은 5틱마다 갱신합니다. 퀘스트나 충돌이 발생한 구역은 직접 깨우세요.',
   '11틱 동안 세 구역을 매번 처리하면 33회입니다. 예제에서는 각각 11회, 3회, 0회로 총 14회 호출합니다. FPS 측정값은 아닙니다.',
   '행동 계산을 꺼도 차이가 작다면 드로 콜과 GPU 부하를 확인하세요. 적용 전후 같은 경로의 프레임 시간 95백분위수를 비교하세요.']],
 ['npcSimulation',problemPaths.npcSimulation,
  ['Nearby positions','Predict NPC positions in adjacent Three.js zones','A character across the street needs to keep moving even when the next zone updates less often. Check the handoff when the player crosses.',
   'Keep position, velocity and time in the adjacent view. Read predicted coordinates between changes. Return to authoritative state on entry.',
   'The guard starts at X=12, reaches 17 at tick 5 and crosses into full detail at X=18 on tick 6.',
   'Prediction can miss a turn. Keep collision decisions authoritative. Read a single known actor directly if you do not need a zone scheduler.'],
  ['인접 구역 좌표','Three.js 인접 구역 NPC 위치 예측과 전환','옆 구역 갱신을 줄이더라도 길 건너 경비병의 움직임이 이어져야 합니다. 플레이어가 경계를 지날 때 좌표가 튀는지 확인하세요.',
   '인접 구역은 기준 위치와 속도, 시간을 이용해 좌표를 추정합니다. 구역에 들어갈 때 원본 상태를 다시 사용합니다.',
   '경비병의 X 좌표가 12에서 출발해 5틱에 17이 되고, 6틱에 원본 상태로 전환하면 18입니다.',
   '방향이 바뀌면 예측과 실제 위치가 다를 수 있습니다. 충돌은 원본으로 판정하고 한 명의 위치만 필요하면 직접 조회하세요.']],
 ['ambientCrowd',problemPaths.ambientCrowd,
  ['Interactive crowds','Turn one background pedestrian into an interactive NPC','A player talks to one pedestrian in a crowd. Keep that person in place and prevent the background system from spawning a duplicate.',
   'Use a deterministic lane for interchangeable walkers. Promote the selected slot to a stable NPC ID before attaching a quest. Save both the lane claims and the NPC.',
   'Of 10,000 logical slots, 9,999 remain grouped. The independent NPC keeps the sampled X coordinate. No meshes are rendered in this test.',
   'Use individual simulation for unique histories, obstacles and collisions. On reload check that the claimed slot stays absent.'],
  ['군중 상호작용','배경 행인 한 명을 상호작용 가능한 NPC로 바꾸기','군중 속 행인 한 명에게 말을 걸었을 때 원래 위치를 유지하고 배경에 같은 인물이 다시 생기지 않게 합니다.',
   '같은 길을 걷는 배경 인물을 묶고, 퀘스트를 부여하기 전에 선택된 행인에게 고유 ID를 할당합니다. 그룹에서 빠진 자리와 개별 NPC를 함께 저장하세요.',
   '논리적 행인 1만 명 중 9,999명이 그룹에 남고 선택된 NPC는 같은 X 좌표를 유지합니다. 화면에 1만 명을 그리는 실험은 아닙니다.',
   '각자 고유한 기억이 있거나 장애물 회피가 필요하면 개별 시뮬레이션을 사용하세요. 다시 불러온 뒤 중복 인물이 없는지 확인하세요.']],
 ['worldMemory',problemPaths.worldMemory,
  ['Doors reset','Why does an open door reset when I return to a map?','Two maps use the same gate ID. A shared save key can overwrite the state of a door in another zone.',
   'Scope saves by session and zone. Give each door a stable local ID. Save a checkpoint before unloading and reload it in the matching scope.',
   'The forest gate is open and the town gate is closed after both checkpoints reload. Both gates use the ID gate.',
   'If saves already use separate keys, check when the save is written and whether scene initialization overwrites restored data. Persist checkpoints yourself.'],
  ['문 상태 초기화','다른 맵에 다녀오면 열어 둔 문이 다시 닫히는 이유','두 맵에서 같은 문 ID를 쓰면 한쪽의 저장값이 다른 구역의 상태를 덮어쓸 수 있습니다.',
   '세션과 구역마다 저장 범위를 나누고 문에 고정 ID를 부여하세요. 맵을 내리기 전에 스냅샷을 저장하고 같은 범위에서 복원합니다.',
   '두 문 모두 gate라는 ID를 사용하지만 다시 불러온 뒤 숲의 문은 열려 있고 마을의 문은 닫혀 있습니다.',
   '저장 키가 이미 분리되어 있다면 저장 시점과 장면 초기화가 복원값을 덮어쓰는지 확인하세요. 영구 저장은 게임에서 처리해야 합니다.']],
 ['compareSchedules',problemPaths.compareSchedules,
  ['Duplicate rewards','Detect duplicate quest rewards after NPC optimization','A quest can finish once and still pay twice. A final completion flag alone will miss the duplicate.',
   'Replay the same inputs and seed. Capture ordered payout requests without granting real rewards. Compare the first mismatching event before comparing work.',
   'The 14-call run misses the reward. Two runs make 15 calls each, but only one matches the 33-call baseline. The duplicate appears at tick 6, event index 1.',
   'You need two comparable traces. This detects divergence, not the cause of a payment bug. Do not use the sample to authorize real payouts.'],
  ['퀘스트 보상 중복','NPC 최적화 뒤 퀘스트 보상이 두 번 지급되는 오류 찾기','퀘스트 완료 상태가 같아도 보상 지급 요청은 두 번 발생할 수 있습니다. 마지막 상태만 비교하면 놓치는 오류입니다.',
   '같은 입력과 난수 시드로 재생하고 실제 지급 없이 요청 순서만 기록합니다. 연산량을 비교하기 전에 최초로 달라진 사건부터 확인하세요.',
   '14회 갱신한 실행은 보상을 놓칩니다. 15회씩 갱신한 두 실행 중 하나만 33회 기준과 일치합니다. 중복 지급은 6틱의 두 번째 사건에서 드러납니다.',
   '비교할 기록 두 개가 필요합니다. 차이가 발생한 지점만 알려주므로 실제 지급 오류의 원인을 따로 확인하세요.']],
 ['deliveries',problemPaths.deliveries,
  ['Lost state updates','Recover missing game state after packet loss','A client misses an update. Applying only the newest patch can leave a gate in the wrong state.',
   'Track the last applied revision per authorized zone. When the missing delta is older than retained history, send a full snapshot of that zone.',
   'The example skips the gate opening and expires its delta. The next delivery uses a full snapshot and the client sees the gate open.',
   'This is a local packet simulation. Your host must provide authentication, authorization, transport and acknowledgements. Keep existing replication if it already repairs gaps.'],
  ['동기화 유실','패킷 유실 뒤 게임 오브젝트 상태 복구하기','문을 열었다는 변경분을 놓친 클라이언트가 가장 최근 변경만 적용하면 문이 닫힌 채로 남을 수 있습니다.',
   '권한이 있는 구역별로 마지막 적용 버전을 기록합니다. 빠진 변경분이 보관 범위를 벗어나면 해당 구역의 전체 상태를 다시 보냅니다.',
   '예제는 문이 열린 순간의 변경분을 건너뛰고 이력이 만료되게 합니다. 다음 전달에서 전체 상태로 복구해 클라이언트에서도 문이 열립니다.',
   '로컬 패킷 모의실험입니다. 인증과 권한 검사, 네트워크 전송과 수신 확인은 게임이 맡습니다. 이미 유실 복구가 된다면 기존 방식을 유지하세요.']]
]
// Failure symptoms are search terms, not claims about the user's project.
const decisions={
 simulation:[
  ['Distant NPCs cause frame spikes','If pausing NPC logic helps, test zone scheduling. The example cuts calls from 33 to 14.','GPU bottleneck or urgent events without a wake rule.'],
  ['먼 NPC 때문에 프레임이 튐','행동 계산을 끄면 빨라질 때 예제 호출을 33회에서 14회로 줄입니다.','GPU 병목이거나 긴급 이벤트 처리 규칙이 없을 때.']],
 npcSimulation:[
  ['NPC teleports at a zone boundary','Predict motion between sparse updates.','Collision checks need authoritative positions.'],
  ['구역 경계에서 NPC 순간이동','갱신 사이에 옆 구역 인물의 위치를 예측합니다.','충돌 판정에 실제 좌표가 필요할 때.']],
 ambientCrowd:[
  ['Pedestrian spawns twice after dialogue','Remove the claimed slot when promoting one walker.','Every walker already needs individual history.'],
  ['대화 후 행인이 두 명으로 복제됨','행인 한 명을 독립 NPC로 바꾸며 배경 자리를 비웁니다.','모든 행인에게 개별 기억이 필요할 때.']],
 worldMemory:[
  ['Doors share the same save key','Keep identical door IDs separate across maps.','Keys are already isolated. Check load order first.'],
  ['다른 맵의 문이 저장값을 덮어씀','같은 ID의 문을 맵별로 따로 복원합니다.','키가 이미 분리됐다면 초기화 순서를 먼저 확인하세요.']],
 compareSchedules:[
  ['Quest complete but reward missing','Replay tick 6. At 14 calls the reward is missed. At 15 calls one run pays twice and one passes.','No comparable replay pair for your game.'],
  ['퀘스트 완료 후 보상 누락','예제 6틱에서 14회 갱신은 보상 누락, 15회 갱신은 두 실행 중 하나만 중복 지급입니다.','실제 게임에서 비교 가능한 기록 두 개가 없을 때.']],
 deliveries:[
  ['Client stuck on stale state after packet loss','Recover from an expired delta with a snapshot.','Existing replication already repairs gaps.'],
  ['패킷 유실 후 이전 상태에 멈춤','변경 기록이 만료되면 전체 스냅샷으로 복구합니다.','기존 동기화가 이미 유실을 복구할 때.']]
}
function decision(api){
 const [en,ko]=decisions[api].map(([failure,use,skip])=>({failure,use,skip}))
 return {en,ko}
}
export function problemGuides({base,repo,emit,escape,version}){
 const entries=topics.map(([api,slug,en,ko])=>({api,decision:decision(api),fromCheckout:"node start.mjs --example "+api,en:en[0],ko:ko[0],page:base+'solve/'+slug+'.html',korean:base+'solve/'+slug+'.ko.html',json:base+'solve/'+slug+'.json'}))
 for(const [i,[api,slug,en,ko]] of topics.entries()){
  const entry=entries[i],sample=worldExample(api)
  const command=entry.fromCheckout
  const keys=['label','title','symptom','approach','evidence','limits']
  const fields=values=>Object.fromEntries(keys.map((k,j)=>[k,values[j]]))
  emit('solve/'+slug+'.json',JSON.stringify({version,api,decision:entry.decision,en:fields(en),ko:fields(ko),sampleResult:sample.result,source:entry.page,korean:entry.korean,fromCheckout:command,installed:'farshore-start --example '+api,code:sample.code})+'\n')
  emit('solve/'+slug+'.mjs',browserExample(api))
  for(const lang of ['en','ko']){
   const k=lang==='ko',tr=(a,b)=>k?b:a
   const [,title,desc,approach,proof,limits]=k?ko:en
   const href=tr(entry.page,entry.korean)
   const others=entries.filter(e=>e!==entry).map(e=>`<a href="${k?e.korean:e.page}">${escape(e[lang])}</a>`).join('')
   emit(href.slice(base.length),`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Farshore</title>
<meta name="description" content="${escape(desc)}">
<link rel="canonical" href="${href}">
<link rel="alternate" hreflang="en" href="${entry.page}"><link rel="alternate" hreflang="ko" href="${entry.korean}">
<link rel="alternate" type="application/json" href="${entry.json}">
<link rel="stylesheet" href="../problems.css"></head>
<body><header><a class="brand" href="../">◢ Farshore</a><nav><a href="${tr(entry.korean,entry.page)}" lang="${tr('ko','en')}">${tr('한국어','English')}</a><a href="${repo}">GitHub ↗</a></nav></header>
<main><p class="tag">THREE.JS &nbsp; / &nbsp; ${api}</p>
<h1>${escape(title)}</h1><p class="lead">${escape(desc)}</p>
<div class="proof"><div><small>${tr('LOCAL EXAMPLE','로컬 실행 예제')} · v${version}</small><p>${escape(proof)}</p></div>
<button type="button" id="run" hidden>${tr('Run example','예제 실행')} →</button>
<output id="status" aria-live="polite"></output></div>
<article><h2>${escape(entry.decision[lang].failure)}</h2><p>${escape(entry.decision[lang].use)}</p>
<h2>${tr('How to test it','확인 방법')}</h2><p>${escape(approach)}</p>
<h2>${tr('Limits','적용 한계')}</h2><p>${escape(limits)}</p>
<h2>${tr('Reproduce from the repository','저장소에서 재현하기')}</h2>
<pre><code>${command}</code></pre>
<p>${tr('Node 22.13+ · Fixed example only. No project data required.','Node 22.13 이상 · 고정 예제만 실행합니다. 프로젝트 데이터는 필요 없습니다.')}</p>
<details><summary>${tr('Expected JSON','예상 JSON')}</summary><pre id="expected">${escape(JSON.stringify(sample.result,null,2))}</pre></details>
<details><summary>${tr('Example code for the installed package','패키지 설치 후 쓸 예제 코드')}</summary><pre><code>${escape(sample.code)}</code></pre></details>
<nav><a href="${entry.json}">${tr('Agent JSON','AI용 JSON')}</a><a href="${repo}/blob/v${version}/INSTALL.md">${tr('Install','설치')}</a><a href="${repo}/blob/v${version}/library/world-examples.mjs">${tr('Source','소스')}</a></nav></article>
<footer><a href="./">${tr('All Three.js troubleshooting guides','Three.js 문제 해결 가이드 전체 보기')} →</a><br><small>${tr('RELATED PROBLEMS','관련 문제')}</small><nav>${others}<a href="worlds.html">${tr('Zone transitions','구역 전환')}</a><a href="threejs-world-streaming.html">${tr('Stream terrain','지형 로딩')}</a><a href="../glb/">Blender GLB</a></nav></footer>
</main><script type="module" src="./${slug}.mjs"></script></body></html>\n`)
  }
 }
 emit('solve/problems.json',JSON.stringify({version,entries})+'\n')
 return entries
}
