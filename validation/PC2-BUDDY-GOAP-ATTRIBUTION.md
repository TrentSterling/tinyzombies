# PC2: does the Buddy GOAP search dominate startup?

Source for both arms: exact shipped Web HTML at b458085. No game source changes. The localhost Chrome harness wraps the WebGPU API via CDP and replaces the sole call to the bounded uniform-cost search with a zero-plan assignment in the diagnostic arm. Removing that call makes the workgroup planner arrays/switch unreachable from the Buddy entry point. The rest of the monolithic update, including its collision queries and normal buffer declarations, stays reachable. This arm is intentionally **not** behaviorally equivalent, is never a ship candidate, and is only brought to the title screen with no start input. Do not profile gameplay with it.

Run on PC2 (requires Node with fetch/WebSocket and Chrome installed at the standard program path):

    node tools/measure-buddy-goap-attribution-pc2.mjs . <new-output-dir>

Use `reverse` as the final argument with another fresh output directory to reverse execution order. Each arm uses its own new temporary Chrome profile, cache-disabled local HTTP, muted headless Chrome, the source document SHA check, shader inspection, startup stage count, and browser/game-error checks. Compare `createComputePipelineAsync-resolve` minus `createComputePipelineAsync-call`, not time to title. Raw receipts preserve the other startup stages separately.

The interpretation is bounded to this Chrome/browser backend and Nvidia Blackwell on PC2. The absence of a dominant speedup does not prove the planner is free or determine the exact compiler phase. Test separately with a reduced visibility/collision call graph, keeping it a measurement-only control until actual simulation parity is established.

## 2026-12-04 paired measurement

PC2, Chrome 158.0.8127.108, Nvidia Blackwell, fresh profiles, run order no-GOAP then unmodified. Both arms reported 61/61 startup stages, no WGSL compilation messages and no browser/game errors. Both served SHA-256 da9944078bf6be5759355918a3a0ea744bd0ca73084a0de1e72d77c68b746038.

| Arm | Buddy WGSL module validation | Buddy async pipeline | Time to title |
| --- | ---: | ---: | ---: |
| GOAP call suppressed | 38.5 ms | 82.466 s | 90.215 s |
| Unmodified | 36.5 ms | 77.730 s | 85.403 s |

The roughly 80-second stall persists without the planner, so removing that search alone does not fix startup. Do not read the 4.736-second difference as proof the planner improves compile time; this is one ordered pair, not a variance estimate.
