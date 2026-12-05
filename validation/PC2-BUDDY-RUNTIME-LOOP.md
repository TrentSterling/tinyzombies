# PC2 Buddy runtime loop bound (rejected experiment, 2026-12-05)

Start from exact carry checkpoint eed943b. The opt-in buddyloop=runtime substitutes min(3u,arrayLength(&C)>>5u) for the outer Buddy loop's 3u to test whether making the iteration bound depend on the real storage binding reduces compiler specialization. Runtime allocation is 512 bytes (128 counters) and is guarded to contain at least 96 counter words. All actual iterations, order, shader logic, and other pipelines remain the same. Default shader remains byte-equivalent to carry. This does not establish whether or not the compiler unrolled either arm.

Real muted Chrome 158.0.8127.108 / NVIDIA Blackwell WebGPU on PC2; matched seed 73129, unique fresh Chrome profiles, disabled HTTP and browser GPU shader caches, same-session baseline then candidate. PC2 was running other workloads (eight Unity processes visible with accessible status), not a quiet machine or driver-cache flush.

| Build | In-page title | Buddy createComputePipelineAsync pending |
| --- | ---: | ---: |
| Exact carry | 132.857 s | 121.131 s |
| Opt-in runtime bound | 140.713 s | 129.372 s |

Both completed 61/61 distinct startup steps with no browser, shader, or game errors. Exact HTML SHA-256 baseline f87ba8c40f3bbce3aa9787bfc193cf173e23dcd9f5f0852fa495c9324559d1ed; opt-in candidate 354335733b24f15497174ed372c340814fa155910b0a072a064ee440985747fa. Query and timing API traces in raw receipts.

The identical-state, 640-enemy dense open/revive/heal GPU fixtures matched full output State and Counter hashes in all three cases; per-arm medians 17.108/17.583/17.453 ms vs 17.183/17.460/17.401 ms. Real Maple door toggle and six medical gates matched including closed-frame blocks, completed heal and completed revive. These are controlled GPU fixtures and not normal-play frame pacing.

One pair shows no startup improvement; do not promote, or infer a repeatable slowdown from an occupied machine. Keep the experiment as a negative checkpoint, not a release. A stronger next experiment is three ordered phases (initial rescue/claim, serial per-agent dispatch, final mirrors/UI) with an explicit scratch contract and byte-level output gate, not another variant of an equivalent loop bound.

Run from this isolated checkout with an unused output directory:
node tools/measure-buddy-loop-pc2.mjs . <directory> reverse --combat --door-medical

Raw reports: pc2-buddy-runtime-loop-base.json and pc2-buddy-runtime-loop-candidate.json. No changes to main, the live site, Android, or user device.