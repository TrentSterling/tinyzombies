# Combined web voice qualification, PC2

Build: exact index.html SHA-256 da9944078bf6be5759355918a3a0ea744bd0ca73084a0de1e72d77c68b746038. This branch combines the bounded voice queue and mute/pause/reset lifecycle; it does not change the experimental shader startup order or Rust/Android.

- Focused tests: node --test tests/voice-cadence.test.cjs tests/voice-preload.test.cjs (14 pass).
- Muted PC2 Chrome/WebGPU: normal title and click-to-play, 31.72 s of simulated combat, 4.09 m movement, 345 shots, 62 kills, zero reported browser/game errors.
- The real recorded voice bank decoded 108/108 clips. Reload and Level 1 Zombie Panic were two of the first four clips ready. At most four decode and four audio fetch operations overlapped.
- A 2.75 s decoded late-bank clip was actively playing before M and no longer active afterward. Unmute did not replay it. Escape cancelled a silent simulated native TTS callout. Repeated reload cadence and restart cancellation were also covered by the focused tests.
- Full browser replay: node validation/voice-combined-chrome-pc2.mjs GAME_ROOT NEW_OUTPUT_DIRECTORY (Node 24, Chrome from its standard Windows installation path, output directory must exist). Browser is muted and native TTS is a stand-in, not an audible or OS speech validation. An isolated Chrome profile, JSON and final PNG are written there. The original diagnostic seed remains 73129 and the normal startup shader path remains active.
- This is one Windows PC and browser/GPU setup. Android, other GPUs, audio audibility and production deployment were not verified.
