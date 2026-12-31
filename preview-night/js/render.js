/* 세계·HUD 그리기. 아이폰 방어: 오프스크린 캔버스를 쓰지 않고 흰 실루엣도 파일로 그린다 */
'use strict';

function drawSky() {
  if (game.fall) { fallSky(); return; }   // v95 두 구역의 하늘이 이어진다(endless.js)
  const bgCam = game.cam + (game.eel && game.eel.bgOff || 0), { W, H } = view, s = view.s, g = game, B = g.biome, d = clamp(g.cam / Math.max(g.levelH, 1), 0, 1), sky = bimg('bg_sky');
  ctx.fillStyle = B.ink; ctx.fillRect(0, 0, W, H);
  if (ok(sky)) {
    const h = Math.ceil(sky.naturalHeight * W / sky.naturalWidth), y0 = -Math.round(bgCam * .12 * s) % h;
    for (let y = y0; y < H; y += h) ctx.drawImage(sky, 0, y, W, h + 1);
  }
  // 몬스터와 구분되도록 가운데에 옅은 안개를 깐다. 깊어질수록 가장자리가 어두워진다
  const fg = ctx.createLinearGradient(0, 0, W, 0); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.5, B.fog); fg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
  const dk = ctx.createLinearGradient(0, 0, 0, H); dk.addColorStop(0, `rgba(6,6,16,${.04 + d * .1})`); dk.addColorStop(1, `rgba(6,6,16,${.12 + d * .2})`);
  ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H);
  // 먼 조각: 가운데를 비우고 양옆에만
  const par = bgCam * .3 * s, gap = 280 * s;
  for (let i = Math.floor(par / gap) - 1; i * gap - par < H + 80 * s; i++) {
    const R = rng(i * 733 + 5 + B.id.charCodeAt(1) * 91), im = bimg('bg_r' + (1 + Math.floor(R() * 4))), left = R() < .5;
    if (!ok(im)) continue;
    const w = im.naturalWidth / 3.2 * s * (.8 + R() * .3), h = w * im.naturalHeight / im.naturalWidth, x = left ? 60 * s + R() * 14 * s : W - 60 * s - R() * 14 * s, y = i * gap - par + R() * gap * .4;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .34; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
  }
  ctx.globalAlpha = 1;
  const dustScroll = bgCam * s; ctx.fillStyle = B.fog.replace(/[\d.]+\)$/, '.5)');
  for (const m of g.dust) {
    const dy = ((m.y * s - dustScroll * m.z) % H + H) % H, stretch = g.p ? clamp(g.p.vy / T.maxFall, 0, 1) : 0;
    ctx.fillRect(m.x * s, dy, m.r * s, m.r * s + stretch * 13 * m.z * s);
  }
}
function drawDecor() {
  const s = view.s;
  for (const c of game.decor) {
    artB = c.B || null; const im = bimg(c.n); artB = null; if (!ok(im)) continue;
    const y = wy(c.y); if (y < -60 || y > view.H + 60) continue;
    const h = 36 * s, w = h * im.naturalWidth / im.naturalHeight;
    ctx.drawImage(im, wx(c.x) - w / 2, y - h + 2 * s, w, h);
  }
}
function drawTiles() {
  const s = view.s, g = game;
  const r0 = Math.floor(g.cam / TILE) - 1, r1 = Math.ceil((g.cam + view.worldH) / TILE) + 1;
  const put = (name, x, y, w, h) => { const im = bimg(name); if (ok(im)) ctx.drawImage(im, x, y, w, h); else { ctx.fillStyle = '#39324a'; ctx.fillRect(x, y, w, h); } };
  let L = bimg('o_ledge_l'), Rr = bimg('o_ledge_r'), Mm = bimg('o_ledge_m'), Sp = bimg('o_spike');
  for (let r = r0; r <= r1; r++) for (let c = 0; c < COLS; c++) {
    if (g.fall && !c) { artB = fallRowBiome(r); L = bimg('o_ledge_l'); Rr = bimg('o_ledge_r'); Mm = bimg('o_ledge_m'); Sp = bimg('o_spike'); }   // v95 줄마다 맵이 다르다
    const t = lvl.at(c, r); if (!t || g.fall && c && c < COLS - 1 && fallSealed(r)) continue;   // v102 봉인 바닥은 한 장 그림으로(endless.js drawSeal)
    const x = Math.round(wx(c * TILE)), y = Math.round(wy(r * TILE)), w = Math.round(wx((c + 1) * TILE)) - x, h = Math.round(wy((r + 1) * TILE)) - y;
    if (t === ONEWAY) {
      const th = Math.round(40 / PX * s), l = lvl.at(c - 1, r) === ONEWAY, rt = lvl.at(c + 1, r) === ONEWAY;
      if (!ok(Mm)) { ctx.fillStyle = '#8a8598'; ctx.fillRect(x, y, w, th); continue; }
      if (!l && !rt) { ctx.drawImage(L, 0, 0, 60, 40, x, y, Math.ceil(w / 2), th); ctx.drawImage(Rr, 60, 0, 60, 40, x + Math.floor(w / 2), y, Math.ceil(w / 2), th); }
      else ctx.drawImage(!l ? L : !rt ? Rr : Mm, x, y, w, th);
      continue;
    }
    if (t === HARD || t === SPIKE || t === TRAP) {
      const isWall = c === 0 || c === COLS - 1;
      if (isWall && t === HARD) {
        put(r % 9 === 4 ? 't_wall_band' : 't_wall', x, y, w, h);
        const iw = Math.round(5 * s), ix = c === 0 ? x + w - iw : x;
        ctx.fillStyle = 'rgba(4,4,14,.45)'; ctx.fillRect(ix, y, iw, h);
      } else if (!CUE_OLD && lvl.at(c, r - 1) === HARD && ok(bimg('t_hard'))) { const im = bimg('t_hard'), n = im.naturalHeight, k = Math.round(n * .13); ctx.drawImage(im, 0, k, im.naturalWidth, n - k, x, y, w, h); }   // v106 위가 막힌 칸은 밝은 윗선을 빼고 그린다(두꺼운 바닥이 줄무늬로 보였음)
      else put('t_hard', x, y, w, h);
      if (t === SPIKE && ok(Sp)) { const sh = Math.round(62 / PX * s); ctx.drawImage(Sp, x, y - sh + Math.round(3 * s), w, sh); }
      if (t === TRAP) drawTrapTile(c, r, x, y, w, h, Sp);   // v46 가시 함정 턱(zones.js)
    } else if (t === BREAK) {
      put(lvl.hp[r * COLS + c] <= Math.round(20 * DIFF.hp(g.wave)) * .5 ? 't_break2' : 't_break', x, y, w, h);
    }
  }
  artB = null;
  // 잉크 얼룩: 지형 위에 남는다
  for (const d of g.decals) { ctx.fillStyle = d.col; ctx.globalAlpha = .7; for (const b of d.blobs) { const y = wy(b[1]); if (y < -20 || y > view.H + 20) continue; if (!lvl.at(Math.floor(b[0] / TILE), Math.floor(b[1] / TILE))) continue; if (bitOk()) { drawBit(4 + (b[0] * 7 + b[1] | 0) % 4, wx(b[0]), y, b[2] * s * 4.6, .85); continue; } ctx.beginPath(); ctx.arc(wx(b[0]), y, b[2] * s, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
}
function drawDoors() {
  const s = view.s, g = game, im = bimg('o_door');
  if (!ok(im)) return;
  const list = g.room ? [g.room.exit] : g.doors;
  for (const d of list) {
    const y = wy(d.y); if (y < -90 || y > view.H + 90) continue;
    const h = 76 * s, w = h * im.naturalWidth / im.naturalHeight, x = wx(d.side ? d.x - 6 : d.x + 6), al = d.used ? .4 : 1;
    const gl = ctx.createRadialGradient(x, y + 4 * s, 4 * s, x, y + 4 * s, 58 * s);
    gl.addColorStop(0, `rgba(255,220,140,${(.3 + Math.sin(g.t * 3) * .1) * (d.used ? 0 : 1)})`); gl.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y + 4 * s, 58 * s, 0, 7); ctx.fill();
    ctx.globalAlpha = al; ctx.drawImage(im, x - w / 2, y - h / 2 + 2 * s, w, h); ctx.globalAlpha = 1;
    if (!d.used && !g.room) {
      // 안에 뭐가 있는지 알려 주는 말풍선
      const bob = Math.sin(g.t * 4) * 2 * s, lab = ROOM_LABEL[d.fake || d.kind], bx = clamp(x + (d.side ? -34 : 34) * s, 44 * s, view.W - 44 * s), by = y - 34 * s + bob;
      ctx.font = `${11 * s}px ${FONT}`; const tw = ctx.measureText(lab).width + 12 * s;
      if (inrOk()) inrBub(bx, by, tw + 6 * s, 21 * s, x - bx); else { ctx.fillStyle = 'rgba(12,12,26,.86)'; rr(bx - tw / 2, by - 9 * s, tw, 18 * s, 6 * s); ctx.fill(); }
      ctx.fillStyle = inkCol(INK.body, BIOME_DOOR()); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, bx, by + .5 * s);
    }
  }
}
const BIOME_DOOR = () => game.biome.door;
function drawPortal() {
  const g = game;
  if (g.portal) drawPortalAt(g.portal);
  if (g.forks) for (const f of g.forks) { if (f.gone) f.k = Math.max(0, f.k - 1 / 60 / .25); drawPortalAt(f, FORK.img[f.kind]); if (!f.gone && !g.room) drawForkLabel(f); }   // v81 N10 갈림 포탈(흐름서 M-24)
}
function drawPortalAt(po, roomImg) {
  const s = view.s, x = wx(po.x), y = wy(po.y), r = po.r * s * 1.12 * (po.k === undefined ? 1 : po.k);
  if (y < -100 || y > view.H + 100 || r <= 0) return;
  const inn = IMG.o_portal_in, ring = IMG.o_portal_ring, rim = roomImg && IMG['room_' + roomImg];
  const glow = ctx.createRadialGradient(x, y, r * .5, x, y, r * 1.5);
  glow.addColorStop(0, `rgba(190,240,255,${.5 + Math.sin(game.t * 4) * .12})`); glow.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, 7); ctx.fill();
  if (ok(rim)) {   // v81 N10 포탈 안에 다음 판에서 만날 방 그림(샛길 방 배경 — 바닥 근처 물건이 보이게 아래쪽을 잘라 원 안에)
    const sd = rim.naturalWidth * .8, sx = (rim.naturalWidth - sd) / 2, sy = Math.min(rim.naturalHeight - sd, rim.naturalHeight * .62 - sd / 2);   // 방 그림의 가운데 물건(좌판 · 수정 · 여신상 · 샘 · 함정 입)이 원 안에 차게
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * .96, 0, 7); ctx.clip(); ctx.drawImage(rim, sx, sy, sd, sd, x - r, y - r, r * 2, r * 2); ctx.restore();
    if (ok(inn)) { ctx.save(); ctx.globalAlpha = .18; ctx.translate(x, y); ctx.rotate(game.t * 1.6); ctx.drawImage(inn, -r, -r, r * 2, r * 2); ctx.restore(); }
  } else if (ok(inn)) { ctx.save(); ctx.translate(x, y); ctx.rotate(game.t * 1.6); ctx.drawImage(inn, -r, -r, r * 2, r * 2); ctx.restore(); }
  if (ok(ring)) { const k = r * 2 / ring.naturalHeight, rw = ring.naturalWidth * k; ctx.drawImage(ring, x - rw / 2, y - r, rw, r * 2); }
}
/* v81 N10 갈림 포탈 이름 말풍선: 샛길 문 말풍선(drawDoors)과 같은 부품 · 같은 크기 */
function drawForkLabel(f) {
  const s = view.s, g = game, x = wx(f.x), bob = Math.sin(g.t * 4 + f.x) * 2 * s, by = wy(f.y) - f.r * s * 1.12 - 24 * s + bob, lab = forkLabel(f.kind), sub = forkSub(f.kind);
  if (by < -40 || by > view.H + 40) return;
  ctx.font = `${13 * s}px ${FONT}`; const w1 = ctx.measureText(lab).width; ctx.font = `${11 * s}px ${FONT}`; const tw = Math.max(w1, ctx.measureText(sub).width) + 16 * s;
  if (inrOk()) inrBub(x, by + 1 * s, tw + 4 * s, 36 * s); else { ctx.fillStyle = 'rgba(12,12,26,.88)'; rr(x - tw / 2, by - 15 * s, tw, 32 * s, 7 * s); ctx.fill(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${13 * s}px ${FONT}`; ctx.fillStyle = f.kind === 'elite' ? inkCol(INK.red, '#ffb4a6') : inkCol(INK.body, BIOME_DOOR()); ctx.fillText(lab, x, by - 5 * s);
  ctx.font = `${11 * s}px ${FONT}`; ctx.fillStyle = inkCol(INK.sub, '#ffe27a'); ctx.fillText(sub, x, by + 9 * s);
}
function drawJar(j) {
  artB = j.B || null; const s = view.s, im = bimg('o_jar'), y = wy(j.y); artB = null; if (!ok(im) || y < -60 || y > view.H + 60) return;
  const h = 32 * s, w = h * im.naturalWidth / im.naturalHeight;
  ctx.drawImage(im, wx(j.x) - w / 2, y + 14 * s - h, w, h);
}
/* v40 하트: 통통 뛰는 크기 + 분홍 빛. 사라지기 3초 전부터 깜박인다 */
function drawHearts() {
  const g = game, s = view.s, im = IMG.ui_heart; if (!g.hearts || !g.hearts.length) return;
  for (const h of g.hearts) {
    const x = wx(h.x), y = wy(h.y + Math.sin(g.t * 3.2 + h.x) * 2.5); if (y < -30 || y > view.H + 30) continue;
    const left = HEART.life - h.t; if (left < 3 && Math.floor(left * 6) % 2 === 0) continue;
    const beat = 1 + .1 * Math.max(0, Math.sin(g.t * 7 + h.x)), sz = 22 * s * beat * Math.min(1, h.t * 6 + .3);
    const gl = ctx.createRadialGradient(x, y, 2 * s, x, y, 24 * s); gl.addColorStop(0, 'rgba(255,120,150,.5)'); gl.addColorStop(1, 'rgba(255,120,150,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 24 * s, y - 24 * s, 48 * s, 48 * s);
    if (ok(im)) { const w = sz * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - w / 2, y - sz / 2, w, sz); }
    else { ctx.fillStyle = '#ff4a6a'; ctx.beginPath(); ctx.arc(x - sz * .2, y - sz * .1, sz * .28, 0, 7); ctx.arc(x + sz * .2, y - sz * .1, sz * .28, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - sz * .46, y); ctx.lineTo(x, y + sz * .5); ctx.lineTo(x + sz * .46, y); ctx.fill(); }
  }
}
function drawShard(sh) {
  const s = view.s, x = wx(sh.x), y = wy(sh.y), gold = sh.v >= 10, im = gold ? IMG.o_gold : IMG.o_rose;
  if (y < -20 || y > view.H + 20 || !ok(im)) return;
  const h = (gold ? 21 : 14) * s, k = .55 + .45 * Math.abs(Math.cos(game.t * 4.5 + sh.x * .13)), w = h * im.naturalWidth / im.naturalHeight * k;
  ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
}
/* v68 N08 판 읽기 쉽게 A/B(디버그 '판 읽기 쉽게 비교', 기본 '' = 지금 그대로). 단계는 앞 것을 포함한다:
   rim = 괴물 둘레 흰 빛(그림자 흐림으로 실루엣을 따라감 · 오프스크린 캔버스 안 씀) · red = 밟으면 다치는 괴물(stomp:false)은 붉은 빛 + 몸 뒤 붉은 기운 · dim = 뒤 배경만 한 단계 어둡게 */
const READ_MODES = ['', 'rim', 'red', 'dim'], READ_NAME = { '': '지금', rim: '윤곽', red: '+가시 빨강', dim: '+배경 어둡게' };
const readLv = () => game.tut ? 0 : Math.max(0, READ_MODES.indexOf(window.__readMode || ''));
/* v119 옅은 흰 보랏빛 윤곽: 흰 그림을 네 방향으로 밀어 몸 뒤에 */
function monRim(wim, a, w, h, dy) { if (!ok(wim)) return; const o = 1.3 * view.s; ctx.globalAlpha = a; for (const [ox, oy] of fxLow() ? [[o, 0], [-o, 0]] : [[o, 0], [-o, 0], [0, o], [0, -o]]) ctx.drawImage(wim, -w / 2 + ox, dy + oy, w, h); ctx.globalAlpha = 1; }
let darkRim = 0;   // v119 0보다 크면 drawEnemy가 '어둠 위 윤곽'만 그린다(darkfire.js drawDarkFoes)
function drawEnemy(e) {
  const s = view.s, E = ENEMY[e.kind], x = wx(e.x), y = wy(e.y), g = game;
  if (y < -70 || y > view.H + 70) return;
  const nf = E.frames.length;
  const gait = e.gait ?? 0, moving = Math.hypot(e.mvx || 0, e.mvy || 0) > 6;
  let fi = E.rate ? Math.floor(gait * nf) % nf : 0;   // v90 걸음 맞추기: 시간 대신 걸음 바퀴(monGait)
  if (e.kind === 'spit') fi = e.swell ? 1 : 0;
  if (e.kind === 'bat' && e.sleep) fi = 0;
  const name = E.frames[fi], im = e.tele > 0 && monCharge(e.kind, name) || monImg(name), wim = monWhite(name); if (!ok(im)) return;
  // 가시로 늘어난 프레임은 그만큼 키워 몸 크기를 맞춘다
  const sc = e.sc || 1, ext = waterMon(name) ? 0 : (MON_EXT[artBiome().id] || {})[name] || 0, h = E.h * sc * s * im.naturalHeight / (im.naturalHeight - ext), w = h * im.naturalWidth / im.naturalHeight, extH = h - E.h * sc * s;
  // 강화 개체의 붉은 기운(몸 뒤), 사라지는 그림자는 흐려진다
  if (!darkRim) drawMonAura(e, x, y + (e.kind === 'mound' || e.kind === 'tick' || e.kind === 'spit' ? -E.h * sc * s * .45 + e.r * s : 0));
  const fadeA = e.hidden ? clamp(e.blinkT / .3 - 1, 0, 1) : 1; if (fadeA <= 0) return;
  const ground = e.kind === 'mound' || e.kind === 'tick' || e.kind === 'spit';
  // 움직임: 땅 위는 눌렸다 펴지고, 공중은 둥실거리고, 맞으면 튀어 오른다
  // v90: 땅 위는 걸을 때 걸음 바퀴에 맞춰 — 발이 닿는 순간(반 바퀴마다) 가장 낮고, 멈추면 천천히 숨만 쉰다
  const step = ground && moving, wob = step ? Math.cos(gait * Math.PI * 4) : ground ? Math.sin(g.t * 3 + (e.ph || 0) * 6) * .5 : Math.sin(gait * Math.PI * 2);
  let sx = 1 + wob * .05 + e.pop * .22, sy = 1 - wob * .05 + e.pop * .22;
  if (e.kind === 'sac' || e.kind === 'shade') { sx = 1 + wob * .07 + e.pop * .2; sy = 1 - wob * .07 + e.pop * .2; }
  if (e.sqU > g.t) { const q = Math.sin(Math.PI * (e.sqU - g.t) / .14); sy *= 1 - .32 * q; sx *= 1 + .22 * q; }   // v103 밟혔는데 살아남은 괴물은 납작하게 눌렸다 편다
  if (e.tele > 0 && e.teleMax && !CUE_OLD) { const q = 1 - e.tele / e.teleMax; sy *= 1 - .16 * q; sx *= 1 + .12 * q; }   // v103 쏘기 직전 웅크림 → 쏘는 순간 e.pop으로 튐
  if (e.kind === 'spit' && e.swell) { sx *= 1.08; sy *= .95; }
  // 발밑 그림자: 땅 위 괴물만
  if (ground && !darkRim) { ctx.fillStyle = 'rgba(6,4,14,.42)'; ctx.beginPath(); ctx.ellipse(x, y + e.r * s, w * .44, 3.2 * s, 0, 0, 7); ctx.fill(); }
  const mvx = e.mvx || 0, mvy = e.mvy || 0, spd = Math.hypot(mvx, mvy), st = Math.min(.22, spd * .0011);
  ctx.save(); ctx.translate(x, y + (ground ? e.r * s : 0));
  if (e.kind === 'urchin') ctx.rotate(Math.sin(g.t * 1.6 + e.x) * .25);
  // 이동 방향으로 기울고, 걸을 때는 좌우로 뒤뚱거린다. 몸은 움직이는 쪽으로 늘어난다
  else if (e.kind !== 'leech') { const lean = clamp(mvx * .0028, -.36, .36), rock = step ? Math.sin(gait * Math.PI * 2) * .12 : 0; const ang = ground ? lean * .3 + rock * .6 : lean + rock; if (ground) ctx.translate(0, -Math.abs(Math.sin(ang)) * w * .34); ctx.rotate(ang); }   // v90 채점: 기운 몸의 앞 모서리가 발판을 파고들지 않게 덜 기울고 그만큼 들어 올린다
  if (Math.abs(mvy) > Math.abs(mvx)) { sx *= 1 - st * .7; sy *= 1 + st; } else { sx *= 1 + st; sy *= 1 - st * .7; }
  if (e.kind === 'leech') { ctx.rotate(e.wall < 0 ? Math.PI / 2 : -Math.PI / 2); ctx.translate(0, 0); if (e.dir < 0) ctx.scale(-1, 1); }
  else { const fk = e.fk ?? (e.face > 0 ? 1 : -1); ctx.scale(-(fk < 0 ? Math.min(-.3, fk) : Math.max(.3, fk)), 1); }   // v90 방향 전환 = 짧게 돈다(그림은 왼쪽 보기)
  ctx.scale(sx, sy);
  const dy = ground ? -h : -E.h * sc * s / 2 - extH;
  if (darkRim > 0) {   // v119 챕터 6 빛 밖의 괴물: 어둠 위에 윤곽 + 몸만 한 번 더(같은 자리 · 같은 변형)
    monRim(wim, .36 * darkRim * darkRim * darkRim * fadeA, w, h, dy);   /* 반쯤 비칠 때 속이 허옇게 뜨지 않게 윤곽은 늦게 */ ctx.globalAlpha = darkRim * fadeA; ctx.drawImage(im, -w / 2, dy, w, h); if (e.kind === 'bat' && ok(wim)) { ctx.globalAlpha = .08 * darkRim; ctx.drawImage(wim, -w / 2, dy, w, h); } ctx.restore(); ctx.globalAlpha = 1; return;
  }
  // 어두운 맵과 분리하는 옅은 빛
  const rl = readLv(), bad = rl >= 2 && !E.stomp;   // v68 N08
  const dk1 = g.zone === 'dark' && e.dk === 1;   // v119 어둠 위에 다시 그릴 괴물은 여기서 둘레 빛 · 윤곽을 건너뛴다(어차피 어둠이 덮음)
  if (!dk1) { const gr = Math.max(w, h) * .7, gl = ctx.createRadialGradient(0, dy + h / 2, gr * .25, 0, dy + h / 2, gr); gl.addColorStop(0, bad ? `rgba(255,40,70,${.34 + .1 * Math.sin(g.t * 5 + e.x)})` : 'rgba(255,214,240,.2)'); gl.addColorStop(1, bad ? 'rgba(255,40,70,0)' : 'rgba(255,214,240,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, dy + h / 2, gr, 0, 7); ctx.fill(); }
  if (g.zone === 'dark' && LAMP.on && !g.room && !dk1) monRim(wim, .36 * fadeA, w, h, dy);   // v119 챕터 6: 검은 몸이 보랏빛 배경에서 떨어져 보이게
  if (e.kind === 'shade') ctx.globalAlpha = .82 + Math.sin(g.t * 7 + e.x) * .12;
  ctx.globalAlpha *= fadeA;
  if (e.tele > 0) ctx.translate((Math.random() - .5) * 2.4 * s, 0);
  if (rl) { ctx.shadowColor = bad ? '#ff2e55' : 'rgba(255,248,236,.95)'; ctx.shadowBlur = (bad ? 9 : 6) * s * view.dpr; }   // v68 N08 둘레 빛(그림의 투명 부분을 따라 번진다)
  ctx.drawImage(im, -w / 2, dy, w, h);
  if (rl) { if (bad) ctx.drawImage(im, -w / 2, dy, w, h); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }   // 붉은 빛은 두 번 그려 더 진하게
  if (e.kind === 'bat' && g.zone === 'dark' && LAMP.on && !g.room && ok(wim)) { ctx.globalAlpha = .08; ctx.drawImage(wim, -w / 2, dy, w, h); }   // v119 작고 새까만 박쥐는 몸을 조금 밝혀 덩어리로 보이게(채점: 몰리면 뭉친다)
  if (e.flash > 0 && ok(wim)) { ctx.globalAlpha = 1; ctx.drawImage(wim, -w / 2, dy, w, h); }
  else if ((e.stoneU || 0) > g.t && ok(wim)) { ctx.globalAlpha = .34; ctx.drawImage(wim, -w / 2, dy, w, h); }   // v36 돌이 된 적
  ctx.restore(); ctx.globalAlpha = 1;
  drawMonTele(e, x, y + (ground ? -E.h * sc * s * .45 + e.r * s : 0));
  if ((e.stoneU || 0) > g.t || (e.charmU || 0) > g.t || (e.markU || 0) > g.t) { const cy = y + (ground ? -E.h * sc * s * .45 + e.r * s : 0); drawFoeMarks(e, x, cy, cy - E.h * sc * s * .55); }
  if ((e.hbT > 0 || e.elite) && e.hp > 0 && !(e.sqU > g.t - .16)) {   /* v103 숫자가 뜬 동안은 체력 막대를 숨김 */
    const bw = Math.max(22, e.r * 2) * s, bh = 3 * s, bx = x - bw / 2, by = y - (ground ? E.h * sc * .95 - e.r : E.h * sc * .55) * s - 6 * s;
    ctx.globalAlpha = Math.min(1, e.hbT * 3);
    if (inrOk()) inrMonBar(bx - 3 * s, by - 2.6 * s, bw + 6 * s, 8 * s, e.hp / e.maxHp);
    else { ctx.fillStyle = 'rgba(10,8,18,.85)'; ctx.fillRect(bx - s, by - s, bw + 2 * s, bh + 2 * s); ctx.fillStyle = '#ff5068'; ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh); }
    ctx.globalAlpha = 1;
  }
}
function drawEnemyShots() {
  const s = view.s;
  for (const b of game.ebul) {
    const x = wx(b.x), y = wy(b.y), r = b.r * s; if (y < -20 || y > view.H + 20) continue;
    const eb = IMG.fx2_ebul;   // v89 적 탄 = 그린 구슬 7색 + 고드름(예전 원 3겹 · 세모 대신). 크기는 예전 바깥 테두리 그대로
    if (ok(eb)) { if (b.shape === 'ice') { const D = r * 5.12; ctx.drawImage(eb, 448, 0, 64, 64, x - D / 2, y - r * 3.2 - D * .03, D, D); } else { const D = r * 2.9 * (1 + Math.sin((b.t || 0) * 14) * .06); ctx.drawImage(eb, hueNear(b.col, EBUL_HUE) * 64, 0, 64, 64, x - D / 2, y - D / 2, D, D); } continue; }
    if (b.shape === 'ice') {   // 고드름: 아래를 향한 얼음 가시
      ctx.fillStyle = 'rgba(10,20,40,.85)'; ctx.beginPath(); ctx.moveTo(x - r * 1.3, y - r * 3.2); ctx.lineTo(x + r * 1.3, y - r * 3.2); ctx.lineTo(x, y + r * 1.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(x - r * .9, y - r * 3); ctx.lineTo(x + r * .9, y - r * 3); ctx.lineTo(x, y + r * 1.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - r * .25, y - r * 2.6, r * .3, r * 2.2); continue;
    }
    ctx.fillStyle = 'rgba(20,6,24,.9)'; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 7); ctx.fill();
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .25, r * .4, 0, 7); ctx.fill();
  }
}
/* v89 신 탄 = 그린 그림(assets/ui/fx2/shots.webp, 128px 칸 12개 한 줄). i = 칸 순서, h = 세계 px 높이, up = 늘 세워 그림(얼굴 · 음표 · 해),
   sway = 좌우 까딱, spin = 도는 빠르기. 그림은 머리가 위라서 날아가는 쪽(+y)으로 돌려 그린다. 꼬리 = 같은 그림 잔상 2장(코드 선 대신).
   그림을 아직 못 받았으면 false → 아래 옛 도형 그리기가 대신한다 */
loadImg('fx2_shots', 'assets/ui/fx2/shots.webp', true);
const SHOT_ART = { arrow: { i: 0, h: 42 }, wine: { i: 1, h: 23 }, bomb: { i: 2, h: 28 }, soul: { i: 3, h: 31, up: 1, sway: .12 }, bolt: { i: 4, h: 40 }, wave: { i: 5, h: 40 },
  feather: { i: 6, h: 37, sway: .25 }, lion: { i: 7, h: 31, up: 1 }, gaze: { i: 8, h: 30 }, note: { i: 9, h: 25, up: 1, sway: .3 }, sun: { i: 10, h: 38, up: 1, spin: 4 }, rose: { i: 11, h: 18, spin: 9 } };
function drawShotArt(b, s, big, ang) {
  const im = IMG.fx2_shots; let A = SHOT_ART[b.kind]; if (!A || !ok(im)) return false;
  if (b.kind === 'note' && big > 1) A = SHOT_ART.sun;
  const D = A.h / .953 * s * big, grow = Math.min(1, b.t * 18 + .25), gap = Math.max(8, A.h * (A.up || A.spin ? .3 : .4)) * s * grow, c0 = A.up || A.spin ? 0 : -A.h * .22 * s;
  for (let n = 2; n >= 0; n--) {
    ctx.save(); ctx.translate(0, c0 - n * gap); ctx.globalAlpha = n ? (n === 1 ? .26 : .1) : 1;
    ctx.rotate(A.spin ? b.t * A.spin + b.wob : (A.up ? -ang : Math.PI) + (A.sway ? Math.sin(b.t * 20 + b.wob) * A.sway : 0));
    ctx.drawImage(im, A.i * 128, 0, 128, 128, -D / 2, -D / 2, D, D); ctx.restore();
  }
  return true;
}
/* 탄 = 신마다 다른 무기. 무기 등급 색이 꼬리에 묻어난다 */
function drawBullets() {
  const s = view.s, g = game, p = g.p, a = IMG.fx_letter_w, b2 = IMG.fx_letter, wi = Meta.equipped('weapon'), tint = wi ? GRADES[wi.g].glow : 'rgba(255,255,255,.7)';
  ctx.lineCap = 'round';
  for (const b of g.bullets) {
    const x = wx(b.x + b.ox), y = wy(b.y), dir = b.up ? 1 : -1, big = b.r > SHOT[b.kind].r * 1.2 ? 1.4 : 1;
    if (y < -40 || y > view.H + 40) continue;
    const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
    const tail = 34 * s * dir * Math.min(1, b.t * 18 + .25);
    if (godMode() || b.fan) { ctx.strokeStyle = b.fan ? 'rgba(255,196,70,.6)' : 'rgba(255,214,110,.55)'; ctx.lineWidth = (b.fan ? 7 : 9) * s; const sp = Math.hypot(b.vx, b.vy) || 1; ctx.beginPath(); ctx.moveTo(x - b.vx / sp * 34 * s, y - b.vy / sp * 34 * s); ctx.lineTo(x, y); ctx.stroke(); }
    if (b.hydra) { ctx.fillStyle = 'rgba(90,255,150,.45)'; ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, 7); ctx.fill(); }
    drawSeekTrail(b, x, y);
    if (wi && wi.g >= GRADE_S && Math.floor(b.t * 30 + b.wob) % 2 === 0) { const k = Math.sin(b.t * 50 + b.wob); ctx.fillStyle = wi.g >= GRADE_SS ? `hsl(${(g.t * 400 + b.wob * 60) % 360},100%,78%)` : '#fff2b0'; ctx.fillRect(x + k * 7 * s - s, y - dir * (16 + Math.abs(k) * 10) * s, 2.4 * s, 2.4 * s); }   // v36 S · SS 무기: 탄 꼬리에 반짝이
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    if (b.kind === 'letter') {
      ctx.strokeStyle = tint; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, -Math.abs(tail) * .85); ctx.lineTo(0, 0); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.moveTo(-5 * s, -Math.abs(tail) * .42); ctx.lineTo(-5 * s, -3 * s); ctx.moveTo(5 * s, -Math.abs(tail) * .5); ctx.lineTo(5 * s, -3 * s); ctx.stroke();
      const flap = Math.floor(b.t * 26) % 2 === 0, im = flap ? a : b2;
      if (ok(im)) { const w = (flap ? 19 : 12.5) * s * big, h = w * im.naturalHeight / im.naturalWidth; ctx.rotate(Math.sin(b.t * 30 + b.wob) * .22); ctx.drawImage(im, -w / 2, -h / 2, w, h); }
    } else if (drawShotArt(b, s, big, ang)) {   // v89 그린 그림
    } else if (b.kind === 'arrow') {
      ctx.strokeStyle = tint; ctx.lineWidth = 2.4 * s; ctx.beginPath(); ctx.moveTo(0, -44 * s); ctx.lineTo(0, 0); ctx.stroke();
      ctx.strokeStyle = '#eef2ff'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(0, -20 * s); ctx.lineTo(0, 6 * s); ctx.stroke();
      ctx.fillStyle = '#cfd8ff'; ctx.beginPath(); ctx.moveTo(0, 11 * s * big); ctx.lineTo(-4 * s, 2 * s); ctx.lineTo(4 * s, 2 * s); ctx.fill();
    } else if (b.kind === 'wine') {
      ctx.fillStyle = 'rgba(120,20,60,.45)'; ctx.beginPath(); ctx.ellipse(0, -14 * s, 5 * s, 14 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a1838'; ctx.beginPath(); ctx.arc(0, 0, 8 * s * big, 0, 7); ctx.fill();
      ctx.fillStyle = '#c23c62'; ctx.beginPath(); ctx.arc(-1.5 * s, -1.5 * s, 5.5 * s * big, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,230,.9)'; ctx.fillRect(-3.4 * s, -4.4 * s, 2.4 * s, 2.4 * s);
    } else if (b.kind === 'bomb') {
      ctx.fillStyle = 'rgba(255,140,60,.4)'; ctx.beginPath(); ctx.ellipse(0, -16 * s, 7 * s, 18 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#26181a'; ctx.beginPath(); ctx.arc(0, 0, 10 * s * big, 0, 7); ctx.fill();
      ctx.fillStyle = Math.floor(b.t * 20) % 2 ? '#ffd27a' : '#ff8a3a'; ctx.beginPath(); ctx.arc(0, -8 * s, 3.4 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff8a3a'; ctx.fillRect(-5 * s, 2 * s, 10 * s, 2.4 * s);
    } else if (b.kind === 'soul') {
      ctx.fillStyle = 'rgba(90,170,255,.4)'; ctx.beginPath(); ctx.ellipse(0, -12 * s, 6 * s, 15 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#4aa8ff'; ctx.beginPath(); ctx.arc(0, 0, 8 * s * big, 0, 7); ctx.fill();
      ctx.fillStyle = '#d8f2ff'; ctx.beginPath(); ctx.arc(0, 1 * s, 4.2 * s * big, 0, 7); ctx.fill();
    } else if (b.kind === 'bolt') {
      ctx.strokeStyle = tint; ctx.lineWidth = 5 * s; ctx.lineJoin = 'miter'; ctx.beginPath(); ctx.moveTo(0, -40 * s); ctx.lineTo(5 * s, -24 * s); ctx.lineTo(-5 * s, -12 * s); ctx.lineTo(0, 6 * s); ctx.stroke();
      ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 2.6 * s; ctx.beginPath(); ctx.moveTo(0, -40 * s); ctx.lineTo(5 * s, -24 * s); ctx.lineTo(-5 * s, -12 * s); ctx.lineTo(0, 6 * s); ctx.stroke();
    } else drawGodShot(b, s, big, tint);
    ctx.restore();
  }
}
/* v36 새 신의 탄. 국소 좌표: +y = 날아가는 쪽, 0 = 탄 머리. 무기 등급 색(tint)이 꼬리에 묻는다 */
function drawGodShot(b, s, big, tint) {
  const k = b.kind, t = b.t;
  if (k === 'wave') {   // 포세이돈: 물줄기 + 머리 물방울
    ctx.strokeStyle = 'rgba(60,170,230,.45)'; ctx.lineWidth = 9 * s * big; ctx.beginPath(); ctx.moveTo(0, -46 * s); ctx.lineTo(0, 0); ctx.stroke();
    ctx.strokeStyle = tint; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(-3 * s, -40 * s); ctx.lineTo(-3 * s, -6 * s); ctx.stroke();
    ctx.strokeStyle = '#e6fbff'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(0, -30 * s); ctx.lineTo(0, 2 * s); ctx.stroke();
    ctx.fillStyle = '#2aa0d8'; ctx.beginPath(); ctx.moveTo(0, 11 * s * big); ctx.quadraticCurveTo(8 * s * big, 0, 0, -6 * s * big); ctx.quadraticCurveTo(-8 * s * big, 0, 0, 11 * s * big); ctx.fill();
    ctx.fillStyle = '#bff6ff'; ctx.beginPath(); ctx.arc(-2 * s, 2 * s, 2.2 * s * big, 0, 7); ctx.fill();
    for (let i = 0; i < 3; i++) { const yy = -14 * s - i * 11 * s, xx = Math.sin(t * 40 + i * 2) * 5 * s; ctx.fillStyle = 'rgba(190,245,255,.8)'; ctx.beginPath(); ctx.arc(xx, yy, (2 - i * .4) * s, 0, 7); ctx.fill(); }
  } else if (k === 'feather') {   // 헤라: 공작 깃털(끝에 눈 무늬)
    ctx.rotate(Math.sin(t * 22 + b.wob) * .25);
    ctx.strokeStyle = tint; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(0, -38 * s); ctx.lineTo(0, -16 * s); ctx.stroke();
    ctx.strokeStyle = '#e8d9a0'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(0, -24 * s); ctx.lineTo(0, 9 * s); ctx.stroke();
    ctx.fillStyle = '#1f7a5c'; ctx.beginPath(); ctx.ellipse(0, -2 * s, 5.4 * s * big, 13 * s * big, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3cc49a'; ctx.beginPath(); ctx.ellipse(0, -4 * s, 3.4 * s * big, 10 * s * big, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c84a'; ctx.beginPath(); ctx.ellipse(0, 4 * s * big, 4.2 * s * big, 5 * s * big, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1aa8c8'; ctx.beginPath(); ctx.ellipse(0, 4.5 * s * big, 2.8 * s * big, 3.4 * s * big, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#16245a'; ctx.beginPath(); ctx.ellipse(0, 5 * s * big, 1.5 * s * big, 1.9 * s * big, 0, 0, 7); ctx.fill();
  } else if (k === 'lion') {   // 헤라클레스: 포효하는 사자 머리 + 뒤로 퍼지는 충격파 고리
    const R = 10 * s * big;
    for (let i = 1; i <= 3; i++) { const yy = -R * .6 - i * 9 * s, a = .95 - i * .22; ctx.strokeStyle = `rgba(255,196,80,${a})`; ctx.lineWidth = (3.4 - i * .7) * s; ctx.beginPath(); ctx.arc(0, yy, R * (.9 + i * .22), Math.PI * .15, Math.PI * .85); ctx.stroke(); }
    ctx.fillStyle = '#9a4a12'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + Math.sin(t * 20) * .05; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.02, R * .52, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#d97a1e'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .35; ctx.beginPath(); ctx.arc(Math.cos(a) * R * .9, Math.sin(a) * R * .9, R * .4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#9a4a12'; ctx.beginPath(); ctx.arc(-R * .62, -R * .62, R * .26, 0, 7); ctx.arc(R * .62, -R * .62, R * .26, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffc94a'; ctx.beginPath(); ctx.arc(0, 0, R * .78, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff0bf'; ctx.beginPath(); ctx.ellipse(0, R * .3, R * .44, R * .32, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a1c04'; ctx.beginPath(); ctx.moveTo(-R * .14, R * .12); ctx.lineTo(R * .14, R * .12); ctx.lineTo(0, R * .3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-R * .48, -R * .2); ctx.lineTo(-R * .18, -R * .1); ctx.lineTo(-R * .44, -R * .02); ctx.moveTo(R * .48, -R * .2); ctx.lineTo(R * .18, -R * .1); ctx.lineTo(R * .44, -R * .02); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-R * .2, R * .44); ctx.lineTo(-R * .12, R * .62); ctx.lineTo(-R * .04, R * .44); ctx.moveTo(R * .2, R * .44); ctx.lineTo(R * .12, R * .62); ctx.lineTo(R * .04, R * .44); ctx.fill();
  } else if (k === 'gaze') {   // 아테나: 메두사의 눈빛(초록빛 광선 + 눈)
    ctx.strokeStyle = 'rgba(140,255,170,.32)'; ctx.lineWidth = 10 * s * big; ctx.beginPath(); ctx.moveTo(0, -64 * s); ctx.lineTo(0, 0); ctx.stroke();
    ctx.strokeStyle = tint; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(0, -56 * s); ctx.lineTo(0, -4 * s); ctx.stroke();
    ctx.strokeStyle = '#eaffd8'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, -40 * s); ctx.lineTo(0, 2 * s); ctx.stroke();
    const E = 7 * s * big; ctx.fillStyle = '#f4ffe8'; ctx.beginPath(); ctx.moveTo(-E, 0); ctx.quadraticCurveTo(0, -E * .9, E, 0); ctx.quadraticCurveTo(0, E * .9, -E, 0); ctx.fill();
    ctx.fillStyle = '#2fbf5a'; ctx.beginPath(); ctx.arc(0, 0, E * .42, 0, 7); ctx.fill();
    ctx.fillStyle = '#0c3a18'; ctx.beginPath(); ctx.ellipse(0, 0, E * .12, E * .36, 0, 0, 7); ctx.fill();
  } else if (k === 'note') {   // 아폴론: 황금 음표, 다섯 번째는 태양 음표
    ctx.rotate(-ang0(b) + Math.sin(t * 16 + b.wob) * .3);   // 음표는 늘 세워서 보인다
    if (big > 1) {
      const R = 10 * s * big; ctx.fillStyle = 'rgba(255,200,60,.35)'; ctx.beginPath(); ctx.arc(0, 0, R * 1.9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb21e'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 4; ctx.beginPath(); ctx.moveTo(Math.cos(a - .14) * R, Math.sin(a - .14) * R); ctx.lineTo(Math.cos(a) * R * 1.55, Math.sin(a) * R * 1.55); ctx.lineTo(Math.cos(a + .14) * R, Math.sin(a + .14) * R); ctx.fill(); }
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(-R * .25, -R * .25, R * .4, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,214,90,.5)'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(0, -26 * s); ctx.lineTo(0, -6 * s); ctx.stroke();
      ctx.fillStyle = '#7a4a08'; ctx.beginPath(); ctx.ellipse(0, 4 * s, 6.4 * s, 4.8 * s, -.4, 0, 7); ctx.fill(); ctx.fillRect(3 * s, -14 * s, 3 * s, 18 * s);
      ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.ellipse(0, 4 * s, 5 * s, 3.6 * s, -.4, 0, 7); ctx.fill(); ctx.fillRect(3.6 * s, -13 * s, 1.8 * s, 16 * s);
      ctx.beginPath(); ctx.moveTo(5.4 * s, -13 * s); ctx.quadraticCurveTo(12 * s, -9 * s, 9 * s, -3 * s); ctx.lineTo(5.4 * s, -8 * s); ctx.fill();
    }
  } else if (k === 'rose') {   // 아프로디테: 하트 모양 장미 꽃잎(빙글빙글) + 반짝이
    ctx.fillStyle = 'rgba(255,140,190,.28)'; ctx.beginPath(); ctx.ellipse(0, -9 * s, 5 * s, 11 * s, 0, 0, 7); ctx.fill();
    if (Math.floor(t * 20 + b.wob) % 3 === 0) { ctx.fillStyle = '#fff0f6'; ctx.fillRect(-6 * s, -14 * s, 1.8 * s, 1.8 * s); }
    ctx.rotate(t * 9 + b.wob); const R = 6.4 * s * big;
    heart(0, 0, R, '#c41e52'); heart(-R * .12, -R * .14, R * .76, '#ff4f86');
    ctx.fillStyle = 'rgba(255,225,238,.9)'; ctx.beginPath(); ctx.ellipse(-R * .38, -R * .42, R * .2, R * .13, -.6, 0, 7); ctx.fill();
  }
}
const ang0 = b => Math.atan2(b.vy, b.vx) - Math.PI / 2;
/* v36 상태 표식: 돌(아테나) · 매혹(아프로디테) · 공작의 눈(헤라). 몸 위에 그린다 */
function drawFoeMarks(e, x, y, top) {
  const g = game, s = view.s, tt = g.t;
  if ((e.stoneU || 0) > tt) {   // 금 간 돌
    ctx.strokeStyle = 'rgba(40,36,30,.85)'; ctx.lineWidth = 1.6 * s; ctx.beginPath();
    ctx.moveTo(x - e.r * .6 * s, y - e.r * .5 * s); ctx.lineTo(x - e.r * .1 * s, y - e.r * .05 * s); ctx.lineTo(x - e.r * .35 * s, y + e.r * .45 * s);
    ctx.moveTo(x + e.r * .55 * s, y - e.r * .6 * s); ctx.lineTo(x + e.r * .15 * s, y + e.r * .1 * s); ctx.stroke();
  }
  if ((e.charmU || 0) > tt) {   // 매혹: 머리 위 하트 두 개
    for (let i = 0; i < 2; i++) { const hx = x + (i ? 7 : -6) * s, hy = top - (6 + i * 5 + Math.sin(tt * 6 + i * 2) * 2) * s, r = (i ? 3.2 : 4) * s; heart(hx, hy, r, i ? '#ff9ac0' : '#ff4f8b'); }
  }
  if ((e.markU || 0) > tt) {   // 공작의 눈
    const mx = x, my = top - 9 * s, a = Math.min(1, ((e.markU || 0) - tt) * 3); ctx.globalAlpha = a;
    ctx.fillStyle = '#1f7a5c'; ctx.beginPath(); ctx.ellipse(mx, my, 6 * s, 7.5 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c84a'; ctx.beginPath(); ctx.ellipse(mx, my + .5 * s, 4.2 * s, 5.2 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1aa8c8'; ctx.beginPath(); ctx.ellipse(mx, my + 1 * s, 2.6 * s, 3.3 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#16245a'; ctx.beginPath(); ctx.arc(mx, my + 1.4 * s, 1.3 * s, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
}
function heart(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.4, x, y - r * .45); ctx.bezierCurveTo(x + r * .6, y - r * 1.4, x + r * 1.6, y - r * .2, x, y + r); ctx.fill(); }
function heroFrame(p) {
  if (p.hurtT > 0) return 'hurt';
  if (p.spin > 0 && !p.onGround) return 'tuck';
  if (p.attackPose > 0) return p.throwT > 0 ? 'throw_b' : 'throw_a';
  if (p.landT > 0) return 'land';
  if (p.onGround) {
    if (Math.abs(p.vx) > 30 && !(p.moveV <= 12)) return walkNew(p) ? `w8_${Math.floor(p.walk / 6.4 * WALK_N) % WALK_N}` : ['run_a', 'run_pass', 'run_b', 'run_pass'][Math.floor(p.walk / 1.6) % 4];
    return 'idle';
  }
  if (p.vy < -130) return 'jump';
  if (p.vy < 150) return 'apex';
  return Math.floor(game.t * 11) % 2 ? 'fall_a' : 'fall_b';
}
function drawHero() {
  const g = game, p = g.p; if (!p) return;
  const s = view.s, M = HERO_META[p.god], name = heroFrame(p), im = IMG[`h_${p.god}_${name}`], wim = IMG[`h_${p.god}_${name}_w`], fr = M.frames[name] || M.frames.idle, k = s / PX;
  drawAuraBack(); drawHiBack();   // v33 신성 폭주 아우라(몸 뒤 불꽃) · v116 신의 문장 · v108 많은 동료는 주인공 뒤에
  if (petMany() && g.state !== 'dying') drawPets();
  ctx.save();
  ctx.translate(wx(p.x), wy(p.y + p.h / 2));
  const cy = -24 * s; ctx.translate(0, cy);
  ctx.rotate(p.tilt + twistAng(p) + (p.spin > 0 && !p.onGround ? (1 - p.spin) * Math.PI * 2 * (p.face > 0 ? 1 : -1) : 0));
  ctx.translate(0, -cy);
  if (p.suck) { ctx.translate(0, cy); ctx.rotate(p.suck * 2.4); ctx.scale(1 - p.suck * .8, 1 - p.suck * .8); ctx.translate(0, -cy); ctx.globalAlpha = 1 - p.suck * .55; }   // v81 N10 갈림 포탈로 빨려 들어감(흐름서 M-24 ②)
  if (p.onGround && (name === 'run_a' || name === 'run_b')) ctx.scale(1.03, .945);   // v90 발이 닿는 장에서 살짝 내려앉음(흐름서 0-7 ③)
  const breath = name === 'idle' ? Math.sin(p.breath * 3) * .014 : 0, fx = Math.abs(p.flip) < .4 ? .4 * (p.flip < 0 ? -1 : 1) : p.flip;
  const hz = hiPopK(p); ctx.scale((1 + p.squash * .6) * fx * hz, (1 - p.squash * .6) * (1 + breath) * hz);
  const gy = p.onGround && name !== 'idle' ? M.pivy - fr.bottom : 0, dx = -M.pivx * k, dy = (-M.pivy + gy) * k, dw = M.cw * k, dh = M.ch * k;
  if (ok(im)) ctx.drawImage(im, dx, dy, dw, dh);
  // 맞은 순간은 온몸이 하얗게, 무적 시간에는 하양이 깜빡인다
  const blink = p.inv > 0 && g.state !== 'intro' && g.state !== 'bossdead' /* v102 보스 등장 · 처치 장면에서는 안 깜박임(맞을 일이 없는데 3초 내내 하얗게 깜박였음) */ && p.hurtT <= 0 && !(p.ghostT > 0) && Math.floor(g.t * 14) % 2 === 0;
  if (p.hiPop > HI.pop * .72 && ok(wim)) { ctx.globalAlpha = .85; ctx.drawImage(wim, dx, dy, dw, dh); ctx.globalAlpha = 1; }   // v116 힘이 몸에 들어온 순간
  if ((p.hitFlash > 0 || blink) && ok(wim)) { ctx.globalAlpha = p.hitFlash > 0 ? 1 : .6; ctx.drawImage(wim, dx, dy, dw, dh); ctx.globalAlpha = 1; }
  ctx.restore();
  if (g.state === 'dying') return;   // v102 쓰러지는 몸만(신수 · 숨 막대는 빼고)
  // v32.1: 탄창은 점프 버튼 테두리에 보인다. 머리 위에는 점프가 2회 이상일 때(날개 신발)만 남은 점프를 작은 점으로 — 뛸 때마다 하나씩 꺼지고 땅에 닿으면 다시 켜진다
  // v35: 공중 점프는 날개 신발 + 탄을 다 썼을 때 한 번 → 점 하나(쓰면 꺼짐, 땅·밟기로 다시 켜짐)
  if (has('wings')) {
    const nJ = 1, left = p.airJumped ? 0 : 1, r = 2.7 * s, d = 8.5 * s, y0 = wy(p.y) - 42 * s, x0 = wx(p.x) - (nJ - 1) * d / 2, fl = p.gaugeFlash > 0;
    for (let i = 0; i < nJ; i++) {
      const on = i < left, x = x0 + i * d;
      const gem = IMG['fx2_btn_gem_' + (on ? 'blue' : fl ? 'red' : 'empty')]; if (ok(gem)) { const D = r * 3.1; ctx.drawImage(gem, x - D / 2, y0 - D / 2, D, D); continue; }   // v91 남은 점프 = 탄창과 같은 그린 보석
      ctx.fillStyle = 'rgba(8,12,28,.78)'; ctx.beginPath(); ctx.arc(x, y0, r + 1.3 * s, 0, 7); ctx.fill();
      if (on) { ctx.fillStyle = 'rgba(140,225,255,.35)'; ctx.beginPath(); ctx.arc(x, y0, r + 2.2 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = on ? '#bff3ff' : fl ? '#ff5068' : 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(x, y0, r, 0, 7); ctx.fill();
    }
  }
  if (g.zone === 'water' && !g.room) drawBreathGauge();
  if (!petMany()) drawPets();   // v39 동료 신수(올빼미 포함, pets.js)
  drawAuraFront(); drawHiFront();   // v33 신성 폭주 아우라(몸 앞 불씨·테두리). 예전의 금빛 원 하나는 없앴다
}
/* v89 남은 전투 이펙트 = 그린 그림(assets/ui/fx2, 굽기 = _기획/GOD FALL/출시점검/탄룰렛_그림_2026-12-22/cut2.py).
   fxa = 128px 칸 4개(타격 별 3장 + 파도) · bolt = 낙뢰 한 줄기(위 → 아래 끝) · pillar = 48px 폭 빛기둥 6색 · ebul = 64px 칸 8개(적 탄 7색 + 고드름).
   색은 예전 색에 가장 가까운 색상 벌을 고른다(끝 칸 = 흰). 코드는 자리 · 크기 · 투명도 · 장 넘기기만. 그림을 못 받았으면 false → 아래 옛 도형 */
['fxa', 'bolt', 'pillar', 'ebul'].forEach(n => loadImg('fx2_' + n, `assets/ui/fx2/${n === 'ebul' && !/[?&]ebul=old/.test(location.search) ? 'ebul_r' : n}.webp`, true));   // v107 적 탄 = 붉은 껍질(위험) + 능력 색 속. ?ebul=old = 예전
const PILLAR_HUE = [45, 130, 195, 270, 14, -1], EBUL_HUE = [8, 28, 340, 70, 198, 273, -1], _artHue = new Map();
function hueNear(col, list) {
  const key = col + '|' + list.length; let v = _artHue.get(key); if (v !== undefined) return v;
  let r = 255, g = 255, b = 255; const c = String(col);
  if (c[0] === '#') { let h = c.slice(1); if (h.length === 3) h = h.replace(/./g, q => q + q); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); }
  else { const m = c.match(/[\d.]+/g); if (m && m.length >= 3) [r, g, b] = m.map(Number); }
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); let h = 0; if (d) h = mx === r ? ((g - b) / d + 6) % 6 * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  v = list.length - 1; if (d >= 40) { let bd = 999; for (let i = 0; i < list.length - 1; i++) { let q = Math.abs(h - list[i]); q = Math.min(q, 360 - q); if (q < bd) { bd = q; v = i; } } }
  _artHue.set(key, v); return v;
}
// 한 줄기 그림을 두 점 사이에 눕혀 늘린다(그림 위 끝 = 첫 점). 너무 길면 폭도 같이 키워 지그재그가 늘어져 보이지 않게
function stretchArt(im, sx, sw, x0, y0, x1, y1, w, al, flip) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); if (flip) ctx.scale(-1, 1);
  const W_ = Math.max(w, L / 9); ctx.globalAlpha = al; ctx.drawImage(im, sx, 0, sw, im.naturalHeight, -W_ / 2, 0, W_, L); ctx.restore();
}
function drawFxArt(f, k, x, y, s) {
  const t = f.type;
  if (t === 'seal') { drawSealBurst(f, k, x, y, s); return true; }
  if (t === 'hit') {
    const im = IMG.fx2_fxa; if (!ok(im)) return false; const i = k < .45 ? 1 : 2, D = f.r * s * 3.3;   // 닿는 그 프레임에 가장 밝은 장(오너 원칙, 흐름서 0-6) → 흩어지는 장. 작은 시작 장(0번)은 쓰지 않는다
    ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.drawImage(im, i * 128, 0, 128, 128, -D / 2, -D / 2, D, D); ctx.restore(); return true;
  }
  if (t === 'zap' || t === 'arc' || t === 'bolt') {
    const im = IMG.fx2_bolt; if (!ok(im)) return false; const sd = t === 'bolt' ? f.seed : f.x * 7;
    if (t === 'arc') stretchArt(im, 0, im.naturalWidth, x, y, wx(f.x2), wy(f.y2), 20 * s, 1 - k * k, Math.sin(f.t * 80) > 0);
    else stretchArt(im, 0, im.naturalWidth, x + Math.sin(sd) * 14 * s, 0, x, y, (t === 'bolt' ? 42 : 40) * s, 1 - k * k, Math.sin(sd * 3) > 0);
    return true;
  }
  if (t === 'pillar') {
    const im = IMG.fx2_pillar; if (!ok(im)) return false; const W_ = f.w * s * (1 + k * .4) * 1.6;
    ctx.globalAlpha = 1 - k; ctx.drawImage(im, hueNear(f.col, PILLAR_HUE) * 48, 0, 48, 256, x - W_ / 2, 0, W_, y); ctx.globalAlpha = 1; return true;
  }
  if (t === 'beam') {
    const im = IMG.fx2_pillar; if (!ok(im)) return false;
    const X = wx(f.x0), Y = wy(f.y0), BW = (f.x1 - f.x0) * s, BH = (f.y1 - f.y0) * s, sx = hueNear(f.col, PILLAR_HUE) * 48;
    ctx.save(); ctx.globalAlpha = clamp((f.life - f.t) / .12, 0, 1);
    if (BW > BH) { ctx.translate(X, Y + BH / 2); ctx.rotate(-Math.PI / 2); ctx.drawImage(im, sx, 0, 48, 256, -BH * .8, 0, BH * 1.6, BW); }   // 가로 광선: 기둥을 눕힌다
    else ctx.drawImage(im, sx, 0, 48, 256, X - BW * .3, Y, BW * 1.6, BH);
    ctx.restore(); return true;
  }
  if (t === 'wave') {
    const im = IMG.fx2_fxa; if (!ok(im)) return false; const D = 36 * s;
    ctx.save(); ctx.translate(x, y - D * .46); if (f.vx < 0) ctx.scale(-1, 1); ctx.drawImage(im, 384, 0, 128, 128, -D / 2, -D / 2, D, D); ctx.restore(); return true;
  }
  return false;
}
/* 새 이펙트: 타격 별, 방사선, 시체 섬광, 낙뢰, 전격 */
/* v97 보스의 큰 예고 띠(back)는 주인공보다 뒤에 그린다 — 띠에 덮여 내가 안 보이던 것 */
function drawWarnBack() { const s = view.s; for (const f of game.fx) if (f.back) inrFx(f, f.t / f.life, wx(f.x), wy(f.y), s);
  const g = game, R = g.midStage || g.room, front = m => m.alive && (m.peek || m.state === 'fury' && m.step === 2); if (g.minis && R && g.minis.some(front)) { const cur = g.boss; ctx.save(); ctx.beginPath(); ctx.rect(0, -view.H, view.W, view.H + wy(R.floorY)); ctx.clip(); for (const m of g.minis) if (front(m)) { g.boss = m; drawBoss(); } g.boss = cur; ctx.restore(); }   // v98 M-43 물기 직전 삐죽 나온 입 · 떨어지는 종은 붉은 띠 앞에
}
function drawFx2() {
  const s = view.s, g = game;
  for (const f of g.fx) {
    if (f.back && inrOk()) continue;
    const k = f.t / f.life, x = wx(f.x), y = wy(f.y);
    if (drawFxArt(f, k, x, y, s) || (f.type === 'warn' || f.type === 'warnRay' || f.type === 'mark' || f.type === 'ray') && inrFx(f, k, x, y, s)) continue;   // v89 그린 그림(타격 별 · 낙뢰 · 전격 · 빛기둥 · 광선 · 파도)
    if (f.type === 'hit') {
      const r = f.r * s * (k < .4 ? .5 + k * 1.2 : 1 - (k - .4) * .9);
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.fillStyle = '#fff'; ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, q = i % 2 ? r * .36 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    } else if (f.type === 'ray') {
      if (f.kill) continue;   // v88 처치 빛살은 처치 터짐 그림 안에
      const d0 = f.l * s * (.25 + k * .6), d1 = f.l * s * (.55 + k * .55), w = (3.6 * (1 - k) + .4) * s;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + Math.cos(f.a) * d0, y + Math.sin(f.a) * d0); ctx.lineTo(x + Math.cos(f.a) * d1, y + Math.sin(f.a) * d1); ctx.stroke();
    } else if (f.type === 'corpse') {
      artB = f.B || null; const im = monWhite(f.name); artB = null; if (!ok(im)) continue;
      const h = f.h * s * (1 + k * .35), w = h * im.naturalWidth / im.naturalHeight;
      ctx.save(); ctx.translate(x, y); if (f.flip > 0) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
    } else if (f.type === 'zap') {
      ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = (6 * (1 - k) + 1) * s; ctx.lineJoin = 'miter'; ctx.beginPath(); let yy = 0, xx = x; ctx.moveTo(xx, 0);
      const seed = f.x * 7; while (yy < y) { yy += 34 * s; xx = x + Math.sin(seed + yy) * 16 * s; ctx.lineTo(xx, Math.min(yy, y)); } ctx.stroke();
    } else if (f.type === 'bolt') { drawBoltFx(f);
    } else if (f.type === 'arc') {
      ctx.strokeStyle = '#d8ecff'; ctx.lineWidth = (3.4 * (1 - k) + .6) * s; ctx.beginPath(); ctx.moveTo(x, y); const x2 = wx(f.x2), y2 = wy(f.y2), mx = (x + x2) / 2 + Math.sin(f.t * 80) * 8 * s, my = (y + y2) / 2 + Math.cos(f.t * 80) * 8 * s; ctx.lineTo(mx, my); ctx.lineTo(x2, y2); ctx.stroke();
    } else if (f.type === 'warn') {
      // 보스 공격 예고 띠
      ctx.fillStyle = `rgba(255,50,70,${.14 + Math.abs(Math.sin(f.t * 16)) * .22})`; ctx.fillRect(wx(f.x0), wy(f.y0), (f.x1 - f.x0) * s, (f.y1 - f.y0) * s);
    } else if (f.type === 'mark') {
      // 나타날 자리·터질 자리 표식: 고리가 조여 든다
      const r = f.r * s * (1.6 - k * .7); ctx.globalAlpha = .5 + Math.abs(Math.sin(f.t * 18)) * .4; ctx.strokeStyle = f.col || '#ff5068'; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * .35, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (f.type === 'warnRay') {
      // 분신이 지나갈 선. 실제 경로와 같은 폭이다
      ctx.save(); ctx.translate(wx(f.x), wy(f.y)); ctx.rotate(f.a); ctx.fillStyle = `rgba(255,50,70,${.16 + Math.abs(Math.sin(f.t * 16)) * .24})`; ctx.fillRect(0, -f.w / 2 * s, f.len * s, f.w * s); ctx.restore();
    } else if (f.type === 'pillar') {
      // 카드 빛기둥: 몸에서 화면 위까지
      const fade = 1 - k, W_ = f.w * s * (1 + k * .4), X = wx(f.x);
      ctx.globalAlpha = fade * .45; ctx.fillStyle = f.col; ctx.fillRect(X - W_ / 2, 0, W_, y);
      ctx.globalAlpha = fade * .85; ctx.fillStyle = '#fff'; ctx.fillRect(X - W_ * .16, 0, W_ * .32, y);
      ctx.globalAlpha = 1;
    } else if (f.type === 'beam') {
      const X = wx(f.x0), Y = wy(f.y0), BW = (f.x1 - f.x0) * s, BH = (f.y1 - f.y0) * s, fade = clamp((f.life - f.t) / .12, 0, 1);
      ctx.globalAlpha = fade * .55; ctx.fillStyle = f.col; ctx.fillRect(X, Y, BW, BH);
      ctx.globalAlpha = fade * .9; ctx.fillStyle = '#fff'; const horiz = BW > BH; if (horiz) ctx.fillRect(X, Y + BH * .3, BW, BH * .4); else ctx.fillRect(X + BW * .3, Y, BW * .4, BH);
      ctx.globalAlpha = 1;
    } else if (f.type === 'wave') {
      const c = f.col || '#ff8a7a'; ctx.fillStyle = c; ctx.fillRect(wx(f.x) - 10 * s, wy(f.y) - 20 * s, 20 * s, 20 * s);
      ctx.fillStyle = '#fff'; ctx.fillRect(wx(f.x) - 5 * s, wy(f.y) - 12 * s, 10 * s, 12 * s);
    }
  }
  // 피해 숫자
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const m of g.popups) {
    if (!m.dmg) continue;
    const k = m.t / .6, pop = k < .22 ? 1 + (1 - k / .22) * .9 : 1, fs = (m.crit ? 17 : 14) * s * pop;   /* v86 흐름서 M-01(오너 2026-12-21): 몬스터 피해 숫자 12.5 → 14px(치명 17 그대로) */
    ctx.font = `${fs}px ${FONT}`; ctx.lineWidth = 3.2 * s; ctx.strokeStyle = '#1a0a1e';
    const x = clamp(wx(m.x + m.vx * m.t), 30 * s, view.W - 30 * s), y = wy(m.y) - (1 - Math.pow(1 - k, 2)) * 26 * s;
    ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    if (m.look) { dmgLook(m, clamp(x + m.sx * s, 30 * s, view.W - 30 * s), y, pop); ctx.globalAlpha = 1; continue; }
    ctx.strokeText(m.text, x, y); ctx.fillStyle = m.col; ctx.fillText(m.text, x, y); ctx.globalAlpha = 1;
  }
  if (DMG_LOOK) for (const m of g.popups) {   // v99 시안: '내가 맞음 · 피했다!'는 몬스터 숫자보다 위에
    if (!m.look || m.dmg) continue;
    if (m.follow && g.p) { m.x = g.p.x; m.y = g.p.y - m.follow; }
    ctx.globalAlpha = m.t > .7 ? Math.max(0, (1 - m.t) / .3) : 1; dmgLook(m, clamp(wx(m.x), 80 * s, view.W - 80 * s), Math.max(wy(m.y) - m.t * 28 * s - DMG_LOOK.up * s, (64 + DMG_LOOK[m.look][0] / 2) * s),   /* v100 화면 맨 위에서 보스 체력 막대 밑으로 들어가지 않게: 글자 위 끝이 64px 아래 */
      1 + .5 * Math.max(0, 1 - m.t / .13)); ctx.globalAlpha = 1;
  }
}

/* v99 · v100 피해 숫자(data.js DMG_LOOK, 기본 c · ?dmg=old|a|b): 겉테 → 테 → 글자 순서로 두세 겹. 한 겹 테보다 밝은 배경 · 어두운 몸 모두에서 갈라진다 */
function dmgLook(m, x, y, pop) {
  const s = view.s, [fs, col, ink, lw, rim, rw] = DMG_LOOK[m.look];
  ctx.font = `${fs * s * pop}px ${FONT}`; ctx.lineJoin = 'round';
  if (rim) { ctx.lineWidth = (lw + rw * 2) * s; ctx.strokeStyle = rim; ctx.strokeText(m.text, x, y); }
  ctx.lineWidth = lw * s; ctx.strokeStyle = ink; ctx.strokeText(m.text, x, y); ctx.fillStyle = col; ctx.fillText(m.text, x, y);
}

/* ───── HUD: 궁수의 전설 2처럼 위쪽 띠에 모은다 ───── */
function textOut(t, x, y, col = '#fff', lw = 3) { const s = view.s; ctx.lineWidth = lw * s; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8,8,20,.92)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); }
/* HUD 색: v60 그을린 갈색 양피지 UI(style.css 'UI 풍' 구간)와 맞춘 색 */
const HUD_BASE = { bg: 'rgba(28,18,10,.9)', hp1: '#f0705a', hp2: '#b8322a', xp1: '#d99a2e', xp2: '#ffe2a0', xpTx: '#ffe2a0', gold: '#f0b84a', idle: '#5a4226' };
function hudPipLayout(W, s) { return { x: W * .629, gap: 10 * s, r: 4.7 * s }; }
/* v88 막대 · 판 점 = 그린 그림(출시점검/이펙트UI_그림교체_2026-12-22). 막대는 틀 · 채움 모두 양 끝을 늘리지 않는 3조각으로 그린다(둥근 끝이 찌그러지지 않게) */
function slice3(im, x, y, w, h, capK) {
  if (!ok(im) || w <= 0) return; const sw = im.naturalWidth, sh = im.naturalHeight, sc = Math.round(sh * capK), dc = Math.min(w / 2, h * sc / sh);
  ctx.drawImage(im, 0, 0, sc, sh, x, y, dc, h); if (w > dc * 2) ctx.drawImage(im, sc, 0, sw - sc * 2, sh, x + dc - .5, y, w - dc * 2 + 1, h); ctx.drawImage(im, sw - sc, 0, sc, sh, x + w - dc, y, dc, h);
}
// k = 채운 몫(0~1), fill = 'red' · 'green' · 'gold' · 'cyan', ghost = 뒤에 남는 옅은 몫(0이면 없음)
function hudBar(x, y, w, h, k, fill, ghost = 0, ghostFill = 'gold', glow = 0) {
  const fr = IMG.fx2_bar_frame, ix = h * .3, iy = h * .2, iw = w - ix * 2, ih = h - iy * 2;
  slice3(fr, x, y, w, h, .34);
  if (ghost > k) { ctx.globalAlpha = .7; slice3(IMG['fx2_fill_' + ghostFill], x + ix, y + iy, iw * clamp(ghost, 0, 1), ih, .3); ctx.globalAlpha = 1; }
  if (k > 0) slice3(IMG['fx2_fill_' + fill], x + ix, y + iy, Math.max(ih * .6, iw * clamp(k, 0, 1)), ih, .3);
  if (glow > 0 && k > 0) { ctx.globalAlpha = glow; slice3(IMG.fx2_fill_green, x + ix, y + iy, Math.max(ih * .6, iw * clamp(k, 0, 1)), ih, .3); ctx.globalAlpha = 1; }
}
const PIP = { idle: 0, done: 1, cur: 2, rIdle: 3, rDone: 4, mIdle: 5, mDone: 6, boss: 7, ring: 8 };
function hudPip(i, x, y, d, al = 1) { const im = IMG.fx2_pips; if (!ok(im)) return; const cs = im.naturalHeight; ctx.globalAlpha = al; ctx.drawImage(im, i * cs, 0, cs, cs, x - d / 2, y - d / 2, d, d); ctx.globalAlpha = 1; }
function drawHUD() {
  const g = game, p = g.p; if (!p) return;
  const s = view.s, top = view.safeT + 8 * s, W = view.W, TH = HUD_BASE;
  // 카드를 고르는 동안에는 체력 막대 움직임도 멈춘다
  const hudLive = g.state !== 'card';
  if (hudLive) g.hudHp = approachSnap(g.hudHp === undefined ? p.hp : g.hudHp, p.hp, 5, 1 / 60, .3);
  // 체력
  const left = 46 * s, bw = 118 * s, bh = 18 * s, flash = g.hpFlash || 0, rise = flash > 0 ? 1 - Math.pow(flash, 3) : 1, hpShown = flash > 0 ? Math.round(g.hpFrom + (p.hp - g.hpFrom) * rise) : p.hp, f = clamp(hpShown / p.maxHp, 0, 1), f2 = clamp(g.hudHp / p.maxHp, 0, 1);
  if (flash > 0 && hudLive) g.hpFlash = Math.max(0, flash - 1 / 60 / 1.1);
  hudBar(left, top, bw, bh, f, 'red', !flash && f2 > f ? f2 : 0, 'gold', flash > 0 ? flash * .55 : 0);   // v88 그린 막대(뒤에 남는 몫 = 옅은 금빛, 회복 = 초록이 겹쳤다 빠짐)
  ctx.font = `${12 * s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  textOut(`${hpShown} / ${p.maxHp}`, left + bw / 2, top + bh / 2 + .5 * s, '#fff', 2.6);
  // v40 경험치 막대(체력 막대 바로 아래). v62 = 사냥 막대 + '선물'(가득 차면 금색 = 이 판 끝 카드가 빛나는 선물)
  if (!g.tut && g.xpNeed > 0 && !(g.boss && g.boss.barK > 0)) {
    const GB = g.fall || g.gbar || {};   // v101 본 게임도 끝없는 낙하와 같은 막대(규칙이 같아짐: 채우면 판 끝에 카드 한 장)
    const xy = top + bh + 2 * s, xh = 10 * s, gw = bw * .84, owed = g.giftOwed > 0 && !g.fall && !g.mode, max = owed || !!g.huntFull, miss = !owed && GB.missT !== undefined && (!!g.fall || g.t - GB.missT < .9), k = max ? 1 : miss ? 0 : clamp(g.xp / g.xpNeed, 0, 1);   // v62 사냥 막대: 차면 판 끝 카드가 빛나는 선물. v96 끝없는 낙하에서 못 채운 채 구역 끝 = 막대가 비워진다
    g.hudXp = hudLive ? approachSnap(g.hudXp === undefined ? k : g.hudXp, k, 8, 1 / 60, .002) : (g.hudXp || 0);
    // v96 흐름서 M-36: 못 채움 = 막대가 비워지며 두 번 크게 뜀 / 가득 = 몸에서 금빛 반짝이 셋이 막대로 날아가 닿는 순간 막대가 한 번 크게 뜀
    if (owed) ctx.globalAlpha = .5;   // v102 시작 카드로 첫 선물을 미리 받은 판: 찬 막대 + 카드가 흐리게
    const ft = GB.fullT !== undefined ? g.t - GB.fullT : 9, mp = miss ? .9 * Math.abs(Math.sin(Math.PI * 2 * clamp((g.t - GB.missT) / .9, 0, 1))) : ft > .4 && ft < .75 ? 1.1 * Math.sin(Math.PI * (ft - .4) / .35) : 0, mh = (xh + 2 * s) * (1 + mp);
    hudBar(left - gw * mp * .02, xy - 1 * s - (mh - xh - 2 * s) * .3, gw * (1 + mp * .04), mh, g.hudXp, max && ft > .4 ? 'gold' : 'green');   /* v98 금색은 반짝이가 닿는 순간부터 */   // v88 그린 막대: 차는 동안 초록, 가득 = 금빛 선물
    ctx.font = `${14 * s * (1 + mp * .1)}px ${FONT}`; const gf = IMG.hud_gift; if (!CUE_OLD && ok(gf)) { const D = 21 * s * (1 + mp * .5), gx = left + gw + 11 * s, gy = xy + xh / 2 - 1 * s, ga = ctx.globalAlpha; ctx.save(); ctx.translate(gx, gy); if (miss) ctx.rotate(Math.sin(g.t * 46) * .16); else if (max && ft > .4) ctx.rotate(Math.sin(g.t * 9) * .07); ctx.globalAlpha = ga * (miss ? .55 : max ? 1 : .7 + .3 * k); ctx.drawImage(gf, -D / 2, -D / 2, D, D * gf.naturalHeight / gf.naturalWidth); ctx.restore(); }   // v105 '선물' 글 대신 튜토리얼에서 배운 그 상자
    else { ctx.textAlign = 'left'; textOut('선물', left + gw * (1 + mp * .02) + 7 * s, xy + xh / 2, miss ? '#ff9a8a' : max && ft > .4 ? TH.gold : TH.xpTx, 2.4); ctx.textAlign = 'center'; }
    const sp = IMG.fx2_spark; if (ft < .6 && ok(sp)) for (let i = 0; i < 3; i++) { const q = clamp((ft - i * .06) / .42, 0, 1); if (q <= 0 || q >= 1) continue; const e = q * q, cs = sp.naturalHeight, D = (30 - 10 * e) * s, x = wx(p.x) + (left + gw * (.92 - i * .16) - wx(p.x)) * e + Math.sin(Math.PI * q) * (i - 1) * 34 * s, y = wy(p.y) - 24 * s + (xy - wy(p.y) + 24 * s) * e; ctx.drawImage(sp, 0, 0, cs, cs, x - D / 2, y - D / 2, D, D); }
    // v98 채점 '여운': 다 찬 뒤 구역 끝까지 막대 끝에 능력 카드 그림을 켜 두고 2초마다 한 번 톡 + 반짝
    const ci = IMG.fall_card; const near = !miss && !(max && ft > .4) && g.hudXp > .75; if (near && ok(ci)) { const h = 26 * s, w = h * ci.naturalWidth / ci.naturalHeight; ctx.globalAlpha = .25 + .45 * clamp((g.hudXp - .75) / .25, 0, 1); ctx.drawImage(ci, left + gw - 10 * s - w / 2, xy + xh / 2 - h / 2, w, h); ctx.globalAlpha = 1; }   // 예고: 4분의 3부터 흐리게 떠서 찰수록 밝아진다
    if (max && ft > .4 && ok(ci)) { const q = ((ft - .4) % 2) / .4, hop = q < 1 ? Math.sin(Math.PI * q) : 0, pop = ft < .75 ? 1 + .5 * Math.sin(Math.PI * (ft - .4) / .35) : 1 + .22 * hop, h = 30 * s * pop, w = h * ci.naturalWidth / ci.naturalHeight, cx = left + gw - 10 * s, cy = xy + xh / 2; ctx.drawImage(ci, cx - w / 2, cy - h / 2, w, h); if (hop > 0 && !owed && ok(sp)) { const cs = sp.naturalHeight, D = 20 * s * hop; ctx.drawImage(sp, 0, 0, cs, cs, cx + w * .3 - D / 2, cy - h * .45 - D / 2, D, D); } }
    ctx.globalAlpha = 1;
  }
  drawModeHud();   // v42 도전 모드: 남은 시간 · 장어 체력
  // 판 표시: 챕터 안의 9칸(전투·휴식·중간 보스·보스). 휴식 칸은 초록 잎, 마지막은 보스 해골
  const pip = hudPipLayout(W, s), wv = stageOf(g.wave) - 1, pipX = pip.x, pipY = top + 8 * s, gap = pip.gap, pr = pip.r;
  for (let i = 0; i < (g.mode ? 0 : STAGES); i++) {   // v42 도전 모드에서는 판 표시를 감춘다
    // v88 판 점 = 그린 단순한 원(오너: 판 점은 심플하게). 안 한 판 어두운 갈색 · 깬 판 금빛 · 지금 판 크림 + 금 고리 · 휴식 초록 · 중간 보스 주황 · 보스 빨강 해골
    const x = pipX + (i - (STAGES - 1) / 2) * gap, done = i < wv, cur = i === wv, kind = STAGE_PLAN[i], d = pr * 2.1;
    const id = kind === 'boss' ? PIP.boss : kind === 'rest' ? (done || cur ? PIP.rDone : PIP.rIdle) : kind === 'mid' ? (done || cur ? PIP.mDone : PIP.mIdle) : done ? PIP.done : cur ? PIP.cur : PIP.idle;
    hudPip(id, x, pipY, cur ? d * 1.12 : d, kind === 'boss' && !cur && !done ? .8 : 1);
    if (cur) hudPip(PIP.ring, x, pipY, d * 1.42);
  }
  const pw = 80 * s, prog = g.room ? 1 : clamp(p.y / Math.max(1, (g.isBossWave ? g.arenaTop * TILE : g.floorRow * TILE)), 0, 1);
  if (!g.boss && !g.mode) hudBar(pipX - pw / 2, pipY + 10 * s, pw, 6 * s, prog, 'gold');   // v88 진행 줄도 그린 막대
  // 파편
  const gx = W - 28 * s; ctx.font = `${15 * s}px ${FONT}`; ctx.textAlign = 'right';
  const hb = 1 + (g.hudBump || 0) * .45, im = IMG.o_rose;   // v79 F09(흐름서 M-04 ⑥): 숫자 + 파편 그림을 한 덩어리로 키움(하나마다 1.27 · 마지막 1.45), 튀는 동안 숫자 금색
  ctx.save(); if (hb > 1.001) { const cx = gx + 2.5 * s, cy = top + 9 * s; ctx.translate(cx, cy); ctx.scale(hb, hb); ctx.translate(-cx, -cy); }
  if (g.mode !== 'seal' || CUE_OLD) textOut(p.shards, gx, top + 9 * s, (g.hudBump || 0) > .15 ? '#ffe27a' : '#fff');
  if (ok(im) && (g.mode !== 'seal' || CUE_OLD)) { const h = 15 * s, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, gx + 5 * s, top + 1.5 * s, w, h); }
  ctx.restore();
  // 보스 체력
  if (g.boss && g.boss.barK > 0) {
    const b = g.boss, by = top + 26 * s, bw2 = W - 28 * s, x0 = 14 * s, F = (g.minis ? clamp(g.minis.reduce((a, m) => a + Math.max(0, m.hp), 0) / g.minis.reduce((a, m) => a + m.maxHp, 0), 0, 1) : clamp(b.hp / b.maxHp, 0, 1)) * b.barK * (g.seal && g.seal.fillT !== undefined ? clamp((g.t - g.seal.fillT) / .55, 0, 1) : 1);   /* v109 봉인전: 다 깎은 막대가 0에서 다시 차오른다 */
    ctx.font = `${12.5 * s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    b.barGhost = approachSnap(b.barGhost === undefined ? F : b.barGhost, F, 4, 1 / 60, .001);
    hudBar(x0, by + 11 * s, bw2, 14 * s, F, 'red', b.barGhost);   // v88 보스 체력 = 그린 막대
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x0 + (bw2) * .5 - .5 * s, by + 13 * s, 1.4 * s, 10 * s);
    if (g.mode !== 'seal' || CUE_OLD) textOut(b.def.name, W / 2, by + 3 * s, b.flash > 0 ? '#ffd24a' : '#fff', 3);
  }
  // v33: 콤보·신성 폭주는 위쪽 막대·숫자 대신 주인공 둘레 글자와 아우라로만 보여 준다(skills.js drawComboFx·drawAura)
}
function drawBanner() {
  const g = game, b = g.banner; if (!b || (g.state !== 'play' && g.state !== 'descend' && !(g.state === 'intro' && g.midStage))) return;   // v77 흐름서 M-04: 중간 보스 이름 띠가 등장(1.6초) 동안 안 그려져 끝에 0.4초만 보이던 것 → 등장 중에도 그린다
  const s = view.s, W = view.W, y = view.H * (b.low || !CUE_OLD && !g.fall && b.low === undefined && (b.low = g.state === 'descend' && !g.rest, b.top = g.state === 'play' && !g.rest, b.low) /* 처음 그릴 때 정해 끝까지. 떨어지는 장면(조작 잠김) = 주인공 아래 60%, 바로 조작하는 판 = 주인공 위 15%(60%면 다가오는 괴물을 가림), 휴식 · 중간 보스 등장 = 예전 26% */ ? .6 : g.fall ? .2 : b.top ? .15 : .26), k = b.t,   /* v103 첫 낙하 동안은 이름 띠를 주인공 아래에(떨어지는 몸을 가렸음) */ inA = clamp(k / .22, 0, 1), outA = clamp((b.life - k) / .25, 0, 1), ease = 1 - Math.pow(1 - inA, 3), h = (b.thin ? 48 : 58) * s; if (k < 0) return;   // v103 막대를 못 채우고 내려온 판은 막대가 먼저(0.7초), 띠는 그 뒤에 얇고 짧게
  ctx.globalAlpha = outA;
  if (inrOk()) { const pw = Math.min(W - 8 * s, 440 * s); inrPlate(b.gold ? 'plateG' : b.hard ? 'plateR' : 'plate', W / 2 + (1 - ease) * W, y, pw, h * .96); }   // v91 그린 이름 판(흐름서 M-32)
  else {
  ctx.fillStyle = b.gold ? 'rgba(70,40,0,.86)' : b.hard ? 'rgba(64,6,16,.88)' : 'rgba(28,18,10,.84)'; ctx.fillRect(W * (1 - ease), y - h / 2, W, h);
  ctx.fillStyle = b.hard ? '#ff5a6a' : '#f2bb4e'; ctx.fillRect(W * (1 - ease), y - h / 2, W, 2 * s); ctx.fillRect(W * (ease - 1), y + h / 2 - 2 * s, W, 2 * s);
  // v60 양피지 UI: 띠 안쪽에 점선 바늘땀
  ctx.strokeStyle = b.hard ? 'rgba(255,90,106,.45)' : 'rgba(242,187,78,.45)'; ctx.lineWidth = 1.2 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.beginPath(); ctx.moveTo(W * (1 - ease), y - h / 2 + 6 * s); ctx.lineTo(W * (2 - ease), y - h / 2 + 6 * s); ctx.moveTo(W * (ease - 1), y + h / 2 - 6 * s); ctx.lineTo(W * ease, y + h / 2 - 6 * s); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.globalAlpha = outA * clamp(inA * 1.6, 0, 1);   // v77 흐름서 M-04 검토: 띠 바탕이 들어오기 전 첫 프레임에 글자만 허공에 떠 보이던 것
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${(g.fall ? 15 : 13) * s}px ${FONT}`; if (b.hard) textOut(b.a, W / 2 + (1 - ease) * 80 * s, y - (inrOk() ? 11 : 13) * s, '#ffe9b0', 2.6); else inkText(b.a, W / 2 + (1 - ease) * 80 * s, y - (inrOk() ? 11 : 13) * s, INK.sub, '#ffe9b0', 2.6);
  ctx.font = `${22 * s}px ${FONT}`; if (b.hard) textOut(b.b, W / 2 - (1 - ease) * 80 * s, y + (inrOk() ? 11 : 10) * s, '#fff', 3.4); else inkText(b.b, W / 2 - (1 - ease) * 80 * s, y + (inrOk() ? 11 : 10) * s, INK.body, '#fff', 3.4);
  ctx.globalAlpha = 1;
}
function drawHints() {
  const g = game; if (!(g.hintT > 0) || g.state !== 'play') return;
  const al = clamp(g.hintT, 0, 1), s = view.s;
  ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${13 * s}px ${FONT}`;
  for (const [t, x, y] of [['이동', ui.stickHome.x, ui.stickHome.y - ui.knobR - 12 * s], ['공중에서 누르면 공격', clamp(ui.btn.x, view.W / 2, view.W - ctx.measureText('공중에서 누르면 공격').width / 2 - 10 * s), ui.btn.y - ui.btn.r - 14 * s]]) textOut(t, x, y);
  ctx.globalAlpha = 1;
}
function render(dt) {
  const g = game;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, view.W, view.H);
  if (!g.p || !['play', 'descend', 'intro', 'bossdead', 'dying', 'continue', 'card', 'pause', 'result', 'guide'].includes(g.state)) return;   // guide = v38 안내 중(멈춤)
  drawSky();
  // 심층 챕터(7~12): 배경만 더 어둡고 붉게 가라앉힌다(몬스터·지형은 그대로 밝아 구분된다)
  if (g.deep && !g.room) { ctx.globalAlpha = g.deepK ?? 1; ctx.fillStyle = 'rgba(14,2,10,.38)'; ctx.fillRect(0, 0, view.W, view.H); const q = ctx.createRadialGradient(view.W / 2, view.H * .45, view.H * .2, view.W / 2, view.H * .45, view.H * .75); q.addColorStop(0, 'rgba(120,0,30,0)'); q.addColorStop(1, `rgba(110,0,24,${(.36 + .12 * Math.sin(g.t * 2.2)).toFixed(3)})`); ctx.fillStyle = q; ctx.fillRect(0, 0, view.W, view.H); ctx.globalAlpha = 1; }
  ctx.save();
  g.shX = g.shY = 0; if (g.shake > .05) ctx.translate(g.shX = (Math.random() - .5) * g.shake * view.s * .7, g.shY = (Math.random() - .5) * g.shake * view.s * .7);   // v119 어둠 위에 다시 그리는 것(darkfire.js)도 같은 만큼 흔들린다
  ctx.translate(0, g.kick * view.s);
  drawDecor();
  // 중간 보스 방은 발판이 전투 공간이라 어두운 막 위에 그린다. 다른 방은 막이 앞쪽이다
  const miniRoom = g.room && g.room.kind === 'mini';
  if (g.room) drawRoomBg();   // v40 방마다 다른 배경 그림(발판 뒤)
  if (miniRoom) drawRoomBack();
  if (readLv() >= 3 && !miniRoom) { ctx.fillStyle = 'rgba(8,6,20,.30)'; ctx.fillRect(-20, -40, view.W + 40, view.H + 80); }   // v68 N08 배경만 한 단계 어둡게(발판 · 괴물은 이 뒤에 그린다)
  if (g.eel) drawEelBack();   // v94 공격하는 장어는 바 뒤(밟을 바가 늘 보이게)
  const wob = g.eel ? g.eel.wob * view.s : 0;   // v94 씹는 동안 탑과 바 위의 주인공이 같이 떨린다
  drawSkillsBack(); if (wob) { ctx.save(); ctx.translate(wob, 0); drawTiles(); ctx.restore(); } else drawTiles(); if (g.fall) drawSeal(); drawDoors(); drawRest(); drawPortal();
  if (g.room && !miniRoom) drawRoomBack();
  // 중간 보스는 발판과 어두운 막 앞에 그린다. 바닥 아래만 잘라 땅에서 올라오는 모습은 그대로 둔다
  if (!g.minis && g.boss && g.boss.alive !== false) { const B = g.boss, fy = B.floorY === undefined ? 1e6 : B.floorY; ctx.save(); ctx.beginPath(); ctx.rect(0, -view.H, view.W, view.H + wy(fy) + (B.y > fy + 4 ? 0 : 6 * view.s)); ctx.clip(); drawBoss(); ctx.restore(); drawBossBits(); }   // v103 채점 '발판이 보스 몸을 가로지른다' → 챕터 보스도 중간 보스처럼 발판 앞에
  if (g.minis) { ctx.save(); ctx.beginPath(); ctx.rect(0, -view.H, view.W, view.H + wy((g.midStage || g.room).floorY)); ctx.clip(); drawMinis(); ctx.restore(); drawBossBits(); }
  if (g.zone === 'water' && !g.room) drawWaterTint(.75, 40);   // v105 물빛은 괴물 · 주인공 뒤에
  for (const j of g.jars) if (j.alive) drawJar(j);
  drawZoneObjs();   // v41 구역 물건
  for (const s of g.shards) drawShard(s);
  drawHearts();
  drawHaz();
  drawHiMark();   // v116 신성 폭주 문장
  for (const e of g.enemies) if (e.alive) { artB = e.B || null; drawEnemy(e); } artB = null;
  drawEnemyShots(); drawBullets();
  if (g.eel) drawEelRay();   // v94 빔은 주인공 뒤(맞아도 주인공이 보이게)
  drawWarnBack(); drawCorpse(); drawCueBack();
  if (g.state !== 'dying' && g.state !== 'continue') { if (wob && g.p.onGround) { ctx.save(); ctx.translate(wob, 0); drawHero(); ctx.restore(); } else drawHero(); drawSkillsFront(); } else if (g.state === 'dying' && g.dieS) drawDying();
  if (g.tut && g.tutS && g.tutS.v2) drawTutWorld();
  drawFx(); drawFx2(); drawCueSoul(); drawCueFront(); drawCueStat();
  if (g.mode) drawModeFront();   // v94 씹는 장어 · 빔은 주인공보다 앞 레이어
  if (g.room) drawRoomFront();
  drawDoorPrompt(); drawRestPrompt();
  ctx.restore();
  if (g.room) drawTrapWarn();   // v40 함정 경고(화면 전체)
  drawHardWarn();   // v46 어려움 판 시작 경고
  drawZoneScreen(); drawZoneBanner();   // v41 어둠 · 물빛 · 구역 알림
  // 전체 화면 효과. 어둠(첫 번째 어둠의 2단계): 주인공 둘레만 보인다
  if (g.dark > 0 && g.p) { const px = wx(g.p.x), py = wy(g.p.y), q = ctx.createRadialGradient(px, py, 70 * view.s, px, py, 170 * view.s); q.addColorStop(0, 'rgba(6,2,16,0)'); q.addColorStop(1, `rgba(6,2,16,${.9 * Math.min(1, g.dark)})`); ctx.fillStyle = q; ctx.fillRect(0, 0, view.W, view.H); }
  if (g.whiteout > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(.85, g.whiteout)})`; ctx.fillRect(0, 0, view.W, view.H); }
  const low = g.p && g.p.hp / g.p.maxHp < .3 ? (.35 + Math.sin(g.t * 5) * .12) : 0, v = Math.max(g.vign, low);
  if (v > 0) {
    const q = ctx.createRadialGradient(view.W / 2, view.H / 2, view.H * .28, view.W / 2, view.H / 2, view.H * .68);
    q.addColorStop(0, 'rgba(255,20,50,0)'); q.addColorStop(1, `rgba(220,10,40,${v * .72})`); ctx.fillStyle = q; ctx.fillRect(0, 0, view.W, view.H);
  }
  drawCueEdge();
  if (g.eel) drawEelScreen();   // v94 분노 테두리 · 클리어!
  if (g.cine > 0) drawCine();
  const tut2 = g.tut && g.tutS && g.tutS.v2;   // v103 새 튜토리얼은 위쪽 정보(체력 · 판 점 · 재화)를 숨기고 제 화면을 그린다
  if (g.state !== 'result') { if (!tut2) drawHUD(); drawCueHud(); if (g.state !== 'dying' && g.state !== 'continue') drawComboFx(); if (g.state === 'play' || g.state === 'guide') { if (!tut2) drawButtons(dt); else if (tutLock()) g.tutS.btnT = 0; else if (g.tutS.step >= 1) { const k = Math.min(1, (g.tutS.btnT = (g.tutS.btnT || 0) + 1 / 60) / .3), z = k < .6 ? k / .6 * 1.25 : 1.25 - (k - .6) / .4 * .25; ctx.save(); ctx.translate(ui.btn.x, ui.btn.y); ctx.scale(z, z); ctx.translate(-ui.btn.x, -ui.btn.y); drawButtons(dt); ctx.restore(); } drawStick(); } drawBanner(); drawHints(); if (tut2) drawTutHud(); drawDebug(); }
  if (g.fade > 0) { ctx.fillStyle = `rgba(4,4,12,${g.fade})`; ctx.fillRect(0, 0, view.W, view.H); }
}
