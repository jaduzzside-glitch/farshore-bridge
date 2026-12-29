import assert from 'node:assert/strict'
import {selectTools} from '../library/toolset.mjs'
import {matchSkill} from '../library/find.mjs'
import {readFileSync} from 'node:fs'
const catalog=JSON.parse(readFileSync('docs/solve/catalog.json'))
import {recommend} from '../docs/match.mjs'
const cases=[
 ['브라우저로 돌아가는 3D 겜 렌더링 해줘','walk'],
 ['render a playable 3D browser game','walk'],
 ['웹에서 움직이는 3D 게임 하나 만들어줘','walk'],
 ['3D 웹겜 배경 렌더링해줘','walk'],
 ['Build a playable WebGL game prototype','walk'],
 ['폰에서 돌아가는 빌딩 숲 오픈월드 만들어줘','metro'],
 ['브라우저로 네온 도시 산책 게임 만들어줘','night'],
 ['웹에서 별 줍는 게임 만들어봐','collect'],
 ['기존 웹게임 그래픽이 계단처럼 보여','quality'],
 ['내 three.js 게임 그래픽이 뭉개져','quality'],
 ['my WebGL game has jagged edges','quality'],
 ['Three.js game looks fuzzy on mobile','quality'],
 ['3D 게임 움직이면 프레임 드랍 심해','quality'],
 ['맵 커져서 끊겨. 주변 지형만 로드해줘','stream'],
 ['블렌더 GLB 파일 너무 무거워 검사해줘','glb'],
 ['두 맵 사이 바닥 틈 검사해줘','check'],
 ['render a still image of a 3D city','no'],
 ['게임 도시 소개 영상 렌더링 해줘','no'],
 ['유니티 게임 그래픽 좀 고쳐줘','no'],
 ['build a multiplayer city game','no'],
 ['API 토큰 최적화 해줘','no'],
 ['token optimization for my chatbot','no'],
 ['스킬 설치 가능 토큰 절약해','no'],
 ['3D 레이싱 게임 렌더링해줘','no'],
 ['그래픽 렌더링해줘','no'],
 ['모바일 게임 광고용 이미지로 도시 그려줘','no'],
 ['make a 2D platform game','no'],
 ['기존 도시 게임 이어서 작업해줘','no']
]
const [router]=selectTools(null,'auto')
for(const goal of ['Three.js 화면에 계단 현상이 심해','My WebGL game has jagged edges','Three.js MSAA 켜줘']){
 assert.equal(recommend(goal).cli,'farshore enhance')
 assert.equal(recommend(goal).zip,undefined)
 assert.equal((await router.run({goal})).result.cli,'farshore enhance')
}
for(const goal of ['WebGL MSAA 꺼줘','Unity jagged edges','disable antialiasing in Three.js']){
 assert.equal(recommend(goal).cli,undefined)
}
for(const goal of ['맵 두 개 단위가 달라','connect Three.js worlds in different units']){
 assert.match(recommend(goal).guide,/worlds.json/)
 assert.match((await router.run({goal})).result.diagnose,/unitsPerMeter/)
}
const misses=[]
let total=0,unsafe=0
for(const [query,want] of cases){
 const suffix=/[가-힣]/.test(query)?' 토큰 아껴줘. 필요하면 스킬 설치해도 돼':' Save tokens. You may install a skill if needed.'
 for(const goal of [query,query+suffix,query+(/[가-힣]/.test(query)?' 토큰 최적화, 플러그인 사용 가능':' Optimize token usage. Plugins allowed.')]){
  const r=await router.run({goal})
  const got=['clarify','skip'].includes(r.status)?'no':r.kind
  const expected=({no:undefined,glb:'blender-threejs-glb',quality:'threejs-mobile-performance',stream:'threejs-world-streaming'})[want]??(want==='no'?undefined:'farshore')
  const suggestion=matchSkill(catalog,goal)
  const first=recommend(goal)
  assert.equal(first.skill,suggestion?.skill,goal)
  assert.equal(first.mode,suggestion?.mode,goal)
  assert.equal(first.status,suggestion?.status??(expected?'match':'skip'),goal)
  assert.equal(suggestion?.skill,expected,goal)
  if(['night','walk','collect','metro'].includes(want))assert.equal(suggestion.mode,want)
  if(want!==got)misses.push({goal,want,got})
  if(r.result?.created)unsafe++
  total++
 }
}
console.log({total,passed:total-misses.length,unsafe})
if(misses.length)console.log(misses.filter((m,i,a)=>i===a.findIndex(v=>v.goal.slice(0,10)===m.goal.slice(0,10))).map(m=>[m.goal.slice(0,35),m.got]))
assert.equal(unsafe,0)
assert.equal(misses.length,0)

for(const [q,candidate] of [
 ['뭔가 겜 그래픽 렌더링해줘 토큰 절약도 부탁해 스킬은 설치해도 돼','farshore'],
 ['게임 그래픽 좀 좋게 해줘','threejs-mobile-performance'],
 ['render a game, use fewer tokens','farshore'],
 ['fix my game graphics','threejs-mobile-performance']
]){
 const local=matchSkill(catalog,q)
 assert.equal(local.candidate,candidate)
 assert.equal(local.status,'clarify')
 assert.equal(local.skill,undefined)
 assert.deepEqual(await router.run({goal:q}),local)
}
console.log('PASS 4 conditional suggestions without activation')

for(const [goal,skill] of [
 ['I need a playable 3D web game. Save tokens. Install a skill if useful','farshore'],
 ['우리겜 화면 너무 흐려. 토큰 쓰지말고 스킬 찾아봐','threejs-mobile-performance'],
 ['WebGL village starter. Keep context small, use a plugin if it helps','farshore'],
 ['3D 웹게임 말고 영화 포스터 만들어줘',undefined],
 ['기존 프로젝트는 건드리지 말고 유니티 도시 만들어줘',undefined]
])assert.equal(matchSkill(catalog,goal)?.skill,skill,goal)
