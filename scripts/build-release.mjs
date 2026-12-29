// Generate every desktop distribution from one npm pack allowlist.
// Run from the repository root after npm test. Output must be a fresh directory.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {join,resolve,dirname} from 'node:path'
import assert from 'node:assert/strict'
const json=file=>JSON.parse(readFileSync(file,'utf8'))
const save=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n')
const {name,version}=json('package.json')
const registry=json('server.json')
assert.equal(registry.version,version)
assert.equal(json('plugin.json').version,version)
const out=resolve(process.argv[2])
const tmp=join(out,'temp'),bundle=join(tmp,'bundle'),archive=join(out,'farshore.mcpb')
mkdirSync(out)
mkdirSync(bundle,{recursive:true})
const run=(cmd,args,opts={})=>execFileSync(cmd,args,{encoding:'utf8',...opts})
// The standalone skill has its own compressed engine. Installed distributions
// already carry these files, so delegate to their main entry point instead.
const stage=join(tmp,'package')
const pack=['pack','--ignore-scripts','--cache',join(tmp,'cache')]
const [{files}]=JSON.parse(run('npm',[...pack,'--dry-run','--json']))
const skill='skills/farshore/scripts/'
for(const {path} of files){
 if(path.startsWith(skill+'docs/')&&path.endsWith('.gz')){
  const asset=path.slice(skill.length,-3)
  assert(files.some(f=>f.path===asset),'Missing shared asset '+asset)
  continue
 }
 const dest=join(stage,path)
 mkdirSync(dirname(dest),{recursive:true})
 copyFileSync(path,dest)
}
const entry=join(stage,skill,'start.mjs')
assert(existsSync(entry))
writeFileSync(entry,`import {runStartCli} from '../../../start.mjs'
export {start,buildTool} from '../../../start.mjs'
await runStartCli(import.meta.url)
`)
run('npm',[...pack,'--silent','--pack-destination',out],{cwd:stage})
run('tar',['-xzf',join(out,name+'-'+version+'.tgz'),'--strip-components=1','-C',bundle])
run(process.execPath,['examples/portable-test.mjs'],{
 env:{...process.env,FARSHORE_SKILL:join(bundle,'skills/farshore')},stdio:'inherit'
})
run('python3',['scripts/market-bundles.py',out])
const request=JSON.stringify({id:1,jsonrpc:'2.0',method:'tools/list'})+'\n'
const list=JSON.parse(run(process.execPath,[join(bundle,'mcp.mjs')],{input:request,env:{...process.env,FARSHORE_TOOLS:'',FARSHORE_PROJECT:'',FARSHORE_INTERNAL:'1'}})).result.tools
const tools=list.map(({name,description})=>({name,description}))
save(join(bundle,'manifest.json'),{...json('scripts/mcpb-template.json'),version,description:registry.description,tools})
copyFileSync('.claude-plugin/icon.png',join(bundle,'icon.png'))
run(process.env.MCPB_BIN||'mcpb',['pack',bundle,archive])
run('unzip',['-q',archive,'-d',join(tmp,'unpacked')])
for(const folder of ['bundle','Claude','Antigravity','OpenAI','Gemini','unpacked']){
 run(process.execPath,['examples/unified-test.mjs',join(tmp,folder)],{stdio:'inherit'})
}
const sha256=createHash('sha256').update(readFileSync(archive)).digest('hex')
registry.packages[0].fileSha256=sha256
save('server.json',registry)
run(process.execPath,['scripts/discover.mjs'])
console.log('Verified MCPB',sha256)
