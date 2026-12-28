import {invalid} from '../library/stdio.mjs'
import {check} from '../skills/blender-threejs-glb/scripts/check.mjs'
const tool={name:'inspect_blender_glb',description:'Inspect a local GLB before Three.js import or mobile optimization. Counts estimated triangles, mesh hotspots, image buffer bytes, external resources and decoder hints. Metadata only. No uploads.',
 annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},
 inputSchema:{type:'object',required:['path'],additionalProperties:false,properties:{path:{type:'string',maxLength:1024,description:'Relative .glb path inside the configured directory, e.g. assets/city.glb'}}}}
export function inspector(root){
 return {tool,async run(args){
  if(!args||Object.keys(args).length!==1||typeof args.path!=='string')throw invalid('Expected one relative path')
  if(!root)throw Error('Configure a project or asset directory to allow GLB inspection.')
  try{return await check(root,args.path)}
  catch{throw Error('Check the relative GLB path and file format. Regular files only, no links. Metadata limit 8 MiB.')}
 }}
}
