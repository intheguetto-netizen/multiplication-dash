# Multiplication Dash

![Multiplication Dash: times tables you have to run through](cover.jpg)

A Geometry-Dash-style times-tables game for primary classrooms. You run,
you jump, and every so often the track splits three ways with a number on
each lane — only the lane with the right answer stays open. It asks
multiplications, divisions, or both.

Built for shared Chromebooks: one HTML file, no server, no sign-up, works
offline, and nothing a child does leaves the device.

**Play it:** <https://intheguetto-netizen.github.io/multiplication-dash/>
— or download `index.html` and open it.

**Languages:** English · Español · Català.
**Licence:** free for classrooms, [CC BY-NC-SA 4.0](LICENSE.md).
**Privacy:** [what it keeps, and where](PRIVACY.md) — in one line: nothing
leaves the device unless someone downloads a file.

![The fork: three lanes, one right answer](screenshots/fork.png)

---

## What it is

- **5 sheets of facts**, following the Quinzet mental-maths speed series,
  grades 3–6: tables 1–5 → 2–9 → 3–9 loaded with 6–9 → up to 15 × 9 →
  everything mixed. They unlock by playing.
- **My Tables**: a sixth sheet the teacher builds by ticking the tables
  they are working on this week (1 to 12), each up to × 10 or × 12.
- **Multiply, divide, or both.** A division comes from the same fact
  family (56 ÷ 7 from 7 × 8) and counts on that fact in the teacher's
  stats. The wrong answers are the mistakes children really make: one
  off, answering with the divisor, dividing by the neighbour.
- **5 stages per run**, which change what can appear: Running → Platforms →
  Hazards → Upside Down → Everything. Each is faster, repaints the paper a
  different colour, and has its own drum & bass track at 174 BPM.
- **Three obstacle tiers** and about fifteen settings, so the same game
  works for a child who needs 12 seconds to think and one who needs 4.
- **18 pickups** floating at jump height — a star that makes you
  untouchable, one that summons monsters, slow-motion, fog, reversed lanes
  and more. They are drawn to be *hard to tell apart on purpose*: same ink,
  same paper, no colour code. You have to read the drawing.
- **Teacher accounts and classes**: each teacher sees only their own
  students, which facts each one gets wrong, and can download a
  spreadsheet. An administrator account sees everything.
- **Class link**: one link carries the class code and the teacher's
  settings. Paste it in Google Classroom and the children land in the
  right class, on the right sheet, with nothing to type.
- **Hall of Fame** per device; a signed-in teacher can remove anything
  unrepeatable from their own classes.

<p align="center">
  <img src="screenshots/items.png" width="48%" alt="The eighteen pickups">
  <img src="screenshots/star.png" width="48%" alt="Untouchable mode">
</p>

Controls: **Space does everything** — jump, fire an orb, change lane at a
fork. Arrows and touch work too, but nothing needs them. **Esc** pauses.

### Standards

| Sheet | Facts | Quinzet | Common Core |
|---|---|---|---|
| 1 · Warm Up | tables 1–5 | grade 3 | 3.OA.7 |
| 2 · Table Runner | tables 2–9 | grade 4 | 3.OA.7 |
| 3 · Tough Facts | 3–9, loaded with 6–9 | grade 5 | 3.OA.7 |
| 4 · Beyond Ten | up to 15 × 9 | grade 6 | 4.NBT.5 |
| 5 · Everything | all mixed | — | 3.OA.7 · 4.NBT.5 |
| My Tables | the teacher's choice | — | 3.OA.7 |

3.OA.7: *fluently multiply and divide within 100*. Division mode covers
its second half. 4.NBT.5 is multi-digit multiplication; sheet 4 is its
mental-maths warm-up (two-digit by one-digit).

---

## For teachers

1. Open **Settings** (the gear on the start screen) → **Teacher panel**.
   The first time, **create a teacher account**: it asks you to solve a
   multiplication first, so the children cannot make one.
2. Under **My classes**, create a class. Choose the sheet, the tables, the
   operation and the speed in **Settings**, then press **Copy the class
   link** and paste it in Google Classroom. Children who open it join your
   class with those settings. (They can also type the class code, for
   example `KTP-482`, on the **Who is playing?** screen.)
3. To hand in their progress, children press **Download my progress** and
   turn the file in, for example in Google Classroom. **Load my progress**
   carries it to another device.
