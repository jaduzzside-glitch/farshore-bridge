// Generated from library/goals.mjs and library/find.mjs by scripts/matcher.mjs.
/*
MIT License
Copyright 2026 Farshore contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/
// Local, deterministic routing. Never put the user's words into a URL or shell command.
// Normalize search text only. Never rewrite an executable path or a URL.
export function normalizeGoal(q){
 // Budget language must not imply graphics tuning or a pickup game.
 const clean=q.normalize('NFKC')
   .replace(/(?:\b(?:api|llm|ai)\s+)?토큰(?=\s*(?:최적화|절약|아껴|사용량|소모|줄여|최소화))/gi,'토큰')
   .replace(/(?:토큰|컨텍스트)(?:을|은|도|이)?\s*(?:좀\s*)?(?:사용량|비용|소모)?\s*(?:최적화|절약|아껴|최소화|줄여)(?:해줘|해|줘)?|\b(?:save|conserve|minimi[sz]e|optimi[sz]e|reduce|use fewer)\s+(?:ai |llm |context )?tokens?(?: usage| cost)?\b/gi,' ')
   .replace(/([a-z])([A-Z])/g,'$1 $2')
   .replace(/\bweb gl\b/gi,'webgl').replace(/[_‐‑–—-]+/g,' ').replace(/\s+/g,' ').trim()
 return clean
}
export function renderingQuestion(q){
 if(!/(?:게임|겜|\bgames?\b)/i.test(q)||!/(?:그래픽|렌더링|\b(?:render(?:ing)?|graphics)\b)/i.test(q))return null
 if(/three\.?js|webgl|웹|브라우저|\b(?:web|browser)\b|사진|그림|이미지|영상|\b(?:video|image|screenshot|art|blender|minecraft)\b/i.test(q)||preference(q)||intent(q)||streamingTask(q)||inspectGLB(q)||boundaryCheck(q)||alignTask(q))return null
 const existing=/기존|만들던|내가 만든|개선|업그레이드|고쳐|올려|좋게|\b(?:my|existing|improve|fix|upgrade)\b/i.test(q)
 const ko=/[가-힣]/.test(q)
 const question=existing?(ko?'기존 게임이 Three.js나 WebGL인가요? 화질과 프레임 중 어떤 문제인가요?':'Is the existing game WebGL or Three.js, and is the problem blur or frame rate?'):(ko?'브라우저에서 직접 조작하는 3D 게임인가요, 이미지나 영상인가요?':'Do you want a playable 3D browser game, a still image or a video?')
 return {status:'clarify',candidate:existing?'threejs-mobile-performance':'farshore',question}
}
export function assetQuestion(q){
 return {status:'clarify',candidate:'blender-threejs-glb',question:/[가-힣]/.test(q)?'내보낸 GLB 파일이 있나요? 원본 .blend는 직접 검사할 수 없습니다.':'Is a GLB export available? The inspector cannot read a .blend file.'}
}
function heavyAsset(q){
 return /블렌더|\bblender\b/i.test(q)&&/건물|메시|모델|에셋|장면|캐릭터|\b(?:models?|meshes|mesh|buildings?|assets?|scenes?|characters?)\b/i.test(q)&&/무거|용량.{0,8}(?:커|크|줄)|\b(?:too heavy|too large|too big|oversized)\b/i.test(q)
}
export function inspectGLB(q){
 return /\bglb\b|GLB[가-힣]/i.test(q)&&/inspect|validat|diagnos|analy[sz]|texture|decoder|missing|triangles?|polycount|mesh cost|optimi[sz]|최적화|how (?:big|heavy)|too (?:large|big|heavy)|won't load|fails? to load|검사|진단|분석|무거|삼각형|폴리곤|용량|누락|텍스처|안 열|로딩 오류|멈[추춤춰췄]|멎|끊[기겨김]|버벅|freez|froze|stutter|stall|hitch/i.test(q)&&!unrelated.test(q)
}
export const base='https://jaduzzside-glitch.github.io/farshore-bridge/'
export const starters={
 walk:['Walk a 3D village','골목 산책','city/?mode=walk'],
 metro:['Explore downtown','도심 탐험','city/?mode=metro'],
 night:['Walk neon streets','네온 밤거리','city/?mode=night'],
 collect:['Collect five stars','별 5개 수집 게임','city/?mode=collect'],
 cross:['Cross between worlds','월드 연결','pine/index.html'],
 island:['Shape an island','섬 만들기','library/']
}
const unrelated=/통화\s*(?:품질|끊|연결)|전화가?\s*끊|\bphone calls?\b|우편\s*번호|배송지|산책\s*코스\s*(?:추천|알려)|(?:데이트|여행|관광)\s*코스|\b(?:postal code|zip code|checkout page|travel itinerary|walking tour recommendations?)\b|도시락|날씨|인구|배달|부동산|로고|통계|(?:웹|모바일)?앱\s*(?:개발|제작|만들)|\b(sql|population|weather|delivery|logo|statistics|real estate|spreadsheet)\b/i
const crossing=/(?:기존|옆|다른|두 |서로|three\.?js).{0,24}(?:마을|동네|도시).{0,20}(?:연결|이어(?!서)|합쳐)|(?:connect|link|join) .{0,24}\b(?:villages|towns|cities)\b|(?:월드|세계|맵|장면|worlds?|scenes?).*(?:통합|합쳐|포탈|포털|연결|이어|오가|왔다갔다|넘나|오가|건너|portal|crossing)|(?:connect|merge|stitch|link|cross|portal|travel between|포탈|포털).*(?:월드|세계|맵|worlds?|maps?|scenes?)/i
const gathering=/scavenger hunt|(?:collect|gather|grab|pick up|hunt for).*\b(?:coins?|stars?|gems?|tokens?)\b|(?:코인|동전|별|보석|아이템).{0,12}(?:모으|모아|먹|줍|주워|수집)/i
const urbanScene=q=>/(?:도시|시가지|\bcity(?:scape)?\b)/i.test(q)&&/(?:3d|웹|오픈\s*월드|게임|걸어|돌아다|만들|\b(?:playable|game|open world|build|walk|explore|web)\b)/i.test(q)
const downtown=/도심|번화가|고층|빌딩|시내|downtown|metropolis|skyscraper|high[- ]rise/i
const dusk=/밤거리|밤길|야경|네온|한밤|(?:밤|야간).*(?:거리|도시|골목|산책|서울|걸어|걷)|\b(?:neon|midnight|night|nighttime|cyberpunk)\b/i
export function unsupported(q){
 if(/(?:광고용\s*)?이미지(?:로|를| 생성| 그려| 만들어)|(?:소개|홍보|게임|시네마틱)\s*영상|(?:스틸컷|일러스트|포스터|썸네일)|\b(?:still image|game trailer|poster|illustration|thumbnail|concept art|render (?:an? )?(?:image|video))\b/i.test(q))return 'media'
 if(/레이싱|격투 게임|축구 게임|\b(?:racing game|fighting game|platformer)\b/i.test(q)&&!preference(q))return 'unsupported gameplay'
 if(/멀티플레이|멀티\s*(넣|추가|지원)|동시\s*접속|친구.{0,8}(?:같이|접속)|\b(?:multiplayer|co-op|pvp|mmo)\b/i.test(q))return 'multiplayer'
 if(/건물\s*(?:안|내부).*(?:들어|이동|걷)|enter(?:able)? (?:the )?(?:buildings|shops|houses)|shops I can enter/i.test(q))return 'interiors'
 return null
}
export function pageTask(q){
 return /스크롤|웹페이지|웹사이트|브라우저 페이지|\b(?:scroll\w*|website|webpage|page animations?|DOM)\b/i.test(q)&&!/three\.?js|webgl|3d|렌더러/i.test(q)
}
export function streamingTask(q){
 if(unrelated.test(q)||unsupported(q)||/\b(video|audio|music|livestream|minecraft|unity|godot|unreal|2d|gis|sql|css)\b|동영상|음악|미니맵|상점 위치|지도 앱|유니티|언리얼|단일 모델|single (glb|mesh)|first render|첫 렌더/i.test(q))return false
 const map=/들판|오픈\s*월드|월드|청크|지형|게임|맵|구역|타일|three\.?js|\b(worlds?|maps?|terrain|zones?|chunks?|tiles?|districts?)\b/i
 const near=/근처|주위|주변|가까운|먼 곳|멀어진|시야|화면 밖|플레이어.*따라|nearby|around (the |my )?(player|camera)|distant|out of range/i
 const loading=/가져오|가져올|로드|로딩|불러|불러와|띄워|비우|해제|지워|보여|그려|load|stream|unload|release|render|remove/i
 const big=/넓은|너무 커|커지|커져|커졌|커서|넓어|대규모|거대|huge|large|massive|enormous|too big/i
 const slow=/버벅|느려|끊|렉|랙|메모리|멈|lag|stutter|memory|slow|fps/i
 const explicit=/(?:chunk|tile|terrain|world|zone)s?\s+streaming|stream(?:ing)? (?:terrain|chunks|tiles|zones)|청크 스트리밍|(?:teleport|순간이동).*(?:stale|old tiles|remain|남아|안 사라)/i
 return map.test(q)&&(explicit.test(q)||(near.test(q)&&loading.test(q))||(big.test(q)&&slow.test(q)))
}
export function alignTask(q){
 if(unrelated.test(q)||unsupported(q)||crossingLag(q)||/유니티|언리얼|지도 앱|로드맵|\b(unity|unreal|godot|2d|sitemap|network|gis|uv|texture|css|login|parking)\b/i.test(q))return false
 const zones=/월드|맵|구역|장면|three\.?js|\b(maps?|worlds?|scenes?|zones?|districts?)\b/i
 const gates=/단위|센티미터|밀리미터|\b(?:cm|mm|units?|centimet(?:er|re)s?|met(?:er|re)s?)\b|입구|출구|통로|기준점|원점|좌표|축척|배율|\b(doors?|doorways?|gates?|entrances?|origins?|coordinates?|scales?|anchors?)\b/i
 const fit=/달라|다른|차이|크기|다르|mismatch|different|convert|정렬|맞춰|맞추|맞게|이어|붙여|연결|\b(align|snap|fit|join|match|stitch|connect|line up)\b/i
 return zones.test(q)&&gates.test(q)&&fit.test(q)
}
// Require both a game-world context and a physical passage problem.
export function boundaryCheck(q){
 if(unrelated.test(q)||unsupported(q)||/도로명|부동산|지도 앱|출입국|배송|로그인|네트워크|접속 오류|방화벽|권한|인증|network|firewall|authentication|login|credentials|permission|cors|blocked by|sitemap|site map|parking|road map|유니티|언리얼|\b(unity|unreal|godot|2d)\b/i.test(q))return false
 const world=/도시\s*(?:두|2|끼리|사이|경계|연결)|(?:두|양쪽)\s*도시|\b(?:two cities|between cities|city boundary)\b|월드|맵|(?:두|양쪽|게임|3d|다른|인접)\s*구역|3d\s*장면|farshore\.json|\b(maps?|worlds?|zones?|3d scenes?)\b/i
 const seam=/경계|통로|출입구|입구|접합|이음|틈|단차|바닥|지면|지형 높이|포털|포탈|문턱|충돌|맞물|\b(seams?|boundar\w*|doorways?|portals?|ground level|headroom|gaps?|entrances?|floor[s]?|passages?|clearance)\b/i
 const check=/검사|확인|검증|점검|비교|호환|막히|막혔|막혀|맞는|다르|달라|안 맞|떠 있|빠[지져진졌]|떨어[지져졌]|추락|벌어|\b(check|inspect|test|validate|compare|align\w*|verify|blocked|mismatch\w*|stuck|fall\w*|gap[s]?)\b/i
 const portalOnly=/포털|포탈|portal/i.test(q)&&!/지면|단차|경계|입구|바닥|통로|막[히혔혀]|gap|floor|headroom|clearance|blocked|stuck/i.test(q)
 return !portalOnly&&world.test(q)&&seam.test(q)&&check.test(q)&&!crossingLag(q)
}
export const crossingHint='With movement permission on a trusted local W/S corridor run farshore diagnose --benchmark crossing --url <loopback-page>. Expose window.crossingReport = () => edge.report(). Compare approach and boundary p95ms, over50ms, drawsPerFrame, blockedMs, loadMs and buildMs. Keep resolution unchanged.'
export function crossingLag(q){
 if(/지도\s*메뉴|맵\s*메뉴|\bmap (?:menu|overlay|screen)\b/i.test(q))return false
 const localTravel=/(?:마을|도시|동네).{0,12}(?:넘어|건너|오갈|오가|바뀔)/i.test(q)||
  (/\b(?:game|gameplay|webgl|three\.?js|player|npc|3d)\b/i.test(q)&&
   /\b(?:enter(?:ing|s|ed)?|cross(?:ing|es|ed)? into|move into|walk into)\b.{0,32}\b(?:districts?|villages?|towns?|cities|city|areas?|zones?|worlds?|maps?)\b/i.test(q))
 const boundary=/(?:도시|마을|구역|동네|지역|맵|월드).{0,10}(?:들어갈|들어가|진입)|(?:월드|맵|지역|구역|장면|청크|포탈|포털).{0,18}(?:건너|넘어|오갈|오가|전환|경계|이동|통과|바뀔|넘나|로딩)|(?:경계|포탈|포털).{0,8}(?:에서|통과|진입)|\b(?:crossing|switching|entering|loading|between)\b.{0,24}\b(?:worlds?|zones?|maps?|chunks?|scenes?|portals?)\b|\b(?:zone|area|world|map|scene|chunk|portal) (?:changes?|boundar\w*|transitions?|crossings?|loading)\b/i
 return (localTravel||boundary.test(q))&&/프레임|뚝|끊|렉|랙|버벅|멈[추춤춰췄]|멎|stalls?\b|froze|stutter|lag\b|frame drop|fps|hitch|freez/i.test(q)&&!unrelated.test(q)
}
export function fixExisting(q){
 if(unrelated.test(q))return false
 return !!preference(q)&&(/기존|지금|자꾸|고쳐|버벅|끊겨|렉\s*걸|랙\s*걸|\b(?:existing|fix|lags?|laggy|stutters?|blurry|my)\b/i.test(q)||!/(만들|생성|구축|build|make|create)/i.test(q))
}
export function intent(q){
 if(unrelated.test(q)||unsupported(q))return 'unrelated'
 if(crossing.test(q)&&/끊김\s*없|로딩\s*없|seamless/i.test(q)&&!/기존|existing/i.test(q))return 'cross'
 const urban=urbanScene(q)||downtown.test(q)
 const newScene=urban&&!existingProject(q)&&/만들|생성|구축|\b(?:build|create)\b/i.test(q)
 if(!newScene&&fixExisting(q))return 'repair'
 if(crossing.test(q))return 'cross'
 if(gathering.test(q)&&!/암호화폐|crypto|wallet|거래소|주식|결제|reviews?|별점/i.test(q))return 'collect'
 if(dusk.test(q)&&/거리|골목|서울|도심|마을|동네|산책|야경|밤길|도시|월드|walk|city|streets?|town|district|world|alley/i.test(q))return 'night'
 if(urban)return 'metro'
 if(/(?:3d|웹|브라우저|web|browser).*(?:걸어|걸을|돌아다|걷기|walk through|walk around|roam|explore)/i.test(q))return 'walk'
 if(/브라우저|웹|webgl|three\.?js|\b(?:browser|web)\b/i.test(q)&&
    /3d|3디|입체|webgl|three\.?js/i.test(q)&&
    /겜|게임|\bgames?\b/i.test(q)&&
    /만들|렌더|구현|짜줘|제작|돌아가는|\b(?:render|make|build|create|prototype|playable)\b/i.test(q))return 'walk'
 return null
}
export function starterFor(q,id){
 const goal=intent(q)
 if(goal==='unrelated')return null
 if(goal==='cross')return goal
 if(id==='terrain'&&/섬|island/i.test(q))return 'island'
 return id==='city'?goal||'walk':null
}

export function preference(q){
 q=normalizeGoal(q)
 const lag=/렉|랙|버벅|끊기|끊겨|끊김|프레임|최적화|부드럽|뚝뚝|(?:저사양|폰|기기|렌더링|화면|게임).{0,15}(?:느려|느리|굼떠)|\b(lag(gy|ging)?|stutter\w*|choppy|jank\w*|fps|smoother|frame drops?)\b/i.test(q)
 const sharp=/고화질|선명|또렷|화질|뿌옇|흐리|흐려|흐릿|깨져|해상도|뭉개|계단(?:처럼| 현상)|잘 보이게|\b(sharp(er)?|blurry|fuzzy|jagged edges|crisp|resolution|pixelated|hd|4k)\b/i.test(q)
 if(/네트워크|서버|CPU|인공지능|AI 응답|다운로드|핑이|영상|사진|업스케일|network|ping|server|video|photograph|image upscal/i.test(q))return null
 return lag&&sharp?'auto':lag?'smooth':sharp?'sharp':null
}

// A suggestion is for a user choosing an approach. It never authorizes creation.
const benefits={
 walk:['모바일 이동과 건물 충돌 처리를','touch movement and building collisions'],
 metro:['Blender 건물 36동과 거리 이동을','36 Blender buildings and street navigation'],
 night:['네온 조명과 야간 보행 장면을','a neon street scene with walking controls'],
 collect:['수집 목표, 방향 안내, 재시작을','pickups, navigation hints and restart'],
 island:['지형 생성과 높이 조절을','terrain generation and height controls'],
 cross:['한 렌더러에서 두 구역 왕복과 경계 프레임 측정을','travel between two scenes and the return trip']
}
const caveats={
 walk:'건물 안이나 NPC는 추가 작업이 필요합니다.',
 metro:'실제 도시를 복원한 지도는 아닙니다.',
 night:'건물 위치가 고정된 작은 구역입니다.',
 collect:'기본 목표는 별 5개이고 전투는 없습니다.',
 island:'지형 편집용이라 캐릭터 이동은 따로 붙여야 합니다.',
 cross:'로컬 예제라 실제 월드의 좌표와 경계는 맞춰야 합니다.'
}
// A preview describes recognized work only. It never grants write permission.
export function starterPlan(goal,mode){
 const q=normalizeGoal(goal)
 if(mode==='cross')return {
  reuse:['boundary-check','alignZones'],missing:['project-specific-integration'],
  preserve:['existing-project'],verification:['floor-both-ways','collision','crossing-p95'],
  next:'Inspect both gates and units. For v1 exports run farshore-check --pair <first.json> <second.json>.'
 }
 if(!['metro','walk','collect','night'].includes(mode))return {}
 const drive=/(?:자동차|차량|차)(?:를|도|로|에)?\s*(?:타|몰|운전|주행|달리|조작)|운전|\b(?:driv(?:e|ing|able)|vehicle controller|car physics)\b/i.test(q)
 const art=/그래픽.{0,12}(?:좋|멋|실사|고퀄|올려)|실사|고퀄|\b(?:photoreal\w*|realistic|high quality graphics|better graphics)\b/i.test(q)
 const perf=/모바일|폰|\bmobile\b/i.test(q)||!!preference(q)
 return {
  reuse:[mode,'walking','building-collision',...(perf?['touch-controls','quality-settings']:[])],
  missing:[...(drive?['vehicle-controller','vehicle-physics']:[]),...(art?['art-direction','asset-upgrade']:[])],
  preserve:['existing-project'],verification:['render','walk-collision',...(drive?['drive-collision']:[]),...(art?['visual-review']:[]),...(perf?['device-frame-p95']:[])]
 }
}

export function offer(goal,mode){
 const [ko,en]=benefits[mode]
 return /[가-힣]/.test(goal)?
   'Farshore에 '+ko+' 미리 구현해 뒀습니다. '+caveats[mode]+' 데모를 보고 이걸 바탕으로 시작할까요?':
   'Farshore already includes '+en+'. Would you like to try the demo and use it as a starting point?'
}

export function existingProject(q){
 return /기존|이미 만든|만들던|만들었던|이어\s*서?\s*(?:작업|진행|개발)|\b(?:existing|resume|continue|already built|my current)\b/i.test(q)
}

// Classify the requested work before proposing a change. Presence of a file
// can resolve missing context, but it never grants permission to edit it.
export const enhanceHint={
  cli:'farshore enhance',guide:'https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/INSTALL.md#edge-smoothing',
  scope:'Preview only with the main CLI. Requires an imported Three.js WebGLRenderer with no options. Preserve existing render settings.'
}
// Keep common terms (NPC, memory, map) from overriding unrelated tools.
// Require a world entity and a requested operation before generic rendering.
function worldTask(q){
 const actor=/\bnpcs?\b|엔피[씨씬시신]|행인|엑스트라|몬스터|몹|경비병|적 캐릭터|주민|군중|\b(?:guards?|crowds?|enemies|monsters?|mobs?|background (?:pedestrians|extras))\b/i.test(q)
 const zone=/월드|맵|구역|지역|장면|스테이지|\b(?:worlds?|maps?|zones?|levels?|scenes?|cells?)\b/i.test(q)
 const thing=/사물|오브젝트|물체|상자|스위치|(?:^|\s)문(?:이|을|은|도|\s|$)|\b(?:objects?|entities|doors?|gates?|chests?)\b/i.test(q)
 const quest=/퀘스트|인벤토리|먹은 아이템|획득한 아이템|\b(?:quests?|inventory)\b/i.test(q)
 if(/창고|재고 관리|warehouse|stockroom|retail|inventory (?:tab|dashboard|spreadsheet)|supply chain/i.test(q)&&!zone&&!actor)return
 const state=/상태|진행|위치|좌표|변경|변화|\b(?:state|progress|position|coordinates?|changes?|changed)\b/i.test(q)
 if(/길\s*찾기|최단\s*경로|대화|채팅|동영상|영상 편집|애니메이션|저장하지|기억하지|(?:do not|don.t) (?:save|remember|track|record)|animation|\b(?:pathfinding|shortest path|dialogue|chat|conversation|video|texture|shader|glb|gltf|draw calls?)\b/i.test(q))return
 if(/\bgpu\b/i.test(q)&&!/gpu.{0,16}(?:널널|여유|idle|fine|underused)|cpu bound/i.test(q))return
 if(/이동|movement|move proposals?/i.test(q)&&/서버|플레이어|server|player/i.test(q)&&/검증|승인|validate|authori[sz]e|reject|verify/i.test(q))return 'movementHost'
 // Symptom reports often omit technical terms. Avoid inventing a CPU or GPU cause.
 if(/게임|오픈월드|게임내|\b(?:game|gameplay|three\.?js|webgl)\b/i.test(q)
    &&/사람\s*(?:많|몰|모)|인파|\bcrowd(?:ed|s)?\b/i.test(q)
    &&/끊|버벅|렉|랙|프레임|stutter|lag|fps|frame drop/i.test(q)
    &&!/gpu|cpu|렌더|그리기|연산|틱|시뮬|simulate|render|tick|\bnpcs?\b/i.test(q))return 'ask'
 if(!(actor||zone||thing||quest))return
 if((actor||quest||zone)&&/기록|저장|수집|record|capture|log\b/i.test(q)
    &&/매\s*틱|틱별|틱마다|per tick|every tick|each tick/i.test(q)
    &&/이벤트|사건|보상|입력|events?|rewards?|inputs?/i.test(q))return 'replayRecorder'
 if(/퀘스트|\bquests?\b/i.test(q)&&/보상|\b(?:rewards?|paid|pays?)\b/i.test(q)
    &&/두\s*번|중복|이중|두\s*개|twice|duplicate|double|paid again/i.test(q)
    &&!/이벤트로|이벤트\s*기간|두\s*배|double (?:quest )?rewards? (?:week|event)|bonus event|프로모션/i.test(q))return 'compareSchedules'
 if(thing&&/(?:다녀|돌아|다시\s*오|재방문|came back|come back|return|revisit|reenter)/i.test(q)
    &&/잠겨|잠겼|닫혀|닫혔|닫힘|리셋|reset|\b(?:locked|locks|closed|closes|shut)\b/i.test(q)
    &&/동네|마을|맵|구역|월드|게임|열어|열었|열린|\b(?:town|village|map|zone|level|game|opened|again)\b/i.test(q)
    &&!/현관|도어락|차고|스마트홈|garage|front door|smart lock/i.test(q))return 'worldMemory'
 if((actor||thing||state)&&/과거|되감|리플레이|(?:틱|초|분|프레임)\s*전|\b(?:replay|rewind|historical|(?:ticks?|frames?|seconds?) ago)\b/i.test(q))return 'timeline'
 if((zone||actor||thing)&&/(?:패킷|packet|동기화|재전송|전송|\b(?:re)?sync|\bsend\b|replicat)/i.test(q)){
  if(actor&&/미세|흔들|jitter|noise|tolerance/i.test(q))return 'visualSample'
  if(/유실|누락|손실|복구|주변|근처|변경|변화|예산|\b(?:loss|lost|missing|recover|nearby|changed|changes|delta|bandwidth|budget)\b/i.test(q))return 'deliveries'
 }
 if((actor||quest&&/보상|rewards?/i.test(q))&&/최적화|줄여|줄이|줄인|틱|업데이트|연산|schedul|optimi[sz]|tick|updates?|throttl|culling/i.test(q)
    &&/검증|비교|깨지|누락|중복|놓치|duplicate|verify|compare|miss(?:ed)?|breaks?|regression/i.test(q)
    &&(quest||/사건|이벤트|충돌|상태|events?|collision|state/i.test(q)))return 'compareSchedules'
 if(actor){
  if(/배경 군중|익명 군중|행인|엑스트라|군중.{0,12}(?:집단|묶어)|\b(?:ambient crowd|background (?:crowds?|extras|pedestrians)|anonymous crowds?)\b/i.test(q)
     &&/묶|단체|대표|그룹|개별|생성|표현|필요할|상호작용|promot|aggregate|group|individual|on demand|materiali[sz]e/i.test(q))return 'ambientCrowd'
  if(/좌표|위치|\b(?:positions?|coordinates?)\b/i.test(q)&&
     /(?:npc|엔피씨|엔피시)\s*(?:한|1)\s*명|\b(?:one|single|1) npc\b/i.test(q)&&
     !/패킷|전송|packet|send|저장|기억|복원|유지|변경|동기화|퀘스트|충돌|순찰|save|persist|restore|keep|sync|quest|collision|patrol/i.test(q))return 'direct'
  if(/인접|옆\s*(?:구역|맵|동네)|주변|멀리|원거리|먼\s|거리별|adjacent|neighbor|neighbour|distant|nearby|offscreen/i.test(q)
     &&/좌표|위치만|위치.{0,8}(?:보여|읽어|알려)|벡터|이동량|정밀도|간소화|positions? only|(?:show|read|track|display|get)\b.{0,46}\bpositions?\b|only (?:read |track )?(?:npc )?positions?|coordinates?|motion only|level of detail/i.test(q))return 'npcSimulation'
  if(/순찰|patrol/i.test(q))return 'patrol'
  const distant=/멀리|멀어|먼\s|안\s*보|밖에|원거리|화면\s*밖|off\s*screen|distant|far away|out of (?:view|sight)|farther|near (?:the )?(?:camera|player)|주변만|가까운/i.test(q)
  const cost=/렉|랙|끊|버벅|프레임|느려|연산|계산|업데이트|빈도|부하|줄여|틱|\b(?:lag|fps|frame rate|cpu|simulate|process|tick|updates?|tick rate|less often|less frequently|stutter\w*)\b/i.test(q)
  if(cost&&(distant||/많|수백|수천|마리|명|too many|hundreds|thousands|crowded|crowds?|군중|\d+\s*npcs?/i.test(q)))return 'simulation'
 }
 if((thing||actor||state)&&/공간별|구역별|셀별|공간\s*분할|spatial partition|per cell|partition by zone/i.test(q))return 'worldGrid'
 if((quest||thing||actor||zone&&state)&&/기억|유지|저장|초기화|리셋|사라|닫혀|닫힘|남게|다시 생|되돌아|날아|이어지|보존|persist|retain|remember|preserve|reset|forget|carry over|keep|lost|disappear|closes? again|sync.{0,32}across .{0,20}(?:maps|zones|levels)/i.test(q)
   &&(zone||quest||thing&&state||actor&&state||/열어\s*둔\s*문/.test(q)))return 'worldMemory'
 if(actor&&/최적화|버벅|끊겨|렉|랙|optimi[zs]e|stutter|laggy/i.test(q)&&!/렌더|해상도|픽셀|그래픽|resolution|graphics|render/i.test(q))return 'ask'
}

// Explain what the checked values mean and when the extra machinery loses.
const criteria={
 replayRecorder:['Reuse one event buffer across three ticks and retain the reward at tick 1.','Use an existing immutable trace if available. Limit each run to 1 MiB.'],
 compareSchedules:['Two runs made 15 calls each. Only one paid twice. The trace flagged tick 6, event index 1.','Requires two comparable traces. With one run, record a baseline first. This detects differences, not the root cause.'],
 npcSimulation:['Adjacent X moved from 12 to 17, then matched X=18 at entry on tick 6.','Read a few known actors directly. Sparse updates can be smaller.'],
 ambientCrowd:['One of 10,000 walkers became an NPC at the same position. 9,999 stayed grouped.','Use individual actors for unique histories or obstacle avoidance.'],
 worldMemory:['After reload, the same gate ID stays open in one zone and closed in the other.','Keep existing saves if IDs are already scoped.'],
 simulation:['11 ticks, three zones. 33 calls fell to 14 (11, 3, 0). No frame rate claim.','Profile rendering first if GPU-bound. Keep urgent cells active.'],
 timeline:['Reconstructed X before and at a stop','Use current state for live queries. Unrecorded history is unavailable.'],
 deliveries:['Full recovery after history overflow and gate open flag','Use existing replication if it already repairs gaps.'],
 worldGrid:['Nearby cell indices including negative X','Prefer a direct lookup in a small fixed scene.'],
 visualSample:['Emit initial sample, suppress jitter, send correction','Never approximate collision or authoritative state.'],
 patrol:['X at start, turnaround and return','Use pathfinding for obstacles.'],
 movementHost:['Accept wrong owner, valid owner and duplicate respectively','Requires trusted ticks, authentication and swept collision.']
}
export function worldEvidence(api){
 const [fixture,skipIf]=criteria[api]
 return {fixture,skipIf}
}
const worldHints={
 replayRecorder:['Capture facts and ordered events before clearing tick buffers. Export json(expectedTicks) locally.','Run farshore compare --strict before.json after.json on two runs with identical inputs and seed.'],
 compareSchedules:['Use farshore compare --strict before.json after.json with t, calls, facts, events, input ID and fixed seed per tick.','Reject a mismatch even if calls fell. Measure actual frame times separately.'],
 npcSimulation:['Keep full updates in detail and read adjacent XYZ via view.at(id,t). Pass urgent cells explicitly.','Compare positions at return and test an offscreen collision.'],
 ambientCrowd:['Use one lane per interchangeable crowd. Promote an interacting slot before assigning a quest.','Check the promoted ID and remaining population after reload.'],
 worldMemory:['Use stable IDs in private zones. Carry selected quest facts in a separate journey.','Leave and return. Check the door or quest and isolate equal IDs.'],
 simulation:['Use worldGrid and simulation once per tick. Keep urgent events active.','Compare CPU time on the same route and check wake-up state.'],
 timeline:['Record each tick with timeline(memory). Query history.at(t) within retention. Past data requires a recording.','Compare a tick before a turn or despawn with a known sample.'],
 deliveries:['Use subscriptions and deliveries with acknowledged cursors on authorized cells. Retry deferred packets.','Drop an update and compare repaired state and JSON bytes.'],
 worldGrid:['Give stable entities home cells. Query nearby XZ cells only.','Check negative coordinates and independent cell recovery.'],
 visualSample:['Bound visual position error only. Keep gameplay and collision state exact.','Measure maximum deviation and confirm immediate corrections at turns.'],
 patrol:['Sample patrol(a,b,oneWayTicks) at elapsed ticks on an unobstructed segment.','Check both endpoints and return direction.'],
 movementHost:['Use authenticated owner IDs, host ticks and a swept collision check. Supply your own transport.','Reject stale, duplicate and blocked moves.']
}
export const problemPaths=Object.freeze({
 "simulation": "threejs-npc-performance",
 "npcSimulation": "threejs-npc-position-prediction",
 "ambientCrowd": "threejs-interactive-crowds",
 "worldMemory": "game-state-reset-between-maps",
 "compareSchedules": "duplicate-quest-rewards",
 "deliveries": "game-state-sync-packet-loss"
})
export function worldPreview(focus,query){
 if(!focus?.startsWith('world:'))return
 const api=focus.slice(6)
 if(api==='direct')return {status:'skip',next:'Read the known actor directly in its own coordinate space. If already using worldMemory, use memory.at(id,t).'}
 if(api==='ask')return {status:'clarify',candidate:'farshore',question:/[가-힣]/.test(query)?'같은 장면에서 NPC 행동 계산만 멈추면 끊김이 줄어드나요? 줄면 계산 빈도를, 그대로면 렌더링 비용을 확인하세요.':'Does pausing only NPC logic help on the same route? If so, check update frequency. Otherwise profile rendering.'}
 if(!Object.hasOwn(worldHints,api))return
 const id=api==='worldMemory'?'world-memory':'world-runtime'
 const [next,verify]=worldHints[api]
 const imports={npcSimulation:'worldGrid,npcSimulation',simulation:'worldGrid,simulation',deliveries:'subscriptions,deliveries'}[api]||api
 return {id,api,skill:'farshore',...worldEvidence(api),use:"import {"+imports+"} from 'farshore-web-bridge/"+id+"'",skillFile:'scripts/docs/library/'+id+'.mjs',example:'farshore-start --example '+api,next,verify,guide:base+'solve/'+(problemPaths[api]||'worlds')+'.json'}
}

export function taskFocus(raw,{pair=false,renderer=false}={}){
 const q=normalizeGoal(raw)
 if(!q||unsupported(q)||intent(q)==='unrelated'||/유니티|언리얼|고도엔진|플러그인 없이 직접|\b(?:unity|unreal|godot|roblox|2d|minecraft)\b/i.test(q))return 'skip'
 const glb=inspectGLB(q)
 if(!glb&&heavyAsset(q)&&!/\b(?:fbx|obj|usd[z]?|gltf|stl)\b/i.test(q))return 'asset'
 const transition=crossingLag(q)
 const stream=!transition&&streamingTask(q)
 const align=alignTask(q)
 const physical=/(?:바닥|지면).{0,15}(?:빠[지져진졌]|추락|떨어[지져졌]|틈|벌어)|\b(?:fall\w*|drop\w*) through (?:the )?(?:floor|ground)\b/i.test(q)
 const check=!align&&!transition&&(boundaryCheck(q)||(pair&&physical&&boundaryCheck('두 맵 '+q)))
 if([glb,stream,transition,align,check].filter(Boolean).length>1)return 'ambiguous'
 if(glb)return 'glb'
 if(!align&&!check&&!transition&&!physical&&!pageTask(q)){
  const api=worldTask(q)
  if(api)return 'world:'+api
 }
 if(stream)return 'stream'
 if(transition)return 'transition'
 if(align)return 'align'
 if(check)return 'pair'
 if(/three\.?js|webgl/i.test(q)&&/계단\s*현상|톱니|안티\s*(?:앨리어싱|에일리어싱)|jagged edges|anti\s*aliasing|\bmsaa\b/i.test(q)&&
    !/끄기|꺼줘|비활성|disable|turn off|without|do not|don.t|keep|preserve|유지|건드리지|하지 마|프레임|렉|\bfps\b/i.test(q))return 'enhance'
 if(physical||/\bglb\b|GLB[가-힣]/i.test(q))return 'unknown'
 const question=renderingQuestion(q)
 if(question?.candidate==='threejs-mobile-performance'&&renderer)return 'inspect-renderer'
 if(question)return 'clarify'
 if(pageTask(q))return 'page'
 if(intent(q)==='repair'){
  if(/(?:해상도|화질|픽셀\s*비율).{0,10}(?:유지|그대로|낮추지|줄이지|건드리지|바꾸지|변경하지)|\b(?:preserve|keep|without (?:reducing|lowering|changing)|do not (?:change|reduce|lower)) (?:the |current |render )?(?:resolution|pixel ratio|visual quality)\b/i.test(q))return 'preserve-quality'
  return 'quality'
 }
 return 'other'
}

function similar(a,b){
 if(a.length<5||Math.abs(a.length-b.length)>1||!/^[a-z]+$/.test(a))return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+(a.length>b.length))===b.slice(i+(b.length>a.length))
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
const generic=new Set('an the build make create please how can with for from and to of in game 3d open world a around after my user be me 게임 만들어 만들어줘 하나 같은 실행 해줘'.split(' '))
const cityTerms=/도시|골목|마을|빌딩|고층|시가지|동네|경성|한양|거리[를에]?\s*(?:걷|산책)|\b(?:city|cities|cityscape|town|downtown|streets?|district|village|neighbou?rhood|buildings|skyscrapers|gyeongseong|seoul|ciudad|ville|stadt|cidade)\b/i
const specificTerms=/\b(?:grid|chunks?|streaming|terrain|camera|island|pathfinding|path|cache|debounce)\b|청크|지형|카메라|섬|로딩|길찾기|캐시/i
function weight(q,id,tokens){
 if(q.length===1&&q!=='섬')return 0
 if(q===id)return 9
 if(similar(q,id))return 7
 if(tokens.has(q))return 5
 for(const token of tokens){
   if(token.length<2)continue
   if(/[가-힣]/.test(q)&&q.startsWith(token))return 2
   if(q===token+'s'||q===token+'es')return 2
 }
 return 0
}
export function find(catalog,query='',offset=0){
 const clean=normalizeGoal(query).toLowerCase().normalize('NFC')
 const goal=intent(clean)
 if(goal==='unrelated'||goal==='cross')return []
 if(goal==='repair'&&catalog.quality)return offset?[]:['quality']
 const words=new Set(clean.match(/[\p{L}\p{N}]+/gu)||[])
 const terms=[...words].filter(w=>!generic.has(w))
 const world=/오픈[ -]?월드|\bopen[ -]?world\b|mundo abierto|monde ouvert/i.test(clean)
 const specific=specificTerms.test(clean)
 const city=goal||world||cityTerms.test(clean)||/^(blender|블렌더|glb)$/.test(clean)
 return Object.entries(catalog).map(([id,r])=>{
   const tokens=new Set((id+' '+r.tags+' '+r.en+' '+r.ko).toLowerCase().split(/[^\p{L}\p{N}]+/u))
   let score=terms.reduce((sum,q)=>sum+weight(q,id,tokens),0)
   if(id==='quality'&&preference(clean))score+=city?1:15
   if(id==='city'){
     if(!city)score=0
     else if(!specific)score+=12
     else score=Math.min(score,1)
   }
   if(world&&id==='chunks'&&/grid|chunk|청크/i.test(clean))score+=8
   return {id,score}
 }).filter(v=>!clean||v.score).sort((a,b)=>b.score-a.score).slice(offset).map(v=>v.id)
}

// Shared by the project CLI, portable skill and website. Return data, never execute it.
export function matchSkill(catalog,raw,focus=undefined){
 if(typeof raw!=='string'||raw.length>512)return null
 const q=normalizeGoal(raw)
 const task=focus??taskFocus(q)
 if(['skip','ambiguous'].includes(task))return null
 if(task.startsWith('world:'))return worldPreview(task,q)
 if(task==='enhance')return {skill:'threejs-mobile-performance',...enhanceHint}
 if(task==='asset')return assetQuestion(q)
 if(task==='clarify')return renderingQuestion(q)
 const result=(skill,guide,mode)=>({skill,...(mode?{mode}:{}),guide:base+'solve/'+guide+'.json'})
 if(task==='glb')return {skill:'blender-threejs-glb',guide:base+'glb/'}
 if(task==='stream')return result('threejs-world-streaming','threejs-world-streaming')
 if(task==='transition')return {...result('farshore','worlds'),scope:crossingHint}
 if(['pair','align'].includes(task))return result('farshore','worlds')
 if(task==='inspect-renderer')return {...result('threejs-mobile-performance','quality'),scope:'Inspect existing rendering first. No inferred quality change.'}
 if(task==='unknown')return null
 const [id]=find(catalog,q)
 if(id==='quality')return result('threejs-mobile-performance','quality')
 const mode=starterFor(q,id)
 if(mode==='cross')return {...result('farshore','worlds'),...starterPlan(q,mode)}
 if(!mode||existingProject(q))return null
 return {...result('farshore','threejs-game-starter',mode),...starterPlan(q,mode),next:'farshore-start --mode '+mode}
}

const catalog={"coalesce":{"tags":"dedupe duplicate request fetch promise api 같은 중복 요청 동시 호출 합치기","en":"Share identical in-flight requests","ko":"중복 요청 한 번만 실행"},"pool":{"tags":"batch concurrent parallel queue limit 동시 병렬 작업 대기열 일괄 제한 최대 처리","en":"Limit concurrent jobs in input order","ko":"동시 작업 수 제한"},"latest":{"tags":"race search input stale abort cancel 검색 취소 순서 최신 응답","en":"Ignore stale search responses","ko":"마지막 검색 결과만 표시"},"lru":{"tags":"cache memory eviction dispose texture 메모리 캐시 정리 텍스처","en":"Evict least recently used entries","ko":"오래 안 쓴 캐시 항목 정리"},"chunks":{"tags":"streaming grid tile terrain open world 청크 타일 월드 구역 이동 로딩","en":"Diff nearby world chunks","ko":"이동한 구역만 불러오고 해제"},"terrain":{"tags":"terrain island mountain ground 지형 산 섬 높이","en":"Seeded island with height queries","ko":"재현 가능한 섬과 지형 높이"},"camera":{"tags":"camera follow orbit zoom 카메라 회전 추적 줌","en":"Frame-rate independent orbit zoom","ko":"프레임 속도에 맞춘 궤도 카메라"},"path":{"tags":"pathfinding grid navigation bfs shortest route maze npc 길찾기 장애물 미로 경로 탐색","en":"Find a shortest path around walls","ko":"장애물을 피하는 최단 경로 찾기"},"stream":{"tags":"unload cleanup async asset loader streaming 로드 해제 리소스 비동기 취소","en":"Cancel pending loads and release stale assets","ko":"비동기 구역 로딩 취소와 자원 해제"},"ttl":{"tags":"ttl expiry expiration time cache 만료 시간 유효기간 캐시","en":"Expire cached values after a timeout","ko":"유효 시간이 지난 캐시 만료"},"debounce":{"tags":"typing keystroke resize delay 디바운스 타이핑 입력 지연 검색창","en":"Debounce bursts of search input","ko":"연속 입력이 멈춘 뒤 한 번 실행"},"city":{"tags":"blender glb district environment 블렌더 경성 한양 근대 골목 거리 동네 도시 마을 시내 산책 걷기 돌아다니는 역사 마을 gyeongseong seoul streets town village district explore playable cityscape","en":"Blender to Three.js walkable open world city starter","ko":"블렌더 도시 생성과 3D 오픈월드 걷기"},"quality":{"tags":"scroll jank 스크롤 fps graphics rendering stutter blurry pixel ratio 해상도 프레임 렉 랙 버벅 선명 고화질","en":"Diagnose scroll jank, low FPS or blurry 3D","ko":"스크롤 끊김과 3D 렉 진단·화질 조절"}}
const archives={"farshore":{"zip":"https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/farshore.zip","digest":"sha256:e059e08ee5ea880fdf5bcdc84b3ed87a93341d8886093f9379af71b33d3b5139","bytes":730355},"threejs-mobile-performance":{"zip":"https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/threejs-mobile-performance.zip","digest":"sha256:137be29e19b733ed1f47f52b27d49b37a0b413d1c55f4d8a004ebb9ee1a88eae","bytes":8787},"threejs-world-streaming":{"zip":"https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/threejs-world-streaming.zip","digest":"sha256:e341f914ae1a62c91408806ce1f700afbda0901bb328985939b89564caf34ab2","bytes":5912},"blender-threejs-glb":{"zip":"https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/blender-threejs-glb.zip","digest":"sha256:8a9633dca7c71fe43a4955e1c5a75e3a10d3b5354d9a2fec134cd47369437fc7","bytes":4704}}
export const searchModules=goal=>find(catalog,goal)
export function recommend(goal){
 if(typeof goal!=='string'||!goal.trim()||goal.length>512)return {status:'invalid',limit:512}
 const match=matchSkill(catalog,goal)
 if(!match)return {status:'skip'}
 if(match.status==='clarify'||match.status==='skip')return match
 if(match.cli)return {status:'match',...match}
 const {skill,mode}=match
 let check
 switch(skill){
 case 'farshore':
  check=match.example?'node scripts/start.mjs --example '+match.api:mode?'node scripts/start.mjs --mode '+mode:
   match.guide.endsWith('/worlds.json')&&taskFocus(goal)==='pair'?'node scripts/check.mjs --pair <first.json> <second.json>':null
  break
 case 'threejs-mobile-performance':check='node --test scripts/quality.test.mjs';break
 case 'threejs-world-streaming':check='node scripts/bench.mjs';break
 case 'blender-threejs-glb':check='node scripts/check.mjs <local-model.glb>';break
 }
 return {status:'match',...match,...archives[skill],...(check?{afterReviewInSkillFolder:check}:{})}
}
if(typeof process!=='undefined'&&process.versions?.node&&process.argv[1]){
 const {pathToFileURL}=await import('node:url')
 if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=recommend(process.argv.slice(2).join(' '))
  console.log(JSON.stringify(result))
  if(result.status==='invalid')process.exitCode=2
 }
}
