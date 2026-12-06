# Serial Buddy dispatch: PC2 browser qualification

Experiment only. This is not the live web game or Android. The control is the exact eed943b LOS carry blob. The candidate keeps the three squad updates in the original 0, 1, 2 order and separates claim setup and final mirrors from the actor update. Earlier retries changing the loop bound alone did not help. Splitting does not run actors concurrently: later actors see earlier writes to team state and props, as before. This experiment uses existing zeroed counter words 121–127 as transient scratch, cleared before setup and after final mirrors. Do not use those words for persistent telemetry. The phase selector and all writes are GPU-side, no CPU readback between phases.

One same-session candidate-first pair: fresh muted Chrome 158.0.8127.108 profiles, browser HTTP and GPU shader caches disabled, seed 73129, real NVIDIA Blackwell WebGPU, no system driver cache flush. PC2 was occupied by existing Unity work. Exact served bytes hashed again in each browser. This one comparison is not a cross-machine guarantee.

| Metric | Exact carry | Serial split |
| --- | ---: | ---: |
| Navigation to title, in page | 138.220 s | 74.128 s |
| Primary Buddy createComputePipelineAsync pending | 126.226 s | 59.763 s |
| Startup steps completed | 61/61 | 63/63 |
| Dense open Buddy-only GPU median | 17.108 ms | 17.362 ms |
| Dense revive Buddy-only GPU median | 17.466 ms | 17.744 ms |
| Dense heal Buddy-only GPU median | 17.251 ms | 17.610 ms |

No browser/game errors. All three 640-zombie dense fixtures matched full State and Counter SHA-256, and six real Maple Street door and medical gates matched: closed heal/revive block, ordinary door toggle, next-tick interaction, completed heal and revive. These are not a whole-frame measurement, prop-reservation parity or normal play. The isolated Buddy stress was slightly slower, not faster.

The startup/world-upload unit tests passed (10). Seven render-sample mock cases also fail at the exact control with missing runPair, an existing harness issue. The single-entry medical source translator on this branch needs migration to the split entries; it passed on the control and is not counted as passing here. Actual GPU door and medical coverage is reported separately.

Next promote only after repeated paired startup timings, full rendered frame pacing, real cache reservation and early-exit behavior, and test-harness update. Keep main/live/Android unchanged while those gates are open.

Run under Node on PC2 with a unique output directory:
`node tools/measure-buddy-serial-pc2.mjs . <out> --combat --door-medical`
Add `reverse` to run the baseline first. Raw exact reports: pc2-buddy-serial-base.json and pc2-buddy-serial-candidate.json.
