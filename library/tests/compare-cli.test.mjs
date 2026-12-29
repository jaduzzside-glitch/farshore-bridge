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
 const run=(status,path='b.json')=>{
  const r=spawnSync(process.execPath,[cli,'compare','a.json',path],{cwd,encoding:'utf8'})
  assert.equal(r.status,status,r.stdout+r.stderr)
  assert(!r.stdout.includes('secret'))
  return JSON.parse(r.stdout)
 }
 const a=[0,1].map(t=>({t,calls:3,facts:{quest:!!t},events:t?['secret']:[]}))
 put('a.json',a)
 const b=a.map(row=>({...row,calls:1}))
 put('b.json',b)
 assert.deepEqual(run(0),{ticks:2,before:6,after:2,firstMismatch:null,verdict:'fewer-calls'})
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
