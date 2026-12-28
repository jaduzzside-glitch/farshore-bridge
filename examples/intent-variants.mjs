import assert from 'node:assert/strict'
import {library} from '../library/index.mjs'
import {start} from '../start.mjs'
const groups=[
 ['worldStream',['load nearby terrain tiles','stream distant chunks','open world chunk streaming','플레이어 주변 지형만 불러줘','맵이 커지니 버벅여']],
 ['alignZones',['snap two zones at their entrances','align world gates','match two map coordinates','두 맵의 입구를 맞춰줘','월드 출구를 연결해줘']],
 ['glb',['inspect my GLB','GLB missing textures','GLB decoder error','블렌더 GLB 용량 검사','GLB 텍스처 누락']],
 ['quality',['mobile scene low fps','3D viewer stutter','blurry canvas','게임 렉 걸려','3D 화면이 흐려']]
]
let total=0,passed=0
const misses=[]
for(const [want,phrases] of groups){
 const tests=new Set()
 for(const phrase of phrases){
   for(const separator of [' ','-','_','  ']){
     const value=phrase.replaceAll(' ',separator)
     tests.add(value)
     tests.add('THREE.JS: '+value.toUpperCase()+'?')
     tests.add('threejs '+value.normalize('NFD'))
   }
 }
 for(const query of tests){
   const result=await library(null,{action:'pick',query})
   const got=result.api||result.id
   if(got===want)passed++
   else misses.push({query,want,got})
   total++
 }
}
console.log({passed,total,misses:misses.slice(0,2)})
assert.equal(passed,total)
for(const goal of ['GLB decoder error','inspect my GLB','두-맵의-입구를-맞춰줘','OPEN_WORLD_CHUNK_STREAMING']){
 const r=await start(null,{goal,create:true})
 assert(!r.created&&!!(r.skill||r.api),goal)
}
for(const query of ['music-streaming','unity terrain streaming','도시락 배달','network login error','서울 날씨','2D map streaming','convert a PDF to text']){
 const r=await library(null,{query,action:'pick'})
 assert(!r.api&&!r.skill,query)
}
