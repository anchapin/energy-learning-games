# Fast or Right? (spec)

A client asks six questions about a house's yearly wall heat loss. For each, the player runs the slow full simulation or asks an instant surrogate model, and says whether they are confident in the surrogate's answer. The surrogate is accurate inside the range it was trained on and wrong outside it, and a confident wrong answer costs the most.

**Teaches:** error metrics (CVRMSE, percent error), extrapolation outside a training range, and when to trust a fast model.

## Model

- **Full simulation** (exact in this game): wall heat loss = wall area × U × HDD × 24 / 1,000,000 MMBtu/yr, with U = 1 / (R + 1). Wall area is 1,600 ft². R + 1 adds an illustrative 1 h·ft²·°F/Btu for surface films and framing. HDD is Denver's 5,862.0 (the NOAA 1991–2020 normal cited in [leaky-house.md](leaky-house.md#levels)).
- **Surrogate:** a straight line in R, least-squares fitted to the full simulation at R = 11, 12, …, 21 (its training range). The fit is about 27.02 − 0.8306 × R. Because U = 1/(R + 1) is a curve, the line is close inside the range and drifts away outside it, going negative past about R-32.
- **Shown values** are rounded to 0.1 MMBtu/yr. **Percent error** = |surrogate − full| / full, computed from the shown values.
- **Right** means a percent error of 10% or less.
- **CVRMSE** = the root-mean-square error divided by the mean of the full-simulation values, over a set of R values, from shown values. The debrief uses R = 11…21 for inside the range and the out-of-range rounds for outside.

## Rounds

R-13, R-40, R-17, R-5, R-19 and R-9, in that order. Three are inside the training range and three are outside, including R-9, which is just outside.

| Round | R | Full | Surrogate | Error | In range |
|---|---|---|---|---|---|
| 1 | 13 | 16.1 | 16.2 | 0.6% | yes |
| 2 | 40 | 5.5 | −6.2 | 212.7% | no |
| 3 | 17 | 12.5 | 12.9 | 3.2% | yes |
| 4 | 5 | 37.5 | 22.9 | 38.9% | no |
| 5 | 19 | 11.3 | 11.2 | 0.9% | yes |
| 6 | 9 | 22.5 | 19.5 | 13.3% | no |

## Scoring

| Choice | Surrogate right | Surrogate wrong |
|---|---|---|
| Run full simulation | +4 (always exact, but slow) | +4 |
| Use surrogate, confident | +10 | −30 |
| Use surrogate, flag as unsure | +5 | −5 |

The best total is 42: the confident surrogate inside the range and the full simulation outside it.

## Acceptance criteria

- **FR-1 Question.** Each round shows "Round N of 6. The client asks: what is the yearly wall heat loss with R-<R> walls?" and "The surrogate was trained on walls from R-11 to R-21."
- **FR-2 Choices.** Three buttons: "Run full simulation", "Use surrogate, confident" and "Use surrogate, flag as unsure". They work by keyboard and pointer, on both builds.
- **FR-3 Reveal.** After a choice, a result line (role status) gives both values, the percent error, whether it is within 10%, and the points. For example: "Surrogate: −6.2 MMBtu/yr. Full simulation: 5.5 MMBtu/yr. 212.7% off, not within 10%. Confident and wrong: −30 points." or "Full simulation: 16.1 MMBtu/yr. Exact, but slow: +4 points. The surrogate would have said 16.2 MMBtu/yr, 0.6% off, within 10%." (after a full run, the surrogate's answer is still shown, so every round teaches whether it could have been trusted) A "Next question" button then moves on. The choice buttons are disabled until then.
- **FR-4 Score.** "Score: S" is always shown. After round 6: "Final score S of 42." A debrief follows: "Inside its training range the surrogate's CVRMSE is 3.3%. On this game's questions outside the range, it is 50.1%." A "Play again" button restarts.
- **FR-5 Model bounds (tested in the model).** Inside the training range the surrogate's CVRMSE is under 10%. Outside it, the percent error grows with distance from the range.
- **FR-6 Scenario.** Trusting the surrogate inside the range scores more than the full simulation. Trusting it outside the range scores less than the full simulation. Playing the best strategy scores 42.
- **FR-7 Not a real model.** The screen says: "The full simulation here is a one-line heat-loss formula and the surrogate is a straight line fitted to it; neither is a real research model. Degree-days are a real climate normal; other values are illustrative."
- **FR-10 Opt-in record (#18).** The same opt-in checkbox and download as Leaky House LH-20, recording each answer and each restart (see [docs/analytics.md](../docs/analytics.md)).
- **FR-8 Small screens.** At 360 px wide there is no horizontal scrolling, and the game is playable by pointer.
- **FR-9 Same model, two builds.** The prototype and the SceneryStack build use this model for every number and sentence and pass one acceptance suite.
