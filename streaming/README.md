# Three.js open world streaming planner

[Try it in your browser](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-world-streaming.html#planner) · [Download MCPB](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/streaming-v1.0.0/farshore-threejs-open-world-streaming.mcpb) · [SHA-256](server.json)

For separately loadable terrain, compare a requested tile radius with the largest smaller radius within a resident tile budget. For a single GLB or shader stall, profile the scene first. No downloads, telemetry or project access at runtime.

Open the bundle in a compatible client or launch with Node 22+ from the repository. For stdio clients use an absolute path.

```json
{"mcpServers":{"world-streaming":{"command":"node","args":["/absolute/path/to/farshore-bridge/streaming/mcp.mjs"]}}}
```

Call plan_world_streaming with this input.

```json
{"size":64,"radius":2,"tileMiB":8,"budgetMiB":100,"route":[[0,0],[64,0],[128,0],[1024,512]]}
```

This route takes two steps east and teleports. Radius 2 needs 25 tiles (200 MiB) and 60 loads. Radius 1 uses 9 tiles (72 MiB) and 24 loads. Verify sight distance before reducing radius. The result assumes a fully loaded square on an unbounded XZ grid at each stop. Each step loads only cells outside the previous square. peakMove excludes the initial fill. Use measured resident cost per tile. Reserve memory separately for shared resources, the engine and in-flight work. No prediction of FPS or actual network transfers.

Run `node streaming/test.mjs` at repository root to compare the formula to the real grid implementation. Use [the streaming skill](../skills/threejs-world-streaming) for runtime integration.

## Live sessions

Use one tracker per world and grid configuration. Feed the same stops as the batch planner. Only the last cell and running counters persist. A stop in the same cell still counts toward the rebuild baseline. Request reports at checkpoints, outside the render loop.

```js
import {trackRoute} from 'farshore-web-bridge/stream-plan'
const tracker = trackRoute({size:64, radius:2, tileMiB:8, budgetMiB:100})
tracker.push(0, 0)
tracker.push(64, 0)
console.log(tracker.report())
```

For an existing file run `farshore stream 64 2 8 100 < route.json` with a JSON array such as `[[0,0],[64,0]]` (1–4096 pairs, up to 1 MiB). The CLI buffers the array locally. Only the live API has constant storage. Neither mode records exact paths for collision checks or replay.
