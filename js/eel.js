/* v94 심연의 장어 = 탑을 먹는 보스(2026-12-24 오너 설계, 흐름서 09b_연출흐름서_장어.md M-36 ~ M-40).
   한 사이클 = 공격 4번(왔다갔다 · 옆에서 튀어나오기 · 빔 · 솟구치기 중 무작위) → 화면 아래에서 입을 벌리고 와구작와구작 씹기 → 탑이 3~4칸(바 한 층 = 1칸) 내려감 → 다시 공격.
   ★탑은 세계에서 그대로 있고 화면(g.cam)이 올라간다 → 화면에서는 탑 · 바 · 배경 · 바 위 주인공이 같이 내려온다. 바를 움직이지 않으므로 주인공이 바에서 떨어지거나 끼지 않는다.
   ★판을 지을 때 '다음 씹기에 몇 칸 내려갈지'를 미리 정해 그 층을 넓은 바닥층으로 깔아 둔다 → 씹기가 끝나면 늘 넓은 바닥이 제자리에 온다.
   공격하는 장어는 바 뒤(drawEelBack), 씹는 장어는 바 앞(drawEelFront). 그림 = assets/ui/eel(굽기 = _기획/GOD FALL/출시점검/장어_2026-12-24/bake.py) */
'use strict';
const EEL = {
  rows: 420, hpK: 2.5, line: .76, tier: 3, extend: 60, shift: 240,   // line = 바닥층이 놓이는 화면 높이 비율, tier = 한 칸(바 한 층)의 타일 수
  atkN: 4, gap: .5, sink: [3, 4], rageAt: .3, rageK: 1.5,
  thick: 80, len: 400, headL: 103,   // 뱀 몸 굵기 · 길이 · 머리 길이(목 이음매에서 주둥이 끝까지)
  stompN: 12, openK: 1.25,           // 등 밟기 한 번 = 최대 체력의 1/stompN, 벌린 입은 1.25배(보스와 같은 규칙)
  dmg: { bite: 37, body: 30, beam: 32 },
  swim: { warn: .75, back: .45, v: 540, amp: 13, wave: 46 },
  burst: { gone: .35, warn: .7, follow: .4, out: .14, hold: .42, back: .4, reach: 250, again: .5 },
  beam: { rise: .45, charge: .85, follow: .55, fire: 1, down: .35, w: 56, turn: 16 * Math.PI / 180 },
  leap: { warn: .8, follow: .45, v: 1420, R: 62 },
  chew: { warn: .9, rise: .45, bite: .44, drop: .2, gulp: .9 },
  dead: { lead: .45, scream: .7, slump: 1.35, up: 150, quiet: .45, clear: 1.15, slow: .35 },
};
/* 카드 후보: 이 싸움에서 효과가 있는 것만(측정 = tools/test/qa_v94_eel.py). 빠진 것 = 파편 · 하트 · 웨이브 · 불붙이기 · 여러 마리 전용, 사거리(이미 화면 끝까지), 지금 체력이 안 느는 암브로시아, 장어에 거의 안 닿는 수호 · 별자리 구슬(측정 +0~1%, 원소 구슬은 반지름이 커서 +19%), 동료가 이미 있어야 나오는 신수 조련 · 광폭, 신성 과부하(장어전에서는 신성 폭주가 드물어 고른 판 승률 32%로 꼴찌) */
const EEL_CARDS = new Set(['might', 'rapid1', 'seek1', 'mag', 'aegis', 'keen', 'hide', 'swift', 'pet_fire', 'pet_snake', 'pet_bolt',
  'twin', 'seek2', 'rapid', 'bounce', 'owl', 'pet_ice', 'pet_laser', 'triple', 'hawk', 'horn', 'strike', 'echo', 'heavy', 'ares', 'wings', 'giant',
  'fan5', 'seek3', 'bull', 'orbit3', 'storm', 'avatar', 'hydra', 'thanatos', 'atlas', 'kronos']);
const EEL_ART = ['big', 'head', 'body', 'dust', 'beam', 'rage'].map(n => loadImg('eel_' + n, `assets/ui/eel/${n}.webp`, true));
const EEL_BIG = { w: 460, h: 435, cols: 5, k: .924, rim: 78 }, EEL_HEAD = { w: 396, h: 392, k: .261, cy: 200 }, EEL_BODY = { w: 860, h: 168 }, EEL_DUST = { w: 228, h: 255, base: .86 };
const EEL_COL = ['#3a2035', '#7a3a5a', '#ffd0dc'], EEL_STONE = ['#7a4a40', '#c08a6a', '#f0d0a0'];
const eelLerp = (a, b, k) => a + (b - a) * k, eelOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const eelLine = () => game.cam + view.worldH * EEL.line + 14;   // 씹을 때 이빨 끝이 놓이는 높이(바닥층 바로 아래)
const eelProf = o => { const k = o / EEL.len; return o < 40 ? .95 + .05 * o / 40 : k < .55 ? 1 : 1 - (k - .55) / .45 * .86; };

