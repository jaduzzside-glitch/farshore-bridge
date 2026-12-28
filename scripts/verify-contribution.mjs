// Run only reviewed code. A fresh working directory checks portability, not security.
import {mkdtempSync,rmSync,lstatSync,copyFileSync,readdirSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='docs/solve/tasks'
const contracts=new Map(readdirSync(dir).filter(name=>name.endsWith('.test.mjs')).map(name=>{
 const id=name.slice(0,-9)
 assert(/^[a-z][a-z0-9]{1,23}$/.test(id),'Invalid contract ID')
 const path=join(dir,name)
 assert(lstatSync(path).isFile())
 assert(readFileSync(path,'utf8').includes("./"+id+".mjs"),'Test should import the candidate')
 return [id,path]
}))
function verify(id,file){
 const test=contracts.get(id)
 assert(test,'No published test for that ID')
 const stat=lstatSync(file)
 assert(stat.isFile()&&stat.size>0&&stat.size<65536,'Expected a regular module below 64 KiB')
 const cwd=mkdtempSync(join(tmpdir(),'farshore-contract-'))
 try{
  copyFileSync(test,join(cwd,id+'.test.mjs'))
  copyFileSync(file,join(cwd,id+'.mjs'))
  execFileSync(process.execPath,['--test',id+'.test.mjs'],{cwd,timeout:12000,killSignal:'SIGKILL',env:{FARSHORE_INTERNAL:'1'},stdio:'inherit'})
  console.log('PASS contribution contract',id)
 }finally{rmSync(cwd,{recursive:true,force:true})}
}
const args=process.argv.slice(2)
if(args.length===2)verify(...args)
else{
 assert(!args.length,'Expected task ID and candidate path')
 const open=new Set(JSON.parse(readFileSync('docs/solve/tasks.json')).map(t=>t.id))
 const catalog=JSON.parse(readFileSync('library/catalog.json'))
 for(const id of open)assert(contracts.has(id),'Missing test for '+id)
 for(const id of contracts.keys()){
  const source='library/'+id+'.mjs'
  if(open.has(id)&&!existsSync(source)&&!Object.hasOwn(catalog,id))continue
  verify(id,source)
  assert(Object.hasOwn(catalog,id),'Add the contribution to the catalog')
  assert(readFileSync(source).equals(readFileSync('docs/solve/'+id+'.mjs')),'Published source differs')
 }
}
