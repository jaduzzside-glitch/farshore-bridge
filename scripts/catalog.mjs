import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const catalog=JSON.parse(read('library/catalog.json'))
const check=process.argv.includes('--check')
function emit(path,content){
 if(check)assert(read(path).equals(Buffer.from(content)),'Stale file: '+path)
 else write(path,content)
}
import {syncReleaseMetadata} from './release-metadata.mjs'
syncReleaseMetadata(emit)
for(const name of ['world-memory','world-runtime'])emit('docs/library/'+name+'.mjs',read('library/'+name+'.mjs'))
emit('docs/glb/read.mjs',read('skills/blender-threejs-glb/scripts/read.mjs'))
emit('skills/threejs-mobile-performance/scripts/quality.mjs',read('library/quality.mjs'))
emit('skills/threejs-mobile-performance/scripts/quality.test.mjs',read('library/tests/quality.test.mjs','utf8').replace("from '../quality.mjs'","from './quality.mjs'"))
emit('skills/threejs-mobile-performance/scripts/LICENSE.txt',read('LICENSE.txt'))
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
for(const file of ['find.mjs','goals.mjs'])emit('docs/solve/'+file,read('library/'+file))
emit('docs/solve/LICENSE.txt',read('LICENSE.txt'))
emit('docs/solve/catalog.json',JSON.stringify(data,null,2)+'\n')
console.log('Catalog verified:',Object.keys(data).length)
const base='https://jaduzzside-glitch.github.io/farshore-bridge/solve/'
for(const [id,r] of Object.entries(data)){
 const test=read(r.three?'examples/library-test.mjs':'library/tests/'+id+'.test.mjs','utf8')
 const proof=r.three?{repositoryTest:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/examples/library-test.mjs'}:
   {test:test.replace("from '../"+id+".mjs'","from './"+id+".mjs'"),run:'node --test '+id+'.test.mjs'}
 emit('docs/solve/'+id+'.json',JSON.stringify({id,...(id==='city'?{blender:base+'farshore-blender.zip',guide:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/BLENDER.md',starter:base+'city.zip',demo:new URL('../city/',base).href,runStarter:'Inside farshore-city run python3 -m http.server 8000 --bind 127.0.0.1'}:{}),usage:r.usage,limit:r.limit,requires:r.three?'Three.js 0.179.1 / 0.180.0 / 0.181.2 / 0.188.0':'JavaScript ES modules',source:base+id+'.mjs',sha256:r.sha256,license:base+id+'.LICENSE',notice:base+'LICENSE.txt',...proof})+'\n')
}
emit('docs/solve/index.json',JSON.stringify({v:1,base,problems:'problems.json',detail:'{id}.json',tasks:'tasks.json',streaming:{task:'Stream nearby chunks and cancel stale terrain loads in Three.js',detail:'threejs-world-streaming.json'},worlds:{task:'Connect two Three.js worlds, check boundary gaps or diagnose transition stutter',detail:'worlds.json'},modules:Object.entries(data).map(([id,r])=>[id,r.en,r.ko])})+'\n')
const {execFileSync}=await import('node:child_process')
execFileSync('python3',['scripts/skills.py',...(check?['--check']:[])],{stdio:'inherit'})
const {definitions}=await import('../library/toolset.mjs')
emit('library/tool-list.json',JSON.stringify(await definitions(),null,2)+'\n')
await import('./discover.mjs')
emit('llms.txt',read('docs/llms.txt'))
