# Energy Learning Games

Small browser games that teach building-energy concepts by making the concept the rule of the game: you make a decision, see the result, and try again.

The first game is **Leaky House**: choose wall insulation, windows and air sealing on a budget to bring a house's annual heating load under a target.

> **Status:** early prototype. The numbers are illustrative teaching values, not measured data.
>
> This is a personal project. It is not a product of, or endorsed by, any national laboratory or the U.S. Department of Energy.

See [PLAN.md](PLAN.md) for the roadmap and [specs/](specs/) for each game's spec.

## Develop

```sh
npm ci
npm test           # model unit tests
npm run typecheck
```

## License

MIT, see [LICENSE](LICENSE).
