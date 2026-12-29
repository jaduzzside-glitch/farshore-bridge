import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {selectTools} from '../library/toolset.mjs'
import {recommend} from '../docs/match.mjs'
import {initial} from '../library/tune.mjs'
const home=mkdtempSync(join(tmpdir(),'farshore-flow-')),cwd=join(home,'app')
const path=name=>join(cwd,name)
const put=(name,text)=>writeFileSync(path(name),text)
const get=name=>readFileSync(path(name),'utf8')
function run(...args){
 const r=spawnSync(process.execPath,[resolve('farshore.mjs'),...args],{cwd,env:{...process.env,HOME:home,USERPROFILE:home},encoding:'utf8'})
 assert(r.stdout,r.stderr)
 const result=JSON.parse(r.stdout)
 assert.equal(r.status,result.status==='error'?1:0)
 return result
}
const js="import * as T from 'three'\nconst renderer=new T.WebGLRenderer()\nrenderer.setPixelRatio(window.devicePixelRatio)\nthrow Error('never execute')\n"
try{
 mkdirSync(cwd)
 put('main.js',js)
 assert.equal(run('diagnose').count,1)
 assert.equal(run('optimize').status,'preview')
 for(const opts of [['--apply'],['--goal','lag'],['--url','http://127.0.0.1:1234/'],['--evidence']]){
  assert.equal(run('optimize',...opts).status,'error')
 }
 assert.equal(get('main.js'),js)
 assert(!existsSync(join(home,'.farshore-local')))
 assert.equal(run('apply').status,'error')
 const archive=join(home,'.farshore-cases')
 assert.equal(run('feedback','recall','gap').total,0)
 assert(!existsSync(archive))
 const saveCase=input=>JSON.parse(spawnSync(process.execPath,[resolve('farshore.mjs'),'feedback','save'],{cwd,env:{...process.env,HOME:home,USERPROFILE:home},input:JSON.stringify(input),encoding:'utf8'}).stdout)
 const data={topic:'gap',gapMm:125}
 const saved=saveCase({evidence:data,path:'private-name'})
 assert.equal(saved.status,'saved')
 assert.equal(saveCase(data).status,'known')
 assert.equal(saveCase({...data,path:'private-name'}).status,'error')
 const record=join(archive,saved.id+'.json')
 assert(!readFileSync(record,'utf8').includes('private-name'))
 assert.equal(run('feedback','recall','gap').total,1)
 assert.equal(run('feedback','recall',saved.id).result.after,'OK')
 writeFileSync(record,'{}')
 assert.equal(run('feedback','recall','gap').rejected,1)
 assert.equal(run('feedback','recall',saved.id).status,'error')
 assert.deepEqual(run('enhance').policies,['antialias'])
 put('main.js',js.replace('WebGLRenderer()','WebGLRenderer({antialias:false})'))
 assert.equal(run('enhance').status,'no-change')
 put('main.js',js)
 const pending=run('plan')
 assert(pending.id)
 const [router]=selectTools(cwd,'auto')
 const mixed='도시 오픈월드 만들어줘. 차도 타고 돌아다니고 그래픽 좋게 해줘. 폰에서도 렉 안 걸리게.'
 for(const [goal,mode] of [[mixed,'metro'],['Build a realistic mobile 3D city where I can drive a car','metro'],['웹에 3D 도시 만들어줘','metro'],['Build a playable 3D city','metro'],['차 타고 돌아다니는 오픈월드 게임 만들어줘','walk'],['기존 게임에 옆 마을 연결해줘','connect'],['Three.js로 기존 마을과 옆 마을 이어줘','connect']]){
  const preview=run('plan','--goal',goal)
  const offline=recommend(goal)
  const mcp=await router.run({goal})
  assert.equal(preview.status,'preview',goal)
  assert.equal(preview.match.mode||preview.intent,mode)
  assert.equal(mcp.kind,mode)
  for(const key of ['reuse','missing','verification','preserve']){
   assert.deepEqual(offline[key],preview[key])
   assert.deepEqual(mcp.result[key],preview[key])
  }
  if(goal===mixed||goal.includes('drive a car')){
   assert.equal(mcp.result.created,false)
   assert(!mcp.result.option&&!mcp.result.cli)
   assert.equal((await selectTools(null,'library')[0].run({goal})).status,'disabled')
   assert.deepEqual(preview.missing,['vehicle-controller','vehicle-physics','art-direction','asset-upgrade'])
   assert(preview.verification.includes('device-frame-p95'))
  }
  if(mode==='walk')assert(preview.missing.includes('vehicle-controller'))
  assert(!preview.id&&!preview.next.includes('apply'))
 }
 assert.equal(run('apply').status,'error')
 assert.equal(run('apply','--id',pending.id).status,'error')
 assert.equal(get('main.js'),js)
 assert(!existsSync(path('farshore-world')))
 for(const goal of ['Unity city game','도시락 만들어줘','기존 프로젝트에 도시 추가','건물 안에 들어갈 수 있게 해줘']){
  assert.equal(recommend(goal).status,'skip',goal)
 }
 assert.equal(run('plan','--goal','도시 들어갈 때마다 뚝뚝 끊겨').intent,'transition')
 const plan=run('plan','--goal','폰에서 렉 걸려')
 assert.equal(plan.candidates[0].cap,1.15)
 assert.equal(get('main.js'),js)
 assert.equal(run('apply','--id','wrong').status,'error')
 put('main.js',js+'// edit')
 assert.equal(run('apply').status,'error')
 put('main.js',js)
 assert.equal(run('apply','--id',plan.id).status,'applied')
 assert.equal(run('verify').checks.cap,1.15)
 assert.equal(run('apply').status,'error')
 const patched=get('main.js')
 put('main.js',patched+'// new work')
 assert.equal(run('rollback').status,'error')
 assert.equal(run('verify').status,'error')
 put('main.js',patched)
 assert(run('rollback').originalBytes)
 assert.equal(get('main.js'),js)
 put('other.mjs',js)
 assert.equal(run('optimize').status,'choose-file')
 assert.equal(run('optimize','--file','main.js').path,'main.js')
 assert.equal(run('plan').status,'choose-file')
 assert.equal(run('apply').status,'error')
 assert.equal(run('plan','--file','main.js').status,'planned')
 assert.equal(run('plan','--goal','check GLB').status,'no-change')
 assert.equal(run('apply').status,'error')
 for(const code of ['const Math={};','function local(Math){}','Math.min=()=>1;']){
  put('main.js',code+js)
  assert.equal(run('diagnose','--file','main.js').count,0)
 }
 put('main.js',js+'Math.sin(0)')
 assert.equal(run('diagnose','--file','main.js').count,1)
 put('main.js',js.replace('window.devicePixelRatio','Math.min(window.devicePixelRatio,2)'))
 put('other.mjs','// '+js.replaceAll('\n',' '))
 symlinkSync(path('other.mjs'),path('link.js'))
 assert.equal(run('plan').count,0)
 const html='<div>keep me</div><script type="module">'+js+'</script><!-- tail -->'
 put('index.html',html)
 assert.equal(run('plan').count,1)
 assert.equal(run('apply').checks.cap,1.75)
 assert.equal(get('index.html'),html.replace('window.devicePixelRatio','Math.min(window.devicePixelRatio, 1.75)'))
 assert.equal(run('verify').status,'verified')
 assert(run('rollback').originalBytes)
 assert.equal(get('index.html'),html)
 put('index.html','')
 mkdirSync(path('public'))
 const floor=z=>JSON.stringify({v:1,rows:[[0,0,-.5,z,8,1,2,123]]})+'\n'
 put('public/farshore.json',floor(1.125));put('public/neighbor.json',floor(-1))
 assert.equal(run('diagnose').findings.find(x=>x.pair).status,'GAP')
 assert.equal(run('plan','--goal','바닥에 자꾸 빠져').candidates[0].kind,'close-static-gap')
 assert.equal(run('apply').status,'applied')
 assert(run('rollback').originalBytes)
 assert.equal(run('plan').candidates[0].kind,'close-static-gap')
 put('public/neighbor.json',floor(-1)+' ')
 assert.equal(run('apply').status,'error')
 run('plan')
 assert.equal(run('apply').status,'applied')
 assert.equal(run('verify').checks.staticPair,'both orders OK')
 put('public/neighbor.json',floor(-1.25))
 assert.equal(run('verify').status,'error')
 assert(run('rollback').originalBytes)
 assert.equal(get('public/farshore.json'),floor(1.125))
 mkdirSync(path('farshore-world'))
 const settings='farshore-world/farshore-settings.jsonl',original=JSON.stringify(initial('metro'))+'\n'
 put(settings,original)
 assert.deepEqual(run('optimize','--file',settings).policies,['smooth'])
 for(const goal of ['맵 넘어갈 때만 끊겨','맵이 커져서 버벅여','유니티 게임 프레임 드랍','GLB 최적화','폰에서 렉 걸리는데 해상도는 유지해줘','fix lag without lowering resolution']){
  assert.equal(run('plan','--goal',goal).status,'no-change',goal)
  assert.equal(get(settings),original)
 }
 assert.equal(run('plan','--goal','화질 올려줘').candidates[0].to,'sharp')
 assert.equal(run('apply').checks.revision,1)
 assert.equal(run('verify').checks.quality,'sharp')
 assert(run('rollback').originalBytes)
 assert.equal(get(settings),original)
 console.log('PASS workflow selection, stale inputs, protected rollback, JS, geometry and city')
}finally{rmSync(home,{recursive:true,force:true})}
