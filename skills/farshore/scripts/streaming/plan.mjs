// Exact overlap for fully loaded square XZ windows on an unbounded grid.
export function plan(input){
 const {route,...options}=input??{}
 if(!Array.isArray(route)||!route.length||route.length>4096)throw Error('Use 1–4096 XZ pairs')
 const tracker=trackRoute(options)
 for(const point of route){
  if(!Array.isArray(point)||point.length!==2)throw Error('Expected [x,z] numbers')
  tracker.push(point[0],point[1])
 }
 return tracker.report()
}

// Keep only the last cell and counters. Each report is an independent snapshot.
export function trackRoute(options){
 if(!options||Object.keys(options).some(k=>!['size','radius','tileMiB','budgetMiB'].includes(k)))throw Error('Unknown input')
 const {size,radius,tileMiB,budgetMiB}=options
 if(!Number.isInteger(radius)||radius<0||radius>64||!Number.isFinite(size)||size<=0||
    ![tileMiB,budgetMiB].every(n=>Number.isFinite(n)&&n>=0.000001&&n<=1e9))
  throw Error('Use positive size, integer radius 0–64, tileMiB and budgetMiB in [0.000001, 1e9]')
 let stops=0,lastX,lastZ
 function windowAt(r){
  const width=2*r+1,tiles=width*width
  let loads=tiles,peakMove=0
  return {
   move(dx,dz){
    const added=tiles-Math.max(0,width-dx)*Math.max(0,width-dz)
    loads+=added
    peakMove=Math.max(peakMove,added)
   },
   snapshot:()=>({radius:r,tiles,loads,peakMove,rebuildEveryStop:stops*tiles,residentMiB:tiles*tileMiB})
  }
 }
 let fit=radius
 while(fit>=0&&(2*fit+1)**2*tileMiB>budgetMiB)fit--
 const requested=windowAt(radius)
 const smaller=fit>=0&&fit<radius?windowAt(fit):null
 return {
  push(x,z){
   if(!Number.isFinite(x)||!Number.isFinite(z))throw Error('Expected [x,z] numbers')
   const cx=Math.floor(x/size),cz=Math.floor(z/size)
   if(Math.max(Math.abs(cx),Math.abs(cz))>Number.MAX_SAFE_INTEGER-65)throw Error('Coordinate outside supported grid')
   if(stops&&(cx!==lastX||cz!==lastZ)){
    const dx=Math.abs(cx-lastX),dz=Math.abs(cz-lastZ)
    requested.move(dx,dz)
    smaller?.move(dx,dz)
   }
   lastX=cx
   lastZ=cz
   stops++
  },
  report(){
   if(!stops)throw Error('Expected at least one position')
   return {requested:requested.snapshot(),fits:fit===radius,
    ...(fit<radius?{smaller:smaller?.snapshot()??null}:{}),
    limits:'Uniform resident tiles only. Excludes in-flight loads, shared assets and engine overhead. Fully settled at each stop, no cache beyond window. Verify visibility, FPS and memory on device.'}
  }
 }
}
