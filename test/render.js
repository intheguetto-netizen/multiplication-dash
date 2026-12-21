/* THE RULE THIS GUARDS: every frame is painted from scratch.

   This one exists because of a real bug. The page is wiped and redrawn
   each frame, but the wipe is only opaque if globalAlpha is 1 when it
   happens. Three obstacle painters used to bail out early -- `if(o.used)
   return;` and friends -- leaving a partly transparent brush behind. The
   next frame's wipe then only half-covered the last one, frames piled up,
   and at speed the whole page smeared sideways. It was reported as "cuesta
   avanzar en la partida": it looked like a physics problem, not a
   painting one.

   Two checks, because the bug has two faces:

     * after a long hard run, no frame ends with a transparent pixel --
       if the wipe ever goes see-through, this catches it;
     * drawing the same frozen frame many times over gives the same pixels
       every time. If anything accumulates, the pixels drift.

   If you add an early return to a draw function, reset globalAlpha and FA
   before it, and run this.                                             */
const { withGame, report } = require("./_harness");

(async () => {
  const { result, errors } = await withGame(page => page.evaluate(() => {
    const fails = [];
    DB.sound = "off"; DB.who = "TST";
    DB.obst = "hard"; DB.speed = 10; DB.level = 4; DB.pencil = "on";
    DB.items = "tons";
    startRun(false); G.stage = 5; G.mode = "run";

    // ---- 1: no frame may end with a see-through pixel ----
    let seeThrough = 0, frames = 0, worstAlpha = 255;
    for (let f = 0; f < 1400; f++) {
      if (G.grounded && Math.random() < 0.5) { G.holdJump = true; tryJump(); }
      stepWorld(1 / 60);
      if (G.mode !== "run") { startRun(false); G.stage = 5; G.mode = "run"; continue; }
      draw(); frames++;
      if (f % 25) continue;
      const d = ctx.getImageData(0, 0, W, H).data;
      let bad = 0;
      for (let p = 3; p < d.length; p += 4 * 97) {   // every 97th pixel is plenty
        if (d[p] < 255) { bad++; worstAlpha = Math.min(worstAlpha, d[p]); }
      }
      if (bad) { seeThrough++; }
    }
    if (seeThrough)
      fails.push(`${seeThrough} sampled frames ended part-transparent ` +
                 `(worst alpha ${worstAlpha}) -- a draw function is leaving ` +
                 `globalAlpha below 1`);

    /* ---- 2: redrawing a frozen frame must not change it ----
       Parts of the page are animated off the wall clock on purpose --
       lava churns, and a star strobes the player through every colour --
       so "the same frame" only means anything with the clock held still.
       Freeze it, redraw, and any difference left is accumulation. */
    const realNow = performance.now.bind(performance);
    const frozenAt = realNow();
    performance.now = () => frozenAt;
    G.shake = 0; G.star = false; G.boons = [];
    draw();
    const first = ctx.getImageData(0, 0, W, H).data;
    let drifted = 0, worstDrift = 0, pixels = 0;
    for (let i = 0; i < 30; i++) {
      G.shake = 0; draw();
      const again = ctx.getImageData(0, 0, W, H).data;
      for (let p = 0; p < again.length; p += 4 * 31) {
        pixels++;
        const d = Math.abs(again[p] - first[p]);
        if (d > 1) { drifted++; worstDrift = Math.max(worstDrift, d); }
      }
    }
    performance.now = realNow;
    if (drifted)
      fails.push(`${drifted} of ${pixels} sampled pixels drifted when the same ` +
                 `frame was drawn again (worst ${worstDrift}) -- something is ` +
                 `accumulating instead of repainting`);

    // ---- 3: the state the next frame starts from ----
    if (Math.abs(ctx.globalAlpha - 1) > 1e-9)
      fails.push(`globalAlpha left at ${ctx.globalAlpha} after a frame`);
    if (typeof FA === "number" && Math.abs(FA - 1) > 1e-9)
      fails.push(`the pencil fade FA left at ${FA} after a frame`);

    G.mode = "menu";
    return { fails, frames, seeThrough, drifted, pixels, worstDrift };
  }));

  if (errors.length) result.fails.push(...errors.map(e => "page error: " + e));
  report("render", result.fails, {
    framesDrawn: result.frames,
    framesPartTransparent: result.seeThrough,
    pixelsSampled: result.pixels,
    pixelsThatDrifted: result.drifted
  });
})();
