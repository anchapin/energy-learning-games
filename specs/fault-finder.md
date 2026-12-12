# Fault Finder (G4, #27)

Read a day of trend data from four air handlers and diagnose each one. The faults are heating and cooling at the same time, a stuck outdoor-air damper and an all-day schedule; one unit is working properly. A right answer shows the evidence and what the fault wastes in a day.

Audience: early-career energy modelers and building-science students.

## Data

| Value | Source |
|---|---|
| Outdoor temperature for each hour of April 15 at Minneapolis–St. Paul airport (USW00014922), 39.4 to 54.0°F | NOAA NCEI U.S. Climate Normals 1991–2020, hourly, `HLY-TEMP-NORMAL`: https://www.ncei.noaa.gov/data/normals-hourly/1991-2020/access/USW00014922.csv (public domain), retrieved 2026-12-12. Stored as `data/noaa-msp-april-15-hourly-normals.json` |

**Illustrative (labelled so on screen).** One air handler, 4,000 cfm (1.08 × 4,000 = 4,320 Btu/h per °F), with a 3 kW fan. It uses the same controls in every case:
- **Schedule:** occupied 06:00 to 18:00; the fan is off otherwise.
- **Return air:** 72°F. **Supply air setpoint:** 55°F.
- **Outdoor-air damper:** at least 20% open.
  - When outdoor air is below 55°F, the economizer opens the damper until mixed air is 55°F: fraction = (72 − 55) ÷ (72 − outdoor).
  - Between 55 and 65°F it is 100% open; above that it returns to 20%.
- **Coils:** the heating coil adds up to 40°F at 100% valve; the cooling coil removes up to 25°F at 100% valve.
- **Trends show commands:** the valve and damper positions are what the controller commands, as a building automation system trends them, not what the equipment actually does.

**The four cases**, shown in this order:
1. **Leak:** the heating valve stays at 30% (a control fault). The cooling valve opens to bring the supply air back to 55°F.
2. **Normal:** no fault.
3. **Schedule:** the unit runs all day, so the fan also runs from 18:00 to 06:00.
4. **Damper:** the damper is stuck fully open. Mixed air equals outdoor air, so the controller sees cold mixed air and commands the damper to its 20% minimum, and the heating valve opens.

**Waste per day**, against the normal case, which in April uses no coil energy:

| Case | Waste |
|---|---|
| Leak | 622 kBtu of heating and 622 kBtu of cooling |
| Schedule | 36 kWh of fan energy |
| Damper | 316 kBtu of heating |

## Lesson (unit-tested)

Each fault has its own signature in the trends, and each is tested as stated:
- **Heating and cooling at once:** both valves are open in the same hour.
- **Damper stuck open:** mixed air equals outdoor air while the commanded damper position says 20%.
- **All-day schedule:** the fan runs at night.
- **Normal:** none of these appears, and both coils stay at 0% because the economizer holds mixed air at 55°F.

Lesson text: "Each fault leaves a signature: heating and cooling valves open together; mixed air that follows outdoor air whatever the damper command says; a fan running at night. Check the signatures before you trust the commands."

## FF-1 Play

- **Each case shows:**
  - the trend as text, every 3 hours from 00:00 to 21:00, in the form "06:00: outdoor 39.4°F, mixed air 55.0°F, supply air 55.0°F, outdoor-air damper 52%, heating valve 0%, cooling valve 0%." or "00:00: outdoor 43.5°F, fan off.";
  - a radio group "Diagnosis" with Not diagnosed yet / Heating and cooling at the same time / Outdoor-air damper stuck open / Running on an all-day schedule / No fault. It starts at "Not diagnosed yet".
- **Feedback line**, once the case is diagnosed:
  - **Right:** "Right." followed by the evidence and the waste, e.g. "Right. Mixed air follows outdoor air while the damper command says 20%: the damper is stuck open. It wastes 316 kBtu of heating a day."
  - **Wrong:** "Not this one." followed by a clue for that case, e.g. "Compare mixed air with outdoor air."
- **Status line** (`role="status"`): "Diagnosed correctly: N of 4." When all four are right, " All four: well done." follows.
- **Lesson:** shown once all four are right.

## FF-2 Both builds, keyboard and pointer, 360 px, Spanish

As for the other games. Nothing is recorded.

## Scenarios

| ID | Action | Status |
|---|---|---|
| F1 | start | Diagnosed correctly: 0 of 4. |
| F2 | case 1 → Heating and cooling at the same time | 1 of 4; feedback "Right. Both valves are open in the same hours: heating 30% and cooling 48%. It wastes 622 kBtu of heating and 622 kBtu of cooling a day." |
| F3 | case 2 → Outdoor-air damper stuck open | 1 of 4; feedback "Not this one. Every reading here is what the controls should do." |
| F4 | all four right | 4 of 4, the lesson shows |

## Must not happen

- Any other game's numbers change.
- Any product, trademark or organization name on screen.
- Builds that differ, mouse-only or keyboard-only play, machine paths, non-public data.
