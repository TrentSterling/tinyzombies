# Maple Street soundtrack stall recovery

Baseline: 23ee4e77f1700a3ea1d8682e3d22312ccdcdfb60. Only six lines
added to the scheduler. Skip elapsed eighths on the currently selected tempo,
then use the existing lookahead. Keep the arrangement, phase, pause/mute fades,
voice-bank fetch and sound-effect paths unchanged. No simulation or horde change.

Run `node --test tests/maple-music-gap.test.cjs` for exact JS and mocked
Web Audio. An independent five-second-gap replay from audio time 11s reported
66/73/108 starts (63/70/100 in the past) for opening/full kit/boss;
the candidate schedules 3/3/8 starts, none in the past. Audible outcomes and
frame pacing have not been measured. The number varies with phase/alignment.

Before live:
- Compare the exact branches on a real isolated browser with the same adapter,
  viewport, quality, Maple seed 73129, normal audio settings, and full horde
  (`?sandbox&seed=73129&horde`). Prefer a locally approved audio capture route,
  and keep it separate from a muted performance run.
- Listen through opening, band buildup, boss, pause/unpause and mute/unmute.
  In a local diagnostic copy induce a 1s then 5s callback gap with the audio
  clock running and no pause, including a boss transition. Do not test the
  hitch by suspending the context or substituting controlledStep.
- Log scheduled start times and engine recovery-frame intervals separately;
  evaluate normal cadence, phase, no pileup/clipping after recovery, and
  unchanged gunfire, reloads and announcer cadence. Native audio may advance
  between the currentTime read and source creation. The assertion is about
  requested times versus the clock at update entry, not actual DAC output.
- Record any playtest FPS/percentile change only from a controlled A/B. This is
  not a startup-fetch or steady-state performance claim.
