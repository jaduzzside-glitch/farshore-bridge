export function validate(list){
 if(!Array.isArray(list)||!list.length||list.length>1000)throw Error('Expected 1–1000 presets')
 const ids=new Set(),variants=new Set()
 for(const item of list){
  if(!item||Object.keys(item).sort().join()!=='amplitude,author,id,pitch,seed')throw Error('Expected id, author, seed, amplitude, pitch only')
  const {id,author,seed,amplitude,pitch}=item
  if(typeof id!=='string'||!/^[a-z][a-z0-9-]{1,31}$/.test(id)||typeof author!=='string'||!/^[a-zA-Z0-9-]{1,39}$/.test(author))throw Error('Invalid id or author')
  if(![seed,amplitude,pitch].every(Number.isInteger)||seed<0||seed>2147483647||amplitude<5||amplitude>65||pitch<12||pitch>75)throw Error('Invalid preset parameters')
  const key=seed+':'+amplitude
  if(ids.has(id)||variants.has(key))throw Error('Duplicate preset id or terrain')
  ids.add(id);variants.add(key)
 }
 return list
}
