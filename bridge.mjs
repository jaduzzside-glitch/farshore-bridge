// MIT License. Copyright 2026 Farshore contributors. See /LICENSE.txt
export function capture(canvas,width=768){
 if(!canvas.width||!canvas.height)throw Error('Render a populated scene first')
 const out=document.createElement('canvas');out.width=Math.min(width,canvas.width);out.height=Math.round(out.width*canvas.height/canvas.width)
 out.getContext('2d').drawImage(canvas,0,0,out.width,out.height)
 return out.toDataURL('image/webp',.78)
}
export function bridge({url,preview,host=document.body,range=80}){
 const dest=new URL(url)
 if(dest.protocol!=='https:'||dest.username||dest.password)throw Error('Expected HTTPS')
 const a=document.createElement('a'),img=new Image(),label=document.createElement('span')
 a.href=dest.href;a.rel='noreferrer';a.style.cssText='display:none;position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3'
 img.referrerPolicy='no-referrer';img.style.cssText='width:100%;height:100%;object-fit:cover;transition:filter .25s,opacity .25s'
 label.style.cssText='position:absolute;left:50%;bottom:12%;transform:translateX(-50%);background:#171721;color:white;padding:12px 20px;border-radius:30px;white-space:nowrap;font:15px system-ui'
 label.textContent='→ '+dest.hostname
 img.onerror=()=>{img.style.visibility='hidden'}
 a.append(img,label);host.append(a)
 function update(distance){
 let t=Math.min(1,Math.max(0,1-distance/range))
 a.style.display=t?'block':'none';if(t&&preview&&!img.src&&new URL(preview).protocol==='https:')img.src=preview
 img.style.opacity=String(.22+.78*t);img.style.filter='blur('+((1-t)*7)+'px)'
 label.style.pointerEvents=t>.85?'auto':'none';label.style.display=t>.85?'block':'none'
 a.tabIndex=t>.85?0:-1
 }
 return {update,dispose:()=>a.remove()}
}
// Three.js: supply your own THREE namespace. Call after moving your camera each frame.
export function horizon(THREE,scene,{preview,width=120,height=50,position=[0,24,-60],yaw=0,range=120}){
 const mat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:0})
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat)
 mesh.position.set(...position);mesh.rotation.y=yaw;scene.add(mesh)
 let started=false,dead=false
 return {mesh,update(distance){
 const t=Math.max(0,Math.min(1,1-distance/range))
 if(t&&!started){started=true;new THREE.TextureLoader().load(preview,tex=>{
 if(dead)return tex.dispose();tex.colorSpace=THREE.SRGBColorSpace;mat.map=tex;mat.needsUpdate=true
 },undefined,()=>{mesh.visible=false})}
 mat.opacity=mat.map?t:0
 },dispose(){dead=true;scene.remove(mesh);mesh.geometry.dispose();mat.map?.dispose();mat.dispose()}}
}

// Each row is [shape, x, y, z, width, height, depth, sRGB]. Y-up, seam at z=0.
function validateRows(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 256) throw Error('Invalid relief size')
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 8 || !row.every(Number.isFinite) ||
        ![0,1,2].includes(row[0]) || row.slice(1,4).some(n => Math.abs(n)>512) ||
        row.slice(4,7).some(n => n<=0 || n>512) ||
        !Number.isInteger(row[7]) || row[7]<0 || row[7]>0xffffff) throw Error('Invalid relief row')
  }
}

export function manifest(rows){
  validateRows(rows)
  const json=JSON.stringify({v:1,rows})
  if(json.length>32768) throw Error("Too large")
  return json
}

