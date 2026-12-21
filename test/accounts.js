/* THE RULE THIS GUARDS: a teacher sees their own students and nobody else's,
   and a child's progress survives the trip through a file.

   Walks the real screens: a teacher account made behind the grown-up
   multiplication, a class, a student; a second teacher who must not see
   that student; a child who types the class code, plays, downloads their
   file; the file loaded on another device; a file edited by hand that has
   to be refused; the Hall of Fame rows a teacher may and may not delete;
   and the admin key, checked against one made the way #admin makes it.

   The admin's real password is not in here, and must never be: the admin
   panel is reached by setting the session directly, and the key check is
   proved on a key generated for the test.                              */
const fs = require("fs");
const { withGame, report } = require("./_harness");

(async () => {
  const fails = [], facts = {};
  const { result, errors } = await withGame(async page => {
    const ok = (cond, msg) => { if(!cond) fails.push(msg); };
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const vis = id => ev(i => !document.getElementById(i).hidden, id);

    // ---- a teacher account, behind the multiplication ----
    await page.click("#gear");
    await page.click("#btnStats");
    ok(await vis("tpw"), "the teacher panel did not ask for a sign-in");
    await page.click("#tpwNew");
    await page.fill("#tpwA", "1");
    await page.click("#tpwGo");
    ok(await ev(() => TPW.mode) === "adult", "a wrong answer to the multiplication let someone through");
    await page.fill("#tpwA", String(await ev(() => TPW.ch)));
    await page.click("#tpwGo");
    ok(await ev(() => TPW.mode) === "set", "the right answer did not lead to making an account");
    await page.fill("#tpwN", "Ms Rivera");
    await page.fill("#tpwA", "tiger7");
    await page.fill("#tpwB", "tiger8");
    await page.click("#tpwGo");
    ok(await vis("tpw"), "two different passwords were accepted");
    await page.fill("#tpwA", "tiger7");
    await page.fill("#tpwB", "tiger7");
    await page.click("#tpwGo");
    ok(await vis("teach"), "making the account did not open the panel");
    const stored = await ev(() => JSON.stringify(DB.teachers));
    ok(!stored.includes("tiger7"), "the teacher password is stored as text");

    // ---- a class and a student ----
    await page.fill("#newCls", "4B");
    await page.click("#clsCreate");
    const code = await ev(() => DB.teachers[0].classes[0].code);
    ok(/^[A-Z]{3}\d{3}$/.test(code), "class code looks wrong: " + code);
    await page.fill("#stuCode", "kid");
    await page.fill("#stuName", "Ana");
    await page.click("#stuAdd");
    ok(await ev(() => DB.players.KID && DB.players.KID.cls) === code,
       "the student made in the panel is not in the class");
    await page.fill("#stuCode", "KID");
    await page.click("#stuAdd");
    ok(await ev(() => /KID/.test(document.querySelector("#teachBody .msg.bad").textContent)),
       "a second student with a code already in use was accepted");
    await page.click("#teachClose");

    // ---- the child: types the class code, plays, hands the file in ----
    await ev(() => { toWho(); });
    await page.keyboard.type("ZED");
    await page.fill("#whoCls", "ab");
    await page.click("#btnGo");
    ok(await vis("who"), "a class code that is too short was accepted");
    await page.fill("#whoCls", code.slice(0,3) + "-" + code.slice(3));
    await page.click("#btnGo");
    ok(await ev(() => DB.who === "ZED" && prof().cls), "the class code was not kept with the player");
    await page.waitForTimeout(300);
    // a few answers, through the same functions the game calls at a fork
    await ev(() => {
      DB.sound = "off";
      for(const [a,b,right] of [[6,7,false],[6,7,false],[3,4,true],[8,9,true],[6,7,true]]){
        const f = fact(a,b); f.s++; if(!right){ f.m++; f.w *= 3; }
      }
      prof().runs = 2; prof().best = 900; G.mode = "menu"; musicStop(); save();
    });
    facts.zedFacts = await ev(() => Object.keys(prof().facts).length);
    ok(facts.zedFacts === 3, "the answers did not land on the player");
    ok(await ev(() => !DB.facts["6x7"]), "the answers still land on the whole device");
    await ev(() => { toWho(); });
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#btnMine")]);
    const file = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
    ok(file.app === "multiplication-dash" && file.data.players.length === 1 &&
       file.data.players[0].code === "ZED", "the child's file is not what it should be");
    ok(!JSON.stringify(file).includes("tiger7"), "a password travelled in a file");

    // ---- a second teacher must not see the first one's students ----
    await ev(() => {
      const sd = 5; DB.teachers.push({ id:"tOther", name:"Mr Lee", s:sd, h:pwHash("lion55", sd),
                                       classes:[{ code:"QQQ111", name:"5A" }] });
      SESS = { role:"teacher", tid:"tOther" }; TF = "*"; showTeach();
    });
    ok(await ev(() => teachList().length) === 0, "a teacher sees students from someone else's class");
    ok(await ev(() => !document.getElementById("teachBody").textContent.includes("ZED")),
       "another class's student shows on the second teacher's panel");
    await ev(() => closeTeach());

    // ---- the file goes to another device: the teacher's laptop ----
    const filePath = await dl.path();
    await ev(() => { delete DB.players.ZED; DB.who = ""; save();
                     SESS = { role:"teacher", tid:DB.teachers[0].id }; showTeach(); });
    await page.setInputFiles("#bkFile", filePath);
    await page.waitForTimeout(400);
    ok(await ev(() => Object.values(DB.roster).some(p => p.code === "ZED")),
       "the loaded file did not bring the student in");
    ok(await ev(() => teachList().some(s => s.code === "ZED" && s.p.facts["6x7"].m === 2)),
       "the student came in without their answers");
    // stats for this teacher add up their students
    await ev(() => { renderStats(); show("stats"); });
    ok(await ev(() => document.getElementById("stAnswers").textContent) === "5",
       "the facts table does not add up this teacher's students");
    await ev(() => showTeach());

    // ---- a file edited by hand is refused ----
    file.data.players[0].unlocked = 4;
    const tampered = filePath + ".edited.json";
    fs.writeFileSync(tampered, JSON.stringify(file));
    await ev(() => { DB.roster = {}; save(); showTeach(); });
    await page.setInputFiles("#bkFile", tampered);
    await page.waitForTimeout(400);
    ok(await ev(() => Object.keys(DB.roster).length) === 0, "a file edited by hand was loaded");

    // ---- loading their own file on a fresh device puts the child back to play ----
    await ev(() => { closeTeach(); toWho(); });
    await page.setInputFiles("#mineFile", filePath);
    await page.waitForTimeout(400);
    ok(await ev(() => DB.players.ZED && DB.players.ZED.facts["6x7"].s === 3 && codeBuf.join("") === "ZED"),
       "the child's own file did not put them back on the wheels");

    // ---- the Hall of Fame: a teacher deletes their own rows only ----
    await ev(() => {
      DB.hof = [{ who:"ZED", score:500, stage:2, lvl:0, t:1, cls:DB.players.ZED.cls },
                { who:"OUT", score:400, stage:1, lvl:0, t:2, cls:"QQQ111" },
                { who:"NOC", score:300, stage:1, lvl:0, t:3, cls:null }];
      save(); SESS = { role:"teacher", tid:DB.teachers[0].id }; teachOn = true; renderHof(); show("hof");
    });
    ok(await ev(() => document.querySelectorAll("#hofList .del").length) === 1,
       "a teacher can delete Hall of Fame rows that are not from their classes");
    await ev(() => document.getElementById("btnWipe").click());
    ok(await ev(() => DB.hof.map(r => r.who).join()) === "OUT,NOC", "clearing the board touched other classes");

    // ---- the admin: sees everyone, the test game stays hidden ----
    await ev(() => { SESS = { role:"admin" }; TF = "*"; showTeach(); });
    ok(await ev(() => teachList().length >= 2), "the admin does not see every student");
    ok(await ev(() => !!document.getElementById("testPlay")), "the admin has no test game");
    await ev(() => { document.getElementById("testPlay").click(); });
    await page.waitForTimeout(200);
    ok(await ev(() => DB.who === TEST_CODE && prof().unlocked === NSHEET-1),
       "the test game is not the hidden player with every sheet open");
    ok(await ev(() => recordHof(true) === 0 && !DB.hof.some(r => r.who === TEST_CODE)),
       "a test run reached the Hall of Fame");
    ok(await ev(() => !allStu().some(s => s.code === TEST_CODE)), "the test player shows in the lists");
    await ev(() => { G.mode = "menu"; musicStop(); toMenu(); });

    // ---- the admin key: made the #admin way, then checked ----
    facts.adminKey = await ev(async () => {
      const salt = "00112233445566778899aabbccddeeff", it = 1000;
      const h = await pbkdf2("correct horse", salt, it);
      const again = await pbkdf2("correct horse", salt, it), wrong = await pbkdf2("wrong", salt, it);
      return { stable: h === again, differs: h !== wrong, realKeyWellFormed:
               /^pbkdf2\$\d+\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(ADMIN_KEY) };
    });
    ok(facts.adminKey.stable && facts.adminKey.differs, "the admin key check does not tell passwords apart");
    ok(facts.adminKey.realKeyWellFormed, "ADMIN_KEY is not a well-formed key");
    ok(await ev(async () => !(await isAdminPw("6565")) && !(await isAdminPw(""))),
       "the admin signs in with an empty or old password");

    // ---- a forgotten password: the admin resets it, the teacher picks a new one ----
    await ev(() => { DB.teachers[0].h = null; save(); SESS = null; openPanel(); });
    await page.selectOption("#tpwSel", await ev(() => DB.teachers[0].id));
    await page.fill("#tpwA", "anything");
    await page.click("#tpwGo");
    // the admin check comes first, and PBKDF2 is slow on purpose
    await page.waitForFunction(() => TPW.mode !== "login", null, { timeout:15000 }).catch(() => {});
    ok(await ev(() => TPW.mode) === "adult", "a reset account did not ask for the multiplication");

    // ---- signing in: the wrong password is turned away, the right one gets in ----
    await ev(() => { SESS = null; openPanel(); });
    await page.selectOption("#tpwSel", "tOther");
    await page.fill("#tpwA", "lion56");
    await page.click("#tpwGo");
    await page.waitForFunction(() => document.getElementById("tpwMsg").textContent, null, { timeout:15000 }).catch(() => {});
    ok(await vis("tpw") && !(await ev(() => SESS)), "a wrong teacher password got in");
    await page.fill("#tpwA", "lion55");
    await page.click("#tpwGo");
    await page.waitForFunction(() => !document.getElementById("teach").hidden, null, { timeout:15000 }).catch(() => {});
    ok(await ev(() => SESS && SESS.tid === "tOther"), "the right teacher password did not get in");
    await ev(() => closeTeach());

    // ---- the class link: the teacher's settings travel to a child's fresh browser ----
    const link = await ev(() => {
      DB.level = CUSTOM; DB.tables = [4, 9]; DB.tmax = 12; DB.op = "div"; DB.ans = 9.5; DB.speed = 3;
      save();
      return classLink("KTP482", "4B & friends");
    });
    ok(link.startsWith("https://intheguetto-netizen.github.io/multiplication-dash/#c=KTP482"),
       "the class link does not point at the public game: " + link.slice(0, 80));
    // a context of its own: nothing the teacher's page saved can leak into it
    const freshCtx = await page.context().browser().newContext();
    const fresh = await freshCtx.newPage();
    const pageErrs = [];
    fresh.on("pageerror", e => pageErrs.push(e.message));
    await fresh.goto(page.url().split("#")[0] + "#" + link.split("#")[1]);
    await fresh.waitForFunction(() => typeof window.__solveChunk === "function", null, { timeout:20000 });
    facts.link = await fresh.evaluate(() => ({
      cls: DB.lastCls, level: DB.level, tables: DB.tables.join("."), tmax: DB.tmax, op: DB.op,
      ans: DB.ans, speed: DB.speed, hashLeft: location.hash,
      banner: !document.getElementById("joinMsg").hidden &&
              document.getElementById("joinMsg").textContent }));
    ok(facts.link.cls === "KTP-482", "the class link did not bring the class code");
    ok(facts.link.level === 5 && facts.link.tables === "4.9" && facts.link.tmax === 12 &&
       facts.link.op === "div" && facts.link.ans === 9.5 && facts.link.speed === 3,
       "the class link did not bring the teacher's settings: " + JSON.stringify(facts.link));
    ok(facts.link.hashLeft === "", "the class link stays in the address bar");
    ok(/4B & friends/.test(facts.link.banner || ""), "the child is not told which class they joined");
    // a link someone has tampered with cannot set nonsense
    await fresh.goto(page.url().split("#")[0] + "#c=KTP482&sp=99&op=boom&tb=0.77&lv=-3&an=0");
    await fresh.waitForFunction(() => typeof window.__solveChunk === "function", null, { timeout:20000 });
    facts.badLink = await fresh.evaluate(() => ({ speed:DB.speed, op:DB.op, tables:DB.tables.join("."),
                                                   level:DB.level, ans:DB.ans }));
    ok(facts.badLink.speed !== 99 && facts.badLink.op !== "boom" && facts.badLink.level >= 0 &&
       facts.badLink.ans >= 3, "a tampered class link set nonsense: " + JSON.stringify(facts.badLink));
    if(pageErrs.length) fails.push(...pageErrs.map(e => "link page error: " + e));
    await freshCtx.close();

    // ---- an old save from before version 3 still loads ----
    facts.oldSave = await ev(() => {
      localStorage.setItem("mdash.v4", JSON.stringify({ v25:1, v26:1,
        players:{ OLD:{ unlocked:2, best:10, runs:3, wins:0, shape:1, col:2, saved:null } },
        facts:{ "6x7":{ s:4, m:1, w:1 } }, hof:[] }));
      load();
      const p = DB.players.OLD;
      return { id: !!p.id, facts: typeof p.facts === "object", kept: p.unlocked === 2,
               teachers: Array.isArray(DB.teachers), oldFacts: DB.facts["6x7"].s === 4 };
    });
    for(const [k,v] of Object.entries(facts.oldSave)) ok(v, "old save: " + k + " did not come through");
    return facts;
  });
  if(errors.length) fails.push(...errors.map(e => "page error: " + e));
  report("accounts", fails, result);
})();