4. In the panel, **Load files** takes all of them at once. You see only
   your own classes: rename, move between your classes, open sheets,
   reset or delete, see the facts to reteach, and download a spreadsheet
   (CSV).

There is no server: accounts, classes and players live in the browser of
each device.

Settings worth knowing on day one:

| Setting | Why you would change it |
|---|---|
| Time to answer | The single biggest lever on difficulty |
| Operation | Multiply, divide (56 ÷ 7), or both mixed |
| When a problem arrives | *Freeze* stops the world to read; *Keep running* does not |
| Obstacles | Easy / Normal / Hard — the platforming, not the maths |
| Shields | Set to 1 for instant restarts |
| Items | None → Too many, if the pickups are a distraction |
| Stage length | Correct answers needed to move up |

There is a **Restore default settings** button, and the defaults are the
ones that work for a typical session.

---

## En català

**Multiplication Dash** és un joc de taules de multiplicar per a l'escola:
corres, saltes i, de tant en tant, el camí es divideix en tres carrils amb
un número a cadascun. Només queda obert el de la resposta correcta. Pot
preguntar multiplicacions, divisions o totes dues.

Els cinc fulls segueixen les sèries de rapidesa de càlcul mental del
**Quinzet**, de 3r a 6è, i el sisè full, **Les Meves Taules**, el fa el
mestre marcant les taules que treballa aquella setmana. L'idioma es canvia
a **Configuració** (la rodeta de la pantalla d'inici).

Per al mestre: **Configuració → Tauler del mestre**. Crea un compte, crea
una classe i copia'n l'**enllaç de la classe** per enganxar-lo al Google
Classroom. Els infants hi entren amb la configuració que hagis triat, i
poden lliurar el seu progrés amb **Baixar el meu progrés**. No hi ha
servidor ni registre: tot es queda al navegador de cada equip.

---

## Developing

```bash
npm install          # playwright, for the tests
npm run build        # src/mdash-body.html  →  index.html
npm test             # the six guards, a couple of minutes
npm run serve        # http://localhost:8000
```

**`src/mdash-body.html` is the game.** One file, no framework, no bundler.
`index.html` is generated — do not edit it, your changes will be overwritten
on the next build. The two fonts are inside it as data (the files and
their licences are in `fonts/`), so the page asks no other server for
anything.

The source has no `<html>`/`<head>`/`<body>` because it is also published as
a Claude artifact, where the runtime supplies them. `build.py` adds a
skeleton for the standalone page (with the icon and the preview image for
links) and refuses to run if the source grows one.

### The tests

Six guards, each protecting one rule. They drive the real game in a real
browser — none of them re-implements game logic.

| | guards |
|---|---|
| `test/solvable.js` | every shape and every stretch can be got past, at every speed, tier and stage — proven with the pickups removed |
| `test/terrain.js` | the ground is sane and the game plays the same at 30, 60 and 120 fps |
| `test/forks.js` | no fork can be passed without the sum: one right lane, no repeats, 35/30/35 lane odds, no "pick the smallest" — multiplying and dividing, on every sheet |
| `test/i18n.js` | English, Spanish and Catalan are all complete, nothing renders blank |
| `test/render.js` | every frame is painted from scratch (guards a real smearing bug) |
| `test/accounts.js` | a teacher sees only their own students, files survive the trip and refuse hand edits, the class link carries its settings |
| `test/diagnose.js` | run this *first* when `solvable.js` fails — it checks whether the searcher is lying |

`REPS=4 node test/solvable.js` for a faster pass; `SPEEDS=1,10` to narrow.

Read **[CLAUDE.md](CLAUDE.md)** before changing anything. It holds the rules
the code encodes and the reasoning behind them — chiefly that no child may
ever pass a fork without doing the sum, and that everything generated must
be beatable.

---

## Publishing

**GitHub Pages:** in the repository, **Settings → Pages → Source: Deploy
from a branch → `main` / `/ (root)` → Save**. Every `git push` republishes
it. A free GitHub Pages site is public; that is fine here, because the game
holds no child's data.

**As a Claude artifact:** upload `src/mdash-body.html` (not `index.html`).
The artifact runtime supplies the document skeleton, which is why that file
does not have one.

---

## Licence

© 2026 Xavi. The game is **CC BY-NC-SA 4.0**: use it, share it and adapt
it for your classroom, with credit, not commercially, and share changes
under the same licence. The fonts keep their own licences (Apache 2.0 and
SIL OFL 1.1). Details in [LICENSE.md](LICENSE.md).
