# Balance Point (G8, #25)

Size a heat pump for a house in Minneapolis. Pick its size and how much electric-resistance backup to add. The page shows the heating load and the heat pump's capacity across outdoor temperatures. The **balance point** is where the two meet: below it the heat pump can't keep up, and backup heat (or a cold house) makes up the rest. The goal is the lowest 15-year cost with no cold hours.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Every hourly air temperature from 2000 to 2024 at Minneapolis–St. Paul airport (USAF-WBAN 726580-14922): the routine hourly report (FM-15), one per clock hour | NOAA NCEI Global Hourly (Integrated Surface Database), public domain: `https://noaa-global-hourly-pds.s3.amazonaws.com/<year>/72658014922.csv`, the NOAA Open Data copy of `https://www.ncei.noaa.gov/data/global-hourly/access/`, retrieved 2026-12-12 |
| Electricity price, Minnesota residential 2024: 15.45 ¢/kWh | already in `data/eia-2024-prices-emissions.json` (EIA) |

**The readings.** The 218,391 readings, between 8,603 and 8,782 a year, are stored as the number of hours at each temperature as recorded (0.1°C, so nothing is lost) in `data/noaa-msp-hourly-2000-2024-bins.json`. The file also records the filter used.
- **Dropped:** duplicate reports within an hour and readings that are missing or failed quality control.
- **Left out:** years before 2000, because their hourly record is incomplete.
- A test keeps the model's copy equal to the file.

**How the readings are used.**
- **Energy:** the average year. The few missing hours are filled pro rata, giving 7,343 heating degree-days at 65°F.
- **Comfort:** counts the hours in all 25 years when the house would have been cold, down to −27.9°F.
- The first version used hourly climate normals instead. An independent review showed that normals average away every cold snap: the normal year never goes below 12°F. That made backup energy and the size lesson an artifact.

**Illustrative (labelled so on screen):**
- **House:** heat loss 500 Btu/h per °F below 65°F, e.g. 46,500 Btu/h at −28°F.
- **Heat pump:** variable speed, rated 24,000 to 48,000 Btu/h at 47°F, costing $6,000 + $2,500 per ton (12,000 Btu/h).
  - Maximum capacity: 100% of rated at 47°F, 75% at 5°F, 60% at −13°F, 50% at −25°F, straight lines between and flat beyond.
  - COP at full output: 3.6 at 47°F, 2.4 at 17°F, 2.0 at 5°F, 1.6 at −13°F, 1.3 at −25°F (4.0 at 65°F).
  - At lower speed COP rises in a straight line to 15% better at the minimum speed, 30% of capacity. Below that the unit cycles, and the part-load factor 1 − 0.25 × (1 − load ÷ minimum output) cuts that COP.
- **Backup:** resistance heat 0, 5, 10 or 15 kW (COP 1), costing $500 + $100 per kW.

The bill is the average year's kWh × price, held flat for 15 years with no discounting.

## Lesson (unit-tested)

Of the 20 designs, 9 have no cold hours in 25 years. The cheapest over 15 years is **36,000 Btu/h with 10 kW backup: $37,665**, balance point 9.2°F. **30,000 Btu/h with 10 kW is only $10 behind.**

**Size steps.** Bills by size, with enough backup, are $1,742, $1,595, $1,511, $1,462 and $1,433 a year. Over 15 years each step up saves less: $2,205, $1,260, $735, $435. Each step costs $1,250. So the steps up to 36,000 pay for themselves, though the last one only by $10, and the steps beyond don't.

**Backup.** Each size needs 10 kW to cover the coldest hours on record. 5 kW leaves 45 to 3,305 cold hours, depending on size. 15 kW changes nothing but the cost.

**Sensitivity** (checked with the oracle, not on screen). With no part-load COP gain, 30,000 Btu/h with 10 kW wins. With a 30% gain, or a minimum speed of 20% or 40%, 36,000 with 10 kW wins. The robust results hold in every case: 10 kW of backup, a balance point between about 9 and 16°F, and smaller savings with each size up. That is why the lesson states the rule and doesn't name a size.

Lesson text: "Go up a size only while 15 years of bill savings beat the extra cost; each size up saves less than the one before. Then add just enough backup to cover the coldest hours on record, and no more."

## BP-1 Play

- **Controls:** two radio groups, Heat pump size (24,000 / 30,000 / 36,000 / 42,000 / 48,000 Btu/h at 47°F, with cost) and Backup heat (none / 5 / 10 / 15 kW, with cost). They start at 24,000 and none.
- **Status line** (`role="status"`): "Balance point B°F. Cold hours in 25 years: H. Average year: K kWh, $X. 15-year cost $T." The cost is followed by "Lowest cost with no cold hours: you found it." when the design is the best one, or by "Not yet the lowest cost with no cold hours." otherwise.
- **Table** (text, not a picture): at −20, −5, 5, 15, 25, 35 and 47°F it lists the heating load, the heat pump's capacity and the backup. A row is marked "short" where capacity plus backup is less than the load.
- **Lesson:** shown while the best design is selected.

## BP-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Design | Balance point | Cold hours in 25 years | kWh (average year) | Bill | 15-year cost |
|---|---|---|---|---|---|---|
| B1 | 24,000, none | 23.7°F | 36,426 | 7,925 | $1,224 | $29,360 (cold) |
| B2 | 24,000, 10 kW | 23.7°F | 2 | 11,275 | $1,742 | $38,630 (cold) |
| B3 | 36,000, 10 kW | 9.2°F | 0 | 9,778 | $1,511 | $37,665 (best) |
| B4 | 30,000, 10 kW | 16.1°F | 0 | 10,320 | $1,595 | $37,675 |
| B5 | 36,000, 5 kW | 9.2°F | 334 | 9,767 | $1,509 | $37,135 (cold) |
| B6 | 48,000, 10 kW | −1.7°F | 0 | 9,276 | $1,433 | $38,995 |

## Must not happen

- Leaky House's or any other game's numbers change.
- Any program, trademark or organization name on screen. The equipment curves don't claim to meet any rating or program specification.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
