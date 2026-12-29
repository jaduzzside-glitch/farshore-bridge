// Keep platform-specific fields intact. Only the npm version and the portable
// plugin's name and description are authoritative across release targets.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const read=path=>readFileSync(path,'utf8')
const json=path=>JSON.parse(read(path))

export function syncReleaseMetadata(emit){
 const {version}=json('package.json')
 assert.match(version,/^\d+\.\d+\.\d+$/)
 const {name,description}=json('plugin.json')
 const update=(path,edit)=>{
  const data=json(path)
  edit(data)
  emit(path,JSON.stringify(data,null,2)+'\n')
 }
 const sync=manifest=>Object.assign(manifest,{name,version,description})
 for(const file of ['plugin.json','.claude-plugin/plugin.json','gemini-extension.json'])update(file,sync)
 update('.claude-plugin/marketplace.json',m=>sync(m.plugins.find(p=>p.name===name)))
 update('server.json',server=>{
  server.version=version
  server.packages[0].identifier=server.repository.url+'/releases/download/v'+version+'/farshore.mcpb'
 })
 for(const file of ['README.md','INSTALL.md']){
  const links=read(file).replace(/https:\/\/github\.com\/jaduzzside-glitch\/farshore-bridge\/(?:releases\/download|blob)\/v\d+\.\d+\.\d+\/(?:farshore-web-bridge-[\d.]+\.tgz|Farshore-\w+-[\d.]+\.zip|farshore\.mcpb|server\.json)/g,
   url=>url.replace(/\d+\.\d+\.\d+/g,version))
  emit(file,links)
 }
}
