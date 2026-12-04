# PC2 Buddy LOS cursor carry (experiment only)

Based on c194ff8. Keep the LOS-only counted traversal and its original bounds, masks, candidate enumeration and early-hit behavior. Replace x/z (dynamic) and x/z/y (static) coordinate division/remainder with carried cursors. No other use of blocked or any production policy was changed. Returning to b458085 or reverting the index.html delta leaves the live build unchanged.

## Verified

- Ordered CPU oracle: 35,500 boundary and seeded cases, comparing the full visit stream and first hit across nested stock, linear div/mod and carry.
- Actual WGSL/WebGPU: 8,192 rays, 4,295 clear, exact three-way decision parity including the seven directed controls. These explicitly cover static occupancy/material variants, a synthetic dynamic door column at the masked height, clearance above the mask, world edge, negative-y empty queries and short segments. Exact helper and ray functions extracted from the three HTML sources; isolated fixture, not the real game loop.
- 18 rotated-order GPU samples on Chrome 158.0.8127.108 / NVIDIA Blackwell, each submitting 32,768 isolated rays. Median per batch: stock 0.9791 ms, linear div/mod 1.7275 ms, carry 0.9335 ms. Carry recovered the 76% synthetic regression from linear vs stock; carry was ~4.7% below stock on this workload only.
- First same-session full HTML cold pair, stock first then carry, cache-disabled fresh muted Chrome profiles. Exact stock b458085 title 87.114 s, Buddy async promise 79.1944 s; carry title 76.848 s, Buddy promise 69.0693 s. Both 61/61 unique startup steps, zero game, browser or WGSL errors. Raw arm label linear is the build slot, not the variant: verify the SHA. Linear and carry hashes differ.

Run from the candidate checkout:

    node tests/buddy-los-ordered-parity-pc2.mjs
    node tools/measure-buddy-los-carry-gpu-pc2.mjs <new-output.json>
    node tools/measure-buddy-los-linear-pc2.mjs . <new-output-directory> reverse

Keep isolated. The synthetic ray microbenchmark is not a frame-rate claim and is not matched gameplay, actual door-prop or revive/heal completion proof. Do not publish to main or production on this evidence alone. Android/device unchanged.

## Identical-state heavy game dispatch

    node tools/measure-buddy-los-linear-pc2.mjs . <new-output-directory> reverse --combat

The harness launches the exact two HTML documents in fresh muted Chrome, checks their served SHA-256 and 61 unique startup steps, then stops the render loop after title. Stock's exact State and Uniform words are captured once and passed as Uint32 bits to carry. Per scenario the fixture applies the same controlled player/squad setup, writes 640 deterministic live enemies and ordered spatial grid links into the real game buffers, clears occupancy/props, and resets State and Counters for each timed invocation of the exact Buddy GPU pipeline. This deliberately stresses hot visible LOS work; it does not evaluate aggregate GPU frame pacing or a real door interaction.

| Scenario (20 samples/arm) | Stock median Buddy | Carry median Buddy |
| --- | ---: | ---: |
| Combat | 19.933 ms | 17.195 ms |
| Revive goal selected | 20.368 ms | 17.575 ms |
| Heal goal selected | 20.262 ms | 17.444 ms |

All three exact full output State and Counter SHA-256 hashes matched. Identical input snapshot and uniform hashes are in both raw arms. This is one restored GPU tick per sample, not a test that finishes a heal or revival. A preliminary uncompensated run from two independently captured title states agreed on goals and counters but differed on full State hashes. The shared-input stock run independently reproduced all three of that earlier carry run's full hashes, and shared-input carry matched stock again. The earlier discrepancy does not reproduce under matched inputs.

This stock→carry run measured 81.640→68.852 s to title and 74.0525→61.2867 s on the Buddy asynchronous pipeline. A separate carry→stock run saw 68.959 vs 82.737 s to title and 61.369 vs 75.149 s on Buddy. These are local PC2 measurements, not portable guarantees.

## Ordinary muted opening

The unchanged carry source SHA-256 f87ba8c40f3bbce3aa9787bfc193cf173e23dcd9f5f0852fa495c9324559d1ed also passed a fresh headless Chrome opening using ordinary CDP click, movement, fire and reload inputs, not the controlled GPU fixture. After 31.783 s simulated: 4.088 m movement, 345 shots, 68 kills, all 108 voices loaded, no game/browser errors. Tab and speech fallback were silent; the existing mute and pause lifecycle controls also passed. This is a single candidate smoke, not a matched full-game frame benchmark.

    node validation/voice-combined-chrome-pc2.mjs . <new-existing-output-directory>

Unverified: longer real combat, real prop door occlusion during Buddy tactics, completed revive/heal interactions, frame pacing outside the isolated pass, other GPUs/browsers and device builds. No main, production or Android changes.
