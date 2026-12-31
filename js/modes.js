/* v42 도전 모드(modes.js): 챕터 밖에서 하는 짧은 판. 궁수의 전설 2처럼 챕터를 깨면 하나씩 열리고 하루 횟수가 있다.
   seal 보스 봉인전(사용자 OK): 보스 하나와 2분. 준 피해가 점수. 보스 체력은 바닥나면 다시 차고(그동안 2단계로 사나워진다), 피해를 줄 때마다 카드를 고른다
   eel  심연의 장어: 탑을 먹는 보스(2026-12-24 오너 설계) → eel.js. 여기에는 열림 조건 · 결과 · 체력 막대만 */
'use strict';
const MODES = {
  seal: { name: '보스 봉인전', sub: '2분 동안 준 피해 = 점수', open: 2, tries: 2, time: 120, cardAt: [40, 80], cards: 2, tier: [100, 250, 500, 900] },   // tier = 보상 단계(보스 체력 대비 %)
  eel: { name: '심연의 장어', sub: '능력 셋을 골라 장어 잡기', open: 3, tries: 2, cards: 3 },   // v94 시작할 때 9장 중 cards장을 고르고 그 뒤로는 카드 없음(오너, eelpick.js)
};
const modeToday = () => new Date().toISOString().slice(0, 10);
const modeWeekId = (now = Date.now()) => Math.floor((Math.floor(now / 864e5) + 3) / 7);
function modeState(id) { const s = Meta.s; s.modes = s.modes || {}; const m = s.modes[id] || (s.modes[id] = { day: '', n: 0, best: 0 }); if (m.day !== modeToday()) { m.day = modeToday(); m.n = 0; } if (!m.wk || m.wk.id !== modeWeekId()) m.wk = { id: modeWeekId(), pts: 0, got: {} }; m.wk.got = m.wk.got || {}; return m; }
const modeWeekPct = (id, pts) => { const N = MODE_WEEK[id].need; for (let i = 0; i < N.length; i++) if (pts < N[i]) { const p = i ? N[i - 1] : 0; return (i + Math.max(0, pts - p) / (N[i] - p)) / N.length * 100; } return 100; };   /* 상자는 같은 간격, 막대는 문턱 사이를 비례로(2026-12-16 밤 검수: 점수 비례 배치는 1 · 2단계 상자가 왼쪽에 몰림) */
const modeWeekReady = id => { const w = modeState(id).wk, D = MODE_WEEK[id]; return D.need.filter((n, i) => w.pts >= n && !w.got[i]).length; };
function modeWeekClaim(id, i) { const m = modeState(id), D = MODE_WEEK[id]; if (!D || i < 0 || i >= D.need.length || m.wk.pts < D.need[i] || m.wk.got[i]) return null; m.wk.got[i] = 1; const r = Meta.giveReward(D.rw[i]); Meta.save(); return r; }
/* v43 디버그 패널의 '뱀장어 모드 열기'(window.__dbgMode.eel): 조건 없이 열리고 하루 횟수도 쓰지 않는다. 저장(깬 챕터 · 오늘 횟수)은 건드리지 않아 잠그면 원래 조건 그대로다 */
const modeDbg = id => !!(window.__dbgMode && window.__dbgMode[id]);
const modeOpen = id => Meta.clearedN() >= MODES[id].open || !!window.__modesOpen || modeDbg(id);
const modeLeft = id => modeDbg(id) ? MODES[id].tries : Math.max(0, MODES[id].tries - modeState(id).n);
const modeChapter = () => clamp(Meta.clearedN() - 1, 0, CHAPTERS - 1);   // 가장 최근에 깬 챕터의 세기로 한다
function startMode(id) {
  if (runPending) return true;
  if (!modeOpen(id)) return false;
  if (modeLeft(id) <= 0 && !window.__modesOpen) return false;
  if (id === 'fall') return startFall();   // v95 끝없는 낙하(endless.js)
  const c = modeChapter(); if (!modeDbg(id)) modeState(id).n++; Meta.save(); sfx.init(); UI.cover();
  if (id === 'seal') startRun({ chapter: c, wave: c * STAGES + STAGES, mode: 'seal', noIntro: true, startSound: true });   // 가장 최근에 깬 챕터의 보스(첫 실행에서 주마다 바뀌는 보스는 내 공격력에 비해 너무 약했다)
  else startRun({ chapter: c, wave: c * STAGES + 1, mode: 'eel', noIntro: true, startSound: true });
  return true;
}
/* 판을 지은 뒤(beginWave) 모드에 맞게 고친다 */
function modeBuild() {
  const g = game, p = g.p; g.banner = null; if (g.mode === 'fall') { fallBuild(); return; }
  g.enemies = []; g.jars = []; g.doors = []; g.hearts = []; g.xpNeed = 0; g.zone = null; g.torches = []; g.banner = null;   // 챕터 · 판 알림 띠는 띄우지 않는다
  if (g.mode === 'seal') {
    g.seal = { t: MODES.seal.time, dmg: 0, on: false, cards: 0, first: false, max: 0 };
    p.x = WORLD_W / 2; p.y = (g.arenaTop + 1) * TILE + 20; p.vy = 0;   // 바로 보스방으로
    g.cam = Math.max(0, g.levelH + TILE - view.worldH);
  } else if (g.mode === 'eel') {
    eelBuild();
  }
}
function modeCard(title, sub, boost = false) { const g = game, p = g.p; openCards(boost, { title, sub, after: () => { g.state = 'play'; p.inv = Math.max(p.inv, .8); input.clearAll(); input.blockUntil = performance.now() + 150; } }); }
/* 1프레임. tick 끝(카메라 뒤)에서 부른다 */
function modeTick(dt) {
  const g = game, p = g.p; if (g.state !== 'play') return;
  if (g.mode === 'fall') { fallTick(dt); return; }
  if (g.mode === 'seal') {
    const S = g.seal, b = g.boss; if (!b || !b.alive || b.state === 'intro') return;
    if (!S.first) { S.first = true; S.max = b.maxHp; modeCard('봉인전 시작!', '능력 하나를 고르고 싸우세요'); return; }
    S.on = true; S.t -= dt;
    // 보스 체력이 5% 아래로 내려가면 다시 채운다(준 피해는 계속 센다). 2단계(사나움)는 그대로 남는다
    const total = S.dmg + (b.maxHp - b.hp);
    if (S.cards < MODES.seal.cards && MODES.seal.time - S.t >= MODES.seal.cardAt[S.cards]) { S.cards++; modeCard('봉인이 흔들린다!', '능력 하나를 고르세요', true); return; }   // v91 준 피해마다(2분에 7번) → 40초마다(시작까지 3번)
    if (S.t <= 0) { S.t = 0; finishRun(false); }
    return;
  }
  if (g.mode !== 'eel') return;
  eelTick(dt);
}
/* 모드가 끝났을 때(finishRun에서): 점수 → 보상 → 결과 창 */
function modeFinish() {
  if (game.mode === 'fall') { fallFinish(); return; }
  const g = game, id = g.mode, m = modeState(id), s = Meta.s, ch = chapterOf(g.wave); g.state = 'result';
  const wkFrom = m.wk.pts;
  let score, win = false, line1, stats;
  if (id === 'seal') { const S = g.seal, b = g.boss, total = S.dmg + (b ? b.maxHp - Math.max(0, b.hp) : 0); score = S.max ? Math.round(total / S.max * 100) : 0; line1 = CUE_OLD ? '봉인전 끝' : S.t <= 0 ? '2분을 버텼다!' : g.p && g.p.hp <= 0 ? '쓰러졌다' : '봉인전 끝'; win = !CUE_OLD && (S.t <= 0 || score > (m.best || 0)); stats = [[score + '%', '점수'], [fmt(Math.round(total)), '준 피해'], [S.cards + (S.first ? 1 : 0) + '장', '고른 능력']]; }
  else { const E = g.eel; win = E.hp <= 0; score = win ? 100 : Math.min(99, Math.floor((1 - E.hp / E.maxHp) * 100)); line1 = win ? '장어를 쓰러뜨렸다!' : '장어에게 삼켜졌다'; stats = [[score + '%', '깎은 체력'], [Math.round(E.t) + '초', '버틴 시간'], [E.stomps + '번', '등 밟기']]; }
  m.wk.pts += score; const wkTo = m.wk.pts, wkStages = MODE_WEEK[id].need.map((n, i) => ({ n: i + 1, need: n })).filter(x => wkFrom < x.need && wkTo >= x.need).map(x => x.n);
  const k = 1 + ch * .35, ST = MODES.seal.tier, tier = id === 'seal' ? (score >= ST[3] ? 4 : score >= ST[2] ? 3 : score >= ST[1] ? 2 : score >= ST[0] ? 1 : 0) : (win ? 4 : score >= 66 ? 3 : score >= 33 ? 2 : score >= 10 ? 1 : 0);
  const gold = Math.round([60, 250, 500, 900, 1500][tier] * k), gem = [0, 8, 15, 25, 45][tier], best = score > (m.best || 0);
  s.gold += gold; s.gem += gem; if (best) m.best = score; Meta.save();
  UI.showModeResult({ id, title: line1, left: modeLeft(id), win: win || (id === 'seal' && tier >= 2), stats, gold, gem, best, bestScore: m.best, wkFrom, wkTo, wkStages });
}
/* 그리기(월드 좌표, 주인공보다 앞) */
function drawModeFront() {
  if (game.mode !== 'eel') return; drawEelFront();   // 씹는 머리 · 빔 · 돌먼지(eel.js)
  // v109 등을 한 번도 안 밟은 동안은 지나가는 등 위에 내려찍는 꺾쇠(밟는 것이 가장 큰 피해인 줄 알 방법이 없었다)
  const E = game.eel, P = !CUE_OLD && E && !E.stomps && !E.big && E.vis && E.vis.pts; if (P && P.length) { const q = P[Math.floor(P.length * .4)]; if (q && q.x > TILE + 30 && q.x < WORLD_W - TILE - 30) drawWeakMark(q.x, q.y - EEL.thick * .5, 0, 9); }
}
/* v91 '지금 밟아도 된다' 표시 = 이미 있는 그림만(그린 꺾쇠를 아래로 · 그린 반짝이가 머리 위를 돎). 장어 · 떠 있는 보스가 함께 쓴다. x · y = 밟을 자리(월드), left = 남은 초 */
function drawWeakMark(x, y, w, left, n = 1) {
  const s = view.s, im = IMG.fx2_btn_chev, sp = IMG.fx2_spark, t = game.t, blink = left < .5 && Math.floor(t * 14) % 2 ? .35 : 1;
  if (!w || !CUE_OLD && drawDizzy(x, y - 6, w, left)) ; else if (ok(sp)) { const cs = sp.naturalHeight; for (let i = 0; i < 3; i++) { const a = t * 4.2 + i * 2.094, D = 24 * s; ctx.globalAlpha = blink; ctx.drawImage(sp, 0, 0, cs, cs, wx(x + Math.cos(a) * w * .3) - D / 2, wy(y - 10 + Math.sin(a) * 5) - D / 2, D, D); } }
  if (ok(im)) for (let i = 0; i < n; i++) { const X = wx(x + (i - (n - 1) / 2) * 84), h = 33 * s, W2 = h * im.naturalWidth / im.naturalHeight; for (let q = 0; q < 2; q++) { const k = (t * 1.8 + q * .5) % 1; ctx.save(); ctx.globalAlpha = blink * Math.sin(Math.PI * k); ctx.translate(X, wy(y - 62 + k * 34)); ctx.rotate(Math.PI / 2); ctx.drawImage(im, -W2 / 2, -h / 2, W2, h); ctx.restore(); } }
  ctx.globalAlpha = 1;
}
/* v109 봉인전 위쪽 표시: 싸우는 곳 위에 글자를 얹지 않는다(예전엔 시간 · 피해 글이 맨 위 발판의 주인공을 덮고, 점수 단위가 셋이었다).
   가운데 = 남은 시간 · 오른쪽(파편 자리) = 점수 하나(보스 체력의 몇 %) · 체력 막대 아래 = 다음 보상까지 막대 + 선물 그림 */
