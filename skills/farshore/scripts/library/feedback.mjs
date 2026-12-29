// Local feedback loop. Inputs are data only. Never read a project or send a report.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,realpathSync,lstatSync,mkdirSync,readdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {inspectPair} from '../docs/bridge.mjs'
import {plan} from '../streaming/plan.mjs'
import {assess,summary,interpretCrossing} from './performance.mjs'
import {base,taskFocus} from './goals.mjs'

const repo='https://github.com/jaduzzside-glitch/farshore-bridge'
const guides={crossing:'worlds',frames:'quality',stream:'threejs-world-streaming',gap:'worlds'}
const methods=['cap-dpr','smooth','batch','lod','preload','custom']
const fail=()=>{throw Error('Invalid feedback. Use learn, compare, validate, suggest or draft with a supported numeric case.')}
function keys(o,list){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!list.includes(k)))fail()
}
function int(n,min,max){
 if(!Number.isSafeInteger(n)||n<min||n>max)fail()
 return n
}
function packed(s){
 // Only aggregate figures survive. Never include a filename, URL, or arbitrary text.
 return [s.drawFps,s.p95ms,s.over50ms,s.intervals,s.ms]
}
function unpack(rows,route){
 if(!Array.isArray(rows)||rows.length!==4)fail()
 const [total,...windows]=rows.map(row=>{
  if(!Array.isArray(row)||row.length!==5)fail()
  const [drawFps,p95ms,over50ms,intervals,ms]=row
  int(intervals,5,5000);int(ms,1,8500);int(over50ms,0,intervals)
  if(![drawFps,p95ms].every(x=>Number.isFinite(x)&&x>0&&x<=1000&&Number(x.toFixed(2))===x))fail()
  if(Math.abs(drawFps*ms/1000-intervals)>1||over50ms*50>=ms||p95ms>ms)fail()
  const tail=intervals-Math.ceil(.95*intervals)
  if((p95ms>50&&over50ms<=tail)||(p95ms<50&&over50ms>tail))fail()
  return {drawFps,p95ms,over50ms,intervals,ms}
 })
 for(const k of ['intervals','over50ms','ms']){
  if(Math.abs(total[k]-windows.reduce((n,x)=>n+x[k],0))>(k==='ms'?2:0))fail()
 }
 if(total.ms<3600||total.ms>4600||windows.some(w=>w.ms<200||w.ms>2200))fail()
 return {...total,route,windows}
}
function pack(s){
 if(!s||!Array.isArray(s.windows)||s.windows.length!==3||s.windows.some(x=>!x))fail()
 return [packed(s),...s.windows.map(packed)]
}
export function fromReport(report,method='custom'){
 const r=report?.checks?.render??report?.performance
 if(!r?.before?.route||r.before.route!==r.after?.route)fail()
 return {topic:'frames',route:r.before.route,method,before:pack(r.before),after:pack(r.after)}
}
function windows(t){
 if(!Array.isArray(t)||t.length!==3)fail()
 for(const w of t)if(!Array.isArray(w)||w.length>1500||w.some(n=>!Number.isFinite(n)||n<=0||n>1000))fail()
 return pack({...summary(t.flat()),windows:t.map(summary)})
}
export function crossingData(input){
 const phase=({count,p95ms,worstMs,over50ms,drawsPerFrame})=>({count,p95ms,worstMs,over50ms,drawsPerFrame})
 const {crossings,loadMs,buildMs,blockedMs}=input
 return {topic:'crossing',crossings,loadMs,buildMs,blockedMs,approach:phase(input.approach),boundary:phase(input.boundary)}
}
function evaluate(input){
 const topic=input?.topic
 let data,result,limit,next
 if(topic==='frames'){
  keys(input,['topic','route','method','before','after'])
  const {route,method}=input
  if(!['idle','walk'].includes(route)||!methods.includes(method))fail()
  const decode=a=>unpack(a?.length===3?windows(a):a,route)
  const before=decode(input.before),after=decode(input.after)
  data={topic,route,method,before:pack(before),after:pack(after)}
  result=assess(before,after)
  limit='Recomputes a decision on reported timings. No independent run or proof of causality.'
  next=result.decision==='improved'?'Repeat the route on another device. Check visual quality.':'Keep the baseline. Separate loading, draw calls and resolution costs.'
 }else if(topic==='stream'){
  keys(input,['topic','stops','radius','tileMiB','budgetMiB'])
  const stops=int(input.stops,2,256),radius=int(input.radius,0,16)
  const tileMiB=int(input.tileMiB,1,4096),budgetMiB=int(input.budgetMiB,1,1048576)
  data={topic,stops,radius,tileMiB,budgetMiB}
  const {requested:r,fits,smaller}=plan({size:1,route:Array.from({length:stops},(_,i)=>[i,0]),radius,tileMiB,budgetMiB})
  result={rebuild:r.rebuildEveryStop,reuse:r.loads,saved:r.rebuildEveryStop-r.loads,residentMiB:r.residentMiB,fits,...(!fits?{maxRadius:smaller?.radius??null}:{})}
  limit='One tile forward per stop. Same square coverage. Counts modelled loads, not runtime speed.'
  next=!fits?'Check the memory budget before changing visibility.':result.saved?'Keep overlapping tiles. Test teleports and cancellation.':'No overlap. Check tile boundaries or short-term caching.'
 }else if(topic==='crossing'){
  data=crossingData(input)
  keys(input,Object.keys(data))
  for(const phase of ['approach','boundary'])keys(input[phase],Object.keys(data[phase]))
  const report=interpretCrossing(data)
  result={lead:report.lead,leads:report.leads}
  next=report.next
  limit='Replays numeric leads only. Confirm causes on a new round trip.'
 }else if(topic==='gap'){
  keys(input,['topic','gapMm'])
  const gapMm=int(input.gapMm,0,1000)
  data={topic,gapMm}
  const check=(z,depth)=>inspectPair(...[[z,depth],[-1,2]].map(([p,d])=>Buffer.from(JSON.stringify({v:1,rows:[[0,0,-.5,p,8,1,d,0]]}))))
  const a=check(1+gapMm/1000,2)
  const b=a.proposed&&check(a.proposed.z,a.proposed.depth)
  result={before:a.ok?'OK':a.code,after:b?(b.ok?'OK':b.code):null}
  limit='Synthetic two-floor static check only. No project geometry or physics.'
  next=b?.ok?'Confirm the gap is unintended. Test walking in both directions.':'Inspect both floor exports and real movement before editing.'
 }else fail()
 const id=createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0,20)
 return {id,data,result,limit,next,guide:base+'solve/'+guides[topic]+'.json'}
}
export function catalog(rows=JSON.parse(readFileSync(new URL('../docs/solve/solutions.json',import.meta.url)))){
 const ids=new Set()
 return rows.map(row=>{
  keys(row,['source','author','issue','data','expected','idea'])
  const {source,author,issue}=row
  if(source==='seed'){if(author!=='Farshore'||issue!==undefined||row.idea!==undefined)fail()}
  else if(source==='reviewed'){
   int(issue,1,100000000)
   if(typeof row.idea!=='string'||row.idea.trim().length<12||row.idea.length>240||/[<>\x00-\x1f]/.test(row.idea))fail()
   if(typeof author!=='string'||!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(author))fail()
  }else fail()
  const c=evaluate(row.data)
  if(ids.has(c.id)||JSON.stringify(row.expected)!==JSON.stringify(c.result))throw Error('Duplicate or changed solution. Review the case.')
  ids.add(c.id)
  return {...c,source,author,...(issue?{idea:row.idea,reference:repo+'/issues/'+issue}:{})}
 })
}
export function replay(record){
 keys(record,['v','id','data'])
 if(record.v!==1||typeof record.id!=='string')fail()
 return feedback({op:'validate',id:record.id,data:record.data})
}
// Explicit CLI storage only. MCP lookups and ordinary previews never read user history.
function archive(save,query=''){
 const dir=join(realpathSync(homedir()),'.farshore-cases')
 if(!existsSync(dir)){
  if(!save)return {total:0,cases:[]}
  mkdirSync(dir,{mode:0o700})
 }
 const stat=lstatSync(dir)
 if(!stat.isDirectory()||realpathSync(dir)!==dir||(process.getuid&&(stat.uid!==process.getuid()||(stat.mode&0o077))))throw Error('Expected a private ~/.farshore-cases directory')
 function read(id){
  const file=join(dir,id+'.json'),s=lstatSync(file)
  if(!s.isFile()||s.nlink!==1||s.size>16384)fail()
  const record=JSON.parse(readFileSync(file,'utf8'))
  if(record.id!==id)fail()
  return replay(record)
 }
 if(save){
  const {id,data}=evaluate(save)
  const path=join(dir,id+'.json')
  if(existsSync(path)){read(id);return {status:'known',id}}
  writeFileSync(path,JSON.stringify({v:1,id,data}),{flag:'wx',mode:0o600})
  return {status:'saved',id,topic:data.topic}
 }
 if(/^[0-9a-f]{20}$/.test(query))return read(query)
 const topic=Object.hasOwn(guides,query)?query:topics[taskFocus(query)]
 const cases=[]
 let total=0,rejected=0
 for(const file of readdirSync(dir).sort()){
  if(!/^[0-9a-f]{20}\.json$/.test(file))continue
  try{
   const {id,data,result}=read(file.slice(0,20))
   if(query&&topic!==data.topic)continue
   total++
   if(cases.length<5)cases.push({id,topic:data.topic,method:data.method,route:data.route,result})
  }catch{rejected++}
 }
 return {total,rejected,cases,scope:'Local numeric replay only. Retest on the target scene.'}
}
export async function cli(args){
 const [op='learn',...rest]=args
 if(op==='recall')return archive(null,rest.join(' '))
 if(op==='learn')return feedback({op,query:rest.join(' ')})
 if(!['save','draft','compare','suggest','validate'].includes(op)||rest.length||process.stdin.isTTY)throw Error('Use farshore feedback learn [topic] or pipe one JSON case into compare, suggest, draft or validate')
 const chunks=[]
 let length=0
 for await(const b of process.stdin){
  if((length+=b.length)>131072)fail()
  chunks.push(b)
 }
 let o
 try{o=JSON.parse(Buffer.concat(chunks))}catch{fail()}
 if(op==='validate')return replay(o)
 const data=o?.intent==='transition'&&o?.crossings===2?crossingData(o):o?.evidence??(o?.checks?.render||o?.performance?fromReport(o,o?.checks?.cap?'cap-dpr':o?.checks?.quality==='smooth'?'smooth':'custom'):o)
 if(op==='save'){if(!data)fail();return archive(data)}
 return feedback({op,data})
}
// Surface only a reference on ordinary requests. Untrusted prose is opt-in.
const topics={quality:'frames',transition:'crossing',tune:'frames','preserve-quality':'frames',stream:'stream',check:'gap',pair:'gap'}
let reviewed
export function withReference(response,rows){
 const topic=topics[response.kind]
 if(!topic||!['preview','needs_input'].includes(response.status))return response
 const match=(rows??(reviewed??=catalog())).find(c=>c.source==='reviewed'&&c.data.topic===topic)
 if(!match)return response
 return {...response,relatedCase:{id:match.id,reference:match.reference,lookup:{goal:'feedback',inputs:{op:'learn',id:match.id}}}}
}
export function feedback(input={}){
 keys(input,['op','query','data','id','offset'])
 const {op='learn',query='',data,id,offset=0}=input
 if(typeof query!=='string'||query.length>512)fail()
 int(offset,0,100000)
 const all=catalog().sort((a,b)=>Number(a.source==='seed')-Number(b.source==='seed'))
 if(op==='learn'){
  if(data!==undefined)fail()
  const topic=Object.hasOwn(guides,query)?query:topics[taskFocus(query)]
  const matches=all.filter(x=>id!==undefined?x.id===id:!query||x.data.topic===topic)
  return {total:matches.length,cases:matches.slice(offset,offset+3),topics:Object.keys(guides)}
 }
 if(!['compare','validate','suggest','draft'].includes(op)||query||offset||(op==='validate'&&typeof id!=='string'))fail()
 const c=evaluate(data)
 if(id!==undefined&&id!==c.id)throw Error('Case ID mismatch')
 const known=all.find(x=>x.id===c.id)
 const out={...c,known:known?.source??null,...(known?.reference?{reference:known.reference}:{})}
 if(op==='suggest'){
  out.alternatives=all.filter(x=>x.data.topic===data.topic&&x.id!==c.id).slice(0,2)
  if(data.topic==='stream'){
   const trials=[data.radius-1,data.radius+1].filter(r=>r>=0&&r<=16)
   out.trials=trials.map(radius=>({radius,...evaluate({...data,radius}).result}))
   out.tradeoff='Different coverage. Verify pop-in before reducing radius.'
  }else if(data.topic==='frames'){
   out.hypothesis=c.result.stallDelta>0?'Capture long frames around loading and shader compilation. Compare cold and warm runs.':
    c.result.decision==='improved'?'Hold resolution fixed and repeat to isolate the quality tradeoff.':
    'Keep resolution fixed and compare draw calls before and after batching repeated geometry.'
  }else if(data.topic==='crossing')out.hypothesis=c.next
  else out.hypothesis=c.result.before==='OK'?'Inspect player capsule and movement step.':'Compare both entry heights and local axes before stretching floor proxies.'
 }
 if(op==='draft'){
  out.draft={prompt:'Explain the change, a counterexample and the smallest public reproduction. '+c.next,title:'[Evidence] '+c.data.topic+' '+c.id,record:JSON.stringify({v:1,id:c.id,data:c.data}),
   form:repo+'/issues/new?template=evidence.yml',search:repo+'/issues?q='+encodeURIComponent('is:issue '+c.id+' in:title'),
   review:'Local only. Review numbers and rights. Search first. Add your idea and reproduction steps manually. Never post without explicit approval.'}
 }
 return out
}
