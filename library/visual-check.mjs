// Sample the visible WebGL surface before movement. Decode in a separate,
// offline page so neither the image nor the reference reaches project code.
export async function snapshot(page){
 const clip=await page.evaluate(()=>window.__farshoreSample(true)?.clip)
 if(!clip||clip.width<32||clip.height<32)throw Error('Canvas outside viewport or too small')
 const png=await page.screenshot({clip,scale:'css',type:'png'})
 const decoder=await page.context().browser().newPage()
 try{
  const pixels=await decoder.evaluate(async data=>{
   const image=new Image()
   image.src='data:image/png;base64,'+data
   await image.decode()
   const canvas=new OffscreenCanvas(image.width,image.height)
   const ctx=canvas.getContext('2d')
   ctx.drawImage(image,0,0)
   return Array.from(ctx.getImageData(0,0,image.width,image.height).data)
  },png.toString('base64'))
  return {clip,pixels:Uint8Array.from(pixels)}
 }finally{await decoder.close()}
}

export function visualDelta(a,b){
 if(JSON.stringify(a.clip)!==JSON.stringify(b.clip)||a.pixels.length!==b.pixels.length)throw Error('Visible canvas moved')
 const stride=a.clip.width*4
 let error=0,changed=0,oldEdges=0,newEdges=0,oldEnergy=0,newEnergy=0
 for(let i=0;i<a.pixels.length;i+=4){
  let delta=0
  for(let c=i;c<i+3;c++){
   delta+=Math.abs(a.pixels[c]-b.pixels[c])
   for(const offset of [4,stride]){
    if(offset===4?i%stride===0:i<stride)continue
    const x=Math.abs(a.pixels[c]-a.pixels[c-offset]),y=Math.abs(b.pixels[c]-b.pixels[c-offset])
    oldEdges+=x;newEdges+=y
    oldEnergy+=x*x;newEnergy+=y*y
   }
  }
  error+=delta/3
  if(delta>96)changed++
 }
 const count=a.pixels.length/4
 const mae=error/count,ratio=oldEdges?newEdges/oldEdges:0
 const pass=oldEdges/count>=1&&mae<=6&&changed/count<=.04&&ratio>=.85&&ratio<=1.2
 return {pass,contrastRatio:oldEnergy?+(newEnergy/oldEnergy).toFixed(3):null,meanRgbError:+mae.toFixed(2),changedPct:+(100*changed/count).toFixed(2),edgeRatio:+ratio.toFixed(3)}
}
