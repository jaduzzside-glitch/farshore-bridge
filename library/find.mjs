function similar(a,b){
 if(a.length<5||Math.abs(a.length-b.length)>1||!/^[a-z]+$/.test(a))return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+(a.length>b.length))===b.slice(i+(b.length>a.length))
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
export function find(catalog,query='',offset=0){
 const words=[...new Set(query.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu)||[])]
 const generic=new Set(['an','the','build','make','create','please','how','can','with','for','from','and','to','of','in','game','3d','open','world','게임','만들어','만들어줘','하나'])
 const terms=words.filter(w=>!generic.has(w))
 const world=/오픈[ -]?월드|open[ -]?world/i.test(query)
 const specific=/grid|chunk|stream|terrain|camera|island|청크|지형|카메라|섬|로딩|길찾기|pathfind/i.test(query)
 return Object.entries(catalog).map(([id,r])=>{
   const hay=(id+' '+r.tags+' '+r.en+' '+r.ko).toLowerCase()
   const tokens=hay.split(/[^\p{L}\p{N}]+/u)
   const score=(world&&!specific&&id==="city"?10:world&&id==="chunks"&&/grid|chunk|청크/i.test(query)?8:0)+terms.reduce((n,q)=>n+((q.length===1&&q!=='섬')?0:q===id?(words.length===1?20:8):similar(q,id)?7:tokens.includes(q)?5:q.length>1&&/[가-힣]/.test(q)&&hay.includes(q)?2:tokens.some(t=>t.length>=2&&q.startsWith(t))?1:0),0)
   return {id,score}
 }).filter(v=>!query.trim()||v.score).sort((a,b)=>b.score-a.score).slice(offset).map(v=>v.id)
}
