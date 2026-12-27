// MIT. Call once per visible frame with elapsed milliseconds, before rendering.
// Recreate on viewport, display density or preference changes.
const profiles={
 smooth:{budget:1000000,cap:1.15,floor:.55,target:60},
 auto:{budget:2500000,cap:1.75,floor:.65,target:60},
 sharp:{budget:4200000,cap:2.25,floor:.85,target:40}
}
export function quality({profile='auto',width=1280,height=720,dpr=1}={}){
 if(!Object.hasOwn(profiles,profile)||![width,height,dpr].every(n=>Number.isFinite(n)&&n>0&&n<=65536))throw new RangeError('Invalid rendering profile or viewport')
 const {budget,cap,floor,target}=profiles[profile]
 const max=Math.min(cap,Math.sqrt(budget/(width*height)),profile==='sharp'?Math.max(1.5,dpr):dpr)
 const min=Math.min(max,floor)
 let ratio=max,fast=0,slow=0,total=0,samples=[],hold=0
 let report={profile,ratio,target,fps:null,p95:null}
 return function sample(ms){
   if(!Number.isFinite(ms)||ms<=0||ms>1000){
     samples=[];total=fast=slow=0
     return report
   }
   samples.push(ms);total+=ms
   if(total<500||samples.length<4)return report
   const fps=1000*samples.length/total
   const p95=samples.sort((a,b)=>a-b)[Math.ceil(samples.length*.95)-1]
   const bad=fps<target*.86||p95>1800/target
   slow=bad?slow+1:0
   fast=!bad&&fps>=target*.96&&p95<1250/target?fast+1:0
   if(hold)hold--
   if(slow>=2&&ratio>min){
     ratio=Math.max(min,ratio*.8)
     slow=0;hold=8
   }else if(!hold&&fast>=6&&ratio<max){
     ratio=Math.min(max,ratio+.08)
     fast=0
   }
   report={profile,ratio,target,fps:Math.round(fps),p95:Math.round(p95*10)/10,
     checkOtherCosts:bad&&ratio===min}
   samples=[];total=0
   return report
 }
}
