# Plan

## Goal

Browser games that teach building-energy concepts by making the concept the rule of the game. Prototype each game quickly as a plain web page, then build the final version on [SceneryStack](https://scenerystack.org) (the open-source framework behind PhET simulations) for accessibility and polish.

## Approach

- **Spec-driven at the game level.** Each game has a spec in `specs/` with numbered acceptance criteria. One Playwright acceptance suite runs the same criteria against every build of that game, through a small per-build driver.
- **Test-driven at the model level.** Physics, costs, levels and outcome text live in one pure TypeScript module per game (`src/<game>/model.ts`), written test-first with Vitest. Every build imports it, so the final version is a new view, not a rewrite.

## Increments

Each increment is one pull request, merged when CI is green.

1. **Repository:** README, license, gitignore. *(done)*
2. **Model and spec:** this plan, `specs/leaky-house.md`, tooling, CI, and the Leaky House model, test-first. *(done)*
3. **Prototype:** plain-HTML Leaky House, plus the acceptance suite and its prototype driver. *(done)*
4. **Final:** SceneryStack Leaky House, passing the same acceptance suite through its own driver. *(done)*

5. **Hosting:** GitHub Pages, deployed from `main` only after CI passes, and checked with the same acceptance suite. *(done)*

## Later (out of scope for now)

- A data adapter that swaps the illustrative numbers for published, cited data.
- More games (candidates: a building-performance-standard portfolio game, a surrogate-model "fast or right?" game, an HVAC loop builder).

## Acceptance criteria

- Every spec criterion has at least one acceptance test, and the suite passes against both builds.
- Model unit tests cover the physics, the outcome rules and the level design properties (each level winnable, the starting design loses, not every affordable design wins).
- CI runs type-checking, unit tests and the acceptance suite on every pull request.

## Anti-criteria (must not happen)

- The two builds show different numbers or outcome text for the same design.
- Any illustrative number is presented as measured or official data.
- Any laboratory or agency data or branding appears in the repository, or any wording suggests endorsement. (The README's non-endorsement disclaimer is the only allowed mention.)
- A build that only works by mouse, or only by keyboard.
- A machine-specific path or credential in config or tests.
