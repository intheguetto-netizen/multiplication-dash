/* THE RULE THIS GUARDS: the ground is sane, and the game plays the same
   whatever frame rate the Chromebook manages.

   The route is a run of flat plateaus joined by ramps. Every obstacle is
   laid on flat ground so its geometry keeps working; the height only
   changes in the gaps. Three things have to hold:

     * a stretch starts and ends level, because the fork after it fans out
       from a fixed height;
     * no rise is steeper than you can run up, no drop steeper than the
       fall model expects;
     * the same run, played the same way, comes out the same at 30, 60 and
       120 frames a second. A school Chromebook on battery drops to 30
       without warning, and physics that only works at 60 is physics that
       kills children at 30.

   It also checks you never end up underneath the floor, which is the one
   way the terrain can swallow you. Standing ABOVE the terrain is normal
   and expected -- that is what platforms, blocks and ramps are for -- so
   only sinking counts.                                                  */
const { withGame, report } = require("./_harness");

const REPS = +(process.env.REPS || 16);

(async () => {
  const { result, errors } = await withGame(page => page.evaluate(({ REPS }) => {
    const fails = [];
    let stretches = 0, walks = 0;
    let maxUp = 0, maxDown = 0, maxSink = 0, maxSpread = 0, highest = 0;
    // the generator's own limits, restated on purpose: change them in the
    // game and this test should start arguing with you
    const UPSLOPE = 0.42, DOWNSLOPE = 0.85;

    DB.sound = "off"; DB.who = "TST";

    // one no-input walk, sampled on a fixed grid of world positions
    const walk = (c, dt) => {
      G.chunks = [c]; G.scroll = c.x0; G.lane = 1; G.gdir = 1;
      G.baseY = terrainAt(c.x0 + PX, c); G.y = G.baseY - SZ / 2;
      G.vy = 0; G.grounded = true; G.mode = "run"; G.lives = 99; G.inv = 1e9;
      G.holdJump = false; G.active = null; G.form = "cube"; G.onSlope = null;
      G.timeK = 1; G.hopK = 1; G.boons = []; G.star = false;
      for (const o of c.obs) { o.used = false; o.filled = false; o.done = false; }
      const end = c.x0 + c.len - 40, step = 24;
      const trace = new Map();
      let next = c.x0 + step, guard = 0, sank = 0;
      while (G.scroll + PX < end && guard++ < 30000) {
        stepWorld(dt);
        if (G.mode !== "run") break;
        const wx = G.scroll + PX;
        if (G.grounded && !inPit(wx, c) && !G.onSlope)
          sank = Math.max(sank, (G.y + SZ / 2) - terrainAt(wx, c));
        while (wx >= next) { trace.set(next, G.y); next += step; }
      }
      return { trace, sank, alive: G.mode === "run", at: G.scroll + PX };
    };

    for (const sp of [1, 4, 7, 10])
      for (const ob of ["easy", "normal", "hard"])
        for (let stage = 1; stage <= STAGES; stage++)
          for (let rep = 0; rep < REPS; rep++) {
            DB.speed = sp; DB.obst = ob; DB.plat = "mid"; DB.level = 2;
            startRun(false); G.stage = stage; G.gates = 5; G.mode = "run";
            G.chunks = []; G.nextX = PX; G.V = W * speedK(sp);
            pushRun(false);
            const c = G.chunks[G.chunks.length - 1];
            stretches++;
            const where = `${ob} sp${sp} stage${stage}`;

            // ---- the shape of the ground ----
            const prof = c.prof;
            if (Math.abs(prof[0][1] - GROUND) > 0.5)
              fails.push(`${where}: starts off the level (${Math.round(prof[0][1])})`);
            if (Math.abs(prof[prof.length - 1][1] - GROUND) > 0.5)
              fails.push(`${where}: ends off the level ` +
                         `(${Math.round(prof[prof.length - 1][1])})`);
            for (let i = 1; i < prof.length; i++) {
              const [x0, y0] = prof[i - 1], [x1, y1] = prof[i];
              const run = x1 - x0, rise = y0 - y1;
              highest = Math.max(highest, GROUND - y1);
              if (run <= 0) { fails.push(`${where}: profile doubles back at ${x0}`); continue; }
              const g = Math.abs(rise) / run;
              if (rise > 0) {
                maxUp = Math.max(maxUp, g);
                if (g > UPSLOPE + 1e-6) fails.push(`${where}: rise ${g.toFixed(3)} too steep`);
              } else {
                maxDown = Math.max(maxDown, g);
                if (g > DOWNSLOPE + 1e-6) fails.push(`${where}: drop ${g.toFixed(3)} too steep`);
              }
            }

            // ---- walk it at three frame rates and compare ----
            const runs = [1/30, 1/60, 1/120].map(dt => { walks++; return walk(c, dt); });
            for (const r of runs) {
              maxSink = Math.max(maxSink, r.sank);
              if (r.sank > 2.5)
                fails.push(`${where}: sank ${r.sank.toFixed(1)}px through the floor`);
            }
            /* The comparison is of OUTCOMES, not trajectories. Trajectories
               are allowed to differ: a launch pad fires on the frame you
               cross it, so a coarser step launches you from a slightly
               different place, and once you are falling down a hole two
               runs are hundreds of pixels apart at the same x while both
               are simply dying. What must not differ is whether the walk
               lived, and how far it got. */
            if (new Set(runs.map(r => r.alive)).size > 1)
              fails.push(`${where}: survives at one frame rate and not another ` +
                         `(${runs.map(r => r.alive ? "lived" : "died").join("/")})`);
            const reach = runs.map(r => r.at);
            const spread = Math.max(...reach) - Math.min(...reach);
            maxSpread = Math.max(maxSpread, spread);
            if (runs.every(r => r.alive) && spread > G.V * 0.25)
              fails.push(`${where}: frame rates end ${Math.round(spread)}px apart`);
          }
    G.mode = "menu";
    return { fails: [...new Set(fails)].slice(0, 30), total: fails.length,
             stretches, walks,
             maxUpSlope: +maxUp.toFixed(3), maxDownSlope: +maxDown.toFixed(3),
             maxSinkPx: +maxSink.toFixed(2), maxEndSpreadPx: Math.round(maxSpread),
             highestAboveGroundPx: Math.round(highest) };
  }, { REPS }));

  if (errors.length) result.fails.push(...errors.map(e => "page error: " + e));
  const { fails, total, ...stats } = result;
  report("terrain", fails, { ...stats, failures: total });
})();
