import {parse} from 'acorn'
import {parse as html} from 'parse5'
import {basename,dirname} from 'node:path'
import {inspectPair} from '../bridge.mjs'
import {quality} from './quality.mjs'
import {chooseSkill} from './index.mjs'
import {localFocus} from './context.mjs'
import {taskFocus,preference} from './goals.mjs'
import {tune} from './tune.mjs'
import {inspector} from '../glb/tool.mjs'
import {readdirSync,lstatSync,readFileSync,realpathSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'

export const hash=text=>createHash('sha256').update(text).digest('hex')
export function read(root,file){
 if(!file||file.split(/[\\/]/).some(x=>!x||x.startsWith('.')||x.includes(':')))throw Error('Invalid relative file')
 const path=resolve(root,file),s=lstatSync(path)
 if(!s.isFile()||s.nlink!==1||realpathSync(path)!==path||s.size>1048576)throw Error('Unsafe or oversized file: '+file)
 const buf=readFileSync(path),text=buf.toString()
 if(!buf.equals(Buffer.from(text)))throw Error('Expected UTF-8')
 return text
}
function inventory(root){
 const files=[],queue=['']
 let entries=0
 while(queue.length){
  const dir=queue.shift()
  for(const e of readdirSync(join(root,dir),{withFileTypes:true})){
   if(++entries>12000)throw Error('Scan limit reached. Run in a smaller directory.')
   if(e.name.startsWith('.')||e.name.includes('\\'))continue
   const file=dir?dir+'/'+e.name:e.name
   if(e.isDirectory()&&!/^(node_modules|vendor|dist|build|coverage|target|out|tests?|examples|fixtures|__tests__)$/.test(e.name)&&file.split('/').length<=4)queue.push(file)
   if(e.isFile()&&/\.(?:m?js|html|glb)$|(?:^|\/)(?:farshore|neighbor)\.json$|farshore-settings\.jsonl$/.test(file))files.push(file)
  }
 }
 return files.sort()
}
function nodes(tree){
 const out=[],stack=[tree]
 while(stack.length){
  const n=stack.pop()
  if(!n?.type)continue
  out.push(n)
  for(const child of Object.values(n)){
   if(Array.isArray(child)){for(const item of child)stack.push(item)}
   else if(child?.type)stack.push(child)
  }
 }
 return out
}
const parseModule=text=>parse(text,{ecmaVersion:'latest',sourceType:'module'})
function source(file,raw){
 if(!file.endsWith('.html'))return {text:raw,replace:s=>s}
 const stack=[html(raw,{sourceCodeLocationInfo:true})],locations=[]
 while(stack.length){
  const node=stack.pop()
  if(node.tagName==='script'&&!node.attrs.some(a=>a.name==='src')&&node.attrs.some(a=>a.name==='type'&&a.value==='module')){
   const loc=node.sourceCodeLocation
   if(loc?.endTag&&raw.slice(loc.startTag.endOffset,loc.endTag.startOffset).includes('setPixelRatio'))locations.push(loc)
  }
  for(const child of node.childNodes||[])stack.push(child)
 }
 if(locations.length!==1)throw Error('Expected one inline renderer')
 const [{startTag,endTag}]=locations,start=startTag.endOffset,end=endTag.startOffset
 return {text:raw.slice(start,end),replace:s=>raw.slice(0,start)+s+raw.slice(end)}
}
function renderer(text,profile,enhance){
 const tree=parseModule(text),all=nodes(tree)
 const names=new Set()
 for(const stmt of tree.body){
  if(stmt.type!=='ImportDeclaration'||!/^three(?:\/build\/three\.module\.js)?$|^(?:\.\.?\/)+three\.module\.js$/.test(stmt.source.value))continue
  for(const spec of stmt.specifiers){
   if(spec.type==='ImportNamespaceSpecifier')names.add(spec.local.name+'.WebGLRenderer')
   if(spec.imported?.name==='WebGLRenderer')names.add(spec.local.name)
  }
 }
 const src=n=>text.slice(n.start,n.end)
 const renderers=tree.body.filter(n=>n.type==='VariableDeclaration'&&n.kind==='const')
  .flatMap(n=>n.declarations).filter(d=>d.id.type==='Identifier'&&d.init?.type==='NewExpression'&&names.has(src(d.init.callee)))
 if(renderers.length!==1)return null
 if(enhance){
  const init=renderers[0].init
  if(init.arguments.length||!src(init).endsWith('()'))return {status:'explicit-or-managed-options'}
  const after=text.slice(0,init.end-1)+'{antialias:true}'+text.slice(init.end-1)
  parseModule(after)
  return {after,details:{to:'antialias',tradeoff:'Multisampling can increase GPU and memory use.'}}
 }
 const id=renderers[0].id.name
 const objects=new Set(all.filter(n=>n.type==='MemberExpression').map(n=>n.object))
 const calls=all.filter(n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&src(n.callee)===id+'.setPixelRatio')
 if(!calls.length)return null
 if(calls.length>32)return {status:'many renderer changes'}
 // Drawing loops commonly call Math.sin. Reject local bindings and assignments.
 const mathCalls=new Set(all.filter(n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&!n.callee.computed).map(n=>n.callee.object))
 const args=calls.map(n=>n.arguments[0])
 if(calls.some(n=>n.arguments.length!==1)||args.some(a=>!['window.devicePixelRatio','globalThis.devicePixelRatio','devicePixelRatio'].includes(src(a)))||
    all.some(n=>n.type==='Identifier'&&n.name==='Math'&&!mathCalls.has(n))||
    all.some(n=>n.type==='Identifier'&&n.name===id&&n!==renderers[0].id&&
      !objects.has(n)))return {status:'managed-or-ambiguous'}
 // Use the existing quality policy's density ceiling, independent of canvas size.
 const cap=quality({profile,width:1,height:1,dpr:4})(0).ratio
 let after=text
 for(const a of args.sort((a,b)=>b.start-a.start))after=after.slice(0,a.start)+'Math.min('+src(a)+', '+cap+')'+after.slice(a.end)
 parseModule(after)
 return {after,details:{cap,calls:args.length,tradeoff:'Lower sharpness above cap. FPS unmeasured.'}}
}
export async function analyze(root,{goal='',file='',enhance=false}={}){
 const initial=goal?localFocus(root,goal):'all'
 // Avoid even walking the project for a new starter or a tool-only request.
 if(initial.startsWith('world:')||['skip','ambiguous','other','stream','page'].includes(initial)){
  return {intent:initial,findings:[],actions:[],match:chooseSkill(goal,initial)}
 }
 const files=inventory(root),seen=new Set(files),findings=[],actions=[]
 const add=(kind,path,before,after,details,inputs=[path])=>{
  const action={kind,path,details,inputs:inputs.map(f=>[f,hash(read(root,f))]),before:hash(before),after:hash(after)}
  actions.push({action,text:after})
 }
 const pairs=[]
 for(const f of files.filter(f=>/(^|\/)farshore\.json$/.test(f))){
  const b=f.replace(/farshore\.json$/,'neighbor.json')
  if(seen.has(b))pairs.push([f,b])
 }
 const worlds=files.filter(f=>/(^|\/)farshore\.json$/.test(f))
 if(!pairs.length&&worlds.length===2)pairs.push(worlds)
 let intent=initial==='unknown'?taskFocus(goal,{pair:pairs.length===1||!!file&&pairs.some(p=>p.includes(file))}):initial
 if(intent==='asset'&&files.some(f=>(!file||file===f)&&/\.glb$/i.test(f)))intent='glb'
 const profile=intent==='quality'?preference(goal):null
 const scanPair=['all','pair','align','transition'].includes(intent)
 const scanRenderer=['all','quality','clarify','inspect-renderer','preserve-quality'].includes(intent)
 for(const pair of scanPair?pairs:[]){
  if(file&&!pair.includes(file))continue
  const inputs=pair.map(f=>read(root,f)),result=inspectPair(...inputs.map(t=>Buffer.from(t)))
  findings.push({pair,status:result.ok?'OK':result.code,fix:result.fix})
  if(!result.proposed||!['all','pair'].includes(intent))continue
  const i=result.input-1,original=inputs[i],data=JSON.parse(original)
  const row=data.rows[result.rowIndex]
  row[3]=result.proposed.z;row[6]=result.proposed.depth
  const next=JSON.stringify(data)+(original.endsWith('\n')?'\n':'')
  if(!inspectPair(...inputs.map((t,j)=>Buffer.from(i===j?next:t))).ok)continue
  add('close-static-gap',pair[i],original,next,{row:result.rowIndex,from:result.before,to:result.proposed,scope:'Static proxy only. Confirm the gap is unintended.'},pair)
 }
 const settings=(basename(root)==='farshore-world'?'':'farshore-world/')+'farshore-settings.jsonl'
 if(!enhance&&scanRenderer&&seen.has(settings)&&(!file||file===settings)){
  const current=await tune(basename(root)==='farshore-world'?dirname(root):root)
  findings.push({path:settings,quality:current.quality,revision:current.revision,hint:profile?undefined:'farshore plan --goal lag | blurry'})
  if(profile&&profile!==current.quality){
   const before=read(root,settings),next={...current,quality:profile,revision:current.revision+1}
   const after=before+JSON.stringify(next)+'\n'
   if(Buffer.byteLength(after)<=262144)add('city-quality',settings,before,after,{from:current.quality,to:profile})
  }
 }
 let bytes=0,models=0
 for(const f of files){
  if(file&&f!==file)continue
  if(/\.glb$/i.test(f)){
   if(!['all','glb'].includes(intent))continue
   if(++models>5)continue
   try{
    const {triangles,meshes,external,...detail}=await inspector(root).run({path:f})
    findings.push({path:f,triangles,meshes,external,...(intent==='glb'?detail:{}),mode:'report-only'})
   }catch{findings.push({path:f,status:'GLB inspection failed'})}
  }
  if(!scanRenderer)continue
  if(!/\.(?:m?js|html)$/.test(f)||/\.min\.js$|three\.(core|module)\.js$/.test(f))continue
  const size=lstatSync(join(root,f)).size
  if(size>1048576||(bytes+=size)>16777216){findings.push({path:f,status:'scan budget exceeded'});continue}
  const text=read(root,f)
  if((!enhance&&!text.includes('setPixelRatio'))||!text.includes('WebGLRenderer'))continue
  let match
  try{
   const script=source(f,text)
   match=renderer(script.text,profile||'auto',enhance)
   if(match?.after)match.after=script.replace(match.after)
  }catch{findings.push({path:f,status:'unsupported syntax'});continue}
  if(!match)continue
  if(!match.after){findings.push({path:f,status:match?.status||'unsupported renderer'});continue}
  if(enhance){
   add('antialias',f,text,match.after,match.details)
   continue
  }
  findings.push({path:f,status:'uncapped-dpr'})
  if(['all','quality'].includes(intent)&&profile!=='sharp')add('cap-dpr',f,text,match.after,match.details)
 }
 if(models>5)findings.push({skippedGLBs:models-5})
 if(intent==='clarify'&&findings.some(f=>f.quality||['uncapped-dpr','managed-or-ambiguous'].includes(f.status)))intent=taskFocus(goal,{renderer:true})
 const match=goal?chooseSkill(goal,intent):undefined
 return {intent,findings,actions,match,selection:{file,enhance,goal:profile?({auto:'lag blurry',sharp:'blurry',smooth:'lag'})[profile]:intent==='pair'?'check map floor gap':''}}
}
export async function verify(root,a){
 const raw=read(root,a.path)
 if(hash(raw)!==a.after)throw Error('Changed since apply. No overwrite.')
 if(a.kind==='close-static-gap'){
  const parts=a.inputs.map(([f])=>Buffer.from(read(root,f)))
  const check=inspectPair(...parts),reverse=inspectPair(...parts.reverse())
  if(!check.ok||!reverse.ok)throw Error('Static crossing invalid')
  return {staticPair:'both orders OK',physics:'unmeasured'}
 }
 if(a.kind==='city-quality'){
  const result=await tune(basename(root)==='farshore-world'?dirname(root):root)
  if(result.quality!==a.details.to)throw Error('Quality mismatch')
  return {quality:result.quality,revision:result.revision,fps:'unmeasured'}
 }
 const {text}=source(a.path,raw)
 if(a.kind==='antialias'){
  parseModule(text)
  if(!text.includes('({antialias:true})'))throw Error('Missing antialias option')
  return {syntax:'OK',antialias:'requested'}
 }
 const {cap,calls}=a.details
 const matches=nodes(parseModule(text)).filter(n=>n.type==='CallExpression'&&text.slice(n.callee.start,n.callee.end).endsWith('.setPixelRatio')&&n.arguments[0]?.type==='CallExpression'&&text.slice(n.arguments[0].start,n.arguments[0].end).startsWith('Math.min(')&&n.arguments[0].arguments[1]?.value===cap)
 if(matches.length<calls)throw Error('DPR cap missing')
 return {syntax:'OK',cap,calls,estimatedPixelFractionAtDpr3:+((cap/3)**2).toFixed(4),fps:'unmeasured'}
}
