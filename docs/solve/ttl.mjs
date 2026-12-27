// MIT · Farshore contributors. Lazy expiry; no background timers.
export function ttl(clock=Date.now){
  const entries=new Map()
  function fresh(key,now){
    const entry=entries.get(key)
    if(entry&&now>=entry.until){entries.delete(key);return}
    return entry
  }
  return {
    set(key,value,ms){
      if(!Number.isFinite(ms)||ms<0)throw new RangeError('Expected nonnegative milliseconds')
      entries.set(key,{value,until:clock()+ms})
    },
    get(key){return fresh(key,clock())?.value},
    has(key){return !!fresh(key,clock())},
    prune(){
      const before=entries.size,now=clock()
      for(const key of entries.keys())fresh(key,now)
      return before-entries.size
    },
    remove:key=>entries.delete(key),
    clear:()=>entries.clear()
  }
}
