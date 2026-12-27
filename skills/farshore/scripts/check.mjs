#!/usr/bin/env node
import {readFile,lstat} from 'node:fs/promises'
import {inspectBoundary,inspectPair} from './docs/bridge.mjs'

// No directory crawling, telemetry, game execution or persistence.
const files=process.argv.slice(2)
if(files[0]==='--pair'){
  if(files.length!==3)throw Error('Expected --pair first.json second.json')
  const inputs=[]
  for(const file of files.slice(1)){
    try{
      const info=await lstat(file)
      if(!info.isFile())throw Error()
      inputs.push(info.size>32768?{length:info.size}:await readFile(file))
    }catch{
      console.log(JSON.stringify({ok:false,input:inputs.length+1,code:'FILE',fix:'Use a readable regular file.'}))
      process.exitCode=1
      break
    }
  }
  if(inputs.length===2){
    const report=inspectPair(...inputs)
    console.log(JSON.stringify(report))
    if(!report.ok)process.exitCode=1
  }
}else{
if(!files.length)files.push('public/farshore.json')
const groups=new Map()
let passed=0,bytes=0
for(const [index,file] of files.entries()){
  let result
  try{
    const info=await lstat(file)
    if(!info.isFile())throw Error('Not a file')
    result=inspectBoundary(info.size>32768?{length:info.size}:await readFile(file))
  }catch{result={code:'FILE',fix:'Check the local path and read permissions.'}}
  if(result.ok){passed++;bytes+=result.bytes;continue}
  const {code,fix}=result
  if(!groups.has(code))groups.set(code,{code,fix,count:0,firstInput:index+1,rowIndex:result.index})
  groups.get(code).count++
}
const issues=[...groups.values()].sort((a,b)=>b.count-a.count)
console.log(JSON.stringify({checked:files.length,passed,validBytes:bytes,issues}))
if(issues.length)process.exitCode=1
}
