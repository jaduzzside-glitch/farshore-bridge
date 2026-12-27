import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {terrain} from '../library/terrain.mjs'
import {camera} from '../library/camera.mjs'
import {validate} from '../library/validate.mjs'
const list=validate(JSON.parse(readFileSync('docs/library/presets.json')))
assert.throws(()=>validate([list[0],list[0]]))
for(const invalid of [{script:'x'},{id:'../x'},{pitch:1},{seed:-1},{amplitude:999}])assert.throws(()=>validate([{...list[0],...invalid}]))
function score(item){
 const land=terrain(T,item),v=land.mesh.geometry.attributes.position
 let dry=0,flat=0
 for(let i=0;i<v.count;i++){
   assert(Number.isFinite(v.getY(i)))
   if(v.getY(i)>0){dry++;if(land.mesh.geometry.attributes.normal.getY(i)>.94)flat++}
 }
 const view=new T.PerspectiveCamera()
 camera(T,view,item).update(new T.Vector3(),1/60)
 assert(view.position.toArray().every(Number.isFinite))
 land.dispose()
 return {dry:Math.round(dry*100/v.count),flat:Math.round(flat*100/v.count)}
}
for(const preset of list)console.log(preset.id,score(preset))
if(process.argv.includes('--issue')){
 const {issue}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
 if(issue.title.startsWith('[Preset]')){
  const found=issue.body?.match(/^```json\r?\n([^\r\n]{1,512})\r?\n```/m)
  assert(found,'Expected a single line of JSON inside a json fence')
  const preset=JSON.parse(found[1])
  validate([...list,preset])
  assert.equal(preset.author,issue.user.login,'Use the submitting GitHub handle')
  console.log('Candidate for maintainer review',JSON.stringify(preset),score(preset))
 }
}
if(process.argv.includes('--batch')){
 const day=Math.floor(Date.now()/86400000)
 const best=[]
 for(let i=0;i<128;i++){
  const seed=day*128+i
  const row={seed,amplitude:20+i%24,pitch:32}
  const stats=score(row)
  if(stats.dry>=23&&stats.dry<=65)best.push({...row,...stats})
 }
 console.log('Candidates ranked by share of gentle dry land; no auto-publication')
 console.table(best.sort((a,b)=>b.flat-a.flat).slice(0,6))
}
