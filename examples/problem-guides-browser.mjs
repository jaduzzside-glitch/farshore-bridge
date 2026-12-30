import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const base=JSON.parse(readFileSync('docs/start.json')).base
const {entries}=JSON.parse(readFileSync('docs/solve/problems.json'))
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(!process.env.LIVE_PROBLEMS)await page.route('**/*',route=>{
  const url=route.request().url()
  if(!url.startsWith(base))return route.abort()
  return route.fulfill({path:'docs/'+url.slice(base.length)})
 })
 for(const e of entries)for(const url of [e.page,e.korean]){
  await page.setViewportSize({width:url===e.page?1280:360,height:820})
  assert((await page.goto(url)).ok())
  await page.locator('#run').click({timeout:5000})
  assert.equal(await page.locator('#status').getAttribute('data-pass'),'true',url)
  await page.locator('details summary').last().click()
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),url)
 }
 assert.deepEqual(errors,[])
 console.log('PASS 12 local runs in Chromium, desktop and mobile')
}finally{await browser.close()}
