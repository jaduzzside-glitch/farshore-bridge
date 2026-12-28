import {board} from './community-board.mjs'
import {streamGuide} from './stream-guide.mjs'
import {worldGuide} from './world-guide.mjs'
import {starters} from '../library/goals.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const base='https://jaduzzside-glitch.github.io/farshore-bridge/'
const repo='https://github.com/jaduzzside-glitch/farshore-bridge'
const rows=Object.entries(JSON.parse(read('docs/solve/catalog.json')))
function emit(file,content){
 if(process.argv.includes('--check'))assert(read('docs/'+file).equals(Buffer.from(content)),'Stale '+file)
 else write('docs/'+file,content)
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function page(path,title,description,body){
 const root=path.includes('/')?'../':'./'
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Farshore</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${base+path}"><link rel="alternate" type="application/json" href="${root}solve/${path==='community.html'?'tasks.json':path?path.split('/')[1].replace('.html','.json'):'index.json'}">
<link rel="stylesheet" href="${root}discover.css">
<header><a class="brand" href="${root}">◢ Farshore</a><nav><a href="${root}pine/index.html">월드 연결 · Walk across</a><a href="${root}library/">Island editor</a><a href="${repo}">GitHub ↗</a></nav></header>
<main>${body}</main><footer><a href="${repo}/blob/main/INSTALL.md">Codex · Claude Code · Gemini · Antigravity</a><a href="${root}solve/index.json">AI index</a><a href="${root}community.html">Contribute · 기여하기</a></footer>
<script type="module" src="${root}discover.mjs"></script></html>\n`
}
const kits=await (await import('./starter-zips.mjs')).bundles(process.argv.includes('--check'))
const version=JSON.parse(read('package.json')).version
const registry=JSON.parse(read('server.json'))
assert.equal(registry.version,version)
const mcp={name:registry.name,version,auto:{tool:'farshore_library',example:{goal:'Check for a floor gap between two maps'},compact:'FARSHORE_TOOLS=auto',scope:'Read-only. Supply only requested inputs.'},optionalTools:{env:'FARSHORE_TOOLS',choices:Object.keys(JSON.parse(read('library/tool-list.json'))),use:'Operator selects comma-separated aliases and restarts. Blank lists all. Implementations load on demand.'},bundle:registry.packages[0].identifier,sha256:registry.packages[0].fileSha256}
const tar=repo+'/releases/download/v'+version+'/farshore-web-bridge-'+version+'.tgz'
const command='npx --ignore-scripts --package='+tar+' farshore-start --create --mode '
const quick=base+'solve/threejs-game-starter.json'
emit('solve/threejs-game-starter.json',JSON.stringify({
  task:'Build a new playable Three.js browser game or connect two sample maps',
  use:'Pick one preview. With permission extract one ZIP into an empty directory. No npm or MCP needed. Serve over HTTP.',
  run:'cd farshore-world && python3 -m http.server 8000 --bind 127.0.0.1',open:'http://127.0.0.1:8000/',
  alternative:command+'<mode>',modes:kits,
  existing:{fps:base+'solve/quality.json',streaming:base+'solve/threejs-world-streaming.json',connect:base+'solve/worlds.json',glb:base+'glb/'}
})+'\n')
emit('solve/threejs-game-starter.html',page('solve/threejs-game-starter.html','Three.js browser game starter · Download a playable 3D city or open world',
'Preview six editable Three.js projects. Download ZIP source with local models, controls and engine. No package manager required.',
`<p class="label">THREE.JS / EDITABLE SOURCE</p><h1>Play first. <em>Keep the code.</em></h1>
<p>프로젝트 하나를 미리 보고 소스 ZIP을 받으세요. 빈 폴더에 풀고 아래 명령으로 실행하세요. Node, 플러그인, API 키가 필요 없습니다.</p>
<p>Extract one ZIP into an empty folder. Serve it over HTTP with Python 3 or an existing static server. Open <code>http://127.0.0.1:8000/</code>.</p>
<pre>cd farshore-world &amp;&amp; python3 -m http.server 8000 --bind 127.0.0.1</pre>
<nav><a href="threejs-game-starter.json">AI instructions &amp; SHA-256</a><a href="quality.html">Fix low FPS</a><a href="worlds.html">Connect existing maps</a></nav>
<section>${Object.entries(kits).map(([key,k])=>`<article class="card" id="${key}"><small>${k.ko}</small><strong>${k.en}</strong><nav><a href="${k.preview}">Play</a><a class="primary" download href="${k.zip}">ZIP · ${Math.ceil(k.bytes/1024)} KiB</a></nav><span>${escape(k.scope)}</span><small>Edit ${k.edit}</small></article>`).join('')}</section>
<h2>Generate from a terminal</h2><p>Optional with Node 22.13+. Review the pinned package before running. Use a fresh directory.</p>
<select aria-label="Starter" id="mode">${Object.keys(kits).map(k=>`<option>${k}</option>`).join('')}</select>
<button id="copy-command">Copy command · 명령 복사</button><pre id="command">${command}walk</pre>
<script type="module" src="../starter-command.mjs"></script>`))
import {publishMatcher} from './matcher.mjs'
import {buildSkillMap} from './skill-map.mjs'
const skillMap=buildSkillMap(base,JSON.parse(read('docs/.well-known/agent-skills/index.json')).skills)
publishMatcher({base,rows,skillMap,emit})
emit('skill-map.json',JSON.stringify(skillMap)+'\n')
emit('start.json',JSON.stringify({base,quick,mcp,offline:skillMap.offline,match:base+'skill-map.json',skills:base+'.well-known/agent-skills/index.json',standalone:{name:'farshore',entry:'scripts/start.mjs',preview:'node <entry> --mode walk',create:'node <entry> --create --mode walk',requires:'Node 22+',offline:true},tool:'farshore_start_3d',streaming:base+'solve/threejs-world-streaming.json',crossing:{task:base+'solve/worlds.json',browser:base+'#pair',preflight:'node scripts/check.mjs --pair first.json second.json',demo:base+'pine/index.html',mode:'cross',check:'window.crossingReport()',scope:'Same-origin static corridors. Separate sites use deliberate links.'},followUp:{tool:'farshore_tune_3d',goal:'lag or blur',apply:'revision + set',existingRenderer:base+'solve/quality.json'},input:{goal:'short goal',mode:'optional inferred key',create:false},cli:'farshore-start --create --mode <key>',package:tar,cityZip:base+'solve/city.zip',run:'cd farshore-city && python3 -m http.server 8000 --bind 127.0.0.1',modes:starters,limits:'ZIP includes walk, metro, night, collect. Island editor and world crossing are separate demos. No prompts or saved game state in links.'})+'\n')
const cards=rows.map(([id,r])=>`<a class="card" id="${id}" href="solve/${id}.html"><small>${id}.mjs ↗</small><strong>${escape(r.en)}</strong><span lang="ko">${escape(r.ko)}</span><small>${r.three?'Three.js':'JavaScript'} · ${r.bytes} B</small></a>`).join('\n')
emit('index.html',page('','Three.js open world game starter · Blender city generator & mobile FPS tools','Search runnable JavaScript examples, download one MIT module or use the offline MCP toolkit. 중복 요청부터 3D 월드까지.',
`<p class="label">OPEN SOURCE / WEB · MIT · ${rows.length} MODULES</p>
<h1>Build a world. <em>Start here.</em></h1>
<p>Blender에서 도시를 만들고 웹에서 걸어보세요. 필요한 기능만 검색해서 가져갈 수도 있습니다.</p>
<nav><a class="primary" href="solve/threejs-game-starter.html">Play &amp; download · 프로젝트 바로 받기</a><a href="${mcp.bundle}">통합 MCP · 7 tools ↓</a><a href="solve/threejs-game-starter.json">AI quickstart JSON</a><a href="community.html">참여하기 · Community</a></nav>
<form action="solve/"><input aria-label="Search modules" id="search" placeholder="3D 웹게임 만들어줘 · Fix blurry WebGL…" maxlength="512" type="search"><button>Search ↗</button></form>
<aside id="skill-match" hidden aria-live="polite"><small>추천 스킬 · Local match</small><strong></strong><span></span><nav><a id="skill-guide">사용 범위 · Guide ↗</a><a id="skill-zip" download>이 스킬만 받기 · ZIP ↓</a></nav></aside>
<nav><a href="solve/threejs-world-streaming.html">넓은 맵 최적화 · Chunk streaming →</a><a href="solve/worlds.html">맵 연결과 끊김 · World transitions →</a><a href="#pair">월드 경계 검사 · Check two maps ↓</a><a href="#skills">AI 스킬 · Agent skills ↓</a><a href="glb/">GLB 검사 · Inspect a model →</a><a href="solve/farshore-blender.zip" download>Blender ZIP ↓</a><a href="solve/city.html">Blender → Three.js · 도시 만들기 →</a><button data-copy="start.json">Copy for AI · AI 요청 복사</button><a href="${repo}/blob/main/INSTALL.md">Install MCP ↗</a><a href="solve/">Run examples →</a></nav>
<nav class="starts">${Object.entries(starters).map(([key,[en,ko,path]])=>`<div class="starter"><a data-start="${key}" href="${path}">${ko} · ${en} ↗</a><a data-zip="${key}" href="${kits[key].zip}" download aria-label="${ko} ZIP">ZIP ↓</a></div>`).join('')}</nav>
<p id="results"  aria-live="polite"></p><section>${cards}</section>
<h2 id="pair">월드 경계 검사 · Check two maps</h2>
<p>두 구역의 farshore.json을 선택하세요. 파일당 32 KiB까지 이 브라우저에서만 읽습니다. 통과 후 실제 충돌과 이동을 확인하세요.</p>
<p>Static v1 corridor proxies only. Checks floor coverage and headroom within x ±3.6, z ±2, y 0–2. Files stay local. Row indices start at 0.</p>
<form id="pair-check" style="display:grid;grid-template-columns:minmax(0,1fr)">
<label>1 · 출발 / From <input type="file" required accept=".json" style="display:block;width:100%;min-width:0;box-sizing:border-box"></label>
<label>2 · 도착 / To <input type="file" required accept=".json" style="display:block;width:100%;min-width:0;box-sizing:border-box"></label>
<button type="submit">두 경계 비교 · Compare</button>
<output style="white-space:pre-wrap;overflow-wrap:anywhere"></output>
</form>
<script type="module" src="pair.mjs"></script>
<h2 id="skills">Three.js and WebGL skills for coding agents · AI 도구</h2>
<p><a href="match.mjs" download>Offline skill matcher · 설치 없이 선택</a> · <a href="skill-map.json">Choose one skill · 작업별 선택 JSON</a></p>
${skillMap.skills.map(r=>'<p><a href="'+r.zip+'">'+r.en+' · '+r.ko+'</a><br>'+r.limit+'</p>').join('')}
<p>Choose just the task you need. Each download includes its local tools. Review SKILL.md before running.</p>
<nav><a href=".well-known/agent-skills/threejs-world-streaming.zip">World streaming ↓</a><a href=".well-known/agent-skills/farshore.zip">3D game starter ↓</a><a href=".well-known/agent-skills/threejs-mobile-performance.zip">Mobile FPS ↓</a><a href=".well-known/agent-skills/blender-threejs-glb.zip">GLB inspector ↓</a></nav>
<pre>npx skills add ${base} --list</pre>
<a href=".well-known/agent-skills/index.json">Agent Skills index · SHA-256</a>
<p>Missing a solution? <a href="${repo}/issues/new?template=solution.yml">Suggest a problem</a> · <a href="solve/tasks.json">Open test cases</a></p>`))
const urls=[base,board({base,repo,escape,page,emit}),base+"solve/threejs-game-starter.html",streamGuide({page,emit,base,repo}),worldGuide({base,repo,page,emit}),base+"city/",base+"glb/"]
for(const [id,r] of rows){
 const file='solve/'+id+'.html'
 urls.push(base+file)
 const record=JSON.parse(read('docs/solve/'+id+'.json'))
 const code="import {"+id+"} from './farshore-"+id+"/"+id+".mjs'\n"+r.usage
 const run=record.run?'node --test farshore-'+id+'/'+id+'.test.mjs':record.repositoryTest
 const files={[id+'.mjs']:read('library/'+id+'.mjs','utf8'),[id+'.LICENSE']:read('library/'+id+'.LICENSE','utf8'),'LICENSE.txt':read('LICENSE.txt','utf8'),
 'README.txt':[r.en,r.ko,record.requires,r.limit,'From the parent directory:',code,run,base+file].join('\n')}
 if(record.test)files[id+'.test.mjs']=record.test
 if(id==='city'){
   files['index.html']=read('docs/city/index.html','utf8').replace('../three.module.js','./three.module.js').replace('../solve/city.mjs','./city.mjs').replace('../solve/quality.mjs','./quality.mjs').replace(/<a href=.*?<\/a>/g,'')
   for(const f of ['three.core.js','three.module.js','THREE-LICENSE.txt'])files[f]=read('docs/'+f,'utf8')
   for(const f of ['GLTFLoader.js','BufferGeometryUtils.js','view.mjs','play.mjs'])files[f]=read('docs/city/'+f,'utf8').replaceAll('../three.module.js','./three.module.js')
   for(const f of ['quality.mjs','quality.LICENSE'])files[f]=read('library/'+f,'utf8')
   files['metro.glb']=read('docs/city/metro.glb').toString('base64')
   files['README.txt']='Modes: /?mode=walk, /?mode=metro, /?mode=night, /?mode=collect. Share copies a public preset link only.\nInside farshore-city run python3 -m http.server 8000 --bind 127.0.0.1 then open http://127.0.0.1:8000/\n'+files['README.txt']
 }
 const zip=execFileSync('python3',['-c',`import io,json,sys,zipfile,base64
out=io.BytesIO()
with zipfile.ZipFile(out,'w') as z:
 for name,data in json.load(sys.stdin).items():
  z.writestr(zipfile.ZipInfo('farshore-${id}/'+name),base64.b64decode(data) if name.endswith('.glb') else data)
sys.stdout.buffer.write(out.getvalue())`],{input:JSON.stringify(files),maxBuffer:8000000})
 emit('solve/'+id+'.zip',zip)
 emit(file,page(file,r.en+' · '+r.ko+' | JavaScript',r.ko+' · '+r.limit,
 `<p class="label">${id}.mjs · MIT · ${r.bytes} B</p><h1>${escape(r.en)}</h1><p lang="ko">${escape(r.ko)}</p>
 <nav><a class="primary" download href="${id}.zip">↓ ZIP · 다운로드</a><a href="${id==='city'?'../city/':'./#'+id}">Run example · 실행 →</a><button data-copy="${id}.json">Copy for AI</button></nav>
${id==='quality'?'<h2>Is resolution causing lag? · 해상도가 원인일까요?</h2><p>Keep the camera still. Compare full, reduced and restored resolution. The test restores your previous setting.</p><p><a href="../city/?mode=night">Open demo → Test FPS · 성능 검사</a></p><pre>import {probe} from &quot;./farshore-quality/quality.mjs&quot;\n// Call once outside your running animation loop\nconsole.log(await probe(renderer))</pre><p>Direct Three.js WebGLRenderer only. Pause other resolution controllers. Avoid XR and post-processing targets. If baseline FPS drifts by more than 15%, repeat the test. A flat result cannot identify CPU or network problems.</p>':''}
${id==='quality'?'<h2>Scroll jank · 스크롤 끊김</h2><p>Run in a visible page and repeat the same interaction for three seconds. Compare p95ms, largestGapMs and over50ms before and after an edit. This measures animation callback gaps without changing display settings.</p><pre>import {measurePage} from &quot;./farshore-quality/quality.mjs&quot;\nconsole.log(await measurePage())</pre>':''}
 <h2>After extracting · 압축 해제 후</h2>${id==='city'?'<p><a href="farshore-blender.zip" download>Blender extension ↓ · GPL-3.0-or-later</a> · <a href="https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/BLENDER.md">Blender guide · 사용법</a></p><p>Inside farshore-city · 폴더 안에서 실행 후 http://127.0.0.1:8000/ 열기</p><pre>python3 -m http.server 8000 --bind 127.0.0.1</pre><h2>Existing Three.js scene</h2>':''}<pre>${escape(code)}</pre><p>${record.requires}</p><p>${escape(r.limit)}</p>
 ${record.test?'<pre>'+run+'</pre>':'<a href="'+run+'">Three.js integration tests ↗</a>'}
 <nav><a href="${id}.mjs">Source</a><a href="${id}.LICENSE">License</a><a href="${id}.json">JSON + proof</a><a href="../">All modules →</a></nav>`))
}
emit('sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>\n')
