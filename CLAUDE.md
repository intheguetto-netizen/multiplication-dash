# Multiplication Dash — working notes

Read this before changing anything. It is not a description of the code; it
is the set of decisions that the code already encodes, written down so they
do not get re-litigated or quietly undone. The game is for a real primary
classroom (SFUSD, grades 3–6, shared Chromebooks), and most of these rules
exist because the alternative was tried and was worse.

---

## The one rule above all others

**A child must never be able to pass a fork without doing the multiplication.**

The track splits three ways, each lane labelled with a number, and only the
lane with the right answer stays open. There is no way to jump the barrier,
no way to squeeze past, no lane that is safe by default. If a change makes
guessing viable, the change is wrong, however good it looks.

Consequences that are easy to break by accident:

- The right answer sits on the top / middle / bottom lane at roughly
  35 / 30 / 35 %, so a child who always picks one lane does no better than
  chance. `LANE_ODDS` holds this, and `test/forks.js` measures it.
- Wrong answers are never equal to the right one and never repeat within a
  fork.
- Where the right answer sits *by size* (smallest, middle, biggest) is
  spread on purpose (`placeOptions`), so "always take the smallest number"
  does not pay either. This is why a division with a 0 dividend (0 ÷ 5) is
  asked as a product instead: its answer is always the smallest lane.
- `test/forks.js` now guards all of this, the lane odds included, for
  every sheet, multiplying and dividing. If you touch `makeOptions`,
  `makeDivOptions`, `placeOptions` or `asDivision`, run it.
- The **SMUDGED** pickup, which fogs the page, is forbidden from drawing
  over a lane's number. `drawSmudge()` keeps clear of every rect that
  `drawSign()` recorded in `SIGNS` this frame. Blotting out the numbers
  would turn the fork into a coin flip.

## The second rule

**Everything the generator makes can be got past.** Not "usually". Every
obstacle shape at every speed, and every whole stretch at every tier and
stage. This is what `npm run test:solvable` proves, by searching the real
physics for a route.

The proof is deliberately stricter than the game: the searcher **removes
every pickup** before it starts. A route that only works because you caught
a big-jump token is not a route. This is also why the "no items" setting is
safe, and why a speed pickup cannot break a stretch that was already drawn
(see *the time-rescale trick* below).

**When the searcher says a stretch is impossible, suspect the searcher
first.** It has lied twice, and both times cost hours:

1. The memo key was too coarse, so a state reached down a losing branch
   blocked the winning branch that quantised to the same key.
2. `snap()` / `put()` did not restore everything a pickup had changed, so
   backtracking resumed with corrupted physics.

`npm run diagnose` exists for exactly this moment: it finds a stretch the
searcher rejects and throws thousands of randomly-played attempts at it. If
random play gets through, the bug is in `__stateKey` / `snap` / `put`, not
in the generator. Fix the measuring tool before you touch the thing being
measured.

## The third rule

**The platforming has to matter.** Ramps, orbs, pads and platforms are
load-bearing, not decoration. `test/solvable.js` proves a route exists;
what keeps the route *interesting* is that removing a mechanic should make
the shape that uses it impossible. If you add a mechanic, add a stretch
that genuinely needs it.

---

## Physics you must not break

```
GRAV = 2050   JUMPV = 640   BOOSTV = 1030
AIRTIME = 2*JUMPV/GRAV  ≈ 0.6244 s    one hold-to-jump cycle
CYCLE() = G.V * AIRTIME               one jump's worth of ground
```

**Every obstacle is measured in CYCLEs, never in pixels.** A gap is "1.1
cycles wide", not "370px wide". That is what lets the same geometry work at
all ten speeds. If you write a pixel constant into a pattern, it will be
unfair at one end of the speed range and trivial at the other.

**The time-rescale trick.** Two dials that pickups turn, written so the
level cannot break underneath them:

```
timeK : scroll ×k, jump speed ×k, gravity ×k²
        → jump distance and height are EXACTLY unchanged; only the clock moves
hopK  : speed ×h, gravity ×h
        → airtime unchanged, height ×h
```

This is why SLOW-MO and SPEED UP can be handed out mid-stretch without
making an already-drawn gap unjumpable. Keep the exponents. `jv()`, `gv()`
and `bv()` are the only places jump physics should read these.

**Gravity inversion.** `G.gdir` is +1 or −1 and every landing and collision
test is written as `edge = G.y + gd*SZ/2`. Do not special-case "upside
down" anywhere new; generalise instead.