/* ───── 판 짓기 ───── */
function eelBuild() {
  const g = game, p = g.p, rows = EEL.rows, F = rows - 12;
  lvl.rows = rows; lvl.grid = new Uint8Array(rows * COLS); lvl.hp = new Float32Array(rows * COLS); g.floorRow = F; g.levelH = (rows - 1) * TILE;
  g.isBossWave = false; g.boss = null; g.rest = null; g.portal = null; g.forks = null; g.arenaTop = 0; g.decor = [];
  for (let r = 0; r < rows; r++) { lvl.set(0, r, HARD); lvl.set(COLS - 1, r, HARD); }
  const base = BOSSES[g.biome.boss], hp = Math.round(DIFF.bossHp(chapterOf(g.wave) * STAGES + STAGES) * base.hpMul * EEL.hpK);
  g.eel = { isEel: true, def: { name: '심연의 장어', col: EEL_COL, frames: [] }, floorY: 1e9, alive: false, state: 'eel', x: WORLD_W / 2, y: 0, w: 70, h: 70, hp, maxHp: hp,
    t: 0, intro: 0, ready: false, A: null, wait: .6, atk: 0, last: '', cyc: 0, floor: F * TILE, plan: [], sinkFrom: 0, sinkTo: 0, sinkT: 1, sinkDur: EEL.chew.drop, wob: 0, wobA: 0, vis: null, big: null, parts: [], dust: [], flash: 0, stompT: 0, stomps: 0, bites: 0, seen: [], dead: null, rage: 0, rageT: 0, log: [] };
  g.eelTop = { c0: 4, r: F, n: 0, next: 0 }; eelPlats();
  p.x = WORLD_W / 2; p.y = F * TILE - p.h / 2 - 1; p.vx = p.vy = 0; p.onGround = true;
  g.cam = F * TILE - view.worldH * EEL.line;
}
/* 바 놓기(아래에서 위로). 한 층 = tier칸 위. T.next = 다음 넓은 바닥층까지 남은 층 수(= 그 씹기에 내려갈 칸 수 → E.plan) */
function eelPlats() {
  const T = game.eelTop, E = game.eel;
  while (T.r > 6) {
    if (T.next <= 0) {
      for (let c = 1; c < COLS - 1; c++) lvl.set(c, T.r, ONEWAY);
      T.next = EEL.sink[0] + Math.floor(Math.random() * (EEL.sink[1] - EEL.sink[0] + 1)); E.plan.push(T.next); T.free = true;
    } else {
      const w = Math.random() < .45 ? 3 : 2; T.c0 = T.free ? 1 + Math.floor(Math.random() * (COLS - 1 - w)) : clamp(T.c0 + Math.floor(Math.random() * 5) - 2, 1, COLS - 1 - w); T.free = false;
      for (let i = 0; i < w; i++) lvl.set(T.c0 + i, T.r, ONEWAY);
      if (Math.random() < .7) { const c2 = T.c0 + w / 2 < COLS / 2 ? T.c0 + w + 2 : T.c0 - 4; for (let i = 0; i < 2; i++) if (c2 + i > 0 && c2 + i < COLS - 1) lvl.set(c2 + i, T.r, ONEWAY); }   // 반대쪽 두 번째 바
    }
    T.r -= EEL.tier; T.n++; T.next--;
  }
}
/* 맨 위가 가까워지면 판 전체를 shift칸 아래로 옮기고 위에 새 바를 놓는다(공격과 공격 사이에만. 화면은 그대로) */
function eelExtend() {
  const g = game, E = g.eel, S = EEL.shift, rows = lvl.rows, old = lvl.grid, ng = new Uint8Array(rows * COLS), dy = S * TILE;
  for (let r = rows - 1; r >= S; r--) for (let c = 0; c < COLS; c++) ng[r * COLS + c] = old[(r - S) * COLS + c];
  lvl.grid = ng; for (let r = 0; r < S; r++) { lvl.set(0, r, HARD); lvl.set(COLS - 1, r, HARD); }
  g.eelTop.r += S; eelPlats(); g.p.y += dy; E.floor += dy; g.cam += dy; E.cam = g.cam; E.bgOff = (E.bgOff || 0) - dy; g.floorRow += S;
  for (const o of E.dust) o.y += dy;
  for (const k of ['bullets', 'ebul', 'enemies', 'fx', 'popups', 'shards', 'hearts', 'cfx', 'haz', 'decals']) for (const o of g[k] || []) for (const q of ['y', 'baseY', 'y0', 'y1', 'y2', 'py']) if (typeof o[q] === 'number') o[q] += dy;
  if (g.petS) { for (const q of g.petS.pos || []) if (q) q.y += dy; for (const q of g.petS.shots || []) q.y += dy; }
  g.eelExt = (g.eelExt || 0) + 1;
}
/* 장어 그림을 끝내 못 받았으면 시작하지 않고 오늘 횟수를 돌려준다(startRun) */
function eelNoArt() { const m = modeState('eel'); if (!modeDbg('eel')) m.n = Math.max(0, m.n - 1); Meta.save(); UI.backToLobby(); UI.toast('장어 그림을 못 받았어요. 게임을 다시 열어 주세요'); }
/* 시작 능력: 9장을 한 화면에 펼쳐 3장을 고른다(eelpick.js). 끝나면 '탄 길이 증가!' 알림과 함께 싸움 시작. 그 뒤로 이 판에는 카드가 없다 */
function eelCardPick() {
  const g = game, E = g.eel, list = eelDeal(); E.seen = list.map(c => c.id);
  openEelPick(list, got => {
    if (g.eel !== E) return; for (const c of got) applyCard(c);
    g.state = 'play'; input.clearAll(); input.blockUntil = performance.now() + 150; E.ready = true; E.ban = true; g.popups = []; g.fx = [];
  });
}

/* ───── 이펙트: 돌먼지(그린 8장) · 돌 조각 ───── */
function eelDust(x, y, w, o = {}) { const E = game.eel; if (E.dust.length > 26) E.dust.shift(); E.dust.push({ x, y, w, t: -(o.wait || 0), life: o.life || .55, vx: o.vx || 0, vy: o.vy || 0, a: o.a || 0, f: Math.random() < .5 ? -1 : 1, back: o.back ? 1 : o.mid ? 2 : 0, k0: o.k0 || 0 }); }
/* 돌 조각: 그 챕터의 부서진 돌 그림에서 한 조각 */
function eelStone(x, y, vx, vy, size = 9) {
  const g = game, name = g.biome.id + '_t_break2', im = IMG[name]; if (!ok(im) || g.fx.length > 190) return;
  const sw = im.naturalWidth / 3, sh = im.naturalHeight / 3, s = size * (.7 + Math.random() * .9);
  g.fx.push({ type: 'bit', name, sx: Math.floor(Math.random() * 3) * sw, sy: Math.floor(Math.random() * 3) * sh, sw, sh, x, y, vx, vy, g: 900, drag: .6, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, w: s, h: s, t: 0, life: .7 + Math.random() * .4 });
}
/* 화면 옆 가장자리 돌먼지(dir = 안쪽으로 가는 방향) */
function eelEdgeDust(dir, y, w, k0 = 0) { const x = dir > 0 ? TILE : WORLD_W - TILE; eelDust(x, y, w, { a: dir * Math.PI / 2, k0 }); for (let i = 0; i < 2; i++) eelStone(x + dir * 8, y + (Math.random() - .5) * 40, dir * (90 + Math.random() * 160), -60 - Math.random() * 140); }
function eelCrush(c, r) { const x = (c + .5) * TILE, y = r * TILE + 6; lvl.set(c, r, EMPTY); for (let i = 0; i < 2; i++) eelStone(x + (Math.random() - .5) * TILE, y, (Math.random() - .5) * 260, -140 - Math.random() * 260, 12);
  const name = game.biome.id + '_o_ledge_m', im = IMG[name]; if (ok(im)) for (let i = 0; i < 2; i++) game.fx.push({ type: 'bit', name, sx: i * im.naturalWidth / 2, sy: 0, sw: im.naturalWidth / 2, sh: Math.min(40, im.naturalHeight), x: x + (i - .5) * 20, y: y - 4, vx: (x - WORLD_W / 2) * .9 + (i - .5) * 120, vy: -300 - Math.random() * 220, g: 900, drag: .5, rot: 0, vr: (i ? 1 : -1) * (5 + Math.random() * 9), w: 22, h: 14, t: 0, life: .8 }); }

