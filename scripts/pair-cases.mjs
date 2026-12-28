import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {inspectPair} from '../bridge.mjs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync('docs/'+name+'/farshore.json'))
const a=read('pine'),b=read('mesa')
const changed=(src,change)=>{const copy=structuredClone(src);change(copy.rows);return copy}
const gap=rows=>{rows[2][3]-=.125}
const roof=rows=>rows.push([0,0,1.9,-1,2,.25,1,123])
const small=v=>({v:1,rows:[v.rows[2]]})
const cases=[
 ['minimal',small(a),small(b),'OK'],
 ['demo',a,b,'OK'],
 ['reverse',b,a,'OK'],
 ['same-side',a,a,'SIDE'],
 ['floor-gap',a,changed(b,gap),'GAP'],
 ['low-beam',a,changed(b,roof),'OBSTRUCTION'],
 ['bad-scale',changed(a,rows=>{rows[2][4]=0}),b,'ROW'],
 ['missing-floor',a,changed(b,rows=>rows.splice(2,1)),'FLOOR']
]
const prompt='Check the static corridor. Return OK or the first problem, input number and fix. '
const command='node check.mjs --pair a.json b.json'
// Ensure each report equals what a local user actually gets from the CLI.
const data=cases.map(([name,left,right,expected])=>{
 const [x,y]=[left,right].map(obj=>JSON.stringify(obj))
 const report=inspectPair(Buffer.from(x),Buffer.from(y))
 const dir=mkdtempSync(join(tmpdir(),'farshore-fixture-'))
 try{
   writeFileSync(join(dir,'a.json'),x)
   writeFileSync(join(dir,'b.json'),y)
   const run=spawnSync(process.execPath,[resolve('check.mjs'),'--pair','a.json','b.json'],{cwd:dir,encoding:'utf8'})
   assert.equal(run.status,expected==='OK'?0:1,name)
   assert.deepEqual(JSON.parse(run.stdout),report)
 }finally{rmSync(dir,{recursive:true,force:true})}
 assert.equal(report.ok?'OK':report.code,expected,name)
 return {name,expected,raw:prompt+x+'\n'+y,local:prompt+command+'\n'+JSON.stringify(report)}
})
export const pairCases=data
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(data))
