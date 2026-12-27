---
name: threejs-mobile-performance
description: Compare scroll jank before and after edits with Playwright (스크롤 끊김, 버벅임) or diagnose low FPS, lag, stutter or a blurry canvas in an existing Three.js WebGL scene on mobile. Use for 렉 걸려, 화질 올려줘 and frame drops after loading. Excludes server latency, 2D images and video.
---

For scroll stutter with an existing Playwright page, run the bundled helper on an authorized disposable test page. No app edits or extra dependencies. Import from this skill's scripts directory. Wait for layout and fonts to settle, then use the same browser, content, viewport and starting position for both builds.

```js
import {scrollCheck, compareScroll} from './scripts/scroll.mjs'
const before = await page.evaluate(scrollCheck) // or pass {selector:'.feed'} as second argument
// Load the changed build, settle and repeat with identical options.
const after = await page.evaluate(scrollCheck)
console.log(compareScroll(before, after))
```

Each call scrolls down and back three times and attempts to restore position. Scrolling can trigger app handlers or lazy loads. Avoid live side effects. Check status before comparison. Use a single scrollable target with at least 100px below it. Skip snapping, virtualized or changing content. Options include distance (900 CSS px) and duration (1200 ms per pass). Compare only matching routes. The heuristic requires stable p95 within each run (max/min ≤1.2), separated ranges (faster maximum ≤85% of slower minimum), and no extra gaps over 50ms on the faster run. Report inconclusive results honestly. This samples scripted animation callback gaps. It cannot establish touch latency, GPU cost or what caused a stall.

For scroll or UI stutter on a regular web page, use `import {measurePage} from './quality.mjs'` in a temporary browser test. Run `await measurePage()` while repeating the same interaction for three seconds. Compare p95ms, largestGapMs and over50ms. The active tab must stay visible. These are animation callback intervals. Do not infer GPU frame rate or change resolution based on them.

For a Three.js app, check the existing animation loop, resize handler, post-processing targets and pixel ratio. Capture frame times and actual drawing buffer dimensions on a repeatable camera path after warm-up. Separate network loading, CPU work and pixel cost.

1. For a running Three.js WebGLRenderer drawing directly to its canvas, pause adaptive resolution and use the bundled probe. With a steady camera, call once from a temporary test control outside the animation loop. It needs a visible document and restores pixel ratio. Do not run inside a frame callback, against an XR session, or with a composer that owns its own render targets.

```js
import {probe} from './quality.mjs'
console.log(await probe(renderer))
```

Compare the original, 70% linear resolution, and restored samples. Repeat on another representative route. A change in baseline FPS greater than 15% is inconclusive. Only recommend lower resolution for a repeatable pixel-sensitive result. If a frame cap hides differences, use a heavier representative view. With a custom renderer, compare manually using its supported settings. If timing barely changes, revert it and inspect draw calls, object churn and scene updates. Do not lower image quality on a CPU-bound scene.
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
