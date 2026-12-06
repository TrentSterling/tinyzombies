# Serial Buddy dispatch: reverse-order confirmation

The exact HTML from 54303b7 was unchanged. PC2 ran the baseline first in fresh muted Chrome profiles on the same RTX/Blackwell adapter, seed and disabled HTTP/Chrome GPU shader caches. The driver cache was not flushed. The baseline reached title in 135.859 s and split reached title in 72.400 s. The main Buddy promise was 123.924 s versus 58.378 s. The earlier candidate-first pair was 138.220 s versus 74.128 s. This reproduces the gain in either order on this system, not across platforms.

An instrumented WebGPU fixture compared full State, Counter and Props bytes across six cases: real ammo-cache claim, zero time step, completion, chooser, lab downing, and a fresh active frame after early-out scenarios. Every output hash and condition matched, no scratch words remained at the end of a pass, and no browser errors. In the cache case the real game code chose the first bot, reserved the cache through simulation time 105, and updated discovery bits. This is a controlled browser fixture, not a natural platform pause/resume or real controller test.

The 20 focused Node checks passed after adapting the source translator to the actual three phase bodies and fixing the render mock to honor the existing paired startup API. The separately invoked legacy heal-validity suite remains at the exact control's 26/45 with 19 pre-existing failures (old provenance assertion, missing geometry/combat/helper mocks and old checkpoint fixture); no new failures. Actual door/heal/revive are covered by the real GPU fixture reported earlier.

See [rendered horde pacing and screenshots](PC2-BUDDY-SERIAL-HORDE.md). Next: clean integration against current live main rather than merging experiment history, matched live-control smoke on a second browser/GPU stack, and repeat the startup and crowded-play gates before publishing. Do not treat PC2 browser results as tablet/Android proof.

Run: `node tools/measure-buddy-serial-pc2.mjs . <new-out> reverse --boundaries`.
