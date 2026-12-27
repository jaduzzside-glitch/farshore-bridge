import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import * as T from 'three'
import {arrival,manifest,exportEdge} from '../../bridge.mjs'
import {start} from './server.mjs'
assert.throws(()=>manifest([[1,0,0,0,-1,1,1,1]]))
assert.equal(arrival('#fs=99,0'),null)
const box=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
assert.deepEqual(JSON.parse(exportEdge(T,[box])).rows,[[0,0,0,0,1,1,1,16777215]])
const {urls:[a,b],faults,close}=await start()
let browser
try {
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:720,height:440}})
 page.setDefaultTimeout(12000)
 const errors=[],requests=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err)})
 page.on('request',r=>requests.push(r.url()))
 const state=s=>page.locator('body[data-state="'+s+'"]').waitFor()
 const walk=async()=>{
   await page.keyboard.down('w')
   await page.locator('a').waitFor()
   await page.keyboard.up('w')
 }
 await page.goto(a)
 await state('idle')
 assert(!requests.some(u=>u.startsWith(b)))
 await page.keyboard.down('d')
 await page.waitForTimeout(350)
 await page.keyboard.up('d')
 const response=page.waitForResponse(b+'/farshore.json')
 await walk()
 await state('ready')
 assert.deepEqual(requests.filter(u=>u.startsWith(b)),[b+'/farshore.json'])
 const preview=await response
 if(process.env.FARSHORE_SCREENSHOT)await page.screenshot({path:"crossing.png"})
 const shot=await page.evaluate(()=>window.snapshot())
 assert(shot.startsWith('data:image/webp')&&shot.length>1000)
 console.log('Neighbor requests: 1, JSON bytes:',(await preview.body()).length,'WebP bytes:',Buffer.from(shot.split(',')[1],'base64').length)
 const href=await page.locator('a').getAttribute('href')
 assert(arrival(new URL(href).hash).x>0)
 await page.locator('a').click()
 await page.waitForURL(href)
 await state('ready')
 await page.keyboard.down('q')
 await page.locator('a').waitFor()
 await page.keyboard.up('q')
 assert.equal(arrival(new URL(await page.locator('a').getAttribute('href')).hash).x,arrival(new URL(href).hash).x)
 await page.keyboard.press('Enter')
 await page.waitForURL(a+'/**')
 await state('ready')
 await page.goBack()
 await state('ready')
 assert.equal(page.url(),href)
 await page.setViewportSize({width:390,height:800})
 for(const [fault,code] of [['cors','FETCH'],['missing','HTTP'],['version','VERSION']]){
   faults.set(-1,fault)
   await page.goto(a+'/#fs=1,0')
   await state('failed')
   assert.equal(await page.locator('body').getAttribute('data-issue'),code)
   await page.locator('a').click()
   await page.waitForURL(b+'/**')
   await state('ready')
   faults.delete(-1)
 }
 assert.deepEqual(errors,[])
 console.log('PASS: 3D round trip, pose, back, CORS and missing preview fallback')
}finally{await browser?.close();close()}
