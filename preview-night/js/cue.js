/* v102(2026-12-28 오너 '판 안에서 "피했다!" 같은 알림 글자로 알리지 말 것') 알림 글자 대신 그림 · 모션. 흐름서 M-47
   dodgeCue  피함 = 지나온 자리에 잔상 넷 + 몸 둘레 바람 고리(그린 6장) + 아주 짧은 느려짐 + 몸 비틀기
   iconCue   효과가 켜짐 = 그 카드 · 하트 그림이 머리 위에서 톡 튀었다가 몸으로 들어감(올리브 관 · 타나토스 · 부활 · 좌판에서 산 것 …)
   nopeCue   못 삼 = 값표가 붉게 좌우로 떨림(글 없음)
   healCue   회복 = 하트가 체력 막대로 날아가 막대가 초록으로 참
   dizzy     헛친 보스 = 머리 위 별이 돎(그린 8장)
   코드는 자리 · 크기 · 투명도 · 장 넘기기만 맡는다. 예전 글자 = 주소 ?cue=old (비교용) */
'use strict';
['dodge', 'dodge_b', 'dizzy'].forEach(n => loadImg('fx2_' + n, `assets/ui/fx2/${n}.webp`, true));
/* v102 남은 코드 도형 → 그린 조각(bits.webp, 가로 8칸: 물방울 3 · 떠다니는 빛 · 잉크 얼룩 4). 물속 거품(원 테두리) · 부유물(네모) · 잉크 얼룩(동그라미)이 코드 도형이었다 */
loadImg('fx2_bits', 'assets/ui/fx2/bits.webp', true); const BIT_OLD = /[?&]cue=old(?:&|$)/.test(location.search);
const bitOk = () => { const im = IMG.fx2_bits; if (BIT_OLD) return false; if (ok(im)) return true; const l = imageLoads.get(im); if (l) l.start(); return false; };
function drawBit(i, x, y, z, a = 1) { const im = IMG.fx2_bits, c = im.naturalHeight, a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; ctx.drawImage(im, i * c, 0, c, c, x - z / 2, y - z / 2, z, z); ctx.globalAlpha = a0; }

