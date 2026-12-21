/* WHEN solvable.js REPORTS A FAILURE, RUN THIS FIRST.

   It hunts for a stretch the searcher calls impossible, then throws
   thousands of randomly-played attempts at that very same stretch. If one
   of them gets through, the level was fine and the searcher is lying --
   which is what happened the last two times. The lies were:

     * a memo key too coarse, so a state reached by a losing branch
       blocked the winning branch that quantised to the same key;
     * snap()/put() not restoring everything a pickup had changed, so
       backtracking resumed with corrupted physics.

   Both are in __stateKey / snap / put in src/mdash-body.html. Look there
   before you look at the generator.

   If random play ALSO fails, the geometry really is at fault: the report
   names the pattern it got stuck in and how far into it the furthest
   attempt reached, which is usually enough to find the culprit.

   Usage:  node test/diagnose.js [tier] [stage]      (default: hard, all)  */
const { withGame } = require("./_harness");

const TIER = process.argv[2] || "hard";
const STAGE = process.argv[3] ? +process.argv[3] : 0;

(async () => {
  const { result, errors } = await withGame(page =>
    page.evaluate(({ TIER, STAGE }) => {
      const out = { tier: TIER, searched: 0, cases: [] };
      const stages = STAGE ? [STAGE] : [1, 2, 3, 4, 5];

      for (const sp of [1, 3, 5, 7, 9, 10]) {
        for (const st of stages) {
          for (let i = 0; i < 40 && out.cases.length < 5; i++) {
            const r = __solveChunk(TIER, sp, 0, st);
            out.searched++;
            if (r.solvable === true) continue;

            const c = window.__lastChunk;
            const V = W * speedK(sp), goal = c.x0 + c.len - 40;
            const C = V * (2 * 640 / 2050);

            // which named pattern the search died in
            const L = c.laid || [];
            const at = L.find(p => r.reached >= p[0] - 60 && r.reached <= p[1] + 200);

            // now play it badly, many times, and see if luck does better
            const reset = () => {
              DB.speed = sp; DB.jumpFail = "crash"; DB.lives = 1; DB.sound = "off";
              DB.obst = TIER; DB.plat = "short";
              G.V = V; G.chunks = [c]; G.mode = "run"; G.lane = 1; G.baseY = GROUND;
              G.scroll = 0; G.y = GROUND - SZ / 2; G.vy = 0; G.grounded = true;
              G.lives = 1; G.inv = 0; G.active = null; G.form = "cube";
              G.tint = null; G.onSlope = null; G.holdJump = false;
              G.timeK = 1; G.hopK = 1; G.boons = []; G.star = false; G.gdir = 1;
              for (const o of c.obs) { o.used = false; o.filled = false; o.done = false; }
            };
            let won = false, tries = 0, best = 0;
            for (let t = 0; t < 4000 && !won; t++) {
              tries++; reset();
              const p = 0.02 + Math.random() * 0.9, holdy = Math.random() < 0.5;
              for (let f = 0; f < 9000; f++) {
                if (G.grounded || orbInRange()) {
                  if (Math.random() < p) { G.holdJump = holdy; tryJump(); }
                  else if (!holdy) G.holdJump = false;
                }
                stepWorld(1 / 120);
                if (G.mode !== "run") break;
                if (G.scroll + PX > goal && G.y + SZ / 2 <= G.baseY + 6) { won = true; break; }
                if (G.scroll > goal + V * 2) break;
              }
              best = Math.max(best, G.scroll + PX);
            }

            out.cases.push({
              speed: sp, stage: st,
              searcherSays: String(r.solvable),
              searcherReached: r.reached,
              stuckIn: at ? at[2] : "(between shapes)",
              intoThatShape: at ? +((r.reached - at[0]) / C).toFixed(2) + " cycles" : null,
              randomPlayCleared: won,
              randomPlayTries: tries,
              randomPlayReached: Math.round(best),
              goal: Math.round(goal)
            });
          }
        }
      }
      G.mode = "menu";
      out.verdict = !out.cases.length
        ? "nothing failed -- the searcher is happy with every stretch it drew"
        : out.cases.every(c => c.randomPlayCleared)
          ? "THE SEARCHER IS LYING: random play cleared every stretch it called " +
            "impossible. Look at __stateKey / snap / put, not the generator."
          : out.cases.some(c => c.randomPlayCleared)
            ? "MIXED: some are searcher bugs, some may be real. Check case by case."
            : "THE GEOMETRY IS AT FAULT: random play could not clear these either. " +
              "The 'stuckIn' field names the shape to look at.";
      return out;
    }, { TIER, STAGE }));

  console.log(JSON.stringify(result, null, 1));
  if (errors.length) console.log("page errors:", errors);
  console.log("\n" + result.verdict);
})();
