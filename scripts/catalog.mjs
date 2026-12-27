import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const catalog=JSON.parse(read('library/catalog.json'))
const check=process.argv.includes('--check')
function emit(path,content){
 if(check)assert(read(path).equals(Buffer.from(content)),'Stale file: '+path)
 else write(path,content)
}
const data={}
for(const [id,item] of Object.entries(catalog)){
 assert(/^[a-z][a-z0-9]{1,23}$/.test(id))
 for(const f of ['en','ko','usage','limit','tags'])assert(typeof item[f]==='string'&&item[f].length>0&&item[f].length<=240,id+'/'+f)
 const src=read('library/'+id+'.mjs'),license=read('library/'+id+'.LICENSE')
 assert(src.length<65536&&license.includes('Permission is hereby granted'))
 if(item.origin)assert(/^[\w.-]+\/[\w.-]+\/[a-f0-9]{40}\/[\w./-]+$/.test(item.origin))
 else assert(license.equals(read('LICENSE.txt')))
 if(!item.three)assert(read('library/tests/'+id+'.test.mjs').length>100)
 const digest=x=>createHash('sha256').update(x).digest('hex')
 data[id]={...item,bytes:src.length,sha256:digest(src),licenseSha256:digest(license),license:'MIT'}
 emit('docs/solve/'+id+'.mjs',src)
 emit('docs/solve/'+id+'.LICENSE',license)
}
emit('docs/solve/find.mjs',read('library/find.mjs'))
emit('docs/solve/LICENSE.txt',read('LICENSE.txt'))
emit('docs/solve/catalog.json',JSON.stringify(data,null,2)+'\n')
console.log('Catalog verified:',Object.keys(data).length)
