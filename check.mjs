#!/usr/bin/env node
import {readFile,lstat} from 'node:fs/promises'
import {inspectBoundary} from './bridge.mjs'

// No directory crawling, telemetry, game execution or persistence.
const files=process.argv.slice(2)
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
