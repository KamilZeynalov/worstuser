# Contributing

```bash
npm install
npm test
npm run demo
```

You need Node 20 or newer and Chrome or Edge.

**The most wanted thing is a new visitor.** Try them out in a `worstuser.config.js` first (see the README). If they find problems on real pages that the others miss, open a pull request:

1. Add them to `src/personas.js`. One person, one honest condition.
2. Draw them in `src/avatars.js` (120 × 120 SVG, flat shapes, same eyes and mouth helpers).
3. Run `npm run docs` so the extension and the playground get them too.
4. Add a test page to `test/run.test.js` that breaks for them, and one that does not.

The joke is always on the page, never on the visitor.

**A fix must prove itself.** New candidates go into `src/fix.js`. They are only ever suggested after passing on the live page, so be bold with ideas and strict with the checks.

**False alarms are bugs.** A check that cries wolf gets a tool uninstalled. If a finding is wrong, send the smallest HTML that shows it.