/* ───── 뱀 몸: 목 이음매에서 뒤로 가며 (x, y, 각도)를 채운다. flip = 등이 위로 오게 뒤집기 ───── */
function eelPose(back, flip, mouth) {
  const E = game.eel, pts = []; for (let o = 0; o <= EEL.len; o += 8) { const q = back(o); q.o = o; pts.push(q); }
  E.vis = { pts, flip, mouth: clamp(mouth, 0, 1) }; eelParts();
}
function eelParts() {
  const E = game.eel, V = E.vis, h = V.pts[0], ca = Math.cos(h.a), sa = Math.sin(h.a), P = E.parts = [];
  P.push({ x: h.x + ca * 68, y: h.y + sa * 68, r: 29, c: ca, head: 1 }, { x: h.x + ca * 28, y: h.y + sa * 28, r: 36, c: ca, head: 1 });
  for (let i = 2; i < V.pts.length; i += 3) { const q = V.pts[i]; P.push({ x: q.x, y: q.y, r: EEL.thick * .44 * eelProf(q.o), c: Math.cos(q.a) }); }
}
const eelOn = q => { const g = game; return q.x > TILE - q.r * .6 && q.x < WORLD_W - TILE + q.r * .6 && q.y > g.cam - q.r && q.y < g.cam + view.worldH + q.r * .4; };
/* 큰 머리(씹는 중)의 맞는 자리: 이빨 줄 아래 전부. 가운데가 낮은 활 모양 */
const eelRim = x => eelLine() + (game.eel.big ? game.eel.big.dy : 0) + 34 * Math.max(0, 1 - Math.pow((x - WORLD_W / 2) / 120, 2));
/* (x, y)에서 pad 안에 닿는 장어 부분 */
function eelAt(x, y, pad = 0) {
  const E = game.eel; if (!E || E.dead) return null;
  if (E.big) return E.big.hit && y > eelRim(x) - pad && Math.abs(x - WORLD_W / 2) < 176 ? E.big : null;
  if (E.vis) for (const q of E.parts) if (eelOn(q) && Math.hypot(q.x - x, q.y - y) < q.r + pad) return q;
  return null;
}
/* 카드(유도 · 동료 · 벼락 · 구슬)가 노리는 점: (x, y)에서 가장 가까운 보이는 부분 */
function eelNear(x, y) {
  const E = game.eel; if (E.big) return { x: clamp(x, WORLD_W / 2 - 90, WORLD_W / 2 + 90), y: eelLine() + E.big.dy + 44, r: 30 };
  let b = null, bd = 1e9; for (const q of E.parts) if (eelOn(q)) { const d = Math.hypot(q.x - x, q.y - y) - q.r; if (d < bd) { bd = d; b = q; } }
  return b || { x: E.x, y: E.y, r: 30 };
}
/* 피해. raw = 밟기 · 들이받기(정해진 몫) */
function eelHit(dmg, crit, x, y, raw) {
  const g = game, E = g.eel; if (!E || E.dead || E.hp <= 0) return;
  const open = !raw && (E.big ? E.big.f < 6 : E.vis && E.vis.mouth < .4), d = Math.max(1, raw ? Math.round(dmg) : Math.round(dmg * (1 + (g.st.bossPct || 0) + ((E.markU || 0) > g.t ? g.st.mark || 0 : 0)) * (open ? EEL.openK : 1)));
  E.hp -= d; E.flash = 1; E.hitN = (E.hitN || 0) + 1; dmgNum(x, y - 6, d, !!(crit || raw), E);
  g.fx.push({ type: 'hit', x, y, r: crit ? 18 : 12, t: 0, life: .1, rot: Math.random() * 3 }); if (E.hitN % 2 === 0) chunks(x, y, 2, EEL_COL, 180, 3.2);
  g.shake = Math.max(g.shake, crit ? 3 : 1.6); sfx.hit(); if (E.hitN % 3 === 0) sfx.bossHit();
  if (E.hp <= 0) eelDie();
  else if (!E.rage && E.hp < E.maxHp * EEL.rageAt) { E.rage = 1; E.rageT = 0; sfx.roar(); g.shake = Math.max(g.shake, 10); vibrate(60); cueText(WORLD_W / 2, g.cam + view.safeT / view.s + 92, '장어가 사나워졌다!', '#ffd24a', 2); /* 체력 막대 바로 아래(가운데는 예고 띠 · 주인공을 가림) */ }
}
/* 내 탄: 지나온 길로 본다(빠른 탄이 건너뛰지 않게). 맞았으면 E를 돌려준다(updateBullets) */
function eelBullet(b) {
  const E = game.eel; if (!E || E.dead || b.hits.includes(E)) return null;
  for (let i = 0; i < 4; i++) { const k = i / 3, x = eelLerp(b.px, b.x, k), y = eelLerp(b.py, b.y, k); if (eelAt(x, y, b.r)) { eelHit(b.dmg, b.crit, x, y); return E; } }
  return null;
}

