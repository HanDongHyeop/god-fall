/* v118(2026-12-30 오너 확정 '가: 불길이 앞을 달린다') 챕터 6 어둠 놀이. 흐름서 M-62 · 설계 _기획/GOD FALL/34번
   횃불을 밟으면 그 불이 불씨가 되어 열릴 틈을 뚫고, 아래쪽 새 구간의 등잔을 위에서부터 하나씩 켜며 달린다. 켜진 등잔은 정한 시간 뒤 위에서부터 꺼진다.
   지나온 등잔은 이어 붙여도 더 오래 켜지지 않는다(오너). 앞 구간 등잔이 살아 있을 때 다음 횃불을 밟으면 한 단계 위(최대 3): 새로 켜지는 아래 등잔이 1초씩 더 오래 · 불꽃이 더 크게.
   그림 = 이미 있던 횃불(torch.webp) · 불꽃(inrun fl) · 불씨 6장(assets/map/zone/ember.webp, 신성 폭주의 불꽃 띠를 불 색으로 다시 구움). 코드는 자리 · 크기 · 투명도 · 장 넘기기만.
   예전 모습 = 주소 ?dark=old */
'use strict';
const LAMP = { on: !/[?&]dark=old(?:&|$)/.test(typeof location === 'undefined' ? '' : location.search), n: [4, 6], every: 3.2, w: 27, r: 118, wide: .6, leave: .1, gate: .35, step: .12, sec: 5, more: 1, max: 3, out: .35, blink: 1, fade: .3, grow: [1, 1.25, 1.5, 1.8], lag: .085, flare: .8, hint: 62, fly: 900, halt: .6, holes: 8,
  // v119 단계 = 불꽃 가닥 수(처음 1 → 2 → 3 → 굵은 3). [옆으로 px, 높이 배수, 가로 배수(가닥 사이가 벌어져 세어지게)], 접시 크기 배수
  tongue: [[[0, 1, .84]], [[-8, 1.05, .5], [8, 1.05, .5]], [[-12.5, .9, .5], [12.5, .9, .5], [0, 1.35, .5]], [[-15, 1.15, .52], [15, 1.15, .52], [0, 1.9, .6]]], dish: [1, 1.2, 1.4, 1.65] };
