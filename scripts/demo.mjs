// Same-origin showcase. Cross-origin behavior is tested separately by test:worlds.
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises'
import {terrain} from '../examples/worlds/terrain.mjs'
import {manifest} from '../bridge.mjs'
const out='docs'
await mkdir(out,{recursive:true})
for(const file of ['three.module.js','three.core.js']){
 await copyFile('node_modules/three/build/'+file,out+'/'+file)
}
await copyFile('node_modules/three/LICENSE',out+'/THREE-LICENSE.txt')
const html=await readFile('examples/worlds/world.html','utf8')
for(const side of [1,-1]){
 const folder=out+(side===1?'/pine':'/mesa')
 await mkdir(folder,{recursive:true})
 const data=terrain(side)
 await writeFile(folder+'/local.json',JSON.stringify({side,data,neighbor:side===1?'../mesa/index.html':'../pine/index.html'}))
 await writeFile(folder+'/farshore.json',manifest(data))
 await writeFile(folder+'/index.html',html.replace('./three.module.js','../three.module.js').replace('./bridge.mjs','../bridge.mjs'))
}
await copyFile('bridge.mjs',out+'/bridge.mjs')
await copyFile('LICENSE.txt',out+'/LICENSE.txt')
await writeFile(out+'/.nojekyll','')
await writeFile(out+'/index.html','<!doctype html><meta charset="utf-8"><title>Farshore · 3D</title><meta http-equiv="refresh" content="0;url=./pine/index.html"><a href="./pine/index.html">Enter Farshore</a>')
await mkdir(out+'/library',{recursive:true})
for(const f of ['terrain.mjs','camera.mjs','validate.mjs','terrain.LICENSE','camera.LICENSE']){
 await copyFile('library/'+f,out+'/library/'+f)
}
