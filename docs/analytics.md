# What the opt-in record contains

Both games have a checkbox, **"Record my choices on this device (nothing is sent anywhere)"**. It starts unchecked.

- **Off (the default):** nothing is recorded.
- **On:** the game keeps a list of the player's choices in the page's memory. It is never sent over the network, stored in cookies or local storage, or shared with any service.
- **Download my record** saves the list as a JSON file on the player's device, for example to hand to a teacher or a study.
- **Unchecking** the box, or closing or reloading the page, deletes the list.
- **At most 5,000 events** are kept per session; later choices are not recorded.
- **The one-file offline copy** ships without the feature.

**No personal data.** There are no names, accounts, IP addresses, device or browser details, or clock times. Only the choices themselves and seconds since the box was checked are kept.

## Format

```json
{
  "schema": 1,
  "game": "leaky-house",
  "events": [
    { "n": 1, "t": 4.2, "event": "choose", "detail": { "level": "denver", "wall": "r13", "window": "single", "air": "leaky", "outcome": "too-leaky", "load": 100, "cost": 4000 } },
    { "n": 2, "t": 9.8, "event": "predict", "detail": { "level": "denver", "guess": 2, "right": true } }
  ]
}
```

| Field | Meaning |
|---|---|
| `schema` | Format version (1) |
| `game` | `leaky-house` or `fast-or-right` |
| `n` | Order of the event, from 1 |
| `t` | Seconds since the box was checked, to 0.1 s |
| `event` | What happened (below) |
| `detail` | The choice and its result |

## Events

**Leaky House**

| Event | When | Detail |
|---|---|---|
| `choose` | A level or an option is chosen | `level`, `wall`, `window`, `air`, `roof` and `foundation` (only on levels with those paths), `system` (`furnace`, `hp`, `hp-high`; only on the heat-pump level), `outcome` (`win`, `too-leaky`, `over-budget`), `load` (MMBtu/yr), `cost` ($), `energy` (electricity use in MMBtu/yr, the number the target applies to; only on the heat-pump level) |
| `predict` | The fewest-upgrades prediction is answered | `level`, `guess` (1–3), `right` |
| `predict-next` | The next-upgrade prediction is answered | `level`, `guess` (`walls`, `windows`, `air`, and `roof` or `foundation` on levels with those paths), `right` |

**Fast or Right?**

| Event | When | Detail |
|---|---|---|
| `answer` | A round is answered | `round` (1–6), `r` (wall R-value), `choice` (`full`, `confident`, `unsure`), `points`, `score` |
| `restart` | "Play again" is pressed | `finalScore` |