**Terrain.** Flat plateaus joined by ramps; `UPSLOPE = 0.42`,
`DOWNSLOPE = 0.85` (falling is free, climbing is not). Every pattern sits on
flat ground so its geometry still holds, and the height only changes in the
gaps between patterns. The run-up a shape is owed must be *level* ground —
a ramp ending on its doorstep means cresting a hill with the obstacle
already in your face. Stretches start and end level because the fork after
them fans out from a fixed height.

---

## Things that look like bugs and are not

- **`window.G` is undefined.** The game is one plain `<script>`, so its
  top-level `const`s are script-scoped and never land on `window`. Inside
  `page.evaluate()` refer to `G`, `DB`, `ctx` by bare name. Only
  `__solvePattern` / `__solveChunk` are hung off `window`.
- **The pencil effect is screen-space gradient paint**, not offscreen
  masking. The masking version cost 4.6 ms a frame; this one costs 0.2 ms.
  It uses a module-global `FA` plus `ctx.globalAlpha`, which is why the
  next item matters so much.
- **Early `return` in a draw function is how the smearing bug happened.**
  Three obstacle painters bailed out leaving `globalAlpha < 1`, so the next
  frame's wipe was translucent and frames piled up. At speed the page
  smeared sideways and it was reported as "the game is hard to move
  through" — it read as physics, not painting. If you add an early return
  to a painter, reset `FA = 1; ctx.globalAlpha = 1;` before it and run
  `npm run test:render`.
- **Frame rate.** A school Chromebook on battery drops to 30 fps without
  warning. `test/terrain.js` plays the same stretch at 30, 60 and 120 and
  requires the same outcome. Trajectories are allowed to differ (a pad
  fires on the frame you cross it); outcomes are not.

---

## Design decisions, and why

**Pickups are deliberately hard to read.** Eighteen of them, each a distinct
drawing, all in the same ink on the same paper. There is no green-for-good,
red-for-bad colour code — on purpose, so children have to look at the
drawing and think, rather than pattern-match on colour. The shapes of the
frames (round, hex, square, diamond, scalloped) are mixed across good and
bad; `TOKEN_FRAMES` carries a comment saying not to tidy them. Do not tidy
them. The HUD strip *does* colour the name after you pick something up —
that is feedback, not a tell, because by then the choice is made.

**One key.** Space does everything: jump, fire an orb, cycle lanes at a
fork. Arrows and pointer work too, but nothing in the game may *require*
them. The start screen promises this.

**English by default; Spanish and Catalan one switch away.** Catalan is
there for the Quinzet sheets the levels come from. `LANGS` lists them;
every dictionary in `STR` must carry the same keys, lists of the same
length and the same `{placeholders}`; `npm run test:i18n` enforces it. A
new language is a new `STR.xx` block, a button in `#setLang` and an entry
in `LANGS` and in the test's `NAMES`.

**Sheets, operations and the class link** (version 3):

- `LEVELS` has the five fixed sheets (`NSHEET = 5`), each with its Common
  Core `std`, and the teacher's own sheet at `CUSTOM = 5`: the tables in
  `DB.tables`, each × 1 up to `DB.tmax` (10 or 12), built by `poolOf()`.
  The custom sheet is always open, never unlocks anything, and the stages
  of a run stay on it (`stageLevel`). Anything that means "the fixed
  sheets" uses `NSHEET`, not `LEVELS.length`.
- `DB.op` is `mul`, `div` or `mix` (`pickOp`). A division is built from a
  fact (`asDivision`: never ÷ 0, never 0 ÷ n), its wrong answers by
  `makeDivOptions`, and it is counted on its fact family in the stats. A
  fork chunk keeps the fact in `a, b`, the question in `op, x, y` and the
  answer in `p`; `qHTML()` writes the question.
- The class link (`classLink`, `applyClassLink`) puts the class code and
  the settings in `LINK_KEYS` after the `#` of the public GitHub Pages
  address (`PUBLIC_URL`). Every value is checked before it is used, and the
  address is tidied once read. A setting a teacher should be able to send
  goes into `LINK_KEYS` with its check.
- The fonts are inside `src/mdash-body.html` as data (files and licences in
  `fonts/`): the game asks no other server for anything, which is what the
  privacy screen (`#privacy`) and `PRIVACY.md` promise. Do not add a CDN.

