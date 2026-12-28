import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'contract-example-'))
try{
 const path=join(dir,'example.mjs')
 const run=id=>spawnSync(process.execPath,['scripts/verify-contribution.mjs',id,path],{encoding:'utf8'})
 writeFileSync(path,'export const batch=read=>async key=>(await read([key])).get(key)')
 assert.notEqual(run('batch').status,0)
 assert.notEqual(run('../batch').status,0)
 writeFileSync(path,`export function batch(fetch){
  let queue
  return key=>new Promise((resolve,reject)=>{
   if(!queue){
    queue=new Map()
    queueMicrotask(async()=>{
     const current=queue
     queue=null
     try{
      const results=await fetch([...current.keys()])
      for(const [key,waiters] of current)for(const w of waiters)
       results.has(key)?w.resolve(results.get(key)):w.reject(Error('Missing key'))
     }catch(error){for(const waiters of current.values())for(const w of waiters)w.reject(error)}
    })
   }
   if(!queue.has(key))queue.set(key,[])
   queue.get(key).push({resolve,reject})
  })
 }`)
 const result=run('batch')
 assert.equal(result.status,0,result.stderr)
 assert.match(result.stdout,/PASS contribution contract batch/)
 console.log('PASS accepted and rejected contribution fixtures')
}finally{rmSync(dir,{recursive:true,force:true})}
