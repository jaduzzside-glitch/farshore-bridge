import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(!process.env.LIVE_LIBRARY)await page.route('https://example.invalid/**',route=>{
    const url=new URL(route.request().url())
    return route.fulfill({path:'docs'+url.pathname})
 })
 await page.goto(process.env.LIVE_LIBRARY||'https://example.invalid/library/index.html')
 await page.waitForSelector('#offer[href]',{timeout:15000})
 assert.equal(await page.locator('#title').innerText(),'tide')
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 await page.selectOption('#set',{index:1})
 await page.waitForFunction(()=>document.querySelector('#title').textContent==='highland')
 await page.fill('#seed','33')
 const patch=await page.locator('#offer').getAttribute('href')
 assert.equal(JSON.parse(new URL(patch).searchParams.get('body').split('\n')[3]).seed,33)
 const download=page.waitForEvent('download')
 await page.click('#save')
 assert.equal(JSON.parse(await readFile(await (await download).path(),'utf8')).seed,33)
 await page.fill('#seed','-1')
 assert.equal(await page.locator('#offer').getAttribute('href'),null)
 await page.selectOption('#set',{index:0})
 assert.deepEqual(errors,[])
 if(process.env.CAPTURE)await page.screenshot({path:'../market/library-phone.png'})
 console.log('PASS: mobile WebGL, selection, download, proposal, invalid input')
}finally{await browser.close()}
