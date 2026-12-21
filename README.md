# Multiplication Dash

A Geometry-Dash-style multiplication game for primary classrooms. You run,
you jump, and every so often the track splits three ways with a number on
each lane — only the lane with the right answer stays open.

Built for shared Chromebooks: one HTML file, no server, no accounts, works
offline, and nothing a child does leaves the machine.

**Play it:** open `index.html`, or visit the GitHub Pages URL for this repo.

![The fork: three lanes, one right answer](screenshots/fork.png)

---

## What it is

- **5 sheets of facts**, following the Quinzet mental-maths speed series
  used in class, grades 3–6: tables 1–5 → 2–9 → 3–9 loaded with 6–9 → up to
  15 × 9 → everything mixed. They unlock by playing.
- **5 stages per run**, which change what can appear: Running → Platforms →
  Hazards → Upside Down → Everything. Each is faster, repaints the paper a
  different colour, and has its own drum & bass track at 174 BPM.
- **Three obstacle tiers** and about fifteen settings, so the same game
  works for a child who needs 12 seconds to think and one who needs 4.
- **18 pickups** floating at jump height — a star that makes you
  untouchable, one that summons monsters, slow-motion, fog, reversed lanes
  and more. They are drawn to be *hard to tell apart on purpose*: same ink,
  same paper, no colour code. You have to read the drawing.
- **Hall of Fame** per device; a signed-in teacher can remove anything
  unrepeatable from their own classes.
- **Teacher accounts and classes**: each teacher sees only their own
  students, which facts each one gets wrong, and can download a
  spreadsheet. An administrator account sees everything.

<p align="center">
  <img src="screenshots/items.png" width="48%" alt="The eighteen pickups">
  <img src="screenshots/star.png" width="48%" alt="Untouchable mode">
</p>

Controls: **Space does everything** — jump, fire an orb, change lane at a
fork. Arrows and touch work too, but nothing needs them. **Esc** pauses.

---

## Running it in a classroom

Copy `index.html` onto the machine and open it. That is the whole install.
It needs no network once loaded (the two Google fonts fall back to system
fonts if they cannot be fetched).

Settings worth knowing on day one:

| Setting | Why you would change it |
|---|---|
| Time to answer | The single biggest lever on difficulty |
| When a problem arrives | *Freeze* stops the world to read; *Keep running* does not |
| Obstacles | Easy / Normal / Hard — the platforming, not the maths |
| Shields | Set to 1 for instant restarts |
| Items | None → Too many, if the pickups are a distraction |
| Stage length | Correct answers needed to move up |

There is a **Restore default settings** button, and the defaults are the
ones that work for a typical session.

---

## For teachers

1. Open **Settings** (the gear on the start screen) → **Teacher panel**.
   The first time, **create a teacher account**: it asks you to solve a
   multiplication first, so the children cannot make one.
2. Under **My classes**, create a class and give its code (for example
   `KTP-482`) to your students.
3. Each child types the code on the **Who is playing?** screen. To hand
   in their progress, they press **Download my progress** and turn the
   file in, for example in Google Classroom. **Load my progress** carries
   it to another device.
4. In the panel, **Load files** takes all of them at once. You see only
   your own classes: rename, move between your classes, open sheets,
   reset or delete, see the facts to reteach, and download a spreadsheet
   (CSV).

There is no server: accounts, classes and players live in the browser of
each device. Nothing leaves it unless someone downloads a file.

---

## Developing

```bash
npm install          # playwright, for the tests
npm run build        # src/mdash-body.html  →  index.html
npm test             # the five guards, about a minute
npm run serve        # http://localhost:8000
```

**`src/mdash-body.html` is the game.** One file, no framework, no bundler.
`index.html` is generated — do not edit it, your changes will be overwritten
on the next build.

The source has no `<html>`/`<head>`/`<body>` because it is also published as
a Claude artifact, where the runtime supplies them. `build.py` adds a
skeleton for the standalone page and refuses to run if the source grows one.

### The tests

Five guards, each protecting one rule. They drive the real game in a real
browser — none of them re-implements game logic.

| | guards |
|---|---|
| `test/solvable.js` | every shape and every stretch can be got past, at every speed, tier and stage — proven with the pickups removed |
| `test/terrain.js` | the ground is sane and the game plays the same at 30, 60 and 120 fps |
| `test/i18n.js` | English and Spanish are both complete, nothing renders blank |
| `test/render.js` | every frame is painted from scratch (guards a real smearing bug) |
| `test/accounts.js` | a teacher sees only their own students, files survive the trip and refuse hand edits |
| `test/diagnose.js` | run this *first* when `solvable.js` fails — it checks whether the searcher is lying |

`REPS=4 node test/solvable.js` for a faster pass; `SPEEDS=1,10` to narrow.

Read **[CLAUDE.md](CLAUDE.md)** before changing anything. It holds the rules
the code encodes and the reasoning behind them — chiefly that no child may
ever pass a fork without multiplying, and that everything generated must be
beatable.

---

## Publishing to GitHub Pages

The repo is already laid out for it: `index.html` sits at the root.

```bash
git init
git add -A
git commit -m "Multiplication Dash v2.5"
git branch -M main
git remote add origin git@github.com:YOUR-USERNAME/multiplication-dash.git
git push -u origin main
```

Then in the repository: **Settings → Pages → Source: Deploy from a branch →
`main` / `/ (root)` → Save**. The game appears at
`https://YOUR-USERNAME.github.io/multiplication-dash/` within a minute or
two. Every later `git push` republishes it.

A free GitHub Pages site is public. That is fine here — the game holds no
child's data, since everything is stored in the browser of each device
and is never sent anywhere. Progress only leaves it as a file someone
chooses to download.

## Publishing as a Claude artifact

Upload `src/mdash-body.html` (not `index.html`) and ask Claude to publish it
as an artifact. The artifact runtime supplies the document skeleton, which
is why that file does not have one.

---

## Licence

No licence chosen yet. Add one before sharing the repository if you want
other teachers to be able to reuse it — MIT is the usual choice for
something like this.
