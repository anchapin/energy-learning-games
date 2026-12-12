# Leaky House: spec

## Learning goal

Heat leaves a house through three paths: walls, windows and air leaks (later levels add the roof and the foundation). How much leaves each year depends on how leaky each path is and how cold the climate is. The cheapest way to hit a target depends on the climate and the budget, so the player has to look at where the heat is going before spending.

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

## Progression levels (#20)

After the five levels above, later levels add paths. The original five levels count walls, windows and air leaks only, and stay exactly as specified above (a golden test, `src/leaky-house/golden.test.ts`, keeps every number and sentence they produce).

| Path | Model | Options (cost) |
|---|---|---|
| Roof | 1,000 ft² of ceiling under the attic | R-11 existing, U-0.08 ($0) · R-30, U-0.032 ($2,500) · R-49, U-0.020 ($4,500) |
| Foundation | 800 ft² of basement wall; the U-values are effective values that already allow for the ground being milder than outdoor air | Uninsulated existing, U-0.15 ($0) · R-10, U-0.06 ($3,000) · R-20, U-0.035 ($6,000) |

These are illustrative teaching values, like the other options. Each path's loss is `U × A × HDD × 24 / 1,000,000`, rounded to 0.1 like the others, and the total is the sum of the rounded paths.

| Level (radio label) | Paths | HDD | Budget | Target | Par |
|---|---|---|---|---|---|
| Minneapolis: attic | walls, windows, air, roof | 7,399.0 (same station as Minneapolis) | $21,000 | 67 MMBtu/yr | $16,500: R-13, double pane, tight, R-30 |
| Denver: basement | walls, windows, air, roof, foundation | 5,862.0 (same station as Denver) | $9,500 | 102 MMBtu/yr | $7,000: tight air sealing and R-10 foundation |

### Cooling and the heat pump

Cooling levels also count heat that comes in during warm weather through the same paths: each path's cooling load is `UA × CDD × 24 / 1,000,000`, where CDD is the station's 1991–2020 annual cooling degree-day normal (base 65 °F, `ANN-CLDD-NORMAL`, in the same data file). Each path's heating and cooling loads are rounded to 0.1 separately. The path's number on screen is their sum, the level's heating and cooling loads are the sums over paths, and the total is the sum of the path numbers. **On screen:** this cooling counts only heat through the envelope; sun and internal gains, which cause most of a real house's cooling load, are left out.

On the heat-pump level the player also chooses a heating and cooling system, and the target is yearly electricity use: `round(heating load ÷ heating COP) + round(cooling load ÷ cooling COP)`, each rounded to 0.1 MMBtu/yr. The efficiencies and costs are illustrative.

| System | Heating COP | Cooling COP | Cost |
|---|---|---|---|
| Electric furnace and old AC (existing) | 1.0 | 2.5 | $0 |
| Heat pump | 2.5 | 3.5 | $9,000 |
| High-efficiency heat pump | 3.5 | 4.5 | $14,000 |

| Level (radio label) | Paths | Degree-days | Budget | Target | Par |
|---|---|---|---|---|---|
| Atlanta: summer | walls, windows, air, roof (a slab house: no basement) | HDD 2,530.9, CDD 2,051.0 | $14,500 | 55 MMBtu/yr of heating and cooling load | $11,500: R-13, double pane, sealed |
| Denver: heat pump | all five, plus System | HDD 5,862.0, CDD 849.5 | $13,500 | 54 MMBtu/yr of electricity | $10,500: sealed and heat pump |

On these levels:
- The outcome line gives the split, for example "Still too leaky. Heating and cooling load 98.1 MMBtu/yr (heating 54.2, cooling 43.9; target 55). Cost $0 of $14,500 budget." On the heat-pump level it reads "Still uses too much energy. Electricity use 150.6 MMBtu/yr (target 54); load: heating 142.4, cooling 20.6 MMBtu/yr. Cost $0 of $13,500 budget.".
- The house view's name says "heat-flow arrows (heating and cooling)", and the debrief says the house "moves the most heat" through a path, because the arrows and path numbers include cooling.
- On the heat-pump level the bar shows electricity use, split across paths in proportion to their loads, so the target line is in the same unit as the target. The next-upgrade question (LH-15) still compares envelope paths by load.
- The note under the game states the cooling simplification above.
- The terms list adds cooling degree-days and COP.

Rules every progression level meets, on top of LH-5 and LH-10 (unit-tested):
- The cheapest winning design is unique, so "You found it" (LH-12) can't be wrong.
- Par upgrades the path the level adds (on the heat-pump level, the system).
- The fewest upgrades that can win is 1, 2 or 3, so one of the LH-13 buttons is right.
- No two paths tie for the largest one-step saving (LH-15), on any design.
- No two paths tie for the largest loss in the existing house, or in any winning design, so the debrief names one path.

