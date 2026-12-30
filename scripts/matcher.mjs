// Ship the same rules as the installed skill in a single inspectable file.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export function publishMatcher({base,rows,skillMap,emit,problems}){
 const read=path=>readFileSync(path,'utf8')
 const goals=read('library/goals.mjs')
 const rules=read('library/find.mjs').replace(/^import \{[^}]+\} from '\.\/goals\.mjs'\n/,'')
 assert(!/^import /m.test(goals+rules),'Review new dependencies before distributing matcher')
 const catalog=Object.fromEntries(rows.map(([name,{tags,en,ko}])=>[name,{tags,en,ko}]))
 const packages=Object.fromEntries(skillMap.skills.map(({name,zip,digest})=>{
  const bytes=readFileSync('docs/.well-known/agent-skills/'+name+'.zip')
  assert.equal(digest,'sha256:'+createHash('sha256').update(bytes).digest('hex'))
  return [name,{zip,digest,bytes:bytes.length}]
 }))
 const source=[
  '// Generated from library/goals.mjs and library/find.mjs by scripts/matcher.mjs.',
  '/*\n'+read('LICENSE.txt')+'\n*/', goals, rules,
  'const catalog='+JSON.stringify(catalog),
  'const archives='+JSON.stringify(packages),
  read('scripts/matcher-entry.txt')
 ].join('\n')
 emit('match.mjs',source)
 const sha256=createHash('sha256').update(source).digest('hex')
 const url=base+'match.mjs'
 const bytes=Buffer.byteLength(source)
 skillMap.offline={url,sha256,bytes,usage:'Node 22.13+ in a fresh folder. Check the hash and review before running node match.mjs "short task". No install or project access.'}
 const lines=['# Farshore · Reuse tested Three.js code',
  'Quest paid twice? Two example runs made 15 calls each. Only one paid twice. Compare ordered events before accepting a speedup.',
  'MCP: farshore_library({"goal":"I got the quest reward twice","inputs":{"example":true}}). Check fixture and skipIf before reuse.',
  'CLI: farshore-start --try "<goal>" for checked world code. Use --match to preview fixture and skipIf without running code samples. Ask before installing or editing.',
  '[Find a problem before installing]('+base+'solve/problems.json)',
  ...problems.map(p=>'['+p.en+']('+p.page+') · ['+p.ko+']('+p.korean+') · [JSON]('+p.json+')'),
  'No tool installed? [Choose one skill and verify its hash]('+base+'skill-map.json).',
  '[Setup]('+base+'start.json) · [World state and crossings]('+base+'solve/worlds.json) · [Reusable modules]('+base+'solve/index.json) · [Contribute]('+base+'solve/tasks.json)','']
 emit('llms.txt',lines.join('\n'))
}
