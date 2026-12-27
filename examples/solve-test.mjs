import {strict as assert} from 'node:assert'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {library} from '../library/index.mjs'
const root=mkdtempSync(join(tmpdir(),'farshore-js-'))
try {
 const js=['coalesce','pool','latest','lru','chunks','path','stream','ttl','debounce','quality']
 for(const [query,expected] of [['중복 요청','coalesce'],['캐시','lru'],['concurrent jobs','pool'],['청크','chunks'],['최신 검색','latest']]){
  assert.equal((await library(null,{query})).matches[0].id,expected)
 }
 assert(!(await library(null,{query:'zzzzzz'})).matches.length)
 for(const query of ['', '???','unknown'])assert.equal((await library(null,{action:'pick',query})).id,null)
 for(const id of js){
   assert.equal((await library(null,{action:'pick',query:id})).id,id)
   assert.equal(typeof (await import('farshore-web-bridge/'+id))[id],'function')
 }
 const first=await library(null,{})
 assert.equal(first.next,4)
 assert.equal((await library(null,{offset:first.next})).matches.length,4)
 assert((await library(null,{action:'inspect',modules:js})).items.every(i=>i.license==='MIT'))
 assert.equal((await library(root,{action:'install',modules:[...js,'terrain']})).code,'ENGINE')
 const run=action=>library(root,{action,modules:js})
 assert((await run('plan')).ok)
 assert((await run('install')).ok)
 for(const id of js){
   const file=join(root,'farshore-'+id,id+'.mjs')
   assert.equal(typeof (await import(file))[id],'function')
 }
 const code=join(root,'farshore-lru/lru.mjs'),old=readFileSync(code)
 writeFileSync(code,'// edit')
 assert.equal((await run('undo')).code,'LOCAL_CHANGES')
 writeFileSync(code,old)
 assert.equal((await run('undo')).archives.length,js.length)
 console.log('PASS: bilingual search, pagination, no-engine install, edit protection and restore archive')
}finally{rmSync(root,{recursive:true,force:true})}
