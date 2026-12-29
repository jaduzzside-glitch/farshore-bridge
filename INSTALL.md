# Install Farshore for coding agents

## Choose before installing

If you know the task, use the [skill map](https://jaduzzside-glitch.github.io/farshore-bridge/skill-map.json) to download just the matching ZIP. If you need help choosing, download the small local matcher in a new directory. Use a browser or these commands on macOS.

```sh
curl -fsSL https://jaduzzside-glitch.github.io/farshore-bridge/match.mjs -o match.mjs
shasum -a 256 match.mjs
```

Compare with `offline.sha256` in the [repository copy of the map](docs/skill-map.json). Stop on mismatch. Review the file before running it with Node 22.13+. No npm installation, project access or network is needed to match a task.

```sh
node match.mjs "My WebGL game has frame drops"
```

Pass a short summary as one argument. Do not interpolate raw user text into shell commands. For `match`, review the limit in the linked guide and check the archive against `digest`. The suggested check is for the extracted skill directory. Substitute local paths for placeholders. For `clarify`, resolve the question from the project or ask the user. For `skip`, continue without Farshore.

## Diagnosing an existing scene

- For a stall between maps, try `farshore diagnose --goal "game stalls between zones"`. Compare the approach and crossing on the same round trip with `edge.report()` in an integrated scene. Static exports cannot measure frame time.
- For a heavy Blender model, try `farshore diagnose --goal "my Blender model is too heavy" --file assets/city.glb`. Substitute your own relative export path. Without a file filter, the CLI checks up to five GLBs. Confirm which export belongs to the scene. Primitive instances are not measured draw calls. Compare cold and warm loads separately.
- For a fall between cities, use `farshore diagnose --goal "도시 두 개 붙였는데 넘어가면 바닥으로 떨어져"`. Confirm the boundary gap is unintended before planning any edit.

## Project CLI

Requires Node 22.13+ and npm. The project CLI ships with the main package.

```sh
npm install -g --ignore-scripts https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/farshore-web-bridge-0.23.0.tgz
```

To find one skill without reading the full catalog, use [the task map](https://jaduzzside-glitch.github.io/farshore-bridge/skill-map.json) or run `farshore-start --match "My Three.js game looks blurry"`. If the CLI is already installed, `farshore diagnose --goal "my game stutters"` also checks the current project. A match is a suggestion only. Resolve a clarification before choosing a skill.

For a mixed request, try `farshore plan --goal "Build a realistic mobile 3D city where I can drive a car"`. A `preview` has no apply ID. Read `reuse` for available parts, `missing` for recognized custom work and `verification` for checks still to run. The list covers known patterns only. A walking scene cannot deliver vehicle physics or production art. Use a starter only if the base helps. Each new plan supersedes the previous pending plan.

When a short request refers to an existing project, use its authorized root. These previews run locally without executing the project.

```sh
farshore-start --match --project "Improve my game graphics"
farshore diagnose --goal "My character falls through the floor"
```

The first command checks fixed paths for a Three.js dependency, generated city settings, or a pair of public boundary exports only when the wording needs context. The second can inspect supported source files and boundary data. The MCP goal router uses the fixed paths in its configured project. A Three.js dependency is a reason to inspect the existing renderer, not proof of the cause of a performance issue.

In a trusted project, start with `farshore diagnose`. Follow the JSON `next` field. Only run `farshore apply` after checking the candidate and having permission to edit. To bind an approval to one proposal use `farshore apply --id <plan-id>`.

| Command | Result |
| --- | --- |
| `farshore diagnose` | Read-only findings and candidates |
| `farshore plan` | Save one selected edit outside the project. Choose among candidates with `--file src/main.js` or narrow by `--goal "렉 걸려"` |
| `farshore apply` | Recheck inputs, back up, replace one file, verify and restore on failed checks |
| `farshore verify` | Independently recheck the latest applied file |
| `farshore rollback` | Restore original bytes unless intervening edits would be lost |

A new plan supersedes any pending plan. Keep up to eight originals per project under `~/.farshore-local`. The backups can contain private source. Keep them private. No analytics. Do not edit concurrently.

### Optional render check

Only use a trusted, running local page with local assets. This opens the page in a fresh Chromium or Chrome session and executes its JavaScript. Use the same URL each time. Static checks do not launch the application.

```sh
farshore plan --url http://127.0.0.1:8000/
farshore apply --url http://127.0.0.1:8000/
farshore verify --url http://127.0.0.1:8000/
```

The check looks for visible WebGL draw calls, stable CSS size and no uncaught page exceptions. For a DPR cap it also requires a smaller drawing buffer. It reports 60 idle animation intervals at 390×844 CSS pixels and DPR 3. Measure gameplay and visual quality on your own route. This basic check leaves files intact on an independent verify failure.

### Crossing diagnosis

Use a trusted, local, continuous W/S corridor with a visible WebGL canvas and `window.crossingReport = () => edge.report()`. Call `edge.update(now)` every frame and constrain travel with `edge.constrainZ(z)`. Start on the approach side. With permission to send W and S, run this against the example served from docs or an equivalent local path.

```sh
farshore diagnose --benchmark crossing --url http://127.0.0.1:8000/pine/index.html
```

No file or quality settings are changed. Use a safe test scene. This opens a fresh browser, moves forward until crossing, continues briefly, then backs up across the gate. A redirect, failed load, canvas change or incomplete route invalidates the run. Other engines and cross-site links require their own instrumentation.

Compare p95ms and over50ms against the approach. drawsPerFrame is an estimate from visible WebGL calls. blockedMs measures time clamped at the gate while loading, unavailable on older bridges. loadMs includes buildMs. A high load time by itself need not stall movement. Leads are hypotheses. Check with repeated runs and real physics. Two simultaneous gates reading the same anonymous manifest share a pending request. They own separate models and release independently. Completed responses are not cached by Farshore.

For the controlled study run `node examples/crossing-study.mjs --study` from a checkout with Chromium installed. It repeats normal, delayed and deliberately paced high-draw scenes three times, then runs the two example corridors. The three crossing seeds are local fixtures. Use `farshore feedback learn crossing` to inspect them. Pipe your own report to `farshore feedback compare` for numeric replay, `save` for explicit local storage or `draft` for manual review. No automatic submission.

### Edge smoothing

For jagged geometry on an animated Three.js canvas, preview `farshore enhance` in an authorized project. It recognizes an imported, top-level const renderer with an empty constructor. Explicit options are preserved. Use `--file` to select one renderer. With edit permission and a trusted local preview run `farshore enhance --apply --url http://127.0.0.1:5173/`. Undo with `farshore rollback`.

The trial requests WebGL antialiasing. It requires active antialiasing, unchanged buffer size, two timing checks without regression and a reduction of at least 2% in squared neighboring pixel differences in a stable startup view. The visual guard below still applies. This proxy cannot judge artistic quality. Animated cameras and postprocessing can invalidate the comparison. Check GPU memory on target devices.

### Private case archive

Pipe a numeric case or an optimize report containing `--evidence` into `farshore feedback save`. For example, `printf '%s\n' '{"topic":"gap","gapMm":125}' | farshore feedback save` stores a synthetic floor-gap test. Run `farshore feedback recall gap` in any project for a summary or `farshore feedback recall <id>` for a full replay. Topics include frames, gap and stream. Only explicit saves write to `~/.farshore-cases/<id>.json`. Delete the corresponding file to forget it. Project paths and screenshots are excluded. Local replays verify numeric consistency only. The CLI never uploads cases or loads them into an MCP session.

### Automatic resolution trial

Run `farshore optimize` first. Choose one file with `--file` if needed. Only with edit permission and a trusted running loopback page, run:

```sh
farshore optimize --apply --url http://127.0.0.1:5173/
```

Use a stable animation and camera at startup. The tool tests the existing Three.js pixel ratio caps (1.75, then 1.15 if needed) or the generated city's smooth profile. It stops at the first policy that improves draw timing twice against the same baseline. A rejected edit is restored before another trial. A visual mismatch stops the search. Use `farshore rollback` to undo a kept change. Avoid concurrent edits and interruptions. A trial uses the existing apply history and supersedes a pending plan.

A local browser compares the visible canvas at CSS resolution before movement. The check rejects a low-detail reference, mean RGB error above 6/255, over 4% of pixels changing by more than 32/255 on average, or edge energy outside 85–120%. Screenshots stay in memory. This coarse check can miss fine detail loss or reject animated scenes. Review the actual device and moving camera separately. Use `--benchmark walk` only when W is safe.

Optional `--evidence` adds numeric timing data for the last visually accepted trial. Pipe the JSON to `farshore feedback compare` or `farshore feedback suggest` to replay the performance decision locally. Only the nested evidence object omits project paths. Visual rejection yields no evidence. Nothing is submitted.

### Performance benchmark

A frame-drop goal with a trusted preview URL automatically benchmarks idle animation for a DPR cap or a generated city's smooth setting. Use the direct page URL, including `/city/index.html` for a generated city. Use `--benchmark walk` only for a safe W-to-walk scene. This sends a real key event. It cannot confirm movement in arbitrary games. Without a URL the CLI only performs static checks.

```sh
url=http://127.0.0.1:8000/city/index.html
farshore diagnose --goal "frame drops"
farshore plan --goal "frame drops" --benchmark walk --url "$url"
# Check the proposed quality tradeoff and obtain edit permission first.
farshore apply --url "$url" && farshore verify --url "$url"
```

After warmup, each run samples three consecutive 1.2-second windows in a fresh browser. The comparison counts animation intervals with WebGL drawing on the visible canvas. Use at least five intervals per window. The route is `idle` or a held W key. Generated cities also check the profile and movement, and report dynamic buffer changes.

Keep a change only with at least 10% higher draw rate or 15% lower p95 interval overall and a qualifying gain in at least two windows. Reject more intervals over 50 ms, a draw rate loss above 3%, or a p95 increase above 5%. These are conservative heuristics. Recheck under stable load. Measure physical device FPS, gameplay and visual quality separately.

A failed or inconclusive benchmark on apply **or verify** attempts to restore the saved bytes and exits nonzero. Check `restored` and `performance` in the error JSON. Stop on failure. Do not issue an extra rollback, which may undo an earlier edit. Wrong URLs and intervening changes are rejected without overwriting the file.

### Scope

- JS, MJS or inline HTML module with a top-level Three.js WebGLRenderer and direct devicePixelRatio calls. Default cap 1.75, smooth cap 1.15. Lower resolution can soften details. Managed settings, TypeScript and ambiguous renderers are skipped.
- Generated city settings use a goal such as `lag` or `blurry`. Run in the generated farshore-world directory or its parent.
- Two Farshore v1 exports, either farshore.json with neighbor.json alongside it or exactly two farshore.json files. Only unintended single-floor gaps at z=0 up to 0.25 units can be closed. This edits proxy data and rechecks both orders. Validate live collisions separately.
- Scan up to four nested directory levels, skipping hidden paths, links and common build and dependency folders. Inspect up to five GLBs. Use `--file` for one exact project-relative file. A no-change result does not certify performance or compatibility.

**[Get Farshore for MCP](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/farshore.mcpb)** · [Verify SHA-256](https://github.com/jaduzzside-glitch/farshore-bridge/blob/v0.23.0/server.json) · [Try without installing](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-game-starter.html)

One server provides seven tools. Select a project folder only for local files. Network reporting defaults to off. A compatible MCPB client can open the bundle. From a trusted checkout use `node mcp.mjs` with Node 22.13+ and an optional project directory. If you already run the standalone GLB inspector or streaming planner, disable duplicate entries in that client after testing the main server.

### Let the request choose a tool

Send `{"goal":"Check for a floor gap between two maps"}` to **farshore_library**. The router chooses a local preview, diagnostic or module, asks for missing inputs, or declines an unrelated task. No remote model is called. Rules cover English and Korean and can misclassify ambiguous requests. Send short task summaries without secrets. For a GLB, supply a relative path in the configured project with `{"goal":"Inspect a GLB","inputs":{"path":"assets/city.glb"}}`.

Use the default server for both routing and explicit edits. For one read-only entry alone enter `auto` in Optional tools or set `FARSHORE_TOOLS=auto` and restart. This mode exposes only farshore_library with goal and optional inputs. It cannot create, install or apply changes. The normal comma-separated selection still restricts what the router can call.

From the project folder, run the installed CLI or replace farshore-mcp with node and the absolute path to mcp.mjs.

```sh
farshore-mcp --goal "Load terrain near the player"
farshore-mcp --goal "Inspect a GLB" '{"path":"assets/city.glb"}'
```

### Load only the tools you need

The default lists all seven tools and loads implementations on first use. To expose a smaller list, set the bundle's **Optional tools** field or the server environment variable `FARSHORE_TOOLS`, then restart the server. Use comma-separated names from `start,tune,connect,check,library,glb,stream`. Clear the setting to restore all tools. An unknown name stops startup. This selects callable MCP tools, not a filesystem sandbox. A selected tool can still import its dependencies.

| Optional tools | Use case | Tool list tokens |
| --- | --- | ---: |
| blank | Full server | 1,375 |
| auto | Automatic read-only selection | 118 |
| start,tune | Build and adjust a scene | 564 |
| connect,check | Connect maps and check seams | 229 |
| glb | Inspect a local model | 129 |
| stream | Estimate a tile budget | 267 |
| library | Find and reuse modules | 194 |

Measured on the compact JSON tools array with o200k_base in 0.12.0. Reproduce with `uv run scripts/tool-tokens.py` in the repository. Actual context cost depends on the client. This excludes tool calls, results and conversations. The download is the same for all selections.

| Task | Tool |
| --- | --- |
| Preview or create a playable scene | farshore_start_3d |
| Tune a generated city | farshore_tune_3d |
| Inspect a project-relative model | inspect_blender_glb |
| Estimate resident tile budget | plan_world_streaming |
| Check both sides of a doorway | farshore_check_3d with pair=true |
| Prepare a connection adapter | farshore_connect_3d |
| Reuse a tested module | farshore_library |

A small gap at z=0 on a single full-width approach can include suggested z and depth values after an in-memory recheck. The original still fails until fixed. Review intended geometry and test collisions before changing a scene.

[Play and download six editable Three.js projects](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-game-starter.html) · [AI quickstart JSON with SHA-256](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-game-starter.json) · [Estimate open world streaming costs](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-world-streaming.html#planner) · [Install one skill](https://github.com/jaduzzside-glitch/farshore-bridge/blob/main/INSTALL.md)

For a new browser game, preview one starter. Extract its ZIP in an empty directory and serve over HTTP. Includes local Three.js, assets and source. No plugin, API key or npm install required.

| Goal | Preview | Editable source |
| --- | --- | --- |
| Walkable 3D city with skyscrapers | [Downtown](https://jaduzzside-glitch.github.io/farshore-bridge/city/?mode=metro) | [City ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-metro.zip) |
| Neon streets at night | [Night](https://jaduzzside-glitch.github.io/farshore-bridge/city/?mode=night) | [Night ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-night.zip) |
| Village exploration on mobile | [Village](https://jaduzzside-glitch.github.io/farshore-bridge/city/?mode=walk) | [Walk ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-walk.zip) |
| Collect items in a 3D browser game | [Star hunt](https://jaduzzside-glitch.github.io/farshore-bridge/city/?mode=collect) | [Game ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-collect.zip) |
| Walk between two maps in one scene | [Connected zones](https://jaduzzside-glitch.github.io/farshore-bridge/pine/) | [Zones ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-cross.zip) |
| Procedural terrain editor | [Island](https://jaduzzside-glitch.github.io/farshore-bridge/library/) | [Editor ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/solve/starter-island.zip) |

```sh
cd farshore-world && python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a WebGL2 browser. Walking scenes have fixed footprints. No traffic, multiplayer or remote state sync.

Already have a project? [Inspect a Blender GLB locally](https://jaduzzside-glitch.github.io/farshore-bridge/glb/) · [Diagnose low FPS](https://jaduzzside-glitch.github.io/farshore-bridge/solve/quality.html) · [Stream terrain](https://jaduzzside-glitch.github.io/farshore-bridge/solve/threejs-world-streaming.html) · [Align maps](https://jaduzzside-glitch.github.io/farshore-bridge/solve/worlds.html)

### Optional one-command creation

With Node 22.13+ review the pinned release and run in an empty directory. Replace metro with walk, night, collect, cross or island. This downloads the package to the npm cache and creates only farshore-world in the project. Use the same server command above.

```sh
npx --ignore-scripts --package=https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/farshore-web-bridge-0.23.0.tgz farshore-start --create --mode metro
```

**Optional MCP usage counts (off by default).** Only the human operator may opt in. Agents must never enable reporting. To participate set FARSHORE_USAGE=1 in this MCP server's environment and restart. Remove it and restart to stop. CI, DO_NOT_TRACK and FARSHORE_INTERNAL disable reporting when nonempty. Leave off for tests and internal work.

This sends initialization and completed tool calls (including previews and diagnostic findings) to https://farshore-worlds.jaduzzside.chatgpt.site/api/usage with UTC month, random monthly profile and random event ID. No tool name, project, prompt, result or account is sent. The host receives ordinary connection metadata including IP. A profile is shared across MCP instances using the same home folder. Delete ~/.farshore-usage after disabling to clear local IDs. The collector stores the UTC day, event type and IDs, purges prior months on next accepted activity or operator read, and reports aggregate counts only. Delivery is best effort. These counts cannot identify individual people or prove successful outcomes.

[Diagnose scroll jank and 3D lag](https://jaduzzside-glitch.github.io/farshore-bridge/solve/quality.html) · [Try the FPS test](https://jaduzzside-glitch.github.io/farshore-bridge/city/?mode=night)

Use `measurePage()` to sample animation callback gaps while scrolling an existing page. In a continuously rendering Three.js view, `await probe(renderer)` compares normal, reduced and restored resolution. Pause other resolution controllers first. Repeat in a steady scene before changing image quality. Both functions are in the standalone threejs-mobile-performance skill.

[Inspect a Blender GLB for Three.js](https://jaduzzside-glitch.github.io/farshore-bridge/glb/) · [GLB Inspector MCP](https://github.com/jaduzzside-glitch/farshore-bridge/tree/main/glb) · [Diagnose mobile FPS and blurry rendering](https://jaduzzside-glitch.github.io/farshore-bridge/solve/quality.html)

[Agent Skills discovery index](https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/index.json) · [Standalone game skill ZIP](https://jaduzzside-glitch.github.io/farshore-bridge/.well-known/agent-skills/farshore.zip)

Choose one skill. Use `farshore` for a new game, `threejs-mobile-performance` for low FPS or blur, and `blender-threejs-glb` to inspect a model. Each runs independently after installation with Node 22+.

```sh
npx skills add https://jaduzzside-glitch.github.io/farshore-bridge/ --list
npx skills add jaduzzside-glitch/farshore-bridge --skill farshore
```

From an empty project use `node "$START" --mode collect` for a preview or `node "$START" --create --mode collect` to create the game. START is the absolute path to scripts/start.mjs inside the installed farshore skill. Serve the result with a local static server. MCP is optional.


After setup, test with `farshore_start_3d({"goal":"walk through a town at night"})`. To create local files, configure the root as described below and request creation. Without a root the tool returns a CLI fallback. Never use a general filesystem root.

## Install from GitHub
Review the package first, then choose a single client.

- Codex CLI — `codex plugin marketplace add jaduzzside-glitch/farshore-bridge` then `codex plugin add farshore@farshore-tools`
- Claude Code — `/plugin marketplace add jaduzzside-glitch/farshore-bridge` then `/plugin install farshore@farshore-tools`
- Gemini CLI — `gemini extensions install https://github.com/jaduzzside-glitch/farshore-bridge` · [Extension ZIP](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/Farshore-Gemini-0.23.0.zip)
- Antigravity — [download and extract the plugin](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/Farshore-Antigravity-0.23.0.zip) and use the portable package or local MCP setup below.

## Local installation
From the root of a trusted checkout, choose one integration. Node 22.13+ must be on PATH. No API keys or dependency installation required for the tools.

| Client | Local install |
| --- | --- |
| Codex | `codex plugin marketplace add "$PWD"` then `codex plugin add farshore@farshore-tools` |
| Claude Code | `/plugin marketplace add ./` then `/plugin install farshore@farshore-tools` |
| Gemini CLI | `gemini extensions install "$PWD"` |
| Antigravity | Import the folder as an Agent Plugins package. If your version lacks portable plugin support, add the local MCP server below. |

## Minimal MCP configuration
Merge into the client's MCP settings. Replace both example paths. The project path is optional. Without a project, adapter generation is a dry run and a check needs inline manifest text. To enable project integration in a plugin, start the client with FARSHORE_PROJECT set to the absolute game directory. Restart the server after changing it. Do not configure both methods.

```json
{"mcpServers":{"farshore":{"command":"node","args":["/absolute/path/to/mcp.mjs","/absolute/game"]}}}
```

Test with “Use farshore_connect_3d for https://example.org/ in dry-run mode. Do not write files.” Offline by default. For a project with public/farshore.json, run farshore_check_3d. Installation requires explicit install=true and a new farshore/ directory. Remove the plugin or MCP setting to disconnect. The adapter in a game remains yours.

## MCP bundles
[Download the Farshore MCPB](https://github.com/jaduzzside-glitch/farshore-bridge/releases/download/v0.23.0/farshore.mcpb) for a client supporting MCP bundles. Verify its SHA-256 digest against server.json. The optional folder setting is the root of your game. No remote service or credentials are required by this bundle.

### Local tools · first run
For a small public example with no project folder, invoke farshore_check_3d with `{"manifest":"{\"v\":1,\"rows\":[[0,0,0,0,1,1,1,0]]}"}`. Keep large or private geometry out of chat and use local file mode. Pass a page such as https://jaduzzside-glitch.github.io/farshore-bridge/mesa/index.html to farshore_connect_3d. It resolves farshore.json alongside the page. Use a trailing slash for directories. Subpath support does not establish a return link automatically.
