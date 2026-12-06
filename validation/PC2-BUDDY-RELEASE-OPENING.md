# Tiny Zombies web release-candidate opening

This branch starts directly from release main b458085f6e727ced30faf28712c3ea620469bcda, without the rejected experiments. HTTP 200 at https://tront.xyz/tinyzombies/ returned exact main HTML (886,113 bytes, SHA-256 da9944078bf6be5759355918a3a0ea744bd0ca73084a0de1e72d77c68b746038). Opening panic and reload OGG and one breath FLAC matched their local counterparts byte-for-byte. Both arms ran from one local asset tree, with no Git asset changes. The prospective game HTML is byte-identical to the previously qualified serial Buddy candidate (SHA-256 0a1f842280303d87821725328ac03cbcdab0f02b659651737d2d01a480be7fd2). No live change was made.

One candidate-first comparison on PC2 NVIDIA RTX 5070 Ti / Chrome 158, seed 73129, fresh muted profiles, HTTP and Chrome GPU shader disk cache disabled; OS/driver cache not flushed. This is not another GPU or a typical warm reload. The comparison measures carry plus serial versus the live build; the separate carry controls isolate the serial split.

| Event, timestamp from page navigation | Exact live HTML | Candidate |
| --- | ---: | ---: |
| Title ready | 172.446 s | 63.414 s |
| Ordinary click accepted and game frame advanced | 172.513 s | 63.487 s |
| First sampled movement after deliberate W | 172.715 s | 63.599 s |
| Longest individual Buddy pipeline pending | 160.454 s | 49.454 s |

Both entered the normal Level 1 safe room from the title without state injection, accepted trusted browser mouse/keyboard events, moved the player in the engine state, rendered the room after that input, and accepted follow-up mouse firing. The opening-window peak awake count was 236 in each arm; near-density director was unavailable in this safe-room sample. Do not treat raw zeros as evidence of no nearby enemies. The screenshots are game-camera evidence, and the sampled state timestamps are not physical display latency. The previous rendered horde evidence covers pressure and pacing separately.

20 focused Node tests passed. See the test and receipts here, and the already measured serial split [A/B](https://github.com/TrentSterling/tinyzombies/blob/9512b2130faf557923f91e01db43d9c48c8ac9c5/validation/PC2-BUDDY-SERIAL-BOUNDARIES.md) and [horde captures](https://github.com/TrentSterling/tinyzombies/blob/5c0dfd2d193ac3783b4f6378850ef21432923a56/validation/PC2-BUDDY-SERIAL-HORDE.md).

Before promotion: in an already approved physical session, use a different real GPU/browser stack for exact release-versus-candidate Play, movement, firing and a normal encounter with genuine density samples. Keep separate cold and warm readings and preserve user browser/app data. Report backend, power and effective quality. Do not substitute the virtual display adapter or this host's software rasterizer. Keep Android native unchanged.
