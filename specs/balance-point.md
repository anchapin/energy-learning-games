# Balance Point (G8, #25)

Size a heat pump for a house in Minneapolis. Pick its size and how much electric-resistance backup to add. The page shows the heating load and the heat pump's capacity across outdoor temperatures. The **balance point** is where the two meet: below it the heat pump can't keep up, and backup heat (or a cold house) makes up the rest. The goal is the lowest 15-year cost with no cold hours.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Every hourly air temperature from 2000 to 2024 at Minneapolis–St. Paul airport (USAF-WBAN 726580-14922): the routine hourly report (FM-15), one per clock hour | NOAA NCEI Global Hourly (Integrated Surface Database), public domain: `https://noaa-global-hourly-pds.s3.amazonaws.com/<year>/72658014922.csv`, the NOAA Open Data copy of `https://www.ncei.noaa.gov/data/global-hourly/access/`, retrieved 2026-12-12 |
| Electricity price, Minnesota residential 2024: 15.45 ¢/kWh | already in `data/eia-2024-prices-emissions.json` (EIA) |

**The readings.** Each routine hourly report (FM-15) with a valid temperature is assigned to the nearest clock hour (UTC). Most reports are filed at :53. Where two reports fall on the same hour, the closer one is kept (733 cases); 34 readings are missing or failed quality control.
- **Total:** 218,872 readings, between 8,717 and 8,782 a year.
- **Storage:** the number of hours at each temperature as recorded (0.1°C, so nothing is lost), in `data/noaa-msp-hourly-2000-2024-bins.json`.
- **Rebuilding:** `scripts/bin_isd_hourly.py` rebuilds the file from the 25 downloaded CSVs.
- **Left out:** years before 2000, because their hourly record is incomplete.
- A test keeps the model's copy equal to the file.
- An independent rebuild by the reviewer, using the nearest-hour rule, matched this count exactly. The first rule, the first report in each hour, kept late-filed readings and dropped valid :53 ones.

**How the readings are used.**
- **Energy:** the average year. The few missing hours are filled pro rata over the 219,144 hours of 2000–2024, leap days included, giving 7,348 heating degree-days at 65°F.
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

Of the 20 designs, 9 have no cold hours in 25 years.
- **Cheapest over 15 years:** 36,000 Btu/h with 10 kW backup, **$37,665**, balance point 9.2°F.
- **Runner-up:** 30,000 Btu/h with 10 kW, only $10 behind.
- **Next:** $500 further.

The model is not precise to $10, so **designs within $100 of the cheapest count as best**. Exactly these two do, and the status line says so ("within $100").

**Size steps.** Bills by size, with enough backup, are $1,743, $1,595, $1,511, $1,463 and $1,434 a year. Over 15 years each step up saves less: $2,220, $1,260, $720, $435. Each step costs $1,250. So the steps up to 36,000 pay for themselves, though the last one only by $10, and the steps beyond don't.

**Backup.** Every size except 24,000 needs 10 kW to cover the coldest hours on record; 24,000 needs 15 kW (10 kW leaves 2 cold hours). 5 kW leaves 45 to 3,311 cold hours, depending on size. 15 kW changes nothing but the cost.

**Sensitivity** (checked with the oracle, not on screen). Which of the two co-best designs is cheapest is noise:
- **30,000 wins:** with an electricity price 1% lower (15.3¢), a cycling factor of 0.4, or no part-load COP gain.
- **36,000 wins:** with a 30% gain, or a minimum speed of 20% or 40%. The results that hold in every case are 10 kW of backup, a balance point between about 9 and 16°F, and smaller savings with each size up. That is why the lesson states the rule without naming a size, and why both designs count as best.

Lesson text: "Go up a size only while 15 years of bill savings beat the extra cost; each size up saves less than the one before. Then add just enough backup to cover the coldest hours on record, and no more."

## BP-1 Play

- **Controls:** two radio groups, Heat pump size (24,000 / 30,000 / 36,000 / 42,000 / 48,000 Btu/h at 47°F, with cost) and Backup heat (none / 5 / 10 / 15 kW, with cost). They start at 24,000 and none.
- **Status line** (`role="status"`): "Balance point B°F. Cold hours in 25 years: H. Average year: K kWh, $X. 15-year cost $T." The cost is followed by "Lowest cost with no cold hours, within $100: you found it." when the design is one of the two best, or by "Not yet the lowest cost with no cold hours." otherwise.
- **Table** (text, not a picture): at −20, −5, 5, 15, 25, 35 and 47°F it lists the heating load, the heat pump's capacity and the backup. A row is marked "short" where capacity plus backup is less than the load.
- **Lesson:** shown while one of the two best designs is selected.

## BP-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Design | Balance point | Cold hours in 25 years | kWh (average year) | Bill | 15-year cost |
|---|---|---|---|---|---|---|
| B1 | 24,000, none | 23.7°F | 36,511 | 7,930 | $1,225 | $29,375 (cold) |
| B2 | 24,000, 10 kW | 23.7°F | 2 | 11,281 | $1,743 | $38,645 (cold) |
| B3 | 36,000, 10 kW | 9.2°F | 0 | 9,783 | $1,511 | $37,665 (best) |
| B4 | 30,000, 10 kW | 16.1°F | 0 | 10,326 | $1,595 | $37,675 (best, within $100) |
| B5 | 36,000, 5 kW | 9.2°F | 334 | 9,772 | $1,510 | $37,150 (cold) |
| B6 | 48,000, 10 kW | −1.7°F | 0 | 9,281 | $1,434 | $39,010 |

## Must not happen

- Leaky House's or any other game's numbers change.
- Any program, trademark or organization name on screen. The equipment curves don't claim to meet any rating or program specification.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
