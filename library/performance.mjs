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

// Read only numeric observations. A correlation is a lead, never a root cause.
export function interpretCrossing({approach:a,boundary:b,loadMs,buildMs,blockedMs,crossings}){
 const valid=n=>Number.isFinite(n)&&n>=0
 if(crossings!==2||![loadMs,buildMs].every(valid)||(blockedMs!==null&&!valid(blockedMs))||buildMs>loadMs)throw Error('Incomplete crossing timings')
 for(const phase of [a,b]){
  if(!phase||!['count','p95ms','worstMs','over50ms','drawsPerFrame'].every(k=>valid(phase[k]))||
     !Number.isSafeInteger(phase.count)||!Number.isSafeInteger(phase.over50ms)||phase.count<5||phase.p95ms<=0||!phase.drawsPerFrame||phase.p95ms>phase.worstMs||phase.over50ms>phase.count)throw Error('Insufficient crossing samples')
 }
 const slow=b.p95ms>Math.max(24,a.p95ms*1.25)||b.over50ms/b.count>a.over50ms/a.count+.02
 const leads=[]
 if(blockedMs>=50)leads.push('loading')
 if(buildMs>=50)leads.push('build')
 if(slow&&b.drawsPerFrame>=a.drawsPerFrame*1.5&&b.drawsPerFrame-a.drawsPerFrame>=4)leads.push('draws')
 const guidance={
  loading:'Compare cold and warm entry. Check preload distance and overlapping requests.',
  build:'Profile boundary parsing and mesh construction on the main thread.',
  draws:'Inspect extra batches and repeated meshes near the gate. Compare a batched run.',
  unknown:'Trace shader compilation, physics and asset work on the same route.',
  clear:'Keep settings. Repeat on the affected device before editing.'
 }
 const lead=leads[0]??(slow||b.worstMs>50?'unknown':'clear')
 return {status:'diagnosed',intent:'transition',crossings,approach:a,boundary:b,loadMs:+loadMs.toFixed(1),buildMs:+buildMs.toFixed(1),blockedMs,lead,leads,
  next:guidance[lead],scope:'Local W/S loop. Frame intervals, visible WebGL draws and time waiting near the gate. No edits. Confirm causes separately.'}
}
