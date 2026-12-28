import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
const dir=mkdtempSync(join(tmpdir(),'farshore-'))
try{
 const call=(install,url='https://example.org/')=>['tools/call',{name:'farshore_connect_3d',arguments:{url,install}}]
 function run(...requests){return invoke([dir],...requests)}
 function invoke(roots,...requests){
   const input=requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
   const result=spawnSync(process.execPath,['mcp.mjs',...roots],{env:{...process.env,FARSHORE_PROJECT:''},input,encoding:'utf8'})
   assert.equal(result.status,0,result.stderr)
   return result.stdout.trim().split('\n').map(x=>JSON.parse(x).result)
 }
 const [init,list,dry,bad]=run(['initialize'],['tools/list'],call(false),call(true,'javascript:alert(1)'))
 assert(init.capabilities.tools&&list.tools.length===7&&list.tools.some(t=>t.name==='farshore_start_3d')&&bad.isError)
 assert.match(dry.content[0].text,/Dry run/)
 assert.deepEqual(readdirSync(dir),[])
 const check=()=>run(['tools/call',{name:'farshore_check_3d',arguments:{}}])[0].structuredContent
 assert.equal(check().code,'FILE')
 mkdirSync(join(dir,'public'))
 const write=data=>writeFileSync(join(dir,'public','farshore.json'),data)
 for(const [value,code] of [['x'.repeat(32769),'LIMIT'],['<html>','JSON'],['{}','VERSION'],['{"v":1,"rows":[]}','COUNT'],['{"v":1,"rows":[[1]]}','ROW']]){
   write(value)
   assert.equal(check().code,code)
 }
 const json=JSON.stringify({v:1,rows:Array(100).fill([0,0,0,0,1,1,1,123456])})
 write(json)
 const report=check()
 assert.equal(report.count,100)
 assert.equal(report.bytes,json.length)
 assert(!('rows' in report))
 console.log('Local check: input bytes',json.length,'report bytes',JSON.stringify(report).length)
 const pair=()=>run(['tools/call',{name:'farshore_check_3d',arguments:{pair:true}}])[0].structuredContent
 write(readFileSync('docs/pine/farshore.json'))
 assert.equal(pair().input,2)
 const neighbor=join(dir,'public','neighbor.json')
 writeFileSync(neighbor,readFileSync('docs/pine/farshore.json'))
 assert.equal(pair().code,'SIDE')
 writeFileSync(neighbor,readFileSync('docs/mesa/farshore.json'))
 assert.deepEqual(pair().sides,[1,-1])
 const shifted=JSON.parse(readFileSync(neighbor))
 shifted.rows[2][3]-=.125
 writeFileSync(neighbor,JSON.stringify(shifted))
 const proposal=pair()
 assert.equal(proposal.code,'GAP')
 assert.equal(proposal.proxyRecheck,'OK')
 assert.equal(proposal.input,2)
 assert.equal(proposal.rowIndex,2)
 assert.deepEqual(JSON.parse(readFileSync(neighbor)),shifted)
 const demo='https://jaduzzside-glitch.github.io/farshore-bridge/mesa/index.html'
 const inline=manifest=>['tools/call',{name:'farshore_check_3d',arguments:{manifest}}]
 const [preview,summary,invalid,oversize,credentials,query,fragment]=invoke([],call(false,demo),inline(json),inline('bad'),inline('가'.repeat(11000)),call(false,'https://me:pass@example.org/'),call(false,demo+'?token=1'),call(false,demo+'#private'))
 assert.match(preview.content[0].text,/mesa\/index.html/)
 assert.deepEqual(summary.structuredContent,report)
 assert.equal(invalid.structuredContent.code,'JSON')
 assert.equal(oversize.structuredContent.code,'LIMIT')
 assert(credentials.isError&&query.isError&&fragment.isError)
 const [ok,duplicate]=run(call(true,demo),call(true))
 const adapter=readFileSync(join(dir,'farshore/connect.mjs'),'utf8')
 assert(adapter.includes(demo)&&adapter.includes("path:'./farshore.json'"))
 console.log('PASS: no-root check, UTF-8 limit, hosted demo and sensitive URL rejection')
 assert(duplicate.isError&&!ok.isError)
 assert.deepEqual(readFileSync(join(dir,'farshore/bridge.mjs')),readFileSync('bridge.mjs'))
 const {connect}=await import(join(dir,'farshore/connect.mjs'))
 assert.equal(typeof connect,'function')
 console.log('PASS MCP: dry run, unsafe URL, install, no overwrite. Install response bytes:',Buffer.byteLength(ok.content[0].text))
}finally{rmSync(dir,{recursive:true,force:true})}
