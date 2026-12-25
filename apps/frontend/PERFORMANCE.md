# Mobile street performance

## Repeating the profile

1. Run `bun nx build frontend` and serve `dist/apps/frontend` with an SPA fallback to `index.html`. Use a local test build with mock games enabled.
2. In Chrome's device toolbar choose a 390 × 844 mobile viewport, touch input, DPR 3 and no CPU throttling. Select Auto quality and street view. Use the Classic London theme.
3. Open `/game/mock-oxford-circus?role=detective1&theme=classic`. Wait for the street to appear and leave the camera still. Repeat with `liverpool-street`, `camden-market` and `westminster`, then the animated title at `/`.
4. Select the full-screen WebGL canvas in Elements so it becomes `$0`. Run the snippet below in the console. Keep the tab visible. It counts WebGL draw calls across all passes for 90 animation frames after 30 warm-up frames, then restores the original methods. Discard a run with idle frames or a changing buffer size.
5. Repeat while dragging and on Beautiful. Check that shadow edges track the view.

```js
(async (canvas) => {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('Select the active WebGL street canvas first');
  const methods = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'];
  const saved = Object.getOwnPropertyDescriptors(gl);
  let draws = 0;
  const frames = [];
  const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
  try {
    for (const key of methods) {
      const draw = gl[key];
      gl[key] = function (...args) {
        draws++;
        return draw.apply(this, args);
      };
    }
    let last = await next();
    for (let i = 0; i < 120; i++) {
      draws = 0;
      const now = await next();
      if (i >= 30) frames.push({ draws, ms: now - last });
      last = now;
    }
  } finally {
    for (const key of methods) {
      if (saved[key]) Object.defineProperty(gl, key, saved[key]);
      else delete gl[key];
    }
  }
  const times = frames.map((f) => f.ms).sort((a, b) => a - b);
  return {
    buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    meanDraws: frames.reduce((n, f) => n + f.draws, 0) / frames.length,
    medianMs: times[45],
    p95Ms: times[85],
    idleFrames: frames.filter((f) => !f.draws).length,
  };
})($0);
```

To check startup allocations in a minified build, pause at the first statement of the app entry script on reload. Run this in the console, resume and inspect `window.multisampleRequests` once the street appears. Expect an empty array on Smooth. Reload without the breakpoint to remove the probe.

```js
(() => {
  const proto = WebGL2RenderingContext.prototype;
  const allocate = proto.renderbufferStorageMultisample;
  window.multisampleRequests = [];
  proto.renderbufferStorageMultisample = function (target, samples, format, width, height) {
    window.multisampleRequests.push({ samples, format, width, height });
    return allocate.apply(this, arguments);
  };
})();
```

## Baseline and results

Production builds before (`ed4748e`) and after the change ran in headless Chrome on an Apple M1 Pro using Metal. The viewport and touch input were emulated. The figures below are mean WebGL submissions per frame, including instanced draws and shadow passes. The last column counts frames that rendered the 1024 × 1024 shadow map.

| Scene            | Draws before | Draws after | Shadow passes before → after |
| ---------------- | -----------: | ----------: | ---------------------------: |
| Oxford Circus    |         85.0 |        70.5 |                      90 → 45 |
| Liverpool Street |         77.0 |        61.4 |                      90 → 46 |
| Camden Market    |         77.0 |        64.3 |                      90 → 46 |
| Westminster      |         47.0 |        41.1 |                      90 → 46 |
| Title            |         54.6 |        50.8 |                      90 → 45 |

All five scenes had a median frame interval of 16.7 ms in both runs. These short samples measure work submitted to WebGL. They cannot establish sustained phone frame rates, GPU time or battery use.

- **Startup.** Smooth used to request 780 × 1688 colour and depth buffers with four samples per pixel before switching to 390 × 844. All five screens now started at 390 × 844 with no multisample requests. The skipped RGBA16F colour buffer alone represents about 40 MiB of sample data (780 × 1688 × 4 × 8 bytes). Actual GPU memory depends on the driver.
- **Still camera.** Smooth can reuse a sun shadow less than 25 ms old. At 60 Hz, moving characters can show a shadow from the previous frame. At 30 Hz the map refreshes every frame. Camera motion and Beautiful always request fresh shadows. The visible scene still renders every frame.

For a physical phone, remote-inspect the same build and record the device, browser, refresh rate, graphics setting and buffer size. Compare several warm runs with the same route. Include a long ride, repeated street changes, rotation and a return from the background. Capture an uninstrumented performance trace for timing and check for sustained slowdowns after several minutes.
