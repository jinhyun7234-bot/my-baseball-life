
/* ===================== 투타겸업 (테스트 빌드 · 실제 사이트 미적용) =====================
   · 선수 만들기에서 '투타겸업' 선택 → 투수는 선발로 시작, 타자 포지션은 포수~지명타자 전부
   · 시즌: 같은 달에 타격·투구 둘 다 시뮬 (선발이면 6일 로테이션 → 시즌 선발 20~24번, 체력이 아주 높고 피로가 낮은 달은 5일 간격(시즌 환산 29번), 등판 전후 휴식으로 타석 경기 4/6~5/6 · 등판일은 지명타자로 타석 · 체력 곡선)
   · 훈련: 묶음 훈련 9개에서 메인 1 + 서브 1 (웨이트=파워·구속, 러닝=체력·주력, 롱토스=어깨·구속 …, 변화구는 따로)
   · 선발 성적이 나쁘면 불펜/마무리로 (통보 이벤트) · 다시 좋아지면 선발 복귀
   · 큰 경기(가을야구·국제대회): 선발 차례면 선발 + 지명타자로 타석까지 (오타니 룰, KBO도 적용) */
POS.DH = POS.DH || '지명타자';
function twCtx(side, fn) {
  if (!(typeof ME !== 'undefined' && ME && ME.tw)) return fn();
  const t0 = TWP, p0 = ME.pos;
  TWP = side ? 1 : 0;
  ME.pos = side ? (ME.ppos || 'SP') : (ME.bpos || ME.pos);
  try { return fn(); } finally { TWP = t0; ME.pos = p0; }
}
function twB(fn) { return (typeof ME !== 'undefined' && ME && ME.tw && (TWP === 1 || ME.pos !== ME.bpos)) ? twCtx(0, fn) : fn(); }
/* 투타겸업 훈련: 묶음 훈련 9개 (메인 1 + 서브 1) — 모든 능력치가 어딘가에 들어가게, 실제 훈련처럼 짝지음
   배팅(컨택·동체시력) · 수비(수비범위·타구처리) · 영상 분석(선구안·볼배합) · 웨이트(파워·구속) · 러닝(체력·주력)
   불펜 투구(구위·제구) · 롱토스(어깨·구속) · 변화구(따로) · 휴식 */
const TWDRILL = {
  bat: { n: '배팅 훈련', ic: '🏏', w: { con: .6, vis: .4 } },
  def: { n: '수비 훈련', ic: '🧤', w: { rng: .5, fld: .5 } },
  video: { n: '영상 분석', ic: '📺', w: { eye: .5, pcl: .5 }, men: 1 },
  wt: { n: '웨이트', ic: '🏋️', w: { pow: .55, velo: .45 } },
  run: { n: '러닝', ic: '👟', w: { sta: .5, spd: .5 } },
  pen: { n: '불펜 투구', ic: '⚾', w: { stf: .5, ctl: .5 } },
  long: { n: '롱토스', ic: '💪', w: { arm: .5, velo: .5 } }
};
function twMenus() {
  const o = {};
  for (const k in TWDRILL) o[k] = { ...TWDRILL[k], w: { ...TWDRILL[k].w } };
  o.brk = MENU_P.brk; o.rest = MENU_B.rest || MENU_P.rest;
  return o;
}
function twTset(p, v, s) {
  p.sub2 = null;
  /* 11/30 유저: 서브를 메인으로 누르면 서브가 비어 메인만 남던 것 — 메인 1개·서브 1개 항상 유지 (자리 맞바꿈) */
  if (s === 'main') { if (p.main === v) return; const om = p.main, sw = p.sub === v; p.main = v; if (sw) { p.sub = om; try { toast('메인·서브 훈련을 맞바꿨어요'); } catch (e) {} } return; }
  if (p.main === v) { if (p.sub && p.sub !== v) { const o = p.sub; p.sub = v; p.main = o; try { toast('메인·서브 훈련을 맞바꿨어요'); } catch (e) {} } else { try { toast('메인으로 할 다른 훈련을 먼저 골라 주세요'); } catch (e) {} } return; }
  if (p.sub !== v) p.sub = v;
}

/* ---- 선수 만들기 ---- */
{
  const _bmTW = buildMe;
  buildMe = function (cr) {
    if (!cr || cr.type !== 'T') return _bmTW.apply(this, arguments);
    const al = cr.al858 || {}, alB = {}, alP = {};
    for (const k in al) { if (PIT.includes(k)) alP[k] = al[k]; else alB[k] = al[k]; }
    const bpos = cr.pos === 'DH' ? '1B' : (cr.pos === 'SP' || cr.pos === 'RP' ? 'SS' : cr.pos);
    const crB = { ...cr, type: 'B', pos: bpos, al858: alB }, crP = { ...cr, type: 'P', pos: 'SP', al858: alP, alloc: {} };
    const keep = typeof ME !== 'undefined' ? ME : null;
    const b = _bmTW.call(this, crB), p = _bmTW.call(this, crP);
    ME = keep;
    for (const k of PIT) b.r[k] = p.r[k];
    b.pt = { ...p.pt };
    for (const k in p.ceil) if (!(k in b.ceil)) b.ceil[k] = p.ceil[k];
    /* 밸런스: 시작 능력치 보정 (TWK.start) */
    const add = TWK.start || 0;
    if (add) { for (const k of [...BAT, ...PIT]) b.r[k] = cl(b.r[k] + add, 20, k === 'velo' ? 52 : 60); }
    /* v874: 투수도 하는 선수라 시작할 때 어깨(arm)만 조금 강하게 (11/29 유저) — 투수 능력치는 그대로 */
    if ('arm' in b.r) b.r.arm = cl(b.r.arm + 5, 20, 62);
    if (p.slot) b.slot = p.slot; /* 12/1 유저: 이도류도 투구폼(오버·스리쿼터·사이드암·언더) */
    b.tw = true; b.type = 'B'; b.bpos = bpos; b.pos = bpos; b.ppos = 'SP'; b.dh0 = cr.pos === 'DH';
    try { cr.al858 = { ...crB.al858, ...crP.al858 }; } catch (e) {}
    return b;
  };
}
/* 6일 로테이션 · 체력 곡선 (체력 표시값 기준: 60 → 0.08 · 70 → 0.3 · 75 → 0.5 · 82 → 0.76 · 90 → 0.92)
   · 시즌 선발 20 ~ 24번 · 타석 경기는 등판 전후 휴식으로 4/6 ~ 체력 좋으면 5/6 · 구단 이닝 관리 기준 약 141 ~ 189이닝 (가운데 165) */
function twStaS() { try { return twCtx(1, () => sg((DV(E('sta')) - 73) / 6)); } /* 11/30 유저: 체력 기준 살짝↓ (75→73) */ catch (e) { return .5; } }
/* 체력이 아주 높으면 5일 간격도 가능: 체력 표시값 88 → 0.17 · 92 → 0.5 · 95 → 0.77 · 98 → 0.96 */
function twSta5() { try { return twCtx(1, () => sg((DV(E('sta')) - 87) / 2.5)); /* 11/30 유저: 5일 간격 조건 완화 (92→89→87) */ } catch (e) { return 0; } }
/* 피로 관리: 피로 45 → 0.84 · 55 → 0.5 · 65 → 0.16 (피로가 쌓이면 5일 간격은 안 씀) */
function twFatOK() { try { return sg((55 - (ME.fat || 0)) / 6); } catch (e) { return .5; } }
function tw5on() { try { return !!(S && S._tw5 && S._tw5.y === S.y && S._tw5.on); } catch (e) { return false; } }
function twBatFrac() { return .64 + .28 * twStaS(); } /* 11/30 유저: 체력 좋을수록 타석 더 (예전 .67~.83 → .64~.92, 곡선) */
function twIPcap() { return 165 + 30 * (2 * twStaS() - 1) + 25 * twSta5(); }
function twStarts(lvk, g) {
  const tot = Object.values(GM[lvk] || {}).reduce((a, b) => a + b, 0) || 144, s = twStaS();
  if (!S._twSF || S._twSF.y !== S.y) S._twSF = { y: S.y, off: R() * .6, tgt: 0 };
  /* 이번 달 로테이션: 체력이 아주 높고 피로가 낮으면 5일 간격 (시즌 환산 약 29번), 아니면 6일 간격 (20 ~ 24번) */
  const on5 = R() < twSta5() * twFatOK();
  S._tw5 = { y: S.y, m: S.m, on: on5 };
  if (on5 && !S._tw5y) S._tw5y = 0;
  if (on5 && S._tw5y !== S.y) { S._tw5y = S.y; try { news(`${S.y}년 ${S.m}월 구단, 등판 간격을 5일로 줄임 (체력 관리 중).`); } catch (e) {} }
  const pace = on5 ? 29 : 20 + 6 * s; /* 11/30 유저: 체력 좋을수록 등판도 조금 더 잦게 (6일 간격 20~24 → 20~26번) */
  const pp = blankP(); (S.rows || []).filter(r => r.y === S.y && ONE_LV(r.lv)).forEach(r => addTo(pp, r.p));
  if (S._twSF.gs0 == null) S._twSF.gs0 = pp.GS || 0;
  /* 시즌 누적 목표(달마다 그 달 간격으로 쌓음)에서 지금까지 선발한 만큼 빼기 */
  S._twSF.tgt += pace * g / tot;
  const done = (pp.GS || 0) - S._twSF.gs0;
  let n = Math.max(0, Math.min(Math.ceil(g / (on5 ? 4.6 : 5.4)), Math.floor(S._twSF.tgt + S._twSF.off) - done));
  /* 피로가 많이 쌓였으면 한 번씩 건너뜀 (피로 80 → 50%) */
  let n2 = 0; for (let i = 0; i < n; i++) if (R() >= sg(((ME.fat || 0) - 80) / 4)) n2++;
  n = n2;
  /* 이닝 관리: 이번 달 등판을 더하면 기준을 넘는지 (곡선) */
  const ip0 = pp.outs / 3, ipps = pp.GS >= 3 ? ip0 / pp.GS : 6, cap = twIPcap();
  let k = 0; for (let i = 0; i < n; i++) { if (R() < sg((cap - (ip0 + (k + 1) * ipps) + ipps * .5) / 5)) k++; else break; }
  /* 시즌 최대: 6일 간격만 썼으면 24번, 5일 간격을 쓴 해는 29번 */
  const mx = S._tw5y === S.y ? 29 : 24;
  k = Math.min(k, Math.max(0, mx - done)); S._twSF.edge = done + k >= mx ? 2 : done + k >= mx - 1 ? 1 : 0;
  return k;
}
const TWK = { start: 2, batG: 5 / 6, spG: 5 / 6, fatP: .85, fatTW: 1.05, /* 11/30 유저: 투구 피로 일반 투수와 비슷하게 (1.4→1.2→1.05, 타격도 하니까 아주 조금만 더) */ /* 11/30 피로 살짝 더↓ */ /* v874→11/30: 피로 살짝↓ (시뮬: 이도류 피로 경고 커리어당 8번 vs 단일 4.5번) — 예전 fatP 1.0 · fatTW 2.2 → .92·1.8 → .88·1.55 */ sub2Fat: 0, ageP: 0.055, grow: 1.34 }; /* 11/30: 유저 — 임의 보정은 아주 조금만 (1.28→1.30) */
{
  const _ncTW = newCareer;
  newCareer = function (cr) {
    const r = _ncTW.apply(this, arguments);
    try {
      if (ME && ME.tw) {
        S.plan.alloc = { ...DEF_B }; S.plan.main = 'bat'; S.plan.sub = 'wt'; S.plan.sub2 = null; S.plan.pitch = (BRK_P().filter(k => ME.pt && ME.pt[k] > 0).sort((x, y) => ME.pt[x] - ME.pt[y])[0]) || 'SL'; /* 11/30 유저: 변화구 훈련은 처음부터 이미 가진 구종으로 */
        if (ME.dh0) S.dhConv = 1900;
        S.rival.pos = '투타겸업';
        ensurePlan();
      }
    } catch (e) {}
    return r;
  };
}
/* 선수 만들기 화면: 지명타자 칩 + 투타겸업 버튼 위치 정리는 vCreate 소스에서 처리 */

/* ---- 훈련: 교차 성장 (어깨→구속 등) ---- */
const TWX = {}; /* 묶음 훈련(웨이트=파워·구속, 롱토스=어깨·구속, 러닝=체력·주력)이 교차 성장을 대신함 */
{
  const _grTW = grow;
  grow = function (k, amt) {
    /* 투타겸업은 키울 능력치가 두 배라 훈련 성장에 배율 (TWK.grow) */
    if (ME && ME.tw && TRN853 != null && amt > 0 && TWK.grow) arguments[1] = amt = amt * TWK.grow * (1 + knot(age(), [23, 24], [.2, 0])); /* 11/30 유저: 이도류는 고교~23살 훈련 효율 20% 더 (11/30 밤 30→20) (24살에 곡선으로 줄어듦) */
    const r = _grTW.apply(this, arguments);
    try {
      if (ME && ME.tw && TRN853 === k && TWX[k] && amt > 0) {
        const t0 = TRN853; TRN853 = null;
        for (const [k2, f] of TWX[k]) _grTW.call(this, k2, amt * f);
        TRN853 = t0;
      }
    } catch (e) {}
    return r;
  };
}
{
  const _tmTW = trainMonth;
  trainMonth = function (rep) {
    const r = _tmTW.apply(this, arguments);
    try { if (ME && ME.tw && !ME.inj && typeof r === 'number' && S.plan.sub2 && S.plan.sub2 !== 'rest') return r + TWK.sub2Fat; } catch (e) {}
    return r;
  };
}

/* ---- 시즌: 한 달에 타격 + 투구 ---- */
function twSPok() { return ME.ppos === 'SP'; }
{
  const _pmTW = playMonth;
  playMonth = function (role) {
    if (!(ME && ME.tw) || TWP === 1) return _pmTW.apply(this, arguments);
    if (['off', 'inj', 'army', 'pre'].includes(role)) return _pmTW.apply(this, arguments);
    let pr = null;
    try { pr = twCtx(1, () => decideRole()); } catch (e) { pr = null; }
    const ONEr = r => ONE.includes(r);
    let bRole = role;
    if (pr && ['off', 'inj', 'army', 'pre'].includes(pr)) pr = null;
    if (pr && ONEr(pr) && role === 'fB') bRole = 'bench';      /* 투수로 1군 → 타석은 1군에서 */
    const fPonly = pr === 'fP' && ONEr(role);                 /* 타자로 1군인데 투수는 2군감 → 등판 없음 */
    /* 결과 반영: 올해 1군 선발 평균자책이 높으면 곡선 확률로 선발에서 밀림 */
    try {
      if (pr === 'SP' && S.stage === 'pro') {
        const pp = blankP(); (S.rows || []).filter(r => r.y === S.y && ONE_LV(r.lv)).forEach(r => addTo(pp, r.p));
        if (pp.outs >= 120 && R() < sg((eraN(pp) - 5.2) / 0.6)) pr = 'MR';
      }
    } catch (e) {}
    /* 보직 변경 (선발 → 불펜) / 선발 복귀 */
    try { twRoleWatch(pr); } catch (e) {}
    /* 현실성: 선발 차례가 아닌데 1군 불펜으로 막 쓰지 않음 — 필승조(마무리·셋업)만 등판, 추격조는 가끔 */
    if (fPonly && S.twMopY === S.y && R() < .45) pr = 'MR'; /* 면담에서 '불펜이라도' 요청이 받아들여진 해: 점수 차 큰 경기에 가끔 */
    else if (fPonly) pr = null;
    /* 11/30 유저: 투수를 안 던지는데 이유를 모르던 것 — 1군 타자인데 투수는 퓨처스감이라 등판이 없으면, 시즌에 한 번 코칭스태프 면담으로 알려 줌 (프로 3년 차까지는 꼭, 이후엔 곡선 확률) */
    try {
      if (S.stage === 'pro' && fPonly && !pr) {
        const k = 'np' + S.y; S._twNP = S._twNP && S._twNP.k === k ? S._twNP : { k, n: 0 }; S._twNP.n++;
        const yrs = new Set(S.rows.filter(r => PRO.includes(r.lv)).map(r => r.y)).size;
        if (S._twNP.n >= 2 && S.twNPevY !== S.y && S.twMidEvY !== S.y && S.phase === 1 && S.m >= 5 && !S.queue.some(q => q && /보직|면담|한 시즌만|쉬어 갈까/.test(String(q.title || ''))) && R() < (yrs <= 3 ? 1 : .6)) {
          S.twNPevY = S.y; S.twMidEvY = S.y;
          const pv = Math.round(twCtx(1, () => ovrE())), need = Math.round((LV[S.pro.league] || 51) - 2);
          S.queue.push({ title: '투수 보직 면담', text: `요즘 마운드에 오르지 못하고 있다. 투수 코치가 불렀다.\n"타석에선 1군 선수지만, 투수로는 아직 1군에서 던질 정도가 아니라는 게 코칭스태프 판단이야. 투수 종합 ${pv}, 1군 기준은 ${need} 정도로 보고 있어. 그때까지는 1군에선 타자로만 쓴다."`, ch: [
            { t: '투수 훈련을 더 늘리겠다', s: '구위·제구 조금↑ · 피로↑', fx: { stat: { stf: 1, ctl: 1 }, fat: 5 }, r: '불펜 피칭 시간을 늘렸다. 코치는 "그 각오면 금방 올라온다"고 했다.' },
            { t: '불펜이라도 1군에서 던지고 싶다고 말한다', s: '감독 신뢰 조금↓ · 가끔 점수 차 큰 경기 등판', fx: { coach: -2 }, act: 'twMop' },
            { t: '올해는 타자에 집중하겠다', s: '피로↓ · 타격에 집중 · 투수는 내년에 다시', act: 'twSolo', arg: { side: 'B', k: 'np' } }] });
        }
      }
    } catch (e) {}
    if (pr && ['CL', 'SU', 'MR'].includes(pr)) { if (ME.ppos === 'SP') { if (pr === 'MR' && R() < .55) pr = null; } /* 11/30 유저: 선발에서 밀린 달에도 가끔 불펜 등판 (예전엔 0이닝) */ else if (pr === 'MR' && R() < .7) pr = null; }
    /* 구단 이닝 관리는 아래 투구 쪽에서 (체력 곡선) */
    const spMonth = pr && (pr === 'SP' || pr === 'ace' || pr === 'hsP' || ((pr === 'fP' || S.stage === 'mil') && ME.ppos === 'SP'));
    /* 타격: 선발 로테이션이면 등판 전후 휴식으로 경기 수 ×5/6 */
    const lvkB = lvOf(bRole), g0 = (GM[lvkB] || {})[S.m];
    /* 12/1 시뮬: '투수만' 시즌에 타석 경기 수를 0으로 만든 게 투구 쪽(같은 리그 GM)까지 0으로 만들어 시즌 기록이 통째로 없던 것 → 타석 호출 동안만 0 */
    const noBat = S.twSolo && S.twSolo.y === S.y && S.twSolo.side === 'P';
    if (noBat && g0 != null) GM[lvkB][S.m] = 0;
    else if (spMonth && g0) GM[lvkB][S.m] = Math.max(1, Math.round(g0 * twBatFrac()));
    let gB;
    try { gB = _pmTW.call(this, bRole); } finally { if (g0 != null) GM[lvkB][S.m] = g0; }
    /* 투구 */
    S._twPG = null;
    if (pr) {
      try {
        twCtx(1, () => {
          const lvkP = lvOf(pr), h0 = (GM[lvkP] || {})[S.m];
          if (spMonth && h0) {
            if (pr === 'SP' && S.stage === 'pro' && ONE_LV(lvkP)) {
              const n = twStarts(lvkP, h0);
              if (n <= 0) { GM[lvkP][S.m] = h0; throw 'skip'; }
              GM[lvkP][S.m] = n * 5.2 - (S._twSF && S._twSF.edge === 2 ? 2.6 : S._twSF && S._twSF.edge ? 1.3 : 0.2);
            } else GM[lvkP][S.m] = Math.max(1, Math.round(h0 * TWK.spG));
          }
          try { S._twPG = _pmTW.call(this, pr); } finally { if (h0 != null) GM[lvkP][S.m] = h0; }
        });
      } catch (e) { S._twPG = null; if (e === 'skip') pr = null; }
      S._twPR = pr;
    } else S._twPR = null;
    return gB;
  };
}
{
  const _msTW = monthStep;
  monthStep = function (rep) {
    if (!(ME && ME.tw)) return _msTW.apply(this, arguments);
    S._twPG = null;
    const r = _msTW.apply(this, arguments);
    try {
      const g = S._twPG; S._twPG = null;
      if (g && g.m) {
        const key = g.lvk + 'P';
        if (!rep.games[key]) rep.games[key] = { kind: 'P', lvk: g.lvk, m: blankP() };
        addTo(rep.games[key].m, g.m);
        if (S._twPR && !rep.roles.includes(S._twPR)) rep.roles.push(S._twPR);
        /* 피로: 투구 부담 추가 */
        const durF = cl(1 - (ME.hid.dur - 50) / 150, .7, 1.25);
        const load = (((g.pc || 0) * .035 + (g.apps || 0) * .6) * TWK.fatP + TWK.fatTW) * (ME.bpos === 'C' && !ME.dh0 ? .88 : 1); /* 포수 겸업은 조금 더 덜어 줌 */
        ME.fat = cl(ME.fat + load * durF * (typeof fatMul === 'function' ? fatMul() : 1) * .45 * (sk('tw_body') ? .8 : 1) * (sk('iron') ? .73 : 1), 0, 100);
        /* 감독 신뢰·인기: 투구 성적 반영 (타격과 나눠서) */
        const ps = twCtx(1, () => perfScore(g));
        S.rel.coach = cl(S.rel.coach + ps * .6, 0, 100);
        S.rel.fame = cl(S.rel.fame + Math.max(0, ps) * ({ hs: .3, univ: .25, fut: .15, KBO: .6, NPB: .7, MLB: .9 }[g.lvk] || 0), 0, 100);
        /* 반기 누적 (투타 결산 기사용) */
        const pk = S.y + ':' + S.phase;
        if (!S._twPh || S._twPh.k !== pk) S._twPh = { k: pk, m: blankP(), lvk: g.lvk };
        addTo(S._twPh.m, g.m); S._twPh.lvk = g.lvk;
      }
    } catch (e) {}
    return r;
  };
}
/* 선발 → 불펜 통보 · 선발 복귀 */
function twRoleWatch(pr) {
  if (!ME.tw || S.stage !== 'pro' || !S.pro || S.pro.dev) return;
  /* v874: 2군·트리플A행 통보가 같이 뜨면 불펜 전환 통보는 X (2군 가는데 '불펜 보낸다'가 같이 뜨던 것) · 2군 투수(fP)는 불펜 전환이 아니라 강등이라 카운트 X */
  const demQ = S.queue.some(q => q && /2군행 통보|트리플A행 통보|마이너행/.test(String(q.title || ''))) || ['fB', 'fP'].includes(S.role);
  if (demQ) return;
  /* 11/30 유저: 선발로 뛴 기록이 거의 없는데 '최근 선발 등판이 계속 흔들렸다' 통보가 뜨던 것 — 올 시즌 1군 선발 3경기 이상 + 평균자책 4.8 이상일 때만 */
  let shaky = false; try { const yp = yearTot(S.y, [S.pro.league]).p; shaky = (yp.GS || 0) >= 3 && (yp.outs || 0) > 0 && yp.R * 27 / yp.outs >= 4.8; } catch (e) {}
  if (ME.ppos === 'SP' && pr && ['CL', 'SU', 'MR'].includes(pr) && shaky) {
    S.twBad = (S.twBad || 0) + 1;
    if (S.twBad >= 3 && (S.twDecl || 0) >= 2 && S.twDemY !== S.y) {
      S.twDemY = S.y; S.twBad = 0; ME.ppos = 'RP';
      news(`${S.y}년 ${S.m}월 불펜 전환 (구단 결정).`);
      try { article(`${ME.name}, 결국 불펜행… 구단 "타격은 그대로, 마운드는 짧게"`, `${S.coach || '감독'}은 ${jo(ME.name, '을', '를')} 불펜으로 돌리기로 했다. 타석에는 지금처럼 매일 선다.`, 'mix', { tw: 1 }); } catch (e) {}
      return;
    }
    if (S.twBad >= 2 && S.twDemY !== S.y && S.twMidEvY !== S.y && S.phase === 1 && S.m >= 5 && !S.queue.some(q => q && /보직|한 시즌만|쉬어 갈까/.test(String(q.title || ''))) && (!S.twKeepY || S.y > S.twKeepY) && S.queue.length < 3) { /* 11/30 유저: 보직 관련 이벤트는 한 번에 하나만 */
      S.twDemY = S.y; S.twBad = 0; S.twMidEvY = S.y;
      S.queue.push({ title: '보직 변경 통보', text: `최근 선발 등판이 계속 흔들렸다.\n${S.coach || '감독'}이 불펜 전환을 통보했다. 타격은 지금처럼 계속한다.`, ch: [
        { t: '받아들인다', s: '팀 분위기 유지 · 선발 기회 줄어듦', act: 'twDem', arg: { c: 0 } },
        { t: '선발 자리를 지키겠다고 말한다', s: '선발 유지 · 감독 신뢰↓', act: 'twDem', arg: { c: 1 } },
        { t: '이번 시즌은 타자만 하겠다', s: '피로↓ · 타격에 집중 · 선발 경쟁은 내년에 다시', act: 'twSolo', arg: { side: 'B', k: 'dem' } },
        { t: '투수를 내려놓고 타자에 전념한다', s: '타격 훈련 효율↑ · 투수 커리어 끝', act: 'twDem', arg: { c: 2 } }] });
    }
  } else if (ME.ppos === 'SP') S.twBad = 0;
  if (ME.ppos === 'RP') {
    const sp = twCtx(1, () => { const p0 = ME.pos; ME.pos = 'SP'; try { return decideRole(); } finally { ME.pos = p0; } });
    if (sp === 'SP') { S.twUp = (S.twUp || 0) + 1; if (S.twUp >= 3) { S.twUp = 0; ME.ppos = 'SP'; news(`${S.y}년 ${S.m}월 선발 로테이션 복귀.`); try { article(`${ME.name}, 다시 선발로… 투타겸업 완전체 복귀`, `${jo(ME.name, '이', '가')} 불펜에서 구위를 되찾고 선발 로테이션에 돌아왔다.`, 'hype', { tw: 1 }); } catch (e) {} } }
    else S.twUp = 0;
  }
}
ACT.twDem = function (a) {
  const c = a && a.c;
  if (c === 0) { ME.ppos = 'RP'; S.rel.chem = cl(S.rel.chem + 2, 0, 100); return '불펜으로 간다. 타석에는 지금처럼 매일 선다.'; }
  if (c === 1) { S.twKeepY = S.y + 1; S.twDecl = (S.twDecl || 0) + 1; S.rel.coach = cl(S.rel.coach - 6, 0, 100); ME.fat = cl(ME.fat + 3, 0, 100); return '"한 번만 더 기회를 주세요." 감독은 고개를 끄덕였지만 표정은 굳었다.'; }
  ME.tw = false; ME.twEnd = S.y; ME.pos = ME.bpos || ME.pos; S.plan.sub2 = null;
  const M = menus(); if (!M[S.plan.main]) S.plan.main = 'con'; if (S.plan.sub && !M[S.plan.sub]) S.plan.sub = 'pow';
  ensurePlan();
  ME.hid.we = cl(ME.hid.we + 2, 20, 80);
  try { article(`${ME.name}, 투수 내려놓는다… "이제 타자로만 승부"`, `${jo(ME.name, '은', '는')} 투타겸업을 접고 타격에 전념하기로 했다.`, 'mix', { tw: 2 }); } catch (e) {}
  return '글러브를 내려놓았다. 이제 방망이 하나로 승부한다.';
};

/* ---- 큰 경기(가을야구·국제대회) ---- */
{
  const _fgTW = followGame;
  followGame = function (o) {
    if (!(ME && ME.tw) || !o || TWP === 1 || o.quiet || ME.inj) return _fgTW.apply(this, arguments);
    const key = (o.intl ? 'i' : 'p') + S.y;
    if (!S._twPs || S._twPs.k !== key) S._twPs = { k: key, n: 0 };
    const n = S._twPs.n++;
    /* 12/1 유저: "정규시즌엔 타자만 하다가 아시안게임 가서 투수 하는 건 사실상 불가능" — 국제대회도 그해 1군에서 실제로 맡은 쪽으로만 뽑힘
       (예전엔 국제대회면 무조건 선발 차례가 돌아옴) · 그해 1군 선발 5번+ → 선발 로테이션 / 그해 1군 타석 100+ 없고 등판만 했으면 → 투수로만 (타석 X) */
    const yb = blankB(), yp = blankP(); try { (S.rows || []).filter(r => r.y === S.y && ONE_LV(r.lv)).forEach(r => { addTo(yb, r.b); addTo(yp, r.p); }); } catch (e) {}
    const proSP = S.stage !== 'pro' || yp.GS >= 5;
    const pOnly = !!o.intl && S.stage === 'pro' && yb.PA < 100 && yp.outs >= 60;
    if (pOnly) { const self = this; return twCtx(1, () => _fgTW.call(self, { ...o, role: o.role === 'none' ? 'none' : (ME.ppos === 'SP' && yp.GS >= 5 ? (n % 5 === 0 ? 'SP' : 'none') : 'CL') })); }
    /* 12/1 유저: "선발 안 뛴다고 했는데 가을야구에선 또 선발" · "기록이 안 좋은데도 가을 2선발" → 가을 선발은 시즌 끝날 때 실제 선발 로테이션에 있던 경우만 + 정규시즌 성적순 자리
       · 올해 '타자만'(시즌 전이든 시즌 중이든)이면 가을에도 등판 X · 불펜으로 내려간 해면 선발 X
       · 가을은 4선발 체제: 평균자책(+ 약간의 흔들림) 3.0 이하 1선발 · 3.7 2선발 · 4.4 3선발 · 5.0 4선발 · 그보다 나쁘면 가을 선발 X */
    let slot = 1;
    if (!o.intl && S.stage === 'pro') {
      const soloB = S.twSolo && S.twSolo.y === S.y && S.twSolo.side === 'B';
      if (soloB || S.twDemY === S.y) slot = 0;
      else if (yp.outs >= 60) { if (!S._twPsSlot || S._twPsSlot.y !== S.y) { const e = yp.R * 27 / yp.outs + rn(0, .25); S._twPsSlot = { y: S.y, s: e <= 3.0 ? 1 : e <= 3.7 ? 2 : e <= 4.4 ? 3 : e <= 5.0 ? 4 : 0 }; } slot = S._twPsSlot.s; }
      else slot = 0;
    }
    const start = ME.ppos === 'SP' && proSP && slot > 0 && (o.intl || S.stage !== 'pro' ? n % 5 === 0 : n % 4 === slot - 1);
    const dhPos = () => (S.dhConv && S.y >= S.dhConv) || ME.dh0;
    const bLab = () => dhPos() ? '지명타자' : (POS[ME.bpos] || '');
    if (!start) {
      const g0 = _fgTW.apply(this, arguments);
      try {
        if (g0 && g0.ev && dhPos()) {
          const pn = POS[ME.bpos];
          g0.ev = g0.ev.filter(e => !/\bme\b/.test(e.c || '') || !/\bdef\b/.test(e.c || ''));
          g0.ev.forEach(e => { if (e.t && pn) e.t = e.t.replace(new RegExp('(\\d번) ' + pn), '$1 지명타자'); });
          g0.dh = 1;
        }
      } catch (e) {}
      return g0;
    }
    const o2 = { ...o, role: S.stage === 'hs' ? 'ace' : 'SP' };
    const self = this;
    const id0 = S.artId;
    const g = twCtx(1, () => { S._TWG = 1; try { return _fgTW.call(self, o2); } finally { S._TWG = 0; } });
    try {
      if (g && g.ev && g.ev[0] && typeof g.ev[0].t === 'string') g.ev[0].t = g.ev[0].t.replace(/선발 투수 (\S+)/, `선발투수 겸 ${S.order || 4}번 지명타자 $1`);
      if (g && g.twg && S.artId !== id0 && S.arts[0] && g.myLine) {
        const mp = g.mp || {}, mb = g.mb || {}, rr = (String(g.myLine).match(/(\d+)실점/) || [])[1], cp = `${ip(mp.outs || 0).replace(/\.0$/, '')}이닝 ${rr != null ? rr : (mp.R || 0)}실점 · 타석 ${mb.H || 0}안타${mb.HR ? ` ${mb.HR}홈런` : ''}`;
        S.arts[0].head = S.arts[0].head.split(g.myLine).join(cp);
        /* 12/1 시뮬: 원래 줄(피안타·볼넷 등)이 달라 겹침 검사를 통과한 제목이 짧은 이도류 줄로 바뀌면서 같은 가을에 "'○이닝 ○실점 · 타석 ○안타' ○○, 고개 숙였다"가 두 번 → 바꾼 뒤에 다시 검사 */
        const A0 = S.arts[0], nz = h => String(h).replace(/\d+/g, '#'), t = String(o.title || '').trim(), n = ME.name;
        if (S.arts.some(z => z && z !== A0 && z.y === A0.y && z.ph === A0.ph && nz(z.head) === nz(A0.head))) {
          const L = /고개 숙였다$/.test(A0.head) ? [`${n}, ${t}서 또 흔들렸다… ${cp}`, `${t}, ${n}에겐 길었던 밤… ${cp}`, `또 아쉬운 가을 하루… ${n} ${cp}`]
            : /지배했다$/.test(A0.head) ? [`${n}, ${t}도 접수했다… ${cp}`, `또 ${n}… ${t} 투타 지배`] : /원맨쇼/.test(A0.head) ? [`${n} 또 원맨쇼… ${t} ${cp}`] : [];
          const L2 = L.filter(h => !S.arts.some(z => z && z.y === A0.y && nz(z.head) === nz(h))); if (L2.length) A0.head = pick(L2);
        }
      }
    } catch (e) {}
    return g;
  };
}
function ONE_LV(lv) { return lv === 'KBO' || lv === 'MLB' || lv === 'NPB'; }

/* ---- 기록 줄 ---- */
{
  const _lfTW = lineFor;
  lineFor = function (rows) {
    if (!(ME && ME.tw)) return _lfTW.apply(this, arguments);
    try {
      const b = blankB(), p = blankP(); let w = 0;
      rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); w += rowWAR(r); });
      const bl = `${b.G}경기 ${avg(b)} · ${b.HR}홈런 ${b.RBI}타점 · OPS ${ops(b)}`;
      const pl = p.outs ? ` / ${p.W}승 ${p.L}패${p.SV ? ` ${p.SV}세이브` : ''} · ${ip(p.outs)}이닝 · ERA ${era(p)} · ${p.K}K` : '';
      return `${bl}${pl} · WAR ${w.toFixed(1)}`;
    } catch (e) { return _lfTW.apply(this, arguments); }
  };
}

/* ---- 투타 결산 기사 + 상황별 댓글 ---- */
const TWCM = {
  both: [
    ['만화 찢고 나왔냐 던지고 치고 다 된다', ['만화에서도 이러면 개연성 없다고 욕먹음']],
    ['이 정도면 야구를 혼자 하는 거다 ㅋㅋ', ['수비만 남들이 해 줌 ㅋㅋ']],
    ['게임에서 이렇게 키우면 사기캐라고 욕먹는다', ['밸런스 패치 시급']],
    ['둘 중 하나만 해도 국대급인데 둘 다 하네', ['이게 되는 사람이 있구나']],
    ['북 치고 장구 치고 혼자 다 하네', ['꽹과리도 칠 듯']],
    ['투타겸업 그만하라던 사람들 다 어디 갔냐', ['조용히 사라짐 ㅋㅋ']],
    ['감독은 라인업에 이름 두 번 써야 되냐 ㅋㅋ', ['선발 투수 겸 4번 타자']],
    ['투구 다음 날 타석 서는 거 보면 체력이 괴물이다', ['몸 관리 비결 좀 알려 줘라']],
    ['이건 숫자가 말이 안 된다 진짜 실화냐', ['기록실 오류인 줄 알았다']]],
  bat: [
    ['타자 {g}는 출근했는데 투수 {g}는 아직 휴가 중', ['투수 {g} 언제 복귀함 ㅋㅋ']],
    ['방망이로 번 거 마운드에서 다 까먹는다', ['그래도 합치면 플러스다']],
    ['이쯤 되면 타자만 하자 투수는 취미로 하고', ['아직 포기하긴 이르다']],
    ['본인이 낸 점수 본인이 다 내줌 ㅋㅋ 자급자족', ['셀프 득점 셀프 실점 ㅋㅋ']],
    ['타격 보면 투수 시키기 아깝다', ['타자로 풀타임 뛰면 어디까지 갈지 궁금']]],
  pit: [
    ['투수 {g}는 에이스인데 타자 {g}는 자동아웃', ['타석에선 투수가 치는 느낌 그대로네']],
    ['방망이는 내려놓고 마운드만 서도 될 듯', ['그래도 가끔 한 방은 있음']],
    ['던질 땐 무서운데 칠 땐 하나도 안 무섭다 ㅋㅋ', ['상대 투수들 표정 편해짐 ㅋㅋ']],
    ['투구에 체력 다 쓰고 타석에선 방전된 느낌', ['둘 다 하는 게 쉬운 게 아니다']]],
  none: [
    ['이도류가 아니라 이도저도류 ㅋㅋ', ['이도저도류 ㅋㅋㅋ 이름 잘 지었네']],
    ['둘 다 잡으려다 둘 다 놓친다', ['토끼 두 마리 쫓다가 다 놓침']],
    ['하나만 하자 제발 하나만', ['구단이 정리해 줘야 함']],
    ['투타겸업은 아무나 하는 게 아니다', ['그건 맞다 진짜 특별한 사람만 됨']],
    ['체력 분산돼서 둘 다 어정쩡하다', ['훈련 시간 반반이면 당연한 결과']]],
  game_both: [
    ['던지고 치고 혼자 다 하네 ㅋㅋㅋ', ['오늘 경기 혼자 한 거 아님?']],
    ['선발이 홈런까지 치면 상대팀은 어떡하냐', ['상대 벤치 표정 봤냐 ㅋㅋ']],
    ['셀프 득점 지원 실화냐 ㅋㅋㅋ', ['타선 지원 걱정 없는 투수']],
    ['오늘 MVP 투표는 하나 마나다', ['만장일치 각']]],
  game_bat: [
    ['자기 실점 자기가 갚음 ㅋㅋ', ['홈런으로 퉁치자']],
    ['투구는 아쉬웠는데 방망이로 만회했다', ['이게 이도류의 장점이지']]],
  game_pit: [
    ['던지는 거에만 집중해도 충분하다 방망이는 덤', ['오늘은 투수로 할 일 다 했다']]],
  game_none: [
    ['오늘은 이도저도류였다', ['그런 날도 있지']],
    ['선발에 타석까지 다 하니까 지친 게 보인다', ['관리 좀 해 줘라']]],
  hurt: [
    ['팔 아끼라니까 투타 둘 다 하니까 몸이 버티냐', ['관리만 잘하면 된다']],
    ['큰 수술 소리 나오기 전에 관리 좀 해 줘라', ['구단 의료진 일 좀 해라']]]
};
function twGn() { const n = String(ME.name || ''); return n.length >= 3 ? n.slice(1) : n; }
function twLines(kind, k) {
  const sn = S.stage === 'univ' ? '대학' : '고교', fx = t => (kind === 'ama' ? t.replace(/고교/g, sn) : t).replace(/\{g\}/g, twGn()).replace(/\{s\}/g, twSch()).replace(/\{t\}/g, twTeamN());
  const L = (TWCM[kind] || []).map(([t, r]) => [fx(t), r.map(fx)]);
  const U = S._twU = S._twU || {};
  const minor = !!(S && S.stage === 'pro' && (S._cmMinor || /^f/.test(S.role || '') || (S.pro && S.pro.minor))), ama = S && (S.stage === 'hs' || S.stage === 'univ'), PROW = /연봉|FA|구단|트레이드|로스터|올스타|엔트리|로테|라인업|감독|굿즈|직관/; /* 고교·대학 기사엔 프로 전용 이도류 댓글 X */
  const okM = z => { const s = z[0]; if (/§31/.test(s) && !(age() >= 31)) return false; if (/§M/.test(s) && !S.married) return false; if (/§K/.test(s) && !((S.children || []).length || S.kids)) return false; if (/§MLB/.test(s) && !(S.pro && S.pro.league === 'MLB')) return false; if (/§KBO/.test(s) && !(S.pro && S.pro.league === 'KBO')) return false; if (/§DH/.test(s) && !(typeof twDH === 'function' && twDH())) return false; if (/§FLD/.test(s) && (typeof twDH === 'function' && twDH())) return false; if (/§FA/.test(s) && !(S.pro && (S.pro.years || 0) <= 1 && proYears() >= 4)) return false; return true; }; /* §K 자녀 있음 · §MLB/§KBO 리그 · §DH 지명타자 이도류 · §FLD 수비 나가는 이도류 */ /* 12/1: §31 = 31세 이상만 · §M = 결혼한 선수만 */
  const C = L.filter(z => okM(z) && (!U[z[0]] || S.y - U[z[0]] >= 3) && !seenHas(josaFix(z[0].replace(/§(31|MLB|KBO|DH|FLD|FA|M|K)/g, ''))) && !(ama && kind !== 'draft' && (PROW.test(z[0]) || /국대 가면|1선발|대표팀 엔트리/.test(z[0]))) && !(minor && /올스타|MVP|골든글러브|골글|국대|대표팀|1선발|에이스|4번 타자|신인왕|타이틀|홈런왕|다승왕/.test(z[0] + ' ' + z[1].join(' ')))); /* 12/1: 퓨처스·마이너 기사엔 올스타·MVP 같은 1군 칭찬 이도류 댓글 X */ /* 11/30: 커리어 한 번이면 이도류 댓글이 금방 바닥나서 3년 지나면 다시 · 안 쓴 것부터 */
  const out = [];
  for (const z of shuffle(C).sort((a, b) => (U[a[0]] || 0) - (U[b[0]] || 0)).slice(0, k)) { U[z[0]] = S.y; const RE2 = ama && kind !== 'draft' ? z[1].filter(x => !PROW.test(x) && !/국대|1선발|4번 타자|엔트리/.test(x)) : z[1]; /* 12/1: 고교·대학 기사엔 답글도 프로 전용 말 X */ out.push(mkC(josaFix(z[0].replace(/§(31|MLB|KBO|DH|FLD|FA|M|K)/g, '')), RE2.length && R() < .7 ? [{ nk: pick(NICKS), t: josaFix(pick(RE2)), up: ri(30, 900) }] : [], { up: ri(1500, 6500) })); }
  return out;
}
function twGrade(bm, pm) {
  const ama = S && (S.stage === 'hs' || S.stage === 'univ'); /* 고교·대학은 타고투저라 기준이 다름 */
  const bG = bm && bm.PA >= (ama ? 20 : 40) ? (opsN(bm) >= (ama ? 1.0 : .86) ? 1 : opsN(bm) <= (ama ? .76 : .66) ? -1 : 0) : 0;
  const pG = pm && pm.outs >= (ama ? 15 : 45) ? (eraN(pm) <= (ama ? 2.6 : 3.2) ? 1 : eraN(pm) >= 5.0 ? -1 : 0) : 0;
  return { bG, pG, kind: bG > 0 && pG > 0 ? 'both' : bG > 0 && pG < 0 ? 'bat' : pG > 0 && bG < 0 ? 'pit' : bG < 0 && pG < 0 ? 'none' : bG + pG > 0 ? 'both0' : bG + pG < 0 ? 'mixbad' : 'mid' };
}
{
  const _paTW = phaseArticle;
  phaseArticle = function (g, ps) {
    if (!(ME && ME.tw) || !g || g.kind !== 'B') return _paTW.apply(this, arguments);
    const ph = S._twPh && S._twPh.k === S.y + ':' + S.phase ? S._twPh : null;
    const amaTW = S.stage === 'hs' || S.stage === 'univ'; /* 아마추어는 경기 수가 적어서 기준을 낮춤 */
    if (!ph || !(ph.m.outs >= (amaTW ? 9 : 15)) || !(g.m.PA >= (amaTW ? 20 : 40))) return _paTW.apply(this, arguments); /* 11/30 유저: 반기 결산에 투구 기록이 빠지던 것 — 5이닝만 던져도 투타 결산으로 */
    try {
      const bm = g.m, pm = ph.m, gr = twGrade(bm, pm), nm = ME.name, pn = PHASE[S.phase], t = shortTeam();
      const pS = `${pm.W}승 ${pm.L}패 ERA ${era(pm)}`, bS = `타율 ${avg(bm)} ${bm.HR}홈런 ${bm.RBI}타점`;
      let head, tone;
      const nmE = jo(nm, '은', '는'), nmI = jo(nm, '이', '가');
      if (gr.kind === 'both') { { /* 승이 적거나 홈런이 적으면 숫자 대신 ERA·타율로 (0승인데 '지배했다' X) */ const pk = pm.W >= 2 ? `${pm.W}승` : `ERA ${era(pm)}`, bk = bm.HR >= 3 ? `${bm.HR}홈런` : `타율 ${avg(bm)}`; head = pick([`${nm}, ${pn} ${pk}·${bk}… 마운드도 타석도 지배했다`, `'${pk}·${bk}' ${nm}, 이도류가 ${jo(t, "을", "를")} 끌고 간다`, `${nm} ${pn} 투타 맹활약… "둘 다 된다"는 걸 증명했다`]); } tone = 'hype'; }
      else if (gr.kind === 'bat') { head = pick([`${nm}, 방망이는 뜨거운데 마운드는 흔들… ${pn} ${bm.HR}홈런·ERA ${era(pm)}`, `타자 ${nmE} 웃고 투수 ${nmE} 울었다`]); tone = 'mix'; }
      else if (gr.kind === 'pit') { head = pick([`${nm}, 마운드는 든든한데 타석은 잠잠… ${pn} ERA ${era(pm)}·타율 ${avg(bm)}`, `투수 ${nmE} 에이스, 타자 ${nmE} 숙제`]); tone = 'mix'; }
      else if (gr.kind === 'none') { head = pick([`${nm}, 투타 동반 부진… "둘 다 잡으려다 놓친다" 우려`, `흔들리는 이도류… ${nm} ${pn} ERA ${era(pm)}·타율 ${avg(bm)}`]); tone = 'bad'; }
      else if (gr.kind === 'both0') { head = pick([`${nm}, ${pn} ${pS} · ${bS}… 투타겸업 순항`, `${nm} ${pn} 결산: 마운드 ${pm.W}승, 타석 ${bm.HR}홈런`]); tone = 'hype'; }
      else if (gr.kind === 'mixbad') { head = gr.bG < 0 ? `${nm}, 마운드는 버티는데 타석이 고민… ${pn} 타율 ${avg(bm)}` : `${nm}, 방망이는 제 몫… 마운드가 숙제 (${pn} ERA ${era(pm)})`; tone = 'mix'; }
      else { head = `${nm} ${pn} 결산: 마운드 ${pS}, 타석 ${bS}`; tone = 'mix'; }
      article(head, `${jo(nm, '은', '는')} ${pn} 마운드에서 ${pS}(${ip(pm.outs)}이닝 ${pm.K}탈삼진), 타석에서 ${bS} OPS ${ops(bm)}를 기록했다.`, tone, { avg: avg(bm), hr: bm.HR, ops: ops(bm), tw: 1, twk: gr.kind, twEl: (S.stage === 'pro' && opsN(bm) >= .95 && eraN(pm) <= 2.5 && pm.outs >= 120) ? 1 : 0 /* 극찬은 프로에서만 */ });
      /* 기존 투수 댓글도 섞기 (타자 댓글은 기본으로 붙음) */
      try {
        const a = S.arts[0], pt = gr.pG > 0 ? 'hype' : gr.pG < 0 ? 'bad' : 'mix';
        const pc = twCtx(1, () => comments(pt, { era: era(pm), w: pm.W, k: pm.K, ipO: pm.outs, ra: pm.R || 0, rec: 1 }) /* 12/1: 반기 결산인데 '오늘 경기' 댓글(무실점 호투·승리 못 따감 등)로 잡히던 것 → 반기 실점·결산 표시 */) || [];
        const has = t => a.cm.some(c => c && c.t === t);
        pc.filter(c => c && typeof c.t === 'string' && !has(c.t) && !c.fight864).slice(0, R() < .5 ? 2 : 1).forEach((c, i) => a.cm.splice(Math.min(a.cm.length, 2 + i * 2), 0, c));
      } catch (e) {}
    } catch (e) { return _paTW.apply(this, arguments); }
  };
}
/* 댓글: 투타겸업 기사엔 상황별 줄 1~2개 (커리어당 한 번씩) · 다른 기사엔 가끔 1개 */
{
  const _arTW = article;
  article = function (head, body, tone, x) {
    const r = _arTW.apply(this, arguments);
    try {
      if (!(ME && ME.tw) && !(x && x.tw === 2)) return r;
      const a = S.arts && S.arts[0]; if (!a || !Array.isArray(a.cm)) return r;
      let kind = null, k = 0;
      if (x && x.twk) { kind = x.twEl ? 'praise' : ({ both: 'both', bat: 'bat', pit: 'pit', none: 'none' }[x.twk] || null); k = kind ? (R() < .5 ? 3 : 2) : 0; }
      else if (x && (x.tw === 1) && x.ipO != null) {
        const hit = (x.gH || 0) >= 2 || (x.gHR || 0) >= 1, pitG = x.ipO >= 18 && (x.ra || 0) <= 2, pitB = (x.ra || 0) >= 4, batB = (x.gPA || 0) >= 3 && !(x.gH > 0);
        kind = hit && pitG ? ((x.gHR || 0) >= 1 && x.ipO >= 21 && (x.ra || 0) === 0 && S.stage === 'pro' && R() < .6 ? 'praise' : 'game_both') : hit && pitB ? 'game_bat' : pitG && batB ? 'game_pit' : pitB && batB ? 'game_none' : null; k = kind ? (R() < .45 ? 2 : 1) : 0;
      }
      else if (/지명|드래프트/.test(head) && ME && ME.tw && !/트레이드/.test(head)) { kind = 'draft'; k = 2; } /* 11/30: 이도류 지명 기사 */
      else if (/부상|재활|파열|골절|디스크|손상|이탈/.test(head) && !/복귀|털고|회복|돌아온|엔트리|말소|트레이드/.test(head) && R() < .5) { kind = 'hurt'; k = 1; } /* 12/1: 이도류 부상 댓글은 이탈 기사에만 (햄스트링·골절 등 '부상' 글자 없는 제목도) · 복귀 기사엔 X */
      else if (ME && ME.tw && S.stage === 'pro' && !/^(retire|hof|wed|baby|love|bad|psGoat|loss|crit)/.test(String(tone || '')) && !/비판|고개 숙|침묵|부진|패배|석패|대패|방출|이탈/.test(String(head || '')) && R() < .45) { kind = 'gen'; k = 1; } /* 11/30 유저: 이도류 댓글 비율 조금 더 */
      if (!kind || !k) return r;
      if ((kind === 'game_none' || kind === 'game_bat') && /^(ring|ws|psWin|gold)$/.test(String(tone || ''))) return r; /* 우승·축하 기사엔 본인 깎는 겸업 댓글 X */
      const add = twLines(kind, k);
      add.forEach((c, i) => a.cm.splice(Math.min(a.cm.length, 1 + i * 2), 0, c));
    } catch (e) {}
    return r;
  };
}

/* ---- 투타겸업 전용 이벤트 (가끔, 골고루) ---- */
const TWEV = [
  { id: 'one', c: () => S.phase === 0 && S.stage === 'pro', f: () => ({ title: '구단 면담: 하나만 하자?', text: '단장이 조용히 불렀다. "둘 다 하는 거 대단한데, 몸이 걱정이다. 하나에 집중해 보는 건 어때?"', ch: [
    { t: '둘 다 하겠다고 설득한다', s: '감독 신뢰 조금↓ · 인기↑', fx: { coach: -2, fame: 3 }, r: '"제 몸은 제가 제일 잘 압니다." 단장은 웃으며 물러섰다.' },
    { t: '이번 시즌은 관리 받으며 한다', s: '피로↓ · 성장 포인트 조금↓', fx: { fat: -8, xp: -2 }, r: '구단 트레이너와 투구 수·타석 수 관리 계획을 짰다.' }] }) },
  { id: 'next', c: () => S.stage === 'pro' && S.phase > 0, f: () => ({ title: '등판 다음 날 라인업', text: `어제 선발로 7이닝을 던졌다. 오늘 아침 ${S.coach || '감독'}이 묻는다. "오늘 지명타자로 나갈 수 있겠어?"`, ch: [
    { t: '나가겠다', s: '감독 신뢰↑ · 피로↑', fx: { coach: 3, fat: 6 }, r: '"방망이는 안 피곤합니다." 라인업에 이름이 올라갔다.' },
    { t: '오늘은 쉬겠다', s: '피로↓ · 기회 하나 놓침', fx: { fat: -6 }, r: '덕아웃에서 쉬면서 상대 투수를 지켜봤다.' }] }) },
  { id: 'elbow', c: () => S.stage === 'pro' && S.phase > 0 && ME.fat >= 40, f: () => ({ title: '팔꿈치가 뻐근하다', text: '투구 후 팔꿈치 안쪽이 묵직하다. 다음 등판까지 사흘.', ch: [
    { t: '다음 등판 한 번 거른다', s: '피로↓↓ · 감독 신뢰 조금↓', fx: { fat: -12, coach: -1 }, r: '한 번 쉬어 가기로 했다. 방망이는 계속 잡았다.' },
    { t: '참고 던진다', s: '감독 신뢰↑ · 부상 위험↑', fx: { coach: 2, fat: 8 }, r: '테이핑을 단단히 하고 마운드에 올랐다.' }] }) },
  { id: 'tv', c: () => S.stage === 'pro' && S.rel.fame >= 20, f: () => ({ title: '방송 인터뷰 요청', text: '스포츠 프로그램에서 "투타겸업의 하루"를 찍고 싶다고 한다.', ch: [
    { t: '촬영한다', s: '인기↑ · 피로 조금↑', fx: { fame: 5, fat: 3 }, r: '새벽 루틴부터 불펜 투구, 특타까지 다 공개했다.' },
    { t: '시즌 끝나고 하자고 한다', s: '멘탈↑ · 인기 그대로', fx: { men: 1 }, r: '"지금은 야구만 할게요." 정중하게 미뤘다.' }] }) },
  { id: 'rival', c: () => S.stage === 'pro' && S.phase > 0, f: () => ({ title: '상대 감독의 한마디', text: '상대 팀 감독이 인터뷰에서 말했다. "둘 다 하는 선수? 둘 다 어중간하면 쉽다."', ch: [
    { t: '경기로 보여 준다', s: '멘탈↑ · 피로 조금↑', fx: { men: 2, fat: 3 }, r: '다음 맞대결에서 보여 주기로 했다.' },
    { t: '웃어넘긴다', s: '팀 분위기 유지 · 인기 조금↑', fx: { fame: 1 }, r: '"그 말도 맞죠." 기자들이 웃었다.' }] }) },
  { id: 'derby', c: () => S.stage === 'pro' && S.phase === 1 && S.rel.fame >= 25, f: () => ({ title: '올스타 초청: 홈런 더비? 마운드?', text: '올스타전에서 홈런 더비 출전과 선발 등판을 동시에 제안받았다.', ch: [
    { t: '둘 다 한다', s: '인기↑↑ · 피로↑', fx: { fame: 7, fat: 8 }, r: '홈런 더비에서 방망이를 돌리고 다음 날 1이닝을 던졌다.' },
    { t: '홈런 더비만 나간다', s: '인기↑', fx: { fame: 4 }, r: '마운드는 쉬고 방망이만 들었다.' },
    { t: '둘 다 사양하고 쉰다', s: '피로↓↓', fx: { fat: -10 }, r: '후반기를 위해 푹 쉬었다.' }] }) },
  { id: 'mentor', c: () => S.stage !== 'ret' && S.phase === 0, f: () => ({ title: '레전드 선배의 조언', text: '투타겸업을 했던 은퇴 선배가 캠프를 찾았다. "올겨울엔 하나만 확실히 잡아."', ch: [
    { t: '타격 쪽 조언을 받는다', s: '컨택·파워 조금↑ · 투구 감각 조금↓', fx: { stat: { con: 1, pow: 1, ctl: -0.5 } }, r: '스윙 궤도를 다듬었다.' },
    { t: '투구 쪽 조언을 받는다', s: '구위·제구 조금↑ · 타격 감각 조금↓', fx: { stat: { stf: 1, ctl: 1, con: -0.5 } }, r: '릴리스 포인트를 다시 잡았다.' }] }) }
];
{
  /* 반기마다 한 번 확률로 하나 (같은 이벤트는 커리어 2번까지, 최근 나온 건 피함) */
  /* 12/1: 부상 중엔 경기 관련 이도류 이벤트 X · 선발 전용 장면(7이닝 던진 다음 날·선발 겸 4번 등)은 1군 선발일 때만 · 한쪽만 하는 시즌엔 투타 겹치는 이벤트 X */
  const twGate = e => { try {
    const id = e.id, solo = S.twSolo && S.twSolo.y === S.y, lv = typeof lgLv === 'function' ? lgLv() : 'KBO', one = lv === 'KBO' || lv === 'MLB';
    if (ME.inj && ['next', 'elbow', 'rival', 'derby', 'pen', 'cleanup', 'ice', 'overlap', 'lead', 'count', 'hsAce', 'hsCoach', 'trash', 'guard', 'pEye', 'bEye', 'twoCoach', 'bulk', 'sweeper', 'radar', 'mobility', 'senior', 'weighted', 'tieAB', 'natClose', 'staff', 'roadmap'].includes(id)) return false;
    if (['radar', 'dinner'].includes(id) && solo) return false;
    if (['pEye', 'guard', 'trash'].includes(id) && solo && S.twSolo.side === 'P') return false; /* 투수만 하는 해엔 타석 장면 X */
    if (['next', 'cleanup', 'ice', 'lead', 'pen', 'tieAB'].includes(id) && (ME.ppos !== 'SP' || solo || !one)) return false;
    /* 12/2 시뮬: 그해 선발 등판이 0인데 '어제 선발로 7이닝 던졌다' 류 장면이 뜨던 것 → 올해 1군 선발 3번 이상일 때만 */
    if (['next', 'cleanup', 'ice', 'lead', 'tieAB'].includes(id)) { try { const yp = blankP(); (S.rows || []).filter(r => r.y === S.y && ONE_LV(r.lv)).forEach(r => addTo(yp, r.p)); if ((yp.GS || 0) < 3) return false; } catch (x) {} }
    if (['elbow', 'overlap', 'count', 'derby'].includes(id) && solo) return false;
    if (id === 'derby' && !one) return false;
    return true; } catch (x) { return true; } };
  window.__twGate = twGate;
  const _advTW = advance;
  advance = function () {
    const r = _advTW.apply(this, arguments);
    try {
      /* v871: 일반 이벤트가 없을 때만 16% (예전 30%·겹쳐서도 뜸 → 이도류만 이벤트가 너무 많던 것) */
      if (ME && ME.tw && S.stage !== 'ret' && S.queue.length === 0 && R() < .10) { /* 12/1 유저 '이도류만의 이벤트 더' → 새 이벤트 10개 추가와 함께 .075→.10 */ /* .13→.11→.075 (2/3) */ /* 11/30: 이도류 이벤트도 조금 줄임 (.16→.13) */
        const q = twPickEvent(); if (q) { S.queue.push(q); save(); }
      }
    } catch (e) {}
    return r;
  };
}
/* 홈 화면: 투타겸업 표시 + 로테이션 카드 / 훈련 화면: 3개 선택 안내·구역 제목·성장 줄 나누기 */
{
  const _vtTW = vTrainPlan;
  vTrainPlan = function () {
    let h = _vtTW.apply(this, arguments);
    if (!(ME && ME.tw)) return h;
    try {
      const p = S.plan, M = menus();
      if (twDH()) h = h.replace(/<div class="pitchbox"><div class="row"><b class="sp">🧤 수비 훈련 비중[\s\S]*?<\/button><\/div><\/div>/, '');
      h = h.replace(/<div class="hint">[\s\S]*?<\/div>/, `<div class="hint">훈련을 <b>메인</b> 1개 · <b>서브</b> 1개 골라요.</div><div class="row wrap">${[['메인', p.main], ['서브', p.sub]].map(([l, id], i) => id ? `<span class="chip ${i === 0 ? 'on' : ''}">${l} · ${M[id] ? M[id].n : id}</span>` : `<span class="chip">${l} · 비어 있음</span>`).join('')}</div>`);
    } catch (e) {}
    return h;
  };
}
{
  const _vtuTW = vTurn;
  vTurn = function () {
    let h = _vtuTW.apply(this, arguments);
    if (!(ME && ME.tw) || !S || S.stage === 'ret') return h;
    try {
      const sp = ME.ppos === 'SP';
      const f5 = sp && tw5on();
      const chips = !sp ? '<span class="chip">매일 타석</span><span class="chip">경기 후반 불펜 대기</span>'
        : f5 ? '<span class="chip up">화 선발 + 타석</span><span class="chip">수 휴식</span><span class="chip">목 지명타자</span><span class="chip">금 지명타자</span><span class="chip">토 지명타자</span><span class="chip up">일 선발 + 타석</span>'
        : '<span class="chip up">화 선발 + 타석</span><span class="chip">수 휴식</span><span class="chip">목 지명타자</span><span class="chip">금 지명타자</span><span class="chip">토 지명타자</span>' + (twStaS() >= .5 ? '<span class="chip">일 지명타자</span>' : '<span class="chip">일 휴식</span>');
      const card = `<div class="card"><div class="row"><span class="lbl sp">이번 로테이션</span><span class="tiny muted">${!sp ? '불펜 대기' : f5 ? '5일 간격' : '6일 간격'}</span></div><div class="row wrap">${chips}</div><div class="tiny muted">${!sp ? '등판하는 날도 타석엔 그대로 들어가요.' : f5 ? '체력이 받쳐줘서 등판 간격을 줄였어요.' : '선발로 나간 날은 내려와도 지명타자로 계속 뛰어요.'}</div></div>`;
      try { const p = S.plan, M = menus(); if (p.sub2 && M[p.sub2]) h = h.replace(/(<span class="tiny muted">\+ 서브 [^<]*)(<\/span>)/, `$1 · 서브 ${M[p.sub2].n}$2`); } catch (e) {}
      const j = h.indexOf('class="card trsum"');
      if (j >= 0) { const e = h.indexOf('</button>', j); if (e > 0) h = h.slice(0, e + 9) + card + h.slice(e + 9); }
    } catch (e) {}
    return h;
  };
}
{
  const _hdTW = typeof header === 'function' ? header : null;
  if (_hdTW) header = function () {
    let h = _hdTW.apply(this, arguments);
    try { if (ME && ME.tw && S) h = h.replace(/(<div class="meta">)([^<]*)/, (m0, a, t) => a + t.replace(/^[^·]+/, `${ME.ppos === 'SP' ? '선발투수' : '불펜투수'} 겸 ${(S.dhConv && S.y >= S.dhConv) || ME.dh0 ? '지명타자' : POS[ME.bpos] || ''} `) + ' <span class="chip" style="padding:2px 7px;font-size:.7rem;margin-left:4px">투타겸업</span>'); } catch (e) {}
    return h;
  };
}
/* 서버(온라인 명예의 전당)에 기록 안 보냄 — 이 빌드는 혼자 테스트용 */
{
  const _hrTW = hofReq;
  hofReq = async function (path, opt) {
    if (opt && opt.method && opt.method !== 'GET') throw new Error('twtest-nosubmit');
    return _hrTW.apply(this, arguments);
  };
}

/* ---- 엄청 잘했을 때: 극찬 댓글 (오타니급 시즌·경기) ---- */
TWCM.praise = [
  ['이건 그냥 야구의 신이다 이견 없음', ['반박 시 니 말이 틀림']],
  ['같은 시대에 이 선수 보는 게 영광이다', ['나중에 손주한테 자랑할 거다']],
  ['역대 최고 논쟁 여기서 끝났다', ['비교 대상이 없음']],
  ['이 선수 보려고 야구장 간다', ['티켓 구하기 전쟁이다 요즘']],
  ['못 하는 게 뭐냐 진짜', ['노래만 못 하면 좋겠다 ㅋㅋ']],
  ['유니폼 하나 더 사러 간다', ['이미 두 벌 있음 ㅋㅋ']],
  ['내 평생 이런 선수 처음 본다', ['앞으로도 못 볼 듯']],
  ['전무후무라는 말은 이럴 때 쓰는 거다', ['기록실에서도 당황했을 듯']],
  ['던지는 거 하나만 해도 에이스 치는 거 하나만 해도 4번 타자', ['그걸 한 사람이 함 ㅋㅋ']],
  ['이 정도면 상대팀 팬들도 박수 친다', ['적이지만 인정할 건 인정해야지']]
];
function twElite(bm, pm) { return bm && pm && bm.PA >= 250 && pm.outs >= 300 && opsN(bm) >= .93 && eraN(pm) <= 2.9; }
{
  const _bsTW = buildSeasonRecap;
  buildSeasonRecap = function () {
    const q = _bsTW.apply(this, arguments);
    try {
      if (!(ME && (ME.tw || ME.twEnd === S.y)) || !q || !Array.isArray(q.line)) return q;
      const { b, p } = yearTot(S.y, [S.pro.league]);
      /* 나의 결산: 공격 · 수비 · 투구 따로 (섞으면 뒤죽박죽) */
      try { q.tw = twRecapSplit(S.y, S.pro.league); } catch (e) {}
      try { const ps = S.postY && S.postY[S.y]; if (ps && ps.p && ps.p.outs) { q.psLineP = `${ps.p.G}경기 ${ps.p.W}승 ${ps.p.L}패${ps.p.SV ? ` ${ps.p.SV}세이브` : ''} · ${ip(ps.p.outs)}이닝 · ERA ${era(ps.p)} · ${ps.p.K}K`; if (q.psLine) q.psLine = '' + q.psLine; } } catch (e) {}
      if (Array.isArray(q.cm) && p && p.outs >= 90 && b && b.PA >= 150) {
        const gr = twGrade({ ...b, PA: b.PA }, { ...p, outs: Math.max(45, p.outs) });
        const kind = twElite(b, p) ? 'praise' : { both: 'both', bat: 'bat', pit: 'pit', none: 'none' }[gr.kind];
        if (kind) { const add = twLines(kind, kind === 'praise' ? 2 : 1); add.forEach((c, i) => q.cm.splice(Math.min(q.cm.length, 1 + i * 2), 0, c)); }
      }
    } catch (e) {}
    return q;
  };
}

/* ---- 나이: 투타겸업은 30대 초반부터 투구 쪽이 더 빨리 꺾임 (몸이 버티질 못함 · 곡선) ---- */
{
  const _agTW = agingTick;
  agingTick = function () {
    const r = _agTW.apply(this, arguments);
    try {
      if (ME && ME.tw && S.stage === 'pro') {
        const a = age(); if (a >= 31) { const d = TWK.ageP * Math.pow(a - 30, 1.2); for (const k of ['velo', 'stf', 'sta', 'ctl']) if (k in ME.r) ME.r[k] = cl(ME.r[k] - d * (k === 'ctl' ? .5 : 1), 20, 99); }
      }
    } catch (e) {}
    return r;
  };
}

/* ---- 기록 탭: 투타겸업이면 '타자 기록 | 투수 기록' 전환 (섞지 않고 따로) + 요약엔 투타 합계 카드 ---- */
function twRS() { return ui.twrs === 'P' ? 'P' : 'B'; }
function twSide(side, fn) { const t0 = TWW; TWW = side; try { return twCtx(side === 'P' ? 1 : 0, fn); } finally { TWW = t0; } }
function twSumCard() {
  /* 11/30 유저: 투수·타자 WAR 따로 + 합계 — 표로 깔끔하게 (시즌별 포함) */
  try {
    const yd = yearsData(), rows = yd.pro ? S.rows.filter(r => PRO.includes(r.lv)) : S.rows.filter(r => ['hs', 'univ'].includes(r.lv));
    if (!rows.length) return '';
    const b = blankB(), p = blankP(); let wb = 0, wp = 0; const yr = {};
    rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); const vb = r.b && r.b.PA ? twSide('B', () => rowWAR(r)) : 0, vp = r.p && r.p.outs ? twSide('P', () => rowWAR(r)) : 0; wb += vb; wp += vp; const k = r.y; const z = yr[k] = yr[k] || { y: r.y, lv: [], b: 0, p: 0 }; z.b += vb; z.p += vp; if (!z.lv.includes(LVN[r.lv] || r.lv)) z.lv.push(LVN[r.lv] || r.lv); });
    const f = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1), Y = Object.values(yr).sort((a, c) => c.y - a.y);
    const css = '<style>.twt{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.twt th{font-weight:600;color:var(--muted,#9a9aa3);font-size:12px;text-align:right;padding:6px 4px;border-bottom:1px solid rgba(127,127,127,.18)}.twt td{text-align:right;padding:7px 4px;border-bottom:1px solid rgba(127,127,127,.1)}.twt th:first-child,.twt td:first-child{text-align:left}.twt tr.tot td{font-weight:700;border-bottom:0}.twt td.sub{color:var(--muted,#9a9aa3);font-size:12px;text-align:left}</style>';
    const sumT = `<table class="twt"><thead><tr><th>구분</th><th>경기</th><th style="text-align:left;padding-left:10px">기록</th><th>WAR</th></tr></thead><tbody>
      <tr><td>타자</td><td>${b.G}</td><td class="sub" style="padding-left:10px">타율 ${avg(b)} · ${b.HR}홈런 · OPS ${ops(b)}</td><td>${f(wb)}</td></tr>
      <tr><td>투수</td><td>${p.G}</td><td class="sub" style="padding-left:10px">${p.W}승 ${p.L}패${p.SV ? ` ${p.SV}세` : ''}${p.HLD ? ` ${p.HLD}홀` : ''} · ERA ${era(p)} · ${p.K}K</td><td>${f(wp)}</td></tr>
      <tr class="tot"><td>합계</td><td></td><td></td><td>${f(wb + wp)}</td></tr></tbody></table>`;
    const seaT = Y.length > 1 ? `<div class="tiny muted" style="margin:12px 0 2px">시즌별 WAR</div><table class="twt"><thead><tr><th>시즌</th><th style="text-align:left;padding-left:8px">리그</th><th>타자 WAR</th><th>투수 WAR</th><th>합계</th></tr></thead><tbody>${Y.map(z => `<tr><td>${z.y}</td><td class="sub" style="padding-left:8px">${z.lv.join('·')}</td><td>${f(z.b)}</td><td>${f(z.p)}</td><td><b>${f(z.b + z.p)}</b></td></tr>`).join('')}</tbody></table>` : '';
    return `${css}<div class="card"><div class="row"><span class="lbl sp">투타 기록 · ${yd.pro ? '프로 통산' : '아마추어 통산'}</span></div>${sumT}${seaT}</div>`;
  } catch (e) { return ''; }
}
{
  const _vrTW = vRecord;
  vRecord = function () {
    if (!(ME && (ME.tw || ME.twEnd)) || TWP === 1) return _vrTW.apply(this, arguments);
    const seg = ui.rseg || 'sum';
    if (!['sum', 'stat', 'season', 'feats', 'post'].includes(seg)) return _vrTW.apply(this, arguments);
    const side = twRS();
    let h = twSide(side, () => _vrTW.apply(this, arguments));
    if (side === 'P') { try { const hp = twCtx(1, () => header()), hb = twCtx(0, () => header()); if (hp !== hb && h.startsWith(hp)) h = hb + h.slice(hp.length); } catch (e) {} }
    try {
      const sw = `<div class="seg">${[['B', '타자 기록'], ['P', '투수 기록']].map(([k, l]) => `<button class="${side === k ? 'on' : ''}" data-act="twrs" data-v="${k}">${l}</button>`).join('')}</div>`;
      const s0 = h.indexOf('<div class="seg">'); if (s0 < 0) return h;
      const i = h.indexOf('</div>', s0) + 6;
      h = h.slice(0, i) + (seg === 'sum' ? twSumCard() : '') + sw + h.slice(i);
    } catch (e) {}
    return h;
  };
}

/* 선수 만들기: 투타겸업이면 머리말을 '선발투수 겸 ○○'로 + 투수 보직 줄(선발 고정) */
{
  const _vcTW = vCreate;
  vCreate = function () {
    let h = _vcTW.apply(this, arguments);
    try {
      const cr = ui.cr; if (!cr || cr.type !== 'T') return h;
      const bp = POS[cr.pos] || '';
      h = h.replace(new RegExp('(1학년 · )' + bp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `$1선발투수 겸 ${bp}`);
      const row = `<div class="row small" style="gap:8px;align-items:center"><span class="muted" style="flex:none">투수 보직</span><span class="chip on" style="padding:6px 10px;font-size:.8rem">선발투수</span><span class="tiny muted">투타겸업은 선발로 시작</span></div><div class="row small" style="gap:8px;align-items:center;margin-top:-2px"><span class="muted" style="flex:none">타자 포지션</span><span class="tiny muted">아래에서 골라요 (포수~지명타자)</span></div>`;
      h = h.replace(/(data-act="crtype" data-v="T">투타겸업<\/button><\/div>)/, '$1' + row);
    } catch (e) {}
    return h;
  };
}

/* ===================== 투타겸업 지명타자: 수비 능력치 없음 =====================
   · 선수 만들기에서 지명타자를 고르면 수비범위·타구처리·어깨가 화면·훈련·이벤트에서 빠짐
   · 수비에 들어가던 시작 능력치 절반(TWK.dhGive)은 타격 쪽으로 돌림
   · 안 보이는 수비 값은 매달 타격 평균에 맞춰 둠 → 약점·강점 분석에 수비가 튀어나오지 않게
   · 실책 없음 · 종합 점수는 타격만 · 자기 수비 칭찬/비난 댓글 X */
TWK.dhGive = 0.5;
const TWDH_K = ['rng', 'fld', 'arm'];
function twDH() { try { return !!(ME && ME.tw && (ME.dh0 || (S && S.dhConv && S.y >= S.dhConv))); } catch (e) { return false; } }
function twDHsync() {
  try {
    if (!twDH()) return;
    const o = ['con', 'pow', 'eye', 'spd'].map(k => ME.r[k] || 0), m = o.reduce((a, b) => a + b, 0) / o.length;
    for (const k of TWDH_K) ME.r[k] = Math.round(m * 4) / 4;
    const bad = (ME.skills || []).filter(id => id === 'glove' || id === 'laser');
    if (bad.length) { ME.skills = ME.skills.filter(id => !bad.includes(id)); }
  } catch (e) {}
}
/* 선수 만들기 */
{
  const _bmDH = buildMe;
  buildMe = function (cr) {
    const b = _bmDH.apply(this, arguments);
    try {
      if (cr && cr.type === 'T' && cr.pos === 'DH' && b && b.r) {
        let sur = 0;
        for (const k of TWDH_K) sur += Math.max(0, (b.r[k] || 0) - 30);
        let give = sur * TWK.dhGive;
        const W = { pow: .32, con: .30, eye: .20, spd: .18 };
        for (let it = 0; it < 4 && give > 0.01; it++) {
          const ks = Object.keys(W).filter(k => b.r[k] < 60), t = ks.reduce((a, k) => a + W[k], 0); if (!ks.length) break;
          let used = 0;
          for (const k of ks) { const a = Math.min(60 - b.r[k], give * W[k] / t); b.r[k] = Math.round((b.r[k] + a) * 4) / 4; used += a; }
          give -= used;
        }
        const m = ['con', 'pow', 'eye', 'spd'].reduce((a, k) => a + b.r[k], 0) / 4;
        for (const k of TWDH_K) b.r[k] = Math.round(m * 4) / 4;
      }
    } catch (e) {}
    return b;
  };
}
{
  const _caDH = crAuto858;
  crAuto858 = function (cr) {
    const r = _caDH.apply(this, arguments);
    try {
      if (cr && cr.type === 'T' && cr.pos === 'DH' && cr.al858) {
        let n = 0; for (const k of TWDH_K) { n += cr.al858[k] || 0; delete cr.al858[k]; }
        const ord = ['pow', 'con', 'eye', 'spd'];
        for (let i = 0; n > 0 && i < 40; i++) { const k = ord[i % 4]; cr.al858[k] = (cr.al858[k] || 0) + 1; n--; }
      }
    } catch (e) {}
    return r;
  };
}
{
  const _vcDH = vCreate;
  vCreate = function () {
    let h = _vcDH.apply(this, arguments);
    try {
      const cr = ui.cr; if (!cr || cr.type !== 'T' || cr.pos !== 'DH') return h;
      h = h.replace('아래에서 골라요 (포수~지명타자)', '지명타자 · 수비를 안 해서 수비 능력치가 없어요');
      for (const k of TWDH_K) {
        const s = h.indexOf(`<div class="rt"><span>${LBL[k]}`); if (s < 0) continue;
        const e = h.indexOf('<div class="rt">', s + 10); if (e < 0) continue;
        h = h.slice(0, s) + h.slice(e);
      }
    } catch (e) {}
    return h;
  };
}
/* 훈련 메뉴 · 배분 */
{
  const _tmDH = twMenus;
  twMenus = function () {
    const o = _tmDH.apply(this, arguments);
    try {
      if (twDH()) {
        for (const id of Object.keys(o)) { const w = o[id] && o[id].w; if (!w || id === 'rest') continue; let d = 0, x = 0; for (const k in w) (TWDH_K.includes(k) ? (d += w[k]) : (x += w[k])); if (d > x) delete o[id]; else if (d > 0) { const nw = {}; for (const k in w) if (!TWDH_K.includes(k)) nw[k] = w[k]; o[id] = { ...o[id], w: nw }; } }
      }
    } catch (e) {}
    return o;
  };
}
{
  const _epDH = ensurePlan;
  ensurePlan = function () {
    try {
      if (ME && ME.tw && S && S.plan) {
        const p = S.plan, M = menus();
        if (!p.main || !M[p.main]) p.main = 'bat';
        p.sub2 = null;
        if (p.sub && !M[p.sub]) p.sub = null;
        if (p.sub === undefined) p.sub = null;
        if (p.sub2 && !M[p.sub2]) p.sub2 = null;
        if (!p.sub && p.sub2) { p.sub = p.sub2; p.sub2 = null; }
      }
    } catch (e) {}
    return _epDH.apply(this, arguments);
  };
}
{
  const _baDH = buildAlloc;
  buildAlloc = function () {
    const r = _baDH.apply(this, arguments);
    try {
      if (twDH()) {
        const al = S.plan.alloc; let n = 0;
        for (const k of TWDH_K) { n += al[k] || 0; delete al[k]; }
        if (S.plan.mul) for (const k of TWDH_K) delete S.plan.mul[k];
        if (n > 0) { const ks = Object.keys(al).filter(k => k !== 'rest'), fl = distrib(ks, ks.map(() => 1), n); ks.forEach((k, i) => al[k] += fl[i]); }
      }
    } catch (e) {}
    return r;
  };
}
/* 특별 훈련 카드: 수비 카드는 안 나옴 */
{
  const _ncDH = newCard;
  newCard = function () {
    const q0 = (S && S.queue) ? S.queue.length : 0;
    const r = _ncDH.apply(this, arguments);
    try {
      if (twDH() && !isP()) {
        const C = CARDS_B, isD = c => { let d = 0, x = 0; for (const k in (c.w || {})) (TWDH_K.includes(k) ? (d += c.w[k]) : (x += c.w[k])); return d > x; };
        const ok = C.map((c, i) => i).filter(i => !isD(C[i]));
        for (let j = q0; j < S.queue.length; j++) {
          const ev = S.queue[j]; if (!ev || !Array.isArray(ev.ch)) continue;
          const used = new Set(ev.ch.filter(c => c.act === 'tcard').map(c => c.arg.i));
          ev.ch.forEach(c => {
            if (c.act !== 'tcard' || !isD(C[c.arg.i])) return;
            const cand = ok.filter(i => !used.has(i)); if (!cand.length) return;
            const i = pick(cand); used.add(i); const cd = C[i];
            c.arg = { i }; if (c.t === '참여한다') { ev.text = ev.text.replace(/「[^」]*」 — [^\n]*/, `「${cd.n}」 — ${cd.d}`); } else c.t = cd.n;
            c.s = cd.d + ' · 성장 포인트';
          });
        }
        if (S.plan && S.plan.card && isD(S.plan.card)) { S.plan.card = null; S.plan.useCard = false; }
      }
    } catch (e) {}
    return r;
  };
}
/* 종합 점수·포지션 적합도: 타격만 */
{
  const _ovDH = ovrE;
  ovrE = function () {
    try {
      if (twDH() && !isP()) {
        const vv = E('vis') > 0 ? E('vis') : (E('con') + E('eye')) / 2;
        return E('con') * .342 + E('pow') * .285 + E('eye') * .19 + E('spd') * .133 + vv * .05;
      }
    } catch (e) {}
    return _ovDH.apply(this, arguments);
  };
}
{
  const _pfDH = posFit;
  posFit = function () { try { if (twDH() && !isP()) return ovrE(); } catch (e) {} return _pfDH.apply(this, arguments); };
}
/* 실책 없음 (지명타자) */
{
  const _sbDH = simBat;
  simBat = function (role, tg, L, row, lvk) {
    const r = _sbDH.apply(this, arguments);
    try { if (twDH() && !isP() && r && r.m && r.m.E) { if (row && row.b) row.b.E = Math.max(0, (row.b.E || 0) - r.m.E); r.m.E = 0; } } catch (e) {}
    return r;
  };
}
/* 매달 숨은 수비 값 맞추기 */
{
  const _msDH = monthStep;
  monthStep = function () { const r = _msDH.apply(this, arguments); twDHsync(); return r; };
  const _ncDH2 = newCareer;
  newCareer = function () { const r = _ncDH2.apply(this, arguments); twDHsync(); try { ensurePlan(); } catch (e) {} return r; };
}
/* 능력치 화면: 지명타자면 수비 줄 빼고, 투타겸업이면 투구 능력치도 같이 */
{
  const _vsDH = vStats;
  vStats = function () {
    let h = _vsDH.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || isP()) return h;
      if (twDH()) {
        for (const k of TWDH_K) {
          const s = h.indexOf(`<div class="rt"><span>${LBL[k]}`); if (s < 0) continue;
          let e = h.indexOf('<div class="rt">', s + 10); const ce = h.indexOf('</div><div class="card">', s);
          if (e < 0 || (ce >= 0 && ce < e)) e = ce; if (e < 0) continue;
          h = h.slice(0, s) + h.slice(e);
        }
        h = h.replace('<span class="lbl">주루·수비</span>', '<span class="lbl">주루</span>');
        h = h.replace(/<div class="small muted">[^<]*요구 툴 순위<\/div><b>[\s\S]*?<\/b>/, () => { const p0 = ME.pos; let ph = ''; try { ME.pos = 'DH'; ph = prioHtml(); } catch (e) {} finally { ME.pos = p0; } return `<div class="small muted">지명타자 요구 툴 순위</div><b>${ph}</b>`; });
        h = h.replace(/<div class="tiny muted">포지션 적합도 [^<]*<\/div>/, '');
        h = h.replace(/<div class="row"><div class="sp"><div class="small" style="font-weight:700">(수비 귀신|레이저빔)<\/div>[\s\S]*?<\/button><\/div>/g, '');
      }
      /* 투구 능력치 카드 */
      if (!/<span class="lbl">투구 · /.test(h)) {
        const hp = twCtx(1, () => _vsDH.apply(this, arguments));
        const grab = re => { const i = hp.search(re); if (i < 0) return ''; const s = hp.lastIndexOf('<div class="card">', i); let d = 0, j = s; const tag = /<\/?div\b[^>]*>/g; tag.lastIndex = s; let m; while ((m = tag.exec(hp))) { d += m[0][1] === '/' ? -1 : 1; if (d === 0) { j = m.index + m[0].length; break; } } return hp.slice(s, j); };
        const pc = grab(/<span class="lbl">투구 · /) + grab(/<span class="lbl">구종 완성도/);
        if (pc) { const k = h.indexOf('<div class="card"><span class="lbl">성향'); h = k >= 0 ? h.slice(0, k) + pc + h.slice(k) : h + pc; }
      }
    } catch (e) {}
    return h;
  };
}
/* 댓글: 지명타자 본인 수비 얘기 X
   · 타격·시즌 기사: 수비·실책·송구·1루수 등 본인 수비 얘기 전부 빼기 (화면 그릴 때마다 정리)
   · 투구 기사: '뒤 수비' 얘기는 남기고 본인 수비 칭찬 같은 것만 빼기
   · 댓글 채우기(rm842 검사)에도 걸리게 해서 빈자리에 다시 들어오지 않게 */
const TWDH_RE = /호수비|다이빙|타구 판단|첫 스텝|글러브(질| 질| 토스| 핸들|로 먹고|에 구멍|에 본드| 하나로| 길들이기)|수비(가 |는 |도 |력|범위| 범위| 하나| 장인| 귀신| 요정| 원툴| 연습| 불안| 실수| 좀| WAR| 덕분| 그물망| 조마조마|만으로|로 막는|형|수)|송구|레이저|강견|포구|타구처리|dWAR|병살 플레이|[123]루 수비|유격 수비|외야 수비|어깨가 아쉬|강한 어깨|어깨 미쳤|빨랫줄|골드글러브|들어가 있으면 그냥 든든|공 가는 순간|공 가면|타구가? 그쪽|그쪽으로 가면|걷어|다이빙 캐치|슈퍼캐치|점프해서|홈 보살|보살 (머신|장인|레전드)|보살만|보살까지|올해만 보살|홈 송구|그물망|병살 (플레이|연결)|핫코너|유격수 수비|중견수 수비|우익수 (강견|보살)|자리에 있는 것만|수비로 막는|흐름 바꾼 캐치|1루수|5툴|파이브툴/;
const TWDH_STRICT = /수비|타구 판단|첫 스텝|글러브질|글러브로|글러브에|송구|레이저|강견|포구|타구처리|dWAR|그물망|홈 보살|보살 (머신|장인|레전드)|보살만|보살까지|올해만 보살|걷어|캐치|실책|알까기|잡았어도|공 가는 순간|공 가면|타구가? 그쪽|그쪽으로 가면|1루수|골드글러브|5툴|파이브툴|포툴|쓰리툴|어깨면|어깨가 (대포|아쉬)|강한 어깨|자리에 있는 것만|들어가 있으면 그냥 든든|핫코너|땅볼 하나만/;
const TWDH_OK = /수비는 안 하|땅볼 유도|팀 수비|야수들|수비진|받쳐|수비 도움|수비만 남들이|수비(를)? 안 하|수비 부담|지명타자|글러브(를)? 내려놓|캐치볼|병살 (칠|쳤)/;
function twDHbad(t, strict) { t = String(t || ''); return (strict ? TWDH_STRICT : TWDH_RE).test(t) && !TWDH_OK.test(t); }
try { if (typeof RM842X !== 'undefined' && Array.isArray(RM842X)) RM842X.push({ test: t => twDH() && twDHbad(t, false) }); } catch (e) {}
function twDHsweep() {
  try {
    if (!twDH() || !S || !Array.isArray(S.arts)) return;
    for (let i = 0; i < Math.min(60, S.arts.length); i++) {
      const a = S.arts[i]; if (!a || !Array.isArray(a.cm) || a._dhSw === a.cm.length) continue;
      const st = !a.pit;
      a.cm = a.cm.filter(c => !c || c.my || !twDHbad(c && c.t, st));
      a.cm.forEach(c => { if (c && Array.isArray(c.re)) c.re = c.re.filter(q => !twDHbad(q && q.t || q, st)); });
      a._dhSw = a.cm.length;
    }
  } catch (e) {}
}
{
  const _arDH = article;
  article = function () { const r = _arDH.apply(this, arguments); try { if (twDH() && S.arts && S.arts[0]) { S.arts[0].pit = S.arts[0].pit != null ? S.arts[0].pit : isP(); S.arts[0]._dhSw = -1; } } catch (e) {} twDHsweep(); return r; };
  const _rdDH = render;
  render = function () { twDHsweep(); const r = _rdDH.apply(this, arguments); return r; };
  const _avDH = advance;
  advance = function () { const r = _avDH.apply(this, arguments); twDHsweep(); return r; };
}

/* 상점: 투타겸업은 투수 장비·훈련 장비도 보이게 · 지명타자는 수비 장비 X */
{
  const _vsTW = vShop;
  vShop = function () {
    if (!(ME && ME.tw)) return _vsTW.apply(this, arguments);
    const ch = [];
    try {
      const dh = twDH(), defOnly = it => { const o = { ...(it.b || {}), ...(it.te || {}) }, ks = Object.keys(o); return ks.length > 0 && ks.every(k => TWDH_K.includes(k)); };
      for (const it of ITEMS) {
        if (it.t === 'P') { ch.push([it, 't', it.t]); it.t = 'A'; }
        if (dh && it.cat !== 'life' && defOnly(it) && !it.hide) { ch.push([it, 'hide', it.hide]); it.hide = true; }
      }
      return _vsTW.apply(this, arguments);
    } finally { for (const [it, k, v] of ch.reverse()) { if (v === undefined) delete it[k]; else it[k] = v; } }
  };
}
/* 저울질 이벤트: 투타겸업은 투수 이벤트도 골고루 (투수 쪽으로 고를 확률 45%) · 지명타자는 수비 이벤트 X */
{
  const _pfTW = pickFev;
  pickFev = function () {
    if (!(ME && ME.tw)) return _pfTW.apply(this, arguments);
    const keep = FEV.slice(), self = this, args = arguments;
    try {
      if (twDH()) { const L = FEV.filter(e => !/수비|펑고|송구|글러브|포메이션/.test((e.t || '') + ' ' + (e.x || ''))); FEV.length = 0; L.forEach(e => FEV.push(e)); }
      return R() < .45 ? twCtx(1, () => _pfTW.apply(self, args)) : _pfTW.apply(self, args);
    } finally { FEV.length = 0; keep.forEach(e => FEV.push(e)); }
  };
}

/* ===================== 투타겸업 특성 =====================
   · 특성 풀 32개 (타자 단일과 같은 개수): 타자 10 + 투수 10 + 투타겸업 전용 12
     (가을 남자·가을 에이스는 '가을의 이도류'와 겹쳐서, 커트 장인·헛스윙 유도는 전용 특성 자리를 내주려고 뺌)
   · 지명타자는 수비 귀신 대신 빈 베이스 거포
   · 효과는 타석에선 타자 특성, 마운드에선 투수 특성처럼 들어감 (전용 특성은 둘 다 걸리는 것도 있음) */
const TWSK_B = ['b_con', 'b_eye', 'b_pow', 'b_gap', 'b_risp', 'b_late', 'b_fast', 'thief', 'b_star', 'glove'];
const TWSK_P = ['p_k', 'p_pin', 'p_gb', 'p_risp', 'iron', 'eater', 'p_late', 'p_starter', 'p_hr', 'p_ace'];
const TWSK_T = [
  { id: 'tw_rhythm', n: '이도류 리듬', c: 30, req: {}, d: '선발 등판한 날 타석 안타 +2%' },
  { id: 'tw_self', n: '스스로 돕는 자', c: 35, req: { pow: 52 }, d: '선발 등판한 날 타석 홈런 +10%' },
  { id: 'tw_readP', n: '투수의 눈', c: 30, req: { pcl: 52 }, d: '변화구 투수 상대 삼진 −1.5% · 볼넷 +0.8%' },
  { id: 'tw_readB', n: '타자의 눈', c: 30, req: { eye: 52 }, d: '득점권 피안타 −1.5% · 삼진 +0.8%' },
  { id: 'tw_power', n: '힘이 실린 공', c: 35, req: { pow: 56 }, d: '피홈런 확률 −8%' },
  { id: 'tw_body', n: '이도류 체력', c: 40, req: { sta: 56 }, d: '투구로 쌓이는 피로 −20%' },
  { id: 'tw_fall', n: '가을의 이도류', c: 55, req: { men: 58 }, d: '포스트시즌·국제대회 안타 +1.5% · 피안타 −1.5%' },
  { id: 'tw_star', n: '이도류 스타', c: 70, req: { men: 62 }, d: '모든 상황 안타 +1% · 홈런 +3% · 피안타 −0.8% · 삼진 +0.5%' },
  { id: 'tw_dh', n: '지명타자의 날', c: 30, req: { con: 54 }, d: '선발 안 나가는 날 타석 안타 +1.5%' },
  { id: 'tw_arm', n: '야수의 어깨', c: 35, req: { arm: 60 }, d: '마운드에서 탈삼진 +1%' },
  { id: 'tw_rbi', n: '내가 지킨다', c: 35, req: { men: 54 }, d: '선발 등판한 날 득점권 안타 +3%' },
  { id: 'tw_rest', n: '회복 루틴', c: 40, req: { we: 58 }, d: '매달 피로 −1.5' }
];
/* 효과는 전체 특성 배율(TR_SCALE)로 줄어들어 들어가니까 설명 숫자도 똑같이 맞춤 (피로 숫자는 배율 안 받음) */
function twScaleD(d) { if (!/안타|홈런|삼진|볼넷/.test(d)) return d; return d.replace(/([+−-])(\d+(?:\.\d+)?)(%p?)/g, (m, sg, n, u) => { const v = Math.round(parseFloat(n) * TR_SCALE * 10) / 10; return sg + (v % 1 ? v.toFixed(1) : String(v)) + u; }); }
TWSK_T.forEach(s => { s.d = twScaleD(s.d); });
/* 11/30 유저: 특성 목록은 기존처럼 낮은 숫자 → 높은 숫자 순 (전용 특성이 중간에 뭉쳐 들어가던 것) — 같은 숫자면 기존 특성 뒤에 */
TWSK_T.slice().sort((x, y) => x.c - y.c).forEach(s => { if (SKILLS.some(x => x.id === s.id)) return; let i = SKILLS.findIndex(x => (x.c || 0) > s.c); if (i < 0) i = SKILLS.length; SKILLS.splice(i, 0, { ...s, t: 'T' }); });
{
  const spF = () => (ME && ME.ppos === 'SP' ? .2 : 0), twg = () => !!(S && S._TWG);
  TR.push(
    { id: 'tw_rhythm', n: '이도류 리듬', t: 'B', c: 30, req: {}, d: '', a: { hit: .02 }, f: spF, c_: twg },
    { id: 'tw_self', n: '스스로 돕는 자', t: 'B', c: 35, req: {}, d: '', a: { hr: 1.1 }, f: spF, c_: twg },
    { id: 'tw_readP', n: '투수의 눈', t: 'B', c: 30, req: {}, d: '', a: { k: -.015, bb: .008 }, f: .6, c_: x => !x.fast },
    { id: 'tw_readB', n: '타자의 눈', t: 'P', c: 30, req: {}, d: '', a: { hit: -.015, k: .008 }, f: .3, c_: x => x.risp },
    { id: 'tw_power', n: '힘이 실린 공', t: 'P', c: 35, req: {}, d: '', a: { hr: .92 }, f: 1, c_: () => true },
    { id: 'tw_fall', n: '가을의 이도류', t: 'B', c: 55, req: {}, d: '', a: { hit: .015 }, f: 0, c_: x => x.big },
    { id: 'tw_fall', n: '가을의 이도류', t: 'P', c: 55, req: {}, d: '', a: { hit: -.015 }, f: 0, c_: x => x.big },
    { id: 'tw_star', n: '이도류 스타', t: 'B', c: 70, req: {}, d: '', a: { hit: .01, hr: 1.03 }, f: 1, c_: () => true },
    { id: 'tw_star', n: '이도류 스타', t: 'P', c: 70, req: {}, d: '', a: { hit: -.008, k: .005 }, f: 1, c_: () => true },
    { id: 'tw_dh', n: '지명타자의 날', t: 'B', c: 30, req: {}, d: '', a: { hit: .015 }, f: () => (ME && ME.ppos === 'SP' ? .8 : 1), c_: () => !twg() },
    { id: 'tw_arm', n: '야수의 어깨', t: 'P', c: 35, req: {}, d: '', a: { k: .01 }, f: 1, c_: () => true },
    { id: 'tw_rbi', n: '내가 지킨다', t: 'B', c: 35, req: {}, d: '', a: { hit: .03 }, f: () => (ME && ME.ppos === 'SP' ? .06 : 0), c_: x => !!(x && x.risp) && twg() }
  );
}
function twSkillSet() {
  /* 11/30 유저: 특성은 기존 로직 그대로 — 타자 특성 전부 + 투수 특성 전부 + 투타겸업 전용 (예전엔 타자 10·투수 10개만 골라 쪼개 썼음) · 지명타자 겸업은 수비 특성 제외 */
  const out = new Set(); SKILLS.forEach(s => { if (s.neg) return; if (s.t === 'B' || s.t === 'P' || s.t === 'T' || s.t === 'A') { if (twDH() && /^(glove|laser)$/.test(s.id)) return; out.add(s.id); } });
  return out;
}
/* 배울 수 있는지: 투타겸업은 위 32개만 (조건은 그대로) */
{
  const _roTW = reqOk;
  reqOk = function (s) {
    if (!(ME && ME.tw) || !s) return _roTW.apply(this, arguments);
    if (!twSkillSet().has(s.id)) return false;
    for (const k in (s.req || {})) { const v = ['we', 'men', 'dur'].includes(k) ? ME.hid[k] : E(k); if (v < s.req[k]) return false; }
    return true;
  };
}
/* 능력치 화면 특성 목록·개수: 그리는 동안만 투타겸업 풀로 바꿔 보여줌 */
{
  const _vsSK = vStats;
  vStats = function () {
    if (!(ME && ME.tw)) return _vsSK.apply(this, arguments);
    const set = twSkillSet(), keep = SKILLS.map(s => s.t);
    try { SKILLS.forEach(s => { if (s.neg) return; s.t = set.has(s.id) ? ME.type : 'X'; }); return _vsSK.apply(this, arguments); }
    finally { SKILLS.forEach((s, i) => { s.t = keep[i]; }); }
  };
}

/* 드래프트: 투타겸업은 스카우트가 더 나은 쪽(타자/투수)으로 평가 — 일반 포지션과 비슷하게 골고루 지명되도록 */
{
  const _deTW = draftEvent;
  draftEvent = function () {
    if (!(ME && ME.tw)) return _deTW.apply(this, arguments);
    const oB = ovrE(), oP = twCtx(1, () => ovrE());
    const _ov = ovrE, _cp = careerPerf, _dv = draftVol;
    try {
      ovrE = function () { return Math.max(oB, oP); };
      draftVol = function (lv) { let b = 0, p = 0; try { b = _dv.call(this, lv); } catch (e) {} try { p = twCtx(1, () => _dv.call(this, lv)); } catch (e) {} return Math.max(b, p) + 2 - (ME.dh0 ? 1.1 : 0); /* 지명타자 겸업은 수비 평가가 없어서 지명 점수 살짝 ↓ (일반 지명타자 DRA836.DH −2와 맞춤) · (11/29 지명 시뮬: +6일 땐 이도류 1순위 63% vs 일반 37% → +2로) 투타겸업은 경기 수가 갈려 성적·출전 볼륨이 깎이는 만큼 스카우트 가산 (일반 포지션과 비슷한 분포) */ };
      careerPerf = function (lv) { let b = 0, p = 0; try { b = _cp.call(this, lv); } catch (e) {} try { p = twCtx(1, () => _cp.call(this, lv)); } catch (e) {} return Math.max(b, p); };
      return _deTW.apply(this, arguments);
    } finally { ovrE = _ov; careerPerf = _cp; draftVol = _dv; }
  };
}

/* ===================== 투타겸업: 반기 성적표 · 시즌 결산 — 타격 / 투구 따로 ===================== */
function twPhaseTbls(r, lk, pn) {
  const gB = Object.values(r.games).find(x => x.lvk === lk && x.kind !== 'P'), gP = Object.values(r.games).find(x => x.lvk === lk && x.kind === 'P');
  const t = yearTot(r.y, [lk]);
  const tb = phaseStatTbl([[pn, gB && gB.m], ['시즌', t.b]], false), tp = phaseStatTbl([[pn, gP && gP.m], ['시즌', t.p]], true);
  if (!tb && !tp) return '';
  return (tb ? `<div class="ptop-k">타자 성적</div>${tb}` : '') + (tp ? `<div class="ptop-k" style="margin-top:6px">투수 성적</div>${tp}` : '');
}
{
  const _ptTW = phaseTopHtml;
  phaseTopHtml = function () {
    if (!(ME && ME.tw) || TWP === 1) return _ptTW.apply(this, arguments);
    try {
      const r = S.report; if (!r || !(r.ph === 1 || r.ph === 2)) return '';
      if (S.stage === 'hs' || S.stage === 'univ') { const tt = twPhaseTbls(r, S.stage, PHASE[r.ph]); return tt ? `<div class="ptop">${tt}</div>` : ''; }
      if (S.stage !== 'pro' || !S.pro || S.pro.dev) return '';
      const lg = S.pro.league; if (!['KBO', 'MLB', 'NPB'].includes(lg)) return '';
      const tt = twPhaseTbls(r, lg, PHASE[r.ph]); if (!tt) return '';
      /* 원래 화면(팀 순위 포함)을 받아서 성적표 부분만 갈아 끼움 — 타격 기록이 없으면 원래 함수가 빈 값을 주니 순위표는 투수 쪽에서 */
      let h = twCtx(0, () => _ptTW.apply(this, arguments)); if (!h) h = twCtx(1, () => _ptTW.apply(this, arguments));
      const k0 = h.indexOf('내 성적</div>'); const a = h.indexOf('<div class="tblw">', k0), b = h.indexOf('</table></div>', a) + 14;
      if (k0 < 0 || a < 0 || b < 14) return `<div class="ptop"><div class="ptop-k">${r.y} ${PHASE[r.ph]} 내 성적</div>${tt}</div>`;
      return h.slice(0, a) + tt + h.slice(b);
    } catch (e) { return _ptTW.apply(this, arguments); }
  };
}

/* 칸 안 값 글자 폭(한글 1 · 숫자·영문 .6 · 공백 .3) → 2.4칸 넘으면 글자 크기만 줄이고 줄바꿈 X */
function twFit(v, lab) { const t = String(v == null ? '' : v); let u = 0; for (const c of t) u += /[가-힣]/.test(c) ? 1.02 : c === ' ' ? .3 : /[A-Z]/.test(c) ? .7 : .6; return `<i style="font-style:normal;white-space:nowrap;line-height:1;font-size:min(1em, calc(100cqw / ${Math.max(1, u + .15).toFixed(2)}))">${t}</i>`; }
/* 가을 성적 표 (투구·타격) — 칸 이름 위 · 숫자 아래, 줄마다 왼쪽에 투구/타격 */
function twPsTable(ps) {
  const b = ps.b || {}, p = ps.p || {}, row = (lab, L) => `<div style="display:flex;align-items:center;gap:8px"><div style="flex:0 0 auto;font-size:.7rem;font-weight:800;color:#c9d3ea;background:rgba(255,255,255,.08);border-radius:6px;padding:3px 7px">${lab}</div><div style="flex:1;display:grid;grid-template-columns:repeat(${L.length},1fr);row-gap:2px;text-align:center">${L.map(([k]) => `<span style="font-size:.62rem;color:#8f9bb8;white-space:nowrap">${k}</span>`).join('')}${L.map(([, v]) => `<b style="font-size:.95rem;font-variant-numeric:tabular-nums;white-space:nowrap">${v}</b>`).join('')}</div></div>`;
  let t = '';
  if (p.G) t += row('투구', [['경기', p.G], ['승-패', `${p.W || 0}-${p.L || 0}`], ...(p.SV ? [['세이브', p.SV]] : []), ['ERA', p.outs ? era(p) : '-'], ['이닝', ip(p.outs || 0)], ['탈삼진', p.K || 0]]);
  if (b.G) t += row('타격', [['경기', b.G], ['타율', b.AB ? avg(b) : '-'], ['홈런', b.HR || 0], ['타점', b.RBI || 0], ['OPS', b.PA ? ops(b) : '-']]);
  return `<div style="background:rgba(0,0,0,.25);border-radius:10px;padding:10px 8px;display:flex;flex-direction:column;gap:10px">${t}</div>`;
}
function twRecapSplit(y, lg) {
  const rows = S.rows.filter(r => r.y === y && r.lv === lg), b = blankB(), p = blankP();
  let o = 0, d = 0, wp = 0;
  rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); const x = twCtx(0, () => bWARsplit(r.b, r.lv)); o += x.o; d += x.d; wp += twSide('P', () => rowWAR(r)); });
  const wb = rows.reduce((a, r) => a + twSide('B', () => rowWAR(r)), 0);
  const ab = twCtx(0, () => advB(b, lg)), apP = advP(p, lg), dh = twDH() || (S.dhNow && !(ME.bpos && ME.bpos !== 'DH'));
  const sg1 = v => (Math.abs(v) < .05 ? '0.0' : (v > 0 ? '+' : '') + v.toFixed(1));
  const off = b.PA ? [['타율', avg(b)], ['홈런', b.HR], ['타점', b.RBI], ['득점', b.R], ['안타', b.H], ['도루', b.SB], ['출루율', obp(b)], ['장타율', slg(b)], ['OPS', ops(b)], ['wRC+', ab.wrc], ['볼넷', b.BB], ['oWAR', o.toFixed(1)]] : null;
  const def = b.PA ? (dh ? null : [['포지션', POS[ME.bpos] || POS[ME.pos] || '-'], ['실책', b.E || 0], ['수비 득점', (x => (x > 0 ? '+' : '') + x)(Math.round(d * 10))], ['dWAR', sg1(d)]]) : null;
  const pit = p.outs ? [['경기', p.G], ...(p.GS ? [['선발', p.GS]] : []), ['승-패', `${p.W}-${p.L}`], ...(p.SV ? [['세이브', p.SV]] : []), ['ERA', era(p)], ['이닝', ip(p.outs)], ['탈삼진', p.K], ['WHIP', apP.whip.toFixed(2)], ['FIP', apP.fip.toFixed(2)], ['K/9', apP.k9.toFixed(1)], ['pWAR', wp.toFixed(1)]] : null;
  return { off, def, dh: !!dh && !!b.PA, pit, wb, wp };
}
{
  const _vsrTW = vSeasonRecap;
  vSeasonRecap = function (q) {
    let h = _vsrTW.apply(this, arguments);
    try {
      if (!q || !q.tw || q.has1 === false) return h;
      const T = q.tw, tiles = L => `<div class="srec-tiles">${L.map(([k, v]) => `<div style="container-type:inline-size"><span>${twFit(k)}</span><b style="display:flex;align-items:center;justify-content:center;height:1.3em;line-height:1">${twFit(v)}</b></div>`).join('')}</div>`;
      /* 12/1 유저: '유격수'·'타자 WAR'처럼 글자가 길면 칸 안에서 줄바꿈돼 그 칸만 커지던 것 → 줄바꿈 X · 긴 값은 글자 크기만 곡선으로 줄임 · WAR 칸 이름은 짧게 */
      let box = `<div class="srec-k">나의 시즌 · 투타 합계 WAR</div>${tiles([['합계', (T.wb + T.wp).toFixed(1)], ['타자', T.wb.toFixed(1)], ['투수', T.wp.toFixed(1)]])}`;
      if (T.off) box += `<div class="srec-k" style="margin-top:12px">타자 기록 · 공격</div>${tiles(T.off)}`;
      if (T.def) box += `<div class="srec-k" style="margin-top:12px">타자 기록 · 수비</div>${tiles(T.def)}`;
      else if (T.dh) box += `<div class="srec-k" style="margin-top:12px">타자 기록 · 수비</div><div class="srec-sub">지명타자라 수비 기록이 없어요.</div>`;
      if (T.pit) box += `<div class="srec-k" style="margin-top:12px">투수 기록</div>${tiles(T.pit)}`;
      /* 12/1 유저: 가을 성적이 타격 줄글 하나만 나오던 것 → 투구·타격 둘 다, 표로 */
      h = h.replace(/<div class="srec-k" style="margin-top:12px">가을 성적<\/div>(<div class="srec-sub">[^<]*<\/div>)+/g, '');
      try { const ps = S.postY && S.postY[q.y]; if (ps && ((ps.b && ps.b.G) || (ps.p && ps.p.G))) box += `<div class="srec-k" style="margin-top:12px">가을 성적</div>` + twPsTable(ps); } catch (e) {}
      const i = h.indexOf('<div class="srec-k">나의 시즌'); if (i < 0) return h;
      const j = h.indexOf('</div></div>', h.indexOf('srec-tiles', i)) + 12;
      return h.slice(0, i) + box + h.slice(j);
    } catch (e) { return h; }
  };
}

/* ===================== 투타겸업 댓글 확장 (커뮤니티 말투 패턴 공부 → 포지션 조합별 · 잘하면 빨고 못하면 까는) =====================
   · 포지션 조합: 포수+선발, 1루수+선발, 중견수+선발 … 불펜이면 {r}이 '마무리/불펜'으로 바뀜
   · 실명·지역·팀 비하 없음, 예전 댓글이랑 새 댓글은 한 풀에서 같이 섞여서 고르게 나옴 */
TWCM.both.push(
  ['투수만 해도 에이스 타자만 해도 주전인데 그걸 둘 다 함', ['반칙 아니냐 이거']],
  ['규정이닝 규정타석 둘 다 노리는 놈은 처음 본다', ['둘 다 채우면 그냥 레전드']],
  ['이도류 회의론자였는데 반성합니다', ['나도 조용히 입 닫음']],
  ['하나만 하라던 전문가들 다 어디 갔냐', ['방송 나와서 사과해라 ㅋㅋ']],
  ['상대팀 입장에선 타석에서도 마운드에서도 만나니까 지옥이다', ['전력분석원 야근 확정']],
  ['코리안 이도류 드디어 나왔다', ['국대 라인업 짜기 편해짐 ㅋㅋ']]);
TWCM.none.push(
  ['개나소나 이도류 한다고 하니까 이렇게 되지', ['이도류는 아무나 하는 게 아니라니까']],
  ['이도저도 아닌 반쪽짜리 두 개', ['반쪽 두 개면 하나 아니냐 ㅋㅋ', '그게 계산이 그렇게 안 됨']],
  ['투수도 애매 타자도 애매 어디 쓰냐', ['감독도 머리 아플 듯']],
  ['일도류로 돌아가라 제발', ['하나만 제대로 해도 충분한데']],
  ['이도류 효율 최악인 거 증명 중', ['피로는 두 배 성적은 반']],
  ['둘 다 하니까 둘 다 못하지 당연한 결과', ['훈련 시간이 남아도는 것도 아니고']],
  ['이도류 놀이 그만하고 하나 골라라', ['구단이 결단해야 함']],
  ['타석에선 삼진 마운드에선 볼넷 바쁘다 바빠', ['혼자서 경기 망치는 법 ㅋㅋ']],
  ['그 시간에 하나라도 제대로 했으면 지금쯤 주전이다', ['이건 진짜 맞는 말']],
  ['부상만 당하지 마라 반쪽 되기 전에', ['몸 망가지면 둘 다 끝임']]);
TWCM.bat.push(
  ['타자로는 인정 투수는 글쎄', ['마운드 올라가면 불안함']],
  ['타자 전향 각 나왔다', ['투수 미련 버리면 홈런왕도 노림']],
  ['투수 하라는 사람 타자 하라는 사람 또 싸움 남 ㅋㅋ', ['이번엔 타자파 승리']],
  ['마운드 올라갈 때마다 투수코치 한숨 소리 들림', ['방망이 잡을 땐 웃고 있음 ㅋㅋ']]);
TWCM.pit.push(
  ['투수 전념 각이다 방망이는 접자', ['마운드에선 진짜 무서운데']],
  ['타석 들어설 때마다 타격코치 한숨', ['투수가 이 정도 치면 잘 치는 거긴 함']],
  ['투수 하라는 사람 타자 하라는 사람 싸움 이번엔 투수파 승', ['방망이는 취미로 ㅋㅋ']]);
TWCM.game_both.push(
  ['자기가 던지고 자기가 쳐서 이김 ㅋㅋ', ['북 치고 장구 치고']],
  ['타선이 못 쳐서 본인이 직접 쳤다', ['야수들 반성해라 ㅋㅋ']],
  ['오늘 상대팀은 한 사람한테 졌다', ['9명이 1명한테 짐']]);
TWCM.game_none.push(
  ['홈런도 맞고 삼진도 당하고 혼자 다 했네', ['오늘은 쉬어라 제발']],
  ['이도저도류 오늘도 출근', ['퇴근 좀 빨리 하자']]);
TWCM.praise.push(
  ['개나소나 이도류 한다던 놈들 이 선수 보고 다 접었다', ['진짜는 이렇게 하는 거다']],
  ['만화도 이렇게 쓰면 개연성 없다고 욕먹는다', ['작가 나와라 ㅋㅋ']],
  ['이도류라는 말이 이 선수 고유명사가 됐다', ['교과서에 실어야 함']]);
TWCM.ama = [
  ['고교 이도류는 많아도 프로까지 가는 건 드물다', ['얘는 혹시 모르지']],
  ['스카우트들 투수로 볼지 타자로 볼지 싸움 났겠다', ['둘 다 보는 구단도 있을 듯']],
  ['고교 무대에선 혼자 야구 하는 수준', ['프로 가면 하나 골라야 할 수도']],
  ['던지고 치고 고등학생 맞냐', ['몸 관리만 잘하면 된다']],
  ['고교 때 이도류 했던 애들 대부분 프로 가면 하나만 하던데', ['얘는 끝까지 둘 다 했으면 좋겠다']]];

/* 포지션 조합 댓글 ({r} = 선발/마무리/불펜) */
const TWPOS = {
  C: ['포수 마스크 쓰다가 다음 날 {r}로 마운드 오르는 놈', '볼배합은 혼자 다 함 사인 낼 필요가 없음 ㅋㅋ', '포수가 투수 마음 제일 잘 안다더니 진짜네', '무릎 남아나냐 포수에 {r}까지', '어제 받던 공을 오늘은 던지는 남자', '포수 겸 {r} 이건 3도류 아니냐'],
  '1B': ['1루 미트 벗고 투수 글러브 끼는 거 보면 웃김', '견제구 던지고 본인이 받으러 가야 할 판 ㅋㅋ', '1루가 수비 부담 적어서 겸업엔 딱이긴 함', '1루수 겸 {r} 거포 투수 탄생'],
  '2B': ['2루수 겸 {r} 이게 되네', '병살 플레이하던 손으로 커브 던짐 ㅋㅋ', '키스톤 콤비 한 명이 마운드에 있음'],
  '3B': ['핫코너에서 어깨 증명하더니 마운드에서도 증명', '3루 송구 보면 구속 나오는 이유 알겠다', '3루수 겸 {r} 강견은 어디서든 통한다'],
  SS: ['유격수에 {r}까지 하면 체력 괴물이다', '유격수 어깨면 마운드 가도 되지 ㅋㅋ', '내야 사령관이 마운드 사령관까지 겸업', '유격수 겸 {r} 이건 게임에서도 안 됨'],
  LF: ['좌익수 알바 겸 {r} ㅋㅋ', '좌익수 보다가 마운드로 출근', '외야에서 뛰던 다리로 투구 밸런스 잡음'],
  CF: ['중견수로 뛰어다니다 마운드 올라가면 다리 안 풀리냐', '중견수 수비범위로 번트 수비도 다 함 ㅋㅋ', '외야 송구 보면 투수 할 만하다 싶었다', '중견수 겸 {r} 체력 실화냐'],
  RF: ['우익수 레이저 그대로 마운드로 가져감', '외야에서 홈 보살하던 팔로 직구 꽂음', '우익수 겸 {r} 어깨 하나는 확실하다'],
  DH: ['{r}+지명타자 딱 이도류 정석 롤', '수비는 안 하니까 체력은 투구에 몰빵', '지명타자가 본업이 아님 마운드가 본업 ㅋㅋ', '지명타자로 나오는 날은 다음 등판 준비하는 날']
};
function twPosLine(bad) {
  try {
    const pos = twDH() ? 'DH' : (ME.bpos || ME.pos), L = TWPOS[pos]; if (!L) return null;
    const rp = ME.ppos === 'CL' ? '마무리' : ME.ppos === 'SP' ? '선발' : '불펜';
    const U = S._twU = S._twU || {};
    const PR = /잘 안다더니|혼자 다 함|증명|통한다|확실하다|꽂음|레이저|할 만하다/; /* 12/1: 칭찬형 — 무너진 날엔 X */
    const C = L.map(t => t.replace(/\{r\}/g, rp)).filter(t => (!U[t] || S.y - U[t] >= 3) && !seenHas(josaFix(t)) && !(bad && PR.test(t)));
    if (!C.length) return null;
    const t = pick(C); U[t] = S.y; seenAdd(josaFix(t));
    return mkC(josaFix(t), R() < .5 ? [{ nk: pick(NICKS), t: pick(['ㄹㅇ ㅋㅋ', '이게 되는 게 신기함', '몸이 두 개냐', '부럽다 재능', '관리만 잘해 주자']), up: ri(20, 500) }] : [], { up: ri(800, 4500) });
  } catch (e) { return null; }
}
{
  const _arTW2 = article;
  article = function (head, body, tone, x) {
    const r = _arTW2.apply(this, arguments);
    try {
      if (!(ME && ME.tw)) return r;
      const a = S.arts && S.arts[0]; if (!a || !Array.isArray(a.cm)) return r;
      const twArt = x && (x.twk || x.tw === 1);
      /* 포지션 조합: 12/1 유저 "시즌 결산엔 안 어울리고 경기 댓글에 어울림" → 결산(twk) 기사 X · 등판 경기 기사 30% · 다른 기사 5% */
      const gameTW = x && x.tw === 1 && x.ipO != null && !x.twk, badTW = /^(bad|loss|crit|psLose)/.test(String(tone || '')) || (x && (x.ra || 0) >= 4);
      if (!(x && x.twk) && S.stage === 'pro' && R() < (gameTW ? .3 : .05)) { const c = twPosLine(badTW); if (c) a.cm.splice(Math.min(a.cm.length, ri(1, 3)), 0, c); }
      /* 아마추어(고교·대학) 투타 기사 */
      if (twArt && (S.stage === 'hs' || S.stage === 'univ') && R() < .6) { const add = twLines('ama', 1); add.forEach(c => a.cm.splice(Math.min(a.cm.length, 2), 0, c)); }
    } catch (e) {}
    return r;
  };
}

/* 회복 루틴: 매달 피로 −1.5 (시뮬: −3이면 겸업이 단일 포지션보다 세져서 줄임) */
{
  const _msRest = monthStep;
  monthStep = function (rep) { const r = _msRest.apply(this, arguments); try { if (ME && ME.tw && sk('tw_rest') && S.stage !== 'ret') ME.fat = cl(ME.fat - 1.5, 0, 100); } catch (e) {} return r; };
}

/* ===================== 이도류 이벤트 추가 (고교 포함 · 선택지마다 장단점 · 거절해도 팀 분위기는 안 떨어짐) ===================== */
TWEV.push(
  { id: 'hsAce', c: () => S.stage === 'hs' && S.phase > 0, f: () => ({ title: '에이스 겸 4번 타자', text: `토너먼트 8강. ${S.coach || '감독'}이 말한다. "오늘도 선발이고 4번이다. 어제 90개 던진 거 알지만 너 아니면 안 된다."`, ch: [
    { t: '던지고 친다', s: '감독 신뢰↑ · 인기↑ · 피로↑↑', fx: { coach: 4, fame: 2, fat: 10 }, r: '마운드와 타석을 오가며 끝까지 버텼다. 어깨가 화끈거린다.' },
    { t: '투구 수는 지키고 타석만 선다', s: '피로 조금↑ · 감독 신뢰 조금↓', fx: { fat: 3, coach: -1 }, r: '"오늘은 방망이로 돕겠습니다." 감독은 잠시 생각하다 고개를 끄덕였다.' }] }) },
  { id: 'hsScout', c: () => S.stage === 'hs' && age() >= 17, f: () => ({ title: '스카우트의 질문', text: '경기 후 프로 스카우트가 다가왔다. "솔직히 묻자. 프로 가면 투수 할 거냐, 타자 할 거냐?"', ch: [
    { t: '"둘 다 합니다"', s: '인기↑ · 멘탈 조금↑ · 감독 신뢰 조금↓', fx: { fame: 3, men: 1, coach: -1 }, r: '스카우트는 수첩에 뭔가를 한참 적었다. "재밌는 친구네."' },
    { t: '"구단이 원하는 대로 하겠습니다"', s: '감독 신뢰↑ · 인기 조금↓', fx: { coach: 2, fame: -1 }, r: '무난한 대답이었다. 스카우트는 웃으며 명함을 건넸다.' }] }) },
  { id: 'pen', c: () => S.stage === 'pro' && S.phase > 0 && ME.ppos === 'SP', f: () => ({ title: '불펜 대기 요청', text: '불펜이 바닥났다. 투수코치가 묻는다. "선발 사이에 오늘 한 이닝만 대기해 줄 수 있어?"', ch: [
    { t: '대기한다', s: '감독 신뢰↑ · 피로↑', fx: { coach: 3, fat: 7 }, r: '불펜에서 몸을 풀며 9회를 기다렸다.' },
    { t: '다음 선발 준비를 이유로 고사한다', s: '피로↓ · 감독 신뢰 조금↓', fx: { fat: -4, coach: -1 }, r: '"다음 등판에 100% 맞추겠습니다." 코치도 이해했다.' }] }) },
  { id: 'clash', c: () => S.stage !== 'ret' && S.phase === 0, f: () => ({ title: '시간표가 겹쳤다', text: '오늘 오후 특타 일정과 불펜 피칭 일정이 같은 시간에 잡혔다.', ch: [
    { t: '특타에 간다', s: '컨택↑ · 제구 조금↓', fx: { stat: { con: 1, ctl: -0.5 } }, r: '배팅 케이지에서 공 200개를 쳤다.' },
    { t: '불펜 피칭에 간다', s: '제구↑ · 컨택 조금↓', fx: { stat: { ctl: 1, con: -0.5 } }, r: '포수 미트에 공 60개를 꽂았다.' },
    { t: '반반 나눠서 한다', s: '피로↑ · 둘 다 조금씩', fx: { fat: 5, stat: { con: 0.5, ctl: 0.5 } }, r: '정신없이 오갔다. 몸은 피곤해도 둘 다 챙겼다.' }] }) },
  { id: 'critic', c: () => S.stage === 'pro' && S.rel.fame >= 15, f: () => ({ title: '해설위원의 혹평', text: '중계 해설위원이 방송에서 말했다. "이도류가 아니라 이도저도류예요. 하나만 하는 게 맞습니다."', ch: [
    { t: '경기로 대답한다', s: '멘탈↑ · 피로 조금↑', fx: { men: 2, fat: 3 }, r: '아무 말 없이 다음 경기를 준비했다.' },
    { t: 'SNS에 짧게 반박한다', s: '인기↑ · 감독 신뢰↓', fx: { fame: 4, coach: -3 }, r: '"보여 드리겠습니다." 한 줄이 순식간에 퍼졌다.' }] }) },
  { id: 'cleanup', c: () => S.stage === 'pro' && S.phase > 0 && S.rel.coach >= 55, f: () => ({ title: '선발 겸 4번 타자', text: `오늘 라인업 카드에 이름이 두 번 적혔다. 선발 투수, 그리고 4번 타자. ${S.coach || '감독'}이 묻는다. "부담되면 6번으로 내릴까?"`, ch: [
    { t: '4번 그대로 간다', s: '인기↑ · 피로↑', fx: { fame: 4, fat: 6 }, r: '1회 초 마운드, 1회 말 4번 타석. 관중석이 들썩였다.' },
    { t: '6번으로 내려 달라고 한다', s: '피로 조금↑ · 인기 그대로', fx: { fat: 3 }, r: '투구에 조금 더 집중하기로 했다.' }] }) },
  { id: 'kid', c: () => S.stage === 'pro' && S.rel.fame >= 20, f: () => ({ title: '어린 팬의 편지', text: '구단으로 편지가 왔다. "저도 커서 던지고 치는 선수가 될래요!" 리틀야구 유니폼 사진이 함께 들어 있다.', ch: [
    { t: '직접 답장을 쓴다', s: '멘탈↑ · 인기 조금↑ · 피로 조금↑', fx: { men: 2, fame: 1, fat: 2 }, r: '"던지는 것도 치는 것도 즐겁게 하렴." 정성껏 적어 보냈다.' },
    { t: '구단을 통해 사인볼을 보낸다', s: '인기 조금↑', fx: { fame: 1 }, r: '사인볼 두 개를 보냈다. 하나엔 투수, 하나엔 타자라고 적었다.' }] }) },
  { id: 'count', c: () => S.stage === 'pro' && S.phase > 0 && ME.fat >= 30, f: () => ({ title: '트레이너의 데이터', text: '트레이닝 파트가 보고서를 내밀었다. "타석 수와 투구 수를 합치면 리그에서 몸을 제일 많이 쓰는 선수예요. 이번 달은 줄입시다."', ch: [
    { t: '타석을 줄인다', s: '피로↓ · 감독 신뢰 조금↓', fx: { fat: -7, coach: -1 }, r: '이번 달은 등판 전날 타석을 쉬기로 했다.' },
    { t: '투구 수를 줄인다', s: '피로↓ · 성장 포인트 조금↓', fx: { fat: -7, xp: -1 }, r: '등판마다 투구 수 상한을 10개 낮췄다.' },
    { t: '지금처럼 간다', s: '감독 신뢰↑ · 피로↑', fx: { coach: 2, fat: 5 }, r: '"아직 괜찮습니다." 보고서를 덮었다.' }] }) }
);

/* v871: 이도류 이벤트 더 (실제 있을 법한 것들) */
TWEV.push(
  { id: 'ice', c: () => S.stage === 'pro' && S.phase > 0, f: () => ({ title: '아이싱 중 대타 요청', text: '6이닝 던지고 어깨에 얼음을 감고 있는데, 9회 동점 상황에서 코치가 뛰어왔다. "대타 나갈 수 있어?"', ch: [
    { t: '얼음 풀고 배트 잡는다', s: '인기↑ · 감독 신뢰↑ · 피로↑', fx: { fame: 3, coach: 2, fat: 6 }, r: '관중석이 술렁였다. 어깨에 얼음 자국이 선명한 채로 타석에 섰다.' },
    { t: '오늘은 어깨부터 챙긴다', s: '피로↓ · 멘탈↑', fx: { fat: -5, men: 1 }, r: '"현명한 판단이다." 코치가 다른 대타를 불렀다.' }] }) },
  { id: 'limit', c: () => S.stage === 'pro' && S.phase === 0, f: () => ({ title: '구단의 이닝 관리 계획', text: '트레이닝 파트가 올 시즌 투구 이닝 상한을 정하자고 한다. 그만큼 타석은 더 준다고.', ch: [
    { t: '계획대로 관리 받는다', s: '피로↓↓ · 감독 신뢰↑ · 인기 조금↓', fx: { fat: -10, coach: 2, fame: -1 }, r: '등판 간격표가 라커에 붙었다. 몸이 가볍다.' },
    { t: '"던질 수 있을 때 던지겠습니다"', s: '인기↑ · 피로↑', fx: { fame: 3, fat: 6 }, r: '트레이너가 한숨을 쉬었다. 팬들은 환호했다.' }] }) },
  { id: 'diet', c: () => S.stage === 'pro', f: () => ({ title: '하루 여섯 끼', text: `구단 영양사가 "둘 다 하려면 하루 6끼는 먹어야 한다"며 식단표를 내밀었다. 비용은 ${money(150)}.`, ch: [
    { t: '식단표대로 먹는다', s: `피로↓ · 돈 -${money(150)}`, fx: { fat: -6, money: -150 }, r: '닭가슴살, 고구마, 또 닭가슴살. 그래도 몸이 버틴다.' },
    { t: '먹고 싶은 거 먹는다', s: '멘탈↑ · 피로 조금↑', fx: { men: 2, fat: 2 }, r: '삼겹살은 진리다. 내일 웨이트로 태우자.' }] }) },
  { id: 'gloves', c: () => S.stage === 'pro' && S.rel.fame >= 15, f: () => ({ title: '글러브 두 개', text: '팬 사인회에 투수 글러브랑 야수 글러브를 하나씩 들고 온 아이가 "둘 다 사인해 주세요" 한다.', ch: [
    { t: '둘 다 정성껏 사인', s: '인기↑ · 피로 조금↑', fx: { fame: 3, fat: 2 }, r: '아이가 "저도 둘 다 할 거예요!" 하고 뛰어갔다.' },
    { t: '하나씩만, 줄이 길다', s: '멘탈↑', fx: { men: 1 }, r: '줄은 빨리 줄었다. 아이는 그래도 웃었다.' }] }) },
  { id: 'overlap', c: () => S.stage !== 'ret' && S.phase > 0, f: () => ({ title: '불펜 피칭이랑 특타가 겹쳤다', text: '오늘 오후 불펜 피칭 50개, 그 시간에 타격 코치가 잡은 특타가 겹쳤다.', ch: [
    { t: '불펜 피칭에 간다', s: '구위 조금↑ · 타격 감각 조금↓', fx: { stat: { stf: .5, con: -.3 } }, r: '포수 미트 소리가 좋다. 타격 코치는 아쉬워했다.' },
    { t: '특타에 간다', s: '컨택 조금↑ · 구위 조금↓', fx: { stat: { con: .5, stf: -.3 } }, r: '배팅 케이지에서 땀을 쏟았다. 투수 코치는 아쉬워했다.' }] }) },
  { id: 'lead', c: () => S.stage === 'pro' && S.phase > 0 && S.rel.fame >= 30, f: () => ({ title: '선발 투수 겸 1번 타자', text: '감독이 오늘 라인업을 보여 준다. "선발 투수, 1번 타자." 1회 초에 치고 1회 말에 던진다.', ch: [
    { t: '좋습니다, 가 봅시다', s: '인기↑↑ · 피로↑', fx: { fame: 5, fat: 7 }, r: '플레이볼 첫 타석에 서고, 몇 분 뒤 마운드에 섰다. 중계진이 흥분했다.' },
    { t: '타순은 뒤로 빼 달라고 한다', s: '피로 조금↑ · 감독 신뢰↑', fx: { fat: 3, coach: 2 }, r: '"알겠다, 6번이다." 감독이 웃었다.' }] }) },
  { id: 'hsCoach', c: () => S.stage === 'hs' && S.grade >= 2 && S.m >= 5, f: () => ({ title: '감독님의 고민', text: '"전국대회에서 너 투수로만 쓸까, 타자로만 쓸까, 둘 다 할래?" 감독님이 진지하게 묻는다.', ch: [
    { t: '둘 다 하겠습니다', s: '인기↑ · 피로↑', fx: { fame: 3, fat: 6 }, r: '"그래, 해 봐라. 대신 아프면 바로 말해." ' },
    { t: '감독님 뜻에 따르겠습니다', s: '감독 신뢰↑↑ · 피로↓', fx: { coach: 4, fat: -4 }, r: '감독님이 어깨를 두드렸다. "그 말 들으니 든든하다."' }] }) },
  { id: 'meme', c: () => S.stage === 'pro' && S.rel.fame >= 25, f: () => ({ title: '"이도류 하루" 밈', text: '내 하루 일정표가 커뮤니티에 돌고 있다. "06:00 웨이트 08:00 불펜 13:00 특타 18:30 경기…" 댓글에 "사람 맞냐"가 줄줄이.', ch: [
    { t: '진짜 일정표를 인증한다', s: '인기↑↑ · 멘탈 조금↓', fx: { fame: 5, men: -1 }, r: '"실제론 더 빡셈" 한 줄에 커뮤니티가 뒤집혔다.' },
    { t: '못 본 척 넘긴다', s: '멘탈↑', fx: { men: 2 }, r: '밈은 며칠 만에 식었다. 일정은 그대로다.' }] }) }
);


/* 은퇴 카드: 투타겸업이면 통산 타격 / 투구 줄을 따로 (WAR도 나눠서) */
{
  const _vrcTW = vRetCard;
  vRetCard = function () {
    let h = _vrcTW.apply(this, arguments);
    try {
      if (!(ME && (ME.tw || ME.twEnd))) return h;
      const rows = S.rows.filter(r => PRO.includes(r.lv)), b = blankB(), p = blankP(); let wb = 0, wp = 0;
      rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); wb += twSide('B', () => rowWAR(r)); wp += twSide('P', () => rowWAR(r)); });
      const T = L => `<div class="rc-tiles">${L.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
      const box = `<div class="rc-sec">통산 · 총 WAR ${(wb + wp).toFixed(1)}</div>`
        + (b.PA ? `<div class="rc-sec" style="margin-top:4px">타자 성적</div>${T([['경기', b.G], ['타율', avg(b)], ['홈런', b.HR], ['타점', b.RBI], ['OPS', ops(b)], ['WAR', wb.toFixed(1)]])}` : '')
        + (p.outs ? `<div class="rc-sec" style="margin-top:4px">투수 성적</div>${T([['경기', p.G], ['승', p.W], ['ERA', era(p)], ['이닝', ip(p.outs)], ['탈삼진', p.K], ['WAR', wp.toFixed(1)]])}` : '');
      const i = h.indexOf('<div class="rc-tiles">'); if (i < 0) return h;
      const end = '</span></div></div>', j = h.indexOf(end, i); if (j < 0) return h;
      return h.slice(0, i) + box + h.slice(j + end.length);
    } catch (e) { return h; }
  };
}
/* 커리어 리캡: '숫자로 보는 커리어'를 타격 / 투구 두 장으로 */
{
  const _rsTW = recapSlides;
  recapSlides = function () {
    const sl = _rsTW.apply(this, arguments);
    try {
      if (!(ME && (ME.tw || ME.twEnd))) return sl;
      const i = sl.findIndex(x => x && x.ey === '숫자로 보는 커리어'); if (i < 0) return sl;
      const rows = S.rows.filter(r => PRO.includes(r.lv)), b = blankB(), p = blankP(); let wb = 0, wp = 0;
      rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); wb += twSide('B', () => rowWAR(r)); wp += twSide('P', () => rowWAR(r)); });
      const s1 = { ...sl[i], ey: '숫자로 보는 커리어 · 타자', nums: [[b.G, '경기'], [b.H, '안타'], [b.HR, '홈런'], [b.RBI, '타점'], [avg(b), '타율'], [wb.toFixed(1), '타자 WAR']] };
      const s2 = { ...sl[i], ey: '숫자로 보는 커리어 · 투수', nums: [[p.G, '경기'], [p.W, '승'], [p.K, '탈삼진'], [ip(p.outs), '이닝'], [era(p), '평균자책'], [wp.toFixed(1), '투수 WAR']] };
      sl.splice(i, 1, ...(p.outs ? [s1, s2] : [s1]));
    } catch (e) {}
    return sl;
  };
}

/* ===================== 이도류 버전: 은퇴 댓글 · 은퇴 카드 문장 · 작별 인사 =====================
   기존 은퇴 반응(커리어 급별)과 같은 방식으로 이도류 줄을 섞음 — 한 기사에 2~3개, 나머지는 기존 줄 */
function twCarTot() {
  const rows = S.rows.filter(r => PRO.includes(r.lv)), b = blankB(), p = blankP(); let wb = 0, wp = 0;
  rows.forEach(r => { addTo(b, r.b); addTo(p, r.p); wb += twSide('B', () => rowWAR(r)); wp += twSide('P', () => rowWAR(r)); });
  return { b, p, wb, wp, w: wb + wp, seasons: new Set(rows.map(r => r.y)).size };
}
function twPosN() { try { const k = twDH() ? 'DH' : (ME.bpos || ME.pos); return POS[k] || '야수'; } catch (e) { return '야수'; } }
{
  const _cmRetTW = comments;
  comments = function (tone, x) {
    let out = _cmRetTW.apply(this, arguments);
    try {
      if (tone !== 'retire' || !Array.isArray(out) || !(ME && (ME.tw || ME.twEnd))) return out;
      const T = twCarTot(), gn = giv(ME.name), hof = !!(S.ended && S.ended.hof), tier = hof || T.w >= 60 ? 3 : T.w >= 35 ? 2 : T.w >= 15 ? 1 : 0, pn = twPosN();
      const L = [];
      if (tier === 3) L.push(
        ['던지고 치는 걸 한 사람이 다 하던 시대가 끝났다', ['이런 선수 다시 나올까', '내 평생엔 못 볼 듯']],
        ['이도류라는 말은 이제 영원히 이 선수 이름으로 기억될 거다', ['교과서에 실어야 함']],
        [`마운드에서도 타석에서도 기립박수 받던 선수는 ${gn}가 처음이자 마지막일 듯`, ['둘 다 박수 받는 게 말이 되냐고']],
        ['영구결번 투수 번호냐 타자 번호냐 그냥 둘 다 해 줘라 ㅋㅋ', ['같은 번호였잖아 ㅋㅋ', '그래서 두 번 걸어야 함']],
        [`${gn} 보고 이도류 하겠다는 꼬마들 엄청 늘었다`, ['리틀야구 가면 다 투타겸업이래 ㅋㅋ']],
        [`통산 ${T.p.W}승 ${T.b.HR}홈런 이게 한 사람 기록이라니`, ['기록지 두 장짜리 선수', '숫자만 봐도 웃음 나온다']]);
      else if (tier === 2) L.push(
        ['던지고 치느라 남들 두 배로 뛰었다 진짜 고생 많았다', ['몸이 두 개인 줄 알았음']],
        ['이도류 한다고 욕도 많이 먹었는데 끝까지 해냈다', ['그 욕 다 실력으로 갚았지']],
        [`${pn} 겸 투수로 이만큼 한 거 다시 봐도 대단하다`, ['기록 찾아보니 더 대단함']],
        ['하나만 하라던 사람들 지금 와서 보면 다 틀렸다', ['둘 다 해서 이 커리어지']]);
      else if (tier === 1) L.push(
        ['투타 둘 다 해 본 선수 몇 없다 그것만으로도 박수', ['도전 자체가 멋있었다']],
        ['몸 버티는 데까지 둘 다 했다 존경한다', ['관리하느라 진짜 힘들었을 듯']],
        ['이도저도류라고 놀렸던 거 미안하다 고생 많았다', ['나도 사과함 ㅠㅠ']]);
      else L.push(
        ['결과는 아쉬웠어도 이도류 도전한 건 오래 기억할게', ['그 용기는 진짜였다']],
        ['둘 다 잡으려다 둘 다 놓쳤다는 말 들어도 끝까지 웃던 선수', ['두 번째 인생은 하나만 해도 된다 ㅋㅋ']]);
      if (T.p.outs >= 600 && T.b.PA >= 2000) L.push(['투수 기록 따로 타자 기록 따로 보면 둘 다 주전급이다', ['합치면 이게 레전드지']]);
      const k = tier >= 2 ? 3 : 2;
      const add = shuffle(L.filter(([t]) => !seenHas(josaFix(t)))).slice(0, k).map(([t, re]) => mkC(josaFix(t), re.slice(0, 1 + (R() < .4 ? 1 : 0)).map(r => ({ nk: pick(NICKS), t: josaFix(r), up: ri(40, 1200) })), { up: ri(tier >= 2 ? 2500 : 400, tier >= 2 ? 8000 : 2500), must: 1 }));
      add.forEach(c => seenAdd(c.t));
      /* 기존 은퇴 줄이랑 섞어서 위쪽에 고르게 (맨 위 하나는 기존 줄 유지) */
      add.forEach((c, i) => out.splice(Math.min(out.length, 1 + i * 2), 0, c));
    } catch (e) {}
    return out;
  };
}
/* 은퇴 카드 이야기: 이도류 한 문장 (커리어마다 고정) */
function twRetLine() {
  try {
    const T = twCarTot(), pn = twPosN(), f = x => Math.round(x).toLocaleString();
    const hs = k => { let h = 7; for (const c of String(S.cid || ME.name) + k) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
    const A = [];
    if (T.p.outs && T.b.PA) A.push(`마운드에서 통산 ${f(T.p.W)}승, 타석에서 ${f(T.b.HR)}홈런. 기록지 두 장을 혼자 채운 선수였습니다.`, `선발로 나선 날에도 지명타자로 타석에 섰던 그는 한 경기를 두 번 사는 선수였습니다.`, `${pn} 겸 투수라는 낯선 이름표를 달고 ${T.seasons}시즌을 버텨낸 것만으로도 그의 길은 특별했습니다.`);
    if (T.w >= 60) A.push('사람들은 하나만 하라고 했지만 그는 끝까지 던지고 쳤고, 결국 이도류라는 말을 자기 이름처럼 만들었습니다.', '투수로도 타자로도 박수를 받은 그는 다음 세대가 꿈꾸는 길을 처음 열어 준 선수였습니다.');
    else if (T.w < 15) A.push('둘 다 해내기엔 시간이 부족했지만, 끝까지 글러브와 배트를 함께 챙긴 그 고집은 오래 남을 것입니다.');
    return A.length ? A[hs('tw') % A.length] : '';
  } catch (e) { return ''; }
}
{
  const _rsTW2 = retStory;
  retStory = function () {
    const s = _rsTW2.apply(this, arguments);
    try {
      if (!s || !(ME && (ME.tw || ME.twEnd))) return s;
      const L = twRetLine(); if (!L || s.includes(L)) return s;
      const ps = s.split('\n\n'); if (ps.length >= 2) ps[1] = L + ' ' + ps[1]; else ps.push(L);
      return ps.join('\n\n');
    } catch (e) { return s; }
  };
}
/* 작별 인사 화면: 동료·팬 메시지에 이도류 버전 섞기 (기존 메시지와 반반) */
{
  const _fwTW = fwBuild;
  fwBuild = function (tour) {
    const d = _fwTW.apply(this, arguments);
    try {
      if (!d || !(ME && (ME.tw || ME.twEnd))) return d;
      const gn = giv(ME.name), nmk = () => pick(['김', '이', '박', '최', '정', '강', '윤', '한']) + pick(['도윤', '서준', '하준', '지호', '민재', '현우', '태윤', '건우']);
      const mates = [
        { who: `투수코치 ${nmk()}`, t: pick(['타격코치랑 너 훈련 시간 가지고 싸운 게 몇 번인지 모르겠다. 이제 둘 다 너 그리워할 거다.', '불펜에서 공 받다가 배트 들고 뛰어가던 뒷모습, 오래 기억하마.']) },
        { who: `타격코치 ${nmk()}`, t: pick(['투수 훈련 끝나고 땀범벅으로 배팅 케이지 오던 너, 그 성실함은 아무도 못 따라간다.', '"오늘은 던졌으니까 내일 치겠습니다" 하던 말, 이제 못 듣는구나.']) },
        { who: `포수 ${nmk()}`, t: pick(['던지는 날엔 내가 받고 치는 날엔 내가 대기 타석에서 봤지. 둘 다 즐거웠다.', '공 받을 땐 무서웠고 타석에선 든든했다. 고생 많았다.']) }
      ];
      if (Array.isArray(d.mates) && d.mates.length) { const i = d.mates.length - 1; d.mates[i] = pick(mates); }
      const F2 = ['마운드에서도 타석에서도 행복했어요!', `던지고 치던 ${gn} 평생 못 잊어요`, '이도류 유니폼 두 벌 다 간직할게요 ㅠㅠ', '선발 날 홈런까지 치던 그날 직관한 거 평생 자랑할 거예요', '둘 다 하느라 진짜 고생 많았어요 이제 푹 쉬세요'];
      if (Array.isArray(d.fans) && d.fans.length >= 2) { const pk2 = shuffle(F2).slice(0, 2); d.fans[1] = { ...d.fans[1], t: josaFix(pk2[0]) }; if (d.fans.length >= 4) d.fans[3] = { ...d.fans[3], t: josaFix(pk2[1]) }; }
    } catch (e) {}
    return d;
  };
}
/* 은퇴 기사 본문: 통산 투구·타격 한 줄 */
{
  const _arRetTW = article;
  article = function (head, body, tone, x) {
    if (tone === 'retire' && ME && (ME.tw || ME.twEnd)) { try { const T = twCarTot(); if (T.p.outs && T.b.PA) body = String(body || '') + ` 마운드 통산 ${T.p.W}승 ${T.p.L}패 평균자책 ${era(T.p)} (투수 WAR ${T.wp.toFixed(1)}), 타석 통산 타율 ${avg(T.b)} ${T.b.HR}홈런 (타자 WAR ${T.wb.toFixed(1)}).`; } catch (e) {} }
    return _arRetTW.call(this, head, body, tone, x);
  };
}
/* 은퇴 연설: 이도류 버전 (절반 정도) */
{
  const _spTW = speech840;
  speech840 = function (home) {
    const s = _spTW.apply(this, arguments);
    try {
      if (!(ME && (ME.tw || ME.twEnd)) || R() < .5) return s;
      return pick(['던지는 것도 치는 것도 다 좋아서 시작했는데, 여러분이 둘 다 응원해 주셔서 끝까지 할 수 있었습니다. 고맙습니다.',
        '하나만 하라는 말 정말 많이 들었습니다. 그래도 끝까지 둘 다 하게 믿어 주신 구단과 팬 여러분께 감사드립니다.',
        '마운드에서 본 관중석도, 타석에서 본 관중석도 똑같이 아름다웠습니다. 이제 글러브도 배트도 내려놓습니다.',
        '등판한 다음 날에도 타석에 설 수 있었던 건, 매일 이름 불러 주신 여러분 덕분이었습니다. 두 가지 꿈을 다 꾸게 해 주셔서 감사합니다.',
        '어릴 때 투수도 하고 싶고 타자도 하고 싶었던 꼬마가, 프로에서 정말 둘 다 했습니다. 이 꿈을 같이 꿔 주셔서 고맙습니다.',
        '저 혼자 두 사람 몫을 한 게 아니라, 여러분이 두 배로 응원해 주신 덕분입니다. 행복했습니다.']);
    } catch (e) { return s; }
  };
}
/* 수상 기사: 이도류 버전 댓글 (골든글러브·실버슬러거·MVP·투수 타이틀) */
{
  const _arAwTW = article;
  article = function (head, body, tone, x) {
    const r = _arAwTW.apply(this, arguments);
    try {
      if (tone !== 'award' || !(ME && ME.tw)) return r;
      const a = S.arts && S.arts[0]; if (!a || !Array.isArray(a.cm)) return r;
      const h = String(head || ''), L = [];
      if (/MVP/.test(h)) L.push(['MVP 투표는 투수 표 타자 표 다 쓸어 갔다', ['반칙이지 이건 ㅋㅋ']], ['투수로만 계산해도 타자로만 계산해도 후보인데 합치면 당연하지', ['만장일치 안 나온 게 이상함']]);
      if (/골든글러브|골드글러브|실버슬러거/.test(h)) L.push([ME.ppos === 'SP' ? '선발 로테이션 도는 선수가 이 상 받는 거 실화냐' : '불펜 대기까지 하는 선수가 이 상 받는 거 실화냐', ['던지는 날 빼고도 이 정도']], ['투수가 타자 상 받아 가니까 야수들 할 말 없겠다 ㅋㅋ', ['야수들 반성해라 ㅋㅋ']]);
      if (/다승|탈삼진|평균자책|세이브|투수/.test(h)) L.push(['타석까지 서면서 투수 타이틀까지 가져가네', ['체력이 진짜 말이 안 됨']]);
      L.push(['이도류로 상 받는 거 보면 괜히 내가 뿌듯함', ['우리 팀이라 행복하다']]);
      const U = S._twU = S._twU || {};
      const C = L.filter(([t]) => !U[t] && !seenHas(josaFix(t)));
      if (!C.length) return r;
      const [t, re] = pick(C); U[t] = S.y; seenAdd(josaFix(t));
      a.cm.splice(Math.min(a.cm.length, ri(1, 2)), 0, mkC(josaFix(t), R() < .6 ? [{ nk: pick(NICKS), t: josaFix(pick(re)), up: ri(30, 700) }] : [], { up: ri(1500, 6000) }));
    } catch (e) {}
    return r;
  };
}
/* 투구 기록 기사(한 경기 15탈삼진·연속 무실점·완봉 등)는 투수 쪽 댓글로 — 시뮬: 탈삼진 기사에 '득점권에서 무서운 타자' 같은 타자 댓글이 붙던 버그 */
{
  const PFEAT = /탈삼진|무실점|완봉|완투|노히트|노히터|퍼펙트|세이브|퀄리티 스타트|\d+이닝 연속|\d+연승|선발승|\d+승 (달성|고지)|다승/, BFEAT = /홈런|타점|안타|도루|타율|타석|출루|사이클|20-20|30-30|끝내기/;
  const _arPF = article;
  article = function (head, body, tone, x) {
    try { if (ME && ME.tw && TWP !== 1 && PFEAT.test(String(head || '')) && !BFEAT.test(String(head || ''))) return twCtx(1, () => _arPF.apply(this, [head, body, tone, x])); } catch (e) {}
    return _arPF.apply(this, arguments);
  };
}

/* v874: 드래프트 화면에 이도류 포지션 표시 ('1루수'로만 뜨던 것) */
{
  const _vdTW = vDraft;
  vDraft = function (q) {
    let h = _vdTW.apply(this, arguments);
    try { if (ME && ME.tw) { const bp = ME.dh0 ? '지명타자' : (POS[ME.bpos || ME.pos] || ''); h = h.replace(`${esc(ME.name)} · ${POS[ME.pos]}`, `${esc(ME.name)} · 투타겸업 (${bp} · 투수)`); } } catch (e) {}
    return h;
  };
}
/* v874: 같은 턴에 2군·트리플A행 통보와 불펜 전환 통보가 같이 쌓이면 불펜 통보는 뺌 (순서가 반대로 쌓여도) */
{
  const _msTWD = monthStep;
  monthStep = function (rep) {
    const r = _msTWD.apply(this, arguments);
    try {
      if (ME && ME.tw && S.queue.some(q => q && /2군행 통보|트리플A행 통보/.test(String(q.title || '')))) {
        const n0 = S.queue.length; S.queue = S.queue.filter(q => !(q && q.title === '보직 변경 통보'));
        if (S.queue.length < n0) S.twDemY = null;
      }
    } catch (e) {}
    return r;
  };
}
{
  const _advTWD = advance;
  advance = function () {
    const r = _advTWD.apply(this, arguments);
    try { if (ME && ME.tw && S.queue.some(q => q && /2군행 통보|트리플A행 통보/.test(String(q.title || '')))) S.queue = S.queue.filter(q => !(q && q.title === '보직 변경 통보')); } catch (e) {}
    return r;
  };
}
/* v874: 이도류 지명 기사 댓글 + 고교·대학 비아냥엔 감싸 주는 답글 (11/29 유저 "투타 둘 다 하려나? ↳요새는 개나소나 이도류 ㅋㅋ ↳어린 선수한테 그런 말 하고 싶냐", 너무 자주는 X)
   참고한 현실 흐름: '한국의 오타니' 별명 부담 · 마무리캠프에서 선발/타자 방향 결정 · 고교 이도류는 많아도 프로에선 결국 하나로 정착 · 구단 육성 능력 의문 */
{
  const DEF874 = ['어린 선수한테 그런 말 하고 싶냐', '시작도 안 했는데 저주부터 하네 ㅋㅋ', '고딩한테 너무하다 진짜', '애가 이 댓글 볼까 봐 무섭다', '응원은 못 해 줄망정 왜 그럼', '망하면 하나로 가면 되지 뭐가 문제냐'];
  const SNEER874 = /개나소나|이도저도|반쪽짜리|일도류로|깝치|망할 듯|망한다|어중간|둘 다 어설/;
  function hsLine874() {
    try {
      const b = blankB(), p = blankP(); S.rows.filter(r => r.lv === 'hs' || r.lv === 'univ').forEach(r => { addTo(b, r.b); twCtx(1, () => addTo(p, r.p)); });
      if ((b.PA || 0) < 60 || (p.outs || 0) < 60) return null;
      const era = (p.R * 27 / p.outs).toFixed(2), AB = Math.max(1, b.AB), obp = (b.H + b.BB) / Math.max(1, b.PA), slg = (b.H + b.D + 2 * b.T + 3 * b.HR) / AB, ops = (obp + slg).toFixed(3).replace(/^0/, '');
      return [`아마추어 통산 ERA ${era}에 OPS ${ops}면 물건이긴 함`, ['숫자는 인정', '고교 레벨이라 아직 모름', '프로 공은 다르다 두고 보자']];
    } catch (e) { return null; }
  }
  const DRAFT874 = [
    ['투타 둘 다 하려나???', ['요새는 개나소나 이도류 하네 ㅋㅋㅋ', '감독이 해 보라고 하면 하겠지', '프로에서 둘 다는 진짜 어렵다'], 1],
    ['고교 이도류는 많아도 프로까지 가는 건 진짜 드물다', ['그래서 더 보고 싶다', '결국 다들 하나로 정착하더라', '이번엔 다르길'], 0],
    ['마무리캠프에서 투수냐 타자냐 정한다던데', ['둘 다 해 보게 해 줘라 제발', '5선발부터 시켜 보자', '타자로 키우는 게 맞다 본다'], 0],
    ['이도류 한다고 깝치다가 망할 듯', ['요즘 애들 다 오타니 병 걸림 ㅋㅋ', '하나만 잘해도 성공인데'], 1],
    ['한국 오타니 소리 벌써 나오네', ['그 별명 부담될 텐데', '오타니는 오타니고 얘는 얘다', '별명은 성적 내고 붙이자'], 0],
    ['구단이 이도류 키울 능력이 있냐가 문제', ['이도류 키워 본 팀이 없음 ㅋㅋ', '그래도 기회 주는 팀이 낫다'], 0],
    ['계약금 얼마 나오려나 투타 둘 다 되면 더 줘야지', ['1라운드면 꽤 받겠다', '계약금은 하나 값만 줌 ㅋㅋ'], 0]
  ];
  const _arTWD = article;
  article = function (head, body, tone, x) {
    const r = _arTWD.apply(this, arguments);
    try {
      if (!ME || !ME.tw) return r;
      const a = S.arts && S.arts[0]; if (!a || !Array.isArray(a.cm)) return r;
      const nk = () => pick(NICKS), mk = (t, re, ex) => mkC(josaFix(t), re.map(q => ({ nk: nk(), t: josaFix(q), up: ri(10, 700) })), ex || { up: ri(200, 2600) });
      /* ① 지명 기사: 이도류 스레드 1~2개 (60%) */
      if (String(tone) === 'draft' && R() < .75) {
        const pool = DRAFT874.slice(); const h = hsLine874(); if (h) pool.push([h[0], h[1], 0]);
        const L = shuffle(pool).slice(0, R() < .5 ? 2 : 1);
        L.forEach(([t, re, sneer]) => { let rr = shuffle(re.slice()).slice(0, 2); if (sneer || rr.some(q => SNEER874.test(q))) rr.push(pick(DEF874)); a.cm.splice(Math.min(a.cm.length, ri(0, 3)), 0, mk(t, rr)); });
      }
      /* ② 고교·대학·지명 기사: 비아냥 댓글엔 70% 확률로 감싸 주는 답글 (답글 안의 비아냥도) */
      if (S.stage === 'hs' || S.stage === 'univ' || String(tone) === 'draft') {
        a.cm.forEach(c => {
          if (!c || typeof c.t !== 'string') return;
          const sneerMain = SNEER874.test(c.t), sneerRe = (c.re || []).some(w => w && SNEER874.test(String(w.t || '')));
          if ((sneerMain || sneerRe) && !(c.re || []).some(w => DEF874.includes(String(w && w.t || ''))) && R() < .7) { c.re = (c.re || []).concat([{ nk: nk(), t: pick(DEF874), up: ri(30, 900) }]); }
        });
      }
    } catch (e) {}
    return r;
  };
}
/* v874: 이도류 댓글이 덧붙은 뒤에도 반복 걸러내기 (기본 게임 cmDedupe874 재사용) */
{
  const _arTWdd = article;
  article = function () { const id0 = S && S.arts && S.arts[0] && S.arts[0].id; const r = _arTWdd.apply(this, arguments); try { const a = S.arts && S.arts[0]; if (a && a.id !== id0 && typeof cmDedupe874 === 'function') cmDedupe874(a, true); } catch (e) {} return r; };
}
/* v874: 이도류 장점 댓글 (11/29 유저 "선수 슬롯 덜 차지하고 그런 장점") — 잘한 이도류 기사에 섞임 */
try {
  TWCM.both.push(
    ['이도류 하나로 엔트리 한 자리 아낀다 감독 입장에선 개꿀', ['투수 한 명 더 쓰는 효과', '로스터 짤 때 고민이 하나 줄었다']],
    ['연장 가도 걱정 없음 ㅋㅋ 대타도 되고 투수도 되고', ['감독이 제일 좋아할 선수', '엔트리 마지막 한 자리가 남는다']],
    ['선발 로테이션 한 자리랑 지명타자 한 자리를 혼자 채움', ['연봉 하나로 두 명 쓰는 셈 ㅋㅋ', '구단 입장에선 가성비 끝판왕']],
    ['투수 엔트리 하나 아낀 걸로 불펜 한 명 더 데리고 다닌다', ['이게 숨은 효과지', '감독이 계산 다 했네']]
  );
  TWCM.praise && TWCM.praise.push(['이도류 덕분에 벤치가 넉넉해졌다', ['대타·대주자 카드 하나 더 생김', '엔트리 운용이 편해졌다']]);
} catch (e) {}
/* v874: 선발 등판한 날 본인이 홈런까지 치고 이긴 경기 — '타자 ○○가 투수 ○○에게 홈런 선물' 류 (11/29 유저, 오타니 셀프 지원 밈 참고) */
{
  const SELF874 = [
    ['타자 {g}가 투수 {g}에게 홈런 선물 ㅋㅋㅋㅋ', ['셀프 득점 지원 ㅋㅋ', '이게 이도류지', '선물 받은 투수 {g} 표정 궁금']],
    ['{g}가 {g} 도왔다 ㅋㅋ', ['득점 지원 부족하면 직접 친다', '타선 도움 필요 없는 투수']],
    ['자기 승리 자기가 챙기는 투수 처음 봄', ['오늘 MVP 투표는 혼자 두 표 받아야 함 ㅋㅋ', '승리 투수 + 결승타 동시 수상 각']],
    ['투수 {g} 오늘 승리 기념 홈런은 본인이 쳐 줌 ㅋㅋ', ['기념품도 셀프', '셀프 원맨쇼 미쳤다']],
    ['마운드에서 막고 타석에서 치고 혼자 경기 끝냄', ['동료들 오늘 출근만 한 듯 ㅋㅋ', '이 정도면 반칙']]
  ];
  const _arSelf = article;
  article = function (head, body, tone, x) {
    const id0 = S && S.arts && S.arts[0] && S.arts[0].id; const r = _arSelf.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || !x || x.tw !== 1 || x.ipO == null) return r;
      const a = S.arts && S.arts[0]; if (!a || a.id === id0 || !Array.isArray(a.cm)) return r;
      const win = x.win || /승리|격파|완승|끝내기/.test(String(head || ''));
      if (!((x.gHR || 0) >= 1 && x.ipO >= 15 && (x.ra || 0) <= 3 && win)) return r;
      const CD = S._self874 = S._self874 || {}; if (CD.t != null && S.turn - CD.t < 3) return r;
      if (R() > .6) return r; CD.t = S.turn;
      const g = giv(ME.name), [t, re] = pick(SELF874), f = z => josaFix(String(z).replace(/\{g\}/g, g));
      a.cm.splice(Math.min(a.cm.length, ri(0, 2)), 0, mkC(f(t), shuffle(re.slice()).slice(0, ri(1, 2)).map(q => ({ nk: pick(NICKS), t: f(q), up: ri(30, 1200) })), { up: ri(800, 5200) }));
    } catch (e) {}
    return r;
  };
}
/* v874: 고교·대학 기사엔 프로 로스터 얘기(엔트리·지명타자 한 자리·연봉 하나로 두 명) X */
{
  const _arAmaR = article;
  article = function () { const id0 = S && S.arts && S.arts[0] && S.arts[0].id; const r = _arAmaR.apply(this, arguments); try { if (S && (S.stage === 'hs' || S.stage === 'univ')) { const a = S.arts && S.arts[0]; if (a && a.id !== id0 && Array.isArray(a.cm)) a.cm = a.cm.filter(c => !(c && !c.must && /엔트리|로스터|지명타자 한 자리|연봉 하나로|불펜 한 명 더|벤치가 넉넉/.test(String(c.t || '')))); } } catch (e) {} return r; };
}
/* v878: 투타겸업 레전드 경기 댓글 (유저 레퍼런스) — 큰 경기(가을·국제대회)에서 선발+지명타자로 둘 다 했을 때
   성적 곡선: 투구 점수 + 타격 점수 → 1~3줄 · 같은 문장 반복 X · 지난 큰 경기 호투 → 오늘 타격 폭발 연결 멘트 */
{
  const _cmTW8 = comments;
  comments = function (tone, x) {
    let out = _cmTW8.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || !x || !Array.isArray(out)) return out;
      const gn = giv(ME.name), M = S.pro && S.pro.league === 'MLB';
      const put = (L, n) => { const C = shuffle(L.filter(z => !seenHas(z[0]))).slice(0, n); C.forEach(([t, re]) => { seenAdd(t); out.unshift(mkC(josaFix(t), shuffle((re || []).slice()).slice(0, ri(1, 2)).map(q => ({ nk: pick(NICKS), t: josaFix(q), up: ri(40, 1500) })), { up: ri(2500, 9500), must: 1 })); }); return C.length; };
      /* 한 경기 투타 */
      if (x.tw === 1 && x.ipO != null && x.gPA != null && (Array.isArray(x.lsc) || x.opp)) {
        const ip = x.ipO || 0, ra = x.ra || 0, k = x.gK || 0, hr = x.gHR || 0, h = x.gH || 0, ipS = Math.floor(ip / 3);
        const pS = Math.max(0, (ip - 12) / 3) * .6 + Math.max(0, k - 5) * .35 - ra * .9, bS = hr * 1.6 + Math.max(0, h - 1) * .6, sc = pS + bS;
        const prev = S._tw878p; S._tw878p = { t: S.turn, k, ip, ra, hr, pit: ip >= 15 && ra <= 1 && k >= 7 };
        if (ip >= 15 && ra <= 2 && (hr >= 1 || h >= 2) && x.win !== false) {
          const legend = (ip >= 18 && !ra && k >= 8 && hr >= 2) || (hr >= 3 && ip >= 15 && ra <= 2), n = legend ? 3 : sc >= 5 ? 2 : 1;
          const rr = ra ? `${ra}실점` : '무실점', L = [
            [`${ipS}이닝 ${k}K ${rr}+홈런 ${hr}개 ㅋㅋㅋ 진짜 만화로 만들어도 개욕먹을 시나리오임`, ['작가가 이렇게 쓰면 편집자가 반려함', '이게 실화냐']],
            [`타자 ${gn}: ${hr ? hr + '홈런' : h + '안타'}\n투수 ${gn}: ${ipS}이닝 ${k}K ${rr}`, ['둘이 같은 사람이라는 게 함정 ㅋㅋ', '한 명이 두 명 몫']],
            ['만화도 이렇게 나오면 너무 사기캐라고 욕먹을 텐데 ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ', ['밸런스 패치 시급', '너프 좀 해라 ㅋㅋ']],
            ['이제 야구 만화 작가들 뭔 짓을 해도 욕 안 먹음', ['현실이 더 만화임', '작가들 아이디어 고갈 ㅋㅋ']],
            ['아니 이게 말이 되나… 같은 팀 선수들도 응원을 넘어 경악을 하네', ['덕아웃 표정 박제해야 됨', '동료들도 팬 모드 ㅋㅋ']],
            ['일반인도 느끼지만 야구 선수들 입장에선 진짜 경외심 들 것 같다', ['같은 프로가 봐도 이건 다른 종목', '상대 팀도 박수 쳐야 됨']]];
          if (hr >= 2 && k >= 7) L.push([`유튜브 켜고 ${ipS}이닝 ${k}K ${hr}홈런이라길래 구위는 좋았는데 홈런은 왜 이렇게 많이 맞았지 하고 봤더니 타자로 ${hr}홈런이네 ㅁㅊ ㅋㅋ`, [`애초에 성립하면 안 되는 기록인데 ${gn}만 가능함`, '이게 한 경기 기록이라고?', '나도 똑같이 속음 ㅋㅋ']]);
          if (hr >= 1 && k >= 8) L.push([`${k}K 투수도 ${hr >= 2 ? hr + '홈런' : '홈런 치는'} 타자도 보기 드문데 그걸 한 명이 한 경기에`, ['둘 중 하나만 해도 수훈선수임', '이건 기록실 가야 됨']], [`${k}K와 ${hr}홈런을 같이 하는 선수를 살아가며 볼 수 있음에 감사하다`, x.ps ? ['그것도 가을야구에서 ㅋㅋㅋ', '이 시대에 태어나서 다행이다'] : ['이 시대에 태어나서 다행이다', '나중에 손주한테 자랑할 거다']]);
          if (legend) L.push(['전 세계 모든 종목 운동선수들 중에 그냥 압도적 1위다 신이라고 할 수밖에', ['반박 불가', '종목 불문 GOAT']], ['장담컨대 투수 퀄리티 타자 퀄리티 주루 피지컬 인성까지 이런 육각형 선수는 다시는 안 나옴', ['외모까지 넣어라 ㅋㅋ', '100년에 한 명']], ['진짜 인류 발전을 위해 2세 많이 낳아서 야구 시켜야 된다', ['유전자 연구해라 ㅋㅋ', '구단이 육아 지원해야 됨']]);
          if (x.ps && legend) L.push(['포스트시즌 미친 선수 광기의 절정을 봤다', ['이건 영상으로 평생 소장', '가을 사나이 그 자체']]);
          if (M) L.push([`국적 불문 정말 대단하다 앞으로도 승승장구하길 한계를 보여 주세요`, ['현지 팬들도 같은 반응임', '한계가 없는 듯']]);
          if (prev && S.turn - prev.t <= 2 && prev.pit && hr >= 2) L.push([`지난 경기 ${Math.floor(prev.ip / 3)}이닝 ${prev.k}K, 오늘 ${hr}홈런… 이렇게만 해도 입이 떡 벌어질 정도인데 한 경기에서 이걸 다 해 버리네 영화로 찍어라 시나리오 엉망이라고 폭망할 거다 ㅠ`, ['진심 대단하다', '현실이 영화를 이김']]);
          put(L, n);
        }
        return out;
      }
      /* 월간 투타 정리 기사 — 투타 둘 다 정상급(twEl)일 때 가끔 */
      if (x.tw === 1 && x.twEl && R() < .4) {
        const y0 = Math.min(...S.rows.filter(r => ONE_LV(r.lv)).map(r => r.y).concat([S.y])), L = [['장담컨대 투수 퀄리티 타자 퀄리티 주루 피지컬 인성까지 이런 육각형 선수는 다시는 안 나옴', ['100년에 한 명', '외모까지 넣어라 ㅋㅋ']], ['진짜 인류 발전을 위해 2세 많이 낳아서 야구 시켜야 된다', ['유전자 연구해라 ㅋㅋ']]];
        if (S.y - y0 >= 4) L.push(['이미 역사상 가장 위대한 선수가 현역이다..ㅋ', ['반박할 사람 없음', '은퇴하면 바로 명전']], ['이 정도면 명예의 전당 정도가 아니고 역사상 가장 위대한 선수 될 것 같은데', ['명전은 100퍼 간다', '아직 이르다 몇 년 더 보자', '전설들보다 더 전설 될 듯']]);
        put(L, 1);
      }
    } catch (e) {}
    return out;
  };
}
/* v880: ① 투타겸업 WAR 집계 = 타자 WAR + 투수 WAR (명예의 전당 WAR·커리어 요약에서 한쪽만 세던 것)
         ② 한 시즌만 한쪽 전념: 피로 누적 / 투수 부진 / 타격 부진 → 고르는 이벤트 (다음 시즌 자동 복귀) */
{
  const _hwTW8 = hofWar;
  hofWar = function () {
    if (!(ME && (ME.tw || S.twEnd != null))) return _hwTW8.apply(this, arguments);
    const o = { kbo: 0, mlb: 0, npb: 0, minor: 0, w: 0 };
    (S.rows || []).forEach(r => { const k = HOF_W[r.lv]; if (!k) return; let v = 0;
      try { const vb = r.b && r.b.PA ? twSide('B', () => rowWAR(r)) : 0, vp = r.p && r.p.outs ? twSide('P', () => rowWAR(r)) : 0; v = (isFinite(vb) ? vb : 0) + (isFinite(vp) ? vp : 0); } catch (e) {}
      if (r.lv === 'KBO') o.kbo += v; else if (r.lv === 'MLB') o.mlb += v; else if (r.lv === 'NPB') o.npb += v; else o.minor += v; o.w += v * k; });
    return o;
  };
  /* 한 시즌 전념: S.twSolo = { y, side: 'B'(타자만) | 'P'(투수만) } */
  const _pmSolo = playMonth;
  playMonth = function (role) {
    const so = S && S.twSolo && S.twSolo.y === S.y ? S.twSolo.side : null;
    if (!(ME && ME.tw) || !so || TWP === 1 || ['off', 'inj', 'army', 'pre'].includes(role)) return _pmSolo.apply(this, arguments);
    if (so === 'B') { const _dr = decideRole; decideRole = function () { return TWP === 1 ? null : _dr.apply(this, arguments); }; try { return _pmSolo.apply(this, arguments); } finally { decideRole = _dr; } }
    /* 투수만: 타석 경기 수 0 (대타도 없음) — 0으로 만드는 건 위 투타 playMonth의 타석 호출 안에서만 (여기서 GM을 0으로 하면 투구도 0경기) */
    return _pmSolo.apply(this, arguments);
  };
  const _msSolo = monthStep;
  monthStep = function (rep) {
    try { S._twFat0 = ME && ME.fat; } catch (e) {}
    _msSolo.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || S.stage !== 'pro' || ME.inj || S.m !== 3 || !S.pro || S.pro.dev) return;
      if (S.twSolo && S.twSolo.y === S.y - 1 && !S.twSolo.back) { S.twSolo.back = 1; news(`${S.y}년 다시 투타겸업으로 돌아왔다.`); }
      if (S.twSolo && S.y - S.twSolo.y < 3) return; if (S.queue.length >= 3 || S.twRoleEvY === S.y || S.queue.some(q => q && /보직|한 시즌만|쉬어 갈까|불펜/.test(String(q.title || '')))) return; /* 보직 관련 이벤트는 한 번에 하나만 */
      const pv = r => { const b = blankB(), p = blankP(); (S.rows || []).filter(z => z.y === S.y - 1 && ONE_LV(z.lv)).forEach(z => { addTo(b, z.b); addTo(p, z.p); }); return { b, p }; };
      const { b, p } = pv(), era = p.outs >= 120 ? eraN(p) : null, ops = b.PA >= 200 ? opsN(b) : null, fat = ME.fat || 0;
      const sg2 = z => 1 / (1 + Math.exp(-z));
      const midP = era != null && ops != null ? Math.min(1, sg2((era - 4.3) / .2) * sg2((5.0 - era) / .15) * sg2((ops - .68) / .015) * sg2((.745 - ops) / .015) + sg2((era - 5.0) / .2) * sg2((.68 - ops) / .015)) : 0; /* 둘 다 애매(ERA 4.3~5.0 · OPS .680~.745) 또는 둘 다 부진(ERA 5.0+ · OPS .680 미만)일 때만 '둘 중 하나' — 면담 기준(ERA 5.0 · OPS .680)이랑 맞춤 (시뮬: ERA 5.44·OPS .723에 '투수만' 선택지가 나오던 것) */
      /* 11/30 유저: 한 시즌에 보직 고르는 이벤트가 한쪽으로 쏠리지 않게 — 종류별 확률을 따로 구해서 한 번만 뽑음 (앞에서부터 순서대로 검사하던 것 → 투수 부진이 다른 걸 다 가렸음) */
      const fatM = Math.max(fat, S._twFat0 || 0), W = { pit: era != null ? .5 * sg2((era - 5.6) / .45) * (1 - midP) : 0, bat: ops != null ? .45 * sg2((.62 - ops) / .03) * (1 - midP) : 0, mid: .4 * midP, fat: .35 * sg2((fatM - 62) / 6) };
      const tot = W.pit + W.bat + W.mid + W.fat; let kind = null;
      if (tot > 0 && R() < Math.min(.68, tot * 1.2)) /* 11/30 유저: 보직 관련 이벤트 조금 더 */ { let x = R() * tot; for (const k of ['pit', 'bat', 'mid', 'fat']) { x -= W[k]; if (x <= 0) { kind = k; break; } } if (!kind) kind = 'fat'; }
      if (!kind) { /* 11/30 유저: 보직 선택은 이벤트로 — 특별한 사유가 없어도 봄에 시즌 보직 면담 (프로 3년 차까지는 거의 매년, 이후엔 가끔) */
        const yrs = new Set(S.rows.filter(r => PRO.includes(r.lv)).map(r => r.y)).size;
        if (R() >= (yrs <= 3 ? .85 : .3)) return;
        S.twRoleEvY = S.y;
        const pBad883 = era != null && era >= 5.0, bBad883 = ops != null && ops < .68 + twPoff();
        const last = era != null || ops != null ? `지난 시즌 ${era != null ? `마운드 평균자책 ${era.toFixed(2)}` : '마운드 등판 적음'}, ${ops != null ? `타석 OPS ${ops.toFixed(3).replace(/^0/, '')}` : '타석 적음'}.\n` : '';
        /* 11/30 유저: 면담 내용·선택지를 지난 시즌 성적에 맞게 — 못한 쪽을 쉬는 선택지를 주고, 잘한 쪽을 버리게 하지 않음 · 둘 다 부진하면 둘 중 하나 */
        const cN = S.coach || '감독', SPo = { t: '선발 로테이션에 들어가고 싶다', s: '선발 기회↑ · 피로↑', act: 'twPlan', arg: { p: 'SP' } }, RPo = { t: '불펜에서 짧게 던지겠다', s: '피로↓ · 타석 출전↑ · 투구 이닝↓', act: 'twPlan', arg: { p: 'RP' } };
        const Bo = { t: '이번 시즌은 타자만 하겠다', s: '타격에 집중 · 마운드는 내년에 다시', act: 'twSolo', arg: { side: 'B', k: 'plan' } }, Po = { t: '이번 시즌은 투수만 하겠다', s: '투구에 집중 · 타석은 내년에 다시', act: 'twSolo', arg: { side: 'P', k: 'plan' } };
        let tx, ch;
        if (pBad883 && bBad883) { tx = `${cN}이 불렀다. "솔직히 투타 둘 다 흔들렸다. 올해는 하나만 제대로 하자. 어느 쪽으로 갈래?"`; ch = [Bo, Po]; }
        else if (pBad883) { tx = `${cN}이 불렀다. "${ops != null && ops >= .745 + twPoff() ? '방망이는 좋았는데 마운드가 계속 흔들렸다.' : '마운드가 계속 흔들렸다.'} 올해는 타석에 집중하는 게 어때? 던지고 싶으면 불펜에서 짧게 가 보자."`; ch = [Bo, RPo, { t: '선발에 다시 도전하겠다', s: '선발 기회 유지 · 감독 신뢰 조금↓ · 피로↑', act: 'twPlan', arg: { p: 'SP' }, fx: { coach: -2 } }]; }
        else if (bBad883) { tx = `${cN}이 불렀다. "마운드는 좋았는데 타석이 안 풀렸다. 올해는 마운드에 집중하는 게 어때?"`; ch = [Po, { t: '그래도 타석에 서면서 선발로 던지겠다', s: '선발 유지 · 감독 신뢰 조금↓ · 피로↑', act: 'twPlan', arg: { p: 'SP' }, fx: { coach: -2 } }, { t: '타석에 서면서 불펜으로 짧게 던지겠다', s: '피로↓ · 투구 이닝↓', act: 'twPlan', arg: { p: 'RP' } }]; }
        else { tx = `${cN}이 올 시즌 구상을 묻는다. "투타 둘 다 괜찮았다. 마운드는 어떻게 쓰고 싶어? 타석은 지금처럼 계속 선다."`; ch = [SPo, RPo]; }
        S.queue.push({ title: '시즌 보직 면담', text: `${last}${tx}`, ch });
        return;
      }
      if (kind === 'mid') { /* 11/30 유저: 투구·타격 둘 다 애매하면 보직 변경 통보 — 한쪽만 하게 · 5가지 다 */
        S.twRoleEvY = S.y; S.queue.push({ title: '보직 변경 통보', text: `지난 시즌 마운드 평균자책 ${era.toFixed(2)}, 타석 OPS ${ops.toFixed(3).replace(/^0/, '')}.\n${S.coach || '감독'}이 불렀다. "솔직히 둘 다 어중간하다는 얘기가 나온다. 이제는 한쪽을 정할 때가 된 것 같다."`, ch: [
          /* 11/30 유저: 둘 다 애매하면 둘 중 하나만 고르게 (예전 5지선다 → 2지선다) */
          { t: '이번 시즌은 타자만 하겠다', s: '타격에 집중 · 마운드는 내년에 다시', act: 'twSolo', arg: { side: 'B', k: 'mid' } },
          { t: '이번 시즌은 투수만 하겠다', s: '투구에 집중 · 방망이는 내년에 다시', act: 'twSolo', arg: { side: 'P', k: 'mid' } }] });
        return;
      }
      const tx = kind === 'pit' ? `지난 시즌 마운드에서 평균자책 ${era.toFixed(2)}. 코칭스태프가 조용히 불렀다.\n"올해는 한 시즌만 타석에 집중해 보는 건 어때? 투구는 내년에 다시 하자."`
        : kind === 'bat' ? `지난 시즌 타석에서 OPS ${ops.toFixed(3).replace(/^0/, '')}. 코칭스태프가 조용히 불렀다.\n"올해는 한 시즌만 마운드에 집중해 보자. 방망이는 내년에 다시 잡아도 늦지 않아."`
        : `몸이 무겁다. 트레이너가 피로 수치를 보여 줬다.\n"이 상태로 둘 다 하면 탈이 날 수 있어요. 올해 한 시즌만 한쪽에 집중하는 건 어떨까요?"`;
      const ch = [];
      const pBadF = era != null && era >= 5.0, bBadF = ops != null && ops < .68 + twPoff(); /* 11/30 유저: 피로 이벤트도 잘하는 쪽을 버리는 선택지는 빼기 */
      if (kind !== 'bat' && !(kind === 'fat' && bBadF && !pBadF)) ch.push({ t: '이번 시즌은 타자만 한다', s: kind === 'fat' ? '피로↓ · 타격에 집중 · 투구 감각은 조금 무뎌짐' : '타격에 집중 · 마운드는 내년에 다시', act: 'twSolo', arg: { side: 'B', k: kind } });
      if (kind !== 'pit' && !(kind === 'fat' && pBadF && !bBadF)) ch.push({ t: '이번 시즌은 투수만 한다', s: kind === 'fat' ? '피로↓ · 투구에 집중 · 타격 감각은 조금 무뎌짐' : '투구에 집중 · 방망이는 내년에 다시', act: 'twSolo', arg: { side: 'P', k: kind } });
      ch.push({ t: '그래도 둘 다 한다', s: '감독 신뢰↑ · 피로·부상 위험은 그대로', act: 'twSolo', arg: { side: null, k: kind } });
      S.twRoleEvY = S.y; S.queue.push({ title: kind === 'fat' ? '한 시즌만 쉬어 갈까' : '한 시즌만 한쪽에 집중할까', text: tx, ch });
    } catch (e) {}
  };
  ACT.twSolo = function (a) {
    const sd = a && a.side;
    if (!sd) { S.rel.coach = cl(S.rel.coach + 2, 0, 100); ME.fat = cl((ME.fat || 0) + 2, 0, 100); S.twSolo = { y: S.y, side: null, no: 1 }; return '"둘 다 하겠습니다." 감독이 고개를 끄덕였다. 대신 몸 관리는 더 철저히 하기로 했다.'; }
    S.twSolo = { y: S.y, side: sd }; ME.fat = cl((ME.fat || 0) - (a.k === 'fat' ? 14 : 8), 0, 100); S.rel.chem = cl(S.rel.chem + 1, 0, 100);
    if (a.k === 'dem') { ME.ppos = 'SP'; S.twBad = 0; if (sd === 'P') S.rel.coach = cl(S.rel.coach + 1, 0, 100); } /* 보직 변경 통보에서 고른 경우: 선발 보직은 유지(투수만이면 선발로 재도전) */
    const sk = sd === 'B' ? ['pfs', 'stf', 'ctl'] : ['con', 'pow', 'eye']; sk.forEach(k => { if (ME.r && typeof ME.r[k] === 'number') ME.r[k] = Math.max(20, ME.r[k] - .6); });
    const rk = twRookie(); /* 12/1 유저: 한 경기도 안 뛴 신인이면 '관리 차원·성적 보면 정답' 같은 말 X → 신인 첫 시즌 적응 기사·댓글 */
    try { if (rk) article(sd === 'B' ? `신인 ${ME.name}, 프로 첫 시즌은 타석부터… "마운드는 적응 뒤에"` : `신인 ${ME.name}, 프로 첫 시즌은 마운드부터… "방망이는 적응 뒤에"`, `프로에 갓 입단한 ${jo(ME.name, '이', '가')} 첫 시즌을 ${sd === 'B' ? '타자' : '투수'}로 시작한다. 구단은 "프로 적응이 먼저"라고 설명했다.`, 'mix', { tw: 1, twSolo: sd, twRk: 1 });
      else article(sd === 'B' ? `${ME.name}, 올 시즌 마운드 내려놓고 타석 전념… "내년엔 다시 던진다"` : `${ME.name}, 올 시즌은 투수에 집중… "방망이는 잠시 내려놓는다"`, `${jo(ME.name, '이', '가')} 올 시즌 ${sd === 'B' ? '타자' : '투수'}로만 뛴다. 구단은 "한 시즌 관리 차원"이라고 설명했다.`, 'mix', { tw: 1, twSolo: sd }); } catch (e) {}
    return sd === 'B' ? '올 시즌은 타석에만 선다. 마운드는 내년에 다시.' : '올 시즌은 마운드에만 선다. 방망이는 내년에 다시.';
  };
  const _cmSolo = comments;
  comments = function (tone, x) {
    let out = _cmSolo.apply(this, arguments);
    try { if (x && x.twSolo && x.twRk && Array.isArray(out)) { const L = x.twSolo === 'B' ? [['신인이니까 하나부터 제대로 하는 것도 방법이다', ['첫해부터 무리할 필요 없음', '길게 보자']], ['프로 적응부터 하고 이도류는 그다음이다', ['오타니도 처음엔 관리받았다', 'ㅇㅇ 순서가 맞음']], ['타격 재능이 더 확실하다는 판단이겠지', ['스카우팅 리포트 보면 이해는 감', '마운드 재능 아깝다']], ['마운드 쪽 재능도 아까운데 내년엔 꼭 던지는 거 보자', ['적응만 하면 바로 던지겠지', '2년 차엔 투타 둘 다 가자']]] : [['투수로 먼저 프로 적응 좋다', ['첫해는 하나만 해도 충분함', '길게 보자']], ['방망이는 아깝지만 첫해니까', ['타석은 내년에 봐도 늦지 않다', '오타니도 처음엔 관리받았다']], ['구단이 마운드 쪽 재능을 더 높게 본 듯', ['스카우팅 리포트 보면 이해는 감', '공 빠르다던데 기대된다']], ['고교 때 방망이도 좋았는데 내년엔 타석도 보자', ['2년 차엔 투타 둘 다 가자', '적응만 하면 바로 친다']]];
        const C = L.filter(z => !seenHas(z[0])); out = shuffle(C).slice(0, 3).map(([t, re]) => { seenAdd(t); return mkC(t, [{ nk: pick(NICKS), t: pick(re), up: ri(40, 900) }], { up: ri(1500, 6000) }); }).concat(shuffle(['프로 첫해 다치지만 말고 화이팅', '신인 응원한다 천천히 가자', '드래프트 때부터 기대했다', '이도류 신인이라니 설렌다 ㅋㅋ', '2군 말고 1군에서 보고 싶다']).slice(0, 2).map(t => mkC(t, [], { up: ri(300, 2000) }))); return out; } /* 신인(아직 한 경기도 안 뜀)이면 성적·수비 얘기 기존 댓글은 다 빼고 신인 맞춤 줄만 */
      if (x && x.twSolo && Array.isArray(out)) { const L = x.twSolo === 'B' ? [['한 시즌 쉬어 가는 게 맞다 길게 봐야지', ['몸이 재산이다', '내년에 투타 완전체로 보자']], ['투수 성적 보면 이게 정답이긴 함', ['방망이라도 살리자', '마운드 미련은 내년에']], ['이도류 접는 거 아니지? 딱 1년만이지?', ['구단이 1년이라고 못 박음', '내년에 다시 던진다더라']]] : [['투수만 하면 에이스급이라는 거 증명해라', ['이닝 많이 먹자', '타석 안 서니까 체력은 남겠네']], ['방망이 1년 쉬는 거 아깝긴 하다', ['그래도 몸 관리가 먼저', '내년에 다시 치면 됨']], ['이도류 1년 휴업이네 ㅋㅋ', ['휴업이라도 투수로 잘하면 됨', '내년엔 둘 다 보자']]]; out = shuffle(L).slice(0, 2).map(([t, re]) => mkC(t, [{ nk: pick(NICKS), t: pick(re), up: ri(20, 600) }], { up: ri(400, 2400) })).concat(out.slice(0, 4)); } } catch (e) {}
    return out;
  };
}
/* v881: ① 이도류는 이벤트 선택지로 오르는 능력치·성장 포인트를 아주 살짝 더 (×1.08) — 키울 게 두 배라
         ② 이도류 은퇴 댓글 추가 (레퍼런스: 만화 같은 커리어 · 기록지 두 장 · 육각형 · 명전 투수냐 타자냐) */
{
  const _afTW8 = applyFx;
  applyFx = function (fx) {
    try {
      if (fx && ME && ME.tw && (fx.stat || (typeof fx.xp === 'number' && fx.xp > 0))) {
        const f2 = Object.assign({}, fx);
        if (fx.stat) { f2.stat = {}; for (const k in fx.stat) { const v = fx.stat[k]; f2.stat[k] = v > 0 ? Math.round(v * 1.08 * 100) / 100 : v; } }
        if (typeof fx.xp === 'number' && fx.xp > 0) f2.xp = fx.xp * 1.08;
        return _afTW8.call(this, f2);
      }
    } catch (e) {}
    return _afTW8.apply(this, arguments);
  };
  const _cmRet8 = comments;
  comments = function (tone, x) {
    let out = _cmRet8.apply(this, arguments);
    try {
      if (tone !== 'retire' || !Array.isArray(out) || !(ME && (ME.tw || ME.twEnd))) return out;
      const T = twCarTot(), gn = giv(ME.name), hof = !!(S.ended && S.ended.hof), tier = hof || T.w >= 60 ? 3 : T.w >= 35 ? 2 : T.w >= 15 ? 1 : 0, L = [];
      if (tier === 3) L.push(['이제 야구 만화 작가들 다시 일할 수 있겠다 현실이 만화를 이기던 시대 끝', ['만화보다 만화 같던 커리어', '작가들 숨통 트이겠네 ㅋㅋ']],
        ['명예의 전당은 투수로 들어가냐 타자로 들어가냐 이게 진짜 고민이다', ['둘 다 들어가야지', '명판 두 개 걸자 ㅋㅋ']],
        ['이런 선수를 같은 시대에 직관으로 본 게 행운이었다', ['손주한테 자랑할 거리 생김', 'ㄹㅇ 같은 시대에 봐서 감사']],
        [`장담컨대 ${gn} 같은 육각형 선수는 다시는 안 나온다`, ['투수 퀄리티 타자 퀄리티 다 됐던 선수', '100년에 한 명']],
        [`은퇴식에서 마지막 공 던지고 마지막 타석까지 서라 ${gn}답게`, ['그게 제일 어울림', '그 장면 보면 울 듯']]);
      else if (tier === 2) L.push(['투수로도 타자로도 기억나는 장면이 있는 선수 흔치 않다', ['둘 다 하이라이트 있음 ㅋㅋ', '그게 이도류지']],
        [`등판 다음 날에도 타석에 서던 ${gn} 그 체력이 아직도 신기하다`, ['몸 관리가 진짜 대단했다', '쉬는 날이 없었음']],
        ['이도류로 이만큼 버틴 것 자체가 기록이다', ['둘 중 하나만 했으면 더 오래 했을 수도', '그래도 둘 다 해서 의미 있다']]);
      else L.push(['한쪽만 했으면 어땠을까 궁금하긴 한데 그래도 도전은 멋있었다', ['후회 없으면 된 거지', '그 도전 덕에 후배들이 따라 한다']],
        ['던지고 치는 거 둘 다 하느라 고생 많았다 이제 하나만 해도 된다', ['코치로는 투수 코치냐 타격 코치냐 ㅋㅋ', '두 번째 인생 응원한다']]);
      const C = shuffle(L.filter(([t]) => !seenHas(josaFix(t)))).slice(0, tier >= 2 ? 2 : 1);
      C.forEach(([t, re], i) => { seenAdd(josaFix(t)); out.splice(Math.min(out.length, 2 + i * 2), 0, mkC(josaFix(t), [{ nk: pick(NICKS), t: pick(re), up: ri(40, 1200) }], { up: ri(tier >= 2 ? 2000 : 400, tier >= 2 ? 7000 : 2500) })); });
    } catch (e) {}
    return out;
  };
}
/* v882: 명예의 전당에 '이도류 통산 순위' 탭 (일단 자리만 · 서버에는 이도류 기록을 안 올리므로 지금은 비어 있음 — 정식 출시 때 kind=T로 집계) */
{
  HOF_CAT.T = [['wwar', '명예의 전당 점수', 1], ['war', '투타 합산 WAR', 1], ['bwar', '타자 WAR', 1], ['pwar', '투수 WAR', 1], ['hr', '홈런', 0], ['h', '안타', 0], ['rbi', '타점', 0], ['sb', '도루', 0], ['w', '승', 0], ['k', '탈삼진', 0], ['ip', '이닝', 1], ['sv', '세이브', 0], ['hld', '홀드', 0], ['avg', '타율 (2000타석+)', 3], ['ops', 'OPS (2000타석+)', 3], ['era', '평균자책점 (600이닝+)', 2], ['tt', '10승·10홈런 시즌', 0], ['g', '출장', 0], ['rings', '우승', 0], ['earn', '통산 수입', 0]]; /* 12/1 유저: 이도류 통산 순위 정식 목록 (+홀드) */
  const _vHofT = vHof;
  vHof = function () {
    let h = _vHofT.apply(this, arguments);
    try {
      const tab = ui.hof.tab || 'hall';
      h = h.replace(/(<button class="[^"]*" data-hof="tab" data-v="P">투수 통산 순위<\/button>)/, `$1<button class="${tab === 'T' ? 'on' : ''}" data-hof="tab" data-v="T">이도류 통산 순위</button>`);
      if (tab === 'T' && hofCfg() && !(typeof TW_HOF_LIVE !== 'undefined' && TW_HOF_LIVE)) {
        const body = '<div class="hof-cats">' + HOF_CAT.T.map(c => `<span class="chip">${c[1]}</span>`).join('') + '</div><div class="hof-list"><div class="hof-msg">이도류 통산 순위는 투타겸업이 정식으로 열리면 집계돼요.<br>투수 WAR과 타자 WAR을 합친 기록으로 순위를 매겨요.</div></div>';
        const a = h.indexOf('</div>', h.indexOf('<div class="seg">')) + 6, b2 = h.indexOf('<div class="row" style="gap:8px"><button class="btn sm" data-hof="refresh">');
        if (a > 5 && b2 > a) h = h.slice(0, a) + body + h.slice(b2);
      }
    } catch (e) {}
    return h;
  };
}

/* v883: 이도류 반기 결산은 위에서 phaseArticle을 다시 감싸서, 후반기 '페이스' 제거(v881)가 안 먹던 것 — 한 번 더 감쌈 */
{const _paX883=phaseArticle;phaseArticle=function(){const id0=S&&S.artId||0,end=S&&S.phase===2;const r=_paX883.apply(this,arguments);try{if(end&&typeof window.scrub881==='function'&&Array.isArray(S.arts))S.arts.filter(a=>a&&a.id>id0).forEach(window.scrub881)}catch(e){}return r}}

/* 11/30 유저: 이도류 댓글 더 다양하게·비율 조금 더 — 상황별 풀 확장 + 일반 기사용(gen) */
TWCM.gen = [
  ['이도류 기사는 일단 클릭하고 본다', ['조회수 보장 ㅋㅋ']],
  ['투타겸업 하는 선수 응원하는 맛이 있다', ['보는 재미가 두 배']],
  ['{g} 오늘 투수로 나오냐 타자로 나오냐 매일 확인함 ㅋㅋ', ['둘 다 나오는 날이 제일 좋음']],
  ['한국에서 이런 선수 보는 날이 올 줄이야', ['오타니만 되는 줄 알았는데']],
  ['기록지 두 장 보는 맛 ㅋㅋ', ['투수 기록 타자 기록 따로 찾아봄']],
  ['이도류는 몸 관리가 반이다 구단 잘해라', ['트레이닝 파트 고생 많다']],
  ['오타니 따라 한다고 욕하던 사람들 요즘 조용하네', ['결과로 말하는 중']],
  ['투구 수 관리에 타석 관리까지 감독도 머리 아프겠다', ['행복한 고민이지']],
  ['WAR 투타 합치면 리그 상위권일 듯', ['합산하면 무섭다 진짜']],
  ['{g} 유니폼 하나로 투수 굿즈 타자 굿즈 다 되네 ㅋㅋ', ['구단 굿즈팀 신났다']]];
TWCM.both.push(['오늘도 투타 둘 다 정상 영업', ['사장님 쉬는 날 없음 ㅋㅋ']], ['선발 로테에 중심 타선까지 혼자 채우는 선수', ['연봉 두 배 줘라']], ['투수로 10승 타자로 두 자릿수 홈런 이거 진짜 된다', ['그럼 역사다']], ['이 선수 하나로 엔트리 한 자리가 남는다 ㅋㅋ', ['감독 입장에선 꿀']], ['오타니 소리가 이제 부담이 아니라 칭찬이다', ['인정할 건 인정해야지']]);
TWCM.bat.push(['타석에선 중심 타자인데 마운드에선 아직 물음표', ['그래도 이닝은 먹어 줌']], ['방망이 덕분에 투수 성적 욕은 좀 덜 먹는다', ['타격이 다 덮어 줌']], ['투구 폼부터 다시 잡자 타격은 걱정 없다', ['비시즌 숙제 확정']]);
TWCM.pit.push(['마운드에선 에이스인데 타석에선 하위 타선 느낌', ['그래도 가끔 장타는 나옴']], ['투수 {g}가 타자 {g} 먹여 살리는 중', ['투수 쪽이 효자다']], ['타격은 덤이라고 생각하면 마음 편하다', ['투수로만 봐도 충분히 좋음']]);
TWCM.none.push(['겸업 첫해는 원래 이렇다 한 시즌만 더 보자', ['적응 기간은 줘야지']], ['몸이 두 개가 아닌데 둘 다 잘하는 게 더 이상한 거임', ['그러니까 오타니가 대단한 거']], ['이대로면 구단이 하나 고르라고 할 듯', ['선택의 시간이 온다']]);
TWCM.game_both.push(['선발승에 멀티히트 이게 사람이냐', ['게임에서도 안 나오는 스탯']], ['오늘 하이라이트 절반이 {g}다', ['편집자도 고생했다 ㅋㅋ']]);
TWCM.game_bat.push(['실점은 했는데 결승타도 본인이 쳤다 ㅋㅋ', ['병 주고 약 주고']], ['투수로는 아쉬웠는데 타자로 하드캐리', ['오늘은 타자 {g} 데이']]);
TWCM.game_pit.push(['방망이 침묵해도 투구로 다 갚았다', ['이게 이도류의 보험이지']], ['타석 무안타는 괜찮다 오늘 투구면 충분', ['에이스 모드 ON']], ['던지는 날은 타격 기대 안 하는 게 맞다', ['투구에 집중한 거 보임']]);
TWCM.game_none.push(['던지고 치고 다 안 되는 날도 있다', ['내일은 둘 중 하나는 되겠지']], ['오늘은 몸이 무거워 보였다 관리 필요', ['연투에 연타석은 무리임']]);
TWCM.hurt.push(['이도류는 아프면 두 배로 손해다 진짜 조심해라', ['완벽하게 회복하고 와라']], ['투구랑 타격 둘 다 쉬어야 하니 더 아쉽다', ['복귀하면 하나씩 천천히']]);

/* 11/30 유저: 이도류 댓글도 기존 로직 그대로 — 던진 경기는 투수 댓글 로직, 던지고 친 경기는 타자 댓글 + 투수 댓글을 섞어서 (예전엔 타자 댓글만 기본으로 붙음) */
{
  const _cmTWM = comments;
  comments = function (tone, x) {
    if (!(ME && ME.tw) || !x || typeof twCtx !== 'function' || x.tw) return _cmTWM.apply(this, arguments);
    try {
      const pit = (x.ipO || 0) > 0, bat = (x.gPA || 0) > 0;
      if (pit && !bat) return twCtx(1, () => _cmTWM.call(this, tone, x));
      if (pit && bat) {
        const b = _cmTWM.call(this, tone, x) || [];
        const xp = Object.assign({}, x); delete xp.gPA; delete xp.gH; delete xp.gHR; delete xp.gRBI; delete xp.gBB; delete xp.pl;
        const p = twCtx(1, () => _cmTWM.call(this, tone, xp)) || [];
        const seen = new Set(b.map(c => c && c.t)), pp = p.filter(c => c && !seen.has(c.t) && !c.must);
        const n = Math.max(b.length, 6), out = []; let i = 0, j = 0;
        while (out.length < n && (i < b.length || j < pp.length)) { if (j < pp.length && out.length % 3 === 1) out.push(pp[j++]); else if (i < b.length) out.push(b[i++]); else out.push(pp[j++]); }
        return out;
      }
    } catch (e) {}
    return _cmTWM.apply(this, arguments);
  };
}

/* 11/30: 투수 보직 면담 — '불펜이라도 1군에서' 요청 */
ACT.twMop = function () { if (R() < cl(.35 + (S.rel.coach - 50) / 100, .15, .7)) { S.twMopY = S.y; return '감독이 고개를 끄덕였다. "점수 차 큰 경기에 한 번씩 올려 볼게."'; } return '"지금은 타석에 집중해." 감독은 단호했다.'; };

/* 11/30: 시즌 보직 면담 선택 */
ACT.twPlan = function (a) { if (a && a.p === 'SP') { ME.ppos = 'SP'; S.twBad = 0; ME.fat = cl((ME.fat || 0) + 3, 0, 100); return '"선발로 한번 가 보자." 감독이 로테이션 자리를 비워 두겠다고 했다.'; } ME.ppos = 'RP'; ME.fat = cl((ME.fat || 0) - 4, 0, 100); return '"그럼 뒤에서 짧게 막아 줘." 타석에 더 자주 서게 됐다.'; };

/* 11/30 유저: 커리어 내내 가끔 '튀는 반기' — 반기마다 5% 확률로 타자 능력치 ×1.05, 따로 5% 확률로 투수 능력치 ×1.05 (그 반기 동안만, 화면에 따로 표시 안 함) */
{
  const BATK = ['con', 'pow', 'eye', 'spd', 'rng', 'fld', 'arm'], PITK = ['velo', 'stf', 'ctl', 'pcl', 'sta'];
  const _ibHot = itemBonus;
  itemBonus = function (k) {
    const b = _ibHot.apply(this, arguments);
    try {
      const h = S && S._twHot;
      if (ME && ME.tw && h && h.k === S.y + ':' + S.phase && ((h.b && BATK.includes(k)) || (h.p && (PITK.includes(k) || PITCHES.includes(k))))) return b + raw(k) * .05;
    } catch (e) {}
    return b;
  };
  const _advHot = advance;
  advance = function () {
    try { if (ME && ME.tw && S && (S.phase === 1 || S.phase === 2)) { const k = S.y + ':' + S.phase; if (!S._twHot || S._twHot.k !== k) S._twHot = typeof twDH === 'function' && twDH() ? { k, b: false, p: false } : { k, b: R() < .05, p: R() < .05 }; /* 12/1 유저: 지명타자 이도류는 튀는 반기 없음 */ } } catch (e) {}
    return _advHot.apply(this, arguments);
  };
}
/* 11/30 유저: 이도류 댓글 더 — 상황별 추가 */
TWCM.gen.push(['투수 기록 보고 타자 기록 보고 하루가 바쁘다 ㅋㅋ', ['이도류 팬의 숙명']], ['{g} 등판 날 직관 가면 투수도 보고 타자도 본다 개이득', ['티켓값 두 배 뽑음']], ['이도류 처음 한다고 했을 때 다들 말렸던 거 기억난다', ['지금은 아무도 말 안 함 ㅋㅋ']], ['오타니 이후로 진짜 이런 선수가 또 나오네', ['한국에서 나올 줄은 몰랐다']], ['라인업 카드에 투수 칸 타자 칸 둘 다 {g} ㅋㅋ', ['감독이 이름 두 번 씀']], ['투구 수 100개 던지고 다음 날 4타석 서는 게 말이 되냐', ['체력이 괴물이다']], ['이도류는 시즌 끝까지 아프지만 않으면 된다', ['관리만 잘하면 역대급']], ['WAR 계산할 때 투수 따로 타자 따로 더해야 돼서 귀찮다 ㅋㅋ', ['행복한 귀찮음']]);
TWCM.both.push(['투수 {g}랑 타자 {g}가 같은 사람이라는 게 아직도 신기함', ['두 명 계약한 셈']], ['선발 투수가 홈런 더비 나가도 되겠다 ㅋㅋ', ['올스타 때 둘 다 시켜라']], ['한 시즌에 투타 둘 다 커리어 하이 찍는 거 처음 봄', ['이게 성장이다']], ['연봉 협상 때 투수 고과 타자 고과 다 받아야 됨 ㅋㅋ', ['구단 머리 아프겠다']]);
TWCM.bat.push(['타자로는 이미 리그 정상급인데 투수가 따라와 주질 않네', ['투구는 시간이 더 필요함']], ['방망이 하나만 보면 FA 대박인데 투수 성적이 발목 잡는다', ['그래도 둘 다 하는 게 가치지']]);
TWCM.pit.push(['마운드에선 에이스인데 타석 들어가면 다른 사람 됨 ㅋㅋ', ['투수 집중하라는 신호다']], ['투구는 리그 정상급인데 타격은 아직 연습 중인 느낌', ['타석은 덤이라 생각하자']]);
TWCM.game_both.push(['오늘 승리 투수가 결승타까지 치면 MVP 말고 뭘 주냐', ['상 하나 새로 만들어라']], ['상대 팀 오늘 {g} 한 명한테 졌다', ['혼자 북 치고 장구 치고']], ['직관 간 사람들 오늘 레전드 경기 봤네', ['표 구한 사람 부럽다']]);
TWCM.game_pit.push(['오늘은 투수 {g} 데이 타석은 쉬어 가자', ['던지는 날은 이게 맞다']], ['투구로 승리 챙겼으면 타석은 신경 안 쓴다', ['에이스 모드']]);
TWCM.game_bat.push(['오늘 마운드는 잊고 방망이만 기억하자', ['타자 {g}가 살렸다']], ['투구에서 잃은 점수 본인이 다 찾아왔다', ['셀프 복구 ㅋㅋ']]);
TWCM.none.push(['둘 다 하니까 둘 다 평범해지는 거 아니냐는 말 나온다', ['아직 판단은 이르다']], ['이도류 3년 차까지는 원래 성적 들쭉날쭉하다', ['기다려 주자']]);
TWCM.gen.push(['투수 연봉 타자 연봉 합치면 얼마를 받아야 되는 거냐 ㅋㅋ', ['FA 때 계산기 터진다']], ['이도류는 FA 때 몸값 계산이 안 된다 진짜', ['투수 FA + 타자 FA 두 장 ㅋㅋ']], ['다른 팀 팬인데 {g}는 인정한다 이도류 응원함', ['리그 전체 자산']], ['올스타 투표 투수로 해야 되냐 타자로 해야 되냐 ㅋㅋ', ['둘 다 찍었다']], ['{g} 덕분에 지명타자 자리 하나 아낀다', ['로스터 운영 꿀']], ['선발 다음 날 지명타자로 나오는 거 보면 몸이 진짜 튼튼하다', ['회복력 미쳤다']], ['이도류가 꿈이 아니라 현실이 됐다', ['어릴 때 야구 게임에서나 하던 거']], ['투타 둘 다 하다 보니까 야구 보는 시간이 두 배 ㅋㅋ', ['행복한 고생']]);

/* 11/30 유저: 투타겸업은 투수·야수 상을 둘 다 받을 수 있게 — KBO 골든글러브 투수+포지션 2개, MLB 사이영상+실버슬러거·MVP
   (예전엔 시상 판정을 타자 쪽으로만 해서 투수 상 후보가 안 됐음) · 투수 쪽 기준은 단일 투수 기준과 같은 곡선 (투구 WAR·이닝·평균자책) */
{
  const _awTW2 = awards;
  awards = function (rep) {
    const r = _awTW2.apply(this, arguments);
    try {
      if (!(ME && ME.tw && S && S.stage === 'pro' && S.pro)) return r;
      const lg = S.pro.league, rows = S.rows.filter(z => z.y === S.y && z.lv === lg); if (!rows.length) return r;
      const pt = blankP(); rows.forEach(z => addTo(pt, z.p)); if ((pt.outs || 0) < 240) return r;
      const wp = rows.reduce((a, z) => a + twSide('P', () => rowWAR(z)), 0), ip = pt.outs / 3, era = pt.R * 27 / pt.outs, sgm = v => 1 / (1 + Math.exp(-v));
      const giveA = n => { S.awards.push({ y: S.y, n }); S.rel.fame = cl(S.rel.fame + 4, 0, 100); S.money += 300; try { feat(`${S.y} ${n} 수상`, 1); } catch (e) {} };
      if (lg === 'KBO' && !S.awards.some(a => a.y === S.y && a.n === '골든글러브 (투수)')) {
        const pr = .9 * sgm((wp - 4.3) / .45) * sgm((ip - 115) / 10) * sgm((3.7 - era) / .3);
        if (R() < pr) {
          giveA('골든글러브 (투수)'); S.ach.gg = S.ach.gg || S.y;
          const both = S.awards.some(a => a.y === S.y && /^골든글러브 \((?!투수)/.test(a.n));
          try { const dhN = /지명타자/.test((S.awards.find(a => a.y === S.y && /^골든글러브 \((?!투수)/.test(a.n)) || {}).n || ''), yN = dhN ? '지명타자' : '야수', nB = S.awards.filter(a => a.n === '골든글러브 (투수)' && S.awards.some(b => b.y === a.y && /^골든글러브 \((?!투수)/.test(b.n))).length; /* 11/30: '리그 최초'는 처음 한 번만 · 지명타자면 '투수·지명타자' */
          article(both ? (nB <= 1 ? `${ME.name}, 골든글러브 투수·${yN} 동시 수상… 리그 최초의 투타 2관왕` : `${ME.name}, 통산 ${nB}번째 골든글러브 투수·${yN} 동시 수상`) : `${ME.name}, 투수 부문 골든글러브… 타석까지 서는 선발`, both ? `${jo(ME.name, '은', '는')} 투수 부문과 ${yN} 부문 골든글러브를 동시에 품었다. 마운드 ${pt.W}승 평균자책 ${era.toFixed(2)}, 타석에서도 정상급 활약이었다.` : `${jo(ME.name, '은', '는')} ${pt.W}승 평균자책 ${era.toFixed(2)}로 투수 부문 골든글러브를 받았다.`, 'award', { tw: 1 }); } catch (e) {}
        }
      }
      if (lg === 'MLB' && !S.awards.some(a => a.y === S.y && /사이영/.test(a.n))) {
        const lgN = (() => { try { return mlbSeed().lg === 'NL' ? '내셔널리그' : '아메리칸리그'; } catch (e) { return '아메리칸리그'; } })();
        const pc = .95 * sgm((wp - (typeof CYW825 === 'number' ? CYW825 : 8.25)) / .55) * sgm((ip - 150) / 6) * sgm((2.9 - era) / .15);
        if (R() < pc) { giveA(`${lgN} 사이영상`); try { article(`${ME.name}, ${lgN} 사이영상! 타석에 서는 투수가 해냈다`, `${jo(ME.name, '은', '는')} ${pt.W}승 평균자책 ${era.toFixed(2)}로 ${lgN} 사이영상을 받았다.`, 'award', { tw: 1 }); } catch (e) {} }
      }
    } catch (e) {}
    return r;
  };
}

/* 11/30 유저: 이도류 댓글 더 공부해서 — 실제 반응 패턴 (한국판 오타니 별명·학교/팀 이름 붙인 'OO 오타니', 투수냐 타자냐 논쟁,
   감독이 밀어줘야 된다, 몸 관리·연투 걱정, 오타니 룰, 기록 나열, 금액 환산, 만화·천재 비유, 메이저 스카우트, 전체 1순위) */
function twSch() { try { const r = (S.rows || []).filter(z => z.lv === 'hs').pop(); return r ? String(r.team) : '고교'; } catch (e) { return '고교'; } }
function twTeamN() { try { if (S.pro && S.pro.league === 'KBO') return TEAMS[S.pro.team].nick; if (S.pro && S.pro.tname) return String(S.pro.tname).replace(/\s*\(.*\)$/, ''); } catch (e) {} return '우리 팀'; }
TWCM.ama.push(
  ['{s} 오타니 소리 괜히 나오는 게 아니네', ['별명값 한다']], ['던지면 150 치면 장타 이게 고딩이냐', ['고교 레벨이 아니다']],
  ['메이저 스카우트들 벌써 경기장에 깔렸다던데', ['스피드건 든 사람들 다 미국 사람 ㅋㅋ']], ['프로 가면 투수냐 타자냐 이게 제일 궁금하다', ['둘 다 시켜 봐야지']],
  ['고교 때 투타 다 되는 애는 많은데 프로 가서도 되는 건 진짜 드물다', ['그래서 더 기대된다']], ['연투만 조심해라 팔 갈리면 끝이다', ['지도자들이 관리 잘해 줘야 됨']],
  ['한국판 오타니 이번엔 진짜일 수도 있다', ['몇 번 속았는데 이번엔 느낌이 다르다']]);
TWCM.draft = [
  ['투타겸업 밀어줄 감독 만나야 된다 이도류는 감독이 반이다', ['구단 의지가 제일 중요함']], ['유격수냐 선발이냐 스카우트들도 의견 갈린다던데', ['둘 다 시켜 보고 정하자']],
  ['메이저 거절하고 KBO 왔으면 구단이 진짜 잘 키워라', ['몇 년 뒤에 포스팅으로 가겠지']], ['{t} 오타니 탄생 예고', ['별명 벌써 정해졌네 ㅋㅋ']],
  ['프로 와서 투타 다 하겠다는 거 응원한다 해 보고 안 되면 그때 정하면 되지', ['도전은 젊을 때 하는 거다']], ['몸 관리 무너지면 둘 다 망한다 무리시키지 마라', ['구단 의료진 일 잘해라']],
  ['오타니도 처음엔 다들 말렸다 해 보게 둬라', ['결과로 보여 주면 된다']]];
TWCM.gen.push(
  ['{t} 오타니 소리 나온다 이 별명 괜찮네', ['다른 별명 필요 없음']], ['투수가 본업이냐 타자가 본업이냐 아직도 결론 안 남 ㅋㅋ', ['둘 다 본업이다']],
  ['타격 재능이 더 낫다 vs 투수가 더 밝다 이 싸움 매년 한다', ['둘 다 하면 되잖아 ㅋㅋ']], ['KBO도 오타니 룰 정식으로 만들어 줘라 선발 날 지명타자로 계속 치게', ['이 선수 하나 때문에라도 필요함']],
  ['오래 하려면 결국 하나에 집중해야 된다는 말 매년 나오는데 매년 증명함', ['계속 증명해 줘라']], ['이도류 처음 한다고 할 때 무모하다던 사람들 다 어디 감', ['조용해졌다 ㅋㅋ']]);
TWCM.both.push(
  ['승리투수 + 멀티히트 + 타점 이걸 한 사람이 다 했다', ['기록지 보는데 웃음만 나옴']], ['이 퍼포먼스면 FA 때 얼마를 줘도 싸다', ['투수 FA + 타자 FA 값이다']],
  ['야구 만화 이제 안 봐도 된다 실시간으로 보는 중', ['작가들 은퇴해야 함 ㅋㅋ']], ['할 말이 없다 그냥 천재다', ['덧붙일 말이 없다']],
  ['이 기록 100년 지나도 깨질까', ['이 선수 본인이 깨겠지']]);
TWCM.praise.push(
  ['오늘 경기 하나로 설명 끝 이게 이도류다', ['교과서에 실어라']], ['던지고 치고 뛰고 이게 야구 게임이냐', ['밸런스 패치 시급 ㅋㅋ']]);
TWCM.hurt.push(
  ['투타 병행하면 몸 관리 무너진다던 말 나오겠다 ㅠ', ['이번 한 번이다 관리 잘하자']], ['팔 아프면 당분간 타자로만 뛰어도 된다 무리 금지', ['오타니도 수술하고 타자로 뛰었다']]);

/* v884 (11/30 유저 "댓글 다채롭게 · 비하밈도 조금 · 기존 타자/투수 로직 따라가게")
   상황별 kind에만 넣어서 성적이랑 맞게 나옴: none=투타 둘 다 부진 · bat=타격 좋고 투구 부진 · pit=투구 좋고 타격 부진 · game_*=그날 경기
   가벼운 놀림(이도저도류·선풍기·방화범·체험판…)만, 욕설·지역·팀 비하 X */
TWCM.none.push(
  ['이번 시즌은 이도저도류 소리 들어도 할 말 없다', ['하나만 하라고 하나만']],
  ['마운드에선 불 지르고 타석에선 선풍기 돌리고', ['바람으로 불 끄려는 큰 그림인가 ㅋㅋ']],
  ['오타니 체험판 기간 끝난 듯', ['정품 결제는 언제 하냐']],
  ['투타겸업이 아니라 투타겸부진', ['말 잘 만드네 ㅋㅋ', '아직 시즌 남았다']],
  ['두 마리 토끼 잡다가 둘 다 놓친 케이스', ['그래도 아직 젊다 한 마리부터 잡자']],
  ['이럴 거면 한쪽만 해서 평균이라도 찍자', ['평균만 해도 어디냐']],
  ['이 선수 보면 오타니가 왜 대단한지 알게 됨', ['비교 대상이 너무 세다']]);
TWCM.bat.push(
  ['타자 {g}는 효자 투수 {g}는 불효자', ['한 몸에 둘이 사는 중 ㅋㅋ']],
  ['자기가 불 지르고 자기가 홈런으로 끄는 셀프 소방수', ['자급자족 야구 ㅋㅋ']],
  ['타석에선 그렇게 잘 치면서 마운드에선 칠 공만 준다', ['타자 마음을 너무 잘 알아서 그럼 ㅋㅋ']],
  ['투수는 취미로 하는 거 맞지?', ['취미 치고는 이닝 많이 먹음']],
  ['방화범 겸 중심 타자 직업이 두 개라 바쁘다', ['불 지른 만큼 쳐서 갚음']],
  ['타격 재능이 아깝다 마운드는 잠깐 쉬자', ['지명타자 소리 슬슬 나온다']]);
TWCM.pit.push(
  ['타석에선 선풍기 마운드에선 에이스', ['바람 많이 쐬고 공은 잘 던짐 ㅋㅋ']],
  ['타격은 체험판 투구는 정품', ['정품만 써도 충분하다']],
  ['물방망이가 에이스 연봉 깎아 먹는 중', ['투수 연봉만 계산해 줘라']],
  ['타석에 서는 건 팬서비스 차원인 듯', ['그래도 가끔 하나씩은 쳐 줌']],
  ['투수가 타석에 선 느낌 아 투수 맞구나', ['정확한 평가 ㅋㅋ']],
  ['방망이는 잠깐 내려놓고 마운드만 봐도 된다', ['투수로는 이미 일류']]);
TWCM.game_none.push(
  ['오늘은 마운드에서 불 지르고 타석에서 삼진으로 마무리', ['풀코스 요리 ㅋㅋ ㅠ']],
  ['1인 2역으로 패배 지분 혼자 다 먹음', ['내일 1인 2역으로 갚아라']],
  ['오늘은 이도류가 아니라 이도포기류', ['그런 날도 있다 내일 보자']],
  ['상대 팀 수훈선수 {g}', ['상대 팬들이 고맙다더라 ㅋㅋ ㅠ']]);
TWCM.game_bat.push(
  ['셀프 방화 셀프 진화', ['결자해지 ㅋㅋ']],
  ['투수 {g} 때문에 쌓인 화 타자 {g}가 풀어 줌', ['다중인격 야구 ㅋㅋ']],
  ['준 점수 자기 방망이로 다 갚는 빚 없는 남자', ['신용등급 1등급 ㅋㅋ']]);
TWCM.game_pit.push(
  ['타석 무안타는 못 본 걸로 하자', ['오늘은 투수 {g}만 기억해라']],
  ['방망이는 집에 두고 와도 될 뻔', ['글러브만 챙겨도 충분했다 ㅋㅋ']],
  ['타석이 휴식 시간이었다 치자', ['쉬면서 던지니까 잘 던지지']]);
TWCM.praise.push(['야구 게임에서 이렇게 키우면 사기캐 소리 듣는다', ['현실에서 하는 중 ㅋㅋ']]); /* 잘한 날 전용 (1안타 경기에 붙던 것) */
TWCM.gen.push(
  ['혼자 엔트리 두 칸 먹는 욕심쟁이', ['연봉도 두 배로 먹어라']],
  ['투수 코치랑 타격 코치가 서로 자기 선수라고 싸움', ['양육권 분쟁 ㅋㅋ']],
  ['쉬는 날에도 불펜 아니면 배팅 케이지', ['워라밸 없는 남자']],
  ['동네 야구 에이스 겸 4번 타자가 그대로 프로 감', ['어릴 때 그 친구 실존함']]);
TWCM.ama.push(
  ['에이스 겸 4번 타자 동네 야구 주인공 그 자체', ['어느 학교나 한 명씩 있는 그 친구']],
  ['던지는 날도 치고 안 던지는 날도 친다 쉬는 날이 없음', ['고교 야구 혹사 주의']],
  ['투수냐 타자냐 스카우트들 머리 아프겠다', ['둘 다 시켜 보면 됨 ㅋㅋ']]);


/* 12/1 유저: 트리플A·퓨처스 반기 성적표에 이도류 투수 기록이 안 보이던 것 (기록은 쌓이는데 표시를 타자 쪽만 했음)
   → 마이너·퓨처스 칸도 '타자 성적'·'투수 성적' 따로 */
{
  const _ptTW = phaseTopHtml;
  phaseTopHtml = function () {
    let h = _ptTW.apply(this, arguments) || '';
    try {
      if (!(ME && ME.tw) || !S || S.stage !== 'pro' || !S.pro) return h;
      const r = S.report; if (!r || !(r.ph === 1 || r.ph === 2)) return h;
      const mlb = S.pro.league === 'MLB', lvs = mlb ? ['AAA', 'AA', 'A', 'fut'] : ['fut'];
      const NM = { AAA: '트리플A', AA: '더블A', A: '싱글A', fut: mlb ? '마이너' : '퓨처스' }, pn = PHASE[r.ph];
      lvs.forEach(lv => { const re = new RegExp(`(${r.y} ${pn} 내) 성적 · ${NM[lv]}`); h = h.replace(re, `$1 타자 성적 · ${NM[lv]}`); });
      let add = '';
      lvs.forEach(lv => { const t = yearTot(r.y, [lv]); if (!(t.p && t.p.outs > 0)) return; add += `<div class="ptop-k">${r.y} ${pn} 내 투수 성적 · ${NM[lv]}</div>${phaseStatTbl([['시즌', t.p]], true)}`; });
      if (!add) return h;
      if (!h) return `<div class="ptop">${add}</div>`;
      const k = h.indexOf('<div class="ptop-k" style="margin-top:6px">팀 순위');
      return k >= 0 ? h.slice(0, k) + add + h.slice(k) : h.replace(/<\/div>$/, add + '</div>');
    } catch (e) { return h; }
  };
}

/* 12/1 유저: 이도류 투수 쪽이 살짝 약함 → 시작할 때 변화구 능력치 합계 +10을 던질 수 있는 변화구에 골고루 (3개면 +3·+4·+3, 2개면 +5·+5, 1개면 +10) */
{
  const _ncBrk = newCareer;
  newCareer = function () {
    const r = _ncBrk.apply(this, arguments);
    try {
      if (ME && ME.tw && ME.pt) {
        const own = PITCHES.filter(k => k !== 'FB' && (ME.pt[k] || 0) > 0);
        const n = own.length;
        if (n) {
          const base = Math.floor(10 / n), extra = 10 - base * n, mid = Math.floor((n - 1) / 2);
          own.forEach((k, i) => { const add = base + (i >= mid && i < mid + extra ? 1 : 0); ME.pt[k] = Math.min(60, ME.pt[k] + add); });
        }
      }
    } catch (e) {}
    return r;
  };
}

/* 12/1 유저: 이도류는 '의외의 천재성'(새 변화구 장착) 첫 번째 확률↑
   · 원래 이 이벤트는 투수만(isP) 검사해서 이도류는 아예 안 떴음 → 이도류도 변화구를 메인/서브로 3달 이상 하면 같은 방식으로
   · 첫 번째는 메인 14% · 서브 8% (단일 투수의 2배), 두 번째부터는 단일 투수와 같은 기준 (메인 0.7% · 서브 0.4%) */
{
  const _msGen = monthStep;
  monthStep = function (rep) {
    const r = _msGen.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || ME.twEnd || S.stage !== 'pro' || !S.pro || ME.inj || !ME.pt) return r;
      if (S.twSolo && S.twSolo.y === S.y && S.twSolo.side === 'B') return r; /* 올해 타자만 하는 중이면 X */
      const pl = S.plan || {}, main = pl.main === 'brk', brk = main || pl.sub === 'brk'; if (!brk) return r;
      S.brkN = (S.brkN || 0) + 1;
      const gN = S.genN != null ? S.genN : (S.feats || []).filter(x => /의외의 천재성/.test(String(x && x.t || ''))).length;
      const pr = gN > 0 ? (main ? .007 : .004) : (main ? .14 : .08);
      if (S.brkN < 3 || R() >= pr) return r;
      const cand = PITCHES.filter(k => k !== 'FB' && !ME.pt[k]); if (!cand.length) return r;
      S.genN = gN + 1;
      const k = pick(cand), bd = ri(50, 60), v = cl(20 + (bd - 20) * .75, 20, Math.max(capOf(k), 20 + (bd - 20) * .75)); ME.pt[k] = v; const nm = LBL[k];
      const how = pick([`불펜 캐치볼 중에 장난삼아 던져본 ${nm}. 포수가 미트를 내려놓고 물었다. "방금 뭐야? 다시 던져봐."`, `타격 훈련 끝나고 불펜에 들러 그립을 살짝 바꿔봤다. 다음 날 던진 ${jo(nm, '이', '가')} 말도 안 되게 꺾였다.`, `타석에서 상대 투수 ${jo(nm, '을', '를')} 보고 따라 잡아본 그립. 투수코치가 "그거 진짜 쓸 수 있겠는데?" 하며 한참 웃었다.`]);
      feat(`의외의 천재성 — 새 구종 ${nm} 장착`, false);
      S.queue.push({ ch: [{ t: '확인', r: '새 구종을 레퍼토리에 넣었다. 올 시즌 써먹어 보자.' }], title: '✨ 의외의 천재성', text: `${josaFix(how)}\n\n몇 년을 붙잡고 있어도 안 되던 게, 어느 날 갑자기 손에 붙는다.\n새 구종 ${jo(nm, '이', '가')} 레퍼토리에 추가됐다. (${nm} ${Math.round(DV(v))})` });
      news(`${ME.name}, 새 구종 ${nm} 장착…"갑자기 됐다"`);
    } catch (e) {}
    return r;
  };
}

/* 12/1 유저: 이도류 + 포지션별 경기 댓글 (경기 기사 전용, 시즌 결산 X · 과하지 않게)
   커뮤 공부: 포수 출신 투수("포수 출신이라 그런가 수비 잘함" · "번트는 미친 거 아님?" · "○○이 던지고 ○○이 받으면 되겠다" · "피치컴 지가 누르냐" · "포수들이 다 딴딴함")
   투수 출신 야수("투수 출신답게 송구 준수" · "투수 출신이면 송구는 문제없음") · 유격수 출신("유격수 출신답게 어깨") · 오타니("수비는 안 하잖아, 1루라도 해라" · "고정 지타 겸업")
   · 등판 경기: 잘 던진 날 pg / 무너진 날 pb (35%) · 야수로 나간 경기: fd (15%) · 같은 줄은 3년 지나야 다시 */
{
  const TWPOS = {
    SS: { pg: [['유격수 짬바 어디 안 가네 투수 수비까지 깔끔', ['번트 타구 처리하는 거 보면 그냥 내야수임']], ['번트 대지 마라 마운드에 유격수 서 있다 ㅋㅋ', ['3루 선상 번트도 다 걷어냄']], ['1루 견제 들어가는 동작이 유격수 출신답게 빠르다', ['주자들 리드 폭 확 줄었다']]],
          pb: [['송구는 그렇게 정확한데 투구는 왜 다 가운데로 가냐', ['유격수 어깨 아깝다 ㅋㅋ']], ['그냥 유격수만 하자 어깨 아껴라', ['투수 하다 송구까지 망가질까 봐 무섭다']]],
          fd: [['투수 어깨로 던지니까 1루 송구가 대포다', ['깊은 타구도 노스텝으로 아웃']], ['투수 출신 유격수는 송구 걱정이 없다', ['어깨는 이미 검증 끝']]] },
    C:  { pg: [['던지는 것도 잘하고 받는 것도 잘하네', ['혼자 배터리 가능 ㅋㅋ']], ['{g}가 던지고 {g}가 받으면 되겠다', ['분신술 쓰면 됨 ㅋㅋ']], ['번트 수비는 미친 거 아니냐 포수 출신답다', ['타구 판단이 다름']]],
          pb: [['포수 출신이라더니 자기 공은 못 읽네', ['볼배합은 남이 짜 줘야 함 ㅋㅋ']], ['오늘은 마스크 쓰고 받는 게 낫겠다', ['포수 {g}가 투수 {g}를 못 막음']]],
          fd: [['도루 저지 송구가 그냥 직구다 ㅋㅋ', ['팝타임 미쳤다']], ['던지고 다음 날 앉아서 받는 포수 실화냐', ['포수들이 원래 딴딴하긴 함']]] },
    '2B': { pg: [['2루수 출신이라 그런지 투수 앞 땅볼 처리가 예술', ['병살 연결까지 완벽']], ['마운드에서도 키스톤 콤비 하는 줄', ['유격수랑 호흡 그대로 ㅋㅋ']]],
          pb: [['연장 15회 야수 등판 보는 느낌이다', ['아 원래 야수였지 ㅋㅋ']]],
          fd: [['병살 연결 송구가 칼같다', ['투수 출신이라 송구는 걱정 없음']]] },
    '3B': { pg: [['3루수 출신이라 강습 타구에도 안 쫄음', ['핫코너 짬바 ㅋㅋ']], ['투수 앞 강습 타구를 맨손으로 잡을 기세', ['3루에서 매일 보는 타구라 별거 아닌 듯']]],
          pb: [['연장 15회 야수 등판 보는 느낌이다', ['아 원래 야수였지 ㅋㅋ']]],
          fd: [['3루에서 1루까지 송구가 그냥 직구', ['핫코너 강견 인정']]] },
    '1B': { pg: [['1루 커버 들어가는 건 거의 본업 수준 ㅋㅋ', ['평소에 거기 서 있는 사람이라']], ['투수 땅볼 1루 토스가 제일 깔끔한 투수', ['1루수가 1루수한테 던지는 셈 ㅋㅋ']]],
          pb: [['1루수가 왜 마운드에 있냐는 소리 나온다', ['1루 미트 다시 껴라']]],
          fd: [['1루수인데 어깨는 투수라서 홈 송구도 된다', ['1루수 어깨 낭비 ㅋㅋ']]] },
    LF: { pg: [['좌익수 보던 애가 마운드에서 이렇게 던지면 반칙이지', ['외야에서 어깨 놀린 거였네']]],
          pb: [['외야 송구는 레이저인데 마운드에선 왜 볼넷만 주냐', ['송구랑 투구는 다르다']]],
          fd: [['좌익수 송구가 투수급이라 주자들이 안 뛴다', ['2루에서 홈 들어오다 멈춤 ㅋㅋ']]] },
    CF: { pg: [['중견수 출신이라 뒤에 수비 위치까지 직접 봐 주는 듯 ㅋㅋ', ['외야는 다 꿰고 있음']]],
          pb: [['오늘은 중견수로 돌아가는 게 팀을 위한 길', ['외야에선 그렇게 잘 잡더니']]],
          fd: [['투수 어깨 중견수 홈 송구는 반칙이다', ['주자들 3루에서 멈춤']]] },
    RF: { pg: [['우익수 출신이라 마운드에서도 공 끝에 힘이 실려 있다', ['3루 송구하던 어깨가 어디 가냐']]],
          pb: [['외야 송구는 레이저인데 마운드에선 왜 볼넷만 주냐', ['송구랑 투구는 다르다']]],
          fd: [['우익수 3루 송구가 그냥 투구다 ㅋㅋ', ['투수 출신 레이저']]] },
    DH: { pg: [['수비 안 하고 던지기만 하니까 팔이 싱싱하다', ['지명타자 이도류의 장점']], ['지명타자 이도류는 결국 오타니 루트다', ['수비 안 하니까 체력은 남지']]],
          pb: [['수비도 안 하는데 투구까지 이러면 곤란하다', ['지명타자 자리 비워 둔 값은 해야지']]],
          fd: [] }
  };
  const FDG = [['투구하고 송구하고 어깨가 남아나냐', ['관리 좀 해 줘라']], ['오타니도 안 하는 수비까지 하는 이도류', ['수비 볼 때까지 인정 안 한다던 사람들 조용']]];
  const posTW = () => { try { return (typeof twDH === 'function' && twDH()) ? 'DH' : (ME.bpos || ME.pos); } catch (e) { return ME.pos; } };
  const pickL = (L, k) => {
    const U = S._twU = S._twU || {}, fx = t => t.replace(/\{g\}/g, twGn());
    const C = L.map(([t, r]) => [fx(t), r.map(fx)]).filter(z => (!U[z[0]] || S.y - U[z[0]] >= 3) && !seenHas(josaFix(z[0])));
    return shuffle(C).sort((a, b) => (U[a[0]] || 0) - (U[b[0]] || 0)).slice(0, k).map(z => { U[z[0]] = S.y; return mkC(josaFix(z[0]), R() < .7 ? [{ nk: pick(NICKS), t: josaFix(pick(z[1])), up: ri(30, 900) }] : [], { up: ri(800, 4800) }); });
  };
  const _arTP = article;
  article = function (head, body, tone, x) {
    const r = _arTP.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || ME.twEnd || !S || S.stage !== 'pro' || !x || x.twk) return r;
      const a = S.arts && S.arts[0]; if (!a || !Array.isArray(a.cm)) return r;
      const P = TWPOS[posTW()]; if (!P) return r;
      let L = null;
      if (x.tw === 1 && x.ipO != null) {
        const pitG = x.ipO >= 18 && (x.ra || 0) <= 2, pitB = (x.ra || 0) >= 4;
        if (pitG && R() < .35) L = P.pg; else if (pitB && R() < .35 && !/^(ring|ws|psWin|gold)$/.test(String(tone || ''))) L = P.pb;
      } else if (x.gPA != null && x.ipO == null && posTW() !== 'DH' && R() < .15) L = P.fd.concat(R() < .3 ? FDG : []);
      if (!L || !L.length) return r;
      pickL(L, 1).forEach(c => a.cm.splice(Math.min(a.cm.length, 2), 0, c));
    } catch (e) {}
    return r;
  };
}

/* 12/1 유저 "이도류 댓글 더 공부해서" — 디시 국야·MLB갤 투타겸업 글·댓글 패턴 공부분 (1차)
   독이 든 성배 · 선발 쉬는 날 방망이 = 혹사 · 만화 주인공/게임 사기캐(밴) · 억까 패턴 · 가랑이 찢어져 B급 · 일도류 · 수명 반토막 · 등판일+다음 날 휴식 · 32살 풀타임 무리 · 결혼 안 했으면 */
TWCM.gen.push(
  ['투타겸업은 독이 든 성배라는 말이 괜히 있는 게 아님', ['{g}는 그 성배 원샷 중 ㅋㅋ']],
  ['선발 쉬는 날에 방망이 돌리는 거 자체가 원래 말이 안 되는 거임', ['익숙해져서 그렇지 이게 혹사다']],
  ['이 정도면 스포츠 만화 주인공 아니냐', ['만화도 이렇게는 안 그린다 ㅋㅋ']],
  ['게임이었으면 이런 캐릭은 사기캐라고 밴 당함', ['야구에는 선수 밴 같은 거 없냐 ㅋㅋ']],
  ['이도류 억까하는 애들은 패턴이 다 똑같음', ['투수 준비하느라 타격 식는다는 건 뇌피셜임']],
  ['§31서른 넘어서 풀타임 이도류는 무리다 이제 관리 들어가야 함', ['그래도 아직 둘 다 된다는 게 신기함']],
  ['§M결혼 안 했으면 홈런 10개는 더 쳤다 ㅋㅋ', ['형수님한테 혼난다 그런 소리 하면']]);
TWCM.both.push(
  ['오타니급이면 구단도 이도류 허락해 준다더니 {g}가 딱 그 급', ['이제 아무도 하나만 하라는 말 안 함']],
  ['오타니만 미친 줄 알았는데 여기도 하나 있었네', ['누가 이걸 소화하냐 진짜']]);
TWCM.none.push(
  ['가랑이 찢어지기 전에 하나만 골라라', ['둘 다 애매한 B급 되는 거 시간문제']],
  ['하나만 집중하면 S급인데 둘 다 하니까 B급', ['이게 이도류의 함정이다']]);
TWCM.game_pit.push(['오늘은 일도류 데이 투수만 출근함', ['타자 {g}는 오늘 휴가 ㅋㅋ']]);
TWCM.game_bat.push(['오늘은 일도류 데이 타자만 출근', ['투수 {g}는 연차 씀 ㅋㅋ']]);
TWCM.hurt.push(
  ['이도류가 스타성엔 좋아도 선수 수명은 반토막 낸다더니', ['제발 오래 하자']],
  ['등판 날이랑 다음 날은 그냥 쉬게 해 줘라', ['급할 때 대타로나 내보내고']]);

/* 12/1 이도류 댓글 공부 (2차) — 디시 국야·MLB갤 "오타니 체력/지명타자/연봉/MVP", "투타겸업 ㅋㅋ", "야수 등판" 글·댓글 패턴
   지타 미안해함 · 고정지타면 WAR 8은 돼야 · 수비 안 볼 거면 던지기라도 · 투웨이는 정신병의 영역 · 육아만 안 하면 · 늙어서 이도류 무리
   로스터 부담 줄여 준다는 건 · 평생 MVP · 미국에선 반쪽 취급 · 투수로 시작해서 타자로 끝남 · 한국의 오타니 부담 · ○○ 키즈 · 연장 가도 투수 걱정 X */
TWCM.gen.push(
  ['투웨이는 그냥 정신병의 영역이다', ['칭찬임 ㅋㅋ']],
  ['§KBO크보에서 이도류 하면 투수로 시작해서 타자로 끝난다더니 아직 둘 다 하네', ['이게 되는구나']],
  ['§DH지명타자 자주 나가는 거 본인도 좀 미안해할 듯 ㅋㅋ', ['던지는 날 몫까지 하니까 괜찮음']],
  ['§DH수비 안 볼 거면 던지기라도 하라던 말이 현실이 됐다', ['지타 이도류 완성']],
  ['§DH고정 지타 쓰려면 WAR 8은 돼야 한다는데 투구까지 하니까 할 말 없음', ['지타 자리 값 제대로 함']],
  ['§FLD수비까지 나가는 이도류는 진짜 몸이 두 개여야 됨', ['하루 쉬는 날이 없음']],
  ['연장 가도 투수 걱정 없음 우리 팀엔 {g}가 있다', ['그건 좀 너무하다 ㅋㅋ']],
  ['§K퇴근하고 육아까지 하는데 투타 둘 다 하는 게 말이 되냐', ['애 보는 게 제일 힘들다던데']],
  ['§MLB미국 기자들은 아직도 이도류를 반쪽으로 보는 느낌', ['MVP 투표 보면 안다']]);
TWCM.both.push(
  ['에이스랑 4번 타자를 한 명이 하면 그냥 평생 MVP 아니냐', ['투표인단도 고민할 필요 없음']],
  ['한국의 오타니라는 별명 이제 지겹다 그냥 {g}로 불러라', ['오타니가 일본의 {g} 소리 들어야 함 ㅋㅋ']],
  ['{g} 보고 리틀야구에서 이도류 하겠다는 애들 늘었다던데', ['{g} 키즈 시대 온다']]);
TWCM.none.push(
  ['이도류가 로스터 부담 줄여 준다는 건 성적 좋을 때 얘기다', ['지금은 한 자리 두 번 낭비 중']],
  ['§31나이 먹으면 이도류는 못 하는 게 맞다 이제 하나만 하자', ['그래도 은퇴할 때까지 둘 다 보고 싶음']],
  ['투웨이는 잘해도 하지 말아야 된다는 걸 몸소 보여 주는 중', ['아직 판단은 이르다']]);
TWCM.game_bat.push(['자기가 날린 선발승 자기 방망이로 다시 찾아옴', ['북 치고 장구 치고 혼자 다 함']]);
TWCM.draft.push(['벌써부터 한국의 오타니 소리 듣는 거 부담 엄청날 듯', ['프레셔 좀 주지 말자']]);
TWCM.ama.push(['고교 때는 웬만하면 다 투타 겸업 하잖아 프로 가서도 하는지 보자', ['프로 가면 대부분 하나로 정리됨']]);

/* 12/1 이도류 댓글 공부 (3차) — 디시 "오타니 무안타/강판/북치고/셀프/원맨쇼/투수 오타니 타자 오타니" 글 패턴
   투수 빨리 그만두고 타자만 · 투수 안 하면 타자 10년은 더 · 전승 투수 10할 타자는 아님 · 100타석 무안타여도 못 뺌
   강판되고 외야로 가서 한 타석 더 · 셀프 리드오프 홈런 · 이런 애들이 야구를 죽임(반어) · 이렇게 치고 내일 선발 · 40대 중반까지 MVP 경쟁 */
TWCM.bat.push(
  ['투수는 빨리 그만두고 타자만 하는 게 낫다', ['타자만 할 때가 진짜임']],
  ['투수만 안 하면 타자로 10년은 더 뛸 몸이다', ['팔 아끼자 제발']]);
TWCM.praise.push(
  ['이런 선수가 사실은 야구를 죽이는 거다 밸런스 붕괴', ['다른 선수들 기 다 죽음 ㅋㅋ']],
  ['몸 관리 보면 40대 중반까지 MVP 경쟁할 기세', ['자기 관리도 만렙']]);
TWCM.game_none.push(['이도류도 전승 투수 10할 타자는 아니다', ['하루 못한 걸로 뭐라 하지 마라']]);
TWCM.game_pit.push(['100타석 무안타 쳐도 못 빼는 선수다', ['던지는 날은 더더욱']]);
TWCM.game_bat.push(
  ['§FLD강판되고도 수비 나가서 타석 하나 더 먹음 ㅋㅋ', ['이게 이도류 룰이지']],
  ['오늘 이렇게 치고 내일 또 나온다', ['쉬는 날이 없다 진짜']]);
TWCM.game_both.push(['자기 선발 경기에 셀프 득점 지원 ㅋㅋ', ['1회부터 본인이 점수 뽑고 시작']]);

/* 12/1 이도류 댓글 공부 (4차) — 펨코 야구 '이도류' 검색 글·댓글: FA 앞두고 이도류("싸게 남겠다는 의지 고맙다"·"자진 삭감") · "하나라도 잘하는 게 없네"
   중견수 이도류("인간이 아닌가 봄"·"까짓것 해 보죠 뭐") · "재능만 있으면 망가진 해도 MVP 3위" */
TWCM.none.push(
  ['둘 다 하는데 하나라도 잘하는 게 없네', ['이도저도류의 정석']],
  ['§FAFA 앞두고 이도류로 몸값 올린다더니 싸게 남겠다는 의지 고맙다', ['자진 삭감 ㅋㅋ']]);
TWCM.both.push(
  ['§FLD수비까지 나가면서 선발 로테 도는 건 인간이 아니다', ['?? : 까짓것 해 보죠 뭐']],
  ['§FAFA 앞두고 투타 둘 다 커리어하이 몸값 계산 불가', ['구단 계산기 터진다 ㅋㅋ']]);
TWCM.hurt.push(['재능이 이 정도면 다쳐서 반 시즌 쉬어도 MVP 표는 받는다', ['빨리 와라 그래도']]);

/* 12/1 이도류 댓글 공부 (5차) — 디시 "오타니 도루/주루/골글/사이영/퀄스/완봉/끝내기/수술/팔꿈치" 글 패턴
   도루 욕심 말려라 · 이도류인데 투수 골글 후보도 못 듦 · 투타에 외야 수비까지 · 고집 때문에 망한 시즌 · 내년엔 투수만
   또 퀄스 · 방망이로 해결 말고 안 맞으면 됨 · 팔꿈치로 외야 송구 무리 · 이도류 한계 · 그냥 쉬는 게 낫다 */
TWCM.gen.push(
  ['투수가 도루 욕심까지 내는 건 좀 말려라', ['슬라이딩하다 다치면 마운드도 끝']],
  ['이도류인데 투수 골글 후보에도 잘 안 오르는 게 신기함', ['투수 수비는 다들 안 보는 듯']]);
TWCM.both.push(['§FLD투타에 수비까지 보는데 골글 사이영 둘 다 노리는 중', ['GOAT 지름길이다']]);
TWCM.none.push(
  ['이번 시즌은 이도류 고집 때문에 망한 거 맞다', ['본인이 하겠다는데 어쩌냐']],
  ['§31이도류도 이제 한계에 다다른 듯', ['그래도 아직은 둘 다 보고 싶다']]);
TWCM.pit.push(['이 정도면 내년엔 투수만 하는 게 맞다', ['방망이는 취미로 남겨 두자']]);
TWCM.game_pit.push(['오늘도 퀄스는 기본 방망이는 덤', ['던지는 날은 이걸로 충분']]);
TWCM.game_bat.push(['방망이로 해결할 생각 말고 그냥 안 맞으면 된다', ['그게 제일 어렵다 ㅋㅋ']]);
TWCM.hurt.push(
  ['§FLD팔 아픈데 수비 송구까지 하는 건 무리다', ['당분간 지명타자로만 나와라']],
  ['그냥 푹 쉬는 게 낫다 서두르지 마라', ['완벽하게 돌아오는 게 먼저']]);

/* 12/1 이도류 댓글 공부 (6차) — 펨코 야구 '투타겸업' 글·댓글: "겸업 포기하면 포지션 때문에, 겸업하면 체력 때문에 힘듦" · "투수가 관건" · 등장곡 · 겨울에도 던짐 */
TWCM.none.push(['겸업 포기하면 포지션이 애매하고 겸업하면 체력이 애매하고', ['이도류의 딜레마']]);
TWCM.bat.push(['결국 투수 쪽이 관건이다 방망이는 이미 증명됨', ['투구만 올라오면 완성']]);
TWCM.gen.push(['등장곡 두 개 써야 되는 거 아니냐 타석용 마운드용', ['응원가도 두 개 만들어라 ㅋㅋ']]);
TWCM.ama.push(['타자로 나와서 수비 송구가 140 넘게 찍힘 ㅋㅋ', ['투수 어깨는 숨길 수가 없다']]);

/* 12/1 유저: 이도류는 수비범위·타구처리 훈련 효율 +5% · 변화구 훈련 효율 +5% (단일 선수는 그대로) */
{
  const _grTW5 = grow;
  grow = function (k, amt) {
    try { if (ME && ME.tw && !ME.twEnd && amt > 0 && (k === 'rng' || k === 'fld' || (ME.pt && k in ME.pt && k !== 'FB'))) arguments[1] = amt * 1.05; } catch (e) {}
    return _grTW5.apply(this, arguments);
  };
}

/* ===== 12/1 유저: 정식 출시 준비 — 이도류 기록은 '이도류 통산 순위' 탭에만 (야수·투수 순위엔 안 섞음) =====
   · 서버에 kind='T'로 올림 (야수 탭 kind=eq.B · 투수 탭 kind=eq.P 조회라 자연히 안 섞임)
   · 추가 값(타자 WAR·투수 WAR·10승10홈런 시즌)은 은퇴 카드 데이터 extra.st 안에 → 서버 표 칸 추가 불필요
   · 서버 표가 kind 'T'를 받게 하는 SQL은 유저가 Supabase에서 직접 실행 (그 전엔 TW_HOF_LIVE=false로 두고 탭은 안내 문구만)
   · 명예의 전당(포지션별 1위) 탭에도 '이도류' 칸 하나 */
var TW_HOF_LIVE = false;
{
  const isTWc = () => !!(ME && (ME.tw || ME.twEnd));
  const twSeasons10 = () => { try { const Y = {}; (S.rows || []).forEach(r => { if (!PRO.includes(r.lv) || r.lv === 'fut') return; const y = Y[r.y] = Y[r.y] || { w: 0, hr: 0 }; y.w += (r.p && r.p.W) || 0; y.hr += (r.b && r.b.HR) || 0; }); return Object.values(Y).filter(y => y.w >= 10 && y.hr >= 10).length; } catch (e) { return 0; } };
  const sideWar = side => { try { const t0 = TWW; TWW = side; try { return (S.rows || []).filter(r => HOF_W[r.lv]).reduce((a, r) => a + (rowWAR(r) || 0), 0); } finally { TWW = t0; } } catch (e) { return 0; } };
  const _hrT = hofRecord;
  hofRecord = function (owner) {
    const rec = _hrT.apply(this, arguments);
    try {
      if (!isTWc()) return rec;
      const t = careerTot(PRO), b = t.b || {}, p = t.p || {}, r2 = (v, d) => Math.round(v * Math.pow(10, d)) / Math.pow(10, d);
      rec.kind = 'T';
      rec.pos = (typeof twDH === 'function' && twDH()) ? 'DH' : (ME.bpos || 'DH');
      rec.prole = ME.ppos === 'SP' ? 'SP' : ME.ppos === 'CL' ? 'CL' : 'RP';
      rec.g = Math.min(4500, (b.G || 0) + (p.G || 0));
      rec.h = b.H || 0; rec.hr = b.HR || 0; rec.rbi = b.RBI || 0; rec.sb = b.SB || 0; rec.pa = b.PA || 0; rec.avg = b.AB ? r2(b.H / b.AB, 3) : 0; rec.ops = r2(opsN(b), 3);
      rec.w = p.W || 0; rec.l = p.L || 0; rec.sv = p.SV || 0; rec.hld = p.HLD || 0; rec.k = p.K || 0; rec.ip = r2((p.outs || 0) / 3, 1); rec.era = p.outs ? r2(p.R * 27 / p.outs, 2) : null;
    } catch (e) {}
    return rec;
  };
  const _hxT = hofExtra;
  hofExtra = function () {
    const D = _hxT.apply(this, arguments);
    try { if (isTWc() && D) { D.st = D.st || {}; D.st.bwar = Math.round(sideWar('B') * 10) / 10; D.st.pwar = Math.round(sideWar('P') * 10) / 10; D.st.tt = twSeasons10(); } } catch (e) {}
    return D;
  };
  Object.assign(HOF_XF, { bwar: 1, pwar: 1, tt: 1 });
  const _hlT = hofList;
  hofList = async function (q) {
    q = String(q || '');
    if (!/(?:^|&)kind=eq\.T(?:&|$)/.test(q)) return _hlT.apply(this, arguments);
    const r = await hofReq('hof_records?select=' + HOF_COLS + ',bwar:extra->st->bwar,pwar:extra->st->pwar,tt:extra->st->tt&' + q.replace(/&?_m886=1/, '')); if (!r.ok) throw new Error('http ' + r.status);
    let d = await r.json(); try { const sm = new Set((typeof HOFS855 !== 'undefined' && Array.isArray(HOFS855) ? HOFS855 : []).map(x => x && x.career_id)); if (/_m886=1/.test(q)) d = d.filter(x => !sm.has(x.career_id)); } catch (e) {}
    return d;
  };
  const _hqT = hofQuery;
  hofQuery = function (kind, col) { let q = _hqT.apply(this, arguments); if (kind === 'T') q = q.replace('&pa=gte.3000', '&pa=gte.2000').replace('&ip=gte.1000', '&ip=gte.600'); return q; };
  const _lnT = hofLine;
  hofLine = function (r) { if (!r || r.kind !== 'T') return _lnT.apply(this, arguments); const era = r.era != null ? (+r.era).toFixed(2) : '-'; return `${r.prole === 'SP' ? '선발' : r.prole === 'CL' ? '마무리' : '불펜'} 겸업 · 타율 ${hofFmt(r, 'avg')} ${r.hr}홈런 · ${r.w}승${r.sv ? ` ${r.sv}세이브` : ''}${r.hld ? ` ${r.hld}홀드` : ''} ERA ${era}`; };
  /* 명예의 전당 탭: 이도류 칸 */
  const _hhT = vHofHall;
  vHofHall = function () {
    let h = _hhT.apply(this, arguments);
    try {
      if (!TW_HOF_LIVE || !/hof-grp">투수/.test(h)) return h;
      const L = hofLoad('hall:T', 'kind=eq.T&order=wwar.desc.nullslast&limit=10'), r = L && L.data && L.data[0];
      const slot = `<div class="hof-slot ${r ? '' : 'empty'}"><span class="hof-pos">투타겸업</span>${r ? `<div class="hof-who">${hofWho(r)}<span class="hof-ln">${hofLine(r)}</span><span class="hof-sub">${hofWarTxt(r)}</span></div><span class="hof-war">점수<b>${(+(r.wwar ?? r.war)).toFixed(1)}</b></span>` : `<div class="hof-who"><span class="hof-sub">${L && L.loading ? '불러오는 중…' : '아직 주인 없음 — 첫 번째 이도류 주인공이 되어 보세요'}</span></div>`}</div>`;
      h += `<div class="hof-grp">이도류</div>${slot}`;
    } catch (e) {}
    return h;
  };
  /* 이도류 탭: 출시 후엔 실제 순위 (vHofRank('T')) */
  const _vhT2 = vHof;
  vHof = function () {
    let h = _vhT2.apply(this, arguments);
    try {
      if (!TW_HOF_LIVE || (ui.hof.tab || 'hall') !== 'T' || !hofCfg() || ui.hof.view) return h;
      const a = h.indexOf('<div class="hof-cats">'), b2 = h.indexOf('<div class="row" style="gap:8px"><button class="btn sm" data-hof="refresh">');
      if (a > 0 && b2 > a) h = h.slice(0, a) + vHofRank('T') + h.slice(b2);
    } catch (e) {}
    return h;
  };
}

/* 12/2 유저: 단일 타자처럼 이도류도 타자 포지션별 타격 기준 (포수·유격수는 조금 널널, 1루·지명은 조금 빡빡) — 단일 쪽 기준표(POFF810) 그대로 */
function twPoff() { try { const p = (typeof twDH === 'function' && twDH()) ? 'DH' : (ME.bpos || 'DH'); return (typeof POFF810 === 'object' && POFF810[p]) || 0; } catch (e) { return 0; } }
/* 12/1 유저 규칙: 한쪽이 1군에서 얼마나 검증됐나 (0~1 곡선) — 지난 시즌 1군 + 그 전 통산 1/3 */
function twProven(side) {
  try {
    const sg = z => 1 / (1 + Math.exp(-z)), b = blankB(), p = blankP(), b0 = blankB(), p0 = blankP();
    (S.rows || []).filter(z => ONE_LV(z.lv)).forEach(z => { if (z.y === S.y - 1 || z.y === S.y) { addTo(b, z.b); addTo(p, z.p); } else if (z.y < S.y - 1) { addTo(b0, z.b); addTo(p0, z.p); } });
    if (side === 'P' ? !(p.outs + p0.outs) : !(b.PA + b0.PA)) return 0; /* 1군에서 그쪽으로 뛴 적이 아예 없으면 0 */
    return side === 'P' ? sg(((p.outs + p0.outs / 3) / 3 - 30) / 7) : sg(((b.PA + b0.PA / 3) - 150) / 30);
  } catch (e) { return 0; }
}
/* 12/1 유저: 시즌 전(스토브리그 끝 → 전반기 시작 직전) 감독 판단 — 이도류 한쪽이 너무 안 좋으면 그쪽을 강제로 쉬게 함 (매 시즌 검사)
   · 타자 쪽이 너무 안 좋으면 → 올 시즌 투수만 / 투수 쪽이 너무 안 좋으면 → 올 시즌 타자만 (둘 다 너무 안 좋으면 덜 나쁜 쪽만 남김)
   · 판단: 지난 시즌 1군 기록 (타자 OPS · 200타석+ / 투수 ERA · 40이닝+), 기록이 모자라면 능력치(종합)로 — 곡선 확률
     OPS .600 → 약 90% · .650 → 50% · .700 → 10% / ERA 6.0 → 약 84% · 5.5 → 50% · 5.0 → 16%
   · 보직 선택은 한 시즌에 한 번만: 이게 뜨면 올해 다른 보직 면담·통보(봄 면담, 투수 보직 면담, 불펜 통보, 구단 면담)는 안 뜸
     같은 큐에 보직 관련 창이 이미 있으면 그걸 빼고 이것만 (연달아 바로 뜨는 것 방지) */
{
  const sg = z => 1 / (1 + Math.exp(-z));
  const ROLE_RE = /보직|한 시즌만|쉬어 갈까|하나만 하자|불펜 전환/;
  const _nsF = newSeason;
  newSeason = function () {
    const r = _nsF.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || ME.twEnd || S.stage !== 'pro' || !S.pro || S.pro.dev || ME.inj) return r;
      if (S.twForceY === S.y) return r;
      if (S.twRoleEvY === S.y && !(S.queue || []).some(q => q && !q.type && ROLE_RE.test(String(q.title || '')))) return r; /* 올해 보직 선택을 이미 해서 넘겼으면 또 안 띄움 */
      const b = blankB(), p = blankP(); (S.rows || []).filter(z => z.y === S.y - 1 && ONE_LV(z.lv)).forEach(z => { addTo(b, z.b); addTo(p, z.p); });
      const L = LV[S.pro.league] || 51;
      const ops = b.PA >= 200 ? opsN(b) : null, era = p.outs >= 120 ? eraN(p) : null;
      const bAb = twCtx(0, () => ovrE()), pAb = twCtx(1, () => ovrE());
      const yrsP = new Set((S.rows || []).filter(z => ONE_LV(z.lv)).map(z => z.y)).size; /* 1군 뛴 시즌 수 */
      const pB = ops != null ? sg((.65 + twPoff() - ops) / .023) : (yrsP >= 2 ? .5 * sg(((L - 6) - bAb) / 1.5) : 0); /* 타자 쪽 '너무 안 좋음' 확률 · 기록 없으면(신인·2군) 능력치로 약하게 */
      const pP = era != null ? sg((era - 5.5) / .3) : (yrsP >= 2 ? .5 * sg(((L - 6) - pAb) / 1.5) : 0);
      let side = null;
      const hitB = R() < pB, hitP = R() < pP;
      if (hitB && hitP) side = 'X'; /* 12/1 유저: 둘 다 너무 안 좋으면 '둘 중 하나만' 강제 (그 시즌만 · 어느 쪽인지는 선수가 고름 · 둘 다 하는 선택지 X) */
      else if (hitB) side = 'P'; else if (hitP) side = 'B';
      /* 12/1 시뮬: 타격이 나빠서 '투수만' 강제했는데 투수도 1군감이 아니라 시즌 내내 0경기(그런데 가을야구엔 타자로 나와 MVP)이던 것 → 남는 쪽이 1군에서 뛸 수준일 때만 강제 */
      /* 12/1 유저: "지금까지 타자만 했는데 갑자기 투수만 하래" — 감독이 한쪽만 시키려면 남는 쪽이 1군에서 검증돼 있어야 함 (현실: 1군 등판 기록 거의 없는 투수한테 한 시즌 마운드를 통째로 맡기진 않음)
         검증치 = 지난 시즌 1군 기록 + 그 전 1군 통산의 1/3 → 곡선 확률: 투수 30이닝 50% (15이닝 약 9% · 50이닝 약 95%) / 타자 150타석 50% (80타석 약 12% · 250타석 약 94%) */
      const okP = R() < twProven('P'), okB = R() < twProven('B');
      if (side === 'X') side = okP && okB ? 'X' : okP ? 'P' : okB ? 'B' : null;
      else if (side === 'P' && !okP) side = null;
      else if (side === 'B' && !okB) side = null;
      if (side === 'P' && !((era != null && era < 5.0) || pAb >= L - 3)) side = null;
      if (side === 'B' && !((ops != null && ops >= .68 + twPoff()) || bAb >= L - 3)) side = null;
      if (!side) { twPreseason(b, p, ops, era, bAb, pAb, L); return r; }
      S.twForceY = S.y; S.twRoleEvY = S.y;
      S.queue = (S.queue || []).filter(q => !(q && !q.type && ROLE_RE.test(String(q.title || ''))));
      const cN = S.coach || '감독';
      if (side === 'X') {
        const w2 = `${ops != null ? `지난 시즌 타석 OPS ${ops.toFixed(3).replace(/^0/, '')}` : '타석은 1군 수준에 못 미치고'}, ${era != null ? `마운드 평균자책 ${era.toFixed(2)}` : '마운드도 1군 수준에 못 미친다'}.`;
        S.queue.unshift({ title: '시즌 보직 통보', text: `${w2}\n스프링캠프 출국 전, ${cN}이 불렀다.\n"올해는 둘 다는 안 된다. 하나만 해라. 어느 쪽으로 갈지는 네가 정해."`, ch: [
          { t: '올 시즌은 타자만 하겠다', s: '타격에 집중 · 피로↓ · 올 시즌 등판 없음', act: 'twForce', arg: { side: 'B', ok: 1 } },
          { t: '올 시즌은 투수만 하겠다', s: '투구에 집중 · 피로↓ · 올 시즌 타석 없음', act: 'twForce', arg: { side: 'P', ok: 1 } }] });
        try { save(); } catch (e) {}
        return r;
      }
      const why = side === 'P'
        ? (ops != null ? `지난 시즌 타석 OPS ${ops.toFixed(3).replace(/^0/, '')}.` : '타석에서 1군 투수들 공을 이겨 내기엔 아직 멀었다는 평가다.')
        : (era != null ? `지난 시즌 마운드 평균자책 ${era.toFixed(2)}.` : '마운드에서 1군 타자들을 상대하기엔 아직 멀었다는 평가다.');
      const msg = side === 'P'
        ? `"올해는 투수만 한다. 방망이는 잠시 내려놔라. 이건 내가 정한 거다."`
        : `"올해는 타자만 한다. 마운드는 잠시 쉬어라. 이건 내가 정한 거다."`;
      const persuade = Math.max(.08, Math.min(.6, .6 * sg(((S.rel.coach || 50) - 62) / 7)));
      S.queue.unshift({ title: '시즌 보직 통보', text: `${why}\n스프링캠프 출국 전, ${cN}이 불렀다.\n${msg}`, ch: [
        { t: '받아들인다', s: side === 'P' ? '감독 신뢰↑ · 피로↓ · 올 시즌 타석은 없음' : '감독 신뢰↑ · 피로↓ · 올 시즌 등판은 없음', act: 'twForce', arg: { side, ok: 1 } },
        { t: '한 번만 기회를 달라고 설득한다', s: '설득되면 투타겸업 유지 · 안 되면 감독 신뢰↓', act: 'twForce', arg: { side, ok: 0, p: persuade } }] });
      try { save(); } catch (e) {}
    } catch (e) {}
    return r;
  };
  ACT.twForce = function (a) {
    const sd = a && a.side; if (!sd) return '';
    if (!a.ok && R() < (a.p || 0)) {
      S.rel.coach = cl((S.rel.coach || 50) - 1, 0, 100); S.twSolo = { y: S.y, side: null, no: 1 };
      return `${S.coach || '감독'}이 한참 말이 없다가 입을 열었다. "좋다. 전반기까지 지켜보겠다. 그 대신 숫자로 보여 줘라."`;
    }
    if (!a.ok) S.rel.coach = cl((S.rel.coach || 50) - 4, 0, 100); else S.rel.coach = cl((S.rel.coach || 50) + 2, 0, 100);
    S.twSolo = { y: S.y, side: sd, forced: 1 }; ME.fat = cl((ME.fat || 0) - 6, 0, 100);
    try { article(sd === 'P' ? `${ME.name}, 올 시즌 투수 전념… 감독 "방망이는 잠시 내려놓는다"` : `${ME.name}, 올 시즌 타자 전념… 감독 "마운드는 잠시 쉰다"`, `${S.coach || '감독'}은 시즌 전 ${jo(ME.name, '을', '를')} 따로 불러 올 시즌 ${sd === 'P' ? '투수' : '타자'}로만 쓰겠다고 밝혔다.`, 'mix', { tw: 1, twSolo: sd }); } catch (e) {}
    return a.ok ? (sd === 'P' ? '"알겠습니다." 올 시즌은 마운드에만 선다.' : '"알겠습니다." 올 시즌은 타석에만 선다.')
      : (sd === 'P' ? `"내 말 못 알아들었나?" ${S.coach || '감독'}의 표정이 굳었다. 올 시즌은 마운드에만 선다.` : `"내 말 못 알아들었나?" ${S.coach || '감독'}의 표정이 굳었다. 올 시즌은 타석에만 선다.`);
  };
  /* 구단 면담(하나만 하자?) 랜덤 이벤트도 올해 보직 선택이 이미 있었으면 X */
  try { const ev = TWEV.find(e => e.id === 'one'); if (ev) { const c0 = ev.c, f0 = ev.f; ev.c = () => c0() && S.twRoleEvY !== S.y && S.twForceY !== S.y; ev.f = function () { S.twRoleEvY = S.y; return f0.apply(this, arguments); }; } } catch (e) {}
}

/* 12/1 유저: 시즌 전 보직 고르기는 매 시즌 하나는 꼭 · 본인 성적/능력치 보고 내용·선택지가 달라짐
   (예전엔 3월에 확률로 가끔 → 이제 전반기 시작 직전에 항상 · 감독 강제 통보가 뜨는 해엔 그게 이 자리를 대신함)
   · 지난 시즌 1군 기록이 모자라면(신인·2군·부상) 능력치로 판단
   · 둘 다 애매/부진 → 둘 중 하나만 / 마운드 부진 → 타자만·불펜·선발 재도전 / 타석 부진 → 투수만·선발+타석·불펜+타석
     몸이 무거우면(피로) → 한쪽 쉬어 가기 / 둘 다 괜찮으면 → 선발 로테이션 vs 불펜 짧게 */
function twRookie() { try { return !!(S && S.stage === 'pro' && S.pro && !(S.rows || []).some(r => r.y < S.y && (r.lv === 'KBO' || r.lv === 'MLB' || r.lv === 'fut' || /^A/.test(r.lv)) && (((r.b && r.b.PA) || 0) + ((r.p && r.p.outs) || 0) > 0)) && !(S.rows || []).some(r => r.y === S.y && (r.lv === 'KBO' || r.lv === 'MLB' || r.lv === 'fut') && (((r.b && r.b.PA) || 0) + ((r.p && r.p.outs) || 0) > 0))); } catch (e) { return false; } }
function twPreseason(b, p, ops, era, bAb, pAb, L) {
  try {
    const sg = z => 1 / (1 + Math.exp(-z));
    S.twRoleEvY = S.y; S.twPreY = S.y;
    S.queue = (S.queue || []).filter(q => !(q && !q.type && /보직|한 시즌만|쉬어 갈까|하나만 하자/.test(String(q.title || ''))));
    const cN = S.coach || '감독', fat = ME.fat || 0;
    const pBad = era != null ? era >= 5.0 : pAb < L - 2.5, bBad = ops != null ? ops < .68 + twPoff() : bAb < L - 2.5;
    const pMid = era != null ? era >= 4.3 : pAb < L, bMid = ops != null ? ops < .745 + twPoff() : bAb < L;
    const last = era != null || ops != null ? `지난 시즌 ${era != null ? `마운드 평균자책 ${era.toFixed(2)}` : '마운드 등판 적음'}, ${ops != null ? `타석 OPS ${ops.toFixed(3).replace(/^0/, '')}` : '타석 적음'}.\n` : `스카우팅 리포트: 투수 종합 ${Math.round(pAb)}, 타자 종합 ${Math.round(bAb)} (1군 평균 ${L}).\n`;
    const SPo = { t: '선발 로테이션에 들어가고 싶다', s: '선발 기회↑ · 피로↑', act: 'twPlan', arg: { p: 'SP' } };
    const RPo = { t: '불펜에서 짧게 던지겠다', s: '피로↓ · 타석 출전↑ · 투구 이닝↓', act: 'twPlan', arg: { p: 'RP' } };
    const Bo = { t: '이번 시즌은 타자만 하겠다', s: '타격에 집중 · 마운드는 내년에 다시', act: 'twSolo', arg: { side: 'B', k: 'plan' } };
    const Po = { t: '이번 시즌은 투수만 하겠다', s: '투구에 집중 · 타석은 내년에 다시', act: 'twSolo', arg: { side: 'P', k: 'plan' } };
    let title = '시즌 보직 면담', tx, ch;
    /* 12/1 유저: 아직 한 경기도 안 뛴 지명 신인한테 '솔직히 투타 둘 다 흔들렸다' 보직 변경 통보가 뜨던 것 → 신인 첫 시즌 보직 면담 따로 (스카우팅 리포트 기준 · 선택지마다 장단점) */
    if (twRookie()) {
      const pv = Math.round(pAb), bv = Math.round(bAb), pOK = pAb >= L - 3, bOK = bAb >= L - 3;
      const lean = pAb - bAb >= 3 ? '마운드 쪽 평가가 조금 더 좋다.' : bAb - pAb >= 3 ? '방망이 쪽 평가가 조금 더 좋다.' : '투타 평가가 비슷하다.';
      const BOTH = { t: '처음부터 투타 둘 다 해 보겠다', s: '이도류 경험↑ · 감독 신뢰 조금↑ · 피로↑ · 적응이 느릴 수 있음', act: 'twSolo', arg: { side: null, k: 'rk' } };
      const RBo = { t: '타자로 먼저 적응하겠다', s: '타석 적응·출전↑ · 피로↓ · 첫해 등판 없음 · 투구 감각 조금↓', act: 'twSolo', arg: { side: 'B', k: 'rk' } };
      const RPo = { t: '투수로 먼저 적응하겠다', s: '마운드 적응·등판↑ · 피로↓ · 첫해 타석 없음 · 타격 감각 조금↓', act: 'twSolo', arg: { side: 'P', k: 'rk' } };
      const PEN = { t: '불펜에서 짧게 던지면서 타석도 서겠다', s: '타석 출전↑ · 투구 부담↓ · 선발 경험 없음', act: 'twPlan', arg: { p: 'RP' } };
      ch = [BOTH]; if (bOK || !pOK) ch.push(RBo); if (pOK || !bOK) ch.push(RPo); ch.push(PEN);
      S.queue.unshift({ title: '프로 첫 시즌 보직', text: `스카우팅 리포트: 투수 종합 ${pv}, 타자 종합 ${bv} (1군 평균 ${L}). ${lean}\n${cN}이 불렀다. "프로는 처음이니까 길게 보자. 첫해는 어떻게 시작할래? 둘 다 해도 되고, 한쪽부터 적응해도 된다."`, ch });
      return;
    }
    if (bBad && !(era != null || twProven('P') >= .5)) { tx = `${cN}이 불렀다. "타석이 좀 안 풀렸다. 올해는 어떻게 갈래? 마운드는 아직 1군에서 보여 준 게 적으니까, 던지려면 불펜에서 짧게 시작하자."`; ch = [Bo, RPo, { t: '선발로도 던져 보겠다', s: '선발 기회 · 감독 신뢰 조금↓ · 피로↑', act: 'twPlan', arg: { p: 'SP' }, fx: { coach: -2 } }]; }
    else if (((pBad && bBad) || (pMid && bMid && (pBad || bBad))) && (era != null || twProven('P') >= .5)) { title = '보직 변경 통보'; /* 마운드가 1군에서 검증 안 됐으면 '둘 중 하나' 대신 아래 타석 쪽 면담으로 */ tx = era != null && ops != null ? `${cN}이 불렀다. "솔직히 투타 둘 다 흔들렸다. 올해는 하나만 제대로 하자. 어느 쪽으로 갈래?"` : `${cN}이 불렀다. "리포트를 보니 투타 둘 다 아직 1군에선 조금 모자라다. 올해는 하나만 제대로 다듬자. 어느 쪽으로 갈래?"`; /* 12/1: 1군 기록이 없으면 '흔들렸다' 대신 리포트 기준 말 */ ch = [Bo, Po]; }
    else if (pBad) { tx = era == null ? `${cN}이 불렀다. "리포트상 방망이는 1군감인데 마운드는 아직 다듬을 게 많다.` + ` 올해는 타석에 집중하는 게 어때? 던지고 싶으면 불펜에서 짧게 가 보자."` : `${cN}이 불렀다. "${ops != null && ops >= .745 + twPoff() ? '방망이는 좋았는데 마운드가 계속 흔들렸다.' : '마운드가 계속 흔들렸다.'} 올해는 타석에 집중하는 게 어때? 던지고 싶으면 불펜에서 짧게 가 보자."`; ch = [Bo, RPo, { t: era == null ? '선발로도 던져 보겠다' : '선발에 다시 도전하겠다', s: era == null ? '선발 기회 · 감독 신뢰 조금↓ · 피로↑' : '선발 기회 유지 · 감독 신뢰 조금↓ · 피로↑', act: 'twPlan', arg: { p: 'SP' }, fx: { coach: -2 } }]; }
    /* 12/2 유저: "지금까지 타자만 했고 타자 훈련 위주인데 '마운드는 좋았는데… 마운드에 집중' + 타자만 하겠다 선택지도 없음" → 마운드가 1군에서 검증 안 됐으면 마운드 집중을 권하지 않음 */
    else if (bBad) { tx = ops == null ? `${cN}이 불렀다. "리포트상 마운드는 1군감인데 타석은 아직 다듬을 게 많다. 올해는 마운드에 집중하는 게 어때?"` : era != null && era < 4.3 ? `${cN}이 불렀다. "마운드는 좋았는데 타석이 안 풀렸다. 올해는 마운드에 집중하는 게 어때?"` : `${cN}이 불렀다. "타석이 안 풀렸다. 마운드 쪽이 그래도 기대가 되니 올해는 마운드에 집중해 보는 게 어때?"`; ch = [Po, { t: '그래도 타석에 서면서 선발로 던지겠다', s: '선발 유지 · 감독 신뢰 조금↓ · 피로↑', act: 'twPlan', arg: { p: 'SP' }, fx: { coach: -2 } }, { t: '타석에 서면서 불펜으로 짧게 던지겠다', s: '피로↓ · 타석 출전↑ · 투구 이닝↓', act: 'twPlan', arg: { p: 'RP' } }]; }
    else if (fat >= 60 + 8 * (1 - sg((fat - 70) / 4))) { title = '한 시즌만 쉬어 갈까'; tx = `몸이 무겁다. 트레이너가 피로 수치를 보여 줬다.\n"이 상태로 둘 다 하면 탈이 날 수 있어요. 올해는 한쪽을 조금 덜어 내는 건 어떨까요?"`; ch = [{ t: '이번 시즌은 타자만 한다', s: '피로↓ · 타격에 집중 · 투구 감각은 조금 무뎌짐', act: 'twSolo', arg: { side: 'B', k: 'fat' } }, { t: '이번 시즌은 투수만 한다', s: '피로↓ · 투구에 집중 · 타격 감각은 조금 무뎌짐', act: 'twSolo', arg: { side: 'P', k: 'fat' } }, { t: '그래도 둘 다 한다', s: '감독 신뢰↑ · 피로·부상 위험은 그대로', act: 'twSolo', arg: { side: null, k: 'fat' } }]; }
    else { const both = era != null && ops != null; tx = `${cN}이 올 시즌 구상을 묻는다. "${both ? '투타 둘 다 괜찮았다.' : era == null && ops != null ? '방망이는 괜찮았다. 마운드는 기회가 적었지.' : ops == null && era != null ? '마운드는 괜찮았다. 타석은 기회가 적었지.' : '이제 1군에서 제대로 보여 줄 차례다.'} 마운드는 어떻게 쓰고 싶어? 타석은 지금처럼 계속 선다."`; ch = [SPo, RPo]; }
    /* 12/2: 보직 면담 선택지 정리 — 1군에서 타자로 검증됐으면 '이번 시즌은 타자만' 항상 고를 수 있게 · 마운드가 검증 안 됐으면 '투수만'은 뺌 */
    try {
      if (title !== '한 시즌만 쉬어 갈까') {
        const okB = twProven('B') >= .5 || (ops != null && bAb >= L - 3), okP = twProven('P') >= .5;
        if (!okP && ch.length > 2) ch = ch.filter(c => c !== Po);
        if (okB && !ch.includes(Bo)) ch.push(Bo);
      }
    } catch (e) {}
    S.queue.unshift({ title, text: `${last}${tx}`, ch });
  } catch (e) {}
}
/* 예전 3월 봄 면담·구단 면담(하나만 하자?)은 이제 시즌 전 면담이 대신함 (한 시즌에 시즌 전 보직 선택은 하나) */
try { const ev = TWEV.find(e => e.id === 'one'); if (ev) ev.c = () => false; } catch (e) {}

/* 12/1 유저: 시즌 중 부진하면 보직 고르기 (시즌 중엔 한 번만 · 시즌 전 면담에서 최소 2달 지나서 · 이미 한쪽만 하는 해엔 X)
   · 올 시즌 1군: 타석 120타석+ OPS .600 미만 / 마운드 30이닝+ ERA 6.00 이상 → 곡선 확률
   · 기존 시즌 중 보직 창(투수 보직 면담·선발→불펜 통보)도 '시즌 중 한 번' 몫을 같이 씀 */
{
  const sg = z => 1 / (1 + Math.exp(-z));
  const _msMid = monthStep;
  monthStep = function (rep) {
    const r = _msMid.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || ME.twEnd || S.stage !== 'pro' || !S.pro || S.pro.dev) return r;
      /* 일반 '감독 면담 — 부진'(2군·백업·버티기)도 이도류에겐 시즌 중 보직 선택 한 번 몫 — 이미 했으면 빼고, 아니면 이걸로 한 번 쓴 걸로 */
      const gi = (S.queue || []).findIndex(q => q && /감독 면담 — 부진/.test(String(q.title || '')));
      if (gi >= 0) { if ((S.twMidEvY === S.y && S.twMidSrc !== 'gen' + S.turn) || (S.phase === 1 && S.m < 5 && S.twPreY === S.y)) S.queue.splice(gi, 1); else { S.twMidEvY = S.y; S.twMidSrc = 'gen' + S.turn; } return r; } /* 시즌 전 면담 바로 뒤(3~4월)엔 안 띄움 */
      if (ME.inj) return r;
      /* 전반기(3~7월) 안에서만 — 결산 뒤에 뜨면서 후반기에 적용 (후반기 끝에 뜨면 '남은 시즌'이 없어서 다음 해에 잘못 적용되던 것) */
      if (S.phase !== 1 || S.m < 5 || S.twMidEvY === S.y) return r;
      if (S.twSolo && S.twSolo.y === S.y && S.twSolo.side) return r;
      if ((S.queue || []).some(q => q && !q.type && /보직|한 시즌만|쉬어 갈까|부진 면담|면담/.test(String(q.title || '')))) return r;
      const b = blankB(), p = blankP(); (S.rows || []).filter(z => z.y === S.y && ONE_LV(z.lv)).forEach(z => { addTo(b, z.b); addTo(p, z.p); });
      const ops = b.PA >= 120 ? opsN(b) : null, era = p.outs >= 90 ? eraN(p) : null;
      const wB = ops != null ? sg((.60 + twPoff() - ops) / .025) : 0, wP = era != null ? sg((era - 6.0) / .35) : 0;
      const hB = R() < wB * .7, hP = R() < wP * .7; if (!hB && !hP) return r;
      S.twMidEvY = S.y;
      const cN = S.coach || '감독';
      let tx, ch;
      if (hB && hP) { tx = `올 시즌 타석 OPS ${ops.toFixed(3).replace(/^0/, '')}, 마운드 평균자책 ${era.toFixed(2)}.\n${cN}이 불렀다. "둘 다 버티기 힘들어 보인다. 남은 시즌은 하나만 하자."`; ch = [{ t: '남은 시즌은 타자만 하겠다', s: '타격에 집중 · 피로↓ · 남은 시즌 등판 없음', act: 'twSolo', arg: { side: 'B', k: 'slump' } }, { t: '남은 시즌은 투수만 하겠다', s: '투구에 집중 · 피로↓ · 남은 시즌 타석 없음', act: 'twSolo', arg: { side: 'P', k: 'slump' } }]; }
      else if (hB) { tx = `올 시즌 타석 OPS ${ops.toFixed(3).replace(/^0/, '')}. 방망이가 좀처럼 살아나지 않는다.\n${cN}이 불렀다. "남은 시즌은 마운드에 집중하는 게 어떻겠나?"`; ch = [{ t: '남은 시즌은 투수만 하겠다', s: '투구에 집중 · 피로↓ · 남은 시즌 타석 없음', act: 'twSolo', arg: { side: 'P', k: 'slump' } }, { t: '타격 코치와 특타로 버티겠다', s: '컨택·선구안 조금↑ · 피로↑', fx: { stat: { con: 1, eye: 1 }, fat: 6 }, r: '경기 끝나고 실내 연습장 불을 끄는 건 늘 마지막이었다.' }, { t: '그대로 둘 다 간다', s: '감독 신뢰 조금↓ · 그대로 투타겸업', fx: { coach: -2 }, r: '"알겠다. 대신 숫자로 보여 줘라."' }]; }
      else { tx = `올 시즌 마운드 평균자책 ${era.toFixed(2)}. 등판할 때마다 흔들린다.\n${cN}이 불렀다. "남은 시즌은 타석에 집중하는 게 어떻겠나?"`; ch = [{ t: '남은 시즌은 타자만 하겠다', s: '타격에 집중 · 피로↓ · 남은 시즌 등판 없음', act: 'twSolo', arg: { side: 'B', k: 'slump' } }, ...(ME.ppos === 'SP' ? [{ t: '불펜에서 짧게 던지겠다', s: '피로↓ · 투구 이닝↓ · 선발 자리는 내려놓음', act: 'twPlan', arg: { p: 'RP' } }] : []), { t: '투수 코치와 불펜 피칭을 늘리겠다', s: '구위·제구 조금↑ · 피로↑', fx: { stat: { stf: 1, ctl: 1 }, fat: 6 }, r: '불펜 피칭 공 개수를 늘렸다. 코치는 "그 각오면 금방 올라온다"고 했다.' }]; }
      /* 12/1 유저 규칙: 1군에서 검증 안 된 쪽으로 '남은 시즌은 ○○만'은 안 권함 (타자만 하던 선수한테 갑자기 투수만 X) */
      try { const okP = R() < twProven('P'), okB = R() < twProven('B');
        ch = ch.filter(c => !(c && c.act === 'twSolo' && c.arg && ((c.arg.side === 'P' && !okP) || (c.arg.side === 'B' && !okB))));
        if (!ch.some(c => c && c.act === 'twSolo')) { if (hB && hP) { S.twMidEvY = 0; return r; } }
        if (!ch.some(c => c && c.act === 'twSolo' && c.arg && c.arg.side === 'P')) tx = tx.replace('"남은 시즌은 마운드에 집중하는 게 어떻겠나?"', '"타격 코치랑 같이 뭐라도 바꿔 봐라. 이대로는 안 된다."');
        if (!ch.some(c => c && c.act === 'twSolo' && c.arg && c.arg.side === 'B')) tx = tx.replace('"남은 시즌은 타석에 집중하는 게 어떻겠나?"', '"마운드 쪽은 좀 더 다듬어야겠다. 방법을 찾아 와라."');
        if (ch.length < 2) ch.push({ t: '그대로 둘 다 간다', s: '감독 신뢰 조금↓ · 그대로 투타겸업', fx: { coach: -2 }, r: '"알겠다. 대신 숫자로 보여 줘라."' }); } catch (e) {}
      S.queue.push({ title: '부진 면담', text: tx, ch });
    } catch (e) {}
    return r;
  };
}

/* 12/1: 이도류는 선택지 문구를 투수→타자 말로 바꾸지 않음 (예: '투수 코치와 불펜 피칭' → '티배팅', '구위' → '타격감'으로 바뀌던 버그) */
{ const _rfTW = roleFix; roleFix = function (h) { try { if (ME && ME.tw && !ME.twEnd) return h; } catch (e) {} return _rfTW.apply(this, arguments); }; }

/* 12/1 이도류 댓글 공부 (7차) — 디시 "오타니 올스타/신인왕/은퇴하면/명예의전당/국대/몸값", "이도류 신인" 글 패턴
   지타 이도류는 가짜 이도류(수비 안 함) · 은퇴하면 야구 안 봄 · 명전 득표율이 관심사 · 국대 1선발+4번 · 지타 자리 비워야 하는데 팀 사정 */
TWCM.gen.push(
  ['§DH수비 안 하는 이도류는 반쪽이라는 사람 꼭 있음', ['던지는 날 지타 서는 게 이도류지 뭐가 반쪽']],
  ['§DH이도류 하려면 지명타자 한 자리를 비워야 하는데 팀 사정이 되냐', ['지타 보던 선배는 좀 서운하겠다']]);
TWCM.both.push(['국대 가면 1선발에 4번 타자까지 한 명한테 맡겨야 함', ['대표팀 엔트리 한 장 아낌 ㅋㅋ']]);
TWCM.praise.push(
  ['{g} 은퇴하면 야구 안 볼 사람 여럿 있다', ['나부터 ㅠ']],
  ['§31이 정도면 명예의 전당은 득표율이 관심사다', ['만장일치 가냐 마냐 그 싸움']]);
TWCM.game_both.push(['선발로 무실점에 홈런까지 이건 게임 캐릭터 스탯이다', ['현실 버그 ㅋㅋ']]);

/* 12/1 이도류 댓글 공부 (8차) — 디시 "투수가 타석/이도류 해라/투수 시켜라/타자 시켜라/투타 다 잘함" 글 패턴
   투수가 타석에 서니 피지컬 꽉 참 · 되도 않는 이도류 고집하다 폼 나락 · 30대 이도류 무리 · 그냥 투수 해라 / 타자 전업 안 하면 망함 · 웹소설 주인공들 평범해짐 */
TWCM.gen.push(['투수가 타석에 서 있으니까 피지컬이 꽉 찬다', ['체격만 보면 그냥 4번 타자']]);
TWCM.none.push(
  ['되도 않는 이도류 고집하다 폼까지 나락 갔다', ['하나만 했으면 지금쯤…']],
  ['§31서른 넘어서 이도류는 솔직히 말이 안 된다', ['그래도 본인이 하겠다는데']]);
TWCM.pit.push(['이도류 한다고 하지 말고 그냥 투수 해라', ['투수 재능이 아깝다 진짜']]);
TWCM.bat.push(['타자 전업 안 하면 망한다고 몇 번을 말했냐', ['방망이는 진짜 물건인데']]);
TWCM.praise.push(['이 선수 나오고 야구 웹소설 주인공들이 다 평범해 보인다', ['작가들 비상 걸림 ㅋㅋ']]);
/* 12/1 시뮬: '올 시즌은 투수만'인데 정규시즌 1군 등판이 0인 선수가 가을야구엔 타자로 나와 준PO MVP까지 받던 것 → 한쪽 전념 시즌에 그쪽으로 1군 기록이 없으면 가을야구 엔트리 X */
{
  const _psTWS = postseason;
  postseason = function (rep) {
    let r0 = null, sw = false;
    try {
      const so = ME && ME.tw && S.twSolo && S.twSolo.y === S.y ? S.twSolo.side : null;
      if (so) {
        const b = blankB(), p = blankP(); (S.rows || []).filter(z => z.y === S.y && ONE_LV(z.lv)).forEach(z => { addTo(b, z.b); addTo(p, z.p); });
        if ((so === 'P' && !(p.outs > 0)) || (so === 'B' && !(b.PA > 0))) { r0 = S.prevRole; S.prevRole = so === 'P' ? 'fP' : 'fB'; sw = true; }
      }
    } catch (e) {}
    try { return _psTWS.apply(this, arguments); } finally { if (sw) S.prevRole = r0; }
  };
}
/* 12/1 유저 "이도류인데 타자만 계속 잘하다가 투수가 뒤늦게 터지면 '드디어 투수도 터지는구나'·'쌍검 들었다' 같은 댓글 — 공부해서"
   참고: 오타니 투수 각성 때 커뮤 반응(괴물·만화 캐릭터 모드·완주해야 인정·투수 포기하라던 사람들) + 유저가 말한 표현
   조건: 한쪽은 그전 1군 시즌 중 WAR 2.5+ 시즌 2번 이상 · 다른 쪽은 그전 최고 1.5 이하였는데 올해 페이스 2.5+ → 시즌 최대 2번, 잘한 기사에만 */
{
  const sideBloom = () => { try {
    if (!(ME && ME.tw) || ME.twEnd || S.stage !== 'pro' || !S.pro || /^f/.test(S.role || '') || S._cmMinor) return null;
    const rows = S.rows.filter(r => r.lv === 'KBO' || r.lv === 'MLB'), B = {}, P = {};
    rows.forEach(r => { B[r.y] = (B[r.y] || 0) + twSide('B', () => rowWAR(r)); P[r.y] = (P[r.y] || 0) + twSide('P', () => rowWAR(r)); });
    const prev = o => Object.keys(o).filter(y => +y < S.y).map(y => o[y]);
    const cur = rows.filter(r => r.y === S.y), g = cur.reduce((s, r) => s + ((r.b && r.b.G) || 0), 0), o = cur.reduce((s, r) => s + ((r.p && r.p.outs) || 0), 0), pg = cur.reduce((s, r) => s + ((r.p && r.p.G) || 0), 0);
    const bp = g >= 40 ? (B[S.y] || 0) / g * 135 : null, pp = o >= 90 ? (P[S.y] || 0) / o * (o / Math.max(1, pg) > 9 ? 540 : 200) : null;
    const strongB = prev(B).filter(w => w >= 2.5).length >= 2, strongP = prev(P).filter(w => w >= 2.5).length >= 2;
    const bestB = Math.max(0, ...prev(B)), bestP = Math.max(0, ...prev(P));
    if (strongB && bestP <= 1.5 && pp != null && pp >= 2.5) return 'P';
    if (strongP && bestB <= 1.5 && bp != null && bp >= 2.5) return 'B';
    return null; } catch (e) { return null; } };
  const _cmTB = comments;
  comments = function (tone, x) {
    let out = _cmTB.apply(this, arguments);
    try {
      if (!Array.isArray(out)) return out; x = x || {}; const T = String(tone || '');
      const good = /^(hype|feat|record|award|srecap)$/.test(T) || (x.win !== false && (((x.ipO || 0) >= 15 && (x.ra || 0) <= 2) || (x.gH || 0) >= 2 || (x.gHR || 0) >= 1));
      if (!good || x.ps || x.intl || x.rec) return out;
      const sd = sideBloom(); if (!sd) return out;
      const U = S._tbl = S._tbl && S._tbl.y === S.y ? S._tbl : { y: S.y, n: 0 }; if (U.n >= 2 || R() >= .6) return out;
      const gn = giv(ME.name);
      const L = sd === 'P'
        ? ['드디어 투수도 터지는구나', '쌍검 들었다 이제 진짜 이도류다', '타자만 잘하더니 마운드에서도 각성했네', '이제야 이도류 완성 ㄷㄷ', '만화 캐릭터 모드 켜졌다 ㅋㅋ', `투수 ${gn} 포기하라던 사람들 반성해라`, '방망이만 쓰던 칼이 두 자루가 됐다', '마운드 쪽 포텐이 이제 터지네']
        : ['드디어 방망이도 터졌다 쌍검 완성', '투수만 잘하더니 타석에서도 각성했네', `타자 ${gn} 포기하라던 사람들 어디 갔냐`, '이제 진짜 투타 둘 다 되는 선수다', '마운드에만 있던 재능이 타석까지 왔다', '쌍검 들었다 상대 팀 어떡하냐 ㅋㅋ'];
      const RE = ['시즌 끝까지 완주해야 진짜 인정', '괴물 ㄷㄷ', '이제 진짜 이도류다', '몸만 버텨 줘라', '드디어 ㅠㅠ'];
      const C = L.map(josaFix).filter(t => !seenHas(t)); if (!C.length) return out;
      const t = pick(C); seenAdd(t); U.n++;
      out.splice(Math.min(out.length, ri(0, 2)), 0, mkC(t, RE.slice().sort(() => R() - .5).slice(0, R() < .6 ? 1 : 2).map(r => ({ nk: pick(NICKS), t: r, up: ri(60, 1400) })), { up: ri(2500, 11000) }));
    } catch (e) {}
    return out;
  };
}
/* 12/1 유저: 이도류 프로필에도 투구폼 표시 (오버핸드는 생략 — 단일 투수와 같은 규칙) */
{ const _hdTWS = header; header = function () { let h = _hdTWS.apply(this, arguments); try { if (ME && ME.tw && ME.slot && ME.slot !== '오버핸드' && h.indexOf(' · ' + ME.slot + ' · ') < 0) h = h.replace(/((?:선발투수|불펜투수|마무리투수|마무리|셋업맨) 겸 [^ ·<]+) · /, `$1 · ${ME.slot} · `); } catch (e) {} return h; }; }
/* 12/1 유저: 경기 종료 파란 카드의 '이름 · ○이닝 ○피안타 … · 타석 ○타석 ○타수 …' 줄글이 길어서 안 읽힘 → 이도류는 투구·타격 표로 */
{
  const _gdTW = gameDone;
  gameDone = function (g) {
    let h = _gdTW.apply(this, arguments);
    try {
      if (!(ME && (ME.tw || ME.twEnd)) || !g) return h;
      const mp = g.mp || {}, mb = g.mb || {}, P = mp.outs > 0 || (mp.H || 0) + (mp.BB || 0) + (mp.R || 0) > 0, B = mb.PA > 0;
      if (!P && !B) return h;
      const rr = (String(g.myLine || '').match(/(\d+)실점(?:\((\d+)자책\))?/) || []), er = rr[2] != null ? +rr[2] : null;
      const row = (lab, H, V) => `<div class="twgd-r"><div class="twgd-l">${lab}</div><div class="twgd-g" style="grid-template-columns:repeat(${H.length},1fr)">${H.map(k => `<span>${k}</span>`).join('')}${V.map(v => `<b>${v}</b>`).join('')}</div></div>`;
      let t = '';
      if (P) t += row('투구', ['이닝', '피안타', '실점', '볼넷', '탈삼진'], [ip(mp.outs || 0), mp.H || 0, er != null && er !== mp.R ? `${mp.R || 0}<small>(${er})</small>` : (mp.R || 0), (mp.BB || 0) + (mp.HBP || 0), mp.K || 0]);
      if (B) t += row('타격', ['타석', '타수', '안타', '홈런', '타점', '볼넷'], [mb.PA, mb.AB || 0, mb.H || 0, mb.HR || 0, mb.RBI || 0, (mb.BB || 0) + (mb.HBP || 0)]);
      const css = `<style>.twgd{background:rgba(0,0,0,.18);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}.twgd-n{font-weight:800;font-size:.9rem}.twgd-r{display:flex;align-items:center;gap:8px}.twgd-l{flex:0 0 auto;font-size:.72rem;font-weight:800;background:rgba(255,255,255,.16);border-radius:6px;padding:3px 6px}.twgd-g{flex:1;display:grid;row-gap:2px;text-align:center}.twgd-g span{font-size:.64rem;opacity:.75;white-space:nowrap}.twgd-g b{font-size:1rem;font-variant-numeric:tabular-nums}.twgd-g small{font-size:.62rem;opacity:.8;margin-left:1px}</style>`;
      const tb = `${css}<div class="twgd"><div class="twgd-n">${esc(ME.name)}</div>${t}</div>`;
      const i = h.indexOf('<div class="gd-me">'); if (i < 0) return h;
      const j = h.indexOf('</div>', i) + 6;
      return h.slice(0, i) + tb + h.slice(j);
    } catch (e) { return h; }
  };
}
/* 12/1 유저: "이도류 이벤트 타자만 나오는 거 같은데" — 캠프 개인 훈련·특별 훈련 제안·일반 랜덤 이벤트가 전부 타자 쪽(isP=false)에서만 뽑히던 것
   → 캠프 훈련 3개 중 1~2개는 투수 훈련 카드 · 특별 훈련 제안 45%는 투수 카드 · 일반 랜덤 이벤트도 45%는 투수 쪽에서 */
ACT.tcardTW = function (a) { return twCtx(a && a.side === 'P' ? 1 : 0, () => ACT.tcard({ i: a.i })); };
{
  const _ncTW2 = newCard;
  newCard = function () {
    const q0 = (S && S.queue) ? S.queue.length : 0;
    const r = _ncTW2.apply(this, arguments);
    try {
      if (!(ME && ME.tw) || ME.twEnd || !Array.isArray(S.queue)) return r;
      const so = S.twSolo && S.twSolo.y === S.y ? S.twSolo.side : null;
      S.queue.slice(q0).forEach(q => {
        if (!q || !Array.isArray(q.ch)) return;
        const tc = q.ch.filter(c => c && c.act === 'tcard');
        if (!tc.length) return;
        tc.forEach(c => { c.act = 'tcardTW'; c.arg = { i: c.arg.i, side: 'B' }; });
        if (so === 'B') return;
        const toP = /캠프 개인 훈련/.test(q.title || '') ? (so === 'P' ? tc.length : (R() < .5 ? 1 : 2)) : (so === 'P' || R() < .45 ? 1 : 0);
        const used = new Set();
        shuffle(tc.slice()).slice(0, Math.min(toP, tc.length)).forEach(c => {
          const L = CARDS_P.map((x, i) => i).filter(i => !used.has(i)); if (!L.length) return;
          const i = pick(L); used.add(i); const card = CARDS_P[i];
          if (/캠프 개인 훈련/.test(q.title || '')) c.t = card.n; c.s = card.d + ' · 성장 포인트'; c.arg = { i, side: 'P' };
          if (/특별 훈련 제안/.test(q.title || '')) q.text = String(q.text || '').replace(/「[^」]*」 — [^\n]*$/, `「${card.n}」 — ${card.d}`);
        });
      });
    } catch (e) {}
    return r;
  };
}
{
  const _reTW = randEvent;
  randEvent = function () {
    if (!(ME && ME.tw) || ME.twEnd) return _reTW.apply(this, arguments);
    const so = S.twSolo && S.twSolo.y === S.y ? S.twSolo.side : null;
    const P = so === 'P' || (so !== 'B' && R() < .45);
    return P ? twCtx(1, () => _reTW.apply(this, arguments)) : _reTW.apply(this, arguments);
  };
}
/* 12/1 유저: "이도류만의 이벤트 더 만들고 스탯 더 오르게"
   새 이벤트 — 실제 투타겸업(오타니) 일화 바탕: 고교 때 만든 목표 계획표(만다라트, 한가운데 '드래프트 1순위 8구단'·칸에 '구속 160km'·'운'까지) · 그라운드 쓰레기 줍기("남이 버린 운을 줍는다")
   · 하루 10시간 넘는 수면 루틴 · 트래킹 데이터로 새 변화구 설계(스위퍼) · 겨울 체중 증량 · 타석에서 던지는 팔 보호대 · 투수 입장에서 타석 보기/타자 입장에서 마운드 보기 · 투수 코치·타격 코치 시간 배분
   · 이도류 이벤트 능력치 보상은 단일 이벤트보다 크게 (기존 이도류 이벤트 능력치 +는 ×1.6) — 선택지마다 + 와 − 같이 */
TWEV.push(
  { id: 'mandala', c: () => (S.stage === 'hs' || (S.stage === 'pro' && S.rows.filter(r => PRO.includes(r.lv)).length <= 2)) && S.phase === 0, big: 1, f: () => ({ title: '목표 계획표', text: '노트 한 장에 가로세로 아홉 칸을 그렸다. 한가운데 큰 목표, 둘레에 그걸 이룰 작은 목표 여덟 개.\n가운데 칸에 뭘 적을까?', ch: [
    { t: '"구속 160km"를 가운데에', s: '구속·구위↑ · 피로↑ · 타격 훈련 시간 조금↓', fx: { stat: { velo: 1.6, stf: 1.2, con: -0.4 }, fat: 6 }, r: '칸마다 하체·가동성·회전수를 채웠다. 매일 아침 이 종이부터 본다.' },
    { t: '"리그 최고 타자"를 가운데에', s: '컨택·파워↑ · 피로↑ · 투구 훈련 시간 조금↓', fx: { stat: { con: 1.2, pow: 1.6, ctl: -0.4 }, fat: 6 }, r: '스윙 궤도·선구안·웨이트 계획이 칸을 메웠다.' },
    { t: '"운"과 "인성"까지 칸에 채운다', s: '멘탈↑ · 인기 조금↑ · 능력치는 덜 오름', fx: { men: 3, fame: 2, stat: { con: 0.4, ctl: 0.4 } }, r: '인사하기·쓰레기 줍기·심판에게 예의. 사람들이 "별걸 다 적었네" 하며 웃었다.' }] }) },
  { id: 'trash', c: () => S.stage === 'pro' && S.phase > 0, big: 1, f: () => ({ title: '그라운드의 쓰레기', text: '타석에서 덕아웃으로 돌아오는 길, 잔디 위에 누군가 버린 종이컵이 보인다.\n"남이 버린 운을 줍는 거야." 어릴 때 들은 말이 떠오른다.', ch: [
    { t: '주워서 주머니에 넣는다', s: '멘탈↑ · 인기↑ · 루틴이 조금 흐트러짐', fx: { men: 2, fame: 3, form: -1 }, r: '중계 카메라가 그 장면을 잡았다. 짤이 하루 종일 돌았다.' },
    { t: '루틴에 집중한다', s: '컨디션 조금↑ · 아무도 모름', fx: { form: 1, men: -1 }, r: '다음 타석만 생각했다. 종이컵은 바람에 굴러갔다.' }] }) },
  { id: 'sleep10', c: () => S.stage === 'pro', big: 1, f: () => ({ title: '하루 10시간 수면', text: '트레이너가 말했다. "투타 둘 다 하려면 회복이 전부예요. 하루 10시간은 자야 합니다."\n오늘 밤엔 동료들 회식이 잡혀 있다.', ch: [
    { t: '수면 루틴을 지킨다', s: '피로↓↓ · 내구성 조금↑ · 팀 분위기 조금↓', fx: { fat: -12, dur: 1, chem: -3 }, r: '밤 10시에 불을 껐다. 단톡방이 시끌벅적했다.' },
    { t: '회식에 간다', s: '팀 분위기↑ · 피로↑', fx: { chem: 5, fat: 6 }, r: '고기 굽는 냄새 속에서 다 같이 웃었다. 내일 아침이 걱정이다.' }] }) },
  { id: 'sweeper', c: () => S.stage === 'pro' && S.phase === 0 && S.rows.filter(r => ONE_LV(r.lv)).length >= 2, big: 1, f: () => twPitchLab() },
  { id: 'bulk', c: () => S.stage === 'pro' && S.phase === 0 && age() <= 30, big: 1, f: () => ({ title: '겨울 벌크업', text: '트레이닝 파트가 제안했다. "이번 겨울에 8kg만 늘려 봅시다. 타구 속도도, 구속도 같이 올라갈 겁니다."', ch: [
    { t: '8kg 늘린다', s: '파워·구속↑ · 주력·수비 범위 조금↓ · 피로↑', fx: { stat: { pow: 1.8, velo: 1.2, spd: -0.8, rng: -0.5 }, fat: 5 }, r: '하루 여섯 끼에 웨이트 두 번. 유니폼이 꽉 낀다.' },
    { t: '지금 몸을 유지한다', s: '주력·수비 범위 조금↑ · 힘은 그대로', fx: { stat: { spd: 0.8, rng: 0.8 }, fame: -1 }, r: '가볍고 빠른 몸으로 가기로 했다.' }] }) },
  { id: 'guard', c: () => S.stage === 'pro' && S.phase > 0, big: 1, f: () => ({ title: '던지는 팔 보호대', text: '어제 몸쪽 공이 던지는 쪽 팔꿈치를 스쳤다. 트레이너가 두꺼운 팔꿈치 보호대를 내밀었다.', ch: [
    { t: '보호대를 찬다', s: '내구성↑ · 멘탈 조금↑ · 스윙이 조금 어색함', fx: { dur: 2, men: 1, stat: { con: -0.4 } }, r: '처음엔 어색했는데 몸쪽 공에 덜 움찔하게 됐다.' },
    { t: '그냥 친다', s: '스윙 그대로 · 몸쪽 공이 신경 쓰임', fx: { men: -1, form: 1 }, r: '"맞아도 괜찮습니다." 트레이너가 한숨을 쉬었다.' }] }) },
  { id: 'pEye', c: () => S.stage === 'pro' && S.phase > 0, big: 1, f: () => ({ title: '투수의 눈으로 타석에', text: '상대 선발의 영상을 보다가 깨달았다. "내가 저 투수면 2스트라이크에서 뭘 던질까?"', ch: [
    { t: '투수 입장에서 볼배합을 판다', s: '선구안·볼배합↑ · 피로 조금↑', fx: { stat: { eye: 1.6, pcl: 1.0 }, fat: 4 }, r: '노트에 카운트별 구종을 빼곡히 적었다. 다음 타석, 노리던 공이 왔다.' },
    { t: '오늘은 감으로 친다', s: '피로↓ · 성장 없음', fx: { fat: -4, form: -1 }, r: '머리를 비우고 타석에 섰다.' }] }) },
  { id: 'bEye', c: () => S.stage === 'pro' && S.phase > 0 && !(S.twSolo && S.twSolo.y === S.y && S.twSolo.side === 'B'), big: 1, f: () => ({ title: '타자의 눈으로 마운드에', text: '어제 내가 제일 치기 싫었던 공이 뭐였는지 떠올렸다. "그 공을 내가 던지면?"', ch: [
    { t: '타자가 싫어하는 공을 연구한다', s: '제구·볼배합↑ · 피로 조금↑', fx: { stat: { ctl: 1.4, pcl: 1.2 }, fat: 4 }, r: '몸쪽 높은 공, 바깥쪽 떨어지는 공. 불펜에서 그 두 개만 50개 던졌다.' },
    { t: '평소 루틴대로 간다', s: '피로↓ · 성장 없음', fx: { fat: -4, coach: -1 }, r: '"늘 하던 대로." 코치는 조금 아쉬운 눈치였다.' }] }) },
  { id: 'twoCoach', c: () => S.stage === 'pro' && S.phase === 0, big: 1, f: () => ({ title: '투수 코치 vs 타격 코치', text: '캠프 첫날, 두 코치가 같은 시간표를 들고 왔다. 둘 다 오후 세 시간을 원한다.', ch: [
    { t: '투구 쪽에 시간을 더 준다', s: '구위·제구↑ · 컨택 조금↓', fx: { stat: { stf: 1.4, ctl: 1.2, con: -0.5 } }, r: '타격 코치가 "이번만이야" 하고 웃었다.' },
    { t: '타격 쪽에 시간을 더 준다', s: '컨택·파워↑ · 제구 조금↓', fx: { stat: { con: 1.4, pow: 1.2, ctl: -0.5 } }, r: '투수 코치가 팔짱을 꼈다.' },
    { t: '반반 나누고 밤에 더 한다', s: '투타 고루↑ · 피로↑↑', fx: { stat: { stf: 0.8, ctl: 0.6, con: 0.8, pow: 0.6 }, fat: 9 }, r: '둘 다 만족했다. 숙소에 오면 바로 곯아떨어졌다.' }] }) },
  { id: 'gloveGift', c: () => S.stage === 'pro' && S.rel.fame >= 45 && S.money >= 3000, big: 1, f: () => ({ title: '전국 초등학교에 글러브 기부', text: '구단 사회공헌팀이 아이디어를 가져왔다. "전국 초등학교에 어린이용 글러브를 한 개씩 보내면 어떨까요? 투수용, 야수용 하나씩."', ch: [
    { t: '사비로 보낸다 (2억)', s: '인기↑↑ · 멘탈↑ · 돈↓↓', fx: { money: -2000, fame: 8, men: 2 }, r: '글러브 상자마다 손편지를 넣었다. "야구 하자."' },
    { t: '사인볼 이벤트로 대신한다', s: '인기 조금↑ · 돈 그대로', fx: { fame: 2, men: -1 }, r: '팬 사인회를 두 번 더 열었다.' }] }) }
);
/* 기존 이도류 이벤트 능력치 보상 ×1.6 (+만) · 이벤트 빈도 조금↑ (새 이벤트가 늘어난 만큼) */
TWEV.forEach(e => {
  if (e.big || e._boost) return; e._boost = 1; const f0 = e.f;
  e.f = function () { const q = f0.apply(this, arguments); try { (q.ch || []).forEach(c => { if (c && c.fx && c.fx.stat) { const st = {}; for (const k in c.fx.stat) { const v = c.fx.stat[k]; st[k] = v > 0 ? Math.round(v * 1.6 * 10) / 10 : v; } c.fx = { ...c.fx, stat: st }; } }); } catch (x) {} return q; };
});
/* 12/1 유저: '새 변화구 설계'가 무조건 스위퍼 → 갖고 있지 않은 구종 중에서 골고루 (요즘 유행 구종은 조금 더 자주) · 구종이 이미 4개 넘으면 가장 약한 구종을 다시 설계 */
const TWPL = {
  SW: ['옆으로 크게 휘는 공', '회전축을 눕히면 옆으로 한 뼘 넘게 휘는 스위퍼가 나옵니다', 1.4],
  SPL: ['뚝 떨어지는 공', '검지·중지를 조금만 더 벌리면 회전이 죽으면서 떨어지는 스플리터가 됩니다', 1.3],
  CT: ['짧고 빠르게 꺾이는 공', '직구 그립에서 손가락만 살짝 옮기면 배트 끝에 맞는 커터가 나옵니다', 1.2],
  TS: ['가라앉으며 꺾이는 공', '투심으로 땅볼을 늘리면 투구 수가 줄어서 타석 체력도 남습니다', 1.0],
  SK: ['무겁게 가라앉는 공', '싱커 회전을 넣으면 타자들이 공 윗부분을 때리게 됩니다', 0.8],
  CH: ['느리게 떨어지는 공', '팔 스윙은 직구랑 똑같이, 공만 느리게. 체인지업이면 직구가 더 빨라 보입니다', 1.0],
  CB: ['크게 떨어지는 공', '높은 릴리스에서 떨어뜨리는 커브면 카운트 잡는 공이 하나 생깁니다', 0.9],
  SL: ['빠르게 꺾이는 공', '구속을 유지한 채 꺾이는 슬라이더면 헛스윙이 늘어납니다', 1.0],
  FK: ['포크볼', '공을 깊게 끼우면 떨어지는 각이 큰 포크가 됩니다', 0.7]
};
function twPitchLab() {
  const have = PITCHES.filter(k => k !== 'FB' && (ME.pt[k] || 0) > 0), cand = Object.keys(TWPL).filter(k => !have.includes(k));
  const ch = [];
  if (have.length < 4 && cand.length) {
    const tot = cand.reduce((a, k) => a + TWPL[k][2], 0); let r = R() * tot, k = cand[0]; for (const c of cand) { r -= TWPL[c][2]; if (r <= 0) { k = c; break; } }
    const P = TWPL[k];
    ch.push({ t: `겨울 내내 ${jo(LBL[k], '을', '를')} 만든다`, s: `새 구종 ${LBL[k]} · 볼배합↑ · 타격 훈련 시간↓ · 피로↑`, fx: { stat: { pcl: 1.0, con: -0.6 }, fat: 6 }, act: 'twNewPitch', arg: { k } });
    ch.push({ t: '지금 구종을 더 다듬는다', s: '제구↑ · 새 무기는 없음', fx: { stat: { ctl: 1.4 }, men: -1 }, r: '익숙한 공을 더 정확하게. 화려하진 않지만 단단해졌다.' });
    return { title: '새 변화구 설계', text: `트래킹 데이터를 보던 분석팀이 말했다.\n"${P[1]}. ${P[0]} 하나 있으면 타자들이 훨씬 곤란해할 거예요."`, ch };
  }
  const weak = have.slice().sort((a, b) => (ME.pt[a] || 0) - (ME.pt[b] || 0))[0] || 'SL';
  ch.push({ t: `${jo(LBL[weak], '을', '를')} 처음부터 다시 설계한다`, s: `${LBL[weak]}↑↑ · 타격 훈련 시간↓ · 피로↑`, fx: { stat: { [weak]: 3, con: -0.6 }, fat: 6 }, r: `회전수·회전축을 하나하나 다시 맞췄다. ${jo(LBL[weak], '이', '가')} 다른 공이 됐다.` });
  ch.push({ t: '주무기만 더 날카롭게', s: '구위↑ · 약한 구종은 그대로', fx: { stat: { stf: 1.4 }, men: -1 }, r: '잘 던지는 공을 더 잘 던지기로 했다.' });
  return { title: '새 변화구 설계', text: `분석팀이 구종별 데이터를 펼쳤다. "${jo(LBL[weak], '이', '가')} 다른 공보다 많이 맞고 있어요. 회전축부터 다시 볼까요?"`, ch };
}
ACT.twNewPitch = function (a) {
  const k = a && a.k; if (!k || (ME.pt[k] || 0) > 0) return '';
  const bd = ri(50, 58), v = cl(20 + (bd - 20) * .75, 20, Math.max(capOf(k), 20 + (bd - 20) * .75)); ME.pt[k] = v;
  try { news(`${S.y}년 겨울 새 구종 ${LBL[k]} 장착.`); } catch (e) {}
  return `불펜 포수가 미트를 흔들었다. "방금 그 ${LBL[k]}, 다시 한 번요." 새 구종 ${jo(LBL[k], '이', '가')} 생겼다.`;
};
/* 12/1 유저: 비슷한 이벤트 중복 정리 — '투수 코치 vs 타격 코치'(캠프 시간 배분)만 남기고 '시간표가 겹쳤다'·'불펜 피칭이랑 특타가 겹쳤다'는 뺌 */
TWEV.forEach(e => { if (e.id === 'clash' || e.id === 'overlap') e.c = () => false; });
/* 12/1 유저: "투수 vs 타자 고르는 이벤트 — 투수애들 챙겨주기 vs 타자애들 챙겨주기, 투수 선배 따라가기 vs 타자 선배 따라가기 이런 것도" (선택지마다 + 와 −) */
TWEV.push(
  { id: 'dinner', c: () => S.stage === 'pro' && S.phase === 0, big: 1, f: () => ({ title: '같은 날 두 회식', text: '캠프 마지막 날 저녁, 투수조 회식과 야수조 회식이 같은 시간에 잡혔다. 양쪽 단톡방에서 동시에 "오지?"가 왔다.', ch: [
    { t: '투수조 회식에 간다', s: '볼배합·제구 조금↑ · 야수조가 서운해함', fx: { stat: { pcl: 1.0, ctl: 0.6 }, chem: -2 }, r: '불펜 포수 얘기, 심판 존 얘기로 밤이 깊었다. 야수조 단톡방이 조용하다.' },
    { t: '야수조 회식에 간다', s: '선구안·컨택 조금↑ · 투수조가 서운해함', fx: { stat: { eye: 1.0, con: 0.6 }, chem: -2 }, r: '상대 투수 버릇 얘기만 세 시간. 투수조 단톡방에 "배신자" 이모티콘이 올라왔다.' },
    { t: '양쪽 다 들른다', s: '팀 분위기↑ · 피로↑ · 돈 조금↓', fx: { chem: 4, fat: 6, money: -200 }, r: '1차는 투수조, 2차는 야수조. 계산은 두 번 했다.' }] }) },
  { id: 'senior', c: () => S.stage === 'pro' && S.phase === 0 && S.rows.filter(r => PRO.includes(r.lv)).length <= 6, big: 1, f: () => ({ title: '비시즌 개인 훈련, 누구를 따라갈까', text: '팀 에이스 선배는 오키나와로, 4번 타자 선배는 미국 타격 센터로 비시즌 개인 훈련을 간다. 둘 다 "같이 갈래?" 하고 물었다.', ch: [
    { t: '에이스 선배를 따라간다', s: '구속·구위↑ · 타격 감각 조금↓ · 돈 조금↓', fx: { stat: { velo: 1.2, stf: 1.4, con: -0.5 }, money: -300 }, r: '새벽 러닝부터 하체 운동까지 선배 루틴을 그대로 따라 했다.' },
    { t: '4번 타자 선배를 따라간다', s: '파워·컨택↑ · 투구 감각 조금↓ · 돈 조금↓', fx: { stat: { pow: 1.4, con: 1.2, ctl: -0.5 }, money: -300 }, r: '타구 속도 측정기 앞에서 하루 500개씩 쳤다.' },
    { t: '혼자 내 루틴대로 한다', s: '피로↓ · 멘탈 조금↑ · 성장은 덜함', fx: { fat: -8, men: 1, stat: { con: 0.4, ctl: 0.4 } }, r: '내 몸은 내가 제일 잘 안다. 조용히 겨울을 보냈다.' }] }) },
  { id: 'care', c: () => S.stage === 'pro' && S.rows.filter(r => PRO.includes(r.lv)).length >= 5 && S.money >= 1000, big: 1, f: () => ({ title: '후배들 챙기기', text: '고참이 됐다. 이번 달엔 후배들한테 밥 한번 사야 할 것 같은데, 투수 후배들도 야수 후배들도 기다리는 눈치다.', ch: [
    { t: '투수 후배들을 챙긴다', s: '팀 분위기↑ · 볼배합 조금↑ · 돈↓', fx: { chem: 3, stat: { pcl: 1.0 }, money: -300 }, r: '고기 굽는 동안 슬라이더 그립 질문이 쏟아졌다. 설명하다 보니 나도 정리가 됐다.' },
    { t: '야수 후배들을 챙긴다', s: '팀 분위기↑ · 선구안 조금↑ · 돈↓', fx: { chem: 3, stat: { eye: 1.0 }, money: -300 }, r: '타이밍 잡는 법을 묻는 후배한테 설명하다가 내 타이밍도 다시 봤다.' },
    { t: '이번엔 넘어간다', s: '돈 그대로 · 후배들이 조금 서운해함', fx: { chem: -2, men: -1 }, r: '"다음에 꼭 살게." 후배들이 웃었지만 아쉬운 눈치였다.' }] }) },
  { id: 'radar', c: () => S.stage === 'pro' && S.phase === 0, big: 1, f: () => ({ title: '구속 vs 타구 속도 내기', text: '캠프 쉬는 시간, 투수조와 야수조가 내기를 걸었다. "구속 155 넘기면 투수조가 밥 얻어먹고, 타구 속도 170 넘기면 야수조가 얻어먹는다." 양쪽에서 나보고 나오라고 한다.', ch: [
    { t: '투수조 대표로 던진다', s: '구속↑ · 인기 조금↑ · 피로↑', fx: { stat: { velo: 1.4 }, fame: 2, fat: 5 }, r: '전광판에 156이 찍혔다. 투수조가 소리를 질렀다.' },
    { t: '야수조 대표로 친다', s: '파워↑ · 인기 조금↑ · 피로↑', fx: { stat: { pow: 1.4 }, fame: 2, fat: 5 }, r: '타구 속도 172. 야수조가 배트를 들고 뛰어나왔다.' },
    { t: '둘 다 한다', s: '구속·파워 조금↑ · 인기↑ · 피로↑↑ · 돈 조금↓', fx: { stat: { velo: 0.8, pow: 0.8 }, fame: 4, fat: 10, money: -200 }, r: '둘 다 넘겼다. 결국 양쪽 밥값을 내가 냈다.' }] }) },
  { id: 'question', c: () => S.stage === 'pro' && S.rel.fame >= 20, big: 1, f: () => ({ title: '기자의 단골 질문', text: '인터뷰마다 나오는 질문이 또 나왔다. "솔직히 던지는 게 좋아요, 치는 게 좋아요?"', ch: [
    { t: '"던지는 게 더 재밌어요"', s: '멘탈↑ · 투수조 분위기↑ · 타격 코치 표정 굳음', fx: { men: 2, chem: 1, coach: -1 }, r: '다음 날 기사 제목: "본업은 투수?"' },
    { t: '"치는 게 더 재밌어요"', s: '멘탈↑ · 야수조 분위기↑ · 투수 코치 표정 굳음', fx: { men: 2, chem: 1, coach: -1 }, r: '다음 날 기사 제목: "결국 타자 쪽으로?"' },
    { t: '"둘 다 해야 재밌어요"', s: '인기↑ · 기자들이 아쉬워함 (기사 거리 없음)', fx: { fame: 3, men: -1 }, r: '기자들이 웃었다. "또 그 대답이네요."' }] }) },
  { id: 'mobility', c: () => S.stage === 'pro' && S.phase === 0, big: 1, f: () => ({ title: '웨이트냐 가동성이냐', text: '트레이너 두 명의 의견이 갈렸다. 한 명은 "웨이트로 힘을 더", 한 명은 "어깨·고관절 가동성부터"라고 한다.', ch: [
    { t: '웨이트 위주', s: '파워·구속↑ · 내구성 조금↓ · 피로↑', fx: { stat: { pow: 1.2, velo: 1.0 }, dur: -1, fat: 5 }, r: '바벨 무게가 계속 올라간다. 어깨가 조금 뻣뻣하다.' },
    { t: '가동성 위주', s: '내구성↑ · 어깨·제구 조금↑ · 힘은 그대로', fx: { dur: 2, stat: { arm: 0.8, ctl: 0.8 } }, r: '요가 매트 위에서 땀을 뺐다. 투구 폼이 부드러워졌다.' }] }) },
  { id: 'sponsor', c: () => S.stage === 'pro' && S.rel.fame >= 35, big: 1, f: () => ({ title: '용품 계약 두 군데', text: '배트 회사와 투수 글러브 회사가 동시에 용품 계약을 제안했다. 둘 다 독점이라 하나만 고를 수 있다.', ch: [
    { t: '배트 회사와 계약', s: '돈↑ · 맞춤 배트로 컨택 조금↑ · 글러브는 지금 것', fx: { money: 1500, stat: { con: 0.8 } }, r: '내 스윙에 맞춘 배트가 세 자루 왔다.' },
    { t: '글러브 회사와 계약', s: '돈↑ · 맞춤 글러브로 제구 조금↑ · 배트는 지금 것', fx: { money: 1500, stat: { ctl: 0.8 } }, r: '손 모양을 본떠 만든 투수 글러브가 왔다. 공을 숨기기가 편하다.' },
    { t: '둘 다 거절하고 자유롭게', s: '멘탈 조금↑ · 돈 없음', fx: { men: 1 }, r: '"쓰던 걸 계속 쓰겠습니다." 회사들이 아쉬워했다.' }] }) }
);
/* 12/2 유저: "이도류는 이도류 특성 이벤트 위주로 — 단일 투수·타자 이벤트가 그대로 나오면 단조롭다"
   → 이도류 이벤트 뽑기를 한 곳(twPickEvent)으로 모으고, 일반 랜덤 이벤트·저울질 이벤트가 뜰 자리의 70%를 이도류 전용 이벤트로 바꿈
   (이도류 이벤트가 커리어 횟수 제한·최근 3년 제한으로 다 떨어지면 그때만 일반 이벤트) */
function twPickEvent() {
  try {
    if (!(ME && ME.tw) || ME.twEnd || !S || S.stage === 'ret') return null;
    const C = S._twE = S._twE || {}, EY = S._twEY = S._twEY || {}, last = S._twLast || '', g = window.__twGate || (() => true);
    const cap = (S.stage === 'hs' || S.stage === 'univ') ? 1 : 2;
    const ok = TWEV.filter(e => (C[e.id] || 0) < cap && !(EY[e.id] != null && S.y - EY[e.id] < 3) && e.id !== last && g(e) && (() => { try { return e.c(); } catch (x) { return false; } })());
    if (!ok.length) return null;
    const wt = ok.map(x => 1 / Math.pow(1 + (C[x.id] || 0), 2)), tot = wt.reduce((a, b) => a + b, 0); let rr = R() * tot, e = ok[ok.length - 1];
    for (let i = 0; i < ok.length; i++) { rr -= wt[i]; if (rr <= 0) { e = ok[i]; break; } }
    const q = e.f(); if (!q) return null;
    C[e.id] = (C[e.id] || 0) + 1; EY[e.id] = S.y; S._twLast = e.id;
    return q;
  } catch (e) { return null; }
}
{
  const _reTW2 = randEvent;
  randEvent = function () {
    if (ME && ME.tw && !ME.twEnd && R() < .7) { const q = twPickEvent(); if (q) return q; }
    return _reTW2.apply(this, arguments);
  };
  const _pfTW2 = pickFev;
  pickFev = function () {
    if (ME && ME.tw && !ME.twEnd && R() < .7) { const q = twPickEvent(); if (q) { S.queue.push(q); return null; } }
    return _pfTW2.apply(this, arguments);
  };
}
/* 12/2 오타니 일화 바탕 이도류 이벤트 추가 (선택지마다 + 와 −)
   · 팔꿈치 인대 진단 후 주사 치료로 버틸지/타자로만 남은 시즌을 갈지 (2018 PRP 주사 → 수술 뒤 타자로 먼저 복귀)
   · 국가대표 결승 마무리 자청 (2023 WBC 결승 9회 마무리)
   · 반려견 시구 (2024 반려견 시구)
   · 웨이티드볼 프로그램 (구속 늘리는 무게 다른 공 훈련)
   · 신인 때 감독의 이도류 로드맵 (데뷔 초 구단이 등판·타석 일정을 정해 줌)
   · 구단 이도류 전담 스태프 배정
   · 투수 등판 날 9회 동점, 대타 대신 직접 타석 */
TWEV.push(
  { id: 'prp', c: () => S.stage === 'pro' && S.phase === 1 && S.m >= 5 && ME.fat >= 45 && !(S.twSolo && S.twSolo.y === S.y && S.twSolo.side) && !ME.inj, big: 1, f: () => ({ title: '팔꿈치 인대 진단', text: '정밀 검사 결과가 나왔다. 팔꿈치 인대가 조금 손상됐다고 한다.\n의사가 말했다. "주사 치료로 버틸 수는 있어요. 대신 무리하면 수술까지 갈 수 있습니다."', ch: [
    { t: '주사 치료를 받고 투타 그대로 간다', s: '감독 신뢰↑ · 피로↑ · 다시 다칠 위험은 남음', fx: { coach: 3, fat: 8, dur: -1 }, r: '주사를 맞고 일주일 뒤 다시 불펜에 섰다. 팔꿈치는 아직 신경 쓰인다.' },
    { t: '남은 시즌은 타자로만 뛴다', s: '피로↓↓ · 내구성 조금↑ · 남은 시즌 등판 없음', act: 'twSolo', arg: { side: 'B', k: 'mid' }, fx: { dur: 1 }, r: '글러브는 내려놓고 방망이만 들었다. 팔꿈치가 쉬는 동안 타석에 집중한다.' }] }) },
  { id: 'natClose', c: () => S.stage === 'pro' && S.phase === 1 && S.rel.fame >= 45 && ((S.y - 2026) % 4 === 0 || (S.y - 2028) % 4 === 0), big: 1, f: () => ({ title: '대표팀 마무리를 자청할까', text: '국가대표 소집 전, 대표팀 감독과 통화했다. "결승까지 가면 9회를 맡길 투수가 마땅치 않다. 너는 지명타자로만 생각하고 있었는데…"', ch: [
    { t: '"9회가 필요하면 제가 막겠습니다"', s: '인기↑↑ · 멘탈↑ · 피로↑', fx: { fame: 6, men: 2, fat: 7 }, r: '감독이 잠깐 말이 없다가 웃었다. "든든하다. 상황 봐서 부르마."' },
    { t: '타석에만 집중하겠다고 한다', s: '피로↓ · 멘탈 조금↓ (아쉬움)', fx: { fat: -5, men: -1 }, r: '"방망이로 보답하겠습니다." 통화를 끊고 한참 천장을 봤다.' }] }) },
  { id: 'decoy', c: () => S.stage === 'pro' && S.rel.fame >= 40 && typeof owned === 'function' && owned('dog'), big: 1, f: () => ({ title: '반려견 시구', text: '구단 마케팅팀이 기획안을 들고 왔다. "다음 홈경기 시구, 강아지가 하면 어때요? 공을 물고 마운드까지 뛰어가는 거죠."', ch: [
    { t: '한다 · 일주일 동안 연습시킨다', s: '인기↑↑ · 팀 분위기↑ · 훈련 시간 조금↓', fx: { fame: 7, chem: 3, xp: -1 }, r: '강아지가 공을 물고 포수 앞에 정확히 내려놨다. 관중석이 뒤집어졌다.' },
    { t: '사양한다 · 경기에 집중', s: '멘탈 조금↑ · 마케팅팀 아쉬움', fx: { men: 1, fame: -1 }, r: '"시즌 끝나고 하면 안 될까요?" 마케팅팀이 웃으며 기획안을 접었다.' }] }) },
  { id: 'weighted', c: () => S.stage === 'pro' && S.phase === 0 && age() <= 31, big: 1, f: () => ({ title: '무게 다른 공 훈련', text: '트레이닝 센터에서 무게가 다른 공 여섯 개를 내밀었다. "가벼운 공·무거운 공을 번갈아 던지면 팔 스피드가 올라갑니다. 대신 팔에 부담이 커요."', ch: [
    { t: '프로그램을 다 소화한다', s: '구속↑↑ · 내구성 조금↓ · 피로↑', fx: { stat: { velo: 2.0, arm: 0.6 }, dur: -1, fat: 6 }, r: '스피드건 숫자가 조금씩 올라간다. 팔은 매일 뻐근하다.' },
    { t: '절반만 하고 가동성 훈련을 섞는다', s: '구속 조금↑ · 내구성 그대로 · 피로 조금↑', fx: { stat: { velo: 0.9, ctl: 0.5 }, fat: 3 }, r: '욕심을 조금 내려놓고 몸이 버티는 만큼만 했다.' }] }) },
  { id: 'roadmap', c: () => S.stage === 'pro' && S.phase === 0 && S.rows.filter(r => PRO.includes(r.lv)).length <= 2, big: 1, f: () => ({ title: '감독의 이도류 로드맵', text: `${S.coach || '감독'}이 종이 한 장을 내밀었다. 등판 날, 등판 다음 날, 지명타자로 나가는 날이 한 달 단위로 칸칸이 적혀 있다.\n"이대로만 가자. 몸은 구단이 책임진다."`, ch: [
    { t: '로드맵대로 간다', s: '피로↓ · 감독 신뢰↑ · 성장은 조금 덜함', fx: { fat: -8, coach: 3, xp: -1 }, r: '라커에 일정표를 붙였다. 언제 쉬는지 알고 나니 마음이 편하다.' },
    { t: '"더 할 수 있습니다" 하고 훈련을 늘린다', s: '컨택·구위 조금↑ · 피로↑ · 감독 신뢰 조금↓', fx: { stat: { con: 0.9, stf: 0.9 }, fat: 7, coach: -2 }, r: '감독이 한숨을 쉬었다. "아프면 바로 말해라."' }] }) },
  { id: 'staff', c: () => S.stage === 'pro' && S.phase === 0 && S.rel.fame >= 30, big: 1, f: () => ({ title: '이도류 전담 스태프', text: '구단이 이도류 전담 스태프를 한 명 붙여 주겠다고 한다. 예산상 한 명만 가능하다.', ch: [
    { t: '투구 전담 트레이너', s: '내구성↑ · 피로 회복 빨라짐 · 타격 분석은 혼자', fx: { dur: 2, fat: -6, stat: { stf: 0.6 } }, r: '등판 다음 날 회복 루틴을 트레이너가 다 짜 줬다.' },
    { t: '타격 전담 분석관', s: '선구안·컨택↑ · 투구 관리는 혼자', fx: { stat: { eye: 1.2, con: 0.8 }, fat: 2 }, r: '상대 투수별 영상이 매일 아침 휴대폰으로 온다.' }] }) },
  { id: 'tieAB', c: () => S.stage === 'pro' && S.phase > 0 && ME.ppos === 'SP' && !(S.twSolo && S.twSolo.y === S.y && S.twSolo.side) && !ME.inj, big: 1, f: () => ({ title: '7이닝 던진 날, 9회 동점 타석', text: '오늘 선발로 7이닝을 던지고 내려왔다. 9회 말 동점, 2사 2루. 원래라면 대타가 나갈 차례인데 덕아웃이 나를 쳐다본다.', ch: [
    { t: '직접 타석에 선다', s: '인기↑↑ · 감독 신뢰↑ · 피로↑', fx: { fame: 5, coach: 2, fat: 6 }, r: '어깨에 얼음을 떼고 헬멧을 썼다. 관중석이 먼저 일어났다.' },
    { t: '대타에게 맡긴다', s: '피로↓ · 팀 분위기 그대로', fx: { fat: -4, chem: 1 }, r: '"오늘은 마운드에서 할 만큼 했다." 덕아웃에서 대타를 응원했다.' }] }) }
);
