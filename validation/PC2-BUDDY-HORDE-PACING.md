# Tiny Zombies PC2 dense-street frame pacing

Fresh muted headless Chrome 158.0.8127.108, actual NVIDIA Blackwell WebGPU, stock b458085 first and carry f21cf55 HTML second. The page verified the served SHA-256 before each arm. Both arms used Maple seed 73129, normal horde mode, locked tier 0, 1280×720 internal pixels and 4× MSAA. No CSS-only size assumption, resolution governor, external room, or tablet. Run: node tools/measure-horde-pacing-pc2.mjs . <new-output-directory>; append reverse to invert order. The script emits raw callback/submission timestamps and pressure.

The fixture starts real scene simulation and positions the player once in the densest broad open street patch among an identical deterministic set of candidates, the same (-19.5, 68.5) for both arms. It does not move, spawn, or clone any zombie. Both worlds began with 8,192 living infected and 65 within eight meters. After two seconds of warm-up, fire and alternating backpedal drive the normal simulation and camera/render path through simulation time 12 seconds. Because simulation uses actual callback dt and parallel actor ordering, kills and positions need not be bit-identical; the independent fixed-tick and GPU Buddy parity fixtures cover correctness. Pressure below is sampled, not instantaneous exact maxima.

| Metric | Stock | Carry |
|---|---:|---:|
| Full rendered frame submissions, scored window | 601 | 601 |
| Backpressure callback skips | 0 | 0 |
| Submit-frame gap p50 / p95 / p99 (ms) | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 |
| Worst gap / gaps >20 ms | 16.8 ms / 0 | 16.9 ms / 0 |
| Peak live within 8 m | 143 | 141 |
| Peak awake within 20 m | 341 | 344 |
| Peak awake globally | 2,138 | 2,125 |
| Last sampled kills / shots | 158 / 313 | 160 / 312 |
| WebGPU / browser errors | 0 / 0 | 0 / 0 |

The paces match; headless Chrome is callback-limited to ~60 Hz in this setup. These are animation-callback timestamps tied to successful app submissions, not compositor presentation. The 20 observed in-game GPU timestamp updates per arm (snapshot changes, first stale sample excluded) have medians 6.45 vs 6.71 ms and peaks 17.57 vs 17.25 ms. The one ordered sample does not establish a live GPU win or regression; the earlier 640-enemy isolated Buddy pass is a separate metric. The near-count is a world-space bound, not an on-screen census. Do not claim 8,192 visible, 120 Hz, or Android performance from this test. No main/deploy changes.
