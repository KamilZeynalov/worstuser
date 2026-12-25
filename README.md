# worstuser

**Your UI looks great. Now meet your worst user.** · [Azərbaycanca](README.az.md)

```bash
npx worstuser localhost:3000
```

![Visitors open a nice looking app one by one. A long German name is cut off, Azerbaijani letters fall out of the font, large text spills out of its boxes, an empty list says nothing. At the end everybody has left, and a tested CSS patch brings seven of them back.](assets/worstuser.gif)

Every screenshot has Maya Cole, $42.10 and four tidy rows. Then real people arrive. `worstuser` opens your page as fourteen of them, finds what breaks, measures how far it held, and hands you CSS that it has already tested on your page.

No account, no API key, no config. It runs on your machine with the Chrome or Edge you already have, and sends nothing anywhere.

[**Play with it in your browser**](https://kamilzeynalov.github.io/worstuser/play/), nothing to install · [see a full report](https://kamilzeynalov.github.io/worstuser/) · [the same app after fixing it](https://kamilzeynalov.github.io/worstuser/fixed/) · or try it now: `npx worstuser demo --open`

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
| <img src="assets/visitors/iris.svg" width="56" alt=""> | **Iris**<br>sees no colours, only light and dark | Links that differ by colour alone |
| <img src="assets/visitors/sofia.svg" width="56" alt=""> | **Slow Sofia**<br>gets pictures and data 1.2 seconds late | Pages that jump under your thumb |
| <img src="assets/visitors/noah.svg" width="56" alt=""> | **Night Owl Noah**<br>reads everything in dark mode at 2 a.m. | Half-finished dark themes |
| <img src="assets/visitors/tomas.svg" width="56" alt=""> | **Tourist Tomás**<br>lets his browser translate the page | Longer words, and apps that crash when a translator touches them |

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

## Can they actually finish?

A page can look fine and still be a dead end. `walk` does a task twice at the same time: once as you, once as them.

```
$ npx worstuser walk demo --as rose --do "click Settle up" --do "click Pay now"

  ✓ open the page
  ✓ click Settle up
  ✗ click Pay now  it is cut off by div.pay

  Stuck. "click Pay now" works for you and not for Nana Rose.
```

Kim does it with the keyboard only. Tomás does it on a translated page. Steps are `click`, `type Email = rose@example.com`, `press Enter` and `see Thank you`.

**Let Claude be the visitor.** With the plugin below, say *"try to buy something as Nana Rose"*. Claude looks at the page, chooses the steps, sees what she sees and tells you where she gave up. It runs in your own Claude Code session, so there is no API key to set up. The steps are real clicks: use a test server.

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
- `badge.svg` and `comment.md`: for your README and your pull request.
- `result.json`: everything, for scripts. The next run compares with it: *"Since last time: Nana Rose came back."*

## Let your agent fix it

In Claude Code:

```
/plugin marketplace add KamilZeynalov/worstuser
/plugin install worstuser@worstuser
```

Two skills come with it: one checks a page, one walks through a task. Say *"check this page with worstuser and fix what breaks"*. The skill runs the visitors, fixes causes instead of symptoms, and invites them back to check.

Another agent? The skill is one file, [`plugin/skills/worstuser/SKILL.md`](plugin/skills/worstuser/SKILL.md). Or hand `fixes.md` to any agent.

## In CI

```yaml
- run: npm run build && (npm run preview &) && npx wait-on http://localhost:4173
- uses: KamilZeynalov/worstuser@v0.1.0
  with:
    url: http://localhost:4173
```

Every pull request gets one comment that says who left and why, with their faces, and it is updated on every push. The full report is attached to the run, and the job fails when somebody leaves (`fail: false` turns that off). For the comment the job needs:

```yaml
permissions:
  contents: read
  pull-requests: write
```

Pull requests from forks get a read-only token from GitHub, so those only get the job summary. Without the action: `npx worstuser <url> --ci`.

## Show it off

![worstuser: 14/14 stayed](assets/badge.svg)

Every run writes `badge.svg`. Commit it and put it in your README. It is a file, not a service, so it says what you last measured:

```md
[![worstuser](badge.svg)](https://github.com/KamilZeynalov/worstuser)
```

## In the browser

`extension/` is a Chrome and Edge extension with eight of the visitors, for the page you are looking at right now. Until it is in a store: open `chrome://extensions`, switch on *Developer mode*, choose *Load unpacked* and pick the folder. It can only touch a page after you click it, and it sends nothing anywhere.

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
walk <url> --as rose --do "click Buy"   do a task as one visitor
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
- It is not an accessibility audit. "Everybody stayed" means these fourteen checks passed, nothing more.
- It loads your page a few dozen times (about a dozen with `--fast`). Point it at a dev server rather than at someone else's site.

## Did a visitor catch something?

A star helps the next developer find this. A [missing visitor](https://github.com/KamilZeynalov/worstuser/issues/new/choose) or a false alarm helps even more.

## Requirements

Node 20+, and Chrome or Edge. No browser? `npx playwright-core install chromium`.

## License

MIT. Made by [Kamil Zeynalov](https://github.com/KamilZeynalov) in Baku, where the letter ə goes missing a lot.