/* ───── 공격 4가지 + 씹기. start로 상태를 만들고 tick이 true를 돌려주면 끝 ───── */
const eelLane = y => clamp(y, game.cam + 112, game.eel.floor - EEL.thick * .5);
const EEL_ATK = {
  swim: {   // 왔다갔다: 한쪽에서 들어와 물결치며 가로질러 나가고, 반대쪽에서 다시
    start() { const p = game.p; return { dir: p.x < WORLD_W / 2 ? 1 : -1, y: eelLane(p.y), pass: 0, t: 0, warn: EEL.swim.warn }; },
    tick(A, dt) {
      const E = game.eel, S = EEL.swim; A.t += dt;
      if (A.t < A.warn) {
        if (A.t < A.warn * .5) A.y = eelLane(game.p.y);
        E.vis = null; E.sign = { k: 'row', y: A.y, dir: A.dir, h: EEL.thick, t: A.t, q: A.t / A.warn };
        if (A.t > A.warn - .3 && !A.d) { A.d = 1; eelEdgeDust(A.dir, A.y, 120, .4); sfx.rumble(); } return false;
      }
      if (!A.go) { A.go = 1; sfx.roar(); game.shake = Math.max(game.shake, 7); eelEdgeDust(A.dir, A.y, 170); }
      E.sign = null; const x0 = A.dir > 0 ? TILE : WORLD_W - TILE, D = -EEL.headL + 50 + (A.t - A.warn) * S.v, wide = WORLD_W - 2 * TILE;
      eelPose(o => { const d = D - o, k = d / S.wave; return { x: x0 + A.dir * d, y: A.y + Math.sin(k) * S.amp, a: Math.atan2(Math.cos(k) * S.amp / S.wave, A.dir) }; }, A.dir < 0, .15 + .85 * Math.abs(Math.sin(A.t * 5)));
      if (!A.out && D > wide) { A.out = 1; eelEdgeDust(-A.dir, A.y, 120); }
      if (D < wide + EEL.len + 10) return false;
      E.vis = null; if (A.pass++) return true;
      A.dir *= -1; A.t = 0; A.warn = S.back; A.go = A.d = A.out = 0; A.y = eelLane(game.p.y); return false;
    },
  },
  burst: {   // 사라졌다가 옆에서 튀어나와 콱 문다. 반대쪽에서 한 번 더
    start() { return { dir: Math.random() < .5 ? 1 : -1, y: eelLane(game.p.y), n: 0, t: -EEL.burst.gone, warn: EEL.burst.warn, dt: 0 }; },
    tick(A, dt) {
      const g = game, E = g.eel, S = EEL.burst; A.t += dt; if (A.t < 0) { E.vis = null; return false; }
      if (A.t < A.warn) {
        if (A.t < A.warn - .3) A.y += (eelLane(g.p.y) - A.y) * Math.min(1, dt * 14);
        E.vis = null; E.sign = { k: 'edge', y: A.y, dir: A.dir, h: 76, len: S.reach + 20, t: A.t, q: A.t / A.warn };
        if ((A.dt -= dt) <= 0) { A.dt = .26; eelEdgeDust(A.dir, A.y, 80 + 50 * A.t, .4); sfx.brk(); } return false;
      }
      E.sign = null; const t = A.t - A.warn, x0 = A.dir > 0 ? TILE : WORLD_W - TILE;
      if (!A.go) { A.go = 1; sfx.boom(); g.shake = Math.max(g.shake, 9); vibrate(30); eelEdgeDust(A.dir, A.y, 150); }
      if (!A.snap && t >= S.out) { A.snap = 1; sfx.bossHit(); sfx.brk(); g.shake = Math.max(g.shake, 7); const mx = x0 + A.dir * (S.reach - 22); chunks(mx, A.y, 8, EEL_STONE, 260, 3.8); g.fx.push({ type: 'hit', x: mx, y: A.y + 6, r: 19, t: 0, life: .1, rot: 0 }); eelDust(mx + A.dir * 14, A.y + 34, 92, { k0: .16, life: .4 }); }
      const k = t < S.out ? 1 - Math.pow(1 - t / S.out, 2) : t < S.out + S.hold ? 1 + Math.sin((t - S.out) * 34) * .012 : 1 - Math.pow((t - S.out - S.hold) / S.back, 2), D = -EEL.headL - 8 + (S.reach + 8) * k;
      eelPose(o => { const d = D - o; return { x: x0 + A.dir * d, y: A.y + Math.sin(d / 60 + A.t * 6) * 3, a: A.dir > 0 ? 0 : Math.PI }; }, A.dir < 0, t < S.out ? 0 : (t - S.out) / .06);
      if (t < S.out + S.hold + S.back) return false;
      E.vis = null; if (A.n++) return true;
      A.dir *= -1; A.t = 0; A.warn = S.again; A.go = A.snap = 0; A.dt = 0; return false;
    },
  },
  beam: {   // 아래 구석에서 고개를 내밀고 조준 → 굵은 빔이 주인공 쪽으로 천천히 돈다
    start() { return { dir: game.p.x < WORLD_W / 2 ? -1 : 1, t: 0, a: -1.2 }; },
    tick(A, dt) {
      const g = game, E = g.eel, p = g.p, S = EEL.beam; A.t += dt; const t = A.t, r1 = S.rise, c1 = r1 + S.charge, f1 = c1 + S.fire, d1 = f1 + S.down;
      const jx = A.dir > 0 ? TILE + 44 : WORLD_W - TILE - 44, up = E.floor - 78, low = E.floor + 190, jy = t < r1 ? eelLerp(low, up, eelOut(t / r1)) : t < f1 ? up + Math.sin(t * 5) * 3 : eelLerp(up, low, Math.pow((t - f1) / S.down, 2));
      const lim = clamp(Math.atan2(p.y - jy, (p.x - jx) * A.dir), -1.45, .35);   // A.a = 바라보는 쪽을 오른쪽으로 놓고 본 각도
      if (t < r1 + S.follow) A.a += (lim - A.a) * Math.min(1, dt * 9); else if (t > c1 && t < f1) A.a += clamp(lim - A.a, -S.turn * dt, S.turn * dt);
      if (!A.go) { A.go = 1; sfx.rumble(); eelDust(jx, E.floor, 170); g.shake = Math.max(g.shake, 6); }
      const rec = t > c1 && t < f1 ? 5 : 0, sk = t > r1 && t < c1 ? (t - r1) / S.charge * 2 : 0, pts = [];
      // 몸: 머리 각도에서 뒤로 가며 '아래에서 위로' 선 목으로 둥글게 이어진다(오른쪽을 보는 것으로 계산하고 왼쪽이면 좌우를 뒤집는다)
      { let x = -Math.cos(A.a) * rec + (Math.random() - .5) * sk, y = -Math.sin(A.a) * rec, a = A.a; for (let o = 0; o <= EEL.len; o += 8) { pts.push({ x: jx + A.dir * x, y: jy + y, a: A.dir > 0 ? a : Math.PI - a }); a += clamp(-Math.PI / 2 - a, -8 / 80, 8 / 80); x -= Math.cos(a) * 8; y -= Math.sin(a) * 8; } }
      eelPose(o => pts[o / 8], A.dir < 0, t < r1 ? 1 : t < c1 ? 1 - (t - r1) / .25 : t < f1 ? 0 : (t - f1) / .1);
      const ha = A.dir > 0 ? A.a : Math.PI - A.a, ca = Math.cos(ha), sa = Math.sin(ha), mx = jx + ca * 62, my = jy + sa * 62; E.sign = null; E.ray = null;
      if (t > r1 && t < c1) { E.sign = { k: 'ray', x: mx, y: my, a: ha, t: t - r1, q: (t - r1) / S.charge }; if (!A.ch) { A.ch = 1; sfx.trapArm && sfx.trapArm(); } }
      if (t >= c1 && t < f1) {
        if (!A.f) { A.f = 1; sfx.bigBoom(); sfx.zap(); g.shake = Math.max(g.shake, 12); vibrate(60); } g.shake = Math.max(g.shake, 4);
        E.ray = { x: mx, y: my, a: ha, t: t - c1, k: Math.max(0, Math.min(1 + .45 * Math.max(0, 1 - (t - c1) / .12), (f1 - t) / .12)) };
        const dx = p.x - mx, dy = p.y - my, fw = dx * ca + dy * sa, sd = Math.abs(dx * sa - dy * ca);
        if (fw > 0 && sd < S.w * .4 + p.w * .3 && p.inv <= 0 && !g.god && !A.hurt) { A.hurt = 1; refill(p);   // 빔 한 번에 한 번만 다친다
          hurt(mx, Math.round(EEL.dmg.beam * DIFF.dmg(g.wave))); if (g.state === 'dying') return true; }
      }
      if (t >= f1 && !A.sm) { A.sm = 1; puff(mx, my, 7, 18, 10); chunks(mx, my, 6, ['#ff5a7a', '#ffd0dc', '#7a1a3a'], 160, 3); }
      if (t < d1) return false; E.vis = null; return true;
    },
  },
  leap: {   // 아래에서 위로 확 튀어올라 화면 위에서 몸을 꺾어 옆 줄로 떨어진다
    start() { return { x: clamp(game.p.x, TILE + 46, WORLD_W - TILE - 46), t: 0, dt: 0 }; },
    tick(A, dt) {
      const g = game, E = g.eel, S = EEL.leap; A.t += dt;
      if (A.t < S.warn) {
        if (A.t < S.follow) A.x += (clamp(g.p.x, TILE + 46, WORLD_W - TILE - 46) - A.x) * Math.min(1, dt * 14);
        E.vis = null; E.sign = { k: 'col', x: A.x, x2: A.x + (A.x < WORLD_W / 2 ? 2 : -2) * S.R, w: EEL.thick, t: A.t, q: A.t / S.warn };
        if ((A.dt -= dt) <= 0) { A.dt = .2; eelDust(A.x, E.floor, 70 + 90 * A.t / S.warn, { back: true, k0: .38 }); sfx.brk(); g.shake = Math.max(g.shake, 2 + 3 * A.t); } return false;
      }
      if (!A.go) {
        A.go = 1; A.side = A.x < WORLD_W / 2 ? 1 : -1; A.y0 = g.cam + view.worldH + 30; A.y1 = g.cam + 96 + S.R; sfx.roar(); sfx.bigBoom(); g.shake = Math.max(g.shake, 12); vibrate(50); eelDust(A.x, E.floor, 230);
        for (let i = 0; i < 8; i++) eelStone(A.x + (Math.random() - .5) * 50, E.floor, (Math.random() - .5) * 320, -260 - Math.random() * 260, 11);
      }
      E.sign = null; const D = (A.t - S.warn) * S.v, L1 = A.y0 - A.y1, L2 = Math.PI * S.R, cx = A.x + A.side * S.R, x2 = A.x + A.side * S.R * 2;
      eelPose(o => {
        const d = D - o; if (d < L1) return { x: A.x, y: A.y0 - d, a: -Math.PI / 2 };
        if (d < L1 + L2) { const q = (d - L1) / S.R; return { x: cx - A.side * Math.cos(q) * S.R, y: A.y1 - Math.sin(q) * S.R, a: -Math.PI / 2 + A.side * q }; }
        return { x: x2, y: A.y1 + d - L1 - L2, a: -Math.PI / 2 + A.side * Math.PI };
      }, A.side < 0, D < L1 + L2 * .5 ? 0 : (D - L1 - L2 * .5) / 120);
      if (!A.in && D > L1 + L2 + E.floor - A.y1 - EEL.headL) { A.in = 1; eelDust(x2, E.floor, 210); sfx.boom(); g.shake = Math.max(g.shake, 9); for (let i = 0; i < 6; i++) eelStone(x2 + (Math.random() - .5) * 50, E.floor, (Math.random() - .5) * 300, -200 - Math.random() * 200, 10); }
      if (D < L1 * 2 + L2 + EEL.len) return false; E.vis = null; return true;
    },
  },
  chew: {   // 와구작와구작: 한 입에 반 칸씩 탑이 내려간다
    start() { const E = game.eel, n = E.plan.shift(); return { t: 0, n, bites: n * 2, i: -1, y0: E.floor, step: EEL.tier * TILE / 2, dt: 0 }; },
    tick(A, dt) {
      const g = game, E = g.eel, S = EEL.chew; A.t += dt; let t = A.t;
      if (t < S.warn) {
        const q = t / S.warn; E.sign = { k: 'floor', t, q }; g.shake = Math.max(g.shake, 1 + 3 * q); E.wob = Math.sin(t * 60) * 1.6 * q; if (!A.w) { A.w = 1; sfx.rumble(); }
        if ((A.dt -= dt) <= 0) { A.dt = .17; eelDust(TILE + 30 + Math.random() * (WORLD_W - 2 * TILE - 60), E.floor + 8, 70 + 50 * q, { k0: .38 }); } return false;
      }
      E.sign = null; t -= S.warn;
      if (!A.up) { A.up = 1; sfx.roar(); vibrate(40); g.shake = Math.max(g.shake, 9); [[110, 210, 0, 0], [250, 250, .07, .1], [360, 170, .02, .22]].forEach(([x, w, wait, k0]) => eelDust(x, E.floor + 14, w, { wait, k0 })); }
      if (t < S.rise) { const q = eelOut(t / S.rise); E.big = { f: t < S.rise * .4 ? 6 : t < S.rise * .7 ? 3 : 0, dy: (1 - q) * 300, hit: q > .6 }; E.wob = Math.sin(t * 60) * 2; return false; }
      t -= S.rise; const all = A.bites * S.bite;
      if (t < all) {
        const i = Math.floor(t / S.bite), u = t / S.bite - i;
        E.big = { f: u < .16 ? 0 : u < .3 ? 1 : u < .4 ? 2 : u < .48 ? 3 : u < .54 ? 4 : u < .6 ? 5 : u < .74 ? 6 : u < .88 ? 7 : u < .95 ? 8 : 5, dy: u > .6 && u < .8 ? 5 * (1 - (u - .6) / .2) : 0, hit: true, sx: u > .6 && u < .74 ? 1.03 : 1 };
        if (u >= .6 && A.i < i) { A.i = i; E.bites++; eelBite(A, i); }
        return false;
      }
      t -= all; const q = t / S.gulp;
      if (q < 1) { E.big = { f: 7, dy: q < .55 ? -16 * Math.abs(Math.sin(q / .55 * Math.PI * 2)) : 380 * Math.pow((q - .55) / .45, 2), hit: q < .6, sx: q < .55 ? 1 + .13 * Math.abs(Math.sin(q / .55 * Math.PI * 2)) : 1 }; if (!A.g && q > .13) { A.g = 1; sfx.land(); } return false; }
      E.big = null; E.cyc++; return true;
    },
  },
};
/* 한 입: 다무는 프레임에 탑이 반 칸 뚝 */
function eelBite(A, i) {
  const g = game, E = g.eel; E.floor = A.y0 - A.step * (i + 1); E.sinkFrom = g.cam; E.sinkTo = E.floor - view.worldH * EEL.line; E.sinkT = 0; E.sinkDur = EEL.chew.drop; E.wobA = 5;
  sfx.brk(); sfx.bossHit(); if (i % 2 === 0) sfx.boom(); g.shake = Math.max(g.shake, 8); vibrate(28);
  const L = eelLine(), s = i % 2 ? 1 : -1;
  eelDust(WORLD_W / 2 + s * 52, L + 6, 250, { mid: true }); eelDust(WORLD_W / 2 - s * 100, L + 12, 200, { mid: true, wait: .05 }); eelDust(WORLD_W / 2 + s * 128, L + 34, 130, { wait: .03 });   // 큰 구름은 머리 뒤에서 솟고 앞에는 옆에만 → 씹는 이빨이 보이게
  for (const d of [-1, 1]) eelDust(WORLD_W / 2 + d * 146, L - 10, 150, { vx: d * 26, vy: -70, wait: .1, life: .75, k0: .15 });   // 돌바람: 양옆을 타고 위로
  for (let k = 0; k < 9; k++) eelStone(WORLD_W / 2 + (Math.random() - .5) * 230, L - 6, (Math.random() - .5) * 460, -200 - Math.random() * 330, 12);
  for (let k = 0; k < 4; k++) eelStone(TILE + Math.random() * (WORLD_W - 2 * TILE), g.cam - 6, (Math.random() - .5) * 40, 60 + Math.random() * 160, 7);   // 위에서 떨어지는 부스러기
}

