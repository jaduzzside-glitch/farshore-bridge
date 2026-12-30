# Farshore

[English](README.md) · **한국어** · [npm](https://www.npmjs.com/package/farshore-web-bridge) · [AI 도구 연결](INSTALL.md)

**Farshore는 Three.js 게임의 성능 병목과 맵 연결 문제를 점검하는 개발 도구입니다.** 개발자와 코딩 AI는 기존 프로젝트에서 변경안을 검토하고, 최적화 전후의 실행 기록을 비교해 퀘스트 누락이나 보상 중복을 찾을 수 있습니다.

## 내 문제에 맞는지 확인하기

| 겪는 문제 | Farshore로 확인할 수 있는 것 | 직접 확인할 것 |
|---|---|---|
| NPC가 많아지면 끊긴다 | 구역별 갱신 횟수와 누락된 이벤트 | 실제 기기에서 같은 경로의 프레임 시간 |
| 맵을 다녀오면 문이 닫힌다 | 구역별로 같은 ID의 문을 따로 저장하고 복원하는 예제 | 내 게임의 저장 시점과 복원 순서 |
| 두 맵 사이에서 캐릭터가 떨어진다 | [경계의 바닥과 통과 높이](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html) | 실제 캐릭터의 충돌과 왕복 이동 |

## 설치 없이 확인하는 예제

**[퀘스트 보상 비교 실행](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.ko.html)** · 기준 실행에서는 33번 갱신하고 보상을 한 번 지급합니다. 갱신 횟수를 줄인 결과는 다음과 같습니다.

| 갱신 횟수 | 퀘스트가 끝나는 시점의 결과 | 판단 |
|---:|---|---|
| 14회 | 보상 누락 | 제외 |
| 15회 | 보상 두 번 지급 | 제외 |
| 15회 | 기준과 같은 상태와 지급 순서 | 성능 측정 후보 |

두 번째와 세 번째 실행은 퀘스트 완료 표시가 같습니다. 지급 요청을 순서대로 비교해야 중복을 찾을 수 있습니다. 예제용으로 만든 기록을 사용했습니다. 내 게임을 검사하려면 같은 입력과 난수 시드로 변경 전후를 기록하세요.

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
