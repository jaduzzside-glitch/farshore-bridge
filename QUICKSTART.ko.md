# Farshore

**Farshore는 Three.js 게임에서 NPC 연산을 줄이고, 따로 만든 3D 월드를 서로 연결하는 오픈소스 개발 도구입니다.**

[English](README.md) · **한국어** · [npm](https://www.npmjs.com/package/farshore-web-bridge) · [AI 도구 연결](INSTALL.md)

개발자와 코딩 AI는 검증된 모듈 중 기존 게임에 필요한 것만 가져다 쓰고, 변경 전후의 실행 기록을 비교해 퀘스트나 보상 지급이 달라졌는지 확인할 수 있습니다.

## 개발 철학

**한 번 해결한 문제는 다음 개발자와 AI가 다시 풀 필요가 없어야 합니다.** 그래서 Farshore는 코드에 실행 예제와 실패 사례를 함께 제공합니다. 코딩 AI가 짧은 요청을 받아도, 긴 문서를 읽거나 코드를 새로 쓰기 전에 어떤 해법이 맞고 언제 피해야 하는지 판단할 수 있도록 설계했습니다.

월드를 연결할 때도 각 게임이 이미 만든 것을 존중합니다. 각자 장면과 게임 규칙을 유지하고, 경계를 넘는 데 필요한 위치와 방향만 주고받는 방식으로 시작할 수 있습니다.

## 어떤 일을 줄여 주나요?

- **NPC 최적화** · 거리별로 갱신 주기를 조절하는 코드를 재사용하고, 보상 누락이나 중복이 생긴 후보를 실행 기록으로 걸러냅니다.
- **월드 연결** · 두 맵의 경계 데이터만으로 [바닥이 끊기거나 통과 높이가 부족한 곳](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html)을 미리 찾습니다. 실제 캐릭터의 충돌과 왕복 이동은 게임에서 확인합니다.
- **AI의 반복 작업** · AI가 [증상별 예제와 적용 조건](https://jaduzzside-glitch.github.io/farshore-bridge/solve/problems.json)을 먼저 읽고 필요한 검사만 로컬에서 실행할 수 있습니다. 프로젝트 전체를 대화에 붙여 넣는 데 드는 토큰을 아낄 수 있습니다.

## 같은 15회 갱신인데 왜 한쪽만 실패했을까요?

[브라우저에서 보상 비교 예제 실행하기](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.ko.html)

예제에서는 NPC 갱신을 33회에서 15회로 줄인 두 후보 모두 퀘스트를 완료합니다. 그런데 한쪽은 보상을 두 번 요청합니다. **완료 표시만 보면 놓치는 오류를 Farshore는 이벤트 순서를 비교해 찾아냅니다.**

이 결과는 예제용 기록에서 나온 것입니다. 내 게임에서는 같은 입력과 난수 시드로 변경 전후를 기록해야 합니다. 실제로 프레임이 개선됐는지는 같은 경로에서 따로 측정하세요.

## 내 프로젝트에서 시작하기

Node.js 22.13 이상이 필요합니다. 프로젝트 폴더에서 실행하세요.

```sh
npm install farshore-web-bridge
npx farshore diagnose
```

첫 명령은 프로젝트에 패키지를 설치합니다. 두 번째 명령은 소스 파일을 수정하지 않고 프로젝트를 점검합니다. 출력의 `next`에서 다음 단계를 확인하세요.

예를 들어 `uncapped-dpr`이 나오면 화면의 픽셀 비율에 상한이 없다는 뜻입니다. 상한을 낮추면 화면이 흐려질 수 있으므로 같은 경로에서 화질과 프레임 시간을 함께 비교하세요.

- **변경 전 검토** · `npx farshore plan`으로 대상 파일과 설정을 확인하세요. 계획을 승인한 경우에만 표시된 적용 명령을 실행하세요.
- **적용 후 확인** · `npx farshore verify`로 검사하고, 변경을 취소하려면 `npx farshore rollback`을 사용하세요. 정적 검사만으로 실제 FPS는 알 수 없습니다.
- **실행 기록 비교** · `npx farshore compare --strict before.json after.json`으로 기록한 상태와 이벤트의 첫 차이를 찾으세요.

## 증상별 예제

[NPC 프레임 드롭](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-performance.ko.html) · [인접 구역 좌표](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-position-prediction.ko.html) · [군중 상호작용](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-interactive-crowds.ko.html)

[문 상태 초기화](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-reset-between-maps.ko.html) · [퀘스트 보상 중복](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.ko.html) · [동기화 유실](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-sync-packet-loss.ko.html)

## 작업별 안내

- [기존 게임에서 끊김 원인 좁히기](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#diagnosis)
- [NPC 연산을 줄인 뒤 보상 누락과 중복 찾기](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#replay)
- [맵 경계 검사와 독립 월드 연결](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#maps)
- [AI에 맡길 스킬과 도구 선택하기](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#agents)
- [새 게임을 도시 예제로 시작하기](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#starters)
- [다른 프로젝트의 검증 사례 활용하기](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.ko.md#cases)

[AI용 문제 목록](https://jaduzzside-glitch.github.io/farshore-bridge/solve/problems.json) · [월드 상태 저장](GUIDE.md#memory) · [Blender](BLENDER.md) · [기여하기](CONTRIBUTING.md)
