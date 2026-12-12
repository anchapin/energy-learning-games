# Energy Learning Games

Small browser games that teach building-energy concepts by making the concept the rule of the game: you make a decision, see the result, and try again.

The first game is **Leaky House**: choose wall insulation, windows and air sealing on a budget to bring a house's annual heating load under a target.

The second is **Fast or Right?**: answer a client's questions with a slow full simulation or an instant surrogate model, and learn when the surrogate can be trusted (CVRMSE, extrapolation). Both models in it are toys: a one-line heat-loss formula and a straight line fitted to it. The third is **Rated Performance**: set up a baseline model by the rules, then design a building to earn points against it, and see why plug and process loads, the same in both models, shrink the percentage improvement. It is a simplified teaching version, not any official rating method. **Balance Point** has you size a cold-climate heat pump and its backup heat against every hour of 25 years of Minneapolis weather. Specs: [balance-point.md](specs/balance-point.md). **Peak Shaver** has you shift loads, schedule two vans' charging and run a battery under time-of-use prices and two demand charges. Specs: [peak-shaver.md](specs/peak-shaver.md). **Setback Showdown** has you set a night thermostat setback and its recovery through a Minneapolis January, with a gas furnace and then with a heat pump that has backup strips. Specs: [setback-showdown.md](specs/setback-showdown.md). **Fault Finder** has you diagnose four air handlers from a day of trend data: heating and cooling at once, a stuck damper, an all-day schedule, or no fault. Specs: [fault-finder.md](specs/fault-finder.md). **Air Loop Builder** has you choose the supply fan, zone terminals, supply-air setpoint manager and outdoor-air control for a three-zone office air loop, judged on comfort and cost over three typical days. Specs: [air-loop-builder.md](specs/air-loop-builder.md). **Portfolio Standard** has you manage five buildings for 10 years under an invented energy-use standard whose targets tighten twice: retrofit, or pay the fine? Specs: [portfolio-standard.md](specs/portfolio-standard.md). A companion page, **Retrofit plan**, spreads the Leaky House upgrades over three years with a yearly budget, so the order of upgrades changes 10 years of bills. Specs: [leaky-house.md](specs/leaky-house.md), [fast-or-right.md](specs/fast-or-right.md), [rated-performance.md](specs/rated-performance.md). Shared building blocks live in `src/kit/` and `tests/acceptance/kit.ts`. Every player-facing string is in one table per game (`src/<game>/strings.ts`, shared controls in `src/kit/strings.ts`); a test fails on text anywhere else. Every game also plays in Spanish: add `?locale=es` to the address or use the link under the title ([specs/localization.md](specs/localization.md)).

**Privacy:** Leaky House and Fast or Right? have an opt-in, local-only record of choices for class studies: off by default, never sent anywhere, and downloadable as JSON by the player. [docs/analytics.md](docs/analytics.md) lists exactly what it contains. Rated Performance, Retrofit plan, Portfolio Standard, Balance Point, Peak Shaver, Setback Showdown, Fault Finder and Air Loop Builder record nothing.

> **Status:** each game has a plain-HTML prototype and a SceneryStack build that pass the same spec suite. It is still an experiment: heating degree-days are real NOAA climate normals, but insulation values, air leakage and costs are illustrative teaching values, and it has not been tested with learners.
>
> This is a personal project. It is not a product of, or endorsed by, any national laboratory or the U.S. Department of Energy.

**Play:** https://anchapin.github.io/energy-learning-games/ (deployed from `main` after CI passes).

**Teachers:** [teacher pack](teacher/leaky-house.md) (learning goals, worksheet, embed snippet) and a [one-file offline copy](https://anchapin.github.io/energy-learning-games/leaky-house-offline.html), built by `npm run build` as `dist/leaky-house-offline.html`.

See [PLAN.md](PLAN.md) for the roadmap and [specs/](specs/) for each game's spec.

## Develop

```sh
npm ci
npm test           # model unit tests
npm run typecheck
npm run test:acceptance   # builds, serves, and runs the spec suite in headless Chromium
npm run dev               # local server; open /sim/leaky-house/ or /prototype/leaky-house/
```

To run the same suite against the deployed site: `PW_BASE_URL=https://anchapin.github.io/energy-learning-games/ npm run test:acceptance`.

If Playwright cannot download its browser (for example behind a TLS-inspecting proxy), set `PW_CHROMIUM_PATH` to an installed Chromium or headless shell.

## Builds

- `prototype/`: quick plain-HTML version for trying a game idea.
- `sim/`: the final version on [SceneryStack](https://scenerystack.org), the open-source framework behind PhET simulations, for accessibility and polish.

Both import the same model (`src/<game>/model.ts`) and must pass the same acceptance suite (`tests/acceptance/`).

## Dependencies

`npm audit` reports `three@0.104` as vulnerable. It comes from SceneryStack 3.0.0 and is not included in the built games. `lodash` is forced to a patched version through `overrides` in `package.json`.

## License

MIT, see [LICENSE](LICENSE).
