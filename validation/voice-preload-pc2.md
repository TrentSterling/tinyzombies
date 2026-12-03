# Voice loading on first audible play

Compared against ad92e97 in an isolated PC2 checkout. The old voice bank schedules all 108 clip fetch+decode jobs at once. The candidate schedules at most four at a time, moves the first two bank entries plus Level 1 and Reloading into the initial set, and does not start the voice bank while audio is muted. Clip selection, fallback, cooldown and all assets are unchanged.

In headless PC2 Chrome, the actual game page with GPU startup replaced by a voice-only probe exercised the production preloader, local HTTP and real AudioContext.decodeAudioData: baseline/candidate peak outstanding jobs 108/4; both fully decoded 108 of 108 Ogg clips, including Reloading. This is a concurrency result, not a cold compile timing or a hardware/tablet playtest.

Run: node --test tests/voice-preload.test.cjs tests/voice-cadence.test.cjs tests/startup-yield.test.cjs. 20 passed; all three new tests reject baseline. The historical music79 and voicefiles89 exact-inverse/mock assertions fail identically on baseline and candidate.