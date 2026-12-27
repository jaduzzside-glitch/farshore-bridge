import {strict as assert} from 'node:assert'
import {mkdtemp,readFile,readdir,rm,symlink} from 'node:fs/promises'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {tune} from '../library/tune.mjs'
import {start} from '../start.mjs'
for(const goal of ['기존 맵 넘어갈 때 프레임이 뚝 떨어져','FPS drops when crossing zones','월드 전환시 끊김']){
 const result=await start(null,{goal,create:true})
 assert(!result.created&&result.module==='bridge'&&result.check.includes('edge.report'))
}
assert.equal((await start(null,{goal:'두 월드를 끊김 없이 연결해줘'})).mode,'cross')
const cases=[['도심을 돌아다니는 게임','metro'],['neon streets at night','night'],['코인 줍는 게임','collect'],['오픈월드 만들어줘','walk'],['섬 하나 만들어줘','island'],['두 월드 연결','cross']]
for(const [goal,mode] of cases){
 const root=await mkdtemp(join(tmpdir(),'farshore-'))
 try{
  assert.equal((await start(root,{goal:'歩いてみたい',mode})).mode,mode)
  await assert.rejects(start(root,{goal,mode:'../override',create:true}))
  assert.equal((await start(null,{goal,create:true})).code,'NO_ROOT')
  assert.equal((await start(root,{goal})).mode,mode)
  assert.match((await start(root,{goal})).option,/Farshore/)
  assert.equal((await start(root,{goal:'Unity open world city',create:true})).created,false)
  if(mode==='walk'){
    const page=await start(root,{goal:'내 웹사이트 스크롤이 끊겨',create:true})
    assert(!page.created&&page.check.includes('measurePage')&&!page.check.includes('renderer'))
    const viewer=await start(root,{goal:'모바일 쇼핑몰 3D 제품 모델이 흐려요',create:true})
    assert(!viewer.created&&viewer.check.includes('probe(renderer)'))
    for(const [goal,code] of [['기존 프로젝트에 도시 추가','EXISTING'],['multiplayer open world','UNSUPPORTED'],['마을에서 건물 안에 들어가게 해줘','UNSUPPORTED']]){
      assert.equal((await start(root,{goal,create:true})).code,code)
    }
    for(const goal of ['기존 도시 게임이 자꾸 버벅이는데 고쳐줘','My 3D product viewer is blurry','fix lag in my city scene']){
      const pick=await start(root,{goal,create:true})
      assert(!pick.created&&pick.module==='quality')
    }
  }
  assert.deepEqual(await readdir(root),[])
  assert.equal((await start(root,{goal:'도시락 사진',create:true})).created,false)
  const result=spawnSync(process.execPath,['mcp.mjs',root],{input:JSON.stringify({jsonrpc:'2.0',method:'tools/call',id:1,params:{name:'farshore_start_3d',arguments:{goal,create:true}}})+'\n',encoding:'utf8'})
  const report=JSON.parse(result.stdout).result.structuredContent
  assert(report.created&&report.mode===mode)
  const folder=join(root,report.folder)
  assert((await readFile(join(folder,report.edit))).length>100)
  assert(!(await readFile(join(folder,'index.html'),'utf8')).includes(goal))
  assert.equal((await start(root,{goal,create:true})).code,'EXISTS')
  if(report.tune){
    const before=await readFile(join(folder,report.edit),'utf8')
    assert(before.includes('farshore-settings.jsonl'))
    assert.equal((await tune(root)).revision,0)
    for(const [goal,expected] of [['렉걸리자나 안걸리게해줘','smooth'],['더 고화질로 올려줘','sharp'],['화질 높이고 버벅이지 않게','auto'],['서버 렉 때문에 접속 안됨',undefined],['이거 좀 또렷하게','sharp'],['저사양폰에서 너무 느려','smooth'],['CPU가 느려',undefined]]){
      assert.equal((await tune(root,{goal})).proposal?.set.quality,expected)
    }
    const updated=await tune(root,{revision:0,set:{speed:9,stars:3,mode:'collect'}})
    assert.equal(updated.speed,9)
    assert.equal((await tune(root,{revision:0,set:{speed:5}})).code,'STALE')
    await assert.rejects(tune(root,{revision:1,set:{speed:-2}}))
    await assert.rejects(tune(root,{revision:1,set:{code:'unsafe'}}))
    assert.equal((await tune(root,{revision:1,restore:0})).speed,6)
    assert.equal(await readFile(join(folder,report.edit),'utf8'),before)
  }
  await rm(folder,{recursive:true})
  await symlink(root,folder)
  assert.equal((await start(root,{goal,create:true})).code,'EXISTS')
 }finally{await rm(root,{recursive:true,force:true})}
}
console.log('PASS MCP 6 local starters, preview, no-root, unknown task, conflict and symlink refusal')
