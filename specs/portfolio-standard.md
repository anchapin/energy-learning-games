# Portfolio Standard (G2, #24)

You manage five buildings in five states for 10 years. An energy-use standard sets a target for each building, and the target tightens twice. A building that uses more energy than its target pays a yearly fine. Every period you choose which buildings to retrofit with a limited capital budget. The score is the 10-year cost: retrofits plus energy bills plus fines.

The standard is invented for this game. It copies no real program's rules, targets or fine rates, and the game names no program.

Audience: early-career energy modelers and building-science students (as for the other games).

## Data

| Value | Source |
|---|---|
| Electricity price, 2024, commercial, ¢/kWh: GA 10.87, WA 9.99, CO 11.71, MN 12.35, AK 21.57 | EIA Electric Power Annual, Table 2.10, Average Price of Electricity to Ultimate Customers by End-Use Sector, by State, Commercial, Year 2024: https://www.eia.gov/electricity/annual/html/epa_02_10.html |
| Natural gas price, 2024, commercial, $/Mcf: GA 9.33, WA 10.37, CO 8.66, MN 8.46, AK 10.79 | EIA Natural Gas Prices, Commercial Price by state, annual, 2024: https://www.eia.gov/dnav/ng/ng_pri_sum_a_EPG0_PCS_DMcf_a.htm |
| 3,412 Btu per kWh; 1.036 MMBtu per Mcf (120.85 ÷ 116.65 lb CO₂) | as in Leaky House (`data/eia-2024-prices-emissions.json`) |

The commercial prices are added to `data/eia-2024-prices-emissions.json` (retrieved 2026-12-11) and a test keeps the model's copy equal to the file.

**Illustrative (labelled so on screen):** every building's size, energy use and electric share; the targets; the fine rate; the retrofit costs and savings; the budget.

| Building | State | Floor area | Energy use (site EUI) | Electric share | Tune-up | Deep retrofit |
|---|---|---|---|---|---|---|
| Office in Atlanta | GA | 50,000 ft² | 80 kBtu/ft² | 80% | $50,000 | $1,250,000 ($25/ft²) |
| School in Seattle | WA | 40,000 ft² | 60 kBtu/ft² | 50% | $40,000 | $1,200,000 ($30/ft²) |
| Hotel in Denver | CO | 60,000 ft² | 110 kBtu/ft² | 50% | $60,000 | $2,100,000 ($35/ft²) |
| Office in Minneapolis | MN | 30,000 ft² | 95 kBtu/ft² | 40% | $30,000 | $750,000 ($25/ft²) |
| Clinic in Fairbanks | AK | 20,000 ft² | 150 kBtu/ft² | 40% | $20,000 | $600,000 ($30/ft²) |

- A **tune-up** (controls and lighting) cuts energy use 15%. A **deep retrofit** (envelope and HVAC) can follow it and brings the cut to 40%. Each building moves one step at a time: none → tune-up → deep.
- **Periods:** years 1–3, 4–6 and 7–10. **Targets:** 90%, 80% and 65% of each building's starting energy use.
- **Fine:** $0.40 a year for each kBtu over the target (floor area × (EUI − target EUI)). It is set high on purpose, so that the choice between fine and retrofit matters. Real programs' fines differ and are not copied here. The disclaimer on screen says so.
- **Budget:** $2,000,000 of capital each period; money not spent carries over.
- A retrofit bought in a period counts for the whole period. Energy bills: electricity kWh × price + gas Mcf × price, whole dollars per building per year. Fines are whole dollars per building per year. No discounting, prices held at 2024.

## Lesson (unit-tested)

Of the 77,310 plans the budget allows, one is best: **$9,121,058**.
- **Period 1:** tune up all five buildings, plus deep retrofits for the Minneapolis office and the Fairbanks clinic.
- **Period 2:** the Denver hotel goes deep.
- **Period 3:** the Atlanta office goes deep, once there is money for it.
- **Never:** the Seattle school stays at a tune-up and pays the fine.

**The rule that finds it:** tune up every building first. Then, counting the fines you avoid, spend each period's money right away on the deep retrofits that pay back by year 10, biggest net saving first.

Points the tests check:
- On energy bills alone, no deep retrofit pays back within 10 years; the avoided fines are what make them pay.
- The Seattle school's deep retrofit doesn't pay back even counting fines, so paying the fine is cheaper there.
- Atlanta's and Denver's retrofits do pay back. They wait only because the budget can't cover everything at once.

**Rivals** (each pinned in a unit test, run through the same harness):

| Rival | 10-year cost |
|---|---|
| Rank deep retrofits by net saving per dollar | $9,300,824 |
| Rank them priciest first | $9,293,084 |
| Hold back any retrofit that would still pay back if started next period | $10,198,442 |
| Tune-ups only | $11,162,270 |
| Never retrofit | $21,811,740 |

Lesson text: "Tune up every building first. Then, counting the fines you avoid, spend each period's money right away on the deep retrofits that pay back by year 10, biggest saving first. On energy bills alone none of them pays back; where one doesn't pay back even with the fines avoided, as at the school in Seattle, paying the fine is cheaper."

## PS-1 Play

The page has a status line (`role="status"`):

- During play: "Period N of 3 (years A–B). Money available: $M. Target: P% of each building's starting energy use. Bills $X and fines $Y a year with this period's choices."
- When finished: "Plan finished. 10-year cost: $T (best plan $9,121,058)."

For every building a line: "<Building>: <none | tune-up | deep retrofit>, energy use E kBtu/ft² against a target of G. Fine $F a year." Energy use is site EUI. For each building not at deep retrofit, one button: "<Building>: tune-up (+$C)" or "<Building>: deep retrofit (+$C)". It is disabled when it costs more than the money available. "Start this period over" undoes this period's choices; "Finish period N" locks them in.

A line per finished period: "Period N: <retrofits or no retrofits>, $S. Bills $X and fines $Y a year." After period 3: "You found the best plan." or "The best plan: period 1: …; period 2: …; period 3: …." and the lesson. "Plan again" starts over. Focus never drops to the page when a button disappears.

## PS-2 Both builds, keyboard and pointer, 360 px, Spanish

Same as the other games: both builds, every control by keyboard and by pointer, no sideways scrolling at 360 px, Spanish with `?locale=es` (`specs/localization.md`). Nothing is recorded.

## Scenarios

| ID | Plan | 10-year cost |
|---|---|---|
| P1 | P1: tune-up all five, Minneapolis and Fairbanks deep · P2: Denver deep · P3: Atlanta deep | $9,121,058 (best) |
| P2 | tune-up all five in period 1, nothing else | $11,162,270 |
| P3 | no retrofits | $21,811,740 |

P1, period by period:

| Period | Spent | Bills a year | Fines a year |
|---|---|---|---|
| 1 | $1,550,000 | $342,468 | $0 |
| 2 | $2,100,000 | $307,258 | $128,000 |
| 3 | $1,250,000 | $279,970 | $192,000 |

## Must not happen

- Any real program's name or branding on screen or in the built files: the dist scan checks a list of real program names.
- Leaky House's levels, golden file or money numbers change.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
