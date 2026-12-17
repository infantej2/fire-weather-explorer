# Pin cffdrs_ts as a git dependency

Date: 2026-12-03 · Issue: #4

## Decision

The FWI and FBP equations come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts), installed by npm from GitHub at an exact commit:

```json
"cffdrs": "git+https://github.com/cffdrs/cffdrs_ts.git#5c58ac90be5dec81037054919e1d6abd306a3f83"
```

## Why

- cffdrs_ts is not published on npm.
- `5c58ac9` is the commit the legacy app bundled, so the new engine runs the same equations the reference fixtures were captured with. It was also the latest upstream commit on this date.
- The upstream code stays untouched and keeps its own licence (GPL-3.0-or-later). Bumping is a one-line change, followed by a fresh fixture capture.
- `git+https` instead of the `github:` shorthand, so `npm ci` never needs SSH keys.

## Alternatives considered

- Vendoring a copy of the source: works offline, but it is a copy to maintain and it sits outside this repo's lint and type rules.

## Checks

- CI runs the upstream test suite at the pinned commit (workflow `cffdrs.yml`) whenever `package-lock.json` changes.
- The engine parity tests compare against the legacy app to 6 decimal places.