export function relief(T, rows) {
  validateRows(rows)
  const group = new T.Group()
  const shapes = [()=>new T.BoxGeometry(), ()=>new T.ConeGeometry(.5,1,8), ()=>new T.CylinderGeometry(.5,.5,1,12)]
  shapes.forEach((create, type) => {
    const items = rows.filter(r=>r[0]===type)
    if (!items.length) return
    const mesh = new T.InstancedMesh(create(), new T.MeshStandardMaterial(), items.length)
    items.forEach(([,x,y,z,w,h,d,color], i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
      mesh.setColorAt(i, new T.Color(color))
    })
    group.add(mesh)
  })
  return group
}

const fixes={
  LIMIT:'Keep the UTF-8 manifest within 32768 bytes. Export fewer nearby meshes.',
  JSON:'Serve UTF-8 JSON instead of a fallback page.',
  VERSION:'Export {v:1,rows:[...]} with edge.publish().',
  COUNT:'Select 1 to 256 public meshes.',
  ROW:'Check [shape,x,y,z,w,h,d,color], shape 0..2, positive sizes and RGB integer.',
  FETCH:'Check network, redirects and anonymous CORS for the requesting origin.',
  HTTP:'Serve farshore.json at the configured path and check HTTP status.',
  TIMEOUT:'Respond within five seconds or use a plain link.',
  RENDER:'Verify the Three.js namespace and scene.'
}
export function inspectBoundary(bytes){
  const fail=(code,extra={})=>({ok:false,code,fix:fixes[code],...extra})
  if(bytes.length>32768)return fail('LIMIT')
  let data
  try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
  catch{return fail('JSON')}
  if(data?.v!==1)return fail('VERSION')
  if(!Array.isArray(data.rows)||!data.rows.length||data.rows.length>256)return fail('COUNT')
  for(const [index,row] of data.rows.entries()){
    try{validateRows([row])}catch{return fail('ROW',{index})}
  }
  return {ok:true,bytes:bytes.length,count:data.rows.length,rows:data.rows}
}

// Share only an in-flight anonymous read. Each gate owns its Three.js objects.
const loadingBoundaries=new Map()
async function readBoundary(source,controller){
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(5000)])
  const res=await fetch(source,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal})
  if (!res.ok) throw {code:'HTTP',status:res.status}
  const reader=res.body.getReader(), bytes=new Uint8Array(32768)
  let size=0
  while (true) {
    const {value,done}=await reader.read()
    if (done) break
    if (size+value.length>bytes.length) { controller.abort(); throw {code:'LIMIT'} }
    bytes.set(value,size)
    size+=value.length
  }
  return bytes.subarray(0,size)
}
function acquireBoundary(source){
  const key=source.href
  let job=loadingBoundaries.get(key)
  if(!job){
    const controller=new AbortController()
    job={users:0,controller}
    loadingBoundaries.set(key,job)
    job.bytes=readBoundary(source,controller).finally(()=>{
      if(loadingBoundaries.get(key)===job)loadingBoundaries.delete(key)
    })
  }
  job.users++
  return {bytes:job.bytes,release(){
    if(--job.users===0&&loadingBoundaries.get(key)===job){
      loadingBoundaries.delete(key)
      job.controller.abort()
    }
  }}
}

