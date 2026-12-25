# Worst User

Your UI looks great. Now meet your worst user.

This plugin lets Claude open a web page you are building as fourteen difficult visitors: a 44-letter German name, a right-to-left reader, somebody with text at 200%, a 320 px phone, an account with no data, a train with no signal, a keyboard and no mouse. It shows what breaks for each of them, and suggests CSS only after testing it on your page.

## Skills

- **worstuser** checks a page, fixes the causes in your code and invites the visitors back. Say *"check this page with worstuser and fix what breaks"*.
- **worstuser-walk** tries to finish a task as one visitor, next to a normal user. Say *"try to buy something as Nana Rose"*.

## What it runs, sends and stores

- It runs the open source npm package [`worstuser`](https://www.npmjs.com/package/worstuser), pinned to an exact version, through `npx`. The first run downloads it and its three dependencies (`playwright-core`, `pngjs`, `gifenc`) from the npm registry.
- It drives the Chrome or Edge already on your machine and opens only the address you give it.
- Reports are written to a folder in your project. Nothing is uploaded: no analytics, no account, no API key. Reports hold screenshots, so if your page shows personal data, they do too. See the [privacy page](https://github.com/KamilZeynalov/worstuser/blob/main/PRIVACY.md).
- `worstuser-walk` performs real clicks and typing. Use it on a development or test server, never on a live shop.

## Requirements

Node 20 or newer, and Chrome or Edge.

Source, examples and issues: [github.com/KamilZeynalov/worstuser](https://github.com/KamilZeynalov/worstuser). MIT license.