## Money and carbon (#21)

Each level also shows what the design costs to run and emits, so the player can see that the cheapest design upfront is not always the cheapest over time.

**Data.** Prices and emission rates are 2024 values from the U.S. Energy Information Administration (U.S. federal government data, public domain), downloaded 2026-12-11 and stored in [`data/eia-2024-prices-emissions.json`](../data/eia-2024-prices-emissions.json); a unit test keeps the model equal to that file. One state per level, by its station.
- Electricity price: Electric Power Annual, Table 2.10, residential, 2024 (¢/kWh), `https://www.eia.gov/electricity/annual/html/epa_02_10.html`.
- Gas price: Natural Gas Prices, residential price by state, annual 2024 ($ per thousand cubic feet), `https://www.eia.gov/dnav/ng/ng_pri_sum_a_EPG0_PRS_DMcf_a.htm`.
- Electricity CO₂: State Electricity Profiles 2024, carbon dioxide (lb/MWh), `https://www.eia.gov/electricity/state/<state>/`.
- Gas CO₂: Carbon Dioxide Emissions Coefficients, natural gas, 116.65 lb per million Btu and 120.85 lb per thousand cubic feet (so 1.036 million Btu per thousand cubic feet), `https://www.eia.gov/environment/emissions/co2_vol_mass.php`.

| State (levels) | Electricity ¢/kWh | Gas $/Mcf | Electricity CO₂ lb/MWh |
|---|---|---|---|
| GA (Atlanta, Atlanta: summer) | 14.08 | 18.19 | 672 |
| WA (Seattle) | 11.90 | 12.72 | 249 |
| CO (Denver, Denver: basement, Denver: heat pump) | 14.92 | 10.58 | 958 |
| MN (Minneapolis, Minneapolis: attic) | 15.45 | 10.65 | 766 |
| AK (Fairbanks) | 24.82 | 11.73 | 1,196 |

