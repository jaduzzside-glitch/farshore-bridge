import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
export function worldGuide({base,repo,page,emit}){
 const path='solve/worlds.html',url=base+'solve/worlds.'
 const files=Object.fromEntries(['bridge.mjs','check.mjs','LICENSE.txt'].map(file=>[file,read(file,'utf8')]))
 for(const name of ['world-memory.mjs','world-runtime.mjs'])files[name]=read('library/'+name,'utf8')
 files['a.json']=read('docs/pine/farshore.json','utf8')
 files['b.json']=read('docs/mesa/farshore.json','utf8')
 const command='node check.mjs --pair a.json b.json'
 files['README.txt']=['For local NPCs and shared journey state import {worldMemory,memoryReader} from ./world-memory.mjs. Use separate scopes. For selective sync import worldGrid and deliveries from ./world-runtime.mjs. See https://github.com/jaduzzside-glitch/farshore-bridge#world-memory','node check.mjs --pair a.json b.json previews a short floor extension. Exit 1 means original still fails. No files written.','For two existing Three.js groups see '+url+'html#align-demo and import alignZones from ./bridge.mjs.','Node 22+. Run in this folder:',command,'Replace the sample paths with two local v1 boundary exports. Exit 0 means static proxy checks passed. Test collisions separately.',url+'html'].join('\n')
 // Compare contents in CI because DEFLATE can vary across zlib builds.
 const checking=process.argv.includes('--check')
 const zip=checking?read('docs/solve/worlds.zip'):execFileSync('python3',['-c',`import io,json,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile(out,'w') as z:
 for name,data in json.load(sys.stdin).items():
  z.writestr(zipfile.ZipInfo('world-check/'+name),data,compress_type=zipfile.ZIP_DEFLATED)
sys.stdout.buffer.write(out.getvalue())`],{input:JSON.stringify(files)})
 if(checking)execFileSync('python3',['-c',`import json,sys,zipfile
with zipfile.ZipFile('docs/solve/worlds.zip') as z:
 files=json.load(sys.stdin)
 assert z.namelist()==['world-check/'+name for name in files]
 assert all(z.read('world-check/'+key)==value.encode() for key,value in files.items())`],{input:JSON.stringify(files)})
 emit('solve/worlds.zip',zip)
 const hash=createHash('sha256').update(zip).digest('hex')
 const tokens=JSON.parse(read('docs/solve/pair-tokens.json')).o200k_base
 const record={task:'Connect two Three.js worlds, check gaps and diagnose transition stutter',guide:url+'html',
   memory:{entry:'world-memory.mjs',runtime:'world-runtime.mjs',guide:repo+'#world-memory',use:'One local writer per scope. Keep NPCs and objects local. Share selected quest facts via a separate journey.'},
   align:{entry:'bridge.mjs',use:'alignZones(THREE,a,b) then alignZones(THREE,a,b,{mount:true}) after approval. Each zone has root, gate and proxies. For different units set unitsPerMeter per unscaled gate (1 for metres, 100 for centimetres). Keep b.root detached.',demo:url+'html#align-demo'},
   check:{preview:'node check.mjs --pair a.json b.json',previewScope:'Single full-width floor gap at z=0 up to 0.25. Exit 1 until original passes. Static recheck only.',browser:base+'#pair',zip:url+'zip',bytes:zip.length,sha256:hash,run:command,requires:'Node 22+ from world-check/ or use browser. Two Farshore v1 exports.'},
   connect:{tool:'farshore_connect_3d',demo:base+'pine/index.html',portal:base+'pine/index.html?portal=1',scope:'Y up, common scale, x ±3.6, z=0, floor y=0. Continuous walking only for aligned same-origin static zones. Cross-origin links require a player action.'},
   diagnostic:{command:'farshore diagnose --benchmark crossing --url <loopback-page>',requires:'Trusted local continuous W/S corridor and window.crossingReport. Get movement permission.',cases:'farshore feedback learn crossing',scope:'No edits. Recording timings alone cannot establish a cause.'},
   measure:'Walk W then S. Run window.crossingReport() in demo. Compare frames.boundary to frames.approach. loadMs includes buildMs. No automatic resolution changes.',
   proof:base+'solve/pair-tokens.json'}
 emit('solve/worlds.json',JSON.stringify(record)+'\n')
 emit(path,page(path,'Connect two Three.js worlds · Check gaps and frame drops','Test scene transitions, doorway clearance and portal links in the browser. 오픈월드 맵 연결과 경계 끊김 검사.',
 `<p class="label">THREE.JS / WORLD TRANSITIONS</p>
<h1>Walk between <em>two worlds.</em></h1>
<p>두 맵 사이가 비거나 경계에서 끊기나요? 두 구역의 바닥과 통로를 먼저 확인하고, 실제로 걸으며 프레임 간격을 비교하세요.</p>
<nav><a class="primary" href="../#pair">통로 검사 · Check maps</a><a href="../pine/index.html">Walk the demo →</a><button data-copy="worlds.json">Copy for AI</button></nav>
<h2>바닥 틈 보정 미리보기 · Floor gap preview</h2>
<p>두 맵 사이에서 캐릭터가 빠지면 <a href="worlds.zip">검사 도구 ZIP</a>을 풀고 world-check 폴더에서 두 파일의 경로를 지정하세요. Node 22 이상이 필요합니다.</p>
<pre>node check.mjs --pair a.json b.json</pre>
<p>One call locates a short seam gap, computes a candidate and rechecks both proxies in memory. For one full-width box ending within 0.25 units of z=0, the opposite edge stays fixed. Input numbers start at 1. rowIndex starts at 0. Compare z (column index 3) and depth (6). Exit 1 still means the original fails. No files changed. Skip intentional gaps and split floors. Test actual collisions in both directions.</p>
<h2>Align existing Three.js groups</h2>
<article id="align-demo">
<button>3D 정렬 예제 열기 · Try alignment</button>
<div hidden><nav><button data-fit>입구 맞추기 · Join</button><button data-wall>장애물 추가 · Block</button><button data-reset>원상 복구 · Reset</button></nav></div>
<output style="display:block;margin:1em 0"></output>
</article>
<script type="module" src="align-demo.mjs"></script>
<p>입구 바닥 중앙에 기준점을 두고 각 구역 안쪽을 +Z로 맞추세요. 바닥과 충돌 상자만 선택하면 원본 메시를 복사하지 않고 두 입구를 정렬합니다.</p>
<pre>import { alignZones } from './bridge.mjs'
const a = {root: host, gate: exit, proxies: [floorA]}
const b = {root: incoming, gate: entry, proxies: [floorB, wall]}
const plan = alignZones(THREE, a, b)
console.log(plan.ok ? plan.matrix.elements : plan)
// After approval, call again with {mount:true}.
// Keep the returned handle and call handle.undo() to detach.</pre>
<p>Use the kit below with your own Three.js. A gate is an Object3D at floor level, +Y up, +Z inward. One gate unit represents one shared unit. Use uniform scale. The destination must be a detached Group. Select unmodified axis-aligned BoxGeometry proxies and horizontal PlaneGeometry floors in gate coordinates. Only listed proxies are checked. Keep real collision, streaming, lighting and state in your app.</p>
<h2>01 · Check the floor and headroom</h2>
<p>Use two v1 farshore.json exports. The checker tests flat box floors on opposite sides of z=0, a path from x −3.6 to +3.6, two units into each zone and two units of headroom. It uses conservative bounding boxes. Test slopes, collisions and moving objects in your game.</p>
<nav><a href="worlds.zip" download>Offline test kit · ${zip.length} bytes ↓</a><a href="worlds.json">JSON + SHA-256</a></nav>
<pre>cd world-check
${command}</pre>
<p>Node 22+ · No package install. Try the included maps first. A failed check identifies the input (1 or 2), with a zero-based row or a gap location when available.</p>
<h2>02 · Choose the crossing</h2>
<section><a class="card" href="../pine/index.html"><strong>One renderer</strong><span>Aligned static zones on the same origin. Walk across with W and return with S. Keep one camera and canvas.</span></a><a class="card" href="../pine/index.html?portal=1"><strong>Portal link</strong><span>For independent sites, preview public geometry with CORS. Use Enter at the exit. Only the lateral position and heading travel in the link.</span></a></section>
<p><a href="${repo}#continuous-same-origin-corridors">Integration guide</a> · Shared Y-up coordinates and scale required. Keep collision and gameplay state in the host game.</p>
<h2>03 · Locate frame drops</h2>
<p>With permission to move on a trusted local W/S corridor, run <code>farshore diagnose --benchmark crossing --url http://127.0.0.1:8000/pine/index.html</code>. Compare the two zones without changing quality. For local examples use <code>farshore feedback learn crossing</code>.</p>
<pre>const r = window.crossingReport()
console.table(r.frames)
console.log(r.loadMs, r.buildMs)</pre>
<p>Run in the walking demo after a round trip. Compare p95ms and over50ms near the boundary with the approach. Load time includes assembly. Long waits alone do not establish a GPU bottleneck.</p>
<h2>What reaches the AI?</h2>
<p>Input tokens using o200k_base. Both paths include the same short task. Compare two minified files against the CLI command plus its JSON report. Tool setup, model replies, retries and billing are excluded.</p>
<pre>${['Case              Files   Local',...tokens.map(([name,,raw,local])=>name.padEnd(17)+String(raw).padStart(6)+String(local).padStart(8))].join('\n')}</pre>
<p>Small inputs may cost more with this check. These are synthetic fixtures. An existing local validator can also avoid reading raw data into a model.</p>
<nav><a href="pair-tokens.json">Both encodings</a><a href="${repo}/blob/main/scripts/pair-tokens.py">Reproduce with uv</a></nav>`))
 return base+path
}
