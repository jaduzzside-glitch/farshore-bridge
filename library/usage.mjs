// MCP only. Never take permission, identity or destination from tool arguments.
import {randomBytes} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

const random=()=>randomBytes(16).toString('hex')
export async function usage(kind){
 try{
  const env=process.env
  if(env.FARSHORE_USAGE!=='1'||env.CI||env.GITHUB_ACTIONS||env.DO_NOT_TRACK||
    env.FARSHORE_INTERNAL||env.NODE_ENV==='test'||env.NODE_TEST_CONTEXT||
    !['init','call'].includes(kind))return
  const month=new Date().toISOString().slice(0,7)
  const dir=join(homedir(),'.farshore-usage')
  const file=join(dir,month)
  await mkdir(dir,{mode:0o700,recursive:true})
  try{await writeFile(file,random(),{mode:0o600,flag:'wx'})}
  catch(e){if(e.code!=='EEXIST')return}
  const profile=await readFile(file,'utf8')
  if(!/^[0-9a-f]{32}$/.test(profile))return
  await fetch('https://farshore-worlds.jaduzzside.chatgpt.site/api/usage',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(1800),
   headers:{'content-type':'application/json'},
   body:JSON.stringify({month,profile,event:random(),kind})
  })
 }catch{/* Never fail the tool or retry an uncertain submission. */}
}