const LAMP_CUT = [0, 0, 143, 62];   // 횃불 그림에서 접시만
loadImg('fire_seed', 'assets/map/zone/ember.webp', true);
/* 판을 지을 때: 횃불마다 '그 아래 ~ 다음 봉인 바닥 위'의 발판 윗면에 등잔 자리를 잡는다. 판의 난수를 안 쓰므로 지형 · 괴물은 예전과 똑같다 */
function lampBuild(F) {
  const g = game, TT = g.torches; if (!LAMP.on) return; imageLoads.get(IMG.fire_seed).start();
  TT.forEach((t, i) => {
    const nx = TT[i + 1], a = t.row + 2, b = nx ? nx.row : F, n = clamp(Math.round((b - a) / LAMP.every), LAMP.n[0], LAMP.n[1]), gap = (b - a) / (n - .5), C = [];
    for (let r = a; r <= b; r++) for (let c = 1; c < COLS - 1; c++) {
      const q = lvl.at(c, r); if (q !== HARD && q !== ONEWAY && q !== BREAK || lvl.at(c, r - 1) !== EMPTY || nx && r === nx.row && (Math.abs((c + .5) * TILE - nx.x) < TILE * 2.6 || nx.gate.includes(c))) continue;
      if (g.doors.some(d => Math.abs(d.row - r) < 2) || g.jars.some(k => Math.abs(k.x - (c + .5) * TILE) < TILE * .7 && Math.abs(k.y - r * TILE) < TILE)) continue;
      C.push([c, r, q === BREAK ? .8 : 0]);
    }
    t.lamps = [];   // 세로로 고르게, 좌우 번갈아(벽에 붙이면 빛의 절반이 벽만 비추므로 안쪽 셋째 칸을 먼저). 이미 고른 등잔에서 두 칸쯤 떨어진 자리만(빛 원이 겹쳐 뭉치지 않게)
    for (let j = 0; j < n; j++) {
      const want = a + (j + .5) * gap, side = (i + j) % 2 ? COLS - 4 : 3; let best = null, bs = 1e9;
      for (const [c, r, w] of C) { const v = Math.abs(r - want) + w + Math.abs(c - side) * .16 + (c === 1 || c === COLS - 2 ? .7 : 0); if (v < bs && !t.lamps.some(l => Math.hypot(l.c - c, l.row - r) < 1.9)) { bs = v; best = [c, r]; } }
      if (best) t.lamps.push({ x: (best[0] + .5) * TILE, y: best[1] * TILE, c: best[0], row: best[1], st: 0, t: 0, off: 0, k: 1 });   // st: 0 꺼짐 · 1 켜짐 · 2 다 탐
    }
    t.lamps.sort((p, q) => p.row - q.row);
  });
}
const lampFlare = t => { if (!(t.flare > 0)) return 0; const e = LAMP.flare - t.flare; return e < .06 ? e / .06 : Math.pow(t.flare / (LAMP.flare - .06), 1.4); };   // 0.06초에 확 올랐다가 가라앉음
const lampLive = t => !!(t.lamps && t.lit && t.lamps.some(l => l.st !== 2 && !l.gone));   // 불씨가 아직 달리는 중이어도 '살아 있는 불길'로 친다
/* 횃불을 밟은 순간 */
function lampLight(t) {
  const g = game; if (!LAMP.on || !t.lamps) return;
  t.lv = g.torches.some(o => o !== t && lampLive(o)) ? Math.min(LAMP.max, (g.lampLv || 0) + 1) : 0; g.lampLv = t.lv;
  const nx = g.torches[g.torches.indexOf(t) + 1], P = [[t.x, t.y - 34, LAMP.leave], [(t.gate[0] + t.gate.length / 2) * TILE, t.row * TILE + 10, LAMP.gate]];
  t.lamps.forEach((l, j) => { l.k = LAMP.grow[t.lv]; const q = P[P.length - 1]; l.on = q[2] + clamp(Math.hypot(l.x - q[0], l.y - 12 - q[1]) / LAMP.fly, LAMP.step, .4); l.off = LAMP.sec + LAMP.more * t.lv + (LAMP.out - LAMP.step) * j; P.push([l.x, l.y - 12, l.on]); });
  if (nx) { const q = P[P.length - 1]; P.push([nx.x, nx.y - 32, q[2] + clamp(Math.hypot(nx.x - q[0], nx.y - 32 - q[1]) / LAMP.fly, .16, .5)]); } t.run = P; t.next = nx || null;
}
/* 불씨 자리(지나는 점들을 부드럽게 잇는다). 달리는 중이 아니면 null */
function lampSeed(t, T_ = t.t) {
  const P = t.run; if (!P || T_ < P[0][2] || T_ >= P[P.length - 1][2]) return null;
  let i = 0; while (i < P.length - 2 && T_ >= P[i + 1][2]) i++;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], u = (T_ - p1[2]) / (p2[2] - p1[2]), H = q => { const a = p0[q], b = p1[q], c = p2[q], d = p3[q]; return [.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), .5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * u + 3 * (3 * b - a - 3 * c + d) * u * u)]; };
  const [x, dx] = H(0), [y, dy] = H(1); return { x: clamp(x, TILE + 8, WORLD_W - TILE - 8), y, a: Math.atan2(dy, dx) };
}
function lampTick(dt) {
  const g = game; if (!LAMP.on) return;
  for (const t of g.torches) {
    if (t.flare > 0) t.flare -= dt; if (!t.lit || !t.lamps) continue;
    const P = t.run; if (P && t.t >= P[P.length - 1][2] && t.next && !t.next.lit && !t.next.hint) { t.next.hint = true; t.next.flare = LAMP.flare; g.fx.push({ type: 'hit', x: t.next.x, y: t.next.y - 32, r: 34, t: 0, life: .2, rot: 1 }); sparks(t.next.x, t.next.y - 34, 10, '#ffd27a', 210, .4); }   // 닿는 그 프레임에 바로 반응
    if (P && t.t >= P[P.length - 1][2] + LAMP.lag * LAMP.max) t.run = null;
    else if (P && !fxLow()) { t.sp = (t.sp || 0) + dt; const e = t.sp > .05 && lampSeed(t); if (e) { t.sp = 0; sparks(e.x, e.y, 1, '#ffb45a', 60, .25, 2.4); } }
    for (const l of t.lamps) {
      if (l.st < 2 && !l.gone && lvl.at(l.c, l.row) === EMPTY) { l.gone = true; if (l.st === 1) puff(l.x, l.y - 14, 3, 9, 6); }   // 딛고 선 돌이 부서지면 같이 사라진다
      if (l.gone || l.st === 2) continue;
      if (l.st === 0) { if (t.t >= l.on) { l.st = 1; l.t = t.t - l.on; g.fx.push({ type: 'hit', x: l.x, y: l.y - 16, r: 15 * l.k, t: 0, life: .13, rot: l.x }); if (Math.abs(l.y - g.cam - view.worldH / 2) < view.worldH / 2) sfx.light && sfx.light(t.lamps.indexOf(l)); } }
      else if ((l.t += dt) >= l.off + LAMP.fade) l.st = 2;
    }
  }
  // 그림자 괴물이 등잔 빛에 처음 닿으면 멈칫(한 마리에 한 번)
  for (const e of g.enemies) if (e.kind === 'shade' && e.alive && !e.hidden && !e.lampT) { for (const t of g.torches) if (t.lit && t.lamps) for (const l of t.lamps) if (l.st === 1 && !l.gone && l.t < l.off && Math.hypot(e.x - l.x, e.y - l.y + 20) < LAMP.r) e.lampT = LAMP.halt; }
}
/* 빛 크기 0~1: 켜질 때 0.22초에 퍼지고, 꺼지기 1초 전부터 깜박이다 줄어든다 */
function lampK(l) {
  if (l.st !== 1 || l.gone) return 0; const left = l.off - l.t;
  if (left <= 0) return Math.max(0, 1 + left / LAMP.fade) * .7; const q = l.t < .07 ? .55 + .75 * l.t / .07 : l.t < .3 ? 1.3 - .3 * (l.t - .07) / .23 : 1;   // 불씨가 닿자마자 확 밝았다가 제 크기로(강조)
  return left < LAMP.blink ? q * (.7 + .3 * left / LAMP.blink) * (.86 + .14 * Math.cos(l.t * 38)) : q;
}
/* 어둠에 뚫을 구멍: 화면에 걸친 것만, 화면 가운데에서 가까운 순서로 LAMP.holes개까지(주인공 포함) */
function lampHoles(holes) {
  const g = game, s = view.s, H = view.H; if (!LAMP.on) return holes; const o = [], nx = nextTorch();
  for (const t of g.torches) if (t.lit && t.lamps) { for (const l of t.lamps) { const k = lampK(l), y = wy(l.y - 16), r = LAMP.r * s * k * (1 + (l.k - 1) * LAMP.wide); if (k > 0 && y > -r && y < H + r) o.push([wx(l.x), y, r]); } const e = lampSeed(t); if (e) o.push([wx(e.x), wy(e.y), 78 * s]); }
  else if ((t.hint || t === nx) && !t.lit) { const y = wy(t.y - 28); if (y > -80 * s && y < H + 80 * s) o.push([wx(t.x), y, LAMP.hint * s * (1 + .5 * lampFlare(t) + .05 * Math.sin(g.t * 5))]); }   // 불씨가 다녀간 다음 횃불: 작은 빛이 남아 '다음에 밟을 곳'을 알린다
  const c = wy(g.p.y) + H * .12; o.sort((a, b) => Math.abs(a[1] - c) - Math.abs(b[1] - c)); return holes.concat(o).slice(0, LAMP.holes);
}
/* 어둠 막: 밝은 곳이 여덟까지 늘면 예전 방식(구멍마다 오려 내기 × 열 겹)은 한 장 그리는 시간이 두 배쯤 된다(2026-12-31 잼).
   그래서 1/4 크기의 막 한 장을 매 프레임 새로 칠하고 빛만큼 지운 뒤 화면에 늘려 덮는다(그림 캐시가 아님: 앞 프레임 것을 다시 쓰지 않는다). 가장자리 밝기 곡선은 예전 열 겹과 같고 동심원 띠가 없다 */
