/* Shared plumbing for the test harnesses.
   Every test drives the real game in a real browser: it loads index.html and
   calls the game's own functions, so what is measured is what ships. Nothing
   here re-implements game logic -- a test that models the physics instead of
   running it will agree with itself and tell you nothing. */
const path = require("path");
const { chromium } = require("playwright");

const PAGE = "file://" + path.resolve(__dirname, "..", "index.html");

// Chromium that is already on the machine, in CI, or wherever playwright put it
const EXEC = process.env.CHROMIUM_PATH ||
  (require("fs").existsSync("/opt/pw-browsers/chromium")
    ? "/opt/pw-browsers/chromium" : undefined);

async function withGame(fn, opts = {}) {
  const browser = await chromium.launch(EXEC ? { executablePath: EXEC } : {});
  const page = await browser.newPage({
    viewport: opts.viewport || { width: 1100, height: 660 }
  });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(PAGE);
  // The game is a plain <script>, so its top-level `const`s are script-scoped
  // and never land on window -- `window.G` is undefined even once it is
  // running. Wait on something it does hang off window, and from then on
  // refer to G, DB and the rest by bare name inside evaluate().
  // The fonts come off the network and may not be reachable; the game does
  // not wait for them and neither do we.
  await page.waitForFunction(() => typeof window.__solveChunk === "function",
                             null, { timeout: 20000 });
  await page.waitForTimeout(300);
  try {
    const result = await fn(page);
    return { result, errors };
  } finally {
    await browser.close();
  }
}

/* Every harness prints a verdict and sets the exit code, so `npm test` is a
   pass/fail and not something you have to read. */
function report(name, failures, extra) {
  const bad = failures.length;
  if (extra !== undefined) console.log(JSON.stringify(extra, null, 1));
  if (bad) {
    console.log(`\n${name}: ${bad} FAILURE${bad > 1 ? "S" : ""}`);
    failures.slice(0, 40).forEach(f => console.log("  - " + f));
    if (bad > 40) console.log(`  ... and ${bad - 40} more`);
    process.exitCode = 1;
  } else {
    console.log(`\n${name}: pass`);
  }
}

module.exports = { withGame, report, PAGE };
