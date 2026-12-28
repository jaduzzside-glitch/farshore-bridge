import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {start} from '../start.mjs'
import {starters,base} from '../library/goals.mjs'
import assert from 'node:assert/strict'

// Build exactly the same editable tree as the CLI. Compare inflated contents
// across zlib versions and use the committed archive for the published digest.
export async function bundles(check){
 const entries={}
 for(const [mode,[en,ko,path]] of Object.entries(starters)){
  const root=await mkdtemp(join(tmpdir(),'farshore-zip-'))
  try{
   const plan=await start(root,{goal:mode,mode,create:true})
   assert.equal(plan.created,true)
   const file='solve/starter-'+mode+'.zip'
   execFileSync('python3',['-c',`
import sys,zipfile
from pathlib import Path
root,target,check=sys.argv[1:]
files={p.relative_to(root).as_posix():p.read_bytes() for p in sorted(Path(root).rglob('*')) if p.is_file()}
if check=='write':
 with zipfile.ZipFile(target,'w') as z:
  for name,data in files.items():
   z.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(target) as z:
 assert z.namelist()==list(files)
 assert all(z.read(name)==data for name,data in files.items())
`,root,'docs/'+file,check?'check':'write'])
   const bytes=await readFile('docs/'+file)
   entries[mode]={en,ko,preview:base+path,zip:base+file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),edit:plan.edit,scope:plan.scope}
  }finally{await rm(root,{recursive:true,force:true})}
 }
 return entries
}
