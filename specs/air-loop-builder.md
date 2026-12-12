# Air Loop Builder (G6, #28)

Build one air loop for a small office with three zones: a core that needs cooling all year, a south zone, and a north zone that needs heat in winter. Choose the supply fan, the zone terminals, the supply-air setpoint manager and the outdoor-air control. The goal is the lowest cost over three typical days with every zone comfortable every occupied hour.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Outdoor temperature for each hour of January 15, April 15 and July 15 at Minneapolis–St. Paul airport (USW00014922) | NOAA NCEI U.S. Climate Normals 1991–2020, hourly, `HLY-TEMP-NORMAL`: https://www.ncei.noaa.gov/data/normals-hourly/1991-2020/access/USW00014922.csv (public domain), retrieved 2026-12-12. Stored as `data/noaa-msp-typical-days-hourly-normals.json` |
| Minnesota commercial prices, 2024: 12.35 ¢/kWh; natural gas $8.46/Mcf at 1.036 MMBtu/Mcf | already in `data/eia-2024-prices-emissions.json` ("commercial"; EIA) |

Times are local standard time.

**Illustrative (labelled so on screen).**
- **Occupied hours:** 06:00 to 18:00. The loop is off at other times, and those hours are not scored.
- **Zones:** sensible cooling load at 72°F, in Btu/h. Solar follows a triangle that peaks at 12:00 and is zero before 06:30 and after 18:30. It is scaled by 1.0 in January, 0.8 in April and 0.55 in July, because low winter sun reaches deep into a south facade.

  | Zone | Internal gain | Envelope | Peak solar |
  |---|---|---|---|
  | Core | 40,000 | — | — |
  | South | 12,000 | 600 per °F | 24,000 |
  | North | 10,000 | 900 per °F | — |

- **Terminal boxes:**
  - Each box's maximum airflow covers its zone's July peak at 55°F supply air, plus 10%: core 2,397 cfm, south 1,772 cfm, north 1,117 cfm, 5,286 cfm in all.
  - The minimum airflow is 30% of the maximum.
- **Supply fan:** 1 W per cfm at design flow (5.29 kW).
  - **Variable speed:** fraction of design power = 0.1 + 0.9 × (flow fraction)^2.5.
  - **Constant speed with VAV boxes:** the fan rides its curve as the boxes close, so power is 0.55 + 0.45 × the flow fraction.
  - **With constant-volume boxes**, flow never changes, so the fan runs at design power whichever fan type is chosen.
- **Zone terminals:**
  - **Constant volume with reheat:** maximum flow always; each box reheats to hold 72°F.
  - **VAV with reheat:** flow follows the cooling load between the minimum and maximum; reheat holds 72°F at the minimum.
  - **VAV, no reheat:** the same flow rule, but a zone that needs heat cools down. Its temperature is solved from the heat balance.
  - **Any terminal:** a zone whose load exceeds the cooling at maximum flow warms up, solved the same way.
- **Supply-air setpoint manager:**
  - **Fixed 55°F.**
  - **Reset by outdoor temperature:** 55°F at 70°F and above, 62°F at 50°F and below, linear between.
  - **Reset by the warmest zone:** the warmest supply air that still lets every zone meet its load at maximum flow, kept between 55 and 62°F.
- **Outdoor air:**
  - **Minimum:** 20% outdoor air.
  - **Economizer:** below 65°F outdoors, outdoor air opens to bring mixed air to the supply setpoint (up to 100%). Return air is 72°F.
- **Coils:** the central cooling coil cools mixed air to the setpoint, and the central heating coil heats it when mixed air is colder.
  - Cooling is electric at COP 3.0.
  - Heating (central and reheat) is gas at 80% efficiency.
- **Comfort:** a zone-hour is comfortable from 70 to 75°F. Three zones × 12 hours × 3 days = 108 zone-hours.
- **Best:** every zone-hour comfortable, and a cost within $2 of the lowest comfortable plan, compared before rounding.

## Lesson (unit-tested)

- **VAV, no reheat:** every such plan leaves zones cold. The worst reading is the north zone in January, 32.7°F at 07:00 with a fixed 55°F supply.
- **Reset by outdoor temperature:** every such plan leaves the core too warm in January, because 62°F air can't carry the core's gain.
- **Constant volume with reheat:** comfortable with fixed 55°F or warmest-zone reset, but the cheapest such plan costs $56.78, about 1.8 times the best. It reheats air it has just cooled.
- **Variable vs constant speed:** for VAV with reheat, a variable-speed fan is cheaper in every pairing.
- **Economizer:** cheaper than minimum outdoor air in every pairing.
- **Best:** variable-speed fan, VAV with reheat, fixed 55°F, economizer: $32.30. Warmest-zone reset with the same pieces costs $33.89, within $2, so it also counts as best. The next comfortable plan costs $41.26.
- **Why the reset doesn't help here:** the core needs nearly design cooling all day in every season, so warmest-zone reset sits at 56.5°F every hour.

Lesson text: "Each piece has a job. VAV boxes with reheat let one supply temperature serve a core that needs cooling all year and a north zone that needs heat; without reheat the north zone goes cold, and constant volume reheats air it has just cooled. A variable-speed fan turns lower airflow into savings, and an economizer cools with outdoor air for free. Resetting supply air by outdoor temperature starves the core of cooling. Here the core also holds a warmest-zone reset at 56.5°F, so it saves nothing."

## AL-1 Play

- **Controls:** four radio groups.
  - Supply fan: Constant speed / Variable speed.
  - Zone terminals: Constant volume with reheat / VAV with reheat / VAV, no reheat.
  - Supply-air setpoint: Fixed 55°F / Reset by outdoor temperature (55–62°F) / Reset by the warmest zone (55–62°F).
  - Outdoor air: Minimum (20%) / Economizer (up to 100% below 65°F).
  - Start: constant speed, constant volume with reheat, fixed 55°F, minimum.
- **Status line** (`role="status"`): "Three typical days cost $T: cooling $C, heating $H, fan $F. Zone-hours outside 70–75°F: N of 108." Then either "Lowest cost with every zone comfortable, within $2: you found it." or "Not yet the lowest cost with every zone comfortable."
- **Worst reading**, when any zone-hour is uncomfortable: "Worst: the north zone at 32.7°F, January 07:00."
- **Lesson:** shown while a best plan is selected.

## AL-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Fan | Terminals | Setpoint | Outdoor air | Cost | Uncomfortable | Worst |
|---|---|---|---|---|---|---|---|
| A1 | constant | CV reheat | 55°F | minimum | $76.43 | 0 | — |
| A2 | variable | VAV reheat | 55°F | economizer | $32.30 (best) | 0 | — |
| A3 | variable | VAV reheat | warmest | economizer | $33.89 (best) | 0 | — |
| A4 | variable | VAV, no reheat | 55°F | economizer | $21.75 | 41 | north 32.7°F, January 07:00 |
| A5 | variable | VAV reheat | outdoor | economizer | $32.64 | 24 | core 77.5°F, January 06:00 |
| A6 | constant | VAV reheat | 55°F | economizer | $42.09 | 0 | — |

## Must not happen

- Any other game's numbers change.
- Any product, trademark or organization name on screen.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
