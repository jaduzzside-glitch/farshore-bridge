// Exact overlap for a fully loaded, square XZ window on an unbounded grid.
export function plan(input){
 if(!input||Object.keys(input).some(k=>!['route','size','radius','tileMiB','budgetMiB'].includes(k)))throw Error('Unknown input')
 const {route,size,radius,tileMiB,budgetMiB}=input
 if(!Array.isArray(route)||!route.length||route.length>4096||
    !Number.isInteger(radius)||radius<0||radius>64||!Number.isFinite(size)||size<=0||
    ![tileMiB,budgetMiB].every(n=>Number.isFinite(n)&&n>=0.000001&&n<=1e9))
  throw Error('Use 1–4096 XZ pairs, positive size, integer radius 0–64, tileMiB and budgetMiB in [0.000001, 1e9]')
 const cells=route.map(point=>{
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error('Expected [x,z] numbers')
  const cell=point.map(x=>Math.floor(x/size))
  if(cell.some(v=>Math.abs(v)>Number.MAX_SAFE_INTEGER-65))throw Error('Coordinate outside supported grid')
  return cell
 })
 function windowAt(r){
  const width=2*r+1,tiles=width*width
  let loads=tiles,peakMove=0
  for(let i=1;i<cells.length;i++){
   const overlap=axis=>Math.max(0,width-Math.abs(cells[i][axis]-cells[i-1][axis]))
   const added=tiles-overlap(0)*overlap(1)
   loads+=added
   peakMove=Math.max(peakMove,added)
  }
  return {radius:r,tiles,loads,peakMove,rebuildEveryStop:cells.length*tiles,residentMiB:tiles*tileMiB}
 }
 let fit=radius
 while(fit>=0&&(2*fit+1)**2*tileMiB>budgetMiB)fit--
 return {requested:windowAt(radius),fits:fit===radius,
   ...(fit<radius?{smaller:fit<0?null:windowAt(fit)}:{}),
   limits:'Uniform resident tiles only. Excludes in-flight loads, shared assets and engine overhead. Fully settled at each stop, no cache beyond window. Verify visibility, FPS and memory on device.'}
}
