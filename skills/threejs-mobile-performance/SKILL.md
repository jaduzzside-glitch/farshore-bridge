---
name: threejs-mobile-performance
description: Diagnose low FPS, lag, stutter or a blurry canvas in an existing Three.js WebGL scene on mobile. Use for 렉 걸려, 화질 올려줘 and frame drops after loading. Excludes server latency, 2D images and video.
---

Check the existing animation loop, resize handler, post-processing targets and pixel ratio. Capture frame times and actual drawing buffer dimensions on a repeatable camera path after warm-up. Separate network loading, CPU work and pixel cost.

1. Test a lower pixel ratio on the same route. If timing barely changes, revert it and inspect draw calls, object churn and scene updates. Do not lower image quality on a CPU-bound scene.
2. If pixel cost matters, the bundled MIT module scripts/quality.mjs has no imports. Run `node --test scripts/quality.test.mjs` from this folder. For an authorized change, copy the module and scripts/LICENSE.txt together into an unused project directory and adapt the import. Preserve the existing loop.
3. Create the sampler once per viewport and recreate after a size, density or profile change. Choose smooth for lag, sharp for clarity, auto for both. Respect existing caps. For a composer or custom render targets, synchronize their dimensions with renderer changes. Do not alter XR framebuffers.

```js
import {quality} from './quality.mjs'
const sample = quality({width, height, dpr: devicePixelRatio, profile: 'auto'})
// In the existing loop, using milliseconds since the previous visible frame
const {ratio, fps, p95} = sample(deltaMs)
if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
```

Call sample(0) after a visibility pause. Compare the same route, device and viewport with and without the change. Report fps, p95 frame time and canvas dimensions with the visual tradeoff. State what remains untested. A blurry source texture requires a different fix.
