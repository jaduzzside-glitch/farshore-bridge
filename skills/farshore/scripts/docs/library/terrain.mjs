// Adapted from IceCreamYou/THREE.Terrain, generators.js, MIT (terrain.LICENSE).
// Replace globals with a bounded grid and an independent seeded generator.
function diamond(g,n,random) {
    const segments=n, xl=n+1, yl=n+1
    let smoothing=2
    const heightmap=Array.from({length:xl},()=>new Float64Array(xl))
    // Generate heightmap
    for (var l = segments; l >= 2; l /= 2) {
        var half = Math.round(l*0.5),
            whole = Math.round(l),
            x,
            y,
            avg,
            d,
            e;
        smoothing /= 2;
        // square
        for (x = 0; x < segments; x += whole) {
            for (y = 0; y < segments; y += whole) {
                d = random() * smoothing * 2 - smoothing;
                avg = heightmap[x][y] +            // top left
                      heightmap[x+whole][y] +      // top right
                      heightmap[x][y+whole] +      // bottom left
                      heightmap[x+whole][y+whole]; // bottom right
                avg *= 0.25;
                heightmap[x+half][y+half] = avg + d;
            }
        }
        // diamond
        for (x = 0; x < segments; x += half) {
            for (y = (x+half) % l; y < segments; y += l) {
                d = random() * smoothing * 2 - smoothing;
                avg = heightmap[(x-half+segments)%segments][y] + // middle left
                      heightmap[(x+half)%segments][y] +      // middle right
                      heightmap[x][(y+half)%segments] +      // middle top
                      heightmap[x][(y-half+segments)%segments];  // middle bottom
                avg *= 0.25;
                avg += d;
                heightmap[x][y] = avg;
                // top and right edges
                if (x === 0) heightmap[segments][y] = avg;
                if (y === 0) heightmap[x][segments] = avg;
            }
        }
    }

    // Apply heightmap
    for (let i = 0; i < xl; i++) {
        for (let j = 0; j < yl; j++) {
            g[j * xl + i] += heightmap[i][j];
        }
    }

}

export function terrain(T,{size=160,segments=64,seed=42,amplitude=22}={}){
 if(![16,32,64,128,256].includes(segments)||!Number.isInteger(seed)||
    !Number.isFinite(size)||size<=0||!Number.isFinite(amplitude)||amplitude<0)throw Error('Invalid terrain dimensions or seed')
 const n=segments,k=n+1,h=new Float32Array(k*k)
 let state=seed>>>0
 diamond(h,n,()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296))
 const geometry=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2)
 const colors=new Float32Array(3*h.length)
 for(let i=0;i<h.length;i++){
   const u=i%k/n-.5,v=Math.floor(i/k)/n-.5
   const d=Math.hypot(u,v)
   h[i]=amplitude*(h[i]*.5+.41-d*1.14)
   geometry.attributes.position.setY(i,h[i])
   const t=h[i]/(amplitude||1)
   new T.Color(t<-.02?0x277784:t<.04?0xf2c887:t<.25?0x69a677:t<.45?0x316b58:t<.6?0x7c837c:0xfaf6ed).toArray(colors,3*i)
 }
 geometry.setAttribute('color',new T.BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
 // Interpolate exactly on the same diagonal as Three.PlaneGeometry, in local space.
 function heightAt(x,z){
   const u=(x/size+.5)*n,v=(z/size+.5)*n
   if(!(u>=0&&v>=0&&u<=n&&v<=n))return null
   const a=Math.min(n-1,Math.floor(u)),b=Math.min(n-1,Math.floor(v))
   const f=u-a,g=v-b,i=b*k+a
   return f+g<=1?h[i]*(1-f-g)+h[i+1]*f+h[i+k]*g:
     h[i+k+1]*(f+g-1)+h[i+k]*(1-f)+h[i+1]*(1-g)
 }
 return {mesh,heightAt,dispose(){mesh.removeFromParent();geometry.dispose();mesh.material.dispose()}}
}
