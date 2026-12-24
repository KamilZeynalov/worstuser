---
name: worstuser
description: Stress-test a web page with ten difficult visitors (long names, right-to-left, 200% text, 320px phone, empty data, no images, no signal, no mouse) and fix what breaks. Use after building or changing UI, before saying a page is done, or when asked to check responsiveness, localization, empty states, overflow or edge cases.
---

# worstuser

A page that looks right with "John Smith" and four tidy rows is not finished. Check it with people.

## 1. Run it

Start the app (dev server or preview build), then:

```bash
npx --yes worstuser http://localhost:3000 --out .worstuser
```

Add `.worstuser/` to `.gitignore`. For one screen of a larger app pass its full URL. Behind a login, pass `--storage-state <file>` with a saved Playwright login. If the app renders late, add `--wait-for "<css selector>"`.

Exit code 2 means it could not run (server down, no browser). Fix that first; it says nothing about the page.

## 2. Read `.worstuser/fixes.md`

It lists each finding with a selector, what was seen and a starting point. Quoted copy is test data, so search the code by selector or component, not by the quote.

Look at the page yourself when a finding is unclear: `result.json` has the coordinates, `index.html` has before and after.

## 3. Fix causes

- One cause often explains several visitors. A button with `width: 112px` fails Klaus, Rose and Max at once.
- Change the shared component or token, not one instance.
- Do not hide the symptom. `overflow: hidden` on the page, a shorter label, `--ignore` or a smaller font are not fixes.
- Keep the design. The normal version should look the same as before.
- If a finding is a deliberate choice, leave it and say so.

## 4. Check again

Re-run only who complained: `npx worstuser <url> --out .worstuser --only klaus,rose`. When they stay, run everybody once more, because a fix for one can break another.

## 5. Report

Say how many stayed before and after, what you changed and in which files, and anything you left alone with the reason. Mention visitors that were skipped; skipped is not passed.
