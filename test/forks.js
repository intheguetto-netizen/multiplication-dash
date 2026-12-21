/* THE RULE THIS GUARDS: a child must never be able to pass a fork without
   doing the sum, now that a fork can also ask 56 ÷ 7 and a teacher can
   build their own sheet.

   For every sheet, multiplying and dividing, it draws thousands of forks
   with the game's own functions and checks:
   - the right answer is on exactly one lane, and the two wrong ones are
     different from it and from each other, whole and not negative;
   - the right answer sits on the top / middle / bottom lane about
     35 / 30 / 35 % of the time (LANE_ODDS), so always taking one lane
     pays no better than chance;
   - "take the smallest number", "the middle one" or "the biggest" pays
     no better than chance either;
   - a division never divides by 0 and always comes out whole;
   - the custom sheet holds only the tables the teacher ticked;
   - a run on the custom sheet stays on it, and finishing it opens no
     other sheet.                                                        */
const { withGame, report } = require("./_harness");

(async () => {
  const fails = [];
  const { result, errors } = await withGame(async page => page.evaluate(() => {
    const out = { cases:{} }, bad = [];
    const N = 6000;
    DB.tables = [3, 7, 12]; DB.tmax = 12;
    for(let lv = 0; lv < LEVELS.length; lv++){
      for(const op of ["mul", "div"]){
        const lane = [0,0,0], bySize = [0,0,0];
        for(let i=0;i<N;i++){
          const pr = nextProblem(poolOf(lv));
          let ans, o;
          if(op === "div"){
            const dv = asDivision(pr);
            if(!dv) continue;                      // 0 × 0 has no division: it is asked as a product
            if(dv.d === 0) bad.push("divided by 0");
            if(!Number.isInteger(dv.q) || dv.q * dv.d !== dv.n) bad.push("not whole: " + JSON.stringify(dv));
            ans = dv.q; o = makeDivOptions(dv.n, dv.d, dv.q);
          }else{ ans = pr.p; o = makeOptions(pr.a, pr.b); }
          const v = o.opts;
          if(v.filter(x => x === ans).length !== 1 || v[o.correct] !== ans)
            bad.push(op + " sheet " + lv + ": the answer is not on exactly one lane " + JSON.stringify(v));
          if(new Set(v).size !== 3) bad.push(op + " sheet " + lv + ": two lanes repeat " + JSON.stringify(v));
          if(v.some(x => !Number.isInteger(x) || x < 0)) bad.push(op + ": odd option " + JSON.stringify(v));
          if(LEVELS[lv].custom && ![pr.a, pr.b].some(x => DB.tables.includes(x)) )
            bad.push("custom sheet asked " + pr.a + "×" + pr.b);
          lane[o.correct]++;
          const sorted = v.slice().sort((a,b) => a-b);
          bySize[sorted.indexOf(ans)]++;
        }
        const tot = lane[0] + lane[1] + lane[2];
        const pc = a => a.map(x => Math.round(x/tot*1000)/10);
        out.cases["sheet" + lv + "-" + op] = { lanes:pc(lane), bySize:pc(bySize) };
        const L = pc(lane), S = pc(bySize);
        if(Math.abs(L[0]-35) > 3 || Math.abs(L[1]-30) > 3 || Math.abs(L[2]-35) > 3)
          bad.push(op + " sheet " + lv + ": lanes " + L.join("/") + " drift from 35/30/35");
        // every size position must stay near a third: no "always the biggest"
        if(S.some(x => x > 42)) bad.push(op + " sheet " + lv + ": by size " + S.join("/") + " — one position pays");
      }
    }
    // the custom sheet: only the ticked tables, up to the chosen number
    const cp = poolOf(CUSTOM);
    out.customPool = cp.length;
    if(cp.some(([a,b]) => !DB.tables.includes(a) || b < 1 || b > 12)) bad.push("custom pool has other facts");
    if(cp.length !== 3*12) bad.push("custom pool size " + cp.length);
    // a run on it stays on it, and winning it opens nothing
    DB.level = CUSTOM;
    if(stageLevel(1) !== CUSTOM || stageLevel(5) !== CUSTOM) bad.push("the stages move off the custom sheet");
    DB.level = 0;
    if(stageLevel(3) !== 2) bad.push("the stages no longer climb the fixed sheets");
    if(stageLevel(9) !== NSHEET-1) bad.push("the stages climb past the last fixed sheet onto the custom one");
    const q = prof(); q.unlocked = 0; DB.level = CUSTOM;
    G.score = 0; G.right = 0; G.wrong = 0;
    try{ winRun(); }catch(e){}
    G.mode = "menu"; musicStop();
    if((prof().unlocked|0) !== 0) bad.push("finishing the custom sheet opened another sheet");
    // the question on screen
    if(qHTML({ op:"div", x:56, y:7 }, true) !== "56 &divide; 7") bad.push("division question reads wrong");
    if(qHTML({ op:"mul", x:7, y:8 }, true) !== "7 &times; 8") bad.push("multiplication question reads wrong");
    out.bad = [...new Set(bad)].slice(0, 20);
    return out;
  }));
  if(result.bad.length) fails.push(...result.bad);
  if(errors.length) fails.push(...errors.map(e => "page error: " + e));
  delete result.bad;
  report("forks", fails, result);
})();
