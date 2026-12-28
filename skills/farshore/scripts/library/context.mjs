// Only fixed paths under an explicitly configured project are inspected.
import {lstatSync,realpathSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {taskFocus} from './goals.mjs'
export function localFocus(root,goal){
 const focus=taskFocus(goal)
 if(!root||!['unknown','clarify'].includes(focus))return focus
 const base=realpathSync(root)
 function regular(path,max){
  try{
   const full=join(base,path)
   if(realpathSync(full)!==full)return false
   const stat=lstatSync(full)
   return stat.isFile()&&stat.nlink===1&&stat.size<=max
  }catch{return false}
 }
 if(focus==='unknown'){
  const pair=regular('public/farshore.json',32768)&&regular('public/neighbor.json',32768)
  return taskFocus(goal,{pair})
 }
 let renderer=regular('farshore-world/farshore-settings.jsonl',262144)
 if(!renderer&&regular('package.json',131072)){
  try{
   const pkg=JSON.parse(readFileSync(join(base,'package.json'),'utf8'))
   renderer=[pkg.dependencies,pkg.devDependencies].some(deps=>typeof deps?.three==='string')
  }catch{/* Invalid metadata is not a positive signal. */}
 }
 return taskFocus(goal,{renderer})
}
