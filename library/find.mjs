export function find(catalog,query='',offset=0){
 const words=[...new Set(query.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu)||[])]
 return Object.entries(catalog).map(([id,r])=>{
   const hay=(id+' '+r.tags+' '+r.en+' '+r.ko).toLowerCase()
   const tokens=hay.split(/[^\p{L}\p{N}]+/u)
   const score=words.reduce((n,q)=>n+(q===id?12:tokens.includes(q)?5:q.length>1&&hay.includes(q)?2:tokens.some(t=>t.length>=2&&q.startsWith(t))?1:0),0)
   return {id,score}
 }).filter(v=>!words.length||v.score).sort((a,b)=>b.score-a.score).slice(offset).map(v=>v.id)
}