/* ───── 1프레임(modeTick에서) ───── */
function eelTick(dt) {
  const g = game, E = g.eel, p = g.p; if (E.cam !== undefined) g.cam = E.cam;   // 판의 보통 카메라(주인공 따라가기)가 이번 틱에 건드린 값을 되돌린다 → 다무는 순간 화면이 튀지 않게
  if (E.ready) E.t += dt; E.flash = Math.max(0, E.flash - dt * 7); E.stompT = Math.max(0, E.stompT - dt); if (E.buttT > 0) E.buttT -= dt;
  for (const q of E.dust) { q.t += dt; if (q.t > 0) { q.x += q.vx * dt; q.y += q.vy * dt; } } E.dust = E.dust.filter(q => q.t < q.life);
  if (E.dead) { eelDeadTick(dt); eelCam(dt); return; }
  if (!E.ready) { eelCam(dt); E.intro += dt; if (E.intro > .35 && !E.picking) { E.picking = true; eelCardPick(); } return; }
  if (E.ban) { if (g.banner) { eelCam(dt); return; } E.ban = false; E.buffT = .3; E.wait = 1.75; if (CUE_OLD) g.banner = { t: 0, life: 1.7, a: '심연의 장어 동안', b: '탄 길이 증가!', gold: true }; }   // 마지막 카드가 전설이면 '전설 능력' 띠가 끝난 뒤에
  if (E.buffT > 0) { E.buffT -= dt; if (E.buffT <= 0) { g.fx.push({ type: 'pillar', x: p.x, y: p.y, w: 40, col: '#ffc23a', t: 0, life: .7 }, { type: 'ring', x: p.x, y: p.y - 8, r: 96, col: 'rgba(255,226,120,.95)', t: 0, life: .45 }); sfx.reward(); reachCue(); } }
  if (E.rage) E.rageT += dt;
  const et = dt * (has('kronos') ? .6 : 1) * (E.rage ? EEL.rageK : 1);   // 30% 미만 = 모든 동작 1.5배
  if (!E.A) {
    E.sign = E.ray = E.vis = E.big = null; if (E.floor < EEL.extend * TILE) eelExtend(); E.wait -= et;
    if (E.wait <= 0) {
      let k = 'chew'; if (E.atk < EEL.atkN) { const L = ['swim', 'burst', 'beam', 'leap'].filter(q => q !== E.last); k = L[Math.floor(Math.random() * L.length)]; E.atk++; E.last = k; } else E.atk = 0;
      E.A = EEL_ATK[k].start(); E.A.k = k; E.log.push(k);
    }
  }
  if (E.A) { if (EEL_ATK[E.A.k].tick(E.A, et)) { E.A = null; E.wait = EEL.gap; E.sign = E.ray = E.vis = E.big = null; } if (g.state === 'dying') return; }
  if (E.vis) { E.alive = E.parts.some(eelOn); const n = eelNear(p.x, p.y); E.x = n.x; E.y = n.y + 35; } else { E.alive = !!(E.big && E.big.hit); if (E.big) { E.x = WORLD_W / 2; E.y = eelLine() + 80; } }
  eelCam(dt); eelTouch();
}
/* 화면 = 탑이 내려온 만큼. 다무는 순간 빠르고 끝은 부드럽게. 이빨 아래로 내려온 바는 부서진다 */
function eelCam(dt) {
  const g = game, E = g.eel; if (E.sinkT < 1) { E.sinkT = Math.min(1, E.sinkT + dt / E.sinkDur); g.cam = eelLerp(E.sinkFrom, E.sinkTo, eelOut(E.sinkT)); } else g.cam = E.floor - view.worldH * EEL.line; E.cam = g.cam;
  E.wobA = Math.max(0, E.wobA - dt * 13); if (E.wobA > 0) E.wob = Math.sin(g.t * 74) * E.wobA; else if (!(E.A && E.A.k === 'chew' && E.A.i < 0)) E.wob = 0;
  const r0 = Math.ceil((eelLine() - 4) / TILE); for (let r = r0; r < Math.min(lvl.rows, r0 + 10); r++) for (let c = 1; c < COLS - 1; c++) if (lvl.at(c, r)) eelCrush(c, r);
}
/* 주인공과 닿음: 위에서 등 · 머리를 밟으면 튀어 오르고, 뿔이 있으면 아래에서 들이받고, 그 밖에는 다친다 */
function eelTouch() {
  const g = game, E = g.eel, p = g.p, feet = p.y + p.h / 2, L = eelLine();
  if (feet > L + 8) {   // 이빨 줄 아래 = 입. 씹는 중이 아니면(틈으로 떨어짐) 다치지 않고 위로 밀려 올라온다
    if (E.big && E.big.hit && p.inv <= 0 && !g.god) { hurt(p.x, Math.round(EEL.dmg.bite * DIFF.dmg(g.wave))); if (g.state === 'dying') return; g.shake = Math.max(g.shake, 14); }
    refill(p); p.vy = -790; p.y = Math.min(p.y, L + 8 - p.h / 2); p.inv = Math.max(p.inv, .5); p.jumpState = true; gust(p.x, p.y + p.h / 2, 40); E.pit = (E.pit || 0) + 1; return;
  }
  if (E.big || !E.vis) return;
  for (const q of E.parts) {
    if (!eelOn(q) || Math.hypot(q.x - p.x, q.y - p.y) > q.r + 13) continue;
    if (p.onGround && feet < q.y) continue;   // 바에 서 있는데 바 아래(뒤)로 지나가는 몸 = 안전
    if (Math.abs(q.c) > .55 && !p.onGround && p.vy > -60 && feet < q.y + 4) { eelStomp(q); return; }
    if (famLv('butt') >= 2 && p.vy < -40 && p.y > q.y) { eelButt(); return; }   // 뿔 · 황소: 위에 있는 장어도 아래에서 친다
    if (p.inv <= 0 && !g.god && !(E.stompT > 0) && !(E.buttT > 0)) { refill(p); hurt(q.x, Math.round((q.head ? EEL.dmg.bite : EEL.dmg.body) * DIFF.dmg(g.wave))); return; }
  }
}
function eelStomp(q) {
  const g = game, E = g.eel, p = g.p; p.y = Math.min(p.y, q.y - q.r - p.h / 2 + 8);
  if (E.stompT <= 0) { E.stomps++; addCombo(); eelHit(Math.ceil(E.maxHp / EEL.stompN * (1 + .25 * famLv('titan'))), false, p.x + (p.x > WORLD_W / 2 ? -30 : 30), q.y - q.r - 24, true); g.hitStop = Math.max(g.hitStop, 4 / 60); }
  E.stompT = .22; p.stT = STOMP_FIX.near; refill(p); p.jumpState = true; p.vy = (input.jumpHeld || input.keys.j ? -T.stompHoldV : -T.stompV) * (1 + (g.st.stompBounce || 0)); p.squash = -.3; p.spin = 1; p.inv = Math.max(p.inv, .5);
  g.fx.push({ type: 'ring', x: p.x, y: q.y - q.r, r: 74, col: 'rgba(255,214,120,.95)', t: 0, life: .28 }, { type: 'hit', x: p.x, y: q.y - q.r + 4, r: 24, t: 0, life: .12, rot: 0 });
  chunks(p.x, q.y - q.r, 7, EEL_COL, 260, 3.6); feathers(p.x, p.y + 6, 3, 110); g.kick = 5; g.shake = Math.max(g.shake, 8); sfx.stomp(p.combo); vibrate(25);
}
/* 들이받기: 밟기의 절반(측정 2026-12-24: 밟기와 같게 두니 뿔을 고른 판 승률 98%) */
function eelButt() {
  const g = game, E = g.eel, p = g.p, lv = famLv('butt'); if (p.vy < 60) p.vy = 60; p.squash = .22; g.kick = -4; if (E.buttT > 0) return; E.buttT = .5; E.butts = (E.butts || 0) + 1;
  g.fx.push({ type: 'ring', x: p.x, y: p.y - p.h / 2, r: 40 + lv * 8, col: lv >= 3 ? 'rgba(255,90,110,.95)' : 'rgba(255,214,120,.95)', t: 0, life: .22 }); chunks(p.x, p.y - p.h / 2, 6, lv >= 3 ? ['#ff6c7b', '#ffffff', '#7fe8ff'] : ['#ffd27a', '#ffffff', '#c08040'], 260, 3);
  if (lv >= 3) { const n = Math.max(1, Math.round(atkNow() * .2)); healBy(n); popup(p.x, p.y - 40, '+' + n, '#ff8aa0'); }
  eelHit(Math.ceil(E.maxHp / EEL.stompN * .5 * (lv >= 3 ? 1.5 : 1) * famMul('stomp')), false, p.x, p.y - p.h / 2 - 8, true); sfx.stomp(p.combo); vibrate(20);
}

