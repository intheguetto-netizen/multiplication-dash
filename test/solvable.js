/* THE RULE THIS GUARDS: everything the generator makes can be got past.
   Not "usually", not "if you are good" -- every obstacle shape at every
   speed, and every whole stretch at every tier and every stage.

   It proves it by searching: a depth-first walk over the real stepWorld
   physics, branching three ways whenever you are on your feet or an orb is
   in reach (hold the key, tap it, leave it alone), and declaring victory
   only if some branch reaches the end still standing.

   Two things to know before you trust a result here.

   * The search takes the pickups OFF the page first. A route that only
     works because you caught a big-jump token is not a route. This also
     means item settings, including "too many", cannot affect the verdict.

   * A searcher that reports "impossible" is, in this project's history,
     more often wrong than the level is. It has lied twice: once because
     the memo key was too coarse and pruned the branch that would have got
     through, once because backtracking did not restore state a pickup had
     changed. SO: if this fails, run `npm run diagnose` before you touch
     the generator. It replays the same stretch with random play, and if
     dumb luck can clear what the search could not, the bug is in here.

   Env knobs: REPS (default 8), SPEEDS ("1,5,10" to narrow).            */
const { withGame, report } = require("./_harness");

const REPS = +(process.env.REPS || 24);
const SPEEDS = (process.env.SPEEDS || "1,2,3,4,5,6,7,8,9,10")
  .split(",").map(Number);

(async () => {
  const t0 = Date.now();
  const { result, errors } = await withGame(page =>
    page.evaluate(({ SPEEDS, REPS }) => {
      const fails = [];
      let patternTests = 0, stretchTests = 0;

      // the complete repertoire: the union of the three tiers' bags. Stages
      // only gate which of these may appear, they never add a 43rd.
      const kinds = [...new Set(Object.values(TIERS).map(t => t.bag).flat())].sort();

      // ---- every shape, on its own, at every speed ----
      for (const kind of kinds)
        for (const sp of SPEEDS)
          for (let rep = 0; rep < REPS; rep++) {
            const r = __solvePattern(kind, sp);
            patternTests++;
            if (r.solvable !== true)
              fails.push(`shape ${kind} @speed ${sp}: ${r.solvable}`);
          }

      // ---- whole stretches, every tier, every stage ----
      for (const tier of ["easy", "normal", "hard"])
        for (const sp of SPEEDS)
          for (let stage = 1; stage <= STAGES; stage++)
            for (let rep = 0; rep < Math.max(1, REPS >> 2); rep++) {
              const r = __solveChunk(tier, sp, 0, stage);
              stretchTests++;
              if (r.solvable !== true)
                fails.push(`stretch ${tier} @speed ${sp} stage ${stage}: ` +
                           `${r.solvable} (reached ${r.reached} of ${r.goal})`);
            }

      return { fails, patternTests, stretchTests, shapes: kinds.length };
    }, { SPEEDS, REPS }));

  if (errors.length) result.fails.push(...errors.map(e => "page error: " + e));
  report("solvable", result.fails, {
    shapes: result.shapes,
    patternTests: result.patternTests,
    stretchTests: result.stretchTests,
    seconds: Math.round((Date.now() - t0) / 1000)
  });
})();
