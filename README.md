# Farshore

**English** · [한국어](QUICKSTART.ko.md) · [npm](https://www.npmjs.com/package/farshore-web-bridge) · [Agent setup](INSTALL.md)

**Farshore helps developers and coding agents check performance and map connections in Three.js games.** Review proposed changes locally and compare replays to catch missed quests or duplicate rewards after an optimization.

## Is it a fit?

| Problem | What Farshore checks or demonstrates | What you still need to test |
|---|---|---|
| Crowds slow the game down | Update counts by zone and missed events | Frame times on the same route and device |
| A door resets after a map change | An example that saves and restores identical door IDs by zone | Save timing and load order in your game |
| Players fall between maps | [Floor coverage and headroom at the seam](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html) | Collision and travel in both directions |

## Try a browser example

**[Run the quest reward comparison](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.html)** · The baseline updates 33 times and pays once. Three attempts to reduce updates give different results.

| Updates | Observed at tick 6 | Decision |
|---:|---|---|
| 14 | Missing reward | Reject |
| 15 | Double payout | Reject |
| 15 | Recorded state and event order match | Measure performance next |

The last two runs have the same completion flag. Comparing payout requests in order reveals the duplicate. This example uses synthetic data. For your own game, capture both runs with the same inputs and random seed.

## Start in your project

Use Node.js 22.13 or newer. From your project directory, run

```sh
npm install farshore-web-bridge
npx farshore diagnose
```

The first command installs the package. The second inspects the project without editing source files. Read `next` in the result.

For example, `uncapped-dpr` means the renderer has no pixel ratio cap. A cap may soften the image. Compare frame times and image quality on the same route before keeping it.

- **Review** · Use `npx farshore plan` to inspect the proposed file and settings. Run the suggested apply command only after approving the change.
- **Verify** · Run `npx farshore verify` to check the change or `npx farshore rollback` to undo it. Static checks cannot measure FPS.
- **Compare replays** · Run `npx farshore compare --strict before.json after.json` to find the first difference in recorded facts or events.

## Examples by symptom

[NPC frame drops](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-performance.html) · [Nearby positions](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-npc-position-prediction.html) · [Interactive crowds](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-interactive-crowds.html)

[Doors reset](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-reset-between-maps.html) · [Duplicate rewards](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.html) · [Lost state updates](https://jaduzzside-glitch.github.io/farshore-bridge/solve/game-state-sync-packet-loss.html)

## Task guides

- [Diagnose a slow scene](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#diagnosis)
- <a id="capture-a-short-replay"></a>[Compare NPC updates and quest payouts](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#replay)
- <a id="publishing-a-portal-preview"></a><a id="connect-two-threejs-scenes"></a>[Check map seams and connect worlds](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#maps)
- <a id="world-memory"></a>[Persist world state and stream zones](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#memory)
- <a id="blender"></a>[Inspect Blender assets and reuse modules](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#assets)
- <a id="optional-local-mcp"></a>[Choose a skill or MCP tool](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#agents)
- <a id="editable-starters"></a>[Start a new game](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#starters)
- [Reuse a tested case](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/GUIDE.md#cases)

[Machine-readable examples](https://jaduzzside-glitch.github.io/farshore-bridge/solve/problems.json) · [Install](INSTALL.md) · [Data handling](DATA.md) · [Contribute](CONTRIBUTING.md)
