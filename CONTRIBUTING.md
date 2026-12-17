# Contributing

Thanks for your interest in Fire Weather Explorer. It is a small, non-profit learning tool kept by one person, so the process is light, but it has a few firm rules.

## Before you start

- **Open an issue first.** Use one of the forms (Bug, Feature, or Science or data correction). Every change starts as an issue with a pass/fail check, so we agree on what "done" means before anyone writes code.
- **Design changes need a mockup first.** They are separate issues, with the mockup agreed before any code. The tests still compare the app with the original version (`legacy/index.html`), so a change that differs on purpose says so in the test.
- **Science questions are welcome.** If a number looks wrong, say which mode, which inputs and what you expected. The FWI and FBP numbers come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts); a problem in an equation belongs there.

## Setting up

Needs Node 22.12 or later (Node 24 recommended).

```sh
npm ci
npm run dev       # http://localhost:5173
npm run check     # typecheck, lint, format, tests, data check, build, bundle check
npm run e2e       # Playwright end-to-end tests (first run: npx playwright install chromium)
```

## Making a change

1. Branch from `main`: `feat/<issue>-<slug>`, `fix/<issue>-<slug>` or `chore/<issue>-<slug>`.
2. Keep the pull request small: one issue, one idea.
3. Commit messages: a short imperative subject, and a body that says why. Refer to the issue.
4. Run `npm run check` before you push. If the app changed, run `npm run check:all`, which adds the browser tests. GitHub runs only the quick check, so these must pass on your computer.
5. Open the pull request with the template. It must say `Closes #<n>`. The maintainer reviews and merges.

## House rules

| Rule                                                         | Why                                                    |
| ------------------------------------------------------------ | ------------------------------------------------------ |
| Never edit `legacy/`                                         | It is the reference for every parity check             |
| No display text in components; use `src/i18n`, EN and FR     | The app is bilingual and both files keep the same keys |
| `src/engine/` and `src/data/` stay free of React and the DOM | They are tested on their own against the legacy app    |
| Keep the wording plain (`docs/decisions/wording.md`)         | Work networks filter pages by their words              |
| Never commit secrets, keys, tokens or private addresses      | The whole history is public                            |
| Credit every new data source or library in `ATTRIBUTION.md`  | The data licences require it                           |

[docs/science.md](docs/science.md) explains the science and where each number is worked out, and [docs/architecture.md](docs/architecture.md) describes the code. `CLAUDE.md` describes the layout in more detail. `docs/decisions/` holds one short file per decision, and `docs/legacy-inventory.md` maps the original app's code.

## Licence

By contributing, you agree that your contribution is licensed under the project's licence, GPL-3.0-or-later.

## Conduct

Everyone taking part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).
