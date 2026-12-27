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

export function seam(T, scene, {url, path='/farshore.json', range=18, preload=range}) {
  if(!Number.isFinite(range)||range<=0||!Number.isFinite(preload)||preload<range)throw RangeError('Expected preload >= range > 0')
  const dest = new URL(url)
  const loopback = u => u.protocol==='http:' && u.hostname==='127.0.0.1'
  if (dest.username || dest.password || (dest.protocol!=='https:' &&
      !(loopback(location) && loopback(dest)))) throw Error('Expected HTTPS')
  const source = new URL(path, dest)
  if (source.origin!==dest.origin || source.protocol!==dest.protocol) throw Error('Unexpected origin')
  let state='idle', model, issue=null, visible=false, loadMs=null, buildMs=null
  const controller = new AbortController()
  async function load() {
    state='loading'
    const started=performance.now()
    try {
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
      if (state==='disposed') return
      const building=performance.now()
      const data=inspectBoundary(bytes.subarray(0,size))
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
      controller.abort()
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
  let previous,phase,previousZ,crossings=0,href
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
    return {state:door.state,crossings,...door.timings,frames}
  }
  const joined=()=>continuous&&door.state==='ready'
  function constrainZ(z){
    return joined()?z:side*Math.max(.05,side*z)
  }
  function resetClock(){previous=undefined}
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
