import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {catalog,feedback,replay,fromReport,withReference} from '../feedback.mjs'
import {summary} from '../performance.mjs'
import {selectTools} from '../toolset.mjs'
const cases=catalog()
const route=cases.filter(c=>c.data.topic==='crossing'&&c.source==='seed')
assert.deepEqual(route.map(x=>x.result.lead).sort(),['clear','draws','loading'])
const travel=route[0].data
assert.throws(()=>feedback({op:'draft',data:{...travel,boundary:{...travel.boundary,url:'PRIVATE'}}}))
assert.throws(()=>feedback({op:'compare',data:{...travel,crossings:1}}))
assert.equal(feedback({op:'suggest',data:travel}).hypothesis,route[0].next)
assert(cases.length>=3)
for(const {id,data,result} of cases){
 const d=feedback({op:'draft',data})
 assert.equal(d.id,id)
 assert.deepEqual(replay(JSON.parse(d.draft.record)).result,result)
}
assert.equal(feedback({query:'도시 두 개 붙였는데 넘어가면 바닥으로 떨어져'}).cases[0].data.topic,'gap')
const input={topic:'stream',stops:20,radius:1,tileMiB:8,budgetMiB:100}
const streaming=feedback({op:'suggest',data:input})
assert.equal(streaming.result.saved,114)
assert.equal(streaming.trials[1].fits,false)
assert.equal(feedback({op:'compare',data:{...input,radius:0}}).result.saved,0)
const sample=t=>Array.from({length:3},()=>Array(1200/t).fill(t))
const data={topic:'frames',method:'batch',route:'walk',before:sample(40),after:sample(20)}
const d=feedback({op:'draft',data})
assert.equal(d.result.decision,'improved')
assert.equal(feedback({op:'compare',data:{...data,before:data.after,after:data.before}}).result.decision,'regressed')
const measured=rows=>({...summary(rows.flat()),windows:rows.map(summary),route:'walk',url:'PRIVATE'})
const report={path:'PRIVATE/app.js',checks:{render:{before:measured(data.before),after:measured(data.after),decision:'regressed'}}}
assert.deepEqual(fromReport(report,'batch'),d.data)
const run=(op,body)=>spawnSync(process.execPath,['farshore.mjs','feedback',op],{encoding:'utf8',input:JSON.stringify(body)})
for(const x of [report,{performance:report.checks.render,error:'PRIVATE'}]){
 const r=run('draft',x)
 assert.equal(r.status,0,r.stderr)
 assert(!r.stdout.includes('PRIVATE'))
 assert.equal(JSON.parse(r.stdout).result.decision,'improved')
}
assert.equal(run('validate',JSON.parse(d.draft.record)).status,0)
for(const f of [{...data,method:'PRIVATE'},{...input,url:'PRIVATE'},{...input,stops:1000000},{topic:'gap',gapMm:-1},{...data,after:[]},{...data,route:'other'}])assert.throws(()=>feedback({op:'draft',data:f}))
assert.throws(()=>replay({...JSON.parse(d.draft.record),id:'wrong'}))
assert.throws(()=>feedback({op:'install',data}))
assert.throws(()=>feedback({op:'validate',data}))
assert.throws(()=>feedback({op:'learn',path:'PRIVATE'}))
const candidate={source:'reviewed',author:'test-contributor',issue:123,idea:'Batch identical meshes after testing visibility.',data:d.data,expected:d.result}
assert.match(catalog([candidate])[0].reference,/issues\/123$/)
const response={status:'preview',kind:'quality'}
assert.equal(withReference(response,cases.filter(c=>c.source==='seed')),response)
const lookup=withReference(response,catalog([candidate])).relatedCase
assert.equal(lookup.lookup.inputs.id,d.id)
assert(!JSON.stringify(lookup).includes(candidate.idea))
assert.throws(()=>catalog([candidate,candidate]))
assert.throws(()=>catalog([{...candidate,expected:{}}]))
assert.throws(()=>catalog([{...candidate,issue:null}]))
for(const selection of ['auto','library','']){
 const tool=selectTools(null,selection).find(e=>e.tool.name==='farshore_library')
 const args={goal:'feedback',inputs:{op:'draft',data}}
 assert.deepEqual(await tool.run(args),d)
 await assert.rejects(tool.run({...args,create:true}))
}
const dir=mkdtempSync(join(tmpdir(),'farshore-replay-'))
try{
 const path=join(dir,'event.json')
 const check=record=>{
  writeFileSync(path,JSON.stringify({issue:{title:d.draft.title,body:'### Replay JSON\r\n\r\n'+record+'\r\n\r\n### Proposal or counterexample\nPRIVATE'}}))
  const r=spawnSync(process.execPath,['scripts/replay-evidence.mjs'],{encoding:'utf8',env:{GITHUB_EVENT_PATH:path}})
  assert(![r.stdout,r.stderr].join('').includes('PRIVATE'))
  return r.status
 }
 assert.equal(check(d.draft.record),0)
 for(const x of ['PRIVATE',d.draft.record+'\n{}',d.draft.record.replace(d.id,'0000')])assert.notEqual(check(x),0)
}finally{rmSync(dir,{recursive:true,force:true})}
console.log('PASS feedback case replay, metric extraction, CLI, MCP, issue checks and catalog review')
