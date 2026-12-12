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
- **Heat pump:** the 36,000 Btu/h unit from Balance Point, with the same capacity curve and the same part-load COP (up to 15% better at low output; `copAt` in the Balance Point model).
  - Its backup is 10 kW of resistance strips.
  - The strips come on when the house is more than 2°F below the setpoint and stay on until it reaches the setpoint (checked after each 6-minute step, so during a ramp they let go each time the house catches up) (a common staging rule; the game copies no particular thermostat).
- **Thermostat:** 68°F from 06:00 to 22:00.
  - **Setback:** 0, 4, 8 or 12°F lower from 22:00.
  - **Recovery:** starts at 03:00, 04:00, 05:00 or 06:00, and either **jumps** to 68°F or **ramps** 2°F an hour until it reaches 68°F. A ramp keeps rising after 06:00 if it has not reached 68°F, and those hours can be cold.
- **Simulation:** 6-minute steps. In each step the equipment delivers what would bring the house to the setpoint, up to its capacity. January is run twice, and the second run is scored so the house starts from a realistic state.
- **A cold hour:** time while awake (06:00–22:00) with the house below 67°F, counted in tenths of an hour.

## Lesson (unit-tested)

The $2 tolerance compares bills before rounding.

**Furnace.**
- With no setback, January costs $145.
- All 8 setbacks that leave no cold hours cost less: $141 to $143.
- The deepest setbacks need the earliest recovery. Recover too late and the family wakes up cold.
- Lowest with no cold hours: 8°F from 04:00, $140.56. Six plans are within $2 of it: 4°F from 04:00 (jump or ramp) or from 05:00, 8°F from 03:00 or 04:00, and 12°F from 03:00. 4°F from 03:00 ($142.56 ramped, $142.86 jumped) is not. The ramped one misses by less than a cent, so a change to the data or the time step could flip it; the test pins the whole list.

**Heat pump.**
- With no setback, January costs $235. That is the lowest bill.
- **Every jump recovery** costs more than no setback, whether or not it leaves cold hours. Those without cold hours cost $22 or more extra on the rounded bill ($257 to $293; the smallest unrounded gap is $21.96). The jump turns on the strips. Over January the heat pump delivers 2 to 3 units of heat per unit of electricity (tested on the no-setback run), and the strips deliver 1.
- Every setback with no cold hours costs more than none. Only a 4°F setback ramped from 03:00 ($236.79) is within $2 of no setback: at best it breaks even.

**Not unit-tested.** In an earlier version of the model (full-output COP, strips without latching), changing the thermal mass to 6,000 or 15,000 Btu/°F did not change either lesson's direction. The current model was not re-checked that way. The oracle script is not committed. It re-implements the same assumptions, so it checks the arithmetic, not the physics.

Lesson text, furnace: "With a furnace, a night setback saves: the cooler house loses less heat, and the furnace has the power to recover quickly. Just start recovery early enough to be back at 68°F by 06:00."

Lesson text, heat pump: "With a heat pump, a night setback doesn't pay. Jumping back to 68°F turns on the backup strips, which use two to three times as much electricity for the same heat, so every jump costs more than no setback. A small setback with a slow ramp at best breaks even."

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
| T2b | furnace | 8°F | 04:00 jump | $141 (lowest, $140.56) | 0.0 | — |
| T3 | furnace | 8°F | 06:00 jump | $139 | 49.6 | — |
| T4 | heat pump | none | — | $235 (best) | 0.0 | 0.0 |
| T5 | heat pump | 8°F | 03:00 jump | $282 | 0.0 | 55.4 |
| T6 | heat pump | 4°F | 03:00 ramp | $237 (best, within $2) | 0.0 | 1.5 |
| T7 | heat pump | 4°F | 04:00 ramp | $239 | 18.9 | 5.0 |
| T8 | heat pump | 8°F | 03:00 ramp | $255 | 26.5 | 24.8 |

## Must not happen

- Any other game's numbers change.
- Any program, trademark or organization name on screen. The thermostat logic doesn't claim to copy any product.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
