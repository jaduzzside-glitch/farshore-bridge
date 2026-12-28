// Stage only the standalone planner.
import {copyFile,mkdir} from 'node:fs/promises'
import {dirname,join} from 'node:path'
const out=process.argv[2]
if(!out)throw Error('Choose an unused output folder')
await mkdir(out)
for(const source of ['streaming/manifest.json','streaming/mcp.mjs','streaming/plan.mjs','library/stdio.mjs','streaming/tool.mjs','LICENSE.txt']){
 const dest=join(out,source==='streaming/manifest.json'?'manifest.json':source)
 await mkdir(dirname(dest),{recursive:true})
 await copyFile(source,dest)
}
