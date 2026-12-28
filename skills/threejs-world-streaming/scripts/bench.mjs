import {worldStream} from './world-stream.mjs'
// Equal cost synthetic cells, with each stop fully settled. No GPU timing.
export async function benchmark(){
 const live=new Set(),baseline=new Set()
 let rebuild=0
 for(let i=0;i<20;i++){
   baseline.clear()
   for(let x=i-1;x<=i+1;x++)for(let z=-1;z<=1;z++){baseline.add(x+','+z);rebuild++}
 }
 let loads=0,releases=0,peak=0,active=0,concurrent=0
 const s=worldStream({
   async load(cell){loads++;concurrent=Math.max(concurrent,++active);await Promise.resolve();active--;return cell.key},
   attach(cell,value){live.add(value);peak=Math.max(peak,live.size)},
   release(value){live.delete(value);releases++}
 })
 for(let i=0;i<20;i++){
   s.update(i*64,0)
   for(let n=0;n<100&&(s.stats().active||s.stats().queued);n++)await Promise.resolve()
   if(live.size!==9||!live.has(i+',0'))throw Error('Window incomplete')
 }
 if([...baseline].some(key=>!live.has(key)))throw Error('Different final window')
 s.dispose()
 const result={fixture:'41x41 grid, 20 consecutive stops, radius 1',preloadAll:41*41,rebuildEveryStop:rebuild,loads,peak,concurrent,releases,remaining:live.size}
 if(loads!==66||peak!==9||concurrent!==2||releases!==loads||live.size)throw Error('Unexpected counters')
 return result
}
if(typeof process!=='undefined'&&process.versions?.node)console.log(JSON.stringify(await benchmark()))
