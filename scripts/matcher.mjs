// Ship the same rules as the installed skill in a single inspectable file.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export function publishMatcher({base,rows,skillMap,emit}){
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
 const lines=['# Farshore · Three.js coding skills','',
  'For a known task, download only the matching skill. Check its digest before use. Reuse existing tools first.',
  ...skillMap.skills.map(r=>'- ['+r.en+' · '+r.ko+']('+r.zip+') — '+r.name),
  '', 'Zone entry stalls / 구역 이동 끊김: '+base+'solve/worlds.json · farshore feedback learn crossing. Check blocking and draw calls before lowering quality.',
  '', 'Installed CLI previews: farshore enhance for jagged Three.js edges, farshore optimize for frame drops, farshore feedback recall frames for previously saved local timing cases. For worlds in different units use alignZones with unitsPerMeter.',
  '', 'Already connected? Call farshore_library with a short goal for a read-only preview. In a trusted project with the CLI installed use farshore diagnose --goal "short task".',
  '', 'Unsure which one fits? Save [match.mjs]('+url+') locally and verify SHA-256 '+sha256+'. Review it, then run node match.mjs "short task" with Node 22.13+. No npm dependencies, uploads or project reads. Ask for clarification if requested. A recommendation does not authorize installation.',
  '', '- [Skill details and SHA-256 digests]('+base+'skill-map.json)',
  '- [MCP and project entry points]('+base+'start.json)',
  '- [Starter ZIPs and examples]('+base+'solve/threejs-game-starter.json)',
  '- [NPC scheduling, quest memory, world replay and selective sync]('+base+'solve/worlds.json) · Send the symptom to farshore_library as goal for one API and a verification step.',
  '- [Map crossings and gap checks]('+base+'solve/worlds.json)',
  '- [Install and rollback](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/INSTALL.md)',
  '- [Reusable JS modules]('+base+'solve/index.json)',
  '- [Blender extension](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/BLENDER.md)',
  '- [Integration and local checks](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/AGENTS.md)',
  '- [Local replay cases]('+base+'solve/solutions.json) · farshore feedback learn or farshore_library goal=feedback. Draft locally. Ask before sharing.',
  '- [Contribution tasks]('+base+'solve/tasks.json)','']
 emit('llms.txt',lines.join('\n'))
}
