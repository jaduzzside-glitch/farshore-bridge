import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {realpathSync,mkdtempSync,rmSync,mkdirSync,copyFileSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {selectTools} from '../library/toolset.mjs'
import {start} from '../start.mjs'
const cases=[
 [
  "폰으로 빌딩 숲 사이를 직접 걸어다니는 웹게임 만들어줘",
  "metro"
 ],
 [
  "불 꺼진 도시 말고 간판 번쩍이는 밤거리 돌아다니게 해줘",
  "night"
 ],
 [
  "작은 동네 골목에서 별을 주워서 점수 내는 게임 짜줘",
  "collect"
 ],
 [
  "골목 끝으로 걸어 나가면 옆 동네 맵으로 자연스럽게 이어 줘",
  "cross"
 ],
 [
  "넓은 들판을 달리면 뚝뚝 끊겨. 내 근처 땅만 가져올 수 없나",
  "stream"
 ],
 [
  "두 맵 사이로 넘어갈 때만 한 프레임씩 멈칫해",
  "transition"
 ],
 [
  "휴대폰에서 돌리면 해상도가 너무 낮아서 글자가 다 뭉개져",
  "quality"
 ],
 [
  "모델 하나 올렸더니 폰이 뻗어. 이 glb가 얼마나 무거운지 봐줘",
  "glb"
 ],
 [
  "부산 시내에서 주말에 갈 만한 산책 코스 추천해줘",
  "no"
 ],
 [
  "우리 쇼핑몰 배송지 입력 화면에서 우편번호 검색이 느려",
  "no"
 ],
 [
  "지하상가 맵에서 옆 구역 맵으로 넘어가면 바닥 아래로 떨어져",
  "check"
 ],
 [
  "How many triangles are in this GLB before we ship it?",
  "glb"
 ],
 [
  "우리 3D 게임에서 캐릭터 주변 지형만 띄워줘",
  "stream"
 ],
 [
  "두 도시 맵의 출입구 좌표를 맞춰줘",
  "align"
 ],
 [
  "내일 서울 시내 데이트 코스 추천",
  "no"
 ],
 [
  "My checkout page freezes when I type a postal code",
  "no"
 ],
 [
  "기존 오픈월드에서 지역 전환 때만 끊겨",
  "transition"
 ],
 [
  "Build a neon city I can walk around at night",
  "night"
 ],
 [
  "화면 좀 좋게 해줘",
  "ask"
 ],
 [
  "Unity terrain streaming",
  "no"
 ]
]
const [router]=selectTools(null,'auto')
const normal=selectTools(null).find(e=>e.tool.name==='farshore_library')
for(const [goal,want] of cases){
 const a=await router.run({goal})
 assert.equal(a.kind||a.status,({no:'skip',ask:'clarify'})[want]||want,goal)
 assert.deepEqual(await normal.run({goal}),a)
}
for(const goal of ['어제까지 만들었던 도심 게임 이어서 작업해줘','Continue my downtown demo','기존 도심 게임 이어서 개발해줘']){
 assert.equal((await router.run({goal})).status,'clarify')
}
assert.equal((await selectTools(null,'library')[0].run({goal:'inspect GLB'})).status,'disabled')
assert.throws(()=>selectTools(null,'auto,glb'))
for(const args of [{action:'install',modules:['path']},{goal:'city',create:true},{goal:'city',inputs:{install:true}},{goal:'city',inputs:{set:{speed:9}}},{goal:'a'.repeat(513)}])await assert.rejects(router.run(args))
const root=mkdtempSync(join(realpathSync(tmpdir()),'auto-test-'))
try{
 const [r]=selectTools(root,'auto')
 const ask=(goal,inputs)=>r.run({goal,inputs})
 const starter=await ask('도심 빌딩 사이를 걷는 게임 만들어줘')
 assert.equal(starter.result.created,false)
 assert.equal((await ask('connect two maps',{url:'https://example.org/'})).kind,'connect')
 assert.equal((await ask('stream nearby tiles')).status,'needs_input')
 assert.equal((await ask('stream nearby tiles',{route:[[0,0],[64,0]],size:64,radius:1,tileMiB:8,budgetMiB:100})).result.requested.loads,12)
 assert.deepEqual(readdirSync(root),[])
 mkdirSync(join(root,'public'))
 copyFileSync('docs/pine/farshore.json',join(root,'public/farshore.json'))
 copyFileSync('docs/mesa/farshore.json',join(root,'public/neighbor.json'))
 assert.equal((await ask('두 월드의 바닥 틈 검사해 줘')).result.ok,true)
 copyFileSync('docs/city/metro.glb',join(root,'sample.glb'))
 assert.equal((await ask('inspect GLB',{path:'sample.glb'})).result.triangles,45324)
 await assert.rejects(ask('inspect GLB',{path:'../sample.glb'}))
 await start(root,{goal:'city',mode:'metro',create:true})
 const settings=join(root,'farshore-world/farshore-settings.jsonl')
 const before=readFileSync(settings)
 const tune=await ask('게임 렉 걸려')
 assert.equal(tune.kind,'tune')
 assert.equal(tune.result.proposal.set.quality,'smooth')
 assert.deepEqual(readFileSync(settings),before)
 const cli=execFileSync(process.execPath,[resolve('mcp.mjs'),'--goal','inspect GLB','{"path":"sample.glb"}'],{cwd:root,env:{FARSHORE_TOOLS:'auto'},encoding:'utf8'})
 assert.equal(JSON.parse(cli).result.triangles,45324)
}finally{rmSync(root,{recursive:true,force:true})}
console.log('PASS',cases.length,'routes, restricted tools, input checks and read-only dispatch')