export function seam(T, scene, {url, path='/farshore.json', range=18, preload=range}) {
  if(!Number.isFinite(range)||range<=0||!Number.isFinite(preload)||preload<range)throw RangeError('Expected preload >= range > 0')
  const dest = new URL(url)
  const loopback = u => u.protocol==='http:' && u.hostname==='127.0.0.1'
  if (dest.username || dest.password || (dest.protocol!=='https:' &&
      !(loopback(location) && loopback(dest)))) throw Error('Expected HTTPS')
  const source = new URL(path, dest)
  if (source.origin!==dest.origin || source.protocol!==dest.protocol) throw Error('Unexpected origin')
  let state='idle', model, issue=null, visible=false, loadMs=null, buildMs=null
  let request
  async function load() {
    state='loading'
    const started=performance.now()
    try {
      request=acquireBoundary(source)
      const bytes=await request.bytes
      request=null
      if (state==='disposed') return
      const building=performance.now()
      const data=inspectBoundary(bytes)
      if (!data.ok) throw data
      issue={code:'RENDER',fix:fixes.RENDER}
      model=relief(T,data.rows)
      model.visible=visible
      scene.add(model)
      buildMs=performance.now()-building
      loadMs=performance.now()-started
      issue=null
      state='ready'
    } catch(error) {
      request=null
      if (state==='disposed') return
      const code=Object.hasOwn(fixes,error.code)?error.code:error.name==='TimeoutError'?'TIMEOUT':'FETCH'
      issue??={code,fix:fixes[code],status:error.status,index:error.index}
      state='failed'
    }
  }
  return {
    get state(){return state},
    get issue(){return issue},
    get timings(){return {loadMs,buildMs}},
    update(distance){
      visible=distance<range
      if (distance<preload && state==='idle') void load()
      if (model) model.visible=visible
    },
    // Return a link for a deliberate player action. Never navigate from update().
    link(x,yaw){
      if (![x,yaw].every(Number.isFinite)) throw Error('Invalid pose')
      const target=new URL(dest)
      target.hash='fs='+Math.max(-4,Math.min(4,x)).toFixed(2)+','+yaw.toFixed(4)
      return target.href
    },
    dispose(){
      state='disposed'
      request?.release()
      request=null
      model?.removeFromParent()
      model?.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose()})
      model=null
    }
  }
}

export function arrival(hash=location.hash){
  const match=/^#fs=(-?\d{1,2}(?:\.\d{1,2})?),(-?\d{1,3}(?:\.\d{1,4})?)$/.exec(hash)
  return match && Math.abs(+match[1])<=4 ? {x:+match[1],yaw:+match[2]} : null
}

// Export only the caller's selected, public box proxies in seam coordinates.
export function exportEdge(T, objects) {
  const bounds=new T.Box3(), center=new T.Vector3(), size=new T.Vector3()
  return manifest(objects.map(obj=>{
    bounds.setFromObject(obj)
    bounds.getCenter(center)
    bounds.getSize(size)
    return [0,...[...center,...size].map(n=>Number(n.toFixed(3))),obj.material.color.getHex()]
  }))
}

