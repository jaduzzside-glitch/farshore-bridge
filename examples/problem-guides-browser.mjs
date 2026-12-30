import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const base=JSON.parse(readFileSync('docs/start.json')).base
const {entries}=JSON.parse(readFileSync('docs/solve/problems.json'))
const browser=await chromium.launch()
try{
 const page=await browser.newPage({locale:'en-US'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const local=route=>{
  const url=route.request().url()
  if(!url.startsWith(base))return route.abort()
  return route.fulfill({path:'docs/'+url.slice(base.length).replace(/\/$/,'/index.html')})
 }
 const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:780}})
 if(!process.env.LIVE_PROBLEMS)for(const tab of [page,plain])await tab.route('**/*',local)
 const hub=base+'solve/'
 assert((await plain.goto(hub)).ok())
 assert.equal(await plain.locator('link[rel=canonical]').getAttribute('href'),hub)
 assert.equal(await plain.locator('.guides a:visible').count(),12)
 assert.equal(await plain.locator('#modules a').count(),13)
 assert((await plain.locator('h1').textContent()).includes('Three.js'))
 await plain.close()
 await page.setViewportSize({width:360,height:780})
 await page.goto(hub)
 await page.waitForFunction(()=>!!document.querySelector('#q').oninput)
 assert.equal(await page.locator('.guides a:visible').count(),6)
 for(const e of entries)for(const lang of ['en','ko']){
  await page.fill('#q',e.decision[lang].failure)
  const card=page.locator('.guides a:visible')
  assert.equal(await card.getAttribute('href'),e.page)
  assert((await card.innerText()).includes(e.decision.en.skip))
  assert.equal(await card.locator('code').innerText(),e.fromCheckout)
 }
 await page.fill('#q','I got the quest reward twice')
 assert.equal(await page.locator('.guides a:visible').getAttribute('href'),base+'solve/duplicate-quest-rewards.html')
 await page.click('#language')
 assert.equal(await page.locator('.guides a:visible').getAttribute('href'),base+'solve/duplicate-quest-rewards.ko.html')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.fill('#q','')
 assert.equal(await page.locator('#items button').count(),13)
 console.log('PASS static guide links, canonical, mobile symptom search, language and reset')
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
