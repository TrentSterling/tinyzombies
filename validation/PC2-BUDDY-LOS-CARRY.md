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
