import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('../../farshore.mjs',import.meta.url))
test('local replay files distinguish fewer calls, mismatches and incomplete evidence',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'farshore-compare-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 const put=(name,value)=>writeFileSync(join(cwd,name),JSON.stringify(value))
 const run=(status,path='b.json',strict=false)=>{
  const r=spawnSync(process.execPath,[cli,'compare',...(strict?['--strict']:[]),'a.json',path],{cwd,encoding:'utf8'})
  assert.equal(r.status,status,r.stdout+r.stderr)
  assert(!r.stdout.includes('secret'))
  return JSON.parse(r.stdout)
 }
 const a=[0,1].map(t=>({t,calls:3,facts:{quest:!!t},events:t?['secret']:[]}))
 put('a.json',a)
 const b=a.map(row=>({...row,calls:1}))
 put('b.json',b)
 assert.deepEqual(run(0),{ticks:2,replayChecked:false,before:6,after:2,firstMismatch:null,verdict:'fewer-calls'})
 run(1,'b.json',true)
 const tagged=rows=>rows.map(row=>({...row,input:row.t?'secret-right':'secret-left',seed:0}))
 put('a.json',tagged(a))
 run(1)
 put('b.json',tagged(b))
 assert.equal(run(0,'b.json',true).replayChecked,true)
 for(const change of [{input:'secret-left'},{seed:1},{input:null},{input:undefined},{input:''},{seed:{}},{seed:undefined},{seed:'0'}]){
  const other=tagged(b)
  Object.assign(other[1],change)
  put('b.json',other)
  assert.match(run(1).error,/tick 1/)
 }
 put('a.json',a)
 put('b.json',[b[0],{...b[1],events:['secret','secret']}])
 assert.deepEqual(run(2).firstMismatch,{t:1,eventIndex:1})
 put('b.json',[b[0],{...b[1],facts:{quest:false}}])
 assert.deepEqual(run(2).firstMismatch,{t:1,key:'quest'})
 for(const last of [{t:2},{facts:{}},{facts:{other:true}},{events:undefined},{calls:-1}]){
  put('b.json',[b[0],{...b[1],...last}])
  run(1)
 }
 put('b.json',[b[0]])
 run(1)
 writeFileSync(join(cwd,'b.json'),'secret invalid json')
 run(1)
 symlinkSync('a.json',join(cwd,'linked.json'))
 for(const path of ['linked.json','../a.json','a.json'])run(1,path)
})

test('strict CLI rejects aliased JSON numbers and distinguishes original string IDs',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'farshore-ids-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 for(const quoted of [false,true]){
  for(const i of [0,1]){
   const id=String(9007199254740992n+BigInt(i))
   const row={t:0,seed:7,input:'idle',calls:i?1:3,facts:{owner:id},events:['reward']}
   const text=JSON.stringify([row])
   writeFileSync(join(cwd,i+'.json'),quoted?text:text.replace(JSON.stringify(id),id))
  }
  const r=spawnSync(process.execPath,[cli,'compare','--strict','0.json','1.json'],{cwd,encoding:'utf8'})
  assert.equal(r.status,quoted?2:1)
  assert.doesNotMatch(r.stdout+r.stderr,/900719925/)
  const result=JSON.parse(r.stdout)
  if(quoted)assert.deepEqual(result.firstMismatch,{t:0,key:'owner'})
  else assert.match(result.error,/tick 0.*string/)
 }
})

test('select ranks only strict reductions with equivalent facts and ordered events',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'farshore-select-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 const put=(name,calls,extra={})=>writeFileSync(join(cwd,name+'.json'),JSON.stringify([
  {t:0,calls,facts:{open:true},input:'secret',seed:3,events:['secret'],...extra}
 ]))
 const run=(status,...names)=>{
  const r=spawnSync(process.execPath,[cli,'compare','--select','base.json',...names.map(n=>n+'.json')],{cwd,encoding:'utf8'})
  assert.equal(r.status,status,r.stdout+r.stderr)
  assert(!r.stdout.includes('secret'))
  return JSON.parse(r.stdout)
 }
 put('base',8);put('miss',1,{events:[]});put('duplicate',2,{events:['secret','secret']})
 put('lost',1,{facts:{open:false}});put('equal',8);put('ok',4);put('tie',4);put('slow',6)
 const r=run(0,'miss','duplicate','lost','slow','ok','tie')
 assert.equal(r.selected,5)
 assert.deepEqual(r.candidates.slice(0,3).map(x=>x.firstMismatch),[{t:0,eventIndex:0},{t:0,eventIndex:1},{t:0,key:'open'}])
 assert.equal(run(2,'equal','miss').selected,null)
 for(const extra of [{seed:4},{input:undefined},{input:'other'},{events:null}]){
  put('bad',1,extra)
  assert.match(run(1,'ok','bad').error,/Candidate 2/)
 }
 run(1,'ok','ok')
 run(1,...Array.from({length:17},(_,i)=>String(i)))
})
