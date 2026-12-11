# Leaky House: spec

## Learning goal

Heat leaves a house through three paths: walls, windows and air leaks. How much leaves each year depends on how leaky each path is and how cold the climate is. The cheapest way to hit a target depends on the climate and the budget, so the player has to look at where the heat is going before spending.

## Model

- Heat-loss coefficient: `UA = Σ(U × A) + 0.018 × V × ACH` in Btu/h·°F, where 0.018 Btu/ft³·°F is the heat capacity of air.
  - Wall area 1,600 ft², window area 300 ft², volume 16,000 ft³.
- Annual heating load: `UA × HDD × 24 / 1,000,000` in MMBtu/yr (degree-day method), computed per path. Each path is rounded to 0.1 MMBtu/yr and the total is the sum of the rounded paths, so the numbers on screen always add up; outcomes use that total.
- **Simplifications, stated on screen:** heating only (no cooling, solar gains or internal gains). Heating degree-days are real climate normals (see Levels). U-values, air-change rates and costs are illustrative teaching values, not measured data.

## Options

| Path | Options (cost) |
|---|---|
| Walls | R-7 existing, U-0.14 ($0) · R-13, U-0.077 ($4,000) · R-21, U-0.048 ($7,000) |
| Windows | Single pane, U-1.0 ($0) · Double pane, U-0.5 ($6,000) · Triple pane, U-0.25 ($11,000) |
| Air sealing | Leaky, 1.0 ACH ($0) · Sealed, 0.5 ACH ($1,500) · Tight, 0.25 ACH ($4,000) |

## Levels

Heating degree-days (base 65 °F) are the 1991–2020 annual normals (`ANN-HTDD-NORMAL`) from NOAA NCEI's U.S. Climate Normals, one airport station per level, downloaded 2026-12-11 from `https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/access/<STATION>.csv`. U.S. federal government data, public domain. The extracted values are in [`data/noaa-normals-1991-2020.json`](../data/noaa-normals-1991-2020.json), and a unit test keeps the model equal to that file.

Budgets and targets are game design, chosen so that each level's rules hold (LH-5).

| Level | Station | HDD (base 65 °F) | Budget | Target |
|---|---|---|---|---|
| Atlanta | USW00013874, Atlanta Hartsfield Intl AP | 2,530.9 | $14,000 | 30 MMBtu/yr |
| Seattle | USW00024233, Seattle Tacoma Intl AP | 4,375.8 | $10,000 | 55 MMBtu/yr |
| Denver | USW00003017, Denver Intl AP | 5,862.0 | $15,000 | 60 MMBtu/yr |
| Minneapolis | USW00014922, Minneapolis/St Paul AP | 7,399.0 | $22,000 | 60 MMBtu/yr |
| Fairbanks | USW00026411, Fairbanks Intl AP | 13,419.8 | $19,000 | 115 MMBtu/yr |

## Acceptance criteria

- **LH-1 Choices.** The player chooses a level and one option for each path, using four radio-button groups named Level, Walls, Windows and Air sealing. Each radio's accessible name is the option label from the model.
- **LH-2 Starting design.** The game opens on Denver. Every level, including after switching levels, starts with the existing house (the first option for each path), and that design loses on every level.
- **LH-3 Breakdown.** The screen shows the heat loss for each path and the total as text (the model's `breakdownLines`), not colour alone.
- **LH-4 Outcome.** If the cost is over budget the outcome is "Over budget"; otherwise, if the total is over the target it is "Still too leaky"; otherwise it is "Target met!". The outcome, total, target, cost and budget appear as text (the model's `outcomeText`) in a live status region (`role="status"`).
- **LH-5 Level design.** Every level has at least one winning design, and at least one affordable design that loses.
- **LH-6 Input.** Every control works by keyboard and by pointer.
- **LH-7 Honesty.** The screen says the numbers are illustrative and the model is heating only.
- **LH-9 Small screens.** On a 360 px wide screen nothing needs horizontal scrolling, and every control can still be operated by pointer.
- **LH-8 Same model.** For the same level and design, every build shows the same numbers and outcome text.

## Acceptance scenarios

| ID | Level | Walls | Windows | Air | Expected |
|---|---|---|---|---|---|
| S1 | Denver | R-7 | Single | Leaky | Still too leaky, total 114.2 |
| S2 | Denver | R-13 | Double | Tight | Target met!, total 48.5, cost $14,000 |
| S3 | Denver | R-21 | Triple | Sealed | Over budget, cost $19,500 |
| S4 | Minneapolis | R-13 | Double | Tight | Still too leaky, total 61.3 (S2's winning design loses in a colder climate) |
| S5 | Atlanta | R-7 | Double | Tight | Target met!, total 27.1, cost $10,000 |
| S6 | Minneapolis | R-13 | Triple | Tight | Target met!, total 48.0, cost $19,000 |
