import {open,realpath,lstat} from 'node:fs/promises'
import {constants} from 'node:fs'
import {resolve,join,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {header,inspect} from './read.mjs'

async function read(file,n,position){
 const bytes=Buffer.alloc(n)
 let i=0
 while(i<n){
   const {bytesRead}=await file.read(bytes,i,n-i,position+i)
   if(!bytesRead)throw Error('Unexpected end of file')
   i+=bytesRead
 }
 return bytes
}
export async function check(root,name){
 if(typeof name!=='string'||name.length>1024||!name.toLowerCase().endsWith('.glb')||isAbsolute(name)||/[:\\\x00-\x1f]/.test(name))throw Error('Use a relative GLB path')
 let path=await realpath(root),stat
 for(const part of name.split('/')){
   if(!part||part==='.'||part==='..')throw Error('Invalid path segment')
   path=join(path,part)
   stat=await lstat(path)
   if(stat.isSymbolicLink())throw Error('Links are not supported')
 }
 if(!stat.isFile()||stat.nlink!==1||await realpath(path)!==path)throw Error('Expected a regular GLB file')
 const f=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW||0))
 try{
   const opened=await f.stat()
   if(opened.ino!==stat.ino||opened.dev!==stat.dev||opened.nlink!==1)throw Error('File changed')
   const n=header(await read(f,20,0),opened.size)
   return inspect(await read(f,n,20),opened.size)
 }finally{await f.close()}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const {dirname,basename}=await import('node:path')
 try{
   const path=resolve(process.argv[2])
   console.log(JSON.stringify(await check(dirname(path),basename(path))))
 }catch{console.error('Cannot inspect file. Provide one regular GLB 2.0 file with JSON up to 8 MiB.');process.exitCode=1}
}
