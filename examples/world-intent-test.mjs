import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {chooseSkill,library} from '../library/index.mjs'
import {selectTools} from '../library/toolset.mjs'
import {start} from '../start.mjs'
import {recommend} from '../docs/match.mjs'

const original=[
 ['NPC가 너무 많아서 게임이 끊겨. 멀리 있는 애들은 계산 줄여줘','simulation'],
 ['다른 맵으로 갔다 돌아오면 열어둔 문이 닫혀 있어. 기억하게 해줘','worldMemory'],
 ['Three.js에서 5000틱 전 NPC 위치를 복원해줘','timeline'],
 ['월드 전환할 때 퀘스트 진행 상태를 유지해줘','worldMemory'],
 ['Three.js simulate distant NPCs less frequently to reduce CPU work','simulation'],
 ['Sync only nearby world changes after packet loss','deliveries'],
 ['Replay an NPC position from 5000 ticks ago','timeline'],
 ['Preserve quest state across Three.js zones','worldMemory']
]
const variants=[
 ['NPC 퀘스트 보상 이벤트를 매 틱 기록해줘','replayRecorder'],
 ['Record NPC inputs and events every tick','replayRecorder'],
 ['틱 줄인 뒤 퀘스트 보상 중복 지급 검증해줘','compareSchedules'],
 ['Check for duplicate quest rewards after tick throttling','compareSchedules'],
 ['멀리 있는 NPC 연산 줄여도 퀘스트가 안 깨지는지 검증해줘','compareSchedules'],
 ['Verify distant NPC updates do not miss quest events','compareSchedules'],
 ['Show positions of NPCs in neighboring zones','npcSimulation'],
 ['옆 구역 NPC 위치 보여줘','npcSimulation'],
 ['옆구역 엔피씬 좌표만 읽음 더 간소하니까','npcSimulation'],
 ['옆 구역 NPC는 좌표만 읽고 싶어','npcSimulation'],
 ['Track distant NPC positions only','npcSimulation'],
 ['배경 군중 만 명은 그룹으로 묶어줘','ambientCrowd'],
 ['Promote background pedestrians on demand','ambientCrowd'],
 ['멀리 있는 몹들 틱 낮춰줘','simulation'],
 ['Only process NPCs near the camera','simulation'],
 ['NPCs tank the frame rate in crowded towns','simulation'],
 ['NPC가 너무 많아서 끊겨 GPU는 널널해','simulation'],
 ['월드를 오가면 먹은 아이템이 다시 생겨','worldMemory'],
 ['맵 넘어가도 먹은 아이템 남게','worldMemory'],
 ['문을 열었는데 다른 월드 다녀오니까 다시 닫힘','worldMemory'],
 ['Switch to another scene and the door closes again','worldMemory'],
 ['Sync player inventory across maps','worldMemory'],
 ['오픈월드에서 엔피씨가 너무 많아서 버벅여','simulation'],
 ['Update offscreen enemies at a lower tick rate','simulation'],
 ['NPC가 안 보일 땐 업데이트 빈도 낮춰줘','simulation'],
 ['맵 바꾸면 상자가 초기화돼','worldMemory'],
 ['Keep opened doors unlocked when I return to the level','worldMemory'],
 ['다른 구역으로 넘어가면 퀘스트가 리셋돼','worldMemory'],
 ['500틱 전 경비병 위치를 다시 보고 싶어','timeline'],
 ['Restore historical NPC coordinates','timeline'],
 ['월드 상태 동기화할 때 패킷 유실 복구해줘','deliveries'],
 ['Only send changed objects in nearby zones','deliveries'],
 ['Three.js NPC 순찰을 왕복으로 구현해줘','patrol'],
 ['Validate player movement proposals on the server','movementHost'],
 ['NPC 위치가 미세하게 흔들려서 매번 전송돼','visualSample'],
 ['Three.js 사물 상태를 공간별로 분리해줘','worldGrid']
]
const controls=[
 ['Three.js 월드 전환시 끊겨','bridge'],['Three.js로 오픈월드 만들어줘','city'],
 ['inspect blender glb','glb'],['Stream terrain chunks around camera in Three.js','chunks'],
 ['Find a path for an NPC on a grid','path']
]
const avoid=['Keep my inventory count in a warehouse','Remember last opened inventory tab','NPCs cause GPU draw calls to spike','Optimize AI agents in my spreadsheet','NPC animation replay','NPC 위치 저장하지 마','Do not save NPC state','unity NPC position replay','월드 전환 퀘스트 유지 유니티','Replay a video clip','sync calendar after packet loss','NPC 모델 GLB 검사','NPC texture is blurry','NPC 길찾기 최단 경로','NPC 순찰 포스터 만들어줘','save money on server CPU','복원할 폴더 위치','기억력 게임 만들어줘','3D city build a game','HTML page scroll lag','NPC 대화 내용을 기억하게 해줘','server movement logs in a spreadsheet']
const full=selectTools(null).find(x=>x.tool.name==='farshore_library')
const [compact]=selectTools(null,'auto')
const score=original.filter(([q,api])=>chooseSkill(q)?.api===api).length
console.log('Original world requests:',score,'/',original.length)
for(const [goal,api] of [...original,...variants]){
 const pick=await library(null,{action:'pick',query:goal})
 const search=await library(null,{action:'search',query:goal})
 const preview=await start(null,{goal})
 const mcp=await full.run({goal}),auto=await compact.run({goal})
 for(const result of [chooseSkill(goal),recommend(goal),pick,search.matches[0],preview,mcp.result,auto.result]){
  assert.equal(result?.api,api,goal)
  assert.equal(result.skill,'farshore')
  assert.equal(typeof (await import('farshore-web-bridge/'+result.id))[api],'function')
  assert(result.verify&&result.use&&result.next)
 }
 assert.equal(preview.created,false)
 assert.equal(mcp.status,'preview')
 assert.equal(auto.status,'preview')
}
for(const [query,id] of controls)assert.equal((await library(null,{action:'pick',query})).id,id,query)
for(const goal of avoid){
 for(const r of [chooseSkill(goal),recommend(goal),(await full.run({goal})).result,await library(null,{action:'pick',query:goal})])
  assert(!r?.id?.startsWith('world-'),goal)
}
for(const goal of ['NPC 최적화','Optimize NPCs']){
 for(const reply of [recommend(goal),chooseSkill(goal),await full.run({goal}),await compact.run({goal}),await start(null,{goal}),await library(null,{action:'pick',query:goal})]){
  assert.equal(reply.status,'clarify')
  assert(reply.question.includes('NPC'))
 }
}
const goal=original[0][0]
const cli=(...args)=>JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8',stdio:'pipe'}))
assert.equal(cli('start.mjs','--match','--project',goal).api,'simulation')
for(const goal of ['옆 구역 NPC 한 명 좌표만 필요해','Show the position of a single NPC']){
 for(const r of [recommend(goal),cli('start.mjs','--try','--project',goal),await start(null,{goal}),await library(null,{action:'pick',query:goal}),await compact.run({goal,inputs:{example:true}}),await full.run({goal})]){
  assert.equal(r.status,'skip')
  assert(!r.skill&&!r.code&&r.next)
 }
}
assert.equal(cli('start.mjs','--try','NPC 최적화').status,'clarify')
assert.equal(cli('start.mjs','--try','웹 3D 게임 만들어줘').mode,'walk')
const cases=new Map([...original,...variants].map(([q,api])=>[api,q]))
assert.equal(cases.size,12)
for(const [api,query] of cases){
 const match=recommend(query)
 assert.equal(match.afterReviewInSkillFolder,'node scripts/start.mjs --example '+api)
 assert.equal(match.example,'farshore-start --example '+api)
 const sample=cli('start.mjs','--example',api)
 assert(sample.fixture&&sample.skipIf)
 assert.deepEqual(cli('start.mjs','--try',query),{...sample,verify:match.verify})
 assert.equal(sample.verified,true)
 for(const tool of [full,compact]){
  const response=await tool.run({goal:query,inputs:{example:true}})
  assert.deepEqual(response.result,{...sample,verify:match.verify})
 }
 // Only bundled sample functions are run here, never user-provided code.
 const output=execFileSync(process.execPath,['--input-type=module','-e',sample.code],{encoding:'utf8'})
 assert.deepEqual(JSON.parse(output),sample.result)
}
assert.equal((await compact.run({goal:'inspect blender glb',inputs:{example:true}})).status,'skip')
await assert.rejects(()=>full.run({goal,inputs:{example:'simulation'}}))
assert.throws(()=>cli('start.mjs','--example','__proto__'))
const diagnosis=cli('farshore.mjs','diagnose','--goal',goal)
assert.equal(diagnosis.match.api,'simulation')
assert.equal(diagnosis.count,0)
assert.equal(diagnosis.next,diagnosis.match.next)
console.log('PASS',variants.length,'variants,',controls.length+avoid.length,'controls, CLI, offline, MCP and starter')
