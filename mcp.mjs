#!/usr/bin/env node
import {serve} from './library/stdio.mjs'
import {usage} from './library/usage.mjs'
import {selectTools} from './library/toolset.mjs'
import {readFileSync} from 'node:fs'
import {realpath} from 'node:fs/promises'
const cli=process.argv[2]==='--goal'
const project=cli?process.cwd():process.argv[2]||process.env.FARSHORE_PROJECT
const root=project?await realpath(project):null
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url)))
const entries=selectTools(root,process.env.FARSHORE_TOOLS)
if(cli){
 try{
  const router=entries.find(e=>e.tool.name==='farshore_library')
  if(!router)throw Error('Routing disabled by FARSHORE_TOOLS')
  if(process.argv.length<4||process.argv.length>5)throw Error('Use --goal "short task" and optional JSON inputs')
  const inputs=process.argv[4]?JSON.parse(process.argv[4]):{}
  console.log(JSON.stringify(await router.run({goal:process.argv[3],inputs})))
 }catch(e){console.error(e.message);process.exitCode=1}
}else await serve({name:'farshore',version},entries,usage)
