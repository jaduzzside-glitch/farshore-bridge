import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {terrain} from './terrain.mjs'
import {manifest} from '../../bridge.mjs'

export async function start(port=0){
  const servers=[], urls=[], faults=new Map()
  try {
    for(const side of [1,-1]){
      const data=terrain(side)
      const routes=new Map([
        ['/',['text/html; charset=utf-8','./world.html']],
        ['/library/world-runtime.mjs',['text/javascript','../../library/world-runtime.mjs']],
        ['/library/world-memory.mjs',['text/javascript','../../library/world-memory.mjs']],
        ['/bridge.mjs',['text/javascript','../../bridge.mjs']],
        ['/three.module.js',['text/javascript','../../node_modules/three/build/three.module.js']],
        ['/three.core.js',['text/javascript','../../node_modules/three/build/three.core.js']]
      ].map(([key,[mime,file]])=>[key,[mime,readFileSync(new URL(file,import.meta.url))]]))
      const boundary=manifest(data)
      const server=createServer((req,res)=>{
        const neighbor=urls[side===1?1:0]
        res.setHeader('Referrer-Policy','no-referrer')
        if(req.url==='/farshore.json'){
          const fault=faults.get(side)
          if(fault!=='cors')res.setHeader('Access-Control-Allow-Origin',neighbor)
          if(fault==='missing'){res.writeHead(404);return res.end()}
          if(fault==='version')return res.end('{}')
          res.setHeader('Content-Type','application/json')
          return res.end(boundary)
        }
        if(req.url==='/local.json'){
          res.setHeader('Content-Type','application/json')
          return res.end(JSON.stringify({side,data,neighbor}))
        }
        const item=routes.get(req.url.split('?')[0])
        if(!item){res.writeHead(404);return res.end()}
        res.setHeader('Content-Type',item[0])
        res.end(item[1])
      })
      server.listen(port?port+servers.length:0,'127.0.0.1')
      await once(server,'listening')
      servers.push(server)
      urls.push('http://127.0.0.1:'+server.address().port)
    }
    return {urls,faults,close:()=>servers.forEach(s=>{s.close();s.closeAllConnections()})}
  } catch(e){servers.forEach(s=>s.close());throw e}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log((await start(4381)).urls)
