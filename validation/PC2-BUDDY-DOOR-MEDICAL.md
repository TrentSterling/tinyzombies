# Maple starter door and medical LOS regression

Reproduction (fresh muted headless Chrome, no changed HTML):

    node tools/measure-buddy-los-linear-pc2.mjs . <new-output-directory> reverse --door-medical

This is a controlled scenario in the exact full game simulation, not an ordinary mission playthrough. It resets the authored seeded Maple Street world (73129), leaves the actual static occupancy, door prop and dynamic rebuild in place, and places the player and Violet 1.06 m apart on opposite sides of the door. Other bots are rendered inert; zombie population is held at zero to isolate cover. The fixture advances normal pass order with fixed 30 Hz simulation ticks and no rendering. Its KeyE state uses the same binding, targeting and interaction shader as the normal control path; it does not modify door state or its dynamic occupancy directly. It scripts the initial medical situation and preselects the pending medical action for closed controls and the heal phase timing; the open revive must plan its own action, with player downing scripted immediately after opening the real door.

Evidence captures only bounded state, one door prop record, one dynamic occupancy word and three counters per sample. The authored door is slot 86 at (-60.25, 52); its dynamic grid cell is 113735 relative to the dynamic offset. Compare low bits and raised mask, not a requirement that the open word be zero. The toggle tick must show C76 +1 while Buddy still sees the previous low mask. The next tick must advance healing. Closed controls must not complete either medical action or spend a kit, and open controls must complete exactly one medical action of the intended kind. The two controlled arms must agree on all selected readbacks.

## Verified PC2 result

The exact stock b458085 and carry f87ba8c4 HTML builds passed all six gates in Chrome 158.0.8127.108 on NVIDIA Blackwell with identical recorded outcomes and zero errors.

| Scenario | Result in both builds |
| --- | --- |
| Door closed, player wounded | 90 ticks blocked: HP stayed 26; C75 stayed 0; kit stayed 1 |
| Door closed, player downed | 90 ticks blocked: HP stayed 0; player remained downed; C74 stayed 0 |
| Real KeyE door toggle | At tick 1, authored prop opened and C76 became 1; occupancy changed from 0x0ff to 0xe00 |
| Phase order | No heal progress on tick 1. First 1/30 s of heal progress on tick 2, after the dynamic rebuild |
| Door open, player wounded | By sampled tick 50, HP 26→100, C75=1, kit 1→0 |
| Door open, player downed | By sampled tick 86, HP 0→60, downed timer cleared, C74=1, kit stayed 1 |

This closes the tested authored door and medical-completion cases, not normal full-frame pacing or natural player traversal. No production, Android, or game-source changes.
