import {strict as assert} from 'node:assert'
import {mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join,resolve,relative} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'
const root=mkdtempSync(join(tmpdir(),'farshore-standalone-'))
const script=process.env.FARSHORE_SKILL?resolve(process.env.FARSHORE_SKILL,'scripts/start.mjs'):join(root,'scripts/start.mjs')
const cases={walk:'마을 산책',metro:'도심 한복판 걸어다니게 해줘',night:'neon streets at midnight',collect:'코인 줍는 게임',cross:'connect two worlds',island:'나만의 섬'}
try{
 if(!process.env.FARSHORE_SKILL)execFileSync('python3',['-m','zipfile','-e','docs/.well-known/agent-skills/farshore.zip',root])
 for(const [mode,goal] of Object.entries(cases)){
   const cwd=join(root,mode)
   mkdirSync(cwd)
   function cli(...args){
     const r=spawnSync(process.execPath,[script,...args],{cwd,encoding:'utf8',env:{}})
     assert.equal(r.status,0,r.stderr||r.stdout)
     return JSON.parse(r.stdout)
   }
   if(mode==='walk'){
    const sample=cli('--example','simulation')
    const trial=cli('--try','Update distant NPCs less often')
    assert.equal(trial.code,sample.code)
    assert(trial.verified&&trial.skipIf&&trial.fixture&&trial.verify)
    assert.deepEqual(sample.result,[11,3,0])
    if(!process.env.FARSHORE_SKILL){
     const replay=spawnSync(process.execPath,['--input-type=module','-e',sample.code],{cwd:root,encoding:'utf8',env:{}})
     assert.equal(replay.status,0,replay.stderr)
     assert.deepEqual(JSON.parse(replay.stdout),sample.result)
    }
    assert.deepEqual(cli('--example','worldMemory').result,[true,false])
    assert.equal(cli('--match','웹 3D 게임 만들어줘. 토큰 아껴줘').mode,'walk')
    assert.equal(cli('--match','기존 웹게임 렉 걸려').skill,'threejs-mobile-performance')
    assert.equal(cli('--match','스킬 설치해도 돼').skill,null)
   }
   assert.equal(cli(goal).mode,mode)
   assert.deepEqual(readdirSync(cwd),[])
   const made=cli('--create','--mode',mode)
   assert(made.created&&made.mode===mode)
   if(mode==='metro')assert.equal(cli('--match','--project','기존 게임 그래픽 개선해줘').skill,'threejs-mobile-performance')
   const path=join(cwd,made.folder)
   const files=readdirSync(path,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
   assert.equal(files.length,made.files)
   assert(readFileSync(join(path,made.edit)).length>100)
   for(const f of files){
    const name=join(f.parentPath,f.name)
    const key=relative(path,name)
    if(['index.html','city/index.html','farshore-settings.jsonl'].includes(key))continue
    assert(readFileSync(name).equals(readFileSync(join('docs',key))),mode+' '+key)
   }
   if(made.tune){
     const {proposal}=cli('--tune','{"goal":"렉 걸려"}')
     assert.equal(cli('--tune',JSON.stringify(proposal)).quality,'smooth')
     assert.equal(cli('--tune','{"revision":1,"restore":0}').quality,'auto')
   }
   const retry=spawnSync(process.execPath,[script,'--create',goal],{cwd,encoding:'utf8'})
   assert.equal(retry.status,1)
   assert.equal(JSON.parse(retry.stdout).code,'EXISTS')
 }
 console.log('PASS standalone skill, six starters, settings restore and no overwrite')
}finally{rmSync(root,{recursive:true,force:true})}
