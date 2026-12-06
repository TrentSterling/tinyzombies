# Serial Buddy dispatch: rendered horde qualification

Matched real-game replay on PC2 Chrome/WebGPU, same seed 73129, same start (-19.5, 68.5), locked tier 0, 1280×720 and 4× MSAA. Browser was muted and used the original simulation, camera, input and renderer. Control eed943b exact HTML, candidate exact 54303b7 HTML. Different numbers of frames can fit inside the same wall-clock sampling window.

| Measured | Control | Serial split |
| --- | ---: | ---: |
| Frame submissions | 601 | 602 |
| Skips | 0 | 0 |
| Submission gaps p50 / p95 / p99 | 16.7 / 16.8 / 16.9 ms | 16.7 / 16.8 / 16.8 ms |
| Largest submission gap | 17.4 ms | 17.0 ms |
| Peak zombies within 8 m | 138 | 145 |
| Peak awake zombies | 2,133 | 2,130 |

No gaps over 20 ms and no reported errors in either arm. No regression observed against the 60 Hz cadence in this short matched run. This is app submission timing, not display presentation, uncapped frame-rate, handheld evidence, or proof of a speedup. Slight real-battle differences are expected; this run does not demonstrate deterministic combat. The separate controlled GPU fixtures are the source for exact combat/medical parity.

Game-camera screenshots were captured immediately after each measured route. The captures are matched by route and view, not pixel-identical snapshot tests.
- [Control screenshot](buddy-serial-horde/base.png)
- [Serial screenshot](buddy-serial-horde/candidate.png)
- [Control timing](buddy-serial-horde/base.json)
- [Serial timing](buddy-serial-horde/candidate.json)