/* ───── 처치(M-39): 우왁 → 느려진 채 무너짐 → 조용 → 클리어! ───── */
function eelDie() {
  const g = game, E = g.eel, big = !!(E.big && E.big.hit), A = E.A; E.hp = 0; E.alive = false; E.sign = E.ray = null;
  E.dead = { t: 0, big, pts: !big && E.vis ? E.vis.pts.map(q => ({ ...q })) : null, n: 0, b: 0 }; if (!big) E.big = null;
  if (A && A.k === 'chew' && A.i < A.bites - 1) { E.sinkFrom = g.cam; E.floor = A.y0 - A.step * A.bites; E.sinkTo = E.floor - view.worldH * EEL.line; E.sinkT = 0; E.sinkDur = 1.2 * EEL.dead.slow; E.dead.sink = true; }   // 씹다가 죽으면 남은 탑이 천천히 내려앉아 바닥층이 제자리에 온다
  E.A = null; g.ebul = []; g.timeScale = EEL.dead.slow; g.hitStop = .12; g.whiteout = .22; g.shake = 16; vibrate(120); sfx.roar(); sfx.bigBoom();
}
function eelDeadTick(dt) {
  const g = game, E = g.eel, D = E.dead, S = EEL.dead, p = g.p, r = dt / Math.max(.05, g.timeScale); D.t += r; const lead = D.big ? 0 : S.lead, t = D.t - lead; p.inv = Math.max(p.inv, .5);
  if (D.sink && E.sinkT >= 1) { D.sink = false; g.shake = Math.max(g.shake, 9); sfx.boom(); }
  if (p.y + p.h / 2 > eelLine() + 8) { p.vy = -790; p.y = eelLine() + 8 - p.h / 2; }
  const t1 = S.scream, t2 = t1 + S.slump, t3 = t2 + S.quiet, t4 = t3 + S.clear, tr = t1 + S.slump * .75;
  g.timeScale = t < tr ? S.slow : t < t2 ? eelLerp(S.slow, 1, (t - tr) / (t2 - tr)) : 1;
  if (t < 0) {   // 뱀 모양일 때 죽으면: 축 늘어져 아래로 떨어진 뒤(lead) 큰 머리가 마지막으로 솟구쳐 비명을 지른다
    const V = E.vis; if (V && D.pts) { V.pts = D.pts.map((q, i) => { const f = Math.max(0, D.t - .1 * i / D.pts.length); return { ...q, x: q.x + Math.sin(D.t * 70 + i * .5) * 4, y: q.y + 4200 * f * f }; }); V.mouth = 0; }
  } else if (!D.up) { D.up = 1; E.vis = null; if (!D.big) { sfx.roar(); sfx.boom(); g.shake = Math.max(g.shake, 12); [[120, 200, .04, .2], [240, 260, 0, 0], [350, 180, .08, .15]].forEach(([x, w, wait, k0]) => eelDust(x, E.floor + 20, w, { mid: true, wait: wait * .35, k0 })); } }
  if (t < t1 && (t >= 0 || D.t < .16) && (D.b -= r) <= 0) {   // 우왁: 머리 곳곳에서 터진다
    D.b = .13; const q = t < 0 && D.pts ? D.pts[Math.floor(Math.random() * 30)] : { x: WORLD_W / 2 + (Math.random() - .5) * 220, y: eelLine() - S.up + 60 + Math.random() * 130 };
    chunks(q.x, q.y, 6, EEL_COL, 260, 4.4); g.fx.push({ type: 'hit', x: q.x, y: q.y, r: 22, t: 0, life: .1, rot: Math.random() * 3 }); g.shake = Math.max(g.shake, 8); sfx.bossHit();
  }
  if (D.n < 3 && t > t1 + .3 + D.n * .24) { D.n++; const d = D.n % 2 ? 1 : -1; eelDust(WORLD_W / 2 + d * 70, eelLine() + 12, 220, { mid: true, life: .4, k0: .14 }); eelDust(WORLD_W / 2 - d * 150, eelLine() + 26, 120, { life: .36, k0: .2 }); for (let i = 0; i < 6; i++) eelStone(WORLD_W / 2 + d * 90 + (Math.random() - .5) * 90, eelLine(), (Math.random() - .5) * 300, -160 - Math.random() * 220, 12); sfx.boom(); g.shake = Math.max(g.shake, 10); vibrate(40); }
  if (t >= 0) { const q = clamp((t - t1) / S.slump, 0, 1), rise = eelOut(t / .2); E.big = t < t2 ? { f: t < t1 ? (Math.floor(t * 14) % 2 ? 10 : 9) : 11 + Math.min(7, Math.floor(q * 12)), dy: eelLerp(D.big ? 0 : 320, -S.up, rise) + (S.up + 330) * Math.pow(clamp((q - .32) / .68, 0, 1), 2.2) + 26 * Math.sin(clamp(q / .32, 0, 1) * Math.PI / 2), sx: 1, jx: t < t1 ? Math.sin(t * 70) * 7 : 0, hit: false } : null; }
  if (t >= t3 && !D.clear) { D.clear = 1; D.clearAt = D.t; sfx.reward(); sfx.highBeat2 && sfx.highBeat2(); g.shake = Math.max(g.shake, 8); vibrate(60); g.fx.push({ type: 'ring', x: p.x, y: p.y - 8, r: 150, col: 'rgba(255,226,120,.95)', t: 0, life: .5, big: 1 }); }
  if (t >= t4 && !D.end) { D.end = true; g.timeScale = 1; g.clear = true; finishRun(false); }
}

