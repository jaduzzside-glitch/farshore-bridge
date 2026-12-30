// One first action for people. The machine entry point stays at start.json.
export function home({base,repo,mcp,starters,kits,cards,skillMap,problems}){
 const tr=(ko,en)=>`<span lang="ko">${ko}</span><span lang="en">${en}</span>`
 const link=(url,ko,en)=>`<a href="${url}">${tr(ko,en)}</a>`
 return `<!doctype html><html lang="en" class="home"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Farshore · Reuse tested Three.js code for open worlds</title>
<meta name="description" content="Describe a Three.js problem. Get reusable code, a local check and a short prompt for your coding agent. 오픈월드 개발에 필요한 코드와 검증 방법을 찾으세요.">
<link rel="canonical" href="${base}"><link rel="alternate" type="application/json" href="start.json">
<link rel="stylesheet" href="discover.css"><link rel="stylesheet" href="home.css">
<script>document.documentElement.lang=navigator.language.startsWith('ko')?'ko':'en'</script></head>
<body><header><a class="brand" href="./"><i aria-hidden="true">◢</i> Farshore</a>
<nav>${link(repo+'/blob/main/INSTALL.md','설치','Install')}<a href="${repo}">GitHub ↗</a><button id="language">${tr('EN','한국어')}</button></nav></header>
<main>
<div class="intro">
<div class="lead">
<small>THREE.JS &nbsp; / &nbsp; OPEN WORLD</small>
<h1>${tr('AI가 같은 코드를<br><em>다시 짜지 않도록.</em>','Reuse code.<br><em>Save AI work.</em>')}</h1>
<p>${tr('오픈월드에서 막힌 점을 적어보세요. AI가 재사용할 Three.js 코드와 테스트를 찾아드립니다.','Describe a problem in your Three.js world. Find tested code and a way to check it with your coding agent.')}</p>
<form action="solve/"><input aria-label="Search modules" id="search" maxlength="512" type="search" autocomplete="off" placeholder="Update distant NPCs less often"><button>${tr('찾기','Find')} →</button></form>
<button class="sample" id="try">${tr('예시로 찾기 · 멀리 있는 NPC 때문에 끊겨요','Try it · Update distant NPCs less often')} ↗</button>
</div>
<figure id="proof" hidden>
<figcaption><small>${tr('실행 예제','LIVE EXAMPLE')}</small><code>simulation()</code></figcaption>
<h2>${tr('가까운 NPC만 자주 계산합니다.','Update nearby NPCs more often.')}</h2>
<div id="ticks"></div>
<p>${tr('11틱 동안 세 구역을 매번 계산하면 33회, 이 예제에서는 14회입니다.','Over 11 ticks, updating all zones takes 33 calls. This example runs 14.')}</p>
</figure>
<div id="answer" hidden>
<aside id="skill-match" hidden aria-live="polite"><small>FARSHORE / SKILL</small><strong></strong><span></span><code id="example" hidden></code><nav><a id="skill-guide">${tr('가이드','Guide')} ↗</a><a id="skill-zip" download>${tr('스킬 받기','Skill ZIP')} ↓</a></nav></aside>
<p id="results" aria-live="polite"></p>
<button data-copy="start.json">${tr('AI에게 보낼 요청 복사','Copy prompt for AI')}</button>
</div>
</div>
<details id="problems"><summary>${tr('문제별 원인과 검증 예제','Troubleshoot by symptom')}</summary>
<nav>${link('solve/','문제별 가이드 전체 보기','All troubleshooting guides')}${problems.map(p=>'<span data-problem="'+p.api+'"><span lang="en"><a href="'+p.page+'">'+p.en+'</a></span><span lang="ko"><a href="'+p.korean+'">'+p.ko+'</a></span></span>').join('')}</nav></details>
<details id="catalog"><summary>${tr('예제와 코드 전체 보기','Browse examples and modules')}</summary>
<nav class="starts">${Object.entries(starters).map(([key,[en,ko,path]])=>`<div class="starter"><a data-start="${key}" href="${path}">${tr(ko,en)} ↗</a><a data-zip="${key}" href="${kits[key].zip}" download aria-label="${ko} ZIP">ZIP ↓</a></div>`).join('')}</nav>
<section>${cards}</section></details>
<details id="tools"><summary>${tr('개발 도구와 다운로드','Tools and downloads')}</summary>
<nav>${link('solve/threejs-game-starter.html','게임 시작하기','Game starters')}${link('solve/threejs-world-streaming.html','지형 로딩','Terrain streaming')}${link('solve/worlds.html','월드 연결','Connect worlds')}${link('glb/','GLB 검사','Inspect GLB')}<a href="solve/farshore-blender.zip" download>Blender ZIP ↓</a>${link('solve/city.html','도시 만들기','Build a city')}${link('solve/','코드 실행','Run code')}${link('library/','섬 편집기','Island editor')}${link('pine/index.html','두 월드 걷기','Walk across')}</nav>
<h2 id="skills">${tr('AI 도구','Agent tools')}</h2>
<nav><a href="${mcp.bundle}">MCP ↓</a><a href="match.mjs" download>match.mjs ↓</a><a href="skill-map.json">Skill index</a><a href=".well-known/agent-skills/index.json">SHA-256</a></nav>
${skillMap.skills.map(r=>'<p>'+link(r.zip,r.ko+' ↓',r.en+' ↓')+'</p>').join('')}
</details>
<details id="boundary"><summary id="pair">${tr('두 월드의 경계 검사','Check two map boundaries')}</summary>
<p>${tr('두 구역의 farshore.json을 선택하세요. 정적 경계의 바닥과 머리 위 공간을 이 브라우저에서만 검사합니다. 파일당 32 KiB까지 지원합니다. 실제 이동과 충돌은 따로 확인하세요.','Select two farshore.json files. Static v1 corridors only. Floor and headroom within x ±3.6, z ±2, y 0–2. Local files up to 32 KiB each. Verify collisions separately.')}</p>
<form id="pair-check"><label>${tr('출발','From')}<input type="file" required accept=".json"></label><label>${tr('도착','To')}<input type="file" required accept=".json"></label>
<button type="submit">${tr('비교','Compare')}</button><output></output></form></details>
<div class="bottom"><small>FARSHORE · MIT</small><nav>${link('community.html','기여하기','Contribute')}<a href="start.json">AI index</a></nav></div>
</main><script type="module" src="pair.mjs"></script><script type="module" src="discover.mjs"></script></body></html>\n`
}