// Standard corridor preset. The caller owns input, scene, rendering and link activation.
export function connect3D(T,scene,camera,anchor,{side,continuous=false,...options}) {
  if (![1,-1].includes(side)) throw Error('Expected side +1 or -1')
  if(continuous&&new URL(options.url).origin!==location.origin)throw Error('Continuous corridors require the same origin')
  const door=seam(T,scene,options)
  const pose=arrival()
  if(pose){
    camera.position.x=pose.x
    camera.position.z=side*.05
    camera.rotation.y=pose.yaw
  }
  anchor.hidden=true
  anchor.rel='noreferrer'
  // Frame intervals from the caller's loop. Retain bounded samples locally.
  const phases={}
  let previous,phase,previousZ,crossings=0,href,waiting,blockedMs=0
  function record(now,z){
    const dt=now-previous
    if(phase&&dt>0&&Number.isFinite(dt)&&!document.hidden){
      const bin=phases[phase]??={samples:[],count:0,over50ms:0,worstMs:0}
      bin.samples[bin.count++%180]=dt
      if(dt>50)bin.over50ms++
      bin.worstMs=Math.max(bin.worstMs,dt)
    }
    previous=document.hidden?undefined:now
    phase=Math.abs(z)<=2?'boundary':door.state==='loading'?'loading':z<0?'neighbor':'approach'
  }
  function report(){
    const frames={}
    for(const [name,bin] of Object.entries(phases)){
      const sorted=bin.samples.slice().sort((a,b)=>a-b)
      frames[name]={count:bin.count,p95ms:+sorted[Math.ceil(sorted.length*.95)-1].toFixed(1),
        worstMs:+bin.worstMs.toFixed(1),over50ms:bin.over50ms}
    }
    return {state:door.state,crossings,blockedMs:Math.round(blockedMs),...door.timings,frames}
  }
  const joined=()=>continuous&&door.state==='ready'
  function constrainZ(z){
    if(continuous&&door.state==='loading'&&side*z<.05)waiting??=performance.now()
    else if(waiting!==undefined){blockedMs+=performance.now()-waiting;waiting=undefined}
    return joined()?z:side*Math.max(.05,side*z)
  }
  function resetClock(){previous=waiting=undefined}
  document.addEventListener('visibilitychange',resetClock)
  function update(now=performance.now()){
    if(door.state==='disposed')return 'disposed'
    const {x,z}=camera.position, yaw=camera.rotation.y
    const local=side*z
    door.update(continuous?Math.max(0,local):Math.abs(z))
    if(joined()&&previousZ!==undefined&&(previousZ<0)!==(local<0))crossings++
    previousZ=local
    record(now,local)
    const hidden=joined()||Math.abs(z)>.6||Math.abs(x)>4||side*Math.cos(yaw)<.3
    if(anchor.hidden!==hidden)anchor.hidden=hidden
    if(!hidden){
      const next=door.link(x,yaw)
      if(href!==next)anchor.href=href=next
    }else if(anchor.hasAttribute('href')){anchor.removeAttribute('href');href=undefined}
    return door.state
  }
  return {update,constrainZ,report,get joined(){return joined()},get issue(){return door.issue},publish:meshes=>exportEdge(T,meshes),dispose(){
    document.removeEventListener('visibilitychange',resetClock)
    anchor.hidden=true
    anchor.removeAttribute('href')
    door.dispose()
  }}
}

// Static proxy geometry only. Require the full demo path on each side of z=0.
// Split at every floor edge so even thin gaps between adjacent tiles are detected.
// Suggest only a bounded extension of a single full-width approach.
// Keep the original failure and verify the proposal against both proxies.
export function inspectPair(...inputs){
 const result=checkPairGeometry(...inputs)
 if(result.code!=='GAP')return result
 const [lo,hi]=result.z
 if(hi-lo>0.25||(lo!==0&&hi!==0))return result
 const i=result.input-1
 const data=JSON.parse(new TextDecoder().decode(inputs[i]))
 const floors=data.rows.filter(([shape,x,y,z,w,h,d])=>
  shape===0&&Math.abs(y+h/2)<=1e-6&&Math.abs(x)<3.6+w/2&&Math.abs(z)<2+d/2)
 if(floors.length!==1)return result
 const row=floors[0],rowIndex=data.rows.indexOf(row)
 const [,x,,z,w,,depth]=row
 if(w/2-Math.abs(x)<3.6)return result
 const edge=z+Math.sign(z)*depth/2
 row[3]=edge/2
 row[6]=Math.abs(edge)
 const candidate=[...inputs]
 candidate[i]=new TextEncoder().encode(JSON.stringify(data))
 if(!checkPairGeometry(...candidate).ok)return result
 return {...result,rowIndex,
  before:{z,depth},proposed:{z:row[3],depth:row[6]},proxyRecheck:'OK',
  next:'Preview only. Verify the gap is unintended, then test scene collisions both ways.'}
}

