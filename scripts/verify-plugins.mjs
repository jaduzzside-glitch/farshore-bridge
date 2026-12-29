// Check manifest versions and test each independent skill snapshot without installing it.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const {version}=json('package.json')
const plugin=json('plugin.json')
for(const manifest of [plugin,json('.claude-plugin/plugin.json'),json('.claude-plugin/marketplace.json').plugins[0],json('gemini-extension.json')]){
 assert.equal(manifest.version,version)
 assert.equal(manifest.name,'farshore')
 assert.equal(manifest.description,plugin.description)
}
assert.equal(json('server.json').version,version)
assert.equal(json('.agents/plugins/marketplace.json').plugins[0].name,plugin.name)
for(const {name} of json('docs/.well-known/agent-skills/index.json').skills){
 const source=readFileSync('skills/'+name+'/SKILL.md','utf8')
 assert(source.includes('goal="feedback"'),name)
 assert(source.includes('version: "'+version+'"'),name)
}
const run=(args,input)=>JSON.parse(execFileSync(process.execPath,['skills/farshore/scripts/feedback.mjs',...args],{encoding:'utf8',input}))
assert(run(['learn','stream']).total>0)
const draft=run(['draft'],JSON.stringify({topic:'gap',gapMm:125})).draft
assert.equal(run(['validate'],draft.record).result.after,'OK')
console.log('PASS synchronized plugin manifests, four skill versions and portable feedback',version)
