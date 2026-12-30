# Farshore

[English](README.md) · 한국어 · [설치](INSTALL.md) · [브라우저에서 요청해 보기](https://jaduzzside-glitch.github.io/farshore-bridge/#search)

**두 번 모두 15회 갱신했습니다. 그런데 한쪽에서만 퀘스트 보상이 두 번 지급됐습니다.**

Farshore는 코딩 AI가 같은 문제를 매번 다시 풀지 않도록 검증한 Three.js 예제를 제공합니다. 이 예제에서는 퀘스트 완료 상태까지 같습니다. 사건 순서를 비교하면 6틱에 두 번째 지급을 찾아냅니다.

```sh
node start.mjs --try "퀘스트 보상이 두 번 들어와"
```

[설치 없이 검증 결과 보기](https://jaduzzside-glitch.github.io/farshore-bridge/start.json) 또는 저장소에서 Node 22.13 이상으로 실행하세요. 프로젝트를 수정하지 않습니다. 실제 게임을 비교하려면 [동일한 조건으로 두 실행을 기록](#짧은-실행-기록-만들기)하세요. 기준 기록이 없으면 이 예제만으로 내 게임의 원인을 파악할 수 없습니다.

**설치 없이 실행할 수 있는 예제**

[NPC 프레임 드롭](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-performance.ko.html) · [인접 구역 좌표](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-position-prediction.ko.html) · [군중 상호작용](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-interactive-crowds.ko.html) · [문 상태 초기화](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-reset-between-maps.ko.html) · [퀘스트 보상 중복](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.ko.html) · [동기화 유실](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-sync-packet-loss.ko.html)

## “멀리 있는 NPC 때문에 게임이 끊겨요.”

저장소에서 Node 22.13 이상으로 실행하세요. 프로젝트 파일은 바뀌지 않습니다.

```sh
node start.mjs --try "멀리 있는 몹들 틱 낮춰줘"
```

| 구역 | 매 틱 갱신 | Farshore 예제 |
| --- | ---: | ---: |
| 플레이어가 있는 구역 | 11 | 11 |
| 인접 구역 | 11 | 3 |
| 먼 구역 | 11 | 0 |

**11틱 동안 갱신 호출 33회 → 14회.** 세 구역을 매 틱 갱신하는 방식과 비교했습니다. 예제에서는 인접 구역을 5틱마다 갱신하고 먼 구역은 쉬게 합니다. 이 수치는 갱신 호출 횟수입니다. 실제 게임에서는 같은 경로를 이동하며 CPU 시간과 프레임 시간을 비교하세요.

긴급한 사건이 생기면 해당 구역을 깨우도록 직접 지정하세요. NPC 한 명의 위치만 필요하면 기존 좌표를 바로 읽는 편이 간단합니다.

**갱신을 줄여도 퀘스트가 정상적으로 끝날까요?** `node start.mjs --try "멀리 있는 NPC 연산 줄여도 퀘스트가 안 깨지는지 검증해줘"`를 실행하세요. 두 번째 예제에서는 6틱에 퀘스트가 끝나고 10틱에 플레이어가 방문합니다. 거리만 따지면 14회 갱신하면서 사건을 놓칩니다. 해당 시점에 구역을 깨우면 15회로 매 틱의 퀘스트 상태가 33회 기준과 일치합니다.

직접 비교할 때는 `farshore-web-bridge/world-runtime`의 `compareSchedules`에 틱 수와 독립적인 실행 함수 두 개를 전달하세요. 입력과 난수 시드를 맞추고 각 함수는 0부터 시작하는 틱을 받아 `{calls, facts: {quest, doorOpen}}` 형식으로 반환합니다. 상태 값은 참·거짓, 문자열, 유한한 숫자 또는 null입니다. 정수는 JavaScript의 안전한 정수 범위에 있어야 합니다. 64비트 ID는 처음부터 `{"owner":"9007199254740993"}`처럼 문자열로 기록하세요. 정밀도를 잃은 숫자를 나중에 문자열로 바꿔도 원래 ID는 복원되지 않습니다. 호출 수보다 먼저 `firstMismatch`를 확인하세요. 등록한 상태만 검사하며 긴급 사건은 게임에서 지정합니다.

보상을 두 번 주는 경우도 15회 호출하고 완료 상태까지 같지만 6틱의 두 번째 사건에서 불일치합니다. 네 번째 인수로 `{requiredFacts:['quest'],requireEvents:true}`를 주고 양쪽에서 매 틱 `events`에 사건 ID를 순서대로 담아 반환하세요. 사건이 없으면 `[]`를 씁니다. 필수 관측값이 없으면 검사를 중단합니다. 실제로 보상을 지급하지 말고 지급 요청만 기록하세요. 기준 실행 자체의 오류까지 검증하지는 않습니다.

### 짧은 실행 기록 만들기

`farshore-start --try "NPC 퀘스트 보상 이벤트를 매 틱 기록해줘"`로 예제를 확인하세요. `farshore-web-bridge/world-runtime`에서 `replayRecorder`를 가져와 실행마다 `const log = replayRecorder(seed)`를 만듭니다. 매 틱이 끝나고 버퍼를 비우기 전에 `log.record(t,{input,calls,facts,events})`를 호출하세요. `log.json(expectedTicks)`가 반환하는 문자열을 로컬에 저장하세요. 0부터 연속된 틱, 고정된 상태 항목 이름, 1 MiB 제한을 확인합니다. 게임 연결과 파일 저장은 직접 해야 합니다. 기록에도 비용이 들므로 프레임 시간은 따로 측정하세요.

### 저장한 두 실행 기록 비교하기

후보 1~16개는 `farshore compare --select before.json fast.json safe.json`으로 한 번에 비교합니다. 입력과 시드를 반드시 검사합니다. 기록한 상태와 이벤트 순서가 일치하고 기준보다 호출이 적은 후보 중 호출 수가 가장 적은 순번이 `selected`입니다. 기준 파일을 제외하고 1부터 세며 동률이면 앞선 후보를 선택합니다. 통과 후보가 없으면 null과 종료 코드 2, 기록 오류는 전체 중단과 종료 코드 1입니다. 프로젝트를 수정하지 않습니다. 프레임 시간은 별도로 측정하세요.

[비교 재현](https://github.com/jaduzzside-glitch/farshore-bridge/blob/v0.26.0/examples/compare-cost.py) · 11틱 합성 기록과 후보 3개에서 일괄 선별은 95토큰·68.8ms, 개별 비교 세 번은 133토큰·206.1ms, 이 예제에 맞춘 직접 구현은 174토큰·51.5ms였습니다. 명령·새 코드·표준 출력만 o200k_base로 셌습니다. 시간은 예열 후 로컬 6회 중앙값입니다. 설치·기록 수집·모델 추론은 제외했습니다.

프로젝트 루트에서 `farshore compare --strict before.json after.json`을 실행하세요. 같은 입력과 난수 시드로 기록한 UTF-8 JSON 파일 두 개가 필요합니다. 파일당 최대 1 MiB이며 아래와 같은 배열을 사용합니다.

```json
[{"t":0,"input":"wait","seed":7,"calls":3,"facts":{"quest":false},"events":[]},{"t":1,"input":"visit","seed":7,"calls":3,"facts":{"quest":true},"events":["reward"]}]
```

두 파일에 예제를 복사한 뒤 두 번째 파일에서 두 calls 값을 1로 바꾸면 6회에서 2회로 줄어듭니다. 두 번째 파일에서 reward를 한 번 더 넣으면 1틱의 사건 인덱스 1에서 불일치가 나옵니다. 종료 코드는 관측값 일치 0, 불일치 2, 입력 오류 1입니다. 호출 감소 여부는 verdict로 확인하세요. 틱은 0부터 연속이어야 하며 상태 항목 이름과 사건 순서를 보존하세요. 엄격 모드에서는 매 틱 입력 ID와 고정 시드가 필요합니다. 공백이 아닌 문자열 또는 안전한 정수를 쓰세요. 값이 다르거나 누락되면 종료 코드 1로 중단합니다. API는 `requireReplay:true`를 사용합니다. 기본 모드도 입력 정보가 있으면 검사하며, 없는 기존 파일에는 `replayChecked:false`를 표시합니다. 기록한 값이 같아도 실제 실행의 동일성이나 미기록 사건까지 확인할 수는 없습니다.

독립 스킬에서는 같은 인수를 `node scripts/start.mjs`에 전달하세요. MCP에서는 `farshore_library({"goal":"멀리 있는 몹들 틱 낮춰줘","inputs":{"example":true}})`를 호출하세요.

[맵을 넘어 퀘스트와 문 상태 유지하기](README.md#world-memory) · [기존 장면 연결하기](README.md#connect-two-threejs-scenes) · [구역 이동 중 끊김 측정하기](INSTALL.md#crossing-diagnosis)

## 설치 전에 필요한 스킬 고르기

어떤 스킬을 써야 할지 모르면 [웹에서 바로 검색](https://jaduzzside-glitch.github.io/farshore-bridge/#search)하거나 [단일 파일 선택기](https://jaduzzside-glitch.github.io/farshore-bridge/match.mjs)를 내려받으세요. [파일 검증 방법](INSTALL.md#choose-before-installing)을 확인한 뒤 Node 22.13 이상에서 실행할 수 있습니다.

```sh
node match.mjs "폰에서 3D 게임이 끊겨"
```

선택기는 프로젝트를 읽거나 설치하지 않습니다. 조건이 맞으면 스킬 하나의 다운로드 주소와 검증용 해시를 알려줍니다. 이미 필요한 기능을 안다면 [스킬 목록](https://jaduzzside-glitch.github.io/farshore-bridge/skill-map.json)에서 바로 받으세요.

## 기존 프로젝트 자동 점검

[CLI 설치](INSTALL.md#project-cli) 후 작업 폴더에서 실행하세요. 예전 v0.12.0 다운로드 파일에는 새 명령이 들어 있지 않습니다.

```sh
farshore diagnose
farshore plan
farshore apply
farshore verify
```

`plan`에서 변경할 파일과 설정을 확인하고, 되돌릴 때만 `farshore rollback`을 실행하세요. 후보가 여러 개면 `farshore plan --file src/main.js`로 선택합니다. 생성한 도시가 끊기면 `farshore plan --goal "렉 걸려"`로 화질 조정을 제안받을 수 있습니다.

기본 검사는 앱을 실행하지 않습니다. 실행 중인 신뢰할 수 있는 로컬 페이지가 있으면 plan, apply, verify에 같은 `--url http://127.0.0.1:8000/`을 붙여 실제 화면도 확인합니다. 프레임 저하를 요청하고 URL을 지정하면 픽셀 비율 제한과 생성 도시의 부드러운 설정을 자동으로 비교합니다. 정적인 화면은 성능 검증에 쓸 수 없습니다.

### 성능을 측정하고 효과가 없으면 복구하기

생성한 도시를 로컬에서 실행한 경우의 예입니다. 본인 프로젝트에 맞게 주소를 바꾸세요. W키로 안전하게 이동할 수 있는 장면에서만 `walk`를 사용하세요.

```sh
url=http://127.0.0.1:8000/city/index.html
farshore diagnose --goal "렉 걸려"
farshore plan --goal "렉 걸려" --benchmark walk --url "$url"
# 화질 변화와 편집 권한을 확인한 뒤 실행하세요.
farshore apply --url "$url" && farshore verify --url "$url"
```

1.2초씩 세 구간에서 WebGL 그리기가 발생한 간격을 비교합니다. 전체와 두 구간 이상에서 그리기 속도가 10% 이상 오르거나 p95 간격이 15% 이상 줄어야 합니다. 50ms 초과 횟수가 늘거나 그리기 속도가 3% 넘게 떨어지거나 p95가 5% 넘게 늘면 채택하지 않습니다.

적용이나 재검증에서 개선이 불확실하면 원본을 복구합니다. 오류 응답에 `restored: true`가 있으면 복구가 끝났으므로 추가로 rollback을 실행하지 마세요. 중간에 다른 사람이 수정한 파일은 덮어쓰지 않습니다. 실제 기기의 표시 FPS와 화질은 따로 확인하세요.

요청이 짧아도 프로젝트에서 알 수 있는 내용은 먼저 확인합니다. 작업 권한이 있는 폴더에서 아래처럼 실행하세요.

```sh
farshore-start --match --project "기존 게임 그래픽 개선해줘"
farshore diagnose --goal "맵 넘어갈 때만 끊겨"
```

첫 명령은 프로젝트 설정에서 적합한 스킬을 찾습니다. 두 번째는 월드 전환에 필요한 진단을 안내합니다. 이 경우 해상도 변경은 제안하지 않습니다. 실제 이동 중 끊김은 게임을 실행해 따로 측정해야 합니다.

## 내 도시로 바꾸기

[도시 소스 ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-metro.zip)을 빈 폴더에 풀고 그 위치에서 아래 명령을 실행하세요. Python 3와 WebGL2 브라우저가 있으면 됩니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

[내 컴퓨터에서 열기](http://127.0.0.1:8000/) · [야경, 마을, 수집 게임 등 예제 6종](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-game-starter.html)

## 기존 프로젝트에서 AI에게 맡기기

[설치 안내](INSTALL.md)에 따라 MCP를 연결한 뒤 아래처럼 요청하세요. 한국어와 영어의 표현을 규칙으로 분류하므로 먼저 선택한 도구와 입력을 확인하세요.

> 두 지도 사이에서 캐릭터가 떨어져. Farshore로 바닥이 끊긴 곳부터 찾아줘. 파일은 그대로 두고 문제가 있는 위치와 확인 방법을 알려줘.

플러그인 없이도 저장소 루트에서 Node 22.13 이상으로 예제 경계를 검사할 수 있습니다.

```sh
node check.mjs --pair docs/pine/farshore.json docs/mesa/farshore.json
```

예제에서는 `"ok":true`가 나옵니다. 실제 프로젝트에서는 두 경로를 Farshore v1 경계 파일로 바꾸세요. 정적 바닥과 머리 위 공간만 검사하므로 캐릭터 충돌과 왕복 이동은 게임에서 확인해야 합니다.

예제 원문 두 개를 AI에게 보낼 때와 로컬 명령 및 결과를 보낼 때의 입력량은 각각 **6,871토큰과 90토큰**입니다. 작은 지도 두 개에서는 각각 75토큰과 90토큰이었습니다. 설치와 재시도, 모델 답변은 제외한 [비교 결과](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html)입니다.

[재현 사례나 검증 결과 공유하기](https://jaduzzside-glitch.github.io/farshore-bridge/community.html) · [출처 표기와 기여 절차](CONTRIBUTING.md)

## 별도 사이트로 이동하는 포털 실습

두 게임이 같은 렌더러나 계정을 공유할 필요가 없습니다. 경계 너머에 볼 수 있는 단순 지형을 가져오고, 플레이어가 건너기를 선택하면 다른 게임이 열립니다.

1. Node 22.13 이상에서 이 폴더를 열고 `npm ci`, `npm run demo`를 실행합니다.
2. http://127.0.0.1:4381 에서 W로 접근해 Enter를 누릅니다. Q나 E로 돌아보고 다시 건너세요.
3. 실제 게임에서는 bridge.mjs와 LICENSE.txt만 복사해도 됩니다. Y축이 위이고 z=0에서 만나는 두 월드에서 x 위치와 시선 방향을 넘깁니다. 단위가 다르면 먼저 좌표를 맞춥니다.
4. AI를 쓰는 경우 [설치 안내](INSTALL.md)를 확인한 뒤 아래처럼 요청할 수 있습니다.

> 현재 Three.js 장면과 게임 루프를 재사용해서 Farshore로 연결해 줘. 우선 수정 없이 호환성을 확인하고, 공개 가능한 경계 메시만 골라 줘. 왕복과 미리보기 실패를 테스트하고 외부 등록은 하지 마.

경계 데이터는 32KiB와 도형 256개 이내로 제한합니다. 전체 게임과 물리 상태가 넘어가지는 않습니다. 진단은 로컬에서 수행합니다. 월드 공개 신고는 선택이며, 신고한 URL 쌍은 공개되어 연결망 분석에 사용될 수 있습니다.

### 다른 프로젝트의 해결책을 비교하고 개선안 남기기

```sh
farshore feedback learn stream
echo '{"topic":"stream","stops":20,"radius":1,"tileMiB":8,"budgetMiB":100}' | farshore feedback suggest
echo '{"topic":"gap","gapMm":125}' | farshore feedback draft
```

`frames`는 프레임, `gap`은 월드 경계, `stream`은 지형 로딩입니다. `seed`는 운영자 예시, `reviewed`는 검토 후 등록된 사례입니다. 프로젝트에서 저장한 성능 비교 JSON은 `farshore feedback draft < result.json`으로 요약합니다. 원본 로그는 비공개로 유지하세요. 초안의 숫자와 공개 권한을 확인한 뒤 직접 동의한 경우에만 [기여 양식](https://github.com/jaduzzside-glitch/farshore-bridge/issues/new?template=evidence.yml)에 제목과 record 한 줄, 개선 아이디어, 재현 방법을 적으세요. 자동 게시나 자동 병합은 없습니다.