**Everything is local.** `localStorage` under `mdash.v4`, keyed by a
three-character player code. No server, no data leaves the device unless
somebody downloads a file. Thirty children share one machine and stay
separate.

**Teachers, classes and the admin** (version 3, the same system as Samurai
Pizza, so both games behave alike for a teacher):

- `DB.teachers = [{id,name,s,h,classes:[{code,name}]}]`. Making an account
  first asks for a 3-digit × 2-digit multiplication (`tpwShow("adult")`),
  as a barrier against the children. Passwords are salted and hashed
  (`pwHash`), never stored as text. "I forgot my password" asks the
  multiplication again and lets them set a new one.
- Session `SESS` (`{role:"teacher",tid}` or `{role:"admin"}`), closed when
  the panel closes. `needLogin(cb, back)` asks for it. The panel is
  `showTeach`, reached from Settings; the Hall of Fame has its own sign-in
  to delete rows (`canEditHof`).
- A teacher sees and manages only students in their own classes
  (`myCodes`, `teachList`): add, rename, move between their classes, set
  how many sheets are open, reset, delete; facts to reteach (`renderStats`
  adds up their students only); CSV (`csvFile`, BOM for Excel).
- The admin: `ADMIN_KEY` is PBKDF2-SHA256 (`pbkdf2$iterations$salt$hash`),
  the same key as Samurai Pizza's, so the same password on every device.
  Open the game with `#admin` at the end of the address to make a new one.
  The admin sees everyone (also students with no class), manages teacher
  accounts (reset password, delete), can erase all students on the device,
  and has a hidden test player (`TEST_CODE = "@AD"`, every sheet open,
  never in lists or on the Hall of Fame).
- Classes have codes like `KTP-482` (`newClsCode`). A child types it on
  the Who is playing? screen (`#whoCls`, `applyWhoClass`); it is kept as
  `p.cls`.
- **Per-player answers.** Since version 3 each player keeps their own
  `facts` (`fact()` and `nextProblem` read `prof().facts`). `DB.facts` is
  what older versions counted for the whole Chromebook: kept read-only, and
  only the admin's "everyone" view adds it in.
- **Files.** `{app:"multiplication-dash",v:1,date,sig,data:{players:[...]}}`,
  each player with its `code`; `sig = sigOf(players)` catches a file edited
  by hand (`mergeFile` returns -2). A child downloads theirs (`#btnMine`)
  and hands it in, or loads it on another device (`#btnLoadMine`, goes to
  `DB.players` if the code is free). The teacher loads many at once
  (`#bkFile`): those go to `DB.roster`, keyed by player `id`, so thirty
  children who all chose AAA at home do not collide. For each id the copy
  with more progress (`progScore`) wins. Light protection for
  8-to-11-year-olds, not real security.
- `test/accounts.js` walks all of this through the real screens.

**Difficulty comes from the repertoire, not from shaving the safety
margin.** Cutting the run-up at Hard was tried and made shapes unfair
rather than hard; it was reverted. Hard differs by *what* can appear, how
long chains run, and how much rest there is between trouble spots.

---

## Layout

```
index.html              built — this is what GitHub Pages serves. Do not edit.
src/mdash-body.html     the game. One file. Edit this.
build.py                src → index.html. Run after every edit.
test/                   the six guards, plus diagnose
fonts/                  the two fonts and their licences (also inside the game)
cover.jpg, icon-*.png,  link preview and icons, named in build.py's <head>
favicon.svg
screenshots/            for the README
```

`src/mdash-body.html` has **no** `<!doctype>`, `<html>`, `<head>` or
`<body>`. That is not an oversight: published as a Claude artifact, the
runtime supplies the skeleton. `build.py` adds one for the standalone page
and refuses to run if the source has grown a skeleton of its own.

To publish as an artifact, upload `src/mdash-body.html` as-is.
To publish to the web, commit `index.html`.

## Working method

Every claim in this project has been measured, and **the measuring tool is
treated as the prime suspect**. More bugs have been found in the tests than
in the game. When a test disagrees with your intuition, write a second test
that measures the same thing a different way before believing either. When
a test passes suspiciously easily, check it is asserting what you think —
one earlier harness measured spike spacing *within* a pattern when the
question was rest *between* patterns, and happily reported that two
difficulty tiers were identical.

```
npm install
npm test          # a couple of minutes: all six guards
npm run test:quick
npm run diagnose  # when solvable.js fails
```