function checkPairGeometry(first,second){
  const parts=[first,second].map(inspectBoundary)
  const eps=1e-6
  const fail=(input,code,fix,detail={})=>({ok:false,input,code,fix,...detail})
  const sides=[]
  for(const [i,part] of parts.entries()){
    const input=i+1
    if(!part.ok)return {...part,input}
    const floors=[]
    for(const [rowIndex,[shape,x,y,z,w,h,d]] of part.rows.entries()){
      const left=Math.max(-3.6,x-w/2),right=Math.min(3.6,x+w/2)
      const start=z-d/2,end=z+d/2,top=y+h/2
      if(left>=right||end<=-2||start>=2)continue
      if(shape===0&&Math.abs(top)<=eps){
        if(start < -eps&&end > eps)return fail(input,'OVERLAP','Trim the floor to end at z=0.',{rowIndex})
        floors.push({left,right,start,end,rowIndex})
      }else if(top>eps&&y-h/2<2){
        return fail(input,'OBSTRUCTION','Check this proxy bounding box inside the 2-unit headroom. Move obstacles or align elevated floors to y=0.',{rowIndex})
      }
    }
    if(!floors.length)return fail(input,'FLOOR','Include box floor proxies reaching z=0 with top y=0.')
    const side=floors[0].end>eps?1:-1
    const other=floors.find(f=>side===1?f.start < -eps:f.end>eps)
    if(other)return fail(input,'MIXED','Keep the approach floor on one side of z=0.',{rowIndex:other.rowIndex})
    const lo=side===1?0:-2,hi=lo+2
    const cuts=[...new Set([lo,hi,...floors.flatMap(f=>[f.start,f.end]).filter(z=>z>lo&&z<hi)])].sort((a,b)=>a-b)
    floors.sort((a,b)=>a.left-b.left)
    for(let k=1;k<cuts.length;k++){
      const a=cuts[k-1],b=cuts[k]
      if(b-a<=eps)continue
      let x=-3.6
      for(const tile of floors){
        if(tile.start>a+eps||tile.end<b-eps)continue
        if(tile.left>x+eps)break
        x=Math.max(x,tile.right)
      }
      if(x<3.6-eps)return fail(input,'GAP','Fill the missing floor from x toward +3.6 in this z interval.',{x,z:[a,b]})
    }
    sides.push(side)
  }
  if(sides[0]===sides[1])return fail(2,'SIDE','Align the second world on the opposite side of z=0. Check the spawn and heading too.',{expectedSide:-sides[0]})
  return {ok:true,sides,rows:parts.map(p=>p.count),scope:'Static proxies only. x ±3.6, z ±2, y 0..2.',next:'Test collisions and both directions. Check edge.report() for stalls. Keep explicit links across origins.'}
}

