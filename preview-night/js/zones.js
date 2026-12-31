/* v41 구역 규칙(zones.js): 다운웰처럼 챕터마다 규칙 하나를 비튼다. 사용자 요청(2026-11-19): "챕터가 지나도 괴물 색만 살짝 바뀌고 지형이 다 비슷하다"
   dark  지하묘지: 어둡다(주인공 둘레만 보임). 길이 봉인 바닥으로 막혀 있고, 그 위의 횃불을 밟아 켜면 바닥이 무너져 길이 열린다. 켠 횃불은 주변을 밝히고 탄을 채운다
   water 수중: 천천히 떨어진다. 산소가 줄고 0이 되면 체력이 깎인다. 조개를 밟으면 산소가 찬다
   spike 림보: 벽과 바닥이 모두 가시. 발판이 없고 떠다니는 괴물만 있다 → 괴물을 밟으며 내려간다. 군데군데 가시 바닥에 난 틈으로 지나가야 한다
   구역은 챕터 단위(ZONE_PLAN, data.js). 구역 전용 카드(c.zone)는 그 구역에서만 나온다. 보스 판 · 휴식 판에는 규칙을 걸지 않는다 */
'use strict';
const ZONE_NAME = { dark: '지하묘지', water: '수중', spike: '가시 림보' };
const ZONE_INFO = {
  dark: { title: '지하묘지', rule: '횃불을 밟아 길을 여세요', col: '#ffb45a' },
  water: { title: '수중', rule: '신성 폭주로 숨을 되찾으세요', col: '#7fe0ff' },
  spike: { title: '가시 림보', rule: '괴물을 밟으며 내려가세요', col: '#ff6c8a' },
};
const ZONE = {
  dark: { sight: 146, torch: 170, every: [15, 19], gate: 2 },                                  // 시야 반지름 · 켠 횃불이 밝히는 반지름 · 봉인 바닥 간격(칸) · 열리는 틈(칸)
  water: { grav: .6, maxFall: .6, run: .86, o2: 100, drain: 4.5, clam: 40, hurt: .06, every: 1, gap: 13, rows: .5, accel: .3, drag: 3, walk: .45, fish: [2.2, 3.4], cruise: 120, jelly: 16, shade: 1.15 },   // v62 walk = 바닥 괴물 배수(물속엔 헤엄치는 괴물이 주인), fish = 물고기(박쥐 자리) 돌진 간격 초, cruise = 헤엄 속도, jelly = 해파리(눈알 자리) 둥실 폭, shade = 그림자 속도 배수(물 저항을 안 받는다). accel = 좌우 가속 배수(물의 관성: 천천히 붙고 멈출 때 미끄러진다), drag = 솟아오를 때 물 저항(초당 감쇠). 산소 100이 약 22초. 0이면 1초마다 최대 체력의 6%. v61 rows = 판 길이 배수(천천히 떨어지고 조개를 찾느라 같은 길이에서 전투 판이 약 3배 걸려서)
  spike: { spacing: .55, net: [16, 20], gap: 3, wallDmg: 18 },                                  // 떠다니는 괴물 간격 배수 · 가시 바닥 간격(칸) · 틈(칸) · 벽 가시 피해(챕터 배수 전)
};
loadImg('z_torch', 'assets/map/zone/torch.webp', true);
const zoneOn = k => game.zone === k;
const zoneSight = () => ZONE.dark.sight * (has('z_lamp') ? 1.4 : 1);
const o2Max = () => ZONE.water.o2 + (has('z_lung') ? 40 : 0);
/* 판을 다 지은 뒤(buildWave 끝) 구역 물건을 놓는다. R = 판의 난수 */
function zoneBuild(R, F, lastRow, sh) {
  const g = game; g.torches = []; g.o2 = o2Max(); g.o2T = 0; g.zoneT = 0;
  if (!g.zone) return;
  const clearRows = (r0, r1) => { for (let r = r0; r <= r1; r++) for (let c = 1; c < COLS - 1; c++) lvl.set(c, r, EMPTY); };
  const doorNear = r => g.doors.some(d => Math.abs(d.row - r) < 5);
  if (g.zone === 'dark') {
    // 봉인 바닥: 가로 한 줄을 통째로 막고, 그 위에 횃불 하나. 횃불을 켜면 틈(gate)이 무너진다
    let r = 22 + sh;
    while (r < lastRow - 8) {
      if (!doorNear(r)) {
        clearRows(r - 3, r - 1); for (let c = 1; c < COLS - 1; c++) lvl.set(c, r, HARD);
        const gc = 1 + Math.floor(R() * (COLS - 2 - ZONE.dark.gate + 1)), gate = []; for (let i = 0; i < ZONE.dark.gate; i++) gate.push(gc + i);
        let tc; do { tc = 1 + Math.floor(R() * (COLS - 2)); } while (Math.abs(tc - gc - (ZONE.dark.gate - 1) / 2) < 2.4);
        for (const c of gate) for (let q = 1; q <= 3; q++) if (r + q < lastRow) lvl.set(c, r + q, EMPTY);   // 틈 바로 아래가 돌로 막혀 있으면 열려도 못 내려간다(30판 중 2판) → 3칸을 비운다
        g.torches.push({ x: (tc + .5) * TILE, y: r * TILE, row: r, gate, lit: false, t: 0 });
        g.enemies = g.enemies.filter(e => !(e.y > (r - 3.2) * TILE && e.y < (r + 1.2) * TILE)); g.jars = g.jars.filter(j => !(j.y > (r - 3.2) * TILE && j.y < (r + 1.2) * TILE));
      }
      r += ZONE.dark.every[0] + Math.floor(R() * (ZONE.dark.every[1] - ZONE.dark.every[0] + 1));
    }
    lampBuild(F); g.lampLv = 0;   // v118 아래 구간의 등잔(darkfire.js)
  }
}
/* 림보의 판 짜기: 발판 대신 벽에서 나온 가시 턱과, 틈이 하나 난 가시 바닥. buildWave의 발판 고리 대신 부른다 */
/* v119 지형 덩어리(오너 '맵 구조도 바뀌었으면해'): 손으로 그린 구간 둘을 판의 앞쪽(10~22%) · 뒤쪽(46~58%) 자리부터 끼운다. 모양은 자료 파일(assets/map/chunks_b4.json, 한 글자 = 한 칸)이라 유니티에서도 그대로 쓴다.
   아직 못 받았거나 폭이 다르면 예전처럼 짓는다. 어려움 · 도전에는 없다. 끄기 = 주소 ?chunk=old */
