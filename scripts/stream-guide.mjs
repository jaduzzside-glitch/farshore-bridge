import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
export function streamGuide({page,emit,base,repo}){
 const skill='threejs-world-streaming',dir='skills/'+skill+'/scripts/'
 const prefix='solve/'+skill
 const archive='.well-known/agent-skills/'+skill+'.zip'
 const zip=read('docs/'+archive)
 const fixture=JSON.parse(execFileSync(process.execPath,[dir+'bench.mjs'],{encoding:'utf8'}))
 emit('solve/world-stream.mjs',read(dir+'world-stream.mjs'))
 emit('solve/stream-bench.mjs',read(dir+'bench.mjs'))
 const registry=JSON.parse(read('streaming/server.json'))
 const planner={mcp:registry.name,bundle:registry.packages[0].identifier,sha256:registry.packages[0].fileSha256,tool:'plan_world_streaming',module:base+'solve/stream-plan.mjs',example:{size:64,radius:2,tileMiB:8,budgetMiB:100,route:[[0,0],[64,0],[128,0],[1024,512]]}}
 emit('solve/stream-plan.mjs',read('streaming/plan.mjs'))
 const task={planner,task:'Three.js open world chunk streaming around a moving player',skill,guide:base+prefix+'.html',
   fit:'Independently loadable XZ cells. Use existing renderer and loader. First confirm that distant content is a bottleneck.',
   skip:'Single GLB, first shader compilation, video, network latency alone or engine-managed streaming.',
   archive:base+archive,bytes:zip.length,sha256:createHash('sha256').update(zip).digest('hex'),
   run:['node scripts/bench.mjs','node scripts/test.mjs'],fixture,
   limits:'Synthetic calls vs rebuilding the full 3x3 window at every stop. No FPS, money or user adoption claims. Measure real memory, frame intervals and resource ownership.',
   source:repo+'/tree/main/skills/'+skill}
 emit(prefix+'.json',JSON.stringify(task)+'\n')
 emit(prefix+'.html',page(prefix+'.html','Three.js open world chunk streaming · Load nearby tiles','Keep nearby terrain, release distant objects and discard stale async loads after teleport. 맵이 커지니 버벅여 · 주변 구역만 불러오기.',
 `<p class="label">THREE.JS / CHUNK STREAMING</p>
<h1>Load the ground <em>around the player.</em></h1>
<p>“맵이 커지니 버벅여.” 구역을 따로 불러올 수 있다면, 겹치는 구역은 유지하고 멀어진 구역은 정리하세요. 하나의 거대한 모델은 먼저 분할하거나 병목을 확인해야 합니다.</p>
<nav><button id="compare">로딩 비교 실행 · Run locally</button><a href="../${archive}" download>Skill ZIP · ${zip.length} B ↓</a><button data-copy="${skill}.json">Copy for AI</button></nav>
<h2 id="planner">Open world streaming planner · 로딩 예산 계산기</h2>
<p>플레이어 경로를 입력해 주변 타일을 몇 겹까지 유지할지 계산하세요. 좌표는 브라우저 안에서 처리됩니다. 타일당 메모리는 로딩 후 예상치입니다.</p>
<form id="budget" style="display:grid;color:#102a30;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px;padding:16px">
${Object.entries({size:'Tile size · 한 변 길이',radius:'Radius · 반경 (칸)',tileMiB:'MiB per tile · 타일당',budgetMiB:'Tile budget · 예산 MiB'}).map(([key,label])=>`<label>${label}<input style="display:block;width:100%;box-sizing:border-box" type="number" step="any" required name="${key}" value="${planner.example[key]}"></label>`).join('')}
<label style="grid-column:1/-1">Route · 이동 경로 [x,z]<textarea name="route" maxlength="120000" required style="display:block;width:100%;box-sizing:border-box;font:1rem monospace;padding:10px">${JSON.stringify(planner.example.route)}</textarea></label>
<button>Calculate · 계산하기</button>
</form>
<pre id="estimate" style="white-space:pre-wrap" aria-live="polite"></pre>
<p>Only resident tiles at settled stops. Engine, in-flight loads and shared assets are excluded. 피크 메모리와 FPS는 기기에서 따로 측정하세요.</p>
<nav><a href="${planner.bundle}">Download planner MCP</a><a href="${repo}/tree/main/streaming">Node setup &amp; model</a><a href="stream-plan.mjs">JavaScript module</a></nav>
<script type="module">
import {plan} from './stream-plan.mjs'
const form=document.querySelector('#budget'),result=document.querySelector('#estimate')
function calculate(){
 try{
  const args=Object.fromEntries(new FormData(form))
  for(const key of ['size','radius','tileMiB','budgetMiB'])args[key]=Number(args[key])
  args.route=JSON.parse(args.route)
  const {requested,fits,smaller}=plan(args)
  const row=r=>'반경 '+r.radius+' · '+r.tiles+' tiles · '+Number(r.residentMiB.toFixed(6))+' MiB · '+r.loads+' loads · 이동당 최대 '+r.peakMove
  result.textContent=row(requested)+'\\n'+(fits?'타일 예산 이내 · Within tile budget':smaller?'예산 초과 · 대안 '+row(smaller):'한 칸도 예산을 초과합니다 · Reduce tile cost')
 }catch{result.textContent='입력 확인 · Use [x,z] pairs, positive sizes and integer radius 0–64.'}
}
form.onsubmit=e=>{e.preventDefault();calculate()}
calculate()
</script>
<h2>20 stops · 3 × 3 tiles · concurrency 2</h2>
<section><div class="card"><small>Rebuild every window</small><strong>${fixture.rebuildEveryStop} loads</strong><span>9 cells at each of 20 positions</span></div>
<div class="card"><small>Keep overlapping cells</small><strong>${fixture.loads} loads</strong><span>9 initial cells + 3 at each of 19 moves</span></div>
<div class="card"><small>After disposal</small><strong>${fixture.remaining} attached</strong><span>Peak ${fixture.peak} attached cells. ${fixture.releases} released.</span></div></section>
<pre id="actual" aria-live="polite">Run the same test here. No assets or sign-in required.</pre>
<script type="module">
import {benchmark} from './stream-bench.mjs'
const button=document.querySelector('#compare'),out=document.querySelector('#actual')
button.onclick=async()=>{
 button.disabled=true
 try{out.textContent=JSON.stringify(await benchmark(),null,2)}
 catch{out.textContent='Check failed. Inspect the local test before integrating.'}
 finally{button.disabled=false}
}
</script>
<p>Simulated equal-cost tiles in a 41 × 41 grid. Each stop settles before the next. An existing loader with the same overlap policy can already match this result. This test counts calls. It cannot predict FPS or download size.</p>
<h2>Use this when a large world slows down</h2>
<p>Confirm a loadable XZ grid first. During movement keep overlapping cells. After teleport, abort old requests and release their late results without attaching them. Share one renderer and keep collision checks until new ground is ready.</p>
<pre>node scripts/bench.mjs
node scripts/test.mjs</pre>
<p>Run after extracting the reviewed ZIP with Node 22+. Supply your own loader, synchronous attach and cleanup callbacks. Free only owned resources. Failed cells retry on re-entry. A loader ignoring abort still occupies a slot until it settles.</p>
<nav><a href="${skill}.json">Agent JSON + SHA-256</a><a href="${task.source}">Integration example</a><a href="quality.html">Low FPS everywhere?</a><a href="worlds.html">Connecting two zones?</a></nav>`))
 return base+prefix+'.html'
}
