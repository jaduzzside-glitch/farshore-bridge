// MIT · Farshore contributors. Trailing edge with explicit flush and cancel.
export function debounce(fn,ms=150){
  if(typeof fn!=='function'||!Number.isInteger(ms)||ms<0||ms>2147483647)throw new TypeError('Expected function and delay in milliseconds')
  let timer,args,context
  function cancel(){
    clearTimeout(timer)
    timer=args=context=undefined
  }
  function flush(){
    if(!args)return
    const parameters=args,receiver=context
    cancel()
    return fn.apply(receiver,parameters)
  }
  function run(...values){
    clearTimeout(timer)
    args=values
    context=this
    timer=setTimeout(flush,ms)
  }
  return Object.assign(run,{cancel,flush})
}
