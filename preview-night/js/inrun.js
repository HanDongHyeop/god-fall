/* v91(2026-12-23) 판 안에 남아 있던 코드 도형 → 그린 그림 한 장(assets/ui/fx2/inrun.webp). 흐름서 M-32.
   그림 만들기 · 자르기 = _기획/GOD FALL/출시점검/남은도형_2026-12-23/cut_kit.py (INR 자리표도 그 도구가 고쳐 쓴다).
   코드는 자리 · 크기 · 투명도 · 장 넘기기만 맡는다. 그림을 못 받았으면 부르는 쪽이 옛 도형으로 그린다 */
const INR = {"plate":[0,0,987,150],"plateR":[0,152,987,150],"plateG":[0,304,987,150],"panel":[0,456,378,150],"aim0":[380,456,132,132],"aim1":[514,456,132,132],"aim2":[648,456,132,132],"aim3":[782,456,132,132],"aim4":[0,608,132,132],"aim5":[134,608,132,132],"fl0":[268,608,116,131],"fl1":[386,608,116,131],"fl2":[504,608,116,131],"fl3":[622,608,116,131],"fl4":[740,608,116,131],"fl5":[858,608,116,131],"bub":[0,742,249,104],"ped0":[251,742,145,84],"ped1":[398,742,145,84],"ped2":[545,742,145,84],"ped3":[692,742,145,84],"pedN":[839,742,145,84],"don0":[0,848,81,84],"don1":[83,848,81,84],"don2":[166,848,81,84],"chev":[249,848,192,72],"hz2":[443,848,258,66],"puf1":[703,848,95,65],"hz1":[0,934,276,62],"hz0":[278,934,303,60],"ps0":[583,934,145,44],"ps1":[730,934,136,44],"ps2":[868,934,151,44],"puf0":[0,998,48,42],"ray":[50,998,360,42],"mbar":[412,998,244,40],"thorn":[658,998,86,40],"trap0":[746,998,210,40],"trap1":[0,1042,210,40],"puf2":[212,1042,121,40],"coal":[335,1042,126,40],"tapeY":[463,1042,192,40],"tapeR":[657,1042,192,40],"gem1":[851,1042,34,34],"gem2":[887,1042,34,34],"gem3":[923,1042,34,34],"gem4":[959,1042,34,34],"seal":[0,1084,177,34],"puf3":[179,1084,77,24],"strk":[258,1084,220,22],"strkG":[480,1084,220,22]};
const INR_CUT = {"plate":[92,495,495,14,136],"bub":[22,87,105,140,6],"panel":[46,105,275],"mbar":[26,22,9],"gem":[20,0]};
FX_ART.unshift(loadImg('fx2_inrun', 'assets/ui/fx2/inrun.webp', true));   // 판 필수 그림을 다 받은 뒤 맨 먼저
const inrOk = () => ok(IMG.fx2_inrun);
/* v93 오너가 B(밝은 양피지)로 확정 → 판 · 말풍선 위 글자는 어두운 잉크색, 검은 테두리 없음. 그림이 아직 없으면(옛 어두운 도형) 예전 밝은 글자 */
const INK = { body: '#3d1f0c', sub: '#7a3f12', red: '#a5121f', tier: { 일반: '#17692b', 희귀: '#1a4fae', 영웅: '#7a1fb0', 전설: '#9a4a00' }, zone: { dark: '#944400', water: '#0b5f8a', spike: '#ad1638' } };
const inkCol = (dark, light) => inrOk() ? dark : light;
function inkText(t, x, y, dark, light, lw) { if (!inrOk()) return textOut(t, x, y, light, lw); ctx.fillStyle = dark; ctx.fillText(t, x, y); }
function inr(k, x, y, w, h) { const b = INR[k]; ctx.drawImage(IMG.fx2_inrun, b[0], b[1], b[2], b[3], x, y, w, h); }
// 그림 속 일부(sx, sy, sw, sh = 그 그림 안 자리)
function inrCut(b, sx, sy, sw, sh, x, y, w, h) { if (w > 0 && h > 0) ctx.drawImage(IMG.fx2_inrun, b[0] + sx, b[1] + sy, sw, sh, x, y, w, h); }
// 가로로만 늘리기: 왼끝 · 늘어남 · 가운데 장식 · 늘어남 · 오른끝. 끝과 장식은 찌그러지지 않는다
function inrRow(b, cap, o0, o1, sy, sh, x, y, w, h, k) {
  const c = Math.min(w / 2, cap * k), ow = Math.min(w - c * 2, (o1 - o0) * k), m = (w - c * 2 - ow) / 2, e = .5;
  inrCut(b, cap, sy, (ow > 0 ? o0 : b[2] / 2) - cap, sh, x + c - e, y, m + e * 2, h); inrCut(b, ow > 0 ? o1 : b[2] / 2, sy, b[2] - cap - (ow > 0 ? o1 : b[2] / 2), sh, x + c + m + ow - e, y, m + e * 2, h);
  if (ow > 0) inrCut(b, o0, sy, o1 - o0, sh, x + c + m, y, ow, h);
  inrCut(b, 0, sy, cap, sh, x, y, c, h); inrCut(b, b[2] - cap, sy, cap, sh, x + w - c, y, c, h);
}
/* 이름 띠: cy = 글이 놓이는 가운데, bh = 글 놓이는 면의 높이(장식은 그 밖으로 나온다) */
function inrPlate(key, cx, cy, w, bh) {
  const b = INR[key], C = INR_CUT.plate, k = bh / (C[4] - C[3]);
  inrRow(b, C[0], C[1], C[2], 0, b[3], cx - w / 2, cy - (C[3] + C[4]) / 2 * k, w, b[3] * k, k);
}
/* 말풍선: 가운데(cx, cy) · 폭 · 높이, tx = 꼬리 자리(가운데에서 옆으로). 모서리는 늘 같은 배율 */
function inrBub(cx, cy, w, h, tx = 0, s = view.s) {
  const b = INR.bub, C = INR_CUT.bub, k = Math.min(.36 * s, h / (C[0] * 2 + 4)), x = cx - w / 2, y = cy - h / 2, c = C[0], cd = c * k, bw = b[2], H0 = C[1], mw = C[2] - c;   // C = [모서리, 몸 높이, 꼬리 왼쪽, 꼬리 오른쪽]
  for (const [sy, sh, dy, dh] of [[0, c, y, cd], [c, H0 - c * 2, y + cd, h - cd * 2], [H0 - c, c, y + h - cd, cd]]) {
    inrCut(b, c, sy, mw, sh, x + cd - .5, dy, w - cd * 2 + 1, dh + (sy ? 0 : .5)); inrCut(b, 0, sy, c, sh, x, dy, cd, dh); inrCut(b, bw - c, sy, c, sh, x + w - cd, dy, cd, dh);
  }
  const tw = (C[3] - C[2]) * k, lim = w / 2 - cd - tw / 2; if (lim < 0) return; const X = cx + clamp(tx, -lim, lim);
  inrCut(b, C[2], H0 - C[4], C[3] - C[2], b[3] - H0 + C[4], X - tw / 2, y + h - C[4] * k, tw, (b[3] - H0 + C[4]) * k);
}
/* 설명 틀 */
function inrPanel(x, y, w, h, s = view.s, grade = 0) {   // grade 1~4 = 위 · 아래 보석을 등급색으로
  const b = INR.panel, C = INR_CUT.panel, k = .34 * s, c = C[0], cd = c * k;
  inrRow(b, c, C[1], C[2], c, b[3] - c * 2, x, y + cd - .5, w, h - cd * 2 + 1, k); inrRow(b, c, C[1], C[2], 0, c, x, y, w, cd, k); inrRow(b, c, C[1], C[2], b[3] - c, c, x, y + h - cd, w, cd, k);
  if (grade > 0) { const [gy, both] = INR_CUT.gem, z = both ? 1.3 : 1, g = INR['gem' + grade], gw = g[2] * k * z, gh = g[3] * k * z; for (const cy of both ? [y + gy * k, y + h - gy * k] : [y + gy * k]) inr('gem' + grade, x + w / 2 - gw / 2, cy - gh / 2, gw, gh); }
}
/* 경고 테이프(빗금): 가로로 흐른다 */
function inrTape(key, x, y, len, h, off = 0) { const b = INR[key], per = h * b[2] / 4 / b[3] * 1.0, o = ((off % per) + per) % per; ctx.save(); ctx.beginPath(); ctx.rect(x, y, len, h); ctx.clip(); for (let q = x - per + o; q < x + len; q += per * 3) inrCut(b, b[2] / 8, 1, b[2] / 4 * 3, b[3] - 2, q, y, per * 3 + .5, h); ctx.restore(); }
/* 괴물 머리 위 체력 막대: 작아도 읽히게 틀은 굵고 단순하게 */
function inrMonBar(x, y, w, h, k) {
  const b = INR.mbar, C = INR_CUT.mbar, q = h / b[3], ix = C[1] * q, iy = C[2] * q;
  inrRow(b, C[0], b[2] / 2, b[2] / 2, 0, b[3], x, y, w, h, q);
  if (k > 0) { const iw = w - ix * 2, ih = h - iy * 2; slice3(IMG.fx2_fill_red, x + ix, y + iy, Math.max(ih * .5, iw * clamp(k, 0, 1)), ih, .3); }
}
/* 조준 고리(나타날 자리 · 터질 자리 · 능력 예고 · 소환수 모으기): 색은 6벌 중 가까운 것 */
const AIM_HUE = [355, 28, 70, 195, 275, 330, -1];
function inrAim(x, y, r, col, rot = 0) { let i = hueNear(col, AIM_HUE); if (i > 5) i = 0; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); inr('aim' + i, -r, -r, r * 2, r * 2); ctx.restore(); }
/* 화살 무늬 경고 띠를 (0,0)에서 오른쪽으로 len × h 만큼 깐다. off = 흐르는 양(px). 높으면 여러 줄 */
function inrChev(key, x, y, len, h, off = 0, max = 44) {
  const b = INR[key], n = Math.max(1, Math.round(h / (max * view.s))), rh = h / n, u = b[2] / 4, per = Math.max(rh * u / b[3], 4), R = v => Math.round(v * view.dpr) / view.dpr, st = Math.max(1, R(per * 3)), o = R(((off % per) + per) % per);   // 반투명으로 겹치면 이음선이 보인다 → 기기 픽셀에 맞춰 겹치지 않게
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, len, h); ctx.clip();
  for (let r = 0; r < n; r++) for (let q = R(x) - R(per) + o; q < x + len; q += st) inrCut(b, u * .5, 1, u * 3, b[3] - 2, q, y + r * rh, st, rh);
  ctx.restore();
}
/* 불꽃 6장: (x, y) = 밑동 가운데, h = 불꽃 높이. kx = 가로 배율(횃불은 1보다 좁게) */
function inrFlame(x, y, h, t, kx = 1, lean = 0) {
  const b = INR.fl0, i = ((Math.floor(t * 11) % 6) + 6) % 6, H = h * 1.3, w = H * b[2] / b[3] * kx;
  if (!lean) { inr('fl' + i, x - w / 2, y - H, w, H); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); inr('fl' + i, -w / 2, -H, w, H); ctx.restore();
}
/* 예고 · 고리 · 먼지 · 속도 줄: render.js drawFx2 · engine.js drawFx가 먼저 물어본다. 그렸으면 true */
const PUF_K = [.95, .94, .98, .8];
function inrFx(f, k, x, y, s) {
  const t = f.type; if (!inrOk()) return false;
  if (t === 'warn') {
    const X = wx(f.x0), Y = wy(f.y0), w = (f.x1 - f.x0) * s, h = (f.y1 - f.y0) * s; ctx.globalAlpha = f.back && f.life - f.t < .22 ? .95 : .3 + Math.abs(Math.sin(f.t * 16)) * .38;   /* v97 보스 띠는 오기 직전 0.22초 동안 가장 진하게 멈춘다 */
    if (f.up) { ctx.save(); ctx.translate(X, Y + h); ctx.rotate(-Math.PI / 2); inrChev('chev', 0, 0, h, w, f.t * 60 * s); ctx.restore(); }   // v97 아래에서 위로 올라오는 공격 = 화살표도 위로
    else if (w >= h) inrChev('chev', X, Y, w, h, f.t * 60 * s); else { ctx.save(); ctx.translate(X + w, Y); ctx.rotate(Math.PI / 2); inrChev('chev', 0, 0, h, w, f.t * 60 * s); ctx.restore(); }   // 세로 띠 = 아래로
    ctx.globalAlpha = 1; return true;
  }
  if (t === 'warnRay') { ctx.save(); ctx.translate(x, y); ctx.rotate(f.a); ctx.globalAlpha = .32 + Math.abs(Math.sin(f.t * 16)) * .4; inrChev('chev', 0, -f.w / 2 * s, f.len * s, f.w * s, f.t * 90 * s); ctx.restore(); return true; }
  if (t === 'mark') { ctx.globalAlpha = .62 + Math.abs(Math.sin(f.t * 18)) * .38; inrAim(x, y, f.r * s * (1.6 - k * .7), f.col || '#ff5068', k * .8); ctx.globalAlpha = 1; return true; }
  if (t === 'puff') {   // 작은 뭉치 → 큰 뭉치 → 갈라짐 → 알갱이
    const i = k < .16 ? 0 : k < .5 ? 1 : k < .8 ? 2 : 3, b = INR['puf' + i], w = f.r * s * [1.7, 2.9, 3.5, 2.6][i], h = w * b[3] / b[2]; if (f.fx_ === undefined) f.fx_ = Math.random() < .5 ? -1 : 1;
    ctx.globalAlpha = PUF_K[i]; if (f.fx_ > 0) inr('puf' + i, x - w / 2, y - h / 2, w, h); else { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); inr('puf' + i, -w / 2, -h / 2, w, h); ctx.restore(); } ctx.globalAlpha = 1; return true;
  }
  if (t === 'line') { const w = 74 * s * (1 - k * .3), h = 13 * s * (1 - k); inr('strk', x - w / 2, y - h / 2, w, h); return true; }
  if (t === 'streak') { ctx.save(); ctx.translate(x, y - f.l * s / 2); ctx.rotate(Math.PI / 2); ctx.globalAlpha = (1 - k) * .8; inr('strk', -f.l * s * .6, -2.6 * s, f.l * s * 1.2, 5.2 * s); ctx.restore(); return true; }
  if (t === 'ray' && !f.kill) { const d0 = f.l * s * (.25 + k * .6), d1 = f.l * s * (.55 + k * .55), h = (9 * (1 - k) + 1) * s; ctx.save(); ctx.translate(x, y); ctx.rotate(f.a); inr('strk', d0, -h / 2, d1 - d0, h); ctx.restore(); return true; }
  if (t === 'gust' || t === 'gustHand') {   // 발밑 · 손끝 바람 = 그린 흰 고리를 눕혀 퍼뜨린다(붓 고리 장)
    const im = IMG.fx2_ring_white; if (!ok(im)) return false; const cs = im.naturalHeight, hand = t === 'gustHand', r = hand ? (9 + k * 12) * s : f.r * s * (.4 + k * .9), D = r / .4; ctx.save(); ctx.translate(x, y + (hand ? 6 : 7) * k * s); ctx.scale(1, hand ? .42 : .34); ctx.globalAlpha = (1 - k) * .95; ctx.drawImage(im, (k < .2 ? 1 : 2) * cs, 0, cs, cs, -D / 2, -D / 2, D, D); ctx.restore(); return true;
  }
  return false;
}
const g_t = () => game.t;
/* 꺼진 횃불: 숯불이 숨 쉬듯 밝아지고 가운데 불씨가 반짝인다(어둠 속에서도 찾아갈 수 있게). b = 0~1 */
function inrCoal(x, y, b) {
  const s = view.s, w = 26 * s, h = 9.5 * s, sp = IMG.fx2_spark; ctx.globalAlpha = 1; inr('coal', x - w / 2, y - h / 2, w, h); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .3 + .5 * b; inr('coal', x - w / 2, y - h / 2, w, h);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .35 + .45 * b; inrFlame(x, y + 2.5 * s, (4 + 2.5 * b) * s, game.t * .7 + x * .01, 1); if (ok(sp)) { const cs = sp.naturalHeight, D = (10 + 5 * b) * s; ctx.globalAlpha = .1 + .35 * b; ctx.drawImage(sp, 0, 0, cs, cs, x - D / 2, y - 3 * s - D / 2, D, D); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
/* 바닥 장판(불 · 독 · 얼음): 예고 = 낮고 흐리게 깜박, 켜지면 다 자란다 */
const HAZ_ART = { fire: 'hz0', poison: 'hz1', ice: 'hz2' };
function inrHaz(h, x, y, w, fade) {
  const s = view.s, k = HAZ_ART[h.kind], b = INR[k], n = Math.max(1, Math.round(w / (74 * s))), u = w / n, arm = h.t < h.arm, live = h.kind === 'ice' ? 1 : 1 + .1 * Math.sin(game.t * 11 + h.x0);
  const H = u * b[3] / b[2] * 1.12 * (arm ? .42 : Math.min(1, .5 + (h.t - h.arm) * 7) * live); ctx.globalAlpha = (arm ? .55 + Math.abs(Math.sin(h.t * 22)) * .45 : 1) * fade;
  if (arm) { ctx.globalAlpha = (.45 + Math.abs(Math.sin(h.t * 22)) * .5) * fade; inrTape('tapeR', x, y - 6 * s, w, 7 * s, h.t * 40 * s); ctx.globalAlpha = .75 * fade; }   // 예고 = 빨간 빗금(화살은 '공격이 나가는 방향'에만 쓴다)
  for (let i = 0; i < n; i++) { const X = x + i * u; if (h.kind === 'fire' && Math.floor(game.t * 7 + i) % 2) { ctx.save(); ctx.translate(X + u, 0); ctx.scale(-1, 1); inr(k, 0, y - H + 2 * s, u + .5, H); ctx.restore(); } else inr(k, X, y - H + 2 * s, u + .5, H); }
  ctx.globalAlpha = 1;
}
/* 숨 도넛(오너: 흰 바탕 + 줄어드는 하늘색, 30% 아래 빨강). 줄어드는 몫만 부채꼴로 가려 그린다 */
function inrDonut(x, y, d, k, low) {
  inr('don0', x - d / 2, y - d / 2, d, d); if (k <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, d, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(.9999, k)); ctx.closePath(); ctx.clip(); inr(low ? 'don2' : 'don1', x - d / 2, y - d / 2, d, d); ctx.restore();
}
