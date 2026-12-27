import {readFileSync} from 'node:fs'
import {library} from '../library/index.mjs'
import assert from 'node:assert/strict'
const queries=JSON.parse(readFileSync('examples/queries.json'))
const tasks=JSON.parse(readFileSync('docs/solve/tasks.json'))
const misses=[]
let bytes=0
for(const [query,want] of queries){
 const result=await library(null,{query})
 bytes+=Buffer.byteLength(JSON.stringify(result))
 if(result.matches[0]?.id!==want||(await library(null,{action:'pick',query})).id!==want)misses.push({query,want,first:result.matches[0]?.id})
}
const rate=(queries.length-misses.length)/queries.length
console.log({fixtureCount:queries.length,top1:rate,meanResponseBytes:Math.round(bytes/queries.length),misses})
assert(rate>=.9)
assert(!misses.some(m=>m.want==="city"))
for(const q of ['compile SQL migrations','비밀번호 재설정','zzzzzz','build a to do app','make a 3d logo','게임 만들어줘','블렌더로 의자 하나 모델링해줘','make a glb of my dog','Blender donut tutorial'])assert.equal((await library(null,{query:q})).matches.length,0)
assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length)
for(const t of tasks){
 assert(/^[a-z]{2,20}$/.test(t.id)&&t.accept.length>=2)
 assert.equal((await library(null,{action:'tasks',query:t.id})).tasks[0].id,t.id)
}
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const folder=mkdtempSync(join(tmpdir(),'fs-proof-'))
try{
 for(const [id] of JSON.parse(readFileSync('docs/solve/index.json')).modules){
  const record=JSON.parse(readFileSync('docs/solve/'+id+'.json'))
  if(!record.test)continue
  writeFileSync(join(folder,id+'.mjs'),readFileSync('docs/solve/'+id+'.mjs'))
  writeFileSync(join(folder,id+'.test.mjs'),record.test)
  execFileSync(process.execPath,['--test',id+'.test.mjs'],{cwd:folder})
 }
 for(const {id} of tasks)execFileSync(process.execPath,['--check','docs/solve/tasks/'+id+'.test.mjs'])
 console.log('Standalone records and contribution test syntax passed')
}finally{rmSync(folder,{recursive:true,force:true})}
const goals=JSON.parse(readFileSync('examples/goals.json'))
for(const [query,mode] of goals){
 const result=await library(null,{action:'pick',query})
 if(mode){
   assert.equal(result.mode,mode,query)
   assert.equal(result.demo,'https://jaduzzside-glitch.github.io/farshore-bridge/'+JSON.parse(readFileSync('docs/start.json')).modes[mode][2])
 }else assert.equal(result.id,null,query)
}
console.log('Goal routing and abstention:',goals.length)
