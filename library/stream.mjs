// MIT · Farshore contributors. Keep a separate instance for each scene.
export function stream({load,attach,release,onError=(e)=>console.error(e)}){
  if(![load,attach,release,onError].every(fn=>typeof fn==='function'))throw new TypeError('Expected four callbacks')
  const active=new Map()
  async function begin(key,slot){
    try{
      const value=await load(key,slot.controller.signal)
      if(active.get(key)!==slot){release(value);return}
      slot.value=value
      slot.ready=true
      attach(key,value)
    }catch(error){
      if(active.get(key)!==slot)return
      active.delete(key)
      if(slot.ready)release(slot.value)
      onError(error,key)
    }
  }
  function update(keys){
    const wanted=new Set(keys)
    for(const [key,slot] of active){
      if(wanted.has(key))continue
      active.delete(key)
      if(slot.ready)release(slot.value)
      else slot.controller.abort()
    }
    for(const key of wanted){
      if(active.has(key))continue
      const slot={controller:new AbortController(),ready:false}
      active.set(key,slot)
      void begin(key,slot)
    }
  }
  return {update,dispose:()=>update([])}
}
