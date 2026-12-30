import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {selectTools} from '../library/toolset.mjs'
import {worldExample} from '../library/world-examples.mjs'
import {recommend} from '../docs/match.mjs'

const cases=[
 ['compareSchedules','퀘스트 보상이 두 번 들어와','I got the quest reward twice','맵 바꾸면 퀘스트 보상이 중복으로 지급돼','Getting double quest rewards after switching zones','퀘스트 깨니까 보상 두번 받았어','My quest paid me twice','Quest rewards trigger twice after respawn'],
 ['worldMemory','옆 동네 다녀왔는데 아까 열어둔 문이 잠겼어','The gate locked again when I came back','마을에 다시 오면 열었던 문이 닫혀 있어','When I return to town my door is closed again','맵 돌아오니 열어둔 문이 또 잠겨있네','The door locks again when I revisit the village','월드 다녀오니 집 문이 잠겼다'],
 ['clarify','사람 많은 데만 가면 게임이 뚝뚝 끊겨','My game stutters in crowded streets','게임에서 사람 몰리면 렉 걸려','Game lags whenever a crowd gathers','게임에서 인파만 나오면 프레임이 떨어져','My game lags near crowds']
]
const [mcp]=selectTools(null,'auto')
const times=[]
for(const [expected,...goals] of cases)for(const goal of goals){
 const started=performance.now()
 const cli=JSON.parse(execFileSync(process.execPath,['start.mjs','--try',goal],{timeout:10000}))
 times.push(performance.now()-started)
 const offline=recommend(goal)
 const reply=await mcp.run({goal})
 const preview=reply.result??reply
 for(const pick of [cli,offline,preview]){
  assert.equal(pick.api||pick.status,expected,goal)
  assert(!pick.mode&&!pick.created)
  if(expected==='clarify')assert(pick.question&&!pick.zip&&!pick.code)
  else{
   assert(pick.fixture&&pick.skipIf&&pick.verify)
   assert.equal(pick.fixture,offline.fixture)
   assert.equal(pick.skipIf,offline.skipIf)
  }
 }
 if(expected!=='clarify'){
  assert(cli.verified&&cli.code&&offline.afterReviewInSkillFolder)
  assert.deepEqual(cli.result,worldExample(expected).result)
 }
}
const controls=['보상 두 배 이벤트 퀘스트 만들어줘','I need a double quest rewards weekend event','The garage door locked again when I came back','게임에서 사람 많으면 GPU 렌더링이 느려','Unity quest pays twice','퀘스트 보상이 두 번 들어오는 버그 수정했어 저장하지 마']
for(const goal of controls)assert(!recommend(goal).api,goal)
const {first}=JSON.parse(readFileSync('docs/start.json'))
const {result:sample}=await mcp.run(first.input)
for(const k of ['api','fixture','skipIf'])assert.equal(first[k],sample[k])
assert.deepEqual(first.sampleResult,sample.result)
const results=worldExample('compareSchedules').result
assert.deepEqual(results.slice(1).map(r=>[r.after,r.firstMismatch?.t??null]),[[15,6],[15,null]])
times.sort((a,b)=>a-b)
console.log({localColdCli:times.length,controls:controls.length,medianMs:Math.round(times[Math.floor(times.length/2)]),maxMs:Math.ceil(times.at(-1))})

for(const goal of ['마을 넘어갈 때만 뚝 끊겨','Three.js game freezes when I enter the next district','Three.js game freezes when I enter the next zone','Entering a nearby village in my game causes a hitch']){
 const decision=recommend(goal)
 assert(!decision.mode&&decision.scope?.includes('p95ms'),goal)
 assert.equal((await mcp.run({goal})).kind,'transition',goal)
}
for(const goal of ['마을 넘어갈 때마다 통화 끊겨','My game freezes when I open the map menu','Unity game freezes when I enter the next zone','My phone call stutters when I enter a village']){
 const decision=recommend(goal)
 assert(!decision.mode&&!decision.scope?.includes('p95ms'),goal)
}