let darkMask = null;
function drawDark(holes) {
  const W = view.W, H = view.H, w = Math.ceil(W / 4), h = Math.ceil(H / 4), c = darkMask || (darkMask = document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const m = c.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'copy'; m.fillStyle = 'rgba(4,3,10,.64)'; m.fillRect(0, 0, w, h); m.globalCompositeOperation = 'destination-out'; m.setTransform(w / W, 0, 0, h / H, 0, 0);
  for (const [x, y, r] of holes) { if (!(r > 1)) continue; const gr = m.createRadialGradient(x, y, r * .56, x, y, r); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, `rgba(0,0,0,${1 - (1 - Math.pow(.36, i / 8)) / .64})`); m.fillStyle = gr; m.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.drawImage(c, 0, 0, w, h, 0, 0, W, H);
}
/* v119 다음에 밟을 횃불 = 내 발아래 첫 꺼진 횃불 하나 */
const nextTorch = () => { const g = game; return LAMP.on && g.p && g.torches.find(t => !t.lit && t.y > g.p.y - 40) || null; };
/* v119 불꽃 가닥: 단계가 눈에 세어지게. 주인공이 겹쳐 있으면 불꽃은 발바닥까지만(머리에 불이 붙은 것처럼 보이지 않게) */
function lampTongues(x, y, h, lv, t, X) {
  const p = game.p, s = view.s, near = p && Math.abs(p.x - X) < 26, feet = near ? wy(p.y + p.h / 2) : 0, cap = near && feet > y - 95 * s && feet < y + 42 * s ? Math.max(5 * s, (y - feet) / 1.3) : 1e9;
  LAMP.tongue[lv].forEach(([ox, k, kx], i) => { const H = h * k, q = Math.min(H, cap); inrFlame(x + ox * s, y, q, t + i * .37, kx * Math.min(1.6, H / q)); });
}
/* v119 어둠 위: 빛 밖의 괴물은 윤곽과 몸을, 적 탄은 그대로 한 번 더. 얼마나 어두운지는 어둠 막과 같은 곡선(반지름 56% ~ 100%) */
const darkAt = (HL, x, y) => { let k = 0; for (const [hx, hy, r] of HL) if (r > 1) k = Math.max(k, clamp((r - Math.hypot(x - hx, y - hy)) / (r * .44), 0, 1)); return 1 - k; };
function drawDarkFoes(HL) {
  const g = game; ctx.save(); ctx.translate(g.shX || 0, (g.shY || 0) + g.kick * view.s);
  for (const e of g.enemies) if (e.alive) { const a = darkAt(HL, wx(e.x), wy(e.y)); const k = e.dk = clamp((a - .35) / .25, 0, 1); if (k > 0) { artB = e.B || null; darkRim = k; drawEnemy(e); if (e.tele > 0) drawMonTele(e, wx(e.x), wy(e.y)); } } darkRim = 0; artB = null;   // 빛 안의 윤곽은 괴물을 그릴 때 같이(render.js, 주인공을 덮지 않게)
  for (const f of g.fx) if (f.type === 'beam' || f.type === 'warn' || f.type === 'warnRay' || f.type === 'mark') { const q = f.t / f.life, x = wx(f.x), y = wy(f.y); if (!drawFxArt(f, q, x, y, view.s) && inrOk()) inrFx(f, q, x, y, view.s); }   // 예고 띠 · 광선도 스스로 빛난다
  drawLamps(true); drawEnemyShots(); ctx.restore();
}
/* v119 다음 횃불: 받침대를 어둠 위에 또렷이 + '지금 밟아' 꺾쇠(보스가 지쳤을 때와 같은 그림) */
function drawNextTorch() {
  const t = nextTorch(), im = IMG.z_torch, s = view.s; if (!t || !ok(im)) return; const x = wx(t.x), y = wy(t.y), h = 40 * s, w = h * im.naturalWidth / im.naturalHeight; if (y < -40 || y > view.H + 60) return;
  ctx.drawImage(im, x - w / 2, y - h, w, h); drawWeakMark(t.x, t.y - 22, 0, 9);
}
/* 등잔 그리기(발판 앞 · 괴물 뒤) */
function drawLamps(lit = false) {   // v119 켜진 등잔은 괴물 앞 · 어둠 위에(괴물이 앞에 서면 불꽃이 머리의 뿔처럼 보였다), 꺼진 접시만 뒤에
  const g = game, s = view.s, im = IMG.z_torch; if (!LAMP.on || !ok(im)) return;
  for (const t of g.torches) for (const l of t.lamps || []) {
    if (l.gone || (l.st === 1) !== lit) continue; const x = wx(l.x), y = wy(l.y); if (y < -60 || y > view.H + 60) continue;
    // 등잔 = 발판에 바로 놓인 낮은 불 접시(횃불 그림의 접시만). 받침대가 있는 횃불만 '밟을 것'이다(채점: 같은 모양이라 밟으려 한다)
    const lv = t.lit ? t.lv || 0 : 0, w = LAMP.w * s * (l.st === 1 ? LAMP.dish[lv] : 1), h = w * LAMP_CUT[3] / LAMP_CUT[2], by = y - h * .62; if (l.st === 1 && inrOk()) { const gr = LAMP.r * .72 * s * lampK(l) * (1 + (l.k - 1) * LAMP.wide); if (gr > 1) { const gl = ctx.createRadialGradient(x, by - 8 * s, 2 * s, x, by - 8 * s, gr); gl.addColorStop(0, 'rgba(255,176,84,.42)'); gl.addColorStop(.45, 'rgba(255,150,70,.17)'); gl.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = gl; ctx.fillRect(x - gr, by - 8 * s - gr, gr * 2, gr * 2); } }   // 켜진 횃불과 같은 따뜻한 둘레 빛
    ctx.drawImage(im, ...LAMP_CUT, x - w / 2, y - h, w, h); if (l.st !== 1 || !inrOk()) continue;
    const left = l.off - l.t, pop = l.t < .22 ? 1 + .5 * Math.sin(Math.PI * Math.min(1, .25 + .75 * l.t / .22)) : 1, low = left < LAMP.blink ? Math.max(.12, .35 + .65 * left / LAMP.blink) * (.85 + .15 * Math.cos(l.t * 38)) : 1;
    inr('coal', x - 8 * s, by - 3 * s, 16 * s, 5.4 * s); lampTongues(x, by + 3 * s, 23 * s * pop * low, lv, g.t + l.x, l.x);
  }
}
/* 어둠 위에: 꺼진 등잔의 숯불(어렴풋이) · 달리는 불씨 · 다음 횃불의 따뜻한 빛 */
function drawLampTop() {
  const g = game, s = view.s; if (!LAMP.on) return;
  const nx = nextTorch(); for (const t of g.torches) if ((t.hint || t === nx) && !t.lit) { const x = wx(t.x), y = wy(t.y - 28), r = LAMP.hint * s * (1.1 + .6 * lampFlare(t) + .06 * Math.sin(g.t * 5)); if (y < -r || y > view.H + r) continue; const gl = ctx.createRadialGradient(x, y, 2 * s, x, y, r); gl.addColorStop(0, 'rgba(255,190,90,.5)'); gl.addColorStop(.5, 'rgba(255,160,70,.2)'); gl.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gl; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  for (const t of g.torches) { if (!t.lamps) continue;
    for (const l of t.lamps) if (l.st !== 1 && !l.gone && inrOk()) { const x = wx(l.x), y = wy(l.y) - 8 * s; if (y < -20 || y > view.H + 20) continue; ctx.globalAlpha = l.st === 2 ? .12 : .4 + .08 * Math.sin(g.t * 3 + l.x); const cw = 18; inr('coal', x - cw / 2 * s, y - cw * .2 * s, cw * s, cw * .36 * s); ctx.globalAlpha = 1; }
    const e = t.lit && t.run; if (!e) continue; const im = IMG.fire_seed; if (!ok(im)) { const q = imageLoads.get(im), z = lampSeed(t); if (q) q.start(); if (z && inrOk()) inrFlame(wx(z.x), wy(z.y) + 12 * s, 24 * s, g.t, 1); continue; }
    const cw = im.naturalWidth / 3, ch = im.naturalHeight / 2, f = Math.floor(t.t * 18) % 6, L = 62 * s * (1 + .08 * (t.lv || 0)), hh = L * ch / cw;
    for (let q = t.lv || 0; q >= 0; q--) { const z = lampSeed(t, t.t - q * LAMP.lag); if (!z) continue; const n = (f + q * 2) % 6, k = 1 - q * .1; ctx.save(); ctx.translate(wx(z.x) + (q % 2 ? 9 : -9) * s * (q ? 1 : 0), wy(z.y)); ctx.rotate(z.a); if (Math.cos(z.a) < 0) ctx.scale(1, -1); ctx.drawImage(im, n % 3 * cw, (n / 3 | 0) * ch, cw, ch, -L * .84 * k, -hh / 2 * k, L * k, hh * k); ctx.restore(); }   // 이어 붙일 때마다 불씨가 하나씩 더 줄지어 달린다(1 → 2 → 3 → 4개)
  }
}
