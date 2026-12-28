import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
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
 assert(!existsSync(join(home,'.farshore-local')))
 assert.equal(run('apply').status,'error')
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