**Model.** On levels without the System choice, heating is a gas furnace, 80% efficient (illustrative), and cooling is the old AC (COP 2.5, as in the System table). On the heat-pump level, electricity is the model's electricity use. Gas used is `heating load ÷ 0.8` million Btu; electricity used is its million Btu × 1,000,000 ÷ 3,412 Btu/kWh.
- Yearly bill: gas million Btu ÷ 1.036 × gas price + kWh × electricity price, rounded to the dollar.
- Yearly CO₂: gas million Btu × 116.65 lb + MWh × the state's rate, in metric tons (× 0.45359237 ÷ 1,000), rounded to 0.1.
- Simple payback: upgrade cost ÷ (existing house's bill − this bill), rounded to 0.1 year.
- 20-year cost: upgrade cost + 20 × the yearly bill (prices held at 2024 levels, no discounting).

**LH-22 Money and carbon (#21).** Under the outcome, a "Money and carbon" section lists, as text that updates with each choice (polite live region):
- "Yearly energy bill: $749 (existing house $1,458)."
- "Yearly CO₂: 3.9 metric tons (existing house 7.6)."
- "No upgrades yet." with no upgrades; otherwise "Upgrades: $11,500, saving $709 a year: simple payback 16.2 years." (Every upgrade lowers the bill on every level, unit-tested, so payback always exists.)
- "20-year cost (upgrades plus 20 years of bills at 2024 prices): $26,480."
- After a win only: "Cheapest winning design over 20 years: R-13 walls, double pane windows and tight, 0.25 ACH air sealing, $14,000 upfront and $26,380 over 20 years." When par is also cheapest over 20 years it says "Par is also the cheapest winning design over 20 years."
- A note: "Bills use 2024 state-average residential prices. CO₂ uses a combustion factor for gas and the state's 2024 power-plant rate for electricity. The gas furnace (80% efficient) and old AC efficiencies are illustrative; the 20-year cost holds prices at 2024 levels with no discounting."
- A link, "Price and emission sources", to this section, reachable with Tab.

The cheapest winning design over 20 years differs from par on at least one level (unit-tested; it does on six), and no two winning designs tie for it. Examples above are Denver: F1 (par) and the 20-year line after a win. Terms add "Simple payback".

## Retrofit plan (#30)

A separate page, **Retrofit plan**, spreads the Denver house's upgrades over three years, so the player has to choose what to do first.

- The house starts as the Denver existing house (R-7, single pane, leaky). Each year adds $6,000; money not spent carries over to the next year.
- In a year the player buys **one-step upgrades**: for each path not at its best option, a button such as "Walls: R-13 (+$4,000)" (the cost is the difference between the two options' costs in the Options table). A button is disabled when its cost is more than the money available. "Start this year over" undoes this year's upgrades; "Finish year N" locks them in.
- An upgrade lowers the bill from the year it is bought. The **10-year energy bills** are the yearly bill (LH-22's Denver bill, from the cited 2024 prices) after each year's upgrades for years 1–3, plus seven more years at the final house's bill.
- After year 3 the page shows the 10-year bills, the best plan's 10-year bills and the best plan year by year, and the lesson. "Plan again" starts over.

**Lesson (unit-tested):** of the 338 possible plans, one is best: $6,056 (year 1: R-13 walls and sealed air; year 2: double pane windows; year 3: R-21 walls and tight air). Choosing, each year, the affordable *set* of upgrades with the lowest bill that year finds that plan. Pressing the single biggest saver each time costs $6,857; buying by best savings per dollar (here the same as cheapest step first) gives the same final house for $6,163, so the order alone changes the bills; buying the priciest step first costs $8,562.

**LH-23 Retrofit plan.** The page has a status line (`role="status"`): "Year N of 3. Money available: $M. Bill with this year's upgrades: $B a year." and, when the plan is finished, "Plan finished. 10-year energy bills: $T (best plan $6,056)." A line per finished year: "Year N: <upgrades or no upgrades>, $S. Bill $B a year." After year 3, one of "You found the best plan." or "The best plan: year 1: …; year 2: …; year 3: …." and the lesson: "Each year, choose the set of upgrades that gives the lowest bill for the money you have, not just the single biggest saver: unspent money saves nothing, and every saving repeats in each later year." Every control works by keyboard and pointer, at 360 px nothing scrolls sideways, and the page plays in Spanish (`specs/localization.md`).

| ID | Plan (one-step upgrades bought each year) | 10-year bills |
|---|---|---|
| R1 | Y1 walls R-13, air sealed · Y2 windows double · Y3 walls R-21, air tight | $6,056 (best plan) |
| R2 | Y1 air sealed, air tight · Y2 walls R-13, walls R-21 · Y3 windows double | $6,163 |
| R3 | Y1 windows double · Y2 windows triple · Y3 walls R-13, walls R-21 | $8,562 |
| R4 | no upgrades | $14,580 |

## Acceptance criteria

- **LH-1 Choices.** The player chooses a level and one option for each path, using four radio-button groups named Level, Walls, Windows and Air sealing (progression levels add the groups in LH-21). Each radio's accessible name is the option label from the model.
- **LH-2 Starting design.** The game opens on Denver. Every level, including after switching levels, starts with the existing house (the first option for each path), and that design loses on every level.
- **LH-3 Breakdown.** The screen shows the heat loss for each path and the total as text (the model's `breakdownLines`), not colour alone.
- **LH-4 Outcome.** If the cost is over budget the outcome is "Over budget"; otherwise, if the total is over the target it is "Still too leaky"; otherwise it is "Target met!". The outcome, total, target, cost and budget appear as text (the model's `outcomeText`) in a live status region (`role="status"`).
- **LH-5 Level design.** Every level has at least one winning design, and at least one affordable design that loses.
- **LH-6 Input.** Every control works by keyboard and by pointer.
- **LH-7 Honesty.** The screen says the numbers are illustrative and the model is heating only.
- **LH-10 Par and stars (#8).** Each level always shows "Par for this level: $X", where par is the cost of the cheapest winning design. The par *design* is shown only after a win (LH-12). On a win the feedback line awards stars: 3 at par, 2 when cost is within 25% of par, 1 for any other win, as "N of 3 stars: …". No stars line shows while not winning. Every level has at least one winning design in each tier. Par per level: Atlanta $10,000, Seattle $7,500, Denver $11,500, Minneapolis $17,000, Fairbanks $14,000.
- **LH-11 Cost per MMBtu saved (#9).** A change line explains the last single choice:
  - at the start of a level (including after switching levels): "Change one option to see what it costs per MMBtu/yr saved.";
  - an upgrade: "<option> <path>: $<Δcost> more, saves <Δload> MMBtu/yr: $<Δcost ÷ Δload, rounded to the dollar> per MMBtu/yr saved.";
  - a downgrade: "<option> <path>: saves $<Δcost>, adds <Δload> MMBtu/yr.";
  - a change with no load difference: "<option> <path>: no change in heating load.";
  - Δload is the difference of the shown totals, so it matches the numbers on screen.
- **LH-12 Debrief (#10).** After a win, a debrief names the path through which the existing house loses the most heat in that climate (with its share of the total), the largest remaining heat-loss path in the player's design with its value, and the cheapest winning design for the level with its cost. If the player is at par it says so. Nothing shows before a win.
- **LH-13 Predict first (#7).** Each level asks "Predict: what is the fewest upgrades that can hit the target here?" with buttons for 1, 2 and 3. Answering shows whether the guess is right and the answer; play never waits for it, and switching levels clears it. The answer comes from the model and differs between levels (2 in Atlanta, Seattle and Denver; 3 in Minneapolis and Fairbanks).
- **LH-15 Predict the next upgrade (#7).** Before each upgrade the game asks "Predict before your next upgrade: one step up on which path shrinks its heat loss most?" with buttons Walls, Windows and Air leaks. Answering reveals whether the guess is right and every path's one-step saving, for example at the Denver start: "Right: one step up on windows saves the most: 21.1 MMBtu/yr (walls 14.2, air leaks 20.2)." Any change to the design or level clears the answer so the question applies to the next upgrade. Paths already at their best option are left out. When all three are at their best, the question is replaced by "Every path is at its best option." Play never waits for an answer.
- **LH-14 Terms.** A short glossary right after the introduction, before the controls that use the terms, explains R-value, U-value, ACH, MMBtu and heating degree-days, then cooling degree-days and COP for the later levels.
- **LH-16 Data sources.** Each build links to this spec's Levels section, where the climate data is cited, as "Data sources", reachable with Tab.
- **LH-17 House view (#13).** A drawing of the house has one heat-loss arrow per path: walls out of the side wall, windows out of the window, air leaks out of the roof. Each arrow's length is the path's heat loss divided by the largest path of the existing house on that level, times a fixed maximum, so the arrows shrink as upgrades land and never exceed the maximum. The drawing is an image whose accessible name carries the same numbers as the breakdown: "House view: heat-loss arrows. Walls 31.5, windows 42.2, air leaks 40.5 MMBtu/yr." (Denver start). The numbers are also in the breakdown text, so nothing is shown only as graphics.
- **LH-18 Descriptions (#14).** Every line that changes after a choice (change line, outcome, stars, debrief and both prediction answers) is a polite live region, so a screen reader announces what changed without moving focus. The outcome line keeps role status.
- **LH-19 Sound (#14).** A short cue plays after each choice: a rising three-note cue when the design becomes a win, one note otherwise. A "Sound" checkbox turns cues on and off by keyboard or pointer. It starts on, except when the system asks for reduced motion, where it starts off. Every cue repeats information already in the outcome text.
- **LH-20 Opt-in record (#18).** A checkbox "Record my choices on this device (nothing is sent anywhere)" starts unchecked. Checking it starts a record of choices (see [docs/analytics.md](../docs/analytics.md)), and "Download my record" saves it as a JSON file. Unchecking it deletes the record. No network request is made, no personal data is recorded, and the offline export does not include the feature.
- **LH-21 Progression (#20).** The Level group also lists the progression levels by their radio labels. A level shows radio groups only for its own paths ("Roof", "Foundation", and "System" on the heat-pump level), and the breakdown, bar, house view (a roof arrow up from the attic and a foundation arrow out of the basement wall), next-upgrade buttons and record cover the same paths. Every other rule (LH-2 to LH-20) applies to these levels unchanged, with the existing house being the first option on every path.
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

Progression scenarios (paths in order walls, windows, air, roof, foundation):

| ID | Level | Design | Expected |
|---|---|---|---|
| P1 | Minneapolis: attic | existing house | Still too leaky, total 158.4 (walls 39.8, windows 53.3, air leaks 51.1, roof 14.2) |
| P2 | Minneapolis: attic | R-13, double, tight, R-30 | Target met!, cost $16,500, 3 of 3 stars |
| P3 | Denver: basement | existing house | Still too leaky, total 142.4 (foundation 16.9) |
| P4 | Denver: basement | R-7, single, tight, R-11, R-10 | Target met!, cost $7,000, 3 of 3 stars |
| P5 | Atlanta: summer | existing house | Still too leaky, total 98.1 (heating 54.2, cooling 43.9) |
| P6 | Atlanta: summer | R-13, double, sealed, R-11 | Target met!, total 54.7, cost $11,500, 3 of 3 stars |
| P7 | Denver: heat pump | existing house | Still uses too much energy, electricity 150.6 |
| P8 | Denver: heat pump | R-7, single, sealed, R-11, uninsulated, heat pump | Target met!, electricity 53.9, cost $10,500, 3 of 3 stars |

Feedback scenarios (Denver, par $11,500):

| ID | Design | Stars | Notes |
|---|---|---|---|
| F1 | R-13, double, sealed ($11,500, total 58.7) | 3 of 3 | at par; debrief: largest remaining loss is windows, 21.1 MMBtu/yr |
| F2 | R-13, double, tight ($14,000) | 2 of 3 | within 25% of par ($14,375) |
| F3 | R-21, double, sealed ($14,500) | 1 of 3 | win above 125% of par |
| F4 | From the start, choose R-13 walls | — | "R-13 walls: $4,000 more, saves 14.2 MMBtu/yr: $282 per MMBtu/yr saved." |