const CHUNK = { on: !/[?&]chunk=old/.test(typeof location === 'undefined' ? '' : location.search), at: [[.1, .22], [.46, .58]], lead: 10, gap: 10, data: null, force: null };
fetch('assets/map/chunks_b4.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.cols === COLS - 2 && j.chunks.every(c => c.rows.every(s => s.length === j.cols))) CHUNK.data = j.chunks; }).catch(() => {});
function chunkPlan(R, r0, lastRow) {
  const g = game, st = stageOf(g.wave); g.chunks = []; if (!CHUNK.on || !CHUNK.data || !cliffE(g.wave) || g.fk) return [];
  const pool = CHUNK.data.filter(c => c.from <= st), o = []; if (CHUNK.force) return CHUNK.at.map(a => ({ at: Math.round(r0 + (lastRow - r0) * (a[0] + R() * (a[1] - a[0]))), c: CHUNK.data.find(c => c.id === CHUNK.force), flip: R() < .5 }));
  for (const a of CHUNK.at) { const c = pool.splice(Math.floor(R() * pool.length), 1)[0]; o.push({ at: Math.round(r0 + (lastRow - r0) * (a[0] + R() * (a[1] - a[0]))), c, flip: c.mirror && R() < .5 }); }
  return o;
}
const CHUNK_MON = { b: 'bat', e: 'eye', s: 'sac' };
function chunkPut(P, r, put, R) {
  const g = game, last = g.nets.length ? g.nets[g.nets.length - 1].row + CHUNK.lead : 0, top = Math.max(r, last) + P.c.pad[0], h = P.c.rows.length;   // 앞 가시 바닥에서 옆으로 옮겨 갈 만큼(lead) 비운다
  P.c.rows.forEach((s, i) => { for (let k = 0; k < s.length; k++) { const ch = s[P.flip ? s.length - 1 - k : k], c = 1 + k, x = (c + .5) * TILE, y = (top + i + .5) * TILE; if (ch === '^') put(c, top + i, SPIKE); else if (CHUNK_MON[ch]) g.enemies.push(mkEnemy(CHUNK_MON[ch], x, y, ch === 'b' ? { sleep: true, ph: R() * 6 } : { baseX: x, baseY: y, ph: R() * 6 })); } });
  g.chunks.push({ id: P.c.id, flip: !!P.flip, r0: top - P.c.pad[0], top, r1: top + h + P.c.pad[1] }); return top + h + P.c.pad[1];
}
function zoneSpikeLevel(R, put, r0, lastRow) {
  const g = game, gw = ZONE.spike.gap + (cliffE(g.wave) ? CLIFF.gapE[cliffStep(g.wave)] : 0); g.nets = [];   // v98 챕터 4 앞쪽 판은 가시 바닥의 틈을 넓게
  let r = r0, next = r0 + 6 + Math.floor(R() * 4); const plan = chunkPlan(R, r0, lastRow);
  while (r < lastRow - 2) {
    if (plan.length && r >= plan[0].at) { const P = plan.shift(); if (r + CHUNK.lead + P.c.rows.length + P.c.pad[0] + P.c.pad[1] < lastRow - 4) { r = chunkPut(P, r, put, R); next = r + CHUNK.gap; continue; } }
    if (r >= next) {   // 가시 바닥(틈 하나)
      const gap = 1 + Math.floor(R() * (COLS - 2 - gw + 1));
      for (let c = 1; c < COLS - 1; c++) if (c < gap || c >= gap + gw) put(c, r, SPIKE);
      g.nets.push({ row: r, gap, w: gw }); next = r + ZONE.spike.net[0] + Math.floor(R() * (ZONE.spike.net[1] - ZONE.spike.net[0] + 1)); r += 4; continue;
    }
    if (R() < .3) { const side = R() < .5 ? 0 : 1, len = 1 + Math.floor(R() * 2); for (let i = 0; i < len; i++) put(side ? COLS - 2 - i : 1 + i, r, SPIKE); }
    r += 3 + Math.floor(R() * 3);
  }
}
/* 1프레임. play.js tick에서 부른다 */
function zoneTick(dt) {
  const g = game, p = g.p; if (!g.zone || g.room || g.state !== 'play') return;
  g.zoneT += dt;
  const stompOn = (o, r, h) => p.vy > 0 && Math.abs(p.x - o.x) < r + p.w / 2 && Math.abs(p.y + p.h / 2 - (o.y - h)) < 14;
  if (g.zone === 'dark') {
    for (const t of g.torches) {
      if (t.lit) { t.t += dt; continue; }
      if (!stompOn(t, 14, 26) && !(Math.abs(p.x - t.x) < 16 && Math.abs(p.y - (t.y - 22)) < 30 && p.onGround === false && p.vy > 0)) continue;
      t.lit = true; t.t = 0; p.vy = -T.stompV * .9; p.squash = -.22; refill(p); sfx.boom(); vibrate(30); g.shake = Math.max(g.shake, 7);
      g.fx.push({ type: 'ring', x: t.x, y: t.y - 30, r: LAMP.on ? 78 : 120, col: 'rgba(255,190,100,.95)', t: 0, life: LAMP.on ? .3 : .45 }); sparks(t.x, t.y - 34, 14, '#ffb45a', 260, .5);
      cueText(t.x, t.y - 70, '길이 열렸다!', '#ffd28a', true);
      lampLight(t);
      if (has('z_ember')) { healBy(p.maxHp * .05); g.hpFrom = p.hp; g.hudHp = p.hp; g.hpFlash = 1; }
      g.later.push({ t: .35, fn: () => { for (const c of t.gate) if (lvl.at(c, t.row)) breakTile(c, t.row); g.shake = Math.max(g.shake, 9); } });
    }
    lampTick(dt);
  } else if (g.zone === 'water') {
    const Z = ZONE.water;
    if (!p.high) g.o2 = Math.max(0, g.o2 - Z.drain * 1.15 * (has('z_gill') ? .7 : 1) * dt);
    if (g.o2 <= 0 && !g.god) { g.o2T += dt; if (g.o2T >= Z.every) { g.o2T = 0; g.killer = null; const d = Math.max(1, Math.round(p.maxHp * Z.hurt)); p.hp -= d; p.hitFlash = .12; g.vign = 1; g.shake = Math.max(g.shake, 6); popup(p.x, p.y - 34, '-' + d, '#8fd8ff', true); sfx.hurt(); if (p.hp <= 0) { p.hp = 0; gameOver(); return; } } } else g.o2T = 0;
    if (Math.random() < dt * 5) g.fx.push({ type: 'dot', x: p.x + (Math.random() - .5) * 14, y: p.y - 22, vx: (Math.random() - .5) * 14, vy: -50 - Math.random() * 40, t: 0, life: 1, r: 1.5 + Math.random() * 2, col: 'rgba(200,245,255,.7)', g: 0 });
  } else if (g.zone === 'spike') {
    // 벽 가시: 양쪽 벽에 몸이 닿으면 찔린다
    if (p.inv <= 0 && !g.god && (p.x - p.w / 2 <= TILE + 1.5 || p.x + p.w / 2 >= WORLD_W - TILE - 1.5)) { const left = p.x < WORLD_W / 2; hurt(left ? p.x - 30 : p.x + 30, Math.round(ZONE.spike.wallDmg * DIFF.dmg(g.wave)), 'environment'); p.vx = left ? 220 : -220; }
  }
}
/* 그리기: 물건(발판 앞, 괴물 뒤) */
function drawZoneObjs() {
  const g = game, s = view.s; if (!g.zone || g.room) return;
  if (g.zone === 'dark') for (const t of g.torches) {
    const x = wx(t.x), y = wy(t.y); if (y < -80 || y > view.H + 80) continue;
    const im = IMG.z_torch, h = 40 * s, lk = LAMP.on ? LAMP.grow[t.lv || 0] : 1; if (ok(im)) { const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - w / 2, y - h, w, h); }
    const by = y - h * .78;
    if (t.lit) {   // 타오르는 불(몸통 2겹 + 속불)
      const fl = Math.min(1, t.t * 4), q = g.t * 9 + t.x;
      const gl = ctx.createRadialGradient(x, by - 10 * s, 2 * s, x, by - 10 * s, 46 * s); gl.addColorStop(0, 'rgba(255,190,90,.55)'); gl.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 46 * s, by - 56 * s, 92 * s, 92 * s);
      if (inrOk()) { inr('coal', x - 12 * s, by - 6 * s, 24 * s, 8 * s); const pop = 1 + .22 * Math.max(0, 1 - Math.abs(t.t - .16) / .16); if (LAMP.on) lampTongues(x, by + 5 * s, 27 * s * (.55 + .45 * fl) * pop, t.lv || 0, g.t + t.x, t.x); else inrFlame(x, by + 5 * s, 27 * s * lk * (.55 + .45 * fl) * pop, g.t + t.x, .82); } else {   // v91 그린 불꽃 6장
      flameTongue(x, by, (26 + Math.sin(q) * 4) * s * fl, 9 * s, Math.sin(q * .7) * 2 * s, .04, '#ff6a1a', '#ffb02e', 'rgba(255,220,120,0)');
      flameTongue(x - 3 * s, by, (17 + Math.sin(q * 1.3) * 3) * s * fl, 6 * s, Math.sin(q * .9) * 2 * s, -.06, '#ffd24a', '#fff2b0', 'rgba(255,255,255,0)'); }
    } else {   // 꺼진 횃불: 어둠 속에서도 보이게 불씨가 깜박인다
      const a = .55 + .35 * Math.sin(g.t * 5 + t.x); if (inrOk()) inrCoal(x, by - 2 * s, .5 + .5 * Math.sin(g.t * 5 + t.x)); else { ctx.fillStyle = `rgba(255,140,50,${a})`; ctx.beginPath(); ctx.arc(x - 3 * s, by - 2 * s, 2.2 * s, 0, 7); ctx.arc(x + 4 * s, by - 3 * s, 1.8 * s, 0, 7); ctx.fill(); }
      // 열릴 틈: 바닥에 금빛 문양
      if (inrOk()) for (const c of t.gate) { ctx.globalAlpha = .7 + .3 * Math.sin(g.t * 3 + c); inr('seal', wx(c * TILE) + 1 * s, y + 2 * s, (TILE - 2) * s, 8 * s); ctx.globalAlpha = 1; }
      else for (const c of t.gate) { ctx.fillStyle = `rgba(255,190,90,${.28 + .16 * Math.sin(g.t * 3 + c)})`; ctx.fillRect(wx(c * TILE) + 3 * s, y + 3 * s, (TILE - 6) * s, 5 * s); }
    }
  }
  if (g.zone === 'dark') drawLamps();
  if (g.zone === 'spike') {   // 양쪽 벽의 가시 띠(화면에 보이는 만큼)
    const sp = bimg('o_spike'), top = Math.floor(g.cam / 14) * 14, n = Math.ceil(view.worldH / 14) + 2;
    if (inrOk()) {   // v91 벽 가시 = 그린 가시(끝이 밝은 분홍 — 바닥 가시 그림을 눕히면 어두워서 묻혔음)
      const d = 17 * s, hh = 15 * s;
      for (let i = 0; i < n; i++) { const yy = wy(top + i * 14 + 7); inr('thorn', wx(TILE) - 1 * s, yy - hh / 2, d, hh); ctx.save(); ctx.translate(wx(WORLD_W - TILE) + 1 * s, yy); ctx.scale(-1, 1); inr('thorn', 0, -hh / 2, d, hh); ctx.restore(); }
    } else if (ok(sp)) {
      const t0 = Math.floor(g.cam / 40) * 40, m = Math.ceil(view.worldH / 40) + 2, d = 17 * s, L = 40 * s;
      for (let i = 0; i < m; i++) for (const [bx, a] of [[wx(TILE), Math.PI / 2], [wx(WORLD_W - TILE), -Math.PI / 2]]) { ctx.save(); ctx.translate(bx, wy(t0 + i * 40 + 20)); ctx.rotate(a); ctx.drawImage(sp, -L / 2 - .3, -d, L + .6, d + 2 * s); ctx.restore(); }
    } else
    for (let i = 0; i < n; i++) {
      const yy = wy(top + i * 14), x0 = wx(TILE), x1 = wx(WORLD_W - TILE), w = 13 * s, hh = 6.6 * s;
      for (const [bx, d] of [[x0, 1], [x1, -1]]) { ctx.fillStyle = '#3a1322'; ctx.beginPath(); ctx.moveTo(bx, yy); ctx.lineTo(bx + d * w, yy + hh); ctx.lineTo(bx, yy + hh * 2); ctx.fill(); ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.moveTo(bx + d * w * .45, yy + hh * .55); ctx.lineTo(bx + d * w, yy + hh); ctx.lineTo(bx + d * w * .45, yy + hh * 1.45); ctx.fill(); }
    }
  }
}
/* 화면 전체 효과: 어둠(구멍 뚫린 막) · 물빛. 오프스크린 캔버스를 쓰지 않는다(아이폰) */
function drawWaterTint(k, pad = 0) { const W = view.W, H = view.H, wg = ctx.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, `rgba(40,160,220,${.26 * k})`); wg.addColorStop(1, `rgba(8,50,135,${.46 * k})`); ctx.fillStyle = wg; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2); }
function drawZoneScreen() {
  const g = game, s = view.s, W = view.W, H = view.H, p = g.p; if (!g.zone || g.room || !p) return;
  if (g.zone === 'water') {
    // v62(오너: 수중인지 티가 안 난다) 물빛을 진하게 + 위에서 내려오는 빛줄기 · 떠다니는 부유물 · 올라가는 거품 · 가장자리 푸른 그늘. 모두 그때그때 계산(배열 · 오프스크린 캔버스 없음)
    drawWaterTint(.3);   // v105 물빛의 대부분은 괴물 · 주인공 뒤에(render.js), 앞에는 30%만 → 물속에서도 몸이 또렷하다
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {   // 빛줄기: 위에서 비스듬히, 천천히 흔들린다
      const cx = W * (.12 + i * .27) + Math.sin(g.t * .35 + i * 1.7) * 26 * s, w0 = (18 + (i % 2) * 14) * s, w1 = w0 * 3.2, sk = 70 * s, a = .07 + .035 * Math.sin(g.t * .8 + i * 2.1);
      const rg = ctx.createLinearGradient(0, 0, 0, H * .85); rg.addColorStop(0, `rgba(190,245,255,${a})`); rg.addColorStop(1, 'rgba(190,245,255,0)'); ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(cx - w0, 0); ctx.lineTo(cx + w0, 0); ctx.lineTo(cx + sk + w1, H * .85); ctx.lineTo(cx + sk - w1, H * .85); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(205,240,255,.32)';   // 부유물: 화면보다 느리게 흘러(시차) 깊이가 느껴진다
    for (let i = 0; i < 34; i++) { const k = i * 7.31, x = ((i * 97.7 + Math.sin(g.t * .4 + k) * 14) * s) % W, y = (((i * 131.3) - g.cam * .45 - g.t * (6 + i % 5)) * s % H + H) % H; if (bitOk()) drawBit(3, x, y, (4 + i % 3 * 2) * s, .34 + .22 * Math.sin(g.t * 1.7 + k)); else ctx.fillRect(x, y, (1 + i % 2) * s, (1 + i % 2) * s); }
    ctx.strokeStyle = 'rgba(215,248,255,.55)'; ctx.lineWidth = 1.1 * s;   // 올라가는 거품(양쪽 벽 가까이 세 줄기씩)
    for (let i = 0; i < 18; i++) { const col = i % 6, side = col < 3 ? 0 : 1, bx = side ? W - (26 + (col - 3) * 22) * s : (26 + col * 22) * s, sp = 34 + (i * 13) % 30, y = H - ((g.t * sp + i * 157) * s % (H + 60 * s)), r = (1.6 + (i % 3) * .9) * s; if (bitOk()) { drawBit(i % 7 === 3 ? 2 : i % 2, bx + Math.sin(g.t * 2.2 + i) * 5 * s, y, r * (i % 7 === 3 ? 6.5 : 4.2), .8); continue; } ctx.beginPath(); ctx.arc(bx + Math.sin(g.t * 2.2 + i) * 5 * s, y, r, 0, 7); ctx.stroke(); }
    const eg = ctx.createRadialGradient(W / 2, H * .5, H * .32, W / 2, H * .5, H * .78); eg.addColorStop(0, 'rgba(6,30,90,0)'); eg.addColorStop(1, 'rgba(6,30,90,.34)'); ctx.fillStyle = eg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(190,240,255,.14)'; ctx.lineWidth = 2 * s;   // 흔들리는 물결 빛
    for (let i = 0; i < 4; i++) { const yy = ((g.t * 14 + i * 230) % (H + 120)) - 60; ctx.beginPath(); for (let x = 0; x <= W; x += 24 * s) { const y2 = yy + Math.sin(x * .012 + g.t * 1.3 + i) * 10 * s; x ? ctx.lineTo(x, y2) : ctx.moveTo(x, y2); } ctx.stroke(); }
    if (g.o2 < o2Max() * .25) { const a = (.18 + .16 * Math.sin(g.t * 9)) * (1 - g.o2 / (o2Max() * .25)); const vg = ctx.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .65); vg.addColorStop(0, 'rgba(20,40,120,0)'); vg.addColorStop(1, `rgba(10,20,90,${a + .2})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
  }
  if (g.zone === 'dark') {
    const holes = [[wx(p.x), wy(p.y - 6), zoneSight() * s]];
    for (const t of g.torches) if (t.lit) { const y = wy(t.y - 30); if (y > -300 * s && y < H + 300 * s) holes.push([wx(t.x), y, ZONE.dark.torch * s * Math.min(1, .3 + t.t * 2)]); }
    const HL = lampHoles(holes);   // v118 등잔 · 불씨 빛
    // v105 어둠 = '구멍 밖'만 겹쳐 자르고(clip evenodd를 구멍마다) 칠하기를 반지름을 늘려 가며 열 번 → 가장자리가 부드러운 원(예전 가로 띠 방식은 계단처럼 깨지고 세 겹 띠가 보였다). 빛 밖도 20%는 남겨 아래에서 올 것이 어렴풋이 보인다(예전 6%)
    if (LAMP.on) { drawDark(HL); drawDarkFoes(HL); } else {
    const nq = fxLow() ? 4 : 10, aq = 1 - Math.pow(.2, 1 / nq); for (let q = 0; q < nq; q++) { const k = .56 + (q + 1) / nq * .44;
      ctx.save(); for (const [x, y, r0] of HL) { ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(x + r0 * k, y); ctx.arc(x, y, r0 * k, 0, 7); ctx.clip('evenodd'); }
      ctx.fillStyle = `rgba(4,3,10,${aq})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    }
    // 꺼진 횃불의 불씨는 어둠 위에도 보인다
    drawNextTorch();
    for (const t of g.torches) if (!t.lit) { const x = wx(t.x), y = wy(t.y - 30); if (y < -20 || y > H + 20) continue; const a = .5 + .4 * Math.sin(g.t * 5 + t.x); if (inrOk()) { const q = 1.5 * lampFlare(t); inrCoal(x, y - 1 * s, .5 + .5 * Math.sin(g.t * 5 + t.x)); if (q > 0) { ctx.globalAlpha = .95; inrFlame(x, y + 3 * s, 25 * s * q, g.t * 1.6, .9); ctx.globalAlpha = 1; } continue; } ctx.fillStyle = `rgba(255,150,60,${a})`; ctx.beginPath(); ctx.arc(x, y, 3 * s, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,170,80,${a * .25})`; ctx.beginPath(); ctx.arc(x, y, 12 * s, 0, 7); ctx.fill(); }
    drawLampTop();
  }
}
/* HUD: 구역 이름 표시 + 수중이면 산소 막대(경험치 막대 아래) */
function drawBreathGauge() {
 const g=game,p=g.p,s=view.s;if(!p||g.zone!=='water'||g.room)return;
 const x=wx(p.x),y=wy(p.y)-57*s,r=9.5*s,k=clamp(g.o2/o2Max(),0,1),low=k<=.3,glow=g.o2Glow||0;
 if(inrOk()){if(glow>0&&ok(IMG.fx2_ring_cyan)){const im=IMG.fx2_ring_cyan,cs=im.naturalHeight,D=(r+3*s+(1-glow)*6*s)/.36;ctx.globalAlpha=glow;ctx.drawImage(im,2*cs,0,cs,cs,x-D/2,y-D/2,D,D);ctx.globalAlpha=1;}inrDonut(x,y,25*s,k,low&&Math.sin(g.t*12)>-.3);return;}   // v91 그린 도넛
 if(glow>0){ctx.globalAlpha=glow*.55;ctx.strokeStyle='#8ff0ff';ctx.lineWidth=5*s;ctx.beginPath();ctx.arc(x,y,r+2*s+(1-glow)*5*s,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
 ctx.lineCap='round';ctx.lineWidth=3.2*s;ctx.strokeStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
 if(k>0){ctx.strokeStyle=low?(Math.sin(g.t*12)>0?'#ff526f':'#ffb5c2'):'#76e5ff';ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*k);ctx.stroke();}ctx.lineCap='butt';
}
/* 판 시작 알림: 구역 이름과 규칙 한 줄(2.6초) */
function drawZoneBanner() {
  const g = game, s = view.s, W = view.W, H = view.H; if (!g.zone || g.room || g.zoneT === undefined || g.zoneT > (CUE_OLD ? 2.6 : 3.8) || g.state === 'card') return;
  // v111 판 이름 띠와 두 장이 겹쳐 주인공 · 적을 2초쯤 가리던 것 → 한 챕터에서 처음 한 번만, 판 띠가 걷힌 뒤(1.35초) 주인공 아래(60%)에
  if (!CUE_OLD && !g.fall) { const p = g.p; if (p.zoneSeen !== g.zone) { p.zoneSeen = g.zone; p.zoneW = g.wave; } if (p.zoneW !== g.wave || g.zoneT < 1.35) return; }
  const zt = CUE_OLD || g.fall ? g.zoneT : g.zoneT - 1.35; if (zt > 2.6) return;
  const Z = ZONE_INFO[g.zone], a = clamp(zt / .25, 0, 1) * clamp((2.6 - zt) / .4, 0, 1), y = H * (CUE_OLD || g.fall ? .355 : .6);   // 판 알림 띠 바로 아래
  ctx.globalAlpha = a; if (inrOk()) inrPlate('plate', W / 2, y, Math.min(W - 40 * s, 400 * s), 58 * s); else { ctx.fillStyle = 'rgba(8,6,16,.78)'; ctx.fillRect(0, y - 30 * s, W, 60 * s); ctx.fillStyle = Z.col; ctx.fillRect(0, y - 30 * s, W, 2 * s); ctx.fillRect(0, y + 28 * s, W, 2 * s); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${22 * s}px ${FONT}`; inkText(Z.title, W / 2, y - (inrOk() ? 6 : 8) * s, INK.zone[g.zone] || INK.body, Z.col, 3.6); ctx.font = `${13 * s}px ${FONT}`; inkText(Z.rule, W / 2, y + (inrOk() ? 16 : 15) * s, INK.body, '#fff', 2.8);
  ctx.globalAlpha = 1;
}

/* ───── v46 어려움: 가시 함정 턱(TRAP 타일) ─────
   벽에서 튀어나온 턱 가운데 일부가 함정이다(윗면에 구멍 줄이 보인다). 밟으면 딸깍 소리와 함께 붉게 달아오르고, HARDM.spikeDelay초 뒤 가시가 솟아 spikeUp초 동안 가시 턱이 된다.
   솟아 있는 동안은 타일을 SPIKE로 바꿔 두어 기존 가시 규칙(닿으면 피해 · 무적 시간에는 바닥처럼 밟음)을 그대로 쓴다. g.traps = Map(칸 번호 → { st: 'arm' | 'up' | 'cool', t }) */
function trapTick(dt) {
  const g = game, p = g.p; if (!g.traps || g.room || g.state !== 'play' || !p) return;
  if (p.onGround) {   // 발밑 칸이 함정 턱이면 그 턱 전체(옆으로 이어진 함정 칸)를 건드린다
    const r = Math.floor((p.y + p.h / 2 + 3) / TILE);
    for (const c of new Set([Math.floor((p.x - p.w * .3) / TILE), Math.floor((p.x + p.w * .3) / TILE)])) {
      if (lvl.at(c, r) !== TRAP || g.traps.has(r * COLS + c)) continue;
      let c0 = c, c1 = c; while (lvl.at(c0 - 1, r) === TRAP) c0--; while (lvl.at(c1 + 1, r) === TRAP) c1++;
      for (let k = c0; k <= c1; k++) if (!g.traps.has(r * COLS + k)) g.traps.set(r * COLS + k, { st: 'arm', t: HARDM.spikeDelay });
      sfx.trapArm && sfx.trapArm();
    }
  }
  for (const [i, tr] of g.traps) {
    tr.t -= dt; if (tr.t > 0) continue;
    const c = i % COLS, r = (i - c) / COLS;
    if (tr.st === 'arm') { tr.st = 'up'; tr.t = HARDM.spikeUp; lvl.set(c, r, SPIKE); if (Math.abs((c + .5) * TILE - p.x) < 260 && Math.abs(r * TILE - p.y) < 420) sfx.trapUp && sfx.trapUp(); }
    else if (tr.st === 'up') { tr.st = 'cool'; tr.t = HARDM.spikeCool; lvl.set(c, r, TRAP); }
    else g.traps.delete(i);
  }
}
/* 함정 턱 그리기(render.js 타일 그리기에서 부른다): 윗면 구멍 줄 → 밟히면 붉게 달아오르며 가시 끝이 조금씩 올라온다. 솟은 뒤는 SPIKE 타일이 그린다 */
function drawTrapTile(c, r, x, y, w, h, Sp) {
  const g = game, s = view.s, tr = g.traps && g.traps.get(r * COLS + c), arm = tr && tr.st === 'arm', k = arm ? 1 - tr.t / HARDM.spikeDelay : 0;
  if (inrOk()) { inr(arm ? 'trap1' : 'trap0', x, y - .5 * s, w, 9 * s); if (tr && tr.st === 'cool') { ctx.globalAlpha = clamp(tr.t / HARDM.spikeCool, 0, 1) * .7; inr('trap1', x, y - .5 * s, w, 9 * s); ctx.globalAlpha = 1; } } else {   // v91 그린 함정 판(달아오르면 붉은 판)
  ctx.fillStyle = 'rgba(10,4,10,.78)'; for (let i = 0; i < 4; i++) ctx.fillRect(x + w * (.1 + i * .22), y + 2 * s, w * .14, 3.4 * s);   // 가시가 나올 구멍
  ctx.fillStyle = tr && tr.st === 'cool' ? 'rgba(255,200,120,.5)' : 'rgba(255,70,70,.55)'; ctx.fillRect(x, y, w, 1.4 * s); }
  if (arm) {
    const bl = .5 + .5 * Math.sin(g.t * (14 + k * 22));
    ctx.fillStyle = `rgba(255,40,40,${(.18 + .34 * k) * (.6 + .4 * bl)})`; ctx.fillRect(x, y, w, h);
    if (ok(Sp)) { const sh = Math.round(62 / PX * s), up = sh * (.1 + .28 * k * k); ctx.save(); ctx.beginPath(); ctx.rect(x, y - up, w, up); ctx.clip(); ctx.drawImage(Sp, x, y - up + Math.round(3 * s), w, sh); ctx.restore(); }
    if (c === 1 || lvl.at(c - 1, r) !== TRAP) { ctx.font = `${13 * s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; let n = 1; while (lvl.at(c + n, r) === TRAP) n++; textOut('!', x + w * n / 2, y - 16 * s - bl * 2 * s, bl > .5 ? '#ff4a5a' : '#ffd24a', 3); }
  }
}
/* 어려움 판 시작 경고: 붉은 깜박임 + 빗금 띠 + 가운데 '어려움'. 1.7초 */
function drawHardWarn() {
  const g = game; if (!g.hardWarnAt || !g.deep) return;
  const t = (performance.now() - g.hardWarnAt) / 1000, life = 1.7; if (t > life) { g.hardWarnAt = 0; return; }
  const s = view.s, W = view.W, H = view.H, a = clamp(t / .15, 0, 1) * clamp((life - t) / .35, 0, 1), blink = .5 + .5 * Math.sin(t * 17);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, H * .62); vg.addColorStop(0, 'rgba(255,30,40,0)'); vg.addColorStop(1, `rgba(255,30,40,${(.3 + .28 * blink) * a})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const cy = H * .4, bh = 66 * s, sh = 13 * s;
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(22,4,8,.92)'; if (!inrOk()) ctx.fillRect(0, cy - bh / 2, W, bh);
  if (inrOk()) for (const [y, dir] of [[cy - bh / 2 - sh, 1], [cy + bh / 2, -1]]) inrTape('tapeR', 0, y, W, sh, t * 90 * s * dir); if (inrOk()) inrPlate('plateR', W / 2, cy, Math.min(W - 4 * s, 450 * s), bh * 1.02);   // v91 그린 화살 무늬 띠
  else for (const [y, dir] of [[cy - bh / 2 - sh, 1], [cy + bh / 2, -1]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, sh); ctx.clip(); ctx.fillStyle = '#ff3b4a'; ctx.fillRect(0, y, W, sh); ctx.fillStyle = '#1a0a0c';
    const st = 26 * s, off = (t * 90 * s * dir) % st;
    for (let x = -st * 2 + off; x < W + st; x += st) { ctx.beginPath(); ctx.moveTo(x, y + sh); ctx.lineTo(x + st * .5, y + sh); ctx.lineTo(x + st * .5 + sh, y); ctx.lineTo(x + sh, y); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const k = 1 + .05 * blink;
  if (!CUE_OLD && warnSkulls(cy, k, t)) ; else { ctx.font = `${Math.round(34 * s * k)}px ${FONT}`; textOut('어려움', W / 2, cy - 8 * s, blink > .5 ? '#ff3b4a' : '#ffd24a', 4.2);
  ctx.font = `${12.5 * s}px ${FONT}`; textOut('분노한 괴물 · 가시 함정 턱 · 하트 절반', W / 2, cy + 20 * s, '#fff', 2.8); }
  ctx.globalAlpha = 1;
}
