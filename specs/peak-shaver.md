# Peak Shaver (G3, #26)

A small business pays for electricity under a time-of-use tariff with two demand charges. Choose when two delivery vans charge, how fast they charge, when a 3-hour process runs and how a battery runs. The goal is the lowest monthly bill. The page shows the bill's parts, the hours that set each demand charge and the load for every hour of the day.

Audience: early-career energy modelers and building-science students.

## Data

Everything in this game is **illustrative**, and the disclaimer says so on screen. No real utility's tariff is copied.

- **Day:** one weekday, by hour. A month is 22 identical weekdays; weekends are left out.
- **Base load (kW, hour starting 00:00 … 23:00):** 8, 8, 8, 8, 8, 9, 12, 20, 26, 28, 30, 31, 31, 32, 32, 31, 29, 25, 16, 13, 12, 11, 10, 9.
- **Energy price:**
  - $0.10/kWh before 07:00 and from 21:00;
  - $0.30/kWh from 16:00 to 21:00 (on-peak);
  - $0.15/kWh at other times.
- **Demand charges:**
  - **On-peak:** $15 per kW of the highest hour between 16:00 and 21:00.
  - **Maximum demand:** $5 per kW of the highest hour of the day.
  - Demand is measured by the hour; real meters usually use 15-minute intervals, and the disclaimer says so.
  - Each charge is rounded to the dollar on its own.
- **Vans:** two, back at the depot from 18:00, gone at 07:00; each needs 60 kWh.
  - Charging starts at 18:00, 21:00 or 00:00, at 7.2 or 19.2 kW per van, until full.
  - Starting at 00:00 at 7.2 kW does not finish by 07:00, so that choice has no bill.
- **Process:** 15 kW for 3 hours, starting at 10:00, 17:00, 22:00 or 05:00.
- **Battery:** 40 kWh usable, 20 kW, 90% round trip. It refills evenly from 00:00 to 07:00 with what it delivered ÷ 0.9 (44.4 kWh after a full discharge). It discharges in one of three modes:
  - **Off.**
  - **On a clock:** full power from 16:00 until empty.
  - **Flatten 16:00–21:00:** holds every on-peak hour at the lowest level its energy and power allow.

The energy charge is 22 × Σ(hourly kW × price), rounded to the dollar.

## Lesson (unit-tested)

There are 60 plans with full vans. The best is unique: **vans from 21:00 at 7.2 kW, process at 05:00, battery flattening 16:00–21:00, at $2,243 a month.** The starting plan costs $4,144.

Each part of the rule is tested against a rival that breaks it:

| Rival | Monthly bill |
|---|---|
| Battery on a clock (it empties by 18:00, before the evening's peak) | $2,318 |
| Fast charging (49.4 kW at 21:00 sets the maximum-demand charge) | $2,314 |
| Process at 22:00, stacked on the vans | $2,269 |
| Process at 17:00, in the on-peak window | $2,573 |
| Best plan with the battery off | $2,678 |

Lesson text: "Move what can wait out of 16:00–21:00, and spread it so no hour piles up: charge the vans slowly and run the process in the quietest hours. Then let the battery flatten the on-peak window instead of running on a clock. Each demand charge is set by a single hour, so one piled-up hour costs all month."

"The quietest hours" is tested as stated. With the rest of the best plan, starting the process at 05:00 gives the lowest highest hour of the day (35.1 kW) of the slots outside the on-peak window: 10:00 gives 46.0 and 22:00 gives 43.7. 05:00 still overlaps the vans' last part-hour (4.8 kW); the lesson doesn't claim otherwise.

**Fragile detail (not the result):** the best plan's highest hour is 05:00 at 35.1 kW, just ahead of 07:00 at 35.0 kW. A small change to the overnight refill would move the named hour, though not the bill's ranking.

## PS-1 Play

- **Controls:** four radio groups.
  - Vans start charging: 18:00 / 21:00 / 00:00.
  - Charger: 7.2 kW per van / 19.2 kW per van.
  - Process starts: 10:00 / 17:00 / 22:00 / 05:00.
  - Battery: Off / On a clock: full power from 16:00 / Flatten 16:00–21:00.
  - Start: 18:00, 19.2 kW, 17:00, Off.
- **Tariff on screen:** the intro states every price and both demand charges.
- **Status line** (`role="status"`): "Energy $E. On-peak demand $P (X kW at HH:00). Maximum demand $F (Y kW at HH:00). Monthly bill $B."
  - When the plan is the best one, "Lowest bill: you found it." follows.
  - Otherwise "Not yet the lowest bill." follows.
  - When the vans are not full by 07:00, the status line reads "The vans are not full by 07:00. Choose a faster charger or an earlier start." and no bill is shown.
  - kW values have one decimal. Where several hours tie, the earliest is named.
- **Hourly load:** one line of text, "Load by hour (kW): 00:00 A · 01:00 B · …", 24 values to one decimal.
- **Lesson:** shown once the best plan has been found.

## PS-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Vans | Charger | Process | Battery | Energy | On-peak | Maximum | Bill |
|---|---|---|---|---|---|---|---|---|
| S1 | 18:00 | 19.2 | 17:00 | Off | $2,756 | $1,041 (69.4 kW at 18:00) | $347 (69.4 kW at 18:00) | $4,144 |
| S2 | 21:00 | 7.2 | 05:00 | Flatten | $1,902 | $165 (11.0 kW at 16:00) | $176 (35.1 kW at 05:00) | $2,243 (best) |
| S3 | 21:00 | 7.2 | 05:00 | Clock | $1,902 | $240 (16.0 kW at 18:00) | $176 (35.1 kW at 05:00) | $2,318 |
| S4 | 21:00 | 19.2 | 05:00 | Flatten | $1,902 | $165 (11.0 kW at 16:00) | $247 (49.4 kW at 21:00) | $2,314 |
| S5 | 21:00 | 7.2 | 22:00 | Flatten | $1,885 | $165 (11.0 kW at 16:00) | $219 (43.7 kW at 00:00) | $2,269 |
| S6 | 21:00 | 7.2 | 17:00 | Flatten | $2,083 | $330 (22.0 kW at 16:00) | $160 (32.0 kW at 13:00) | $2,573 |
| S7 | 00:00 | 7.2 | any | any | not full by 07:00 | | | |
| S8 | 18:00 | 19.2 | 17:00 | Flatten | $2,598 | $741 (49.4 kW at 18:00) | $247 (49.4 kW at 18:00) | $3,586 (power-limited: the battery delivers 38 kWh) |

Hourly load for S2: 28.7 ×5, 35.1, 33.3, 35.0, 26.0, 28.0, 30.0, 31.0, 31.0, 32.0, 32.0, 31.0, 11.0 ×5, 25.4, 24.4, 23.4.

## Must not happen

- Any other game's numbers change.
- Any utility, program, trademark or organization name on screen.
- Builds that differ, mouse-only or keyboard-only play, machine paths.
