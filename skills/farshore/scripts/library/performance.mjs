// Compare draw-bearing animation intervals, including the time spent waiting
// for the next draw. A smaller backing buffer alone is never a pass.
export function summary(gaps){
 if(!Array.isArray(gaps)||gaps.length<5||gaps.some(x=>!Number.isFinite(x)||x<=0))throw Error('Too few active WebGL frames to measure')
 const sorted=[...gaps].sort((a,b)=>a-b)
 const ms=gaps.reduce((a,b)=>a+b,0)
 return {drawFps:+(1000*gaps.length/ms).toFixed(2),p95ms:+sorted[Math.ceil(.95*gaps.length)-1].toFixed(2),over50ms:gaps.filter(x=>x>50).length,intervals:gaps.length,ms:Math.round(ms)}
}
export function assess(before,after){
 const a=before.windows,b=after.windows
 if(!before.route||before.route!==after.route||a?.length!==3||b?.length!==3)throw Error('Missing or mismatched benchmark')
 const votes=a.filter((x,i)=>b[i].drawFps>=x.drawFps*1.10||b[i].p95ms<=x.p95ms*.85).length
 const fpsChange=100*(after.drawFps/before.drawFps-1)
 const p95Change=100*(after.p95ms/before.p95ms-1)
 const regression=after.over50ms>before.over50ms||fpsChange< -3||p95Change>5
 const improved=!regression&&votes>=2&&(fpsChange>=10||p95Change<=-15)
 return {decision:regression?'regressed':improved?'improved':'inconclusive',votes,drawFpsChangePct:+fpsChange.toFixed(1),p95ChangePct:+p95Change.toFixed(1),stallDelta:after.over50ms-before.over50ms}
}
