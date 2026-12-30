# Farshore

**Farshore is an open-source toolkit for developers and coding agents building Three.js games. Reuse tested code to reduce NPC updates and connect independently built 3D worlds.**

**English** · [한국어](QUICKSTART.ko.md) · [npm](https://www.npmjs.com/package/farshore-web-bridge) · [Agent setup](INSTALL.md)

Bring just the modules you need into an existing game. Compare replays before and after a change to see whether it altered quest progress or reward payouts.

## Design philosophy

**Once someone solves a problem, the next developer or coding agent should be able to reuse that work.** Farshore pairs code with runnable examples and failure cases. Even with a short request, an agent can check when a solution fits and when to skip it before reading a long manual or writing new code.

The same principle applies to worlds. Each game keeps its own scene and rules. A crossing can start with just a position and heading passed between them.

## What work can you save?

- **NPC optimization** · Reuse distance-based update schedules and compare replays to rule out candidates that miss or duplicate rewards.
- **World connections** · Use just two boundary exports to [find gaps and low ceilings](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html) before joining maps. Test character collisions and travel in both directions in the game.
- **Agent context** · An agent can read the [symptoms, examples and limits](https://jaduzzside-glitch.github.io/farshore-bridge/solve/problems.json) first and run a focused local check. Sending a short report can save the tokens needed to paste a whole project into a conversation.

## Both runs took 15 updates. Why did only one pass?

[Run the reward comparison in your browser](https://jaduzzside-glitch.github.io/farshore-bridge/solve/duplicate-quest-rewards.html)

In the example, two candidates reduce NPC updates from 33 to 15. Both complete the quest, but one requests the reward twice. **Farshore compares the order of events to catch a bug the completion flag misses.**

This example uses synthetic replays. In your game, record both runs with the same inputs and random seed. Measure frame times separately on the same route to check for a performance gain.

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
