import assert from 'node:assert/strict'
import {mkdtemp,readdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {usage} from '../library/usage.mjs'
const home=await mkdtemp(join(tmpdir(),'usage-test-'))
process.env.HOME=home
const events=[]
globalThis.fetch=async(url,opt)=>{
 events.push({url,opt,data:JSON.parse(opt.body)})
 throw Error('offline')
}
try{
 const flags=['CI','NODE_TEST_CONTEXT','GITHUB_ACTIONS','FARSHORE_INTERNAL','DO_NOT_TRACK','NODE_ENV']
 for(const name of [...flags,'FARSHORE_USAGE'])delete process.env[name]
 await usage('call')
 process.env.FARSHORE_USAGE='1'
 for(const name of flags){
  process.env[name]='test'
  await usage('call')
  delete process.env[name]
 }
 await usage('private input')
 assert.deepEqual(await readdir(home),[])
 assert.equal(events.length,0)
 await usage('init')
 await usage('call')
 assert.deepEqual(events.map(e=>e.data.kind),['init','call'])
 for(const {url,opt,data} of events){
  assert.equal(url,'https://farshore-worlds.jaduzzside.chatgpt.site/api/usage')
  assert.equal(opt.redirect,'error')
  assert.deepEqual(Object.keys(data).sort(),['event','kind','month','profile'])
  assert.match(data.profile,/^[0-9a-f]{32}$/)
 }
 assert.equal(events[0].data.profile,events[1].data.profile)
 assert.notEqual(events[0].data.event,events[1].data.event)
 console.log('PASS usage permissions, payload, offline fallback')
}finally{await rm(home,{recursive:true,force:true})}
