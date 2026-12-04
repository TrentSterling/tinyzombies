# Buddy startup phase measurement (PC2)

Exact live b458085 HTML is served locally and hash-checked in-page. The test injects timings at the WebGPU API boundary via Chrome DevTools before navigation, with no edits to HTML or WGSL. Uses a fresh Chrome profile, disabled HTTP cache, real NVIDIA Blackwell GPU, and muted browser/audio. No GPU driver cache flush or system settings changes. Raw receipt: [pc2-webgpu-buddy-phases-b458085.json](pc2-webgpu-buddy-phases-b458085.json).

This run: Chrome 158.0.8127.108, 61/61 unique startup steps, zero errors, title 87.728 s in-page. Buddy shader module call 0.4 ms, getCompilationInfo 39.4 ms (zero messages), createComputePipelineAsync promise 80.035 s; promise invocation returned within the performance clock resolution. One instrumented runtime observation agrees with baseline 83–96 s title reads; it identifies API latency, not the internal driver/compiler phase, and cannot establish a Chrome regression or any other platform's behavior. No benchmark of gameplay.

The shader runs on each normal simulation step and updates teammate state, shots, revive claims, hazard and navigation behavior. Skipping it until ready is not equivalent to reaching first playable frame. A next experiment should first isolate expensive pipeline specialization and validate output on identical game state; a faster-looking title is not a substitute.

Run under Node 24 on PC2 from a dedicated checkout. Supply the checkout and a new isolated output folder:
`node tools/measure-buddy-pipeline-pc2.mjs <checkout> <existing-empty-output-folder>`
