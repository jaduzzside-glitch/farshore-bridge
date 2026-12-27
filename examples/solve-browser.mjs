import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(!process.env.LIVE_SOLVE)await page.route('https://sample.invalid/**',route=>route.fulfill({path:'docs'+new URL(route.request().url()).pathname}))
 await page.goto(process.env.LIVE_SOLVE||'https://sample.invalid/solve/index.html')
 await page.waitForSelector('#items button')
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 for(const [query,value] of [['중복 요청','실제 실행 1'],['pool','[6,2,4]'],['lru','undefined'],['chunks','진입 5'],['latest','→ B']]){
  await page.fill('#q',query)
  await page.click('#run')
  await page.waitForFunction(text=>document.querySelector('#output').textContent.includes(text),value,{timeout:5000})
 }
 await page.fill('#q','')
 await page.click('#language')
 await page.setViewportSize({width:1280,height:810})
 assert.equal(await page.locator('#items button').count(),7)
 if(process.env.CAPTURE)await page.screenshot({path:'../market/solve.png'})
 assert.deepEqual(errors,[])
 console.log('PASS: 5 interactive examples, Korean search, English UI and mobile width')
}finally{await browser.close()}
