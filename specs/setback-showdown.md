# Setback Showdown (G9, #29)

Set a night thermostat setback for a house in Minneapolis through January, then choose when and how it recovers to 68°F. Play it twice: once with a gas furnace and once with a heat pump that has electric backup strips. The goal is the lowest January bill with no cold hours while the family is awake.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Outdoor temperature for every hour of January: the 1991–2020 hourly normal at Minneapolis–St. Paul airport (USW00014922), 12.2 to 22.6°F | NOAA NCEI U.S. Climate Normals, hourly, `HLY-TEMP-NORMAL`: https://www.ncei.noaa.gov/data/normals-hourly/1991-2020/access/USW00014922.csv (public domain), retrieved 2026-12-12. Stored as `data/noaa-msp-january-hourly-normals.json` (744 values) |
| Electricity, Minnesota residential 2024: 15.45 ¢/kWh; natural gas: $10.65/Mcf at 1.036 MMBtu/Mcf | already in `data/eia-2024-prices-emissions.json` (EIA) |

**Why normals here.** Normals are a typical January, smoothed. That suits a comparison of schedules on an ordinary month. They have no cold snaps, so they understate how hard recovery is in a real cold spell, and the disclaimer says so. Balance Point, which is about extremes, uses observed hours instead.

**Illustrative (labelled so on screen):**
- **House:** heat loss 350 Btu/h per °F; thermal mass 10,000 Btu per °F (a time constant of about 29 hours).
- **Gas furnace:** 60,000 Btu/h output, 95% efficient.
- **Heat pump:** the 36,000 Btu/h unit from Balance Point, with the same capacity and COP curves at full output.
  - Its backup is 10 kW of resistance strips.
  - The strips come on only when the house is more than 2°F below the setpoint, as many thermostats stage them.
- **Thermostat:** 68°F from 06:00 to 22:00.
  - **Setback:** 0, 4, 8 or 12°F lower from 22:00.
  - **Recovery:** starts at 03:00, 04:00, 05:00 or 06:00, and either **jumps** to 68°F or **ramps** 2°F an hour until it reaches 68°F.
- **Simulation:** 6-minute steps. In each step the equipment delivers what would bring the house to the setpoint, up to its capacity. January is run twice, and the second run is scored so the house starts from a realistic state.
- **A cold hour:** time while awake (06:00–22:00) with the house below 67°F, counted in tenths of an hour.

## Lesson (unit-tested)

**Furnace.**
- With no setback, January costs $145.
- Every setback that leaves no cold hours costs less: $141 to $143.
- The deepest setbacks need the earliest recovery. Recover too late and the family wakes up cold.
- Lowest with no cold hours: $141. Every no-complaint setback is within $2 of it, so all of them count as best.

**Heat pump.**
- With no setback, January costs $254.
- **Every jump recovery** that leaves no cold hours costs more ($263 to $289). The jump turns on the strips, which use 2 to 3 times as much electricity per unit of heat as the heat pump in January (its COP here is 2.2 to 2.6).
- **Only a 4°F setback ramped from 03:00 saves anything:** $251, $3 a month. It is the only plan within $2 of the lowest.

**Robustness** (checked with the oracle, not on screen). With the thermal mass at 6,000 or 15,000 Btu/°F:
- with the furnace, every setback without cold hours still saves;
- with the heat pump, every jump recovery still costs more than no setback;
- with the heat pump, the ramp saves $5 in the lighter house and nothing in the heavier one.

Lesson text, furnace: "With a furnace, a night setback saves: the cooler house loses less heat, and the furnace has the power to recover quickly. Just start recovery early enough to be back at 68°F by 06:00."

Lesson text, heat pump: "With a heat pump, jumping back to 68°F turns on the backup strips, which use two to three times as much electricity for the same heat, so the setback costs more than it saves. Only a small setback with a slow ramp saves anything, and only a little."

## SS-1 Play

- **Controls:** four radio groups.
  - Heating: Gas furnace / Heat pump with backup strips.
  - Night setback: None / 4°F / 8°F / 12°F.
  - Recovery starts: 03:00 / 04:00 / 05:00 / 06:00.
  - Recovery: Jump to 68°F / Ramp 2°F an hour.
  - Start: furnace, no setback, 06:00, jump.
- **Status line** (`role="status"`):
  - Furnace: "January gas bill $B, $D less than no setback. Cold hours while awake: H."
  - Heat pump: "January electric bill $B, $D more than no setback. Cold hours while awake: H. Backup strips on for S hours."
  - The bill clause reads "the same as no setback" when there is no difference.
  - When the plan has no cold hours and is within $2 of the lowest for that heating, "Lowest bill with no cold hours, within $2: you found it." follows.
  - Otherwise "Not yet the lowest bill with no cold hours." follows.
  - Hours have one decimal.
- **Lesson:** the text for the current heating, shown while a best plan for it is selected.

## SS-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Heating | Setback | Recovery | Bill | Cold hours | Strips |
|---|---|---|---|---|---|---|
| T1 | furnace | none | — | $145 | 0.0 | — |
| T2 | furnace | 8°F | 03:00 jump | $141 (best) | 0.0 | — |
| T3 | furnace | 8°F | 06:00 jump | $139 | 49.6 | — |
| T4 | heat pump | none | — | $254 | 0.0 | 0.0 |
| T5 | heat pump | 8°F | 03:00 jump | $286 | 0.0 | 42.2 |
| T6 | heat pump | 4°F | 03:00 ramp | $251 (best) | 0.0 | 0.3 |
| T7 | heat pump | 4°F | 04:00 ramp | $250 | 23.4 | 1.0 |

## Must not happen

- Any other game's numbers change.
- Any program, trademark or organization name on screen. The thermostat logic doesn't claim to copy any product.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
