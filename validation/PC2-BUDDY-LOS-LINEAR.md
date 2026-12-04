# Buddy LOS-only linear collision scan (PC2 experiment)

Based on eb2dfa4 and exact b458085 web production. The sole gameplay source change is an LOS-local helper called from `clearSegment7`. Sample spacing, cap, early clip, floating-point bounds, world boundary, dynamic mask, ordered occupied-cell checks, and the first-hit return are unchanged. Other collision queries still use `blocked`. No preferences, movement, AI, or desktop/Android configuration switches are modified.

The one-dimensional dynamic traversal visits x fastest, then z. The static traversal visits x fastest, then z, then y. The dimensions come from the original integer ranges, with explicit empty-range guards before division. No fixed cardinality assumptions or new touched voxels. The occupancy reads are read-only; the ordered pure test nonetheless compares every visited coordinate/mask and the early-hit point.

    node tests/buddy-los-ordered-parity-pc2.mjs
    node tools/measure-buddy-los-linear-pc2.mjs . <new-output-dir>

The first command ran 17,500 boundary-grid and 18,000 seeded randomized cases, including the seven exact Buddy LOS widths, vertical band boundaries, world margins, empty ranges, scripted dynamic mask hits, static occupancy, and clear traversal. It is a pure ordering/material-bit test, not actual bot-state equivalence. The timing harness serves true on-disk candidate HTML (no shader modifications through CDP), exact b458085 as original, and fresh muted Chrome profiles.

Do not promote this isolated experiment without GPU query parity and matched active gameplay (revive, heal, door occlusion, and combat), regardless of timing.

## Matched duration, one ordered pair

PC2 Chrome 158.0.8127.108, Nvidia Blackwell. Candidate first, stock second, separate fresh profiles with GPU cache disabled. Both reached title with 61/61 unique startup steps and zero browser/game or WGSL errors. Candidate HTML SHA-256 0ca54f7fde12ea88917ed49881d10e6e71898f0113ea4aa6e45101dc52312619; stock exact b458085.

| Arm | Buddy pipeline promise | Title |
| --- | ---: | ---: |
| Linear LOS traversal | 66.072 s | 73.719 s |
| Stock | 74.428 s | 82.121 s |

The measured improvement was 8.356 s (11.2%) on the Buddy promise in this ordered pair, not the larger result of disabling LOS. Reverse-order repetition and gameplay/GPU parity remain required for release. Five old suites (navigation, code-red navigation, deadweight navigation, heal validity, revive priority) fail in both arms with stale fixture script-count assumptions or an absent mocked mapleEasy94 symbol. Those runs are not parity passes.

## Opening smoke and release gates

The exact candidate SHA also completed a fresh muted PC2 Chrome normal opening driven through input: 31.850 s simulated, 4.088 m movement, 359 shots, 66 kills, no game/browser errors, all 108 voices loaded, existing mute/pause behavior verified. This is a single smoke test, not a matched replay, NPC tactical test, or frame-time comparison.

The linear helper introduces per-voxel integer division/remainder and may trade cold compile time for GPU time during crowded encounters. Before promotion, run paired steady-state GPU/frame timing in visibility-heavy gameplay and actual GPU query equivalence across dynamic doors, static voxel edges and empty ranges, then match targeting, revive/heal and occlusion behavior. An exact follow-up worth comparing is a single counted loop with carry through x, z and y cursors; this retains visit order without per-cell division/remainder. Do not assume it will also compile faster.
