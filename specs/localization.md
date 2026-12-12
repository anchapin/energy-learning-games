# Localization: spec (#31)

## Goal

Every game can be played in English or Spanish. All player-facing text lives in one table per game, so adding a language means adding a table, not editing code.

## Acceptance criteria

- **L-1 One place per game.** Every player-facing string comes from `src/<game>/strings.ts`; text shared by every game's controls (the opt-in record and the language link) comes from `src/kit/strings.ts`, one table per control, so a build without a control (the offline copy has no record) carries none of its text. A guard test (`src/kit/strings-guard.test.ts`) fails on text literals in any model, build or kit file, and on text in any game page's markup.
- **L-2 Choosing a language.** A page is in English unless its address has `?locale=es`. Any other or missing value means English. The page's `lang` attribute and title follow the language.
- **L-3 Switching.** Every page has a link to the same page in the other language, labelled in that language ("Español" on English pages, "English" on Spanish ones). It works by keyboard and by pointer.
- **L-4 Spanish.** US Spanish, using the informal *tú*. Numbers, units ($, MMBtu, R-values, ACH, COP, W/ft², °F) and city names stay as in English: US Spanish writes 1,234.5 and $1,234, as US English does. "/yr" becomes "/año". Every generated Spanish string has exactly the same numbers, in the same order, as its English counterpart (unit-tested over every level and design), and no English words remain (unit-tested).
- **L-5 English unchanged.** English output is byte-identical to before (the golden test and every existing suite pass unchanged).
- **L-6 Same in both builds.** Both builds of each game show the same text in each language.

**Must not happen:** English text on a Spanish page or the reverse; a number that differs between languages; builds that differ; mouse-only or keyboard-only use.

**Review:** the Spanish was written without review by a native speaker. A review by one is still needed before classroom use.
