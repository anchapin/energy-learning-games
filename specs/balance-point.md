# Balance Point (G8, #25)

Size a heat pump for a house in Minneapolis. Pick its size and how much electric-resistance backup to add. The page shows the heating load and the heat pump's capacity across outdoor temperatures. The **balance point** is where the two meet: below it the heat pump can't keep up, and backup heat (or a cold house) makes up the rest. The goal is the lowest 15-year cost with no cold hours.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Hourly outdoor temperature, Minneapolis–St. Paul airport (USW00014922): the normal for each hour of the year (`HLY-TEMP-NORMAL`) and its 10th percentile (`HLY-TEMP-10PCTL`) | NOAA NCEI U.S. Climate Normals 1991–2020, hourly: https://www.ncei.noaa.gov/data/normals-hourly/1991-2020/access/USW00014922.csv (public domain), retrieved 2026-12-11 |
| Electricity price, Minnesota residential 2024: 15.45 ¢/kWh | already in `data/eia-2024-prices-emissions.json` (EIA) |

The 8,760 hourly values are stored as the number of hours at each published temperature (0.1°F steps, so nothing is lost) in `data/noaa-msp-hourly-normals-bins.json`. A test keeps the model's copy equal to the file. The **normal year** gives energy use and the bill (65°F heating degree-days 7,298). The **cold year** gives the comfort check: every hour at its 10th-percentile temperature, colder than 9 years in 10 at that hour, down to −9°F.

**Illustrative (labelled so on screen):**
- **House:** heat loss 500 Btu/h per °F below 65°F, e.g. 37,000 Btu/h at −9°F.
- **Heat pump:** variable speed, rated 24,000 to 48,000 Btu/h at 47°F, costing $6,000 + $2,500 per ton (12,000 Btu/h).
  - Maximum capacity: 100% of rated at 47°F, 75% at 5°F, 60% at −13°F, straight lines between.
  - COP at full output: 3.6 at 47°F, 2.4 at 17°F, 2.0 at 5°F, 1.6 at −13°F (4.0 at 65°F).
  - It turns down to 30% of its capacity. Below that it cycles, which cuts COP by the part-load factor 1 − 0.25 × (1 − load ÷ minimum output).
- **Backup:** resistance heat 0, 5, 10 or 15 kW (COP 1), costing $500 + $100 per kW.

The bill is the normal year's kWh × price, held flat for 15 years with no discounting.

## Lesson (unit-tested)

Of the 20 designs, 13 have no cold hours. The cheapest over 15 years is **30,000 Btu/h with 10 kW backup: $35,575**, balance point 16.1°F.

- **Undersized:** the 24,000 Btu/h unit leans on resistance heat. Its bill is $1,598 a year against $1,455.
- **Oversized:** bigger units cost more and barely lower the bill. The 36,000 unit's bill is $1,446. The 42,000 and 48,000 units cycle in mild weather and use *more* energy, $1,451 and $1,457 a year.
- **Backup:** each heat pump needs just enough backup to cover the cold year. More backup changes nothing but the cost.

Lesson text: "Size the heat pump to carry the house down to a balance point between 10 and 20°F and let a little backup cover the coldest hours. A smaller unit runs on resistance heat; a bigger one costs more and cycles in mild weather, so it saves almost nothing."

## BP-1 Play

- **Controls:** two radio groups, Heat pump size (24,000 / 30,000 / 36,000 / 42,000 / 48,000 Btu/h at 47°F, with cost) and Backup heat (none / 5 / 10 / 15 kW, with cost). They start at 24,000 and none.
- **Status line** (`role="status"`): "Balance point B°F. Cold year: H cold hours. Normal year: K kWh, $X a year. 15-year cost $T." The cost is followed by "Lowest cost with no cold hours: you found it." when the design is the best one, or by "Not yet the lowest cost with no cold hours." otherwise.
- **Table** (text, not a picture): at −5, 5, 15, 25, 35 and 47°F it lists the heating load, the heat pump's capacity and the backup. A row is marked "short" where capacity plus backup is less than the load.
- **Lesson:** shown once the best design has been found.

## BP-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Design | Balance point | Cold hours | kWh | Bill | 15-year cost |
|---|---|---|---|---|---|---|
| B1 | 24,000, none | 23.7°F | 3,166 | 8,562 | $1,323 | $30,845 (cold) |
| B2 | 24,000, 10 kW | 23.7°F | 0 | 10,346 | $1,598 | $36,470 |
| B3 | 30,000, 10 kW | 16.1°F | 0 | 9,420 | $1,455 | $35,575 (best) |
| B4 | 30,000, 5 kW | 16.1°F | 62 | 9,420 | $1,455 | $35,075 (cold) |
| B5 | 36,000, 5 kW | 9.2°F | 0 | 9,361 | $1,446 | $36,190 |
| B6 | 48,000, 5 kW | −1.7°F | 0 | 9,430 | $1,457 | $38,855 |

## Must not happen

- Leaky House's or any other game's numbers change.
- Any program, trademark or organization name on screen. The equipment curves don't claim to meet any rating or program specification.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
