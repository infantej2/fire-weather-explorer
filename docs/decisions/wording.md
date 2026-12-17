# Plain wording

Date: 2026-12-17 · Issues: #65, #68 · Status: **settled**

## Answer

Text people see avoids words that read like entertainment: game, play, quiz, guess, score, win and the like, in English and French. The project is called **Fire Weather Explorer**, and **Explorateur Forêt-Météo** in French.

## Why

Web filters on work networks can sort a page by its words. This is a learning tool, and people should be able to open it at work.

## How

- Buttons say **Run** and **Run days**. The panel section is **Time-lapse**. The exercises ask for a **prediction**.
- The project was called Fire Weather Playground, and « Terrain de jeu Forêt-Météo » in French. The first has "play" in it, and _jeu_ means game.
- `index.html` holds a short plain description, for filters and for readers without JavaScript.
- `src/i18n/wording.test.ts` fails if an avoided word comes back.

## Left alone

- `legacy/`: it is the frozen reference and is not deployed. The browser tests give the open legacy page the new button names before comparing.
- Names inside the code, such as `playing`, and tool names, such as Playwright.
- Official terms, such as National Preparedness Level, and _jeu de données_, French for dataset.