// Fit two authored, static zones using doorway markers. Read local transforms
// directly so a dry run never updates the live scene or its matrix caches.
export function alignZones(T,a,b,{mount=false}={}){
  const fail=(code,fix,detail={})=>({ok:false,code,fix,...detail})
  if(typeof mount!=='boolean'||!a?.root?.isObject3D||!b?.root?.isGroup||b.root.parent)
    return fail('ROOT','Use a host Object3D and a detached destination Group.')
  for(let p=a.root;p;p=p.parent)if(p===b.root)return fail('CYCLE','Choose two independent zone roots.')
  const local=o=>o.matrixAutoUpdate?new T.Matrix4().compose(o.position,o.quaternion,o.scale):o.matrix.clone()
  function relative(o,root){
    const m=new T.Matrix4()
    for(let p=o;p!==root;p=p.parent){
      if(!p?.isObject3D||!p.matrixWorldAutoUpdate)return null
      m.premultiply(local(p))
    }
    return m
  }
  function upright(m){
    if(!m||!m.elements.every(Number.isFinite)||m.determinant()<=0)return false
    const [x,y,z]=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(m,i))
    const s=y.length()
    return s>0&&Math.abs(y.y/s-1)<1e-10&&Math.abs(x.length()/s-1)<1e-6&&
      Math.abs(z.length()/s-1)<1e-6&&Math.abs(x.y)+Math.abs(z.y)<s*1e-6&&
      Math.abs(x.dot(z))<s*s*1e-6
  }
  if(!upright(relative(a.root,null))||!upright(relative(b.root,null)))
    return fail('ROOT_TRANSFORM','Use upright roots with positive uniform scale and automatic world matrices.')
  const turn=new T.Matrix4().makeRotationY(Math.PI)
  const frames=[],inputs=[]
  for(const [i,{root,gate,proxies,unitsPerMeter}] of [a,b].entries()){
    const input=i+1
    const frame=relative(gate,root)
    if(!upright(frame))return fail('GATE','Place a Y-up marker under the zone root. Use uniform scale and point +Z inward.',{input})
    if(!Array.isArray(proxies)||!proxies.length||proxies.length>256)
      return fail('COUNT','Select 1 to 256 static box or floor plane proxies.',{input})
    // Express the seam in metres. A scaled marker already encodes units.
    if(unitsPerMeter!==undefined){
      if(!Number.isFinite(unitsPerMeter)||unitsPerMeter<=0||Math.abs(new T.Vector3().setFromMatrixColumn(frame,1).length()-1)>1e-6)
        return fail('UNITS','Use positive unitsPerMeter with an unscaled gate frame. Do not convert twice.',{input})
      frame.multiply(new T.Matrix4().makeScale(unitsPerMeter,unitsPerMeter,unitsPerMeter))
      if(!upright(frame)||!Number.isFinite(frame.determinant()))return fail('UNITS','Check unit range.',{input})
    }
    frames.push(frame)
    const toSeam=frame.clone().invert()
    if(i)toSeam.premultiply(turn)
    const rows=[]
    for(const [rowIndex,obj] of proxies.entries()){
      const detail={input,rowIndex}
      const m=relative(obj,root)
      const g=obj?.geometry,plane=g?.type==='PlaneGeometry'
      if(!m||!obj.isMesh||obj.isInstancedMesh||obj.isSkinnedMesh||(!plane&&g?.type!=='BoxGeometry')||
         !g.attributes.position||g.attributes.position.count>4096)
        return fail('PROXY','Select a static BoxGeometry or horizontal PlaneGeometry in this root.',detail)
      m.premultiply(toSeam)
      // A diagonal floor AABB can conceal a hole. Require axis-aligned proxies.
      const axes=new Set()
      for(let j=0;j<3;j++){
        const axis=new T.Vector3().setFromMatrixColumn(m,j).normalize()
        const aligned=axis.toArray().findIndex(n=>Math.abs(n)>1-1e-12)
        if(aligned<0||axes.has(aligned))return fail('AXES','Align proxy axes with the gate. Use simple collision boxes for diagonal artwork.',detail)
        axes.add(aligned)
      }
      const bounds=new T.Box3().setFromBufferAttribute(g.attributes.position).applyMatrix4(m)
      const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
      if(plane){
        if(size.y>1e-6)return fail('PLANE','Use a horizontal floor plane. Model walls with boxes.',detail)
        size.y=.01
        center.y-=.005
      }
      rows.push([0,...[...center,...size].map(v=>Number(v.toFixed(8))),0])
    }
    inputs.push(new TextEncoder().encode(JSON.stringify({v:1,rows})))
  }
  const report=inspectPair(...inputs)
  if(!report.ok)return report
  if(report.sides[0]!==1)return fail('FACING','Both markers must point +Z into their own zone.')
  // Parent the incoming root through a reversible transform instead of baking
  // coordinates into its meshes, materials, animation tracks or camera.
  const matrix=frames[0].clone().multiply(turn).multiply(frames[1].clone().invert()).multiply(local(b.root).invert())
  const result={ok:true,matrix,rows:report.rows,scope:report.scope}
  if(!mount)return result
  const wrapper=new T.Group()
  wrapper.matrixAutoUpdate=false
  wrapper.matrix.copy(matrix)
  const incoming=b.root,host=a.root
  wrapper.add(incoming)
  host.add(wrapper)
  let active=true
  return {...result,undo(){
    if(!active)return false
    if(incoming.parent!==wrapper||wrapper.parent!==host||wrapper.children.length!==1)return false
    wrapper.remove(incoming)
    host.remove(wrapper)
    active=false
    return true
  }}
}
