/* v116(2026-12-29 오너 ''신성 폭주!' 글자를 그림 · 모션으로') 신성 폭주 = 신의 문장. 흐름서 M-61
   켜짐: 등 뒤에서 문장 + 불꽃 잎 왕관이 펼쳐짐 → 몸으로 빨려 듦 → 몸이 부풀고 신 색 불꽃 띠 둘이 몸 둘레를 돈다(폭주 내내). 끝나기 3초 전부터 띠가 느려지고 짧아지다가, 꺼지면 풀려 날아간다
   그림 = assets/ui/high/<신>.webp 한 장(굽기 = _기획/GOD FALL/출시점검/신성폭주_2026-12-29/bake.py). 지금 쓰는 신 것만 받는다. 코드는 자리 · 크기 · 투명도 · 장 넘기기만
   비교: ?high=b 문장 없이 불꽃만 · ?high=c 문장이 등 뒤에 남음(띠 없음) · ?cue=old 예전 글자 */
'use strict';
const HI_V = CUE_OLD ? '' : (/[?&]high=([abc])(?:&|$)/.exec(location.search) || [0, 'a'])[1];
const HI = { open: .16, hold: .1, suck: .2, D: 140, burst: 236, up: .3, upD: 92, pop: .3, popK: .34, land: .2, turn: .95, rx: 28, ry: 11, len: 56, out: .5 };
const hiImg = () => { const p = game.p; if (!p || !HI_V) return null; const im = loadImg('high_' + p.god, `assets/ui/high/${p.god}.webp`, true); if (ok(im)) return im; const l = imageLoads.get(im); if (l) l.start(); return null; };
const hiLife = m => m === 'up' ? HI.up : HI.open + HI.hold + HI.suck;
/* 문장 펼침. up = 다시 채움(작게). 그림을 아직 못 받았으면 false → 부르는 쪽이 예전 기둥 · 고리로 */
function hiStart(up) { const g = game; if (!hiImg()) return false; g.hi = { t: 0, m: up ? 'up' : 'on', done: false }; return true; }
/* 몸으로 다 들어간 순간 */
function hiLand(up) {
  const g = game, p = g.p; p.hiPop = HI.pop; p.hiOut = HI.land; p.hiOutK = up ? .62 : 1;   // 몸에서 신 색 불꽃이 짧게 터져 나온다(주인공 뒤에 그려 몸을 안 가림)
  if (up) return; g.whiteout = Math.max(g.whiteout, .2); g.shake = Math.max(g.shake, 12); vibrate(60); sparks(p.x, p.y - 8, 20, '#ffe59a', 340, .5, 3);
}
/* 화면 시계(cue.js cueClock에서): 느려짐 · 멈칫 동안에도 흐른다 */
function hiClock(dt) {
  const g = game, p = g.p, h = g.hi; if (!p) return;
  if (p.hiPop > 0) p.hiPop = Math.max(0, p.hiPop - dt); if (p.hiOut > 0) p.hiOut = Math.max(0, p.hiOut - dt);
  if (h) { h.t += dt; if (!h.done && h.t >= hiLife(h.m)) { h.done = true; hiLand(h.m === 'up'); g.hi = null; } }
  const on = godMode() && HI_V && HI_V !== 'c' && !(g.hi && g.hi.m === 'on') && !(p.highBeat >= 0);
  if (on) { const r = has('avatar') ? 9 : p.highT, k = r < HIGH.blink ? .5 + .5 * r / HIGH.blink : 1; p.hiA = (p.hiA || 0) + dt * Math.PI * 2 / HI.turn * k; p.hiK = Math.min(1, (p.hiK || 0) + dt / .25); p.hiEnd = 0; }
  else if (p.hiK > 0) { p.hiEnd = (p.hiEnd || 0) + dt; p.hiA += dt * 7; if (p.hiEnd >= HI.out) { p.hiK = 0; p.hiEnd = 0; } }
}
/* 몸 크기: 빨려 든 순간 1.2배로 부풀었다 돌아옴 */
const hiPopK = p => p.hiPop > 0 ? 1 + HI.popK * Math.sin(Math.PI * (1 - p.hiPop / HI.pop)) : 1;
/* 띠 둘. front = 몸 앞을 지나는 쪽만 */
function drawHiOrbit(front) {
  const g = game, p = g.p; if (!(p.hiK > 0)) return; const im = hiImg(); if (!im) return;
  const s = view.s, X = wx(p.x), Y = wy(p.y - 3), end = clamp((p.hiEnd || 0) / HI.out, 0, 1), r = has('avatar') ? 9 : p.high ? p.highT : 0, left = end > 0 ? .95 : r < HIGH.blink ? .45 + .55 * r / HIGH.blink : 1, A = (end > 0 ? 1 - end * end : highAlpha()) * p.hiK;
  if (A <= .02) return; ctx.save(); ctx.translate(X, Y);
  for (let q = 0; q < (fxLow() ? 1 : 2); q++) {
    const a = p.hiA + q * Math.PI, sn = Math.sin(a), cs = Math.cos(a); if (sn > 0 !== front) continue;
    const tilt = q ? .3 : -.3, grow = (.4 + .6 * p.hiK) * (1 + end * 2.1), x = cs * HI.rx * grow * s, y = sn * HI.ry * grow * s, dx = -sn * HI.rx, dy = cs * HI.ry, f = (Math.floor(g.t * 13) + q * 3) % 6;
    const near = 1 + .16 * sn, L = HI.len * near * s * (.62 + .38 * Math.abs(sn)) * left, hh = HI.len * near * s * 144 / 324 * (.7 + .3 * left);
    ctx.save(); ctx.rotate(tilt); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx)); if (dx < 0) ctx.scale(1, -1);
    ctx.globalAlpha = A * (front ? 1 : .8); ctx.drawImage(im, 292 + f % 3 * 328, 194 + (f / 3 | 0) * 145, 324, 144, -L * .62, -hh / 2, L, hh); ctx.restore();
  }
  ctx.restore();
}
function drawHiBack() { const g = game; if (!g.p || !HI_V || g.state === 'dying') return; drawHiOrbit(false); }
/* 문장 · 불꽃 잎 왕관: 괴물 · 적 탄보다 뒤(발판 앞)에 그려 피할 것을 안 가린다 */
function drawHiMark() {
  const g = game, p = g.p, h = g.hi, s = view.s; if (!p || !HI_V || g.state === 'dying' || g.state === 'continue') return;
  const im = hiImg(); if (!im) return; const X = wx(p.x), Y = wy(p.y - 12);
  if (HI_V === 'c' && godMode() && !h && !(p.highBeat >= 0)) { const D = 92 * s, b = 1 + .05 * Math.sin(g.t * 6); ctx.globalAlpha = highAlpha() * .92; ctx.drawImage(im, 0, 194, 288, 288, X - D * b / 2, Y - 16 * s - D * b / 2, D * b, D * b); ctx.globalAlpha = 1; }
  if (p.hiOut > 0) { const k = 1 - p.hiOut / HI.land, D = (120 + 110 * (1 - (1 - k) * (1 - k))) * (p.hiOutK || 1) * .62 * s; ctx.globalAlpha = .9 * (1 - k); ctx.drawImage(im, 192, 0, 192, 192, X - D / 2, Y - D / 2, D, D); ctx.globalAlpha = 1; }
  if (p.highBeat >= 0 && p.high) { const k = clamp(p.highBeat / HIGH.beat, 0, 1), D = HI.burst * .95 * s; ctx.globalAlpha = clamp(k * 3, 0, 1); ctx.drawImage(im, (4 + Math.min(2, Math.floor(k * 3))) * 192, 0, 192, 192, X - D / 2, Y - D / 2, D, D); ctx.globalAlpha = 1; }   // 예고: 밟은 순간 둘레의 힘이 몸으로 모여든다(0.17초)
  if (!h) return;
  const up = h.m === 'up', T = hiLife(h.m), t = h.t, tin = up ? .1 : HI.open, tS = up ? .14 : HI.open + HI.hold, k = clamp((t - tS) / (T - tS), 0, 1), e = k * k, o = clamp(t / tin, 0, 1), z = (t < tin ? .6 + .65 * (1 - Math.pow(1 - o, 2)) : 1.25 - .25 * clamp((t - tin) / .08, 0, 1)) * (1 - .86 * e);
  if (!up || HI_V === 'b') { const i = t < tS ? Math.min(3, 1 + Math.floor(t / tS * 3)) : 4 + Math.min(3, Math.floor(k * 4)), D = (up ? HI.burst * .6 : HI.burst) * s * (.7 + .3 * Math.min(1, t / tin)); ctx.globalAlpha = Math.min(1, .5 + o * 3); ctx.drawImage(im, i * 192, 0, 192, 192, X - D / 2, Y - D / 2, D, D); }
  if (HI_V !== 'b') { const D = (up ? HI.upD : HI.D) * s * z, dy = -(up ? 36 : 38) * s * (1 - e); ctx.globalAlpha = Math.min(1, .45 + o * 3) * (1 - .35 * e); ctx.drawImage(im, 0, 194, 288, 288, X - D / 2, Y + dy - D / 2, D, D); }
  ctx.globalAlpha = 1;
}
/* 심연의 장어 시작: '탄 길이 증가!' 글 대신 — 금빛 줄기가 몸에서 화면 아래 끝까지 쭉 뻗고, 내 탄 넷이 그 줄기를 타고 끝까지 내려간다 */
function reachCue() { if (CUE_OLD) return; addCue({ type: 'reach', life: 1.05 }); }
function drawReach() {
  const g = game, p = g.p, s = view.s, pl = IMG.fx2_pillar; for (const c of g.cues || []) if (c.type === 'reach') {
    const X = wx(p.x), Y = wy(p.y + 6), H = view.H - Y, k = 1 - Math.pow(1 - clamp(c.t / .3, 0, 1), 3), out = clamp((c.life - c.t) / .25, 0, 1), W_ = 46 * s; if (H <= 0) return;
    if (ok(pl)) { ctx.globalAlpha = .8 * out; ctx.drawImage(pl, 0, 0, 48, 256, X - W_ / 2, Y, W_, H * k); } ctx.globalAlpha = out;
    for (let i = 0; i < 4; i++) { const u = clamp((c.t - .12 - i * .13) / .42, 0, 1); if (u <= 0 || u >= 1) continue; ctx.save(); ctx.translate(X, Y + H * u); const b = { kind: g.god_.shot, t: c.t, wob: i, r: 0 }, im = IMG.fx_letter_w; if (!drawShotArt(b, s, 1.5, 0) && ok(im)) { const w = 32 * s, h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -w / 2, -h / 2, w, h); } ctx.restore(); }
    ctx.globalAlpha = 1; }
}
function drawHiFront() { drawReach(); const g = game, p = g.p; if (!p || !HI_V || g.state === 'dying') return; drawHiOrbit(true); }
/* v116 검토에서 찾은 고장: 결과 창의 [다시 도전] · [한 판 더]가 아직 안 보일 때(나타나기 전 1.5~2초)도 눌려, 연출을 넘기려던 손에 에너지 · 하루 횟수가 나갔다 → 다 보이기 전의 누름은 '연출 건너뛰기'로 */
document.getElementById('mResult').addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#rsRe, .fl-acts button'), el = document.getElementById('mResult'); if (!b || el.classList.contains('skip')) return;
  if (+getComputedStyle(b).opacity * +getComputedStyle(b.parentElement).opacity > .6) return;
  e.stopPropagation(); e.preventDefault(); el.classList.add('skip');
}, true);
