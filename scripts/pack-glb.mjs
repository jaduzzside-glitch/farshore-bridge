// Stage only reviewed GLB files. Keep the browser samples and game MCP out of the bundle.
import {copyFile,mkdir} from 'node:fs/promises'
import {dirname,join} from 'node:path'
const out=process.argv[2]
if(!out)throw Error('Choose an unused output folder')
await mkdir(out)
for(const source of ['glb/manifest.json','glb/mcp.mjs','library/stdio.mjs','glb/tool.mjs','LICENSE.txt','skills/blender-threejs-glb/scripts/check.mjs','skills/blender-threejs-glb/scripts/read.mjs']){
 const dest=join(out,source==='glb/manifest.json'?'manifest.json':source)
 await mkdir(dirname(dest),{recursive:true})
 await copyFile(source,dest)
}
