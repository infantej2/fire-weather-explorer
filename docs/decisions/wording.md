# Plain wording

Date: 2026-12-17 · Issue: #65 · Status: **settled**

## Answer

Text people see avoids words that read like entertainment: game, play, quiz, guess, score, win and the like, in English and French. The project keeps its name, **Fire Weather Playground**, in both languages.

## Why

Web filters on work networks can sort a page by its words. This is a learning tool, and people should be able to open it at work.

## How

- Buttons say **Run** and **Run days**. The panel section is **Time-lapse**. The exercises ask for a **prediction**.
- The French name was « Terrain de jeu Forêt-Météo ». _Jeu_ means game, so French now uses the English name.
- `index.html` holds a short plain description, for filters and for readers without JavaScript.
- `src/i18n/wording.test.ts` fails if an avoided word comes back.

## Left alone

- `legacy/`: it is the frozen reference and is not deployed. The browser tests give the open legacy page the new button names before comparing.
- Names inside the code, such as `playing`, and tool names, such as Playwright.
- Official terms, such as National Preparedness Level, and _jeu de données_, French for dataset.
