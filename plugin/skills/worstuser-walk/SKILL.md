---
name: worstuser-walk
description: Try to finish a real task on a web page (buy, sign up, book, pay, send) as a difficult visitor, such as someone with 200% text or no mouse, and report where they get stuck. Use when asked whether people can actually complete a flow, to test a checkout or form for accessibility, or to walk through a page as a persona.
---

# Walk a mile as somebody else

`worstuser walk` does a task twice at the same time: once as a normal user, once as the visitor. When a step works for the first and not for the second, that is a finding with proof. You decide where to go; the tool decides whether it worked. No API key: you are the one walking.

**Only walk through apps the user owns, on a dev or test server.** Steps are real clicks. Never pay, send, delete or sign up on a live site.

## 1. Pick a goal and two or three visitors

Take the goal from the user, or choose the most important thing the page is for. Good first choices: `rose` (200% text), `kim` (no mouse), `tomas` (translated by the browser), `fatima` (right to left). `npx --yes worstuser@0.1.0 --list` shows all.

## 2. Look around

```bash
npx --yes worstuser@0.1.0 walk http://localhost:3000 --as rose --out .worstuser-walk
```

It prints what can be pressed and filled in, by name, and saves a picture of what each of the two sees.

## 3. Take one step at a time

Every run starts again from the first page, so keep the earlier steps and add one:

```bash
npx --yes worstuser@0.1.0 walk http://localhost:3000 --as rose --out .worstuser-walk \
  --do "click Add to cart" --do "click Checkout" --do "type Email = rose@example.com"
```

Steps: `click <name>`, `type <field> = <text>`, `press <key>`, `see <text>`. Use the names from the last list, in the language of the normal page, even if the visitor sees another one.

After each step look at the visitor's picture (`<n>-rose.png`), not only the text output. You can see what a rule cannot: a total that is covered, a next step that is out of sight, a message nobody would understand. Say which of your remarks are measured and which are your own impression.

- Exit code 1: the visitor is stuck and the normal user is not. Stop, this is the finding.
- Exit code 2: the step does not exist for anybody. Fix the step.

End with a `see` step that proves the goal was reached.

## 4. Report

One short paragraph per visitor: what they wanted, how far they got, what stopped them, with the picture. Then fix the cause if asked, and run the same command again. The command is the regression test; offer to keep it in the project.