const CUE_OLD = /[?&]cue=old(?:&|$)/.test(location.search), CUE_ART = /[?&]cue=a(?:&|$)/.test(location.search) ? 'fx2_dodge' : 'fx2_dodge_b';
const CUE = { ghosts: [3, 6, 10, 15], ghostLife: .42, slow: .1, slowMini: .16, wind: .42, windD: 104, twist: .3, icon: .7, iconH: 38, fly: .55, corpse: .75 };
/* 지나온 자리: 매 틱 한 칸씩(최근 20칸) */
function cueTick(dt) {
  const g = game, p = g.p; if (!p) return;
  const T_ = p.trail || (p.trail = []); T_.unshift({ x: p.x, y: p.y, f: heroFrame(p), flip: p.flip }); if (T_.length > 20) T_.pop();
}
/* 화면 시계로 흐른다(멈칫 · 느려짐 동안에도 연출은 끝까지) */
function cueClock(dt) {
  const g = game, p = g.p; if (!p) return; hiClock(dt);
  if (p.ghostT > 0) p.ghostT -= dt; if (p.twistT > 0) p.twistT -= dt;
  if (g.cues) { for (const c of g.cues) { c.t += dt; if (c.type === 'icon' && c.into && c.t >= c.life && !c.end) { c.end = true; g.fx.push({ type: 'ring', x: p.x, y: p.y - 8, r: 44, col: 'rgba(255,226,120,.95)', t: 0, life: .3 }); } } g.cues = g.cues.filter(c => c.t < c.life); }
  const po = g.portal; if (po && po.openT !== undefined) { if ((po.openT -= dt) <= 0) { if (!po.k) sfx.door(); po.k = Math.min(1, (po.k || 0) + dt * 4); if (po.k >= 1) delete po.openT; } }   // v103 펑 한 뒤에 포탈이 열린다
  if (g.room) for (const it of g.room.items || []) if (it.nope > 0) it.nope -= dt;
}
const addCue = c => { (game.cues || (game.cues = [])).push({ t: 0, ...c }); };
/* 피함. from = 나를 노린 쪽의 x(그 반대로 몸을 비튼다), big = 보스의 큰 한 방 */
function dodgeCue(from, big = false) {
  const g = game, p = g.p, dir = from === undefined || from === p.x ? (p.face || 1) : p.x < from ? -1 : 1;
  const T_ = p.trail || [], moved = T_.length > 12 && Math.hypot(T_[12].x - p.x, T_[12].y - p.y) > 26, f = heroFrame(p);
  // 움직이며 피했으면 진짜 지나온 자리, 서서 피했으면 노린 쪽으로 흘려 놓은 잔상(몸이 빠져나온 자취)
  p.ghosts = CUE.ghosts.map((n, i) => moved && T_[n] ? { ...T_[n] } : { x: p.x - dir * (13 + i * 13), y: p.y, f, flip: p.flip });
  p.ghostT = CUE.ghostLife; p.twistT = CUE.twist; p.twistD = dir; p.squash = -.16;
  g.slowT = Math.max(g.slowT || 0, big ? CUE.slowMini : CUE.slow);
  addCue({ type: 'wind', x: p.x, y: p.y - 4, dir, life: CUE.wind, follow: true, D: CUE.windD * (big ? 1.25 : 1) }); sfx.flap(); vibrate(big ? 20 : 10);
}
/* 효과가 켜진 그림. img = IMG 이름, into = 몸으로 들어감(아니면 그 자리에서 사라짐) */
function iconCue(img, x, y, { h = CUE.iconH, into = true, life = CUE.icon } = {}) { addCue({ type: 'icon', img, x, y, h, into, life, follow: x === undefined }); }
/* 회복: 하트 n개가 (x, y)에서 체력 막대로 */
function healCue(x, y, n = 3) { for (let i = 0; i < n; i++) addCue({ type: 'heart', x: x + (i - (n - 1) / 2) * 9, y, life: CUE.fly + i * .09, wait: i * .09 }); }
function nopeCue(it) { it.nope = .42; sfx.empty(); vibrate(15); }
const nopeX = it => it.nope > 0 ? Math.sin(it.nope * 52) * 5 * (it.nope / .42) : 0;
const twistAng = p => p.twistT > 0 ? Math.sin(Math.PI * clamp(1 - p.twistT / CUE.twist, 0, 1)) * .6 * (p.twistD || 1) : 0;
/* 주인공 뒤: 잔상(흰 그림자) · 바람 고리 */
function drawCueBack() {
  const g = game, p = g.p, s = view.s; if (!p) return;
  if (p.ghostT > 0 && p.ghosts) {
    const M = HERO_META[p.god], k = s / PX, u = p.ghostT / CUE.ghostLife;
    p.ghosts.forEach((q, i) => {
      const im = IMG[`h_${p.god}_${q.f}`], wim = IMG[`h_${p.god}_${q.f}_w`], fr = M.frames[q.f] || M.frames.idle, a = u * (.62 - i * .12); if (a <= 0 || !ok(im)) return;
      ctx.save(); ctx.translate(wx(q.x), wy(q.y + p.h / 2)); ctx.scale(q.flip < 0 ? -1 : 1, 1); const gy = q.f !== 'idle' && p.onGround ? M.pivy - fr.bottom : 0;
      ctx.globalAlpha = a; ctx.drawImage(im, -M.pivx * k, (-M.pivy + gy) * k, M.cw * k, M.ch * k);
      if (ok(wim)) { ctx.globalAlpha = a * .7; ctx.drawImage(wim, -M.pivx * k, (-M.pivy + gy) * k, M.cw * k, M.ch * k); } ctx.restore();
    });
    ctx.globalAlpha = 1;
  }
  for (const c of g.cues || []) if (c.type === 'wind') {
    const im = IMG[CUE_ART]; if (!ok(im)) continue; const cs = im.naturalHeight, n = Math.round(im.naturalWidth / cs), k = c.t / c.life, i = Math.min(n - 1, k < .05 ? 0 : 1 + Math.floor((k - .05) / .95 * (n - 1)))   /* 가장 밝은 고리가 바로 뜨게(채점: 0.1초 늦음) */, D = c.D * s * (.86 + .24 * k);
    ctx.save(); ctx.translate(wx(p.x), wy(p.y - 4)); if (c.dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, i * cs, 0, cs, cs, -D / 2, -D / 2, D, D); ctx.restore();
  }
}
/* v103 쓰러지는 중간 보스: 지친 표정으로 떨며 부푼다 */
function miniCorpse(b, hh) {
  if (CUE_OLD) return false; const im = bossFaceImg(b, 'tired'); if (!ok(im)) return false;
  addCue({ type: 'corpse', im, x: b.x, y: b.y, w: b.w, life: CUE.corpse + .2 }); [.04, .27, .5].forEach((t, i) => later(t, () => { inkBurst(b.x + (i - 1) * b.w * .25, b.y - hh * (.35 + i * .15), 9 + i * 5, [b.def.col[0], b.def.col[1]], false); sfx.hit(); game.shake = Math.max(game.shake, 6); })); return true;
}
function drawCorpse() {
  const s = view.s; for (const c of game.cues || []) if (c.type === 'corpse') { const k = Math.min(1, c.t / CUE.corpse), pf = [.04, .27, .5].reduce((a, t) => a + (c.t > t ? .06 + .1 * Math.max(0, 1 - (c.t - t) / .14) : 0), 0), w = c.w * s * (1 + pf), h = w * c.im.naturalHeight / c.im.naturalWidth, j = Math.sin(c.t * 75) * (1.5 + 3 * k) * s; ctx.drawImage(c.im, wx(c.x) - w / 2 + j, wy(c.y) - h * (1 + .05 * k), w, h * (1 + .05 * k)); }
}
/* 주인공 앞: 켜진 그림 */
function drawCueFront() {
  const g = game, p = g.p, s = view.s; if (!p) return;
  for (const c of g.cues || []) if (c.type === 'icon') {
    const im = IMG[c.img]; if (!ok(im)) continue; const k = c.t / c.life, pop = k < .16 ? 1.35 * (k / .16) : k < .28 ? 1.35 - .35 * (k - .16) / .12 : 1, go = c.into ? clamp((k - .68) / .32, 0, 1) : 0, e = go * go;
    const x = c.follow ? p.x : c.x, y0 = (c.follow ? p.y - 62 : c.y) - Math.min(1, k * 5) * 6, X = wx(x + (p.x - x) * e), Y = wy(y0 + (p.y - 8 - y0) * e), h = c.h * s * pop * (1 - .75 * e), w = h * im.naturalWidth / im.naturalHeight;
    ctx.globalAlpha = c.into ? 1 - e * .5 : clamp((1 - k) / .3, 0, 1); ctx.drawImage(im, X - w / 2, Y - h / 2, w, h);
    const sp = IMG.fx2_spark; if (k > .1 && k < .6 && ok(sp)) { const cs = sp.naturalHeight; for (let i = 0; i < 4; i++) { const a = i * 1.571 + c.t * 3, r = (18 + 26 * k) * s, D = 13 * s * (1 - k); ctx.drawImage(sp, 0, 0, cs, cs, X + Math.cos(a) * r - D / 2, Y + Math.sin(a) * r - D / 2, D, D); } }
    ctx.globalAlpha = 1;
  }
}
/* v108 고른 카드로 오른 숫자: 몸 위에서 그림 + 숫자가 앞 값 → 뒤 값으로 굴러 오르고 톡 커진 뒤 사라진다 */
function drawCueStat() {
  const g = game, p = g.p, s = view.s; if (!p) return;
  for (const c of g.cues || []) if (c.type === 'stat') c.list.forEach((q, i) => {
    const t = c.t - i * .12; if (t < 0) return; const im = IMG[q.img], k = clamp((t - .28) / .34, 0, 1), v = Math.round(q.a + (q.b - q.a) * (1 - Math.pow(1 - k, 2))), pop = t < .12 ? t / .12 * 1.15 : t > .62 && t < .8 ? 1 + .3 * Math.sin(Math.PI * (t - .62) / .18) : 1, out = clamp((c.life - c.t) / .22, 0, 1), fs = 21 * s * pop, H = 26 * s * pop, tx = v + q.u;
    ctx.font = `${fs}px ${FONT}`; const w = ctx.measureText(tx).width, W = H + 4 * s + w, X = clamp(wx(p.x) - W / 2, 8 * s, view.W - W - 8 * s), Y = Math.max(wy(p.y - 70) - (c.list.length - 1 - i) * 30 * s, view.safeT + 78 * s + i * 30 * s);
    ctx.globalAlpha = out; if (ok(im)) ctx.drawImage(im, X, Y - H / 2, H, H * im.naturalHeight / im.naturalWidth); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 5 * s; ctx.strokeStyle = '#3a2408'; ctx.strokeText(tx, X + H + 4 * s, Y); ctx.fillStyle = k >= 1 ? '#ffe27a' : '#ffffff'; ctx.fillText(tx, X + H + 4 * s, Y); ctx.textAlign = 'center'; ctx.globalAlpha = 1;
  });
}
/* HUD 앞: 체력 막대로 나는 하트 */
function drawCueHud() {
  const g = game, s = view.s, im = IMG.ui_heart; if (!g.cues || !ok(im)) return;
  for (const c of g.cues) if (c.type === 'heart') {
    const t = c.t - c.wait; if (t < 0) continue; const k = clamp(t / CUE.fly, 0, 1), e = k * k * (3 - 2 * k), x1 = 105 * s, y1 = view.safeT + 17 * s, X = wx(c.x) + (x1 - wx(c.x)) * e + Math.sin(Math.PI * k) * 16 * s * (c.wait * 11 - 1), Y = wy(c.y) + (y1 - wy(c.y)) * e, D = (32 - 11 * k) * s * (k < .15 ? k / .15 : 1);
    ctx.globalAlpha = k > .92 ? (1 - k) / .08 : 1; ctx.drawImage(im, X - D / 2, Y - D / 2, D, D); ctx.globalAlpha = 1;
  }
}
/* 헛친 보스의 머리 위 별. y = 머리 위 끝(월드), w = 몸 폭 */
function drawDizzy(x, y, w, left) {
  const im = IMG.fx2_dizzy; if (!ok(im)) return false; const cw = im.naturalWidth / 8, ch = im.naturalHeight, s = view.s, i = Math.floor(game.t * 11) % 8, W_ = clamp(w * .95, 58, 130) * s, H_ = W_ * ch / cw, out = clamp(left / .3, 0, 1);
  ctx.globalAlpha = out; ctx.drawImage(im, i * cw, 0, cw, ch, wx(x) - W_ / 2, wy(y) - H_ * .56, W_, H_); ctx.globalAlpha = 1; return true;
}
/* 예전 알림 글자. ?cue=old 일 때만 띄우고 true를 돌려준다 */
function cueText(...a) { if (!CUE_OLD) return false; popup(...a); return true; }
/* 보스 분노: 화면 가장자리가 붉게 두 번 뛰고, 몸에서 붉은 고리, 몸 윤곽이 붉게 남는다(drawBoss 윤곽) */
function rageCue(b) { if (CUE_OLD) return; const g = game, hh = b.drawH || b.h; const l = imageLoads.get(IMG.eel_rage); if (l) l.start(); later(.2, () => { if (b.state !== 'dead') addCue({ type: 'edge', life: 1.15 }); }); for (const [r, d] of [[120, .22], [190, .34]]) later(d, () => { if (b.state === 'dead') return; if (r < 150) { b.sy = 1.28; b.sx = 1.12; g.shake = Math.max(g.shake, 12); } if (g.boss === b) g.fx.push({ type: 'ring', x: b.x, y: b.y - hh * .5, r, col: 'rgba(255,70,80,.95)', t: 0, life: .5 }); }); b.sy = .72; b.sx = 1.2; }   // 웅크림 0.22초 → 부풀며 고리
function drawCueEdge() { const im = IMG.eel_rage; if (!game.cues || !ok(im)) return; for (const c of game.cues) if (c.type === 'edge') { const k = c.t / c.life, a = Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k * .5), z = 1.12 - .1 * a; ctx.save(); ctx.globalAlpha = a; ctx.translate(view.W / 2, view.H / 2); ctx.scale(z, z); ctx.drawImage(im, -view.W / 2, -view.H / 2, view.W, view.H); ctx.restore(); } }
/* 경고 띠 안: 'WARNING' 글 대신 뿔 달린 해골 셋이 차례로 쿵(가운데가 크다) */
function warnSkulls(cy, k, t) {
  const im = IMG.ui_skull, s = view.s; if (!ok(im)) return false; const a0 = ctx.globalAlpha;
  for (const [i, dx, h] of [[0, 0, 62], [1, -92, 42], [2, 92, 42]]) { const u = clamp((t - i * .1) / .18, 0, 1), z = u < 1 ? 2 - u : k, H_ = h * s * z, w = H_ * im.naturalWidth / im.naturalHeight; ctx.globalAlpha = a0 * u; ctx.drawImage(im, view.W / 2 + dx * s - w / 2, cy - H_ / 2, w, H_); }
  ctx.globalAlpha = a0; return true;
}
/* 봉인 바닥: 잡은 괴물에서 금빛이 문장으로 날아가 금이 자란다 */
function soulCue(x, y, tx, ty) { for (let i = 0; i < 3; i++) addCue({ type: 'soul', x, y, tx, ty, wait: i * .05, life: .42 + i * .05, a: (i - 1) * 46 }); }
function drawCueSoul() { const sp = IMG.fx2_spark, s = view.s; if (!game.cues || !ok(sp)) return; const cs = sp.naturalHeight; for (const c of game.cues) if (c.type === 'soul' && c.t > c.wait) for (let q = 0; q < 3; q++) { const k = clamp((c.t - c.wait - q * .03) / .4, 0, 1); if (k <= 0) continue; const e = k * k, x = c.x + (c.tx - c.x) * e + Math.sin(Math.PI * k) * c.a, y = c.y + (c.ty - c.y) * e - Math.sin(Math.PI * k) * 30, D = (24 - q * 7) * s; ctx.drawImage(sp, 0, 0, cs, cs, wx(x) - D / 2, wy(y) - D / 2, D, D); } }
/* v102 쓰러짐(흐름서 M-11): 예전엔 몸이 바로 사라지고 1초 동안 빈 화면. 이제 맞은 자리에서 하얗게 0.12초 멈칫 → 뒤집히며 튀어 올랐다가 화면 아래 심연으로 떨어진다 → 결과 화면에서 위에서 떨어져 주저앉음(res_lose)으로 이어진다. 누르면 그대로 진행(기다림 1.0 → 1.15초) */
function deathStart() { const g = game, p = g.p; g.dieS = null; if (CUE_OLD || !p) return; g.overT = 1.15; g.dieS = { t: 0, x: p.x, y: p.y, vx: clamp(p.vx, -120, 120) * .7 + (p.x < WORLD_W / 2 ? 34 : -34), vy: -560, rot: 0, dir: p.face > 0 ? -1 : 1, puff: 0 }; p.hitFlash = .12; p.hurtT = 9; p.spin = 0; p.tilt = 0; }
function deathTick(dt) {
  const g = game, d = g.dieS, p = g.p; d.t += dt; if (d.t < .12) return; p.hitFlash = 0;
  d.vy += 2300 * dt; d.x = clamp(d.x + d.vx * dt, 20, WORLD_W - 20); d.y += d.vy * dt; d.rot += d.dir * 7.5 * dt; if ((d.puff -= dt) <= 0 && d.vy > -200) { d.puff = .07; puff(d.x, d.y - 8, 1, 5, 6); if (d.vy > 0) feathers(d.x, d.y - 20, 1, 60); }
}
function drawDying() {
  const g = game, d = g.dieS, p = g.p, s = view.s, o = [p.x, p.y, p.inv, p.squash, p.suck, p.onGround], x = wx(d.x), y = wy(d.y) - 4 * s, z = d.t < .12 ? 1.12 : 1;
  p.x = d.x; p.y = d.y; p.inv = 0; p.suck = 0; p.onGround = false; p.squash = 0; ctx.save(); ctx.translate(x, y); ctx.rotate(d.rot); ctx.scale(z, z); ctx.translate(-x, -y);
  try { drawHero(); } finally { ctx.restore(); [p.x, p.y, p.inv, p.squash, p.suck, p.onGround] = o; }
}
