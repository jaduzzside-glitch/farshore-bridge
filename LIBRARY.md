# Farshore Library · preview

[Make an island](https://jaduzzside-glitch.github.io/farshore-bridge/library/) · [Contribute](CONTRIBUTING.md)

Download a checkout of main. In the game root with Three.js installed, set KIT to the absolute path of the checkout's library/index.mjs. Use Node 22.13+. These commands work offline.

```sh
node "$KIT" search terrain
node "$KIT" presets
node "$KIT" plan terrain camera
node "$KIT" install terrain camera
```

In a root-level ES module with your existing Three.js namespace, scene, camera and lighting:

```js
import {terrain} from './farshore-terrain/terrain.mjs'
import {camera} from './farshore-camera/camera.mjs'
const options = {seed:17, amplitude:24, pitch:31} // or the downloaded JSON object
const land = terrain(THREE, options)
scene.add(land.mesh)
const rig = camera(THREE, view, {...options, radius:162})
const center = new THREE.Vector3()
// In your existing loop before rendering
rig.update(center, dtSeconds)
// Call land.dispose() on teardown.
```

The ground is Y-up, centered at the origin. land.heightAt(x,z) uses local coordinates. Water and lighting belong to the viewer. The camera expects an unparented camera and degrees for rig.rotate(dx,dy). Avoid competing controls. The installer does not edit the game loop. Remove your import lines before running `node "$KIT" undo terrain camera`. Unchanged managed folders move to .farshore-backup-* under the project. Changed folders block the entire operation. No other files are modified.

MCP clients with this checkout call farshore_library with action search, presets, plan, install or undo. Set FARSHORE_PROJECT explicitly for project operations. The published MCP Registry 0.3.1 bundle predates this preview. Only local node_modules/three versions 0.179.1, 0.180.0, 0.181.2 and 0.188.0 are enabled. Tests cover height against raycasts, camera time steps and rollback. The browser demo uses 0.180.0.

## Provenance
- [THREE.Terrain](https://github.com/IceCreamYou/THREE.Terrain/blob/cea97f08bd2bd259966d831a24bf52395d345f01/src/generators.js) by Isaac Sukin, MIT. Adapted DiamondSquare to a deterministic bounded grid, added island shaping and triangle height queries.
- [Sketchbook](https://github.com/swift502/Sketchbook/blob/62f4b7986fd1ce1e4f91daba89ef032c20a6ce55/src/ts/core/CameraOperator.ts) by swift502, MIT. Extracted orbit behavior and replaced frame-based smoothing with elapsed time. No physics engine or input manager required.

Each module includes the original license, Farshore license and a source receipt with file hashes. Retain the notices. No external scripts are fetched during installation.
