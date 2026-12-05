# Security policy

## Supported versions

Only the latest commit on `main`, and the hosted copy built from it, get fixes.

## Reporting a vulnerability

Please report privately, not in a public issue. Use this repository's **Security** tab and choose **Report a vulnerability**. Only the maintainer can see the report.

Say what you found, how to reproduce it, and what it could let someone do. This is a one-person, non-profit project, so replies come on a best-effort basis, usually within a week.

## What is in scope

Fire Weather Playground is a static web page: no server code, no accounts, no stored user data. Things worth reporting:

- A way to run script in the page, for example through place names returned by the Open-Meteo search
- A dependency with a known vulnerability that affects the built app
- A secret, key or private address committed anywhere in the history

The fire numbers themselves are not a security matter. If a number looks wrong, open a normal issue with the **Science or data correction** form.
