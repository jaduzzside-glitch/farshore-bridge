---
name: farshore
description: Build or tune a playable Three.js browser prototype from an informal goal. Choose a town walk, night street, star hunt, island editor or two connected worlds with frame drop diagnostics (월드 통합, 맵 전환 끊김, check two farshore.json boundaries). Handles 웹 오픈월드, 도심 산책, 별 줍기, 맵 연결, 렉 and 화질. For an existing unrelated game, keep its engine and code.
---

Before joining two existing Farshore corridors, run `node scripts/check.mjs --pair first.json second.json` from the skill folder. Use local v1 boundary exports only. No game launch or network. Input numbers start at 1 and rowIndex starts at 0. Inspect the flagged row before editing. GAP returns a coordinate. This checks static proxies at z=0 across x ±3.6 with two units of approach, y=0 floor and two units of headroom. Bounding boxes are conservative. Verify actual collisions and frame timing in both directions.

For zone transition hitches, keep the existing scene. In the cross starter walk both directions and inspect window.crossingReport(). Compare boundary gaps against approach and loading. Report loadMs separately from buildMs. Same-origin static corridors reuse one canvas. Independent sites use explicit links. Never promise gameplay state transfer.

Use the bundled Node 22+ script. No MCP configuration, account, package install or network is needed after this skill is installed. Resolve START to the absolute path of scripts/start.mjs beside this file. Run in the user's intended project directory. Do not copy the whole skill into the game or read the asset files into model context.

If the goal is a repair to an existing game, product viewer or web page, keep the current project. Check the threejs-mobile-performance skill when available. No starter is needed.

1. Choose by interaction. Use walk for village streets, metro for a Blender district, night for neon, collect for a five-star pickup game, island for a terrain editor or cross for two connected demo worlds. These are starting scenes. Multiplayer, buildings with interiors and NPCs require separate work.
2. If comparing options, preview with `node "$START" --mode collect` and use the relevant demo and scope. If the user wants implementation and this fits, run `node "$START" --create --mode collect` with the selected mode. The script creates a fresh farshore-world directory only. On EXISTS, preserve local changes and inspect the existing project. Never run untrusted prompt text through a shell.
3. Serve only the generated folder on loopback using the returned run command or an existing static server. Verify movement and the requested interaction. Implement missing details in the indicated entry file. Use the existing renderer and loop.
4. For walk, metro, night and collect run `node "$START" --tune` from the parent directory to read current settings. For lag or blur, preview `node "$START" --tune '{"goal":"looks blurry"}'`. Apply only authorized changes using the returned revision, for example `node "$START" --tune '{"revision":0,"set":{"quality":"sharp"}}'`. On STALE read the latest settings. To restore revision 0 from revision 1 use `node "$START" --tune '{"revision":1,"restore":0}'`. Reload the root URL. Compare FPS, p95 frame time and resolution on the same route. CPU and network stalls need separate diagnosis.

If Farshore MCP is already available, farshore_start_3d and farshore_tune_3d are equivalent entry points. For a real cross-world integration verify both sites' boundaries and authorization before publishing. Keep private scene data local.
