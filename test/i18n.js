/* THE RULE THIS GUARDS: the game is whole in every language.

   English is the default; Spanish and Catalan (the language of the Quinzet
   sheets the levels come from) are one switch away in Settings, and all
   of them have to be complete. The failure this catches is silent and
   ugly: a key added to one language and not the others renders as the
   English fallback in the middle of Catalan, or -- if the key is new
   everywhere but spelled differently in the markup -- as an empty box
   where a button's words should be.

   It checks four things: every dictionary holds the same keys (and lists
   of the same length), every data-i18n attribute in the markup resolves,
   after switching the language nothing on screen is blank, and the
   pickups have a name in every language.                              */
const { withGame, report } = require("./_harness");

(async () => {
  const { result, errors } = await withGame(page => page.evaluate(() => {
    const fails = [];
    const NAMES = { en:"English", es:"Spanish", ca:"Catalan" };
    if (LANGS.join() !== Object.keys(NAMES).join())
      fails.push(`LANGS is ${LANGS.join()}: this test knows ${Object.keys(NAMES).join()}`);

    // ---- the dictionaries agree ----
    const en = Object.keys(STR.en).sort();
    for (const lang of LANGS) {
      if (!STR[lang]) { fails.push(`no ${NAMES[lang]} dictionary`); continue; }
      for (const k of en) if (!(k in STR[lang])) fails.push(`missing from ${NAMES[lang]}: ${k}`);
      for (const k of Object.keys(STR[lang])) if (!(k in STR.en)) fails.push(`missing from English: ${k} (${lang})`);
      for (const [k, v] of Object.entries(STR[lang])) {
        if (typeof v === "string" && !v.trim() ) fails.push(`${lang}.${k} is empty`);
        if (Array.isArray(v) && Array.isArray(STR.en[k]) && v.length !== STR.en[k].length)
          fails.push(`${lang}.${k} has ${v.length} items, English has ${STR.en[k].length}`);
      }
      // placeholders like {n} must survive the translation
      for (const k of en) {
        const a = String(STR.en[k]).match(/\{\w+\}/g) || [], b = String(STR[lang][k] || "").match(/\{\w+\}/g) || [];
        if (typeof STR.en[k] === "string" && a.sort().join() !== b.sort().join())
          fails.push(`${lang}.${k} has ${b.join() || "no"} placeholders, English has ${a.join()}`);
      }
    }

    // ---- every key the markup asks for exists ----
    const used = [...document.querySelectorAll("[data-i18n]")]
      .map(el => el.getAttribute("data-i18n"));
    for (const k of new Set(used))
      for (const lang of LANGS)
        if (!(k in STR[lang])) fails.push(`markup asks for "${k}", ${NAMES[lang]} has no such key`);

    // ---- and nothing comes out blank on screen ----
    const SCREENS = ["menu", "settings", "stats", "win", "who", "hof", "pause", "brk", "privacy", "tpw"];
    const counted = {};
    for (const lang of LANGS) {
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
      // the sheets, the custom one included, read in this language
      for (const el of document.querySelectorAll("#levels .nm"))
        if (!el.textContent.trim()) fails.push(`${lang}: a sheet has no name`);
      counted[lang] = blanks;
    }

    // ---- the pickups are named in every language: the HUD strip reads from here ----
    for (const k of Object.keys(BOONS))
      for (const lang of LANGS) {
        const v = STR[lang]["bn_" + k];
        if (!v || !String(v).trim())
          fails.push(`pickup "${k}" has no name in ${lang}`);
      }

    DB.lang = "en"; LANG = "en"; applyLang();
    return { fails: fails.slice(0, 40), total: fails.length,
             keys: Object.fromEntries(LANGS.map(l => [l, Object.keys(STR[l] || {}).length])),
             markupKeys: new Set(used).size, pickups: Object.keys(BOONS).length };
  }));

  if (errors.length) result.fails.push(...errors.map(e => "page error: " + e));
  report("i18n", result.fails, {
    keys: result.keys, keysUsedInMarkup: result.markupKeys, pickupsNamed: result.pickups,
    failures: result.total
  });
})();
