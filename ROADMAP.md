# Roadmap

This file records a brainstorm on improving Leaky House and on new game types, scores the ideas, and turns the best of them into phases. [PLAN.md](PLAN.md) covers what is already built.

## Where Leaky House stands

Leaky House works, but it is shallow:

- **Trial and error wins.** Each level has 27 possible designs, of which 1 (Atlanta), 4 (Denver) and 3 (Minneapolis) win. A player can click through them without understanding anything. (Counts at the time of the brainstorm, with the old illustrative climates. A unit test now pins the counts and cheapest wins for the real-climate levels.)
- **Every win counts the same.** Denver's cheapest win costs $11,500, while the $14,000 design in our test scenarios also wins. The game doesn't reward finding the better answer, which is the real lesson (cost-effectiveness).
- **Nothing makes the player think first.** The player never predicts before acting, so the "aha" isn't set up.
- **One mechanic, three parameters.** There is no progression: no new paths, no cooling, no time.

## Brainstorm

The ideas below come from six viewpoints: learner, teacher, game designer, building-energy expert, accessibility, and funder. Value and effort are rough: H = high, M = medium, L = low.

### Improving Leaky House

| # | Idea | Lens | Value | Effort |
|---|---|---|---|---|
| L1 | **Predict first.** Before each upgrade is applied, ask "Which path will this shrink most?" and reveal the answer. | Learner, designer | H | L |
| L2 | **Par score and stars.** The model already knows the cheapest win (par). 1 star for any win, 2 stars within 25% of par, 3 stars at par. | Designer | H | L |
| L3 | **Bang for the buck.** After each choice, show "$ per MMBtu saved" and how much each path shrank. | Expert | H | L |
| L4 | **Why you won.** A short debrief: which path dominated in this climate, and what the cheapest win did differently. | Teacher | H | L |
| L5 | **House view.** Draw a house with heat-loss arrows sized by path, where SceneryStack shines. Arrows shrink as upgrades land. | Designer | M | M |
| L6 | **Progression.** Levels add a roof, a foundation, then cooling (cooling degree-days) and a heat-pump efficiency choice. | Expert | H | M |
| L7 | **Money and carbon over time.** Annual bill, simple payback and a 20-year cost view, so the cheapest upfront option isn't always best. | Expert, funder | M | M |
| L8 | **Staged retrofit.** Spread the budget over several years and choose what to do first. | Designer | M | M |
| L9 | **Real climates with sources.** Many cities with published, cited degree-days in place of three rounded values. | Expert | M | L |
| L10 | **Interactive description and sound.** PhET-style screen-reader descriptions of what changed, plus audio cues (SceneryStack includes both). | Accessibility | H | M |
| L11 | **Teacher pack.** Learning goals, a worksheet, a one-file offline export, and an embed snippet. | Teacher | M | L |
| L12 | **Opt-in learning analytics.** Record choices and the order of attempts, with no personal data, to measure learning. | Funder | M | M |
| L13 | **Remove the test hook from production.** Replace `window.leakyHouse` with something the deployed-site tests can still use, for example accessibility-tree elements positioned over the drawn options, so pointer tests find targets without a hook. | Hygiene | L | M |

### New game types

Each is scored 1 to 5 on four criteria: **Fit** (how close it is to building-energy work), **Teach** (whether the concept can be the rule of the game), **Novel** (whether no good game exists yet), and **Cost** (how cheap it is to build; 5 = cheapest).

| # | Game | The concept as a rule | Fit | Teach | Novel | Cost | Total |
|---|---|---|---|---|---|---|---|
| G1 | **Fast or Right?** | Answer client questions with a slow full simulation or an instant surrogate model. The surrogate is wrong outside its training range, and you pay for confident wrong answers. Teaches error metrics such as CVRMSE, extrapolation, and when to trust a model. | 5 | 5 | 5 | 4 | **19** |
| G2 | **Portfolio Standard** | Manage 5 to 10 buildings over 10 years as energy-use targets tighten each period. Fines versus retrofits, tariffs by state, sequencing. | 5 | 5 | 4 | 3 | **17** |
| G3 | **Peak Shaver** | Shift loads, schedule EV charging and run a battery under a time-of-use tariff with demand charges. | 4 | 5 | 3 | 4 | **16** |
| G4 | **Fault Finder** | Read trend plots and find the fault (simultaneous heating and cooling, a stuck damper, bad schedules). It's a diagnosis puzzle. | 4 | 4 | 4 | 4 | **16** |
| G5 | **Rated Performance** (merges the earlier *Baseline or Proposed?* idea with a green-building energy-credit theme) | Build the baseline model and the proposed model by the rules of a performance-rating method in the style of ASHRAE 90.1 Appendix G, then earn points tiers for percent improvement, as green-building rating systems do for energy credits. Teaches what goes in each model, why the baseline is fixed, and how unregulated loads affect the percentage. Generic: no rating-system names or logos. | 5 | 5 | 5 | 3 | **18** |
| G6 | **Air Loop Builder** | Connect fans, coils, terminals and setpoint managers into a system that keeps every zone comfortable. | 4 | 4 | 4 | 2 | **14** |
| G7 | **Stock Detective** | Guess which upgrade saves most across a whole building stock, then see the real spread. Built on public aggregate data. | 5 | 4 | 4 | 2 | **15** |
| G8 | **Balance Point** | Size a heat pump for a cold climate: capacity versus outdoor temperature, backup heat, comfort hours. | 4 | 5 | 3 | 4 | **16** |
| G9 | **Setback Showdown** | Tune thermostat schedules: comfort complaints versus energy, with recovery time and pre-heating. | 3 | 4 | 2 | 5 | **14** |

