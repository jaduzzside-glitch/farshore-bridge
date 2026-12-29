// Read-only routing. Inputs are data, never function names, shell commands or permissions.
import {localFocus} from './context.mjs'
import {worldPreview,starterPlan,existingProject,assetQuestion,normalizeGoal,renderingQuestion,unsupported,pageTask,preference} from './goals.mjs'
const streamKeys=['route','size','radius','tileMiB','budgetMiB']
const allowed=['path','url','example',...streamKeys]
const skip=reason=>({status:'skip',reason})
const ask=question=>({status:'clarify',question})
export async function route(root,args,entries){
 if(!args||typeof args.goal!=='string'||args.goal.length>512||Object.keys(args).some(k=>!['goal','inputs'].includes(k)))throw Error('Use goal and optional inputs only')
 const goal=normalizeGoal(args.goal)
 const inputs=args.inputs??{}
 if(args.goal==='feedback'){
  if(!entries.has('library'))return {status:'disabled',selection:'library'}
  return (await import('./feedback.mjs')).feedback(inputs)
 }
 if(!args.goal.trim()||typeof inputs!=='object'||Array.isArray(inputs)||Object.keys(inputs).some(k=>!allowed.includes(k)))throw Error('Expected a short goal and read-only inputs')
 const korean=/[가-힣]/.test(goal)
 const clarify=()=>ask(korean?'어떤 3D 장면이나 개발 문제인가요? 새로 만들지 기존 작업을 고칠지도 알려주세요.':'Which scene or development task? Build a new one or fix an existing project?')
 if(!goal)return clarify()
 let focus=localFocus(root,goal)
 if(focus==='world:ask'||focus==='world:direct')return worldPreview(focus,goal)
 if(Object.hasOwn(inputs,'example')){
  if(inputs.example!==true||Object.keys(inputs).length!==1)throw Error('Use inputs.example=true alone')
  if(!entries.has('library'))return {status:'disabled',selection:'library'}
  const task=worldPreview(focus,goal)
  if(!task)return skip('Examples require a supported world task.')
  const {worldExample}=await import('./world-examples.mjs')
  return {status:'preview',kind:task.id,tool:'farshore_library',result:{...worldExample(task.api),verify:task.verify}}
 }
 if(focus==='asset'){
  if(typeof inputs.path!=='string'||!/\.glb$/i.test(inputs.path))return assetQuestion(goal)
  focus='glb'
 }
 if(focus==='skip')return skip(unsupported(goal)||'Outside the supported task scope.')
 if(focus==='clarify')return renderingQuestion(goal)
 if(focus==='ambiguous')return clarify()
 if(focus==='preserve-quality')return {status:'preview',kind:'quality',tool:'farshore_library',result:{id:'quality',skill:'threejs-mobile-performance',next:'Keep resolution unchanged. Profile draw calls, frame gaps and loading.'}}
 if(focus==='inspect-renderer')return {status:'preview',kind:'quality',tool:'farshore_library',result:{id:'quality',skill:'threejs-mobile-performance',next:'Inspect the existing Three.js renderer and measure blur and frame intervals before choosing a change.'}}
 const entry=id=>entries.get(id)
 const blocked=id=>({status:'disabled',selection:id})
 const selected=async(id,params,kind)=>{
  if(!entry(id))return blocked(id)
  const result=await entry(id).run(params)
  return {status:'preview',kind,tool:entry(id).tool.name,result}
 }
 const need=(id,required,kind)=>entry(id)?{status:'needs_input',kind,tool:entry(id).tool.name,required}:blocked(id)
 if(focus==='glb'){
  if(!root||!inputs.path)return need('glb',[...(!root?['project directory']:[]),...(!inputs.path?['inputs.path (relative .glb)']:[])],'glb')
  return selected('glb',{path:inputs.path},'glb')
 }
 if(focus==='stream'){
  const missing=streamKeys.filter(k=>!Object.hasOwn(inputs,k))
  if(missing.length){
   const info=need('stream',missing.map(k=>'inputs.'+k),'stream')
   if(info.status==='disabled')return info
   return {...info,next:'Confirm independent XZ tiles. Supply [x,z] stops, tile width, radius, resident MiB per tile and tile budget.',guide:'https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-world-streaming.json'}
  }
  return selected('stream',Object.fromEntries(streamKeys.map(k=>[k,inputs[k]])),'stream')
 }
 if(focus==='pair'){
  if(!root)return need('check',['project with public/farshore.json and public/neighbor.json'],'check')
  return selected('check',{pair:true},'check')
 }
 const pick=await entry('library').run({action:'pick',query:goal})
 if(focus==='enhance')return {status:'preview',kind:'quality',tool:'farshore_library',result:pick}
 if(focus==='transition'||focus==='align')return {status:'preview',kind:focus,tool:'farshore_library',result:pick}
 if(pick.mode==='cross'&&inputs.url)return selected('connect',{url:inputs.url,install:false},'connect')
 if(pick.id==='quality'&&root&&entry('tune')&&!pageTask(goal)&&preference(goal)){
  try{return await selected('tune',{goal},'tune')}
  catch(error){if(error.code!=='ENOENT')throw error}
 }
 if(pick.mode){
  if(existingProject(goal)){
   if(pick.mode==='cross')return entry('connect')?{status:'preview',kind:'connect',tool:'farshore_library',result:starterPlan(goal,'cross')}:blocked('connect')
   return ask(korean?'기존 프로젝트에서 무엇을 바꾸고 싶으세요?':'What should change in your existing project?')
  }
  // The city pick already contains a complete read-only decision. Avoid
  // loading the generator and classifying the same goal a second time.
  if(pick.reuse){
   if(!entry('start'))return blocked('start')
   const {mode,reuse,missing,preserve,verification}=pick
   return {status:'preview',kind:mode,tool:entry('start').tool.name,
    result:{mode,created:false,reuse,missing,preserve,verification,
     next:missing.length?'Use the walking base only if the custom work fits.':'Preview the starter before authorized creation.'}}
  }
  return selected('start',{goal,mode:pick.mode,create:false},pick.mode)
 }
 if(!pick.id)return clarify()
 return {status:'preview',kind:pick.id,tool:'farshore_library',result:pick}
}
