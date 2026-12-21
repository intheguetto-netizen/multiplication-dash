/* THE RULE THIS GUARDS: the game is whole in both languages.

   English is the default and Spanish is one switch away in Settings, and
   both have to be complete. The failure this catches is silent and ugly:
   a key added to one language and not the other renders as the English
   fallback mid-Spanish, or -- if the key is new on both sides but spelled
   differently in the markup -- as an empty box where a button's words
   should be.

   It checks three things: both dictionaries hold the same keys, every
   data-i18n attribute in the markup resolves, and after switching the
   language nothing on screen is blank.                                 */
const { withGame, report } = require("./_harness");

(async () => {
  const { result, errors } = await withGame(page => page.evaluate(() => {
    const fails = [];

    // ---- the two dictionaries agree ----
    const en = Object.keys(STR.en).sort(), es = Object.keys(STR.es).sort();
    for (const k of en) if (!(k in STR.es)) fails.push(`missing from Spanish: ${k}`);
    for (const k of es) if (!(k in STR.en)) fails.push(`missing from English: ${k}`);
    for (const lang of ["en", "es"])
      for (const [k, v] of Object.entries(STR[lang]))
        if (typeof v === "string" && !v.trim())
          fails.push(`${lang}.${k} is empty`);

    // ---- every key the markup asks for exists ----
    const used = [...document.querySelectorAll("[data-i18n]")]
      .map(el => el.getAttribute("data-i18n"));
    for (const k of new Set(used)) {
      if (!(k in STR.en)) fails.push(`markup asks for "${k}", English has no such key`);
      if (!(k in STR.es)) fails.push(`markup asks for "${k}", Spanish has no such key`);
    }

    // ---- and nothing comes out blank on screen ----
    const SCREENS = ["menu", "settings", "stats", "win", "who", "hof", "pause", "brk"];
    const counted = {};
    for (const lang of ["en", "es"]) {
      DB.lang = lang; LANG = lang; applyLang();
      let blanks = 0;
      for (const id of SCREENS) {
        const root = document.getElementById(id);
        if (!root) { fails.push(`screen "${id}" is not in the page`); continue; }
        for (const el of root.querySelectorAll("[data-i18n]")) {
          const key = el.getAttribute("data-i18n");
          if (!el.textContent.trim()) {
            blanks++;
            fails.push(`${lang}: "${key}" renders blank on the ${id} screen`);
          }
          if (/undefined/.test(el.textContent))
            fails.push(`${lang}: "${key}" renders "undefined" on the ${id} screen`);
        }
      }
      counted[lang] = blanks;
    }

    // ---- the pickups are named in both, too: the HUD strip reads from here ----
    for (const k of Object.keys(BOONS))
      for (const lang of ["en", "es"]) {
        const v = STR[lang]["bn_" + k];
        if (!v || !String(v).trim())
          fails.push(`pickup "${k}" has no name in ${lang}`);
      }

    DB.lang = "en"; LANG = "en"; applyLang();
    return { fails: fails.slice(0, 40), total: fails.length,
             keysEn: en.length, keysEs: es.length,
             markupKeys: new Set(used).size, pickups: Object.keys(BOONS).length };
  }));

  if (errors.length) result.fails.push(...errors.map(e => "page error: " + e));
  report("i18n", result.fails, {
    englishKeys: result.keysEn, spanishKeys: result.keysEs,
    keysUsedInMarkup: result.markupKeys, pickupsNamed: result.pickups,
    failures: result.total
  });
})();