**Patterns from the brainstorm**

- **The best ideas share three mechanics:**
  1. Predict, then reveal.
  2. A best answer, not just any answer (par).
  3. A trade-off that changes with context (climate, tariff, time).
- **Leaky House can grow into the engine for G2 and G8.** It already holds the envelope, climate and cost model.
- **G1 is the most distinctive.** It is close to current research, no good teaching game exists for it, and it needs no outside data.
- **G5 is the owner's requested follow-on.** It covers green-building energy credits and percent-savings incentive tiers in one generic game.

## Phases

Each phase is a set of pull requests, built test-first for the models and spec-first for the games, as before. Every phase keeps the existing anti-criteria in PLAN.md.

### Phase 1: Leaky House v2, making it a real game

**Scope:** L1 (predict first), L2 (par and stars), L3 (bang for the buck), L4 (debrief), L9 (cited climates: published, openly licensed data, cited in the spec), L13 (remove the test hook).

**Acceptance:**
- Each level shows its par cost, computed by the model and tested.
- Stars follow L2: 3 at par, 2 within 25% of par, 1 for any other win; scenario tests cover each tier.
- At least one prediction prompt per level is answerable by keyboard and screen reader.
- After each choice, the screen shows the dollars per MMBtu saved by that change, as text from the model; the scenario oracle checks the values.
- After a win, a debrief names the path that lost the most heat in that climate and the par design; its text comes from the model and is checked per level.
- Every degree-day value comes from a published, openly licensed source (public-agency data allowed) cited in the spec, and the on-screen disclaimer is updated to say which values are real and which stay illustrative.
- The production build has no test hook, and the acceptance suite still passes against the deployed site, by pointer and by keyboard.

**Anti-criteria:**
- Existing scenario results change without the spec being updated first.
- A prompt blocks play for players who skip it.
- The test hook ships in the production build.

### Phase 2: Polish and access

**Scope:** L5 (house view), L10 (interactive description and sound), L11 (teacher pack).

**Acceptance:**
- A screen-reader user can complete a level with descriptions alone.
- Sound can be turned off and is off when the system asks for reduced motion.
- An offline one-file export plays without a network connection.

**Anti-criteria:**
- Any information is shown only through colour, sound or animation.

### Phase 3: Game 2, Fast or Right? (G1)

Before building, extract a small shared kit: the option-group and status components, the per-build test driver, and the scenario oracle pattern. Extract only what two games both need.

**Acceptance:**
- The game has its own spec and model with unit tests.
- A prototype and a SceneryStack build both pass one acceptance suite.
- Inside its training range the surrogate is useful: a model test bounds its error (for example CVRMSE under 10%).
- Outside the range its error grows, and a model test checks that.
- A confident wrong answer costs more than an unsure one; a scenario test checks the scoring, so trusting the surrogate in range pays off and outside the range it doesn't.

**Anti-criteria:**
- The surrogate is presented as a real research model.
- Leaky House tests change because of the shared kit.

### Phase 4: Evidence

**Scope:** L12 (opt-in analytics), plus a small pilot with 10 to 20 learners: a pre-test and post-test per game, and think-aloud sessions.

**Acceptance:**
- A one-page results summary.
- A decision for each game: keep, change or drop.

**Anti-criteria:**
- Collecting personal data.
- Turning analytics on by default.

This is the phase that makes a funding case credible.

### Phase 5: Depth and data

**Scope:** L6 (progression), L7 (money over time), and Game 3, Rated Performance (G5), which the owner asked for. Its reference and proposed models reuse the Leaky House envelope model and add a simple annual load model for lighting, HVAC efficiency and unregulated plug and process loads; model tests check that the same unregulated load is in both models and lowers the percentage improvement. Its spec keeps it generic and illustrative.

**Next candidates after G5:** Portfolio Standard (G2) or Balance Point (G8), chosen using what Phase 4 shows.

**Possible add-on:** Stock Detective (G7), using published, openly licensed building-stock aggregates cited in its spec (allowed under decision 1).

### Backlog

- L8 (staged retrofit).
- G3, G4, G6 and G9.
- Localization.
- Outreach to PhET (CU Boulder) and the Institute for Future Intelligence (Aladdin) about partnership.

## Decisions

Decided by the owner on 2026-12-11:

1. **Public datasets are allowed** if published, openly licensed and cited in the game's spec. This includes public-agency data such as federal climate normals and national building-stock data on open data portals. PLAN.md's anti-criteria now say so. L9 (Phase 1) and G7 can go ahead.
2. **Commit history stays as is.** No rewrite of `main`.
3. **Primary audience: early-career energy modelers and building-science students** (upper undergraduate to the first years on the job). Recommended by Claude and accepted by the owner. It means:
   - assume basic physics but not modeling experience;
   - explain each term the first time it appears;
   - keep each level to about five minutes;
   - recruit pilot learners from building-science courses and early-career staff.
   Building owners are a later audience (Portfolio Standard suits them).
4. **Policy-themed games stay generic and illustrative.** No program names or trademarks appear in the games; specs may describe the real-world idea they are modeled on. The owner wants a green-building energy-model game, now G5 *Rated Performance*, planned for Phase 5.
