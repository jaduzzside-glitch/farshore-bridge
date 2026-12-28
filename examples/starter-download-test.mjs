import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const root=await mkdtemp(join(tmpdir(),'starter-check-'))
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:360,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(9000)
 const kits=JSON.parse(await readFile('docs/solve/threejs-game-starter.json'))
 await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin!=='https://kit.invalid')return route.abort()
  return route.fulfill({path:(url.pathname.startsWith('/play/')?root:'docs')+url.pathname.replace(/\/$/,'/index.html')})
 })
 await page.goto('https://kit.invalid/solve/threejs-game-starter.html')
 await page.waitForFunction(()=>!!document.querySelector('#mode').onchange)
 for(const [key,kit] of Object.entries(kits.modes)){
  assert.equal(await page.getAttribute('#'+key+' [download]','href'),kit.zip)
  await page.selectOption('#mode',key)
  assert.equal(await page.textContent('#command'),kits.alternative.replace('<mode>',key))
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 await page.goto('https://kit.invalid/')
 await page.waitForFunction(()=>!!document.querySelector('#search').oninput)
 for(const [input,mode] of [['네온 밤거리 걸어다니게 만들어줘','night'],['build a playable downtown with skyscrapers','metro'],['도시락 배달 앱 만들어줘',null],['optimize SQL queries',null]]){
  await page.fill('#search',input)
  assert.deepEqual(await page.locator('[data-zip]:visible').evaluateAll(links=>links.map(a=>a.dataset.zip)),mode?[mode]:[],input)
 }
 for(const [mode,kit] of Object.entries(kits.modes)){
  const zip='docs/solve/starter-'+mode+'.zip'
  assert.equal(createHash('sha256').update(await readFile(zip)).digest('hex'),kit.sha256)
  execFileSync('python3',['-m','zipfile','-e',zip,join(root,'play',mode)])
  await page.goto('https://kit.invalid/play/'+mode+'/farshore-world/')
  await page.waitForSelector('canvas')
  if(!['cross','island'].includes(mode))assert.equal(await page.inputValue('#mode'),mode)
  assert.deepEqual(errors,[])
  console.log('PASS ZIP',mode)
 }
}finally{await browser.close();await rm(root,{recursive:true,force:true})}
