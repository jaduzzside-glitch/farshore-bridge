import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {worldPreview} from '../library/goals.mjs'
const read=file=>readFileSync(file,'utf8')
const base=JSON.parse(read('docs/start.json')).base
const path=url=>'docs/'+url.slice(base.length)
const {entries,version}=JSON.parse(read('docs/solve/problems.json'))
assert.equal(new Set(entries.map(x=>x.api)).size,6)
for(const e of entries){
 const sample=JSON.parse(read(path(e.json)))
 assert.equal(worldPreview('world:'+e.api).guide,e.json)
 assert.deepEqual(e.decision,sample.decision)
 assert.equal(e.fromCheckout,sample.fromCheckout)
 if(e.api==='compareSchedules')assert.deepEqual(sample.sampleResult.map(r=>[r.after,r.firstMismatch?.eventIndex]),[[14,0],[15,1],[15,undefined]])
 assert.equal(version,sample.version)
 assert.equal(sample.api,e.api)
 assert.deepEqual(JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',sample.code])),sample.sampleResult)
 for(const [lang,url,doc] of [['en',e.page,'README.md'],['ko',e.korean,'QUICKSTART.ko.md']]){
  const html=read(path(url))
  for(const token of ['lang="'+lang+'"','rel="canonical" href="'+url+'"','hreflang="en" href="'+e.page+'"','hreflang="ko" href="'+e.korean+'"',e.json,sample.fromCheckout,sample[lang].title,sample[lang].limits])assert(html.includes(token),token)
  for(const f of [doc,'docs/index.html','docs/llms.txt','docs/sitemap.xml'])assert(read(f).includes(url),f+' missing '+url)
 }
}
console.log('PASS 6 executable JSON examples and 12 linked pages')