const sealTotal = S => { const b = game.boss; return S.dmg + (b ? b.maxHp - Math.max(0, b.hp) : 0); };
function drawSealHud(top, s, W) {
  const g = game, S = g.seal, T_ = MODES.seal.tier, sc = S.max ? sealTotal(S) / S.max * 100 : 0, t = Math.ceil(S.t), low = S.t < 15 && S.on, n = T_.filter(v => sc >= v).length, lo = n ? T_[n - 1] : 0, hi = T_[Math.min(n, T_.length - 1)], k = n >= T_.length ? 1 : (sc - lo) / (hi - lo), pop = q => q === undefined ? 0 : Math.sin(Math.PI * clamp((g.t - q) / .45, 0, 1));
  if (S.tn !== undefined && n > S.tn) { S.tT = g.t; sfx.reward(); vibrate(20); } S.tn = n;
  const zt = low ? 1 + .16 * Math.max(0, Math.sin(S.t * Math.PI * 2)) : 1, zs = 1 + .5 * pop(S.fillT) + .3 * pop(S.tT), zb = pop(S.tT), left = 46 * s, gw = 118 * s * .84, xy = top + 20 * s, D = 21 * s * (1 + zb * .6), gf = IMG.hud_gift;
  ctx.font = `${17 * s * zt}px ${FONT}`; textOut(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, W * .6, top + 9 * s, low ? '#ff6a78' : '#ffffff', 3.2);
  ctx.font = `${20 * s * zs}px ${FONT}`; ctx.textAlign = 'right'; textOut(`${Math.round(sc)}%`, W - 14 * s, top + 9 * s, '#ffe27a', 3.6); ctx.textAlign = 'center';
  hudBar(left, xy - 1 * s, gw, 12 * s * (1 + zb * .5), k, 'gold'); if (ok(gf)) ctx.drawImage(gf, left + gw + 11 * s - D / 2, xy + 5 * s - D / 2, D, D * gf.naturalHeight / gf.naturalWidth);
}
/* HUD: 봉인전 = 남은 시간 · 피해, 장어 = 체력 막대 */
function drawModeHud() {
  const g = game, s = view.s, W = view.W, top = view.safeT + 8 * s; if (!g.mode || !g.p) return;
  if (g.mode === 'fall') { drawFallHud(); return; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (g.mode === 'seal' && !CUE_OLD) { if (g.seal) drawSealHud(top, s, W); }
  else if (g.mode === 'seal' && g.seal && g.seal.on) { const S = g.seal, b = g.boss, total = S.dmg + (b ? b.maxHp - Math.max(0, b.hp) : 0), t = Math.ceil(S.t), low = S.t < 15;
    ctx.font = `${17 * s}px ${FONT}`; textOut(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, W / 2, top + 62 * s, low && Math.sin(g.t * 10) > 0 ? '#ff6a78' : '#ffe9b0', 3.2);
    ctx.font = `${11.5 * s}px ${FONT}`; textOut(`준 피해 ${fmt(Math.round(total))} · 보스 체력의 ${S.max ? Math.round(total / S.max * 100) : 0}%`, W / 2, top + 80 * s, '#fff', 2.6); }
  if (g.mode === 'eel' && g.eel) { const E = g.eel, by = top + 34 * s, x0 = 14 * s, bw = W - 28 * s, k = clamp(E.hp / E.maxHp, 0, 1);
    ctx.font = `${12 * s}px ${FONT}`; textOut('심연의 장어', W / 2, by - 8 * s, '#ffd0dc', 2.8);
    if (ok(IMG.fx2_bar_frame)) { hudBar(x0, by - 1 * s, bw, 13 * s, k, 'red'); } else { ctx.fillStyle = 'rgba(10,8,20,.85)'; rr(x0, by, bw, 9 * s, 4 * s); ctx.fill(); const hg = ctx.createLinearGradient(x0, 0, x0 + bw, 0); hg.addColorStop(0, '#ff5a7a'); hg.addColorStop(1, '#c21c5a'); ctx.fillStyle = hg; rr(x0 + 1.5 * s, by + 1.5 * s, Math.max(0, (bw - 3 * s) * k), 6 * s, 3 * s); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.6)'; for (const q of [EEL.rageAt]) ctx.fillRect(x0 + bw * q, by, 1.5 * s, 9 * s); }
}
