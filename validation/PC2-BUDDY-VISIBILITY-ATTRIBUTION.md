# PC2: does Buddy line-of-sight collision dominate startup?

Both arms serve exact shipped b458085 HTML. The localhost runner injects only a Chrome DevTools shader-descriptor probe, muting the browser and native speech, using a fresh profile for each arm and disabling the Chrome GPU shader disk cache. In the diagnostic arm `clearSegment7` is replaced by a data-dependent scalar predicate instead of a constant. All calling branches remain present in source and depend on runtime inputs, but `clearSegment7` can no longer reach the segment sampling loop and its collision helper. Other Buddy callers that use `blocked` directly retain their original source. This isolates reachability from the LOS path, not all occupancy work from Buddy.

This diagnostic is not a gameplay candidate. It goes only to title; do not dispatch a running game with it. There are no game-file changes. Comparison uses `createComputePipelineAsync-resolve` minus `createComputePipelineAsync-call`; WGSL validation and title appear separately.

    node tools/measure-buddy-visibility-attribution-pc2.mjs . <new-output-dir>

Use `reverse` as the final argument with a separate new output directory to reverse arm order. Both arms verify the served SHA and all startup stages, and require no WebGPU compilation messages or Chrome/game errors.

## Behavior-preserving next test

Specialize the Buddy LOS-only occupancy predicate while leaving all other `blocked` callers untouched. Keep the exact world boundary rule, f32 sample generation/rounding, dynamic column mask and bounds, static `occAt` bounds, and early-return on the first hit. Flatten each nested x/z or x/z/y traversal to a single loop over dimensions computed from the original low/high bounds with x fastest, preserving both visited cells and visit order. Keep the original dynamic-grid gate and empty ranges; never assume a fixed cell count or substitute DDA, whose visited samples can differ. Compare shader outputs for matched occupancy words, dynamic doors, blocked and clear medical paths, and map edges, then compare gameplay state through targeting, healing, revives, opening combat and Maple Street. Benchmark compile time independently with fresh profiles and alternate order before considering promotion.

## 2026-12-04 matched pair

PC2 Chrome 158.0.8127.108 on Nvidia Blackwell. Order: no-LOS then unmodified, separate fresh profiles. Both arms fetched the exact same b458085 document (SHA-256 da9944078bf6be5759355918a3a0ea744bd0ca73084a0de1e72d77c68b746038), reached title at 61/61 stages, with zero shader diagnostics and no browser/game errors.

| Arm | WGSL info | Buddy async pipeline | Title |
| --- | ---: | ---: | ---: |
| No LOS collision path | 35.9 ms | 48.401 s | 56.170 s |
| Unmodified | 38.8 ms | 78.826 s | 86.533 s |

The disabled visibility path cut 30.425 seconds (38.6%) from the Buddy pipeline promise in this ordered pair, leaving a large residual stall. This points to a high-value code region, not an exact backend-phase attribution: removing the traversal also changes optimizer reachability and input use. This does not show an equally large gain can be obtained while preserving collision or gameplay, and is not a release result.