/* ───── 그리기 ───── */
function drawEelDust(back) {   // back = 1 바 뒤 · 2 씹는 머리 바로 뒤 · 0 맨 앞
  const im = IMG.eel_dust, s = view.s, D = EEL_DUST; if (!ok(im)) return;
  for (const q of game.eel.dust) { if (q.back !== back || q.t < 0) continue; const i = Math.min(7, Math.floor((q.k0 + (1 - q.k0) * q.t / q.life) * 8)), w = q.w * s, h = w * D.h / D.w; ctx.save(); ctx.translate(wx(q.x), wy(q.y)); if (q.a) ctx.rotate(q.a); if (q.f < 0) ctx.scale(-1, 1); ctx.drawImage(im, i * D.w, 0, D.w, D.h, -w / 2, -h * D.base, w, h); ctx.restore(); }
}
/* 예고 = 이미 있는 그린 화살 무늬 띠. q = 0 → 1로 갈수록 진하게 */
function drawEelSign() {
  const g = game, E = g.eel, S = E.sign, s = view.s; if (!S) return; const bl = .5 + .5 * Math.sin(S.t * 26);
  const mark = (x, y) => { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${(26 + 6 * bl) * s}px ${FONT}`; textOut('!', x, y, bl > .5 ? '#ffd24a' : '#ff5068', 4.4); };
  if (!inrOk()) { mark(wx(S.x || (S.dir > 0 ? TILE + 26 : S.dir < 0 ? WORLD_W - TILE - 26 : WORLD_W / 2)), wy(S.y || E.floor - 60)); return; }   // 띠 그림이 없어도 느낌표는 보인다
  ctx.save(); ctx.globalAlpha = .26 + .3 * S.q + .18 * bl;
  if (S.k === 'row' || S.k === 'edge') { const len = (S.k === 'row' ? WORLD_W - 2 * TILE : S.len) * s; ctx.translate(wx(S.dir > 0 ? TILE : WORLD_W - TILE), wy(S.y)); if (S.dir < 0) ctx.scale(-1, 1); inrChev('chev', 0, -S.h / 2 * s, len, S.h * s, S.t * 170 * s, 1e4); ctx.restore(); mark(wx(S.dir > 0 ? TILE + 26 : WORLD_W - TILE - 26), wy(S.y)); return; }
  if (S.k === 'col') { const y0 = wy(E.floor), y1 = wy(g.cam); ctx.translate(wx(S.x - S.w / 2), y0); ctx.rotate(-Math.PI / 2); inrChev('chev', 0, 0, y0 - y1, S.w * s, S.t * 190 * s, 1e4); ctx.restore(); ctx.save(); ctx.globalAlpha = (.26 + .3 * S.q) * .72; ctx.translate(wx(S.x2 + S.w / 2), y1); ctx.rotate(Math.PI / 2); inrChev('chev', 0, 0, y0 - y1, S.w * s, S.t * 190 * s, 1e4); ctx.restore(); mark(wx(S.x), wy(E.floor - 60)); return; }   // 옅은 띠 = 떨어질 줄
  if (S.k === 'floor') { const y0 = wy(g.cam + view.worldH), h = y0 - wy(E.floor); ctx.translate(wx(TILE), y0); ctx.rotate(-Math.PI / 2); inrChev('chev', 0, 0, h, (WORLD_W - 2 * TILE) * s, S.t * 120 * s, 120); ctx.restore(); mark(view.W / 2, wy(E.floor + 60)); return; }
  if (S.k === 'ray') { const h = (18 + 20 * S.q) * s; ctx.translate(wx(S.x), wy(S.y)); ctx.rotate(S.a); inrChev('chev', 10 * s, -h / 2, 900 * s, h, S.t * 260 * s, 1e4); }
  ctx.restore();
}
/* 뱀 몸: 곧게 편 몸통 띠를 8px마다 이어지는 자리에서 잘라 길을 따라 겹쳐 놓는다(틈이 없게 1.9배 폭) → 그 위에 머리 */
function drawEelBody() {
  const E = game.eel, V = E.vis, s = view.s, B = IMG.eel_body, Hd = IMG.eel_head; if (!V || !ok(B) || !ok(Hd)) return;
  const sw = EEL_BODY.w / (EEL.len / 8), fy = V.flip ? -1 : 1, P = V.pts, bw = 8 * 1.9 * s;
  const hot = E.flash > .45 ? 1 : 0;
  {
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i], h = EEL.thick * eelProf(q.o) * s, X = wx(q.x), Y = wy(q.y); if (X < -90 * s || X > view.W + 90 * s || Y < -90 * s || Y > view.H + 90 * s) continue; const sx = clamp(EEL_BODY.w - (i + 1.45) * sw, 0, EEL_BODY.w - sw * 1.9); ctx.save(); ctx.translate(X, Y); ctx.rotate(q.a); ctx.scale(1, fy); ctx.drawImage(B, sx, hot * EEL_BODY.h, sw * 1.9, EEL_BODY.h, -bw / 2, -h / 2, bw, h); ctx.restore(); }
    const q = P[0], K = EEL_HEAD, k = K.k * s; ctx.save(); ctx.translate(wx(q.x), wy(q.y)); ctx.rotate(q.a); ctx.scale(1, fy); ctx.drawImage(Hd, Math.round(V.mouth * 4) * K.w, hot * K.h, K.w, K.h, -7 * s, -K.cy * k, K.w * k, K.h * k); ctx.restore();
  }
}
/* 굵은 빔: 그린 4장을 넘기며 앞으로 흘린다. 입 쪽은 밝은 뿌리 */
function drawEelRay() {
  const R = game.eel.ray, im = IMG.eel_beam, kl = IMG.fx2_kill, s = view.s; if (!R || !ok(im)) return;
  const w = 600, h = 63, i = Math.floor(R.t * 16) % 4, H = EEL.beam.w * 1.32 * s * R.k * (1 + .05 * Math.sin(R.t * 50)), W = H * w / h, off = (R.t * 900 * s) % W; if (H < 4) return;   // 거의 꺼진 빔은 그리지 않는다(폭 0이면 아래 반복이 끝나지 않음)
  ctx.save(); ctx.translate(wx(R.x), wy(R.y)); ctx.rotate(R.a); ctx.save(); ctx.beginPath(); ctx.rect(0, -H, 1000 * s, H * 2); ctx.clip(); for (let x = -W + off; x < 1000 * s; x += W - 1) ctx.drawImage(im, 0, i * h, w, h, x, -H / 2, W, H); ctx.restore();
  if (ok(kl)) { const c = kl.naturalHeight, D = H * (1.5 + .16 * Math.sin(R.t * 44)); ctx.rotate(R.t * 9); ctx.drawImage(kl, c, 0, c, c, -D / 2, -D / 2, D, D); } ctx.restore();
}
function drawEelBack() { if (!game.eel || !game.eel.dust) return; drawEelSign(); drawEelDust(1); drawEelBody(); }
function drawEelFront() {
  const g = game, E = g.eel, s = view.s, im = IMG.eel_big, kl = IMG.fx2_kill; if (!E || !E.dust) return; const S = E.sign;
  if (S && S.k === 'ray' && ok(kl)) { const c = kl.naturalHeight, D = (12 + 46 * S.q) * (1 + .12 * Math.sin(S.t * 60)) * s; ctx.save(); ctx.translate(wx(S.x), wy(S.y)); ctx.rotate(S.t * 7); ctx.drawImage(kl, c, 0, c, c, -D / 2, -D / 2, D, D); ctx.restore(); }   // 입에 모이는 빛
  drawEelDust(2);
  if (E.big && ok(im)) {
    const B = E.big, K = EEL_BIG, w = K.w * K.k * (B.sx || 1) * s, h = K.h * K.k * s, x = wx(WORLD_W / 2 + (B.jx || 0)) - w / 2, y = wy(eelLine() + B.dy - K.rim), sx = B.f % K.cols * K.w, sy = Math.floor(B.f / K.cols) * K.h, yb = y + h - 1;
    ctx.drawImage(im, sx, sy, K.w, K.h, x, y, w, h); if (yb < view.H + 40 * s) ctx.drawImage(im, sx, sy + K.h - 6, K.w, 5, x, yb, w, view.H + 40 * s - yb);   // 키 큰 폰: 목 아래를 이어 그린다
    if (E.flash > .05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = E.flash * .4; ctx.drawImage(im, sx, sy, K.w, K.h, x, y, w, h); ctx.restore(); }
  }
  drawEelDust(0);
}
/* 화면 전체: 분노 붉은 테두리(그린 그림, 맥박) · 클리어! */
function drawEelScreen() {
  const E = game.eel, s = view.s, W = view.W, H = view.H, im = IMG.eel_rage; if (!E) return;
  if (E.rage && !E.dead && ok(im)) { const k = .5 - .5 * Math.cos(E.rageT / .85 * Math.PI * 2); ctx.globalAlpha = (.18 + .3 * k) * Math.min(1, E.rageT / .3); ctx.drawImage(im, 0, 0, W, H); ctx.globalAlpha = 1; }
  if (!E.dead || !E.dead.clear) return;
  const t = E.dead.t - E.dead.clearAt, z = t < .16 ? 1.6 - .6 * t / .16 : 1 + .05 * Math.sin(Math.min(1, (t - .16) / .2) * Math.PI), y = H * .36;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   if (inrOk()) { const lw = W * (.3 + .8 * eelOut(t / .25)); inr('ray', W / 2 - lw / 2, y - 22 * s, lw, 44 * s); }
  ctx.font = `${Math.round(58 * s * z)}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = 10 * s; ctx.strokeStyle = '#3c1400'; ctx.strokeText('클리어!', W / 2, y);
  const gr = ctx.createLinearGradient(0, y - 28 * s, 0, y + 28 * s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, '#ffe066'); gr.addColorStop(1, '#ff8a1a'); ctx.fillStyle = gr; ctx.fillText('클리어!', W / 2, y); ctx.restore();
}
