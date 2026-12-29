// Only the numeric record is processed. Never print, interpolate or execute issue text.
import {readFileSync} from 'node:fs'
import {replay} from '../library/feedback.mjs'
try{
 const {issue}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
 const body=issue.body.replaceAll('\r','')
 const parts=body.split(/^### Replay JSON *$/m)
 if(parts.length!==2)throw Error()
 const text=parts[1].split(/^### /m)[0].trim()
 if(text.length>4096||text.includes('\n'))throw Error()
 const record=JSON.parse(text)
 const {id,data,result,known}=replay(record)
 if(!issue.title.startsWith('[Evidence] ')||!issue.title.includes(id))throw Error()
 console.log(JSON.stringify({id,topic:data.topic,result,known,review:'Arithmetic only. Check attribution, rights and independent reproduction manually.'}))
}catch{
 console.error('Expected one valid Replay JSON line and its case ID in the [Evidence] title.')
 process.exitCode=1
}
