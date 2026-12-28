import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {pairCases} from '../scripts/pair-cases.mjs'
import {library} from '../library/index.mjs'
import {start} from '../start.mjs'
import {boundaryCheck} from '../library/goals.mjs'
const record=JSON.parse(read('docs/solve/worlds.json'))
assert.equal(record.check.sha256,createHash('sha256').update(read('docs/solve/worlds.zip')).digest('hex'))
for(const values of Object.values(JSON.parse(read('docs/solve/pair-tokens.json')))){
 assert.deepEqual(values.map(x=>x.slice(0,2)),pairCases.map(x=>[x.name,x.expected]))
}
for(const query of ['check if the portal between maps is blocked','두 월드의 지면 높이가 서로 달라','두 맵의 접속 지점에서 캐릭터가 바닥으로 빠진다','두 맵이 만나는 통로가 막혔는지 검사해','두 구역의 출입구 높이가 맞는지 확인해줘','게임 월드 이음새에서 캐릭터가 빠져','verify doorway clearance between two zones','check if the floors of both worlds align','a gap between maps']){
 assert.equal((await library(null,{action:'pick',query})).tool,'farshore_check_3d',query)
 assert.equal((await library(null,{action:'search',query})).matches[0].tool,'farshore_check_3d')
 const plan=await start(null,{goal:query,create:true})
 assert.equal(plan.created,false)
 assert.equal(plan.tool,'farshore_check_3d')
}
for(const q of ['portal blocked by firewall between worlds','월드 포털 로그인 권한 확인','check the portal between worlds','parking zone boundary check','경계 근처 도시 인구 통계 확인','two maps have frame drops when crossing zones','월드 경계에서 렉 걸려','check sitemap gaps','Unity world gap','inspect a blocked doorway'])assert(!boundaryCheck(q),q)
for(const query of ['기존 맵 좌표가 달라서 입구를 맞춰줘','두 구역의 출입구를 이어줘','align the gates between two scenes','snap two Three.js worlds together at their entrances']){
 const result=await start(null,{goal:query,create:true})
 assert(!result.created&&result.api==='alignZones',query)
 assert.equal((await library(null,{action:'search',query})).matches[0].api,'alignZones')
}
for(const query of ['Unity map entrance alignment','match UV coordinates on a texture map','좌표가 다른 지도 앱 연결','게임 월드 입구에서 렉 걸려']){
 assert.notEqual((await library(null,{action:'pick',query})).api,'alignZones')
}
console.log('PASS paired geometry routing, negative controls, fixtures and kit integrity')

import {inspectPair} from '../bridge.mjs'
const encode=rows=>Buffer.from(JSON.stringify({v:1,rows}))
const floor=(side,gap=0)=>[0,0,-.5,side*(1+gap),8,1,2,123]
for(const side of [1,-1]){
 for(const gap of [.001,.125,.25]){
  const a=encode([floor(side,gap)]),b=encode([floor(-side)])
  for(const pair of [[a,b],[b,a]]){
   const r=inspectPair(...pair)
   assert.equal(r.input,pair.indexOf(a)+1)
   assert.equal(r.rowIndex,0)
   assert.equal(r.proxyRecheck,'OK')
   assert.equal(r.proposed.z,side*(2+gap)/2)
   assert.equal(r.proposed.depth,2+gap)
   assert.equal(inspectPair(...pair).code,'GAP')
  }
 }
}
const gap=floor(1,.125),other=encode([floor(-1)])
for(const pair of [
 [encode([gap]),encode([floor(1)])],[encode([floor(1,.251)]),other],
 [encode([gap,gap]),other],[encode([gap]),Buffer.from('invalid')],
 [encode([gap]),encode([floor(-1),[0,0,1,-1,1,1,1,123]])],
 [encode([[0,-2,-.5,1.1,4,1,2,123],[0,2,-.5,1.1,4,1,2,123]]),other],
 [encode([floor(1)]),other]
])assert(!inspectPair(...pair).proposed)
console.log('PASS seam preview, direction, ambiguity and incompatible neighbors')
