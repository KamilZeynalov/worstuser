# worstuser

**Your UI looks great. Now meet your worst user.** · [Azərbaycanca](README.az.md)

```bash
npx worstuser localhost:3000
```

![Ten visitors open a nice looking app one by one. A long German name is cut off, Azerbaijani letters fall out of the font, large text spills out of its boxes, an empty list says nothing. At the end everybody has left, and a tested CSS patch brings six of them back.](assets/worstuser.gif)

Every screenshot has Maya Cole, $42.10 and four tidy rows. Then real people arrive. `worstuser` opens your page as ten of them, finds what breaks, measures how far it held, and hands you CSS that it has already tested on your page.

No account, no API key, no config. It runs on your machine with the Chrome or Edge you already have, and sends nothing anywhere.

[**See a full report**](https://kamilzeynalov.github.io/worstuser/) · [the same app after fixing it](https://kamilzeynalov.github.io/worstuser/fixed/) · or try it now: `npx worstuser demo --open`

Straight from this repository, without npm: `npx github:KamilZeynalov/worstuser demo --open`

## Who is coming

| | Visitor | What goes wrong |
|---|---|---|
| <img src="assets/visitors/klaus.svg" width="56" alt=""> | **Klaus-Maximilian**<br>German words, and a 44-letter name | Cut-off names, buttons that burst |
| <img src="assets/visitors/fatima.svg" width="56" alt=""> | **Fatima**<br>reads right to left, on a phone | Columns that collide, layouts glued to the left |
| <img src="assets/visitors/aliaga.svg" width="56" alt=""> | **Əliağa**<br>needs ə, ğ and ı, on a phone | Fonts that borrow letters from another font |
| <img src="assets/visitors/rose.svg" width="56" alt=""> | **Nana Rose**<br>sets her text to 200% | Fixed heights |
| <img src="assets/visitors/pete.svg" width="56" alt=""> | **Pocket Pete**<br>has a 320 px phone and loves it | Pages that slide sideways |
| <img src="assets/visitors/nora.svg" width="56" alt=""> | **Nora**<br>signed up ten seconds ago, has no data | Empty lists that say nothing |
| <img src="assets/visitors/dan.svg" width="56" alt=""> | **Dial-up Dan**<br>his images never arrive | White text on a white page |
| <img src="assets/visitors/max.svg" width="56" alt=""> | **Moneybags Max**<br>every number has seven digits | Stat cards |
| <img src="assets/visitors/sam.svg" width="56" alt=""> | **Subway Sam**<br>loses signal while the data loads | Spinners that never stop |
| <img src="assets/visitors/kim.svg" width="56" alt=""> | **Keyboard Kim**<br>does not own a mouse | Missing focus rings, fake buttons |

They are not edge cases. They are people. The joke is on the page.

## It tests its own fixes

Most tools stop at "this is broken". `worstuser` tries small CSS changes on your live page and keeps one only if:

1. the visitor stops complaining,
2. nothing new breaks,
3. your normal page still looks the same, compared pixel by pixel.

Then it puts all of them on the page at once and invites everybody again.

```
  5 of 7 stayed. 6 new problems.
  patch.css brings 2 back, tested on the page: 7 of 7 would stay.
```

That is a real run on a popular free Bootstrap template, with 0% of the normal page changed. When two fixes fight over one element, it looks for the version that suits both. When nothing passes, it says so instead of guessing. Missing messages, alt text and scripts need you (or your agent), not CSS.

## It finds the breaking point

Not "fails at 200%", but **"holds until text is at 150%"**, **"holds down to 365 px"**, **"room for about 14 characters, this text has 23"**. Now you can decide if that is enough.

## Test the whole site

```bash
npx worstuser localhost:3000 --crawl 20
```

One map, pages down and visitors across, with a full report behind every page. It stays on your site and does not follow links that look like log out or delete.

Something behind a button? `--click "#open-menu"` presses it before the visitors arrive.

## What you get

A folder called `worstuser-report`:

- `index.html`: the report. Drag to compare your version with theirs.
- `patch.css`: the tested fixes. Proof and starting point: move the ideas into your real styles.
- `fixes.md`: a to-do list with selectors, written for a coding agent (or you).
- `worstuser.gif`: the visit as a short GIF, for the pull request.
- `result.json`: everything, for scripts. The next run compares with it: *"Since last time: Nana Rose came back."*

## Let your agent fix it

In Claude Code:

```
/plugin marketplace add KamilZeynalov/worstuser
/plugin install worstuser@worstuser
```

Then say *"check this page with worstuser and fix what breaks"*. The skill runs the visitors, fixes causes instead of symptoms, and invites them back to check.

Another agent? The skill is one file, [`skills/worstuser/SKILL.md`](skills/worstuser/SKILL.md). Or hand `fixes.md` to any agent.

## In CI

```yaml
- run: npm run build && (npm run preview &) && npx wait-on http://localhost:4173
- uses: KamilZeynalov/worstuser@v0.1.0
  with:
    url: http://localhost:4173
```

The job fails when somebody leaves. Findings go to the job summary, the report is uploaded as an artifact. Without the action: `npx worstuser <url> --ci`.

## Bring your own visitor

`worstuser.config.js`:

```js
export default {
  personas: [{
    id: 'zoe',
    name: 'Zoë',
    trait: 'puts emoji in everything',
    viewport: { width: 390, height: 780 },
    // Runs in the page, before measuring.
    mutate: () => document.querySelectorAll('.name').forEach((el) => { el.textContent = '🦄✨ Zoë ✨🦄'; }),
    // Optional, runs in the page. Return what is wrong.
    check: () => document.querySelector('.name')?.offsetHeight > 60 ? [{ message: 'The name wraps onto three lines' }] : [],
  }],
};
```

The best ones belong in the box. [Send them in](CONTRIBUTING.md).

## Options

```
--crawl 10            follow links and visit up to 10 pages
--click <css>         click this first (repeatable)
--fast                only find problems, no breaking points or tested fixes
--only klaus,kim      invite only these visitors
--skip dan            leave these out
--viewport 1440x900   one screen size for everybody
--wait-for <css>      wait for this element before testing
--storage-state <f>   Playwright login state, for pages behind a login
--ignore <text>       skip findings whose selector contains this
--ci                  exit with code 1 when anyone leaves
```

`npx worstuser --help` has the rest.

## How it decides

Your untouched page is measured first. Then each visitor changes one thing (copy, text size, screen, network) and the page is measured again. Only **new** problems count, so a design choice is not reported ten times. The checks are geometry and pixels, not a model's opinion: text against the box that holds it, text against text, focus screenshots with and without focus. A finding also has to be painted on the screen: text in a closed menu is not a problem. The same page gives the same answer.

Text with `text-overflow: ellipsis`, line clamps and scroll areas is treated as deliberate.

## What it does not do

- It sees a page **in the state it loads in**. It presses Tab, but clicks only what you name with `--click`.
- The translated copy is **filler of a realistic length**, not a translation. It tests space and letters, not wording.
- Nora and Sam need a page that loads **JSON in the browser**. On server-rendered pages they are reported as not tested, never as passed.
- It does not look inside canvas, iframes or shadow DOM.
- It is not an accessibility audit. "Everybody stayed" means these ten checks passed, nothing more.
- It loads your page a few dozen times (about a dozen with `--fast`). Point it at a dev server rather than at someone else's site.

## Requirements

Node 20+, and Chrome or Edge. No browser? `npx playwright-core install chromium`.

## License

MIT. Made by [Kamil Zeynalov](https://github.com/KamilZeynalov) in Baku, where the letter ə goes missing a lot.
