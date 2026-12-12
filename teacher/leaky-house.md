# Leaky House: teacher pack

For early-career energy modelers and building-science students. One level takes about 10 minutes; a class session with the worksheet takes 30 to 40.

- Play online: https://anchapin.github.io/energy-learning-games/sim/leaky-house/
- Offline, one file (save it, then open it in any current browser, no network needed): https://anchapin.github.io/energy-learning-games/leaky-house-offline.html
- How the game works, and every rule it is tested against: [specs/leaky-house.md](../specs/leaky-house.md)

The model is deliberately simple: heating only, with no cooling, sun or internal gains. Heating degree-days are NOAA 1991–2020 climate normals; insulation values, air leakage and costs are illustrative teaching values, not measured data.

## Learning goals

Each goal names the game criteria (in the spec) that practise it.

- **G1 Read where heat goes.** Name the three heat-loss paths and read each one's share of the yearly heating load. (LH-3, LH-17)
- **G2 Connect climate to load.** Explain why the same house needs more heat in a colder climate, using heating degree-days. (LH-2, LH-14)
- **G3 Weigh cost against savings.** Compare upgrades by dollars per MMBtu/yr saved, not by price alone. (LH-11)
- **G4 Design to a target and a budget.** Find a design that meets the target within budget, then the cheapest one. (LH-4, LH-10, LH-12)
- **G5 Predict before you change.** Commit to a prediction, then check it against the result. (LH-13, LH-15)

## Worksheet

Play Denver first, then the other levels named in the questions.

1. **W1** In Denver, what is the yearly heating load of the existing house?
2. **W2** Through which path does the existing Denver house lose the most heat, and how much?
3. **W3** From the start in Denver, change only the walls to R-13. What does it cost per MMBtu/yr saved?
4. **W4** What is par (the cheapest winning design's cost) in Denver?
5. **W5** What is the fewest number of upgrades that can win in Minneapolis?
6. **W6** What is the existing house's heating load in Fairbanks? Compare it with Atlanta and explain the difference.

## Answer key

| Question | Answer |
|---|---|
| W1 | 114.2 MMBtu/yr |
| W2 | Windows, 42.2 MMBtu/yr |
| W3 | $282 per MMBtu/yr saved |
| W4 | $11,500 |
| W5 | 3 |
| W6 | 261.5 MMBtu/yr (Atlanta: 49.3 MMBtu/yr) |

W6 discussion: the house and its upgrades are the same; Fairbanks has about 5.3 times Atlanta's heating degree-days, and in this model the load scales with degree-days.

## Embed on a course page

The frame fills the column up to 820px wide; the game reflows down to 360px.

```html
<iframe src="https://anchapin.github.io/energy-learning-games/sim/leaky-house/" title="Leaky House" style="width: 100%; max-width: 820px; height: 1600px; border: 0;" loading="lazy"></iframe>
```
