import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:390,height:844}})
 const requests=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>requests.push(r.url()))
 if(!process.env.GLB_URL)await page.route('https://example.invalid/**',route=>route.fulfill({path:'docs'+new URL(route.request().url()).pathname}))
 await page.goto(process.env.GLB_URL||'https://example.invalid/glb/index.html')
 await page.click('#sample')
 await page.waitForSelector('#summary strong',{timeout:10000})
 assert.equal(JSON.parse(await page.textContent('#report')).triangles,45324)
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 const pos=requests.length
 await page.setInputFiles('#file',{name:'invalid.glb',mimeType:'model/gltf-binary',buffer:Buffer.alloc(20)})
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Check GLB'),null,{timeout:5000})
 await page.setInputFiles('#file','docs/city/metro.glb')
 await page.waitForSelector('#summary strong',{timeout:5000})
 assert.equal(JSON.parse(await page.textContent('#report')).triangles,45324)
 assert.deepEqual(requests.slice(pos),[])
 assert.deepEqual(errors,[])
 console.log('PASS mobile GLB sample, invalid input, local inspection without network requests')
}finally{await browser.close()}
