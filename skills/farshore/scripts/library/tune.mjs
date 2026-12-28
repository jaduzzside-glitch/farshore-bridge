import {preference,taskFocus} from './goals.mjs'
import {open,lstat,unlink} from 'node:fs/promises'
import {constants} from 'node:fs'
import {join} from 'node:path'
const fields={
 quality:{enum:['auto','smooth','sharp'],description:'smooth for lag, sharp for blurry graphics, auto for both. Adaptive resolution only.'},
 mode:{enum:['walk','metro','night','collect']},
 speed:{type:'number',minimum:1,maximum:12,description:'Meters per second'},
 fov:{type:'number',minimum:40,maximum:100,description:'Vertical degrees'},
 fog:{type:'number',minimum:0,maximum:.08,description:'Fog density'},
 stars:{type:'integer',minimum:1,maximum:5,description:'Collect mode target'}
}
export const tuneTool={
 name:'farshore_tune_3d',
 description:'Fix rendering lag or blurry graphics (렉, 화질) in a generated city. Resume without reading scene code. {} returns settings. For requested edits send revision and set, e.g. {revision:0,set:{mode:"night",speed:8}}. Restore an earlier revision with restore. Reload the local root URL.',
 annotations:{openWorldHint:false,destructiveHint:false},
 inputSchema:{type:'object',additionalProperties:false,properties:{goal:{type:'string',maxLength:512,description:'Optional lag or image quality complaint. Returns a proposed patch only.'},revision:{type:'integer',minimum:0},set:{type:'object',additionalProperties:false,properties:fields},restore:{type:'integer',minimum:0}}}
}
export function initial(mode){
 return {revision:0,quality:'auto',mode,speed:6,fov:68,fog:mode==='night'||mode==='collect'?.033:.022,stars:5}
}
function validate(patch){
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length)throw Error('Expected settings')
 for(const [k,v] of Object.entries(patch)){
   if(!Object.hasOwn(fields,k))throw Error('Unknown field')
   const f=fields[k]
   if(f.enum?!f.enum.includes(v):!Number.isFinite(v)||v<f.minimum||v>f.maximum||(f.type==='integer'&&!Number.isInteger(v)))throw Error('Invalid '+k)
 }
}
export async function tune(root,args={}){
 if(!root)throw Error('Configure the parent of farshore-world')
 if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!['goal','revision','set','restore'].includes(k)))throw Error('Invalid request')
 const change='set' in args||'restore' in args
 if('goal' in args&&(change||typeof args.goal!=='string'||args.goal.length>512))throw Error('Use goal only to preview')
 if(change&&(!Number.isSafeInteger(args.revision)||('set' in args&&'restore' in args)))throw Error('Supply current revision and one edit')
 const dir=join(root,'farshore-world')
 if(!(await lstat(dir)).isDirectory())throw Error('Expected a real project directory')
 const path=join(dir,'farshore-settings.jsonl')
 const stat=await lstat(path)
 if(!stat.isFile()||stat.nlink!==1||stat.size>262144)throw Error('Invalid settings file')
 const lock=path+'.lock'
 let file,guard
 try{
   if(change)guard=await open(lock,'wx')
   file=await open(path,(change?constants.O_RDWR|constants.O_APPEND:constants.O_RDONLY)|(constants.O_NOFOLLOW||0))
   const opened=await file.stat()
   if(opened.ino!==stat.ino||opened.dev!==stat.dev||opened.nlink!==1)throw Error('File changed')
   const text=await file.readFile('utf8')
   if(!text.endsWith('\n'))throw Error('Incomplete settings')
   const history=text.trimEnd().split('\n').map((row,i)=>{
     const value=JSON.parse(row)
     const {revision,...settings}=value
     if(revision!==i||Object.keys(settings).length!==Object.keys(fields).length)throw Error('Invalid settings history')
     validate(settings)
     return value
   })
   const current=history.at(-1)
   if('goal' in args){
     const quality=taskFocus(args.goal)==='quality'?preference(args.goal):null
     return {current,proposal:quality?{revision:current.revision,set:{quality}}:null,check:'Compare fps, p95 ms and buffer size on the same route. If still slow at minimum scale, profile CPU and draw calls.'}
   }
   if(!change)return current
   if(current.revision!==args.revision)return {code:'STALE',current}
   let value
   if('set' in args){validate(args.set);value={...current,...args.set}}
   else{
     if(!Number.isSafeInteger(args.restore)||!history[args.restore])throw Error('Unknown revision')
     value={...history[args.restore]}
   }
   if(Object.keys(fields).every(k=>value[k]===current[k]))return current
   value.revision=current.revision+1
   const row=JSON.stringify(value)+'\n'
   if(opened.size+Buffer.byteLength(row)>262144)throw Error('History full')
   await file.appendFile(row)
   return value
 }finally{
   await file?.close()
   if(guard){await guard.close();await unlink(lock)}
 }
}
