import {enhanceHint,starterPlan,existingProject,assetQuestion,intent,preference,renderingQuestion,normalizeGoal,taskFocus,starterFor,base} from './goals.mjs'
function similar(a,b){
 if(a.length<5||Math.abs(a.length-b.length)>1||!/^[a-z]+$/.test(a))return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+(a.length>b.length))===b.slice(i+(b.length>a.length))
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
const generic=new Set('an the build make create please how can with for from and to of in game 3d open world a around after my user be me 게임 만들어 만들어줘 하나 같은 실행 해줘'.split(' '))
const cityTerms=/도시|골목|마을|빌딩|고층|시가지|동네|경성|한양|거리[를에]?\s*(?:걷|산책)|\b(?:city|cities|cityscape|town|downtown|streets?|district|village|neighbou?rhood|buildings|skyscrapers|gyeongseong|seoul|ciudad|ville|stadt|cidade)\b/i
const specificTerms=/\b(?:grid|chunks?|streaming|terrain|camera|island|pathfinding|path|cache|debounce)\b|청크|지형|카메라|섬|로딩|길찾기|캐시/i
function weight(q,id,tokens){
 if(q.length===1&&q!=='섬')return 0
 if(q===id)return 9
 if(similar(q,id))return 7
 if(tokens.has(q))return 5
 for(const token of tokens){
   if(token.length<2)continue
   if(/[가-힣]/.test(q)&&q.startsWith(token))return 2
   if(q===token+'s'||q===token+'es')return 2
 }
 return 0
}
export function find(catalog,query='',offset=0){
 const clean=normalizeGoal(query).toLowerCase().normalize('NFC')
 const goal=intent(clean)
 if(goal==='unrelated'||goal==='cross')return []
 if(goal==='repair'&&catalog.quality)return offset?[]:['quality']
 const words=new Set(clean.match(/[\p{L}\p{N}]+/gu)||[])
 const terms=[...words].filter(w=>!generic.has(w))
 const world=/오픈[ -]?월드|\bopen[ -]?world\b|mundo abierto|monde ouvert/i.test(clean)
 const specific=specificTerms.test(clean)
 const city=goal||world||cityTerms.test(clean)||/^(blender|블렌더|glb)$/.test(clean)
 return Object.entries(catalog).map(([id,r])=>{
   const tokens=new Set((id+' '+r.tags+' '+r.en+' '+r.ko).toLowerCase().split(/[^\p{L}\p{N}]+/u))
   let score=terms.reduce((sum,q)=>sum+weight(q,id,tokens),0)
   if(id==='quality'&&preference(clean))score+=city?1:15
   if(id==='city'){
     if(!city)score=0
     else if(!specific)score+=12
     else score=Math.min(score,1)
   }
   if(world&&id==='chunks'&&/grid|chunk|청크/i.test(clean))score+=8
   return {id,score}
 }).filter(v=>!clean||v.score).sort((a,b)=>b.score-a.score).slice(offset).map(v=>v.id)
}

// Shared by the project CLI, portable skill and website. Return data, never execute it.
export function matchSkill(catalog,raw,focus=undefined){
 if(typeof raw!=='string'||raw.length>512)return null
 const q=normalizeGoal(raw)
 const task=focus??taskFocus(q)
 if(['skip','ambiguous'].includes(task))return null
 if(task==='enhance')return {skill:'threejs-mobile-performance',...enhanceHint}
 if(task==='asset')return assetQuestion(q)
 if(task==='clarify')return renderingQuestion(q)
 const result=(skill,guide,mode)=>({skill,...(mode?{mode}:{}),guide:base+'solve/'+guide+'.json'})
 if(task==='glb')return {skill:'blender-threejs-glb',guide:base+'glb/'}
 if(task==='stream')return result('threejs-world-streaming','threejs-world-streaming')
 if(task==='transition')return {...result('farshore','worlds'),scope:'Compare approach and boundary p95ms, over50ms, loadMs and buildMs on the same round trip. Use edge.report() if integrated. Keep resolution unchanged.'}
 if(['pair','align'].includes(task))return result('farshore','worlds')
 if(task==='inspect-renderer')return {...result('threejs-mobile-performance','quality'),scope:'Inspect existing rendering first. No inferred quality change.'}
 if(task==='unknown')return null
 const [id]=find(catalog,q)
 if(id==='quality')return result('threejs-mobile-performance','quality')
 const mode=starterFor(q,id)
 if(mode==='cross')return {...result('farshore','worlds'),...starterPlan(q,mode)}
 if(!mode||existingProject(q))return null
 return {...result('farshore','threejs-game-starter',mode),...starterPlan(q,mode),next:'farshore-start --mode '+mode}
}
