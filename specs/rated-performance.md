# Rated Performance: spec

## Learning goal

Many green-building rating systems award energy points by comparing two models of the same building: a **baseline** built by fixed rules, and the **proposed** design. Players learn what goes in each model, why the baseline's regulated inputs are fixed reference values (so every design is measured against the same yardstick), and why unregulated plug and process loads are the same in both models, which shrinks the percentage improvement.

This is a simplified teaching version in the style of a performance-rating method. It is not any official method or rating system, and no rating-system or standard's name, logo or trademark appears in the game (RP-7).

## Model

The building is the Leaky House house (walls, windows, air leaks; same areas, U-values and heating-load formula, `specs/leaky-house.md`) in Denver (heating degree-days 5,862.0, the cited 1991–2020 normal), with 2,000 ft² of floor. All values other than the climate are illustrative, and the screen says so (RP-7). Energy use is in MMBtu/yr; this version compares energy use, not energy cost.

- Heating: the Leaky House heating load ÷ the heat pump's COP, rounded to 0.1.
- Lighting: lighting power (W/ft²) × 2,000 ft² × 3,000 h/yr, in kWh, × 3,412 Btu/kWh, rounded to 0.1.
- Plug and process: set by the building use, the same in both models.
- Total: heating + lighting + plug and process, rounded to 0.1.
- Percent better: (baseline total − proposed total) ÷ baseline total × 100, rounded to 0.1.
- Points: 5% better earns 1 point, 10% 2, 15% 3, 20% 4, 25% or more 5.

**Baseline (the method's fixed reference values):** R-13 walls, double-pane windows, sealed air (0.5 ACH), 1.0 W/ft² lighting, a COP 2.5 heat pump; plug and process loads the same as the proposed design.

**Proposed options** (cost over the reference design; budget $6,000):

| Group | Options |
|---|---|
| Building use | Light plug loads (10 MMBtu/yr) · Typical plug loads (20 MMBtu/yr) · Heavy plug loads (40 MMBtu/yr) |
| Walls | R-13 (reference) · R-21 (+$3,000) |
| Windows | Double pane (reference) · Triple pane (+$5,000) |
| Air sealing | Sealed, 0.5 ACH (reference) · Tight, 0.25 ACH (+$2,500) |
| Lighting | 1.0 W/ft² (reference) · 0.7 W/ft² (+$1,500) · 0.5 W/ft² (+$3,000) |
| Heat pump | COP 2.5 (reference) · COP 3.0 (+$2,500) · COP 3.5 (+$5,000) |

Baseline totals: 54.0 (light), 64.0 (typical), 84.0 (heavy) MMBtu/yr. The most points possible within budget: 5 (light), 4 (typical), 3 (heavy), for the same designs: unregulated loads alone change the score.

## Acceptance criteria

- **RP-1 Baseline rules.** Part 1 asks about six inputs in turn (walls, windows, air leakage, lighting power, heating efficiency, plug and process loads): "Input 1 of 6: Walls. What does the baseline model use?", with two buttons, "Reference value" and "Same as proposed". Answering shows whether it is right and why (the model's `quizFeedback`) and a running "Baseline rules: N of 6 right.", and disables both answer buttons, so a double-click answers once; a "Next input" button moves to the next input. After the sixth answer, "Baseline set up: all six inputs answered." and the buttons go. Regulated inputs use the reference value; plug and process loads use the same value as the proposed design. Part 2 never waits for the quiz.
- **RP-2 Proposed design.** Part 2 has six radio groups named Building use, Walls, Windows, Air sealing, Lighting and Heat pump, with the option labels above. It opens on typical plug loads and the reference design.
- **RP-3 Score.** A status line (`role="status"`) shows "N of 5 points. Proposed P MMBtu/yr vs baseline B: X% better. Cost $C of $6,000 budget.", or starts with "Over budget." instead of the points when the cost is over $6,000 (which earns no points).
- **RP-4 Both models.** Two text lines give each model's heating, lighting, plug and process, and total.
- **RP-5 Unregulated loads.** A line says "Plug and process loads: L MMBtu/yr in both models. Without them this design would be Y% better instead of X%." (only when the design is better than the baseline; otherwise "Plug and process loads: L MMBtu/yr in both models.").
- **RP-6 Most points possible.** A line gives "Most points possible here: N of 5.", and "You reached the most points possible here." when the design reaches it within budget.
- **RP-7 Honesty.** The screen says this is a simplified teaching version, not an official method or rating system, and which values are illustrative. No build contains a rating-system or standard's name (a test searches the built files).
- **RP-8 Input.** Every control works by keyboard and by pointer.
- **RP-9 Small screens.** At 360 px nothing needs horizontal scrolling and every control is fully on screen.
- **RP-10 Same model.** Both builds show the model's numbers and sentences.

## Scenarios

| ID | Building use | Design | Expected status |
|---|---|---|---|
| R1 | Typical | reference | 0 of 5 points. Proposed 64.0 MMBtu/yr vs baseline 64.0: 0.0% better. Cost $0 of $6,000 budget. |
| R2 | Typical | 0.5 W/ft², COP 3.0 | 4 of 5 points. Proposed 49.8 MMBtu/yr vs baseline 64.0: 22.2% better. Cost $5,500 of $6,000 budget. |
| R3 | Heavy | same as R2 | 3 of 5 points, 16.9% better (baseline 84.0, proposed 69.8) |
| R4 | Light | same as R2 | 5 of 5 points, 26.3% better (baseline 54.0, proposed 39.8); without plug loads 32.3% in all three |
| R5 | Typical | triple pane, tight | Over budget, cost $7,500 |
