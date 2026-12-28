import {mkdtempSync,rmSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {selectTools} from '../library/toolset.mjs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {analyze} from '../library/project.mjs'
const root=realpathSync(mkdtempSync(join(tmpdir(),'fs-context-')))
try{
 writeFileSync(join(root,'main.js'),"import * as T from 'three';const r=new T.WebGLRenderer();r.setPixelRatio(window.devicePixelRatio)")
 mkdirSync(join(root,'public'))
 for(const [file,z] of [['farshore',1.1],['neighbor',-1]])writeFileSync(join(root,'public',file+'.json'),JSON.stringify({v:1,rows:[[0,0,-.5,z,8,1,2,10]]}))
 const cases=[
 ['기존 게임 그래픽 개선해줘',null],
 ['맵이 커져서 렉 걸려. 근처만 로드해줘',null],
 ['맵 넘어갈 때만 끊겨',null],
 ['유니티 게임 프레임 최적화',null],
 ['오픈월드 만들어줘',null],
 ['맵 입구 좌표 맞춰줘',null],
 ['바닥에 자꾸 빠져','close-static-gap'],
 ['기존 게임 프레임 드랍','cap-dpr'],
 ['두 맵 경계 바닥 틈 검사해줘','close-static-gap'],
 ['캐릭터 주변 지형만 남겨줘',null],
 ['Stutters between zones',null],
 ['Build an open world map',null],
 ['Inspect my GLB for texture issues',null],
 ['My character falls through the floor','close-static-gap'],
 ['my three.js game has low fps','cap-dpr'],
 ['Fix streaming lag on a huge map',null],
 ['모바일 GLB 최적화',null],
 ['맵 연결해줘',null],
 ['Fix my 2D game stutter',null],
 ['2D 게임 화면 프레임 드랍',null]]
 let passed=0
 for(const [goal,want] of cases){
  const r=await analyze(root,{goal})
  if(JSON.stringify(r.actions.map(a=>a.action.kind))===JSON.stringify(want?[want]:[]))passed++
  else console.log(goal,r.actions.map(a=>a.action.kind))
 }
 console.log('Correct project edit decisions',passed,'/',cases.length)
 assert.equal(passed,cases.length)
 const cli=(...args)=>JSON.parse(execFileSync(process.execPath,[resolve('start.mjs'),'--match',...args],{cwd:root,encoding:'utf8'}))
 const [router]=selectTools(root,'auto')
 const ask=goal=>router.run({goal})
 assert.match((await ask('게임 렉 고쳐줘 해상도는 건드리지 마')).result.next,/unchanged/)
 const floor='바닥에 자꾸 빠져'
 const graphics='기존 게임 그래픽 개선해줘'
 assert.equal((await ask(floor)).result.code,'GAP')
 assert.equal(cli('--project',floor).skill,'farshore')
 assert.equal((await selectTools(root,'library')[0].run({goal:floor})).status,'disabled')
 assert.equal((await analyze(root,{goal:graphics})).match.skill,'threejs-mobile-performance')
 assert.equal((await ask(graphics)).status,'clarify')
 writeFileSync(join(root,'package.json'),JSON.stringify({dependencies:{three:'0.180.0'}}))
 assert.equal(cli(graphics).status,'clarify')
 assert.equal(cli('--project',graphics).skill,'threejs-mobile-performance')
 assert.equal((await ask(graphics)).kind,'quality')
 assert.deepEqual((await analyze(root,{goal:graphics})).actions,[])
 assert.equal((await analyze(root,{goal:'맵이 커지니 버벅여'})).findings.length,0)
 assert.equal((await analyze(root,{goal:'inspect GLB'})).findings.length,0)
 writeFileSync(join(root,'package.json'),'{')
 assert.equal(cli('--project',graphics).status,'clarify')
 console.log('PASS CLI, MCP, scope restrictions and ambiguous input')
}finally{rmSync(root,{recursive:true})}
