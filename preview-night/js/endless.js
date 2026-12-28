/* v95 끝없는 낙하(endless.js) — 끝이 없는 점수 모드(2026-12-24 오너 요청).
   "오늘의 우물처럼 무한모드인데 점수를 얻는 모드. 2분쯤 내려가면 맵 디자인과 몬스터가 바뀌고(워프가 아니라 쭉 이어지도록) 계속 어려워진다"
   구조: 지형 칸 배열(lvl)을 아래로 이어 붙인다(되감기 · 화면 전환 없음). 구역 = 맵 6종을 씨앗 값으로 섞은 순서. 같은 씨앗이면 같은 맵 → 나중에 '오늘의 우물'(모두 같은 맵)로 넓힐 수 있다.
   다른 파일에 넣은 고리: modes.js(modeBuild · modeTick · modeFinish · drawModeHud · startMode) · play.js(그림 고르기 artB · 처치 · 착지 · 파편) · skills.js(밟기) · render.js(하늘 · 지형 · 장식) · data.js(dlv) · ui.js(도전 창 · 일시정지)
   설계 · 측정 = _기획/GOD FALL/33_끝없는낙하_설계.md */
'use strict';
MODES.fall = { name: '끝없는 낙하', sub: '안 닿고 이어 잡을수록 큰 점수', open: 2, tries: Infinity };
const FALL = {
  rows: [370, 350, 310, 330, 320, 360],   // 구역 길이(칸), 맵 6종 순서. 봇으로 재서 한 구역 약 2분
  lv: [1, 2.6, 5, 7.8, 10.8, 14, 17.5], lvStep: 4.5,   // 구역 시작 난이도 단계(data.js DIFF_L). 구역 안에서 다음 값까지 이어서 오른다(경계에 계단 없음). 7구역부터 한 구역에 lvStep씩
dmg: [.75, .9, 1.05, 1.25, 1.5, 1.85], dmgDeep: 1.4,   // 구역마다 괴물이 주는 피해 배수(처음 둘은 순하게). 7구역부터는 구역마다 dmgDeep배씩 더 → 아주 많이 키워도 언젠가는 쓰러진다
  calm: 14, lead: 11, blend: 26, ahead: 64,  // 구역 끝의 쉬는 칸 · 새 구역 첫머리의 빈 칸 · 지형이 섞이는 칸 · 몇 칸 앞에서 다음 구역을 짓나
  hunt: .5, stompXp: 1, heal: .2,           // v96 선물 막대를 채우는 데 드는 몫(그 구역 괴물 경험치의 몫. v102 .6 → .5: 못 채우면 봉인 바닥에 멈추므로 잡으며 노는 사람이 멈추는 일이 드물게) · 밟기 한 번이 채우는 양 · 막대를 채운 사람만 받는 회복
  // v102 봉인 바닥(흐름서 M-48, 오너 확정 2026-12-28): 구역 끝의 단단한 바닥. 막대가 찼으면 닿기 직전에 깨지며 그대로 지나가고, 못 채웠으면 내려앉아 몰려오는 괴물을 잡아 채워야 열린다
  seal: { up: 2, near: 74, cap: 4, capMax: 8, first: .5, every: 1.35, everyMin: .7, speedUp: .03, hold: .28, rage: { from: 30, per: .025, max: 3, add: 20 } },   /* v104 rage = 안 잡고 버티는 것을 막음(봇이 25분 멈춰 있었음): 30초 뒤부터 1초마다 피해 +2.5%(최대 3배), 20초마다 한 번에 나오는 수 +1(최대 +4) */   // up = 구역 끝에서 몇 칸 위 · near = 이만큼 가까우면 깨짐(px) · 한 번에 살아 있는 수(구역마다 +1) · 첫 괴물까지 · 무리 사이 초(오래 있을수록 speedUp씩 빨라짐) · 다 채운 뒤 깨지기까지
  gift: { boost: true },                    // v96 막대를 채웠을 때만 구역 끝에 카드 한 장(좋은 카드 사다리). 못 채우면 없음(오너 2026-12-24: 안 잡고 내려가기만 하면 불리하게)
  bandH: .46,                               // 경계 그림 높이(화면 폭 비율)
  // 점수
  m: 10, kill: { small: 30, normal: 60, elite: 200 }, stomp: 40, stompKill: 1.5, gem: 1, high: 200, pass: 1000,
  step: 5, stepUp: .5, mulMax: 5,           // 연속 5마다 배수 +0.5(최대 ×5)
  zoneUp: .2,                               // 깊은 구역일수록 처치 · 밟기 점수 +20%씩
  payN: 3,                                  // 하루에 보상을 주는 판 수(점수 도전은 무제한)
};
/* 구역마다 다른 지형 버릇(맵 6종 순서). 비율: ledge 벽 턱 · brk 부서지는 돌 · one 통과 발판 · blk 가운데 돌, gap = 발판 사이 칸 [가장 좁게, 더해지는 폭], w = 폭 [가장 좁게, 더해지는 폭] */
const FALL_MAP = [
  { ledge: .28, brk: .22, one: .28, blk: .10, gap: [2, 3], ow: [2, 2], bw: [1, 3], lw: [1, 3], spike: .5, walk: 1 },      // 올림포스: 신전 조각이 고르게
  { ledge: .14, brk: .10, one: .54, blk: .04, gap: [3, 2], ow: [3, 2], bw: [1, 2], lw: [1, 2], spike: .6, walk: .9, bat: .10 },   // 스틱스: 넓은 뗏목 · 박쥐 떼
  { ledge: .18, brk: .56, one: .08, blk: .10, gap: [2, 2], ow: [2, 1], bw: [3, 3], lw: [2, 2], spike: 1, walk: 1 },       // 타르타로스: 부서지는 돌 층을 뚫고 간다
  { ledge: .56, brk: .10, one: .14, blk: .06, gap: [3, 2], ow: [2, 1], bw: [1, 2], lw: [2, 3], spike: 1.5, walk: .7 },    // 코키토스: 긴 얼음 턱 · 고드름 가시
  { ledge: .14, brk: .18, one: .44, blk: .06, gap: [2, 3], ow: [3, 2], bw: [2, 2], lw: [2, 2], spike: .7, walk: 1.3 },    // 엘리시온: 넓은 덤불 · 땅 괴물
  { ledge: .10, brk: .12, one: .36, blk: .24, gap: [4, 2], ow: [2, 1], bw: [1, 2], lw: [1, 2], spike: .8, walk: .7, bat: .05 },   // 에레보스: 발판이 드문 허공
];
const FALL_BAND = BIOMES.map(b => loadImg('fall_' + b.id, `assets/map/fall/${b.id}.webp`, true));
loadImg('hud_gift', 'assets/ui/fx2/gift.webp', true);   // v105 HUD 선물 막대 끝 그림
const FALL_CARD = loadImg('fall_card', 'assets/ui/ico_card.webp', true);   // v101 카드로 바로 읽히는 그림(예전 구름 위 신전 그림은 '카드'로 안 읽힘, 채점). v98 막대가 찼을 때 막대 끝에 켜 두는 능력 카드 그림
const FALL_NO = new Set(['member', 'interest', 'purse']);   // v96 이 모드에는 좌판 · 샛길 · 판 넘김이 없어 효과가 없는 카드 → 카드 창에서 뺀다(카드가 귀해졌으니)
const fallLv = q => { const A = FALL.lv, z = Math.max(0, Math.floor(q)), t = q - z, at = i => i < A.length ? A[i] : A[A.length - 1] + (i - A.length + 1) * FALL.lvStep; return at(z) + (at(z + 1) - at(z)) * t; };
/* 구역 순서: 첫 바퀴는 올림포스 → 스틱스(순한 둘) 다음 네 곳을 섞고, 둘째 바퀴부터는 여섯 곳을 모두 섞는다(바로 앞과 같은 맵은 안 나옴) */
function fallOrder(seed, n) {
  const out = []; for (let k = 0; out.length <= n; k++) { const R = rng(seed + 4001 * (k + 1)), a = k ? [0, 1, 2, 3, 4, 5] : [2, 3, 4, 5]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (k && a[0] === out[out.length - 1]) a.push(a.shift()); out.push(...(k ? a : [0, 1, ...a])); }
  return out[n];
}
const fallDmg = z => FALL.dmg[Math.min(z, 5)] * Math.pow(FALL.dmgDeep, Math.max(0, z - 5));
const fallNum = n => Math.round(n).toLocaleString('en-US');   // 점수는 줄이지 않고 다 보여 준다
const fallMul = () => Math.min(FALL.mulMax, 1 + Math.floor(game.fall.chain / FALL.step) * FALL.stepUp);
const fallZoneOf = r => { const Z = game.fall.zones; for (let i = Z.length - 1; i >= 0; i--) if (r >= Z[i].r0) return Z[i]; return Z[0]; };
let fallReady = b => loadBiomeArt(BIOMES[b]).every(im => imageLoads.get(im).done || ok(im)) || !!window.__manual;

/* ───── 짓기 ───── */
function startFall(opt = {}) {
  sfx.init(); UI.cover();
  const u = /[?&]fallseed=(\d+)/.exec(location.search);
  startRun({ chapter: modeChapter(), wave: 1, mode: 'fall', noIntro: true, startSound: true, fallSeed: opt.seed ?? (u ? +u[1] : undefined) });
  return true;
}
function fallBuild() {
  game.state = 'play';   // 난이도 단계(dlv)가 이 모드 값으로 읽히게: 로비('title')에서 바로 짓는 첫 구역만 달라지던 것(같은 씨앗인데 다른 맵)
  const g = game, p = g.p, F = g.fall = { seed: g.fallSeed ?? g.seed, zones: [], cur: null, L: 1, score: 0, chain: 0, chainPts: 0, bestChain: 0, row: 3, t: 0, zt: 0, hurt0: 0, bump: 0, first: false, log: [] };
  Object.assign(lvl, { rows: 0, grid: new Uint8Array(0), hp: new Float32Array(0) });
  Object.assign(g, { enemies: [], jars: [], doors: [], hearts: [], decor: [], decals: [], torches: [], traps: new Map(), portal: null, forks: null, rest: null, boss: null, minis: null, isBossWave: false, isMidWave: false, zone: null, levelH: 1e7, floorRow: 1e6, arenaTop: 0, deep: false, deepK: 0, huntFull: false, xp: 0 });
  fallAddZone(); fallEnter(F.zones[0]);
  p.x = WORLD_W / 2; p.y = 100; p.vx = p.vy = 0; g.cam = 0;
}
function fallGrow(rows) { const n = lvl.rows + rows, gr = new Uint8Array(n * COLS), hp = new Float32Array(n * COLS); gr.set(lvl.grid); hp.set(lvl.hp); lvl.grid = gr; lvl.hp = hp; for (let r = lvl.rows; r < n; r++) gr[r * COLS] = gr[r * COLS + COLS - 1] = HARD; lvl.rows = n; }
function fallAddZone() {
  const F = game.fall, z = F.zones.length, b = fallOrder(F.seed, z), r0 = lvl.rows, len = FALL.rows[b], Z = { z, b, B: BIOMES[b], r0, r1: r0 + len, len, deep: z >= 6, xp: 0, carded: false };
  F.zones.push(Z); fallGrow(len); fallRows(Z, r0, r0 + len, rng(F.seed + z * 7919 + 17), true); sealPut(Z, true);
}
/* 다음 구역 그림을 아직 못 받았으면(아주 느린 연결) 지금 구역을 60칸 더 잇는다 → 빈 그림이 보이는 일이 없다 */
function fallMore() { const F = game.fall, Z = F.zones[F.zones.length - 1], a = Z.r1; sealPut(Z, false); Z.r1 += 60; fallGrow(60); fallRows(Z, a - FALL.calm, Z.r1, rng(F.seed + a), false); sealPut(Z, true); }
/* 구역 안의 박자(t = 0~1): 순하게 → 보통 → 숨 고르기 → 몰아치기 → 쉼. 괴물 사이 간격 배수(클수록 성기다) */
const fallPace = t => t < .08 ? 1.4 : t < .42 ? 1 : t < .5 ? 1.45 : t < .9 ? .82 : 1.1;
function fallRows(Z, ra, rb, R, head) {
  const g = game, F = g.fall, M = FALL_MAP[Z.b], last = rb - FALL.calm, L0 = F.L, deep0 = g.deep; g.deep = Z.deep;
  const setL = r => (F.L = fallLv(Z.z + clamp((r - Z.r0) / (Z.r1 - Z.r0), 0, 1)));
  const put = (c, r, t) => { if (c > 0 && c < COLS - 1 && r < last) { lvl.set(c, r, t); if (t === BREAK) lvl.hp[r * COLS + c] = Math.round(20 * DIFF.hp(1)); } };
  const landings = [], breakLands = [], pick = a => a[0] + Math.floor(R() * a[1]), jars = [];
  // 사슬 길: 발판 없이 밟기 좋은 괴물만 지그재그로 늘어선 구간(연속을 길게 이을 기회). 구역 가운데쯤 한 번, 4구역부터 두 번
  const lanes = (Z.z >= 3 ? [.34, .72] : [.56]).map(t => Math.floor(Z.r0 + Z.len * (t + R() * .06))).filter(r => r > ra + 10 && r + 15 < last).map(r => [r, r + 15]), inLane = r => lanes.some(([a, b]) => r >= a - 1 && r <= b);
  let r = ra + (head ? Z.z ? FALL.lead : 9 : 2);
  while (r < last - 1) {
    if (inLane(r)) { r++; continue; }
    setL(r); const side = R() < .5 ? 0 : 1; let roll = R();
    if ((roll -= M.ledge) < 0) {
      const len = Math.min(4, pick(M.lw)), th = R() < .3 && len < 4 ? 2 : 1, at = i => side ? COLS - 2 - i : 1 + i;
      for (let i = 0; i < len; i++) for (let t = 0; t < th; t++) put(at(i), r + t, HARD);
      if (R() < .16) jars.push([at(len >> 1), r]);
      if (R() < Math.min(.7, DIFF.spike(1) * M.spike)) { for (let q = 0; q < len && q < 2; q++) put(at(q), r, SPIKE); }
      else if (Z.deep && R() < HARDM.wallTrap) for (let i = 0; i < len; i++) put(at(i), r, TRAP);
      if (len >= 2) landings.push([side ? COLS - 1 - len : 1, side ? COLS - 2 : len, r]);
    } else if ((roll -= M.brk) < 0) {
      const w = pick(M.bw), h = 1 + Math.floor(R() * 2), c0 = 1 + Math.floor(R() * (COLS - 1 - w));
      for (let i = 0; i < w; i++) for (let t = 0; t < h; t++) put(c0 + i, r + t, BREAK);
      if (w >= 2) breakLands.push([c0, c0 + w - 1, r]);
    } else if ((roll -= M.one) < 0) {
      const w = pick(M.ow), c0 = 1 + Math.floor(R() * (COLS - 1 - w)); for (let i = 0; i < w; i++) put(c0 + i, r, ONEWAY); landings.push([c0, c0 + w - 1, r]);
      if (R() < .08) jars.push([c0 + (w >> 1), r]);
    } else if ((roll -= M.blk) < 0) {
      const w = 1 + Math.floor(R() * 2), c0 = 2 + Math.floor(R() * (COLS - 4 - w)); for (let i = 0; i < w; i++) put(c0 + i, r, HARD); if (w === 2) landings.push([c0, c0 + 1, r]);
    }
    r += pick(M.gap);
  }
  // 괴물. 못 밟는 것(성게 · 거머리 · 그림자)은 얕을 때 적게
  const out = [], add = (k, x, y, o) => { setL(y / TILE); const e = mkEnemy(k, x, y, o); e.B = Z.B; e.dmg = Math.round(e.dmg * fallDmg(Z.z)); out.push(e); return e; };
  const free = (x, y) => lvl.at(Math.floor(x / TILE), Math.floor(y / TILE)) === EMPTY, X = c => (c + .5) * TILE;
  const table = L => { const T0 = Z.B.enemies, hard = clamp(.12 + L * .05, .15, .8), P = []; for (const k in T0) { if (k === 'tick' || k === 'spit' || k === 'mound') continue; if (k === 'shade' && L < 2) continue; P.push([k, T0[k] * (ENEMY[k].stomp ? 1 : hard)]); } return P; };
  const kindOf = L => { const P = table(L); let q = R() * P.reduce((a, b) => a + b[1], 0); for (const [k, w] of P) if ((q -= w) < 0) return k; return P[0][0]; };
  const yEnd = last * TILE;
  for (let y = (ra + (head ? Z.z ? FALL.lead : 9 : 2)) * TILE; y < yEnd;) {
    const row = Math.floor(y / TILE), L = setL(row), t = (row - Z.r0) / (Z.r1 - Z.r0); y += DIFF.spacing(1) * FIELD_DENSE * fallPace(t) * (Z.deep ? HARDM.spacing : 1) * (.55 + R() * .9); if (y >= yEnd) break;
    if (inLane(Math.floor(y / TILE))) continue;
    const roll = R(), bat = .11 + (M.bat || 0), wall = Math.min(.11, L * .011);
    if (roll < bat) { const cx = TILE * 2 + R() * (WORLD_W - TILE * 4), n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const x = clamp(cx + (R() - .5) * 110, TILE + 12, WORLD_W - TILE - 12), yy = y + R() * 70; if (free(x, yy) && yy < yEnd) add('bat', x, yy, { sleep: true, ph: R() * 6 }); } y += 40; continue; }
    if (roll < bat + wall) { const gap = 1 + Math.floor(R() * (COLS - 3)); for (let c = 1; c < COLS - 1; c += 2) if (c !== gap && c !== gap + 1 && free(X(c), y)) add('urchin', X(c), y, { baseX: X(c), baseY: y, ph: R() * 6, still: true }); y += 70; continue; }
    const c = 1 + Math.floor(R() * (COLS - 2)), x = X(c), kind = kindOf(L); if (kind !== 'shade' && !free(x, y)) continue;
    if (kind === 'leech') { const left = R() < .5; add('leech', left ? TILE + 11 : WORLD_W - TILE - 11, y, { dir: R() < .5 ? -1 : 1, baseY: y, wall: left ? -1 : 1 }); }
    else if (kind === 'bat') add('bat', x, y, { sleep: true, ph: R() * 6 }); else add(kind, x, y, { baseX: x, baseY: y, ph: R() * 6 });
  }
  for (const [a, b] of lanes) { let x = WORLD_W / 2 + (R() - .5) * 120, d = R() < .5 ? -1 : 1; for (let y = a * TILE + 20; y < b * TILE; y += 88) { x = clamp(x + d * (50 + R() * 45), TILE + 34, WORLD_W - TILE - 34); if (R() < .6 || x < TILE + 60 || x > WORLD_W - TILE - 60) d *= -1; const e = add(R() < .62 ? 'eye' : 'sac', x, y, { baseX: x, baseY: y, ph: R() * 6 }); e.lane = true; } }
  const walk = (c, rr) => { const T0 = Z.B.enemies, W0 = T0.mound + T0.tick + T0.spit, q = R(), L = setL(rr); let k = q < T0.mound / W0 ? 'mound' : q < (T0.mound + T0.tick) / W0 ? 'tick' : 'spit'; if (L < 1.7 || (k === 'spit' && L < 2.4)) k = 'mound'; add(k, X(c), rr * TILE - ENEMY[k].r, { dir: R() < .5 ? -1 : 1, spd: (32 + Math.min(L, MOVE_L_CAP) * 3) * (R() < .3 ? 1.4 : 1), shootT: 1 + R() * 2 }); };
  for (const [set, k] of [[landings, 1], [breakLands, .75]]) for (const [c0, c1, rr] of set) {
    const dc = c0 + Math.floor(R() * (c1 - c0 + 1)); if (k === 1 && R() < .24 && lvl.at(dc, rr) !== SPIKE && lvl.at(dc, rr - 1) === EMPTY) g.decor.push({ x: X(dc), y: rr * TILE, n: R() < .5 ? 'o_decor' : 'o_decor2', B: Z.B });
    if (R() > Math.min(.8, .42 + F.L * .03) * M.walk * k) continue;
    const c = c0 + Math.floor(R() * (c1 - c0 + 1)); if (lvl.at(c, rr) === SPIKE || lvl.at(c, rr) === TRAP || lvl.at(c, rr - 1) !== EMPTY) continue; walk(c, rr);
  }
  for (const [c, rr] of jars) if (lvl.at(c, rr) && lvl.at(c, rr) !== SPIKE && lvl.at(c, rr - 1) === EMPTY) g.jars.push({ x: X(c), y: rr * TILE - 14, r: 13, alive: true, B: Z.B });
  // 챕터별 능력 · 강화 개체 · 분노(둘째 바퀴부터)
  const tbl = MON_SKILL[Z.B.id] || {};
  for (const e of out) {
    const L = setL(e.y / TILE), rate = clamp((L - 2.4) * .08, 0, .85), er = clamp((L - 3.5) * .018, 0, .22);
    if (Z.deep && !e.still && R() < HARDM.rage) { e.rage = true; e.dmg = Math.round(e.dmg * HARDM.rageDmg); if (e.spd) e.spd *= HARDM.rageSpd; }
    const sk = tbl[e.kind]; if (!sk || e.still || e.lane || R() >= rate) continue;
    e.sk = sk; e.skT = 1.2 + R() * 1.8; if (R() * rate < er) makeElite(e);
  }
  g.enemies.push(...out); Z.xp += out.reduce((a, e) => a + xpOf(e), 0); F.L = L0; g.deep = deep0;
}

/* ───── 1프레임 ───── */
function fallTick(dt) {
  const g = game, p = g.p, F = g.fall; if (g.state !== 'play') return;
  F.t += dt; F.zt += dt; F.bump = Math.max(0, F.bump - dt * 5);
  if (!F.first) { F.first = true; modeCard('끝없는 낙하', '괴물을 잡아 선물 막대를 채우면 능력을 또 얻어요!'); return; }
  const row = Math.floor(p.y / TILE), Z = F.cur;
  if (row > F.row) { fallScore((row - F.row) * FALL.m); F.row = row; }
  F.L = fallLv(Z.z + clamp((F.row - Z.r0) / (Z.r1 - Z.r0), 0, 1)); g.lv = F.L; g.lvM = Math.min(F.L, MOVE_L_CAP);
  if (g.deep && g.deepK < 1) g.deepK = Math.min(1, g.deepK + dt / 1.2); else if (!g.deep) g.deepK = 0;
  const end = F.zones[F.zones.length - 1];
  if (end === Z && row > Z.r1 - FALL.ahead) { if (fallReady(fallOrder(F.seed, Z.z + 1))) fallAddZone(); else fallMore(); }
  // 쉬는 칸에 들어서면 선물: 막대를 채웠을 때만 카드 한 장 + 회복. 못 채웠으면 봉인 바닥에서 채운 뒤에(흐름서 M-48)
  sealTick(dt, Z, row);
  if (!Z.carded && g.huntFull && row >= Z.r1 - FALL.calm + 1 && !(Z.wait > 0)) { Z.carded = true; { g.runLv++; g.hudXp = 1; if (F.fullT !== undefined) F.fullT = Math.min(F.fullT, g.t - .76);   /* v99 채우자마자 창이 뜨면 막대가 초록 · 덜 찬 채로 얼어 있던 것 */ modeCard('구역의 선물', `${Z.z + 1}구역 끝! 능력을 고르고 더 깊이 내려가세요`, FALL.gift.boost); fallHeal(); return; } }
  if (row >= Z.r1) fallEnter(F.zones[Z.z + 1]);
  // 지나온 것 치우기
  const top = g.cam - 700; if ((F.sweep = (F.sweep || 0) + dt) > 1) { F.sweep = 0; for (const k of ['enemies', 'jars', 'decor']) g[k] = g[k].filter(o => o.y > top); g.decals = g.decals.filter(d => d.blobs[0][1] > top); }
}
/* 새 구역에 들어섬: 이름 띠 · 배경음 · 통과 점수 · 회복. 그림과 괴물은 이미 화면 아래에서 올라오고 있다 */
function fallEnter(Z) {
  const g = game, p = g.p, F = g.fall, old = F.cur; let pass = '떨어질수록 점수가 쌓여요'; F.cur = Z; g.biome = Z.B; g.deep = Z.deep; if (Z.deep && !(g.deepK > 0)) g.deepK = .01;
  F.missT = F.fullT = undefined; g.xp = 0; g.huntFull = false; g.xpNeed = Math.max(XP.min, Math.round(Z.xp * FALL.hunt)); g.hudXp = 0;
  loadBiomeArt(BIOMES[fallOrder(F.seed, Z.z + 1)]).forEach(im => imageLoads.get(im).start());
  FALL_BAND.concat(FALL_CARD, SEAL_ART).forEach(im => imageLoads.get(im).start());
  waveBgm();
  if (old) {
    const clean = (g.hurtN || 0) === F.hurt0, n = FALL.pass * (old.z + 1) * (clean ? 2 : 1); fallScore(n); F.log.push({ z: old.z, t: Math.round(F.zt), clean });
    pass = `${old.z + 1}구역 통과 +${fallNum(n)}${clean ? ' (안 맞아서 2배!)' : ''}`; F.passT = g.t; sfx.reward(); vibrate(25);
    const h0 = p.hp; healBy(p.maxHp * (g.st.waveHeal || 0)); if (p.hp > h0) { g.hpFrom = h0; g.hudHp = p.hp; g.hpFlash = 1; } p.olive = has('olive');
  }
  F.zt = 0; F.hurt0 = g.hurtN || 0;
  g.banner = { t: 0, life: 1.9, hard: Z.deep, a: pass, b: `${Z.z + 1}구역 · ${Z.deep ? '더 깊은 ' : ''}${Z.B.name}` };   // 통과 점수도 띠 안에(따로 띄우면 띠 · 점수와 겹쳤음)
}
/* ───── v102 봉인 바닥 ───── */
const SEAL_ART = ['seal', 'seal_burst'].map(n => loadImg('fall_' + n, `assets/map/fall/${n}.webp`, true));
const fallSealed = r => { for (const Z of game.fall.zones) if (Z.seal && r === sealRow(Z)) return ok(IMG.fall_seal); return false; };
const sealRow = Z => Z.r1 - FALL.seal.up;
function sealPut(Z, on) { for (let c = 1; c < COLS - 1; c++) lvl.set(c, sealRow(Z), on ? HARD : EMPTY); Z.seal = on; }
/* 막대를 채운 사람의 회복(오너 2026-12-28: 막대 채운 사람만). 하트가 막대로 날아가 초록으로 찬다 */
function fallHeal() { const g = game, p = g.p, h0 = p.hp; healBy(p.maxHp * FALL.heal); if (p.hp <= h0) return; g.hpFrom = h0; g.hudHp = h0; later(.45, () => { g.hpFrom = h0; g.hudHp = p.hp; g.hpFlash = 1; }); healCue(p.x, p.y - 20, 4); popup(p.x, p.y - 44, '+' + (p.hp - h0), '#7dffa8', true, null, 44); }
/* 바닥이 깨진다: 흰 금빛 번쩍 → 큰 조각이 아래로 → 먼지. 떨어지던 속도 그대로 지나간다(연속도 안 끊김) */
function sealBreak(Z) {
  const g = game, p = g.p, y = sealRow(Z) * TILE; sealPut(Z, false); if (Z.siege) g.fall.brokeT = g.t; g.fx.push({ type: 'seal', x: WORLD_W / 2, y, t: 0, life: .7 });
  g.shake = Math.max(g.shake, 14); g.whiteout = Math.max(g.whiteout, .22); g.slowT = Math.max(g.slowT || 0, .1); sfx.boom(); sfx.bigBoom && sfx.bigBoom(); vibrate(45);
  chunks(WORLD_W / 2, y, 14, ['#3a3052', '#6a5a8a', '#ffd76a'], 320, 5); for (let i = 0; i < 5; i++) puff(TILE + (i + .5) * (WORLD_W - TILE * 2) / 5, y + 6, 1, 10, 10);
  if (p.onGround) { p.onGround = false; p.vy = 120; }
}
function sealTick(dt, Z, row) {
  const g = game, p = g.p, F = g.fall, S = FALL.seal; if (Z.wait > 0) Z.wait -= dt; if (!Z.seal) return;
  const y = sealRow(Z) * TILE, gap = y - (p.y + p.h / 2);
  if (Z.carded) { if (gap < S.near + Math.max(0, p.vy) * .05) sealBreak(Z); return; }   // 카드를 고르고 나면 닿기 직전에 깨진다
  if (gap > 4 || !p.onGround) { if (!Z.siege) return; } else if (!Z.siege) { Z.siege = true; Z.sealT = 0; Z.next = S.first; F.missT = g.t; sfx.empty(); sfx.rumble(); g.shake = Math.max(g.shake, 7); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) puff(p.x + d * (14 + i * 20), y - 4, 1, 14 - i * 2, 16 - i * 2); }
  // 못 채우고 내려앉음: 몰려오는 괴물을 잡아 막대를 채운다
  Z.sealT += dt; if (F.missT !== undefined && g.t - F.missT > .9) F.missT = undefined; F.sealT = (F.sealT || 0) + dt;
  if (g.huntFull) { if (!Z.fullAt) { Z.fullAt = g.t; Z.wait = S.hold; for (const e of g.enemies) if (e.alive && e.siege) { e.alive = false; puff(e.x, e.y, 2, 8, 8); } } return; }
  const A = g.enemies.filter(e => e.alive && e.siege), xt = Math.max(0, Z.sealT - S.rage.from), cap = Math.min(S.capMax, S.cap + Z.z) + Math.min(4, Math.floor(xt / S.rage.add));
  if ((Z.next -= dt) > 0 || A.length >= cap) return;
  Z.next = Math.max(S.everyMin, S.every - Z.z * .12 - Z.sealT * S.speedUp); sealSpawn(Z, y);
}
const sealCam = () => { const Z = game.fall.cur; return Z && Z.siege && Z.seal ? sealRow(Z) * TILE - view.worldH * .64 : null; };
/* 한 무리: 자리에 표식 0.45초 → 나타남. 밟을 수 있는 괴물만, 주인공 바로 위에는 안 나온다 */
function sealSpawn(Z, y) {
  const g = game, p = g.p, q = Math.random(), side = p.x < WORLD_W / 2 ? 1 : -1, X = () => clamp(p.x + side * (80 + Math.random() * 100) * (Math.random() < .6 ? 1 : -1), TILE + 36, WORLD_W - TILE - 36);
  const L = q < .38 ? [['eye', X(), y - 70 - Math.random() * 70]] : q < .62 ? [['sac', X(), y - 80 - Math.random() * 60]] : q < .82 ? [['mound', X(), y - ENEMY.mound.r]] : [0, 1, 2].map(i => ['bat', X() + i * 18, y - 130 - i * 22]);
  for (const [k, x, yy] of L) {
    g.fx.push({ type: 'mark', x, y: yy, r: k === 'bat' ? 14 : 20, col: '#ffb45a', t: 0, life: .45 });
    later(.45, () => { if (!g.fall || g.fall.cur !== Z || Z.fullAt || !Z.seal) return; const o = k === 'mound' ? { dir: x < p.x ? 1 : -1, spd: 46, shootT: 9 } : k === 'bat' ? { sleep: true, ph: Math.random() * 6 } : { baseX: x, baseY: yy, ph: Math.random() * 6 }; const e = mkEnemy(k, clamp(x, TILE + 16, WORLD_W - TILE - 16), yy, o); e.B = Z.B; e.siege = true; e.dmg = Math.round(e.dmg * fallDmg(Z.z) * Math.min(FALL.seal.rage.max, 1 + Math.max(0, Z.sealT - FALL.seal.rage.from) * FALL.seal.rage.per)); g.enemies.push(e); puff(x, yy, 2, 8, 8); sfx.flap && sfx.flap(); });
  }
}
/* 바닥 그림: 잠김 · 반쯤 빛남 · 곧 깨짐 석 장을 막대가 찬 만큼 겹친다. 막대가 이미 찼으면 처음부터 환하다 */
function drawSeal() {
  const g = game, s = view.s; if (!g.fall) return; const im = IMG.fall_seal, bu = IMG.fall_seal_burst;
  for (const Z of g.fall.zones) {
    if (!Z.seal) continue; const y = sealRow(Z) * TILE, Y = wy(y); if (Y < -80 * s || Y > view.H + 80 * s || !ok(im)) continue;
    const k = g.huntFull && g.fall.cur === Z || Z.carded ? 1 : g.fall.cur === Z && Z.siege ? clamp(g.xp / g.xpNeed, 0, 1) : 0, fh = im.naturalHeight / 3, W = (WORLD_W - TILE * 2 + 16) * s, H = W * fh / im.naturalWidth, sh = k > .7 ? Math.sin(g.t * 60) * 1.4 * (k - .7) / .3 * s : 0, x = wx(TILE - 8) + sh, y0 = Y - H * .27;
    ctx.drawImage(im, 0, 0, im.naturalWidth, fh, x, y0, W, H); const a1 = clamp(k * 2, 0, 1), a2 = clamp(k * 2 - 1, 0, 1), pu = .82 + .18 * Math.sin(g.t * 7);
    if (a1 > 0) { ctx.globalAlpha = a1; ctx.drawImage(im, 0, fh, im.naturalWidth, fh, x, y0, W, H); } if (a2 > 0) { ctx.globalAlpha = a2 * pu; ctx.drawImage(im, 0, fh * 2, im.naturalWidth, fh, x, y0, W, H); } ctx.globalAlpha = 1;
  }
}
function drawSealBurst(f, k, x, y, s) { const im = IMG.fall_seal_burst; if (!ok(im)) return; const n = 6, cw = im.naturalWidth / n, i = Math.min(n - 1, Math.floor(k * n)), W = (WORLD_W - TILE * 2 + 16) * s * 1.1, H = W * im.naturalHeight / cw; ctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1; ctx.drawImage(im, i * cw, 0, cw, im.naturalHeight, x - W / 2, y - H * .36 + k * k * 70 * s, W, H); ctx.globalAlpha = 1; }

/* ───── 점수 ───── */
function fallScore(n) { const F = game.fall; n = Math.round(n); F.score += n; if (n >= 20) F.bump = 1; return n; }
function fallChain() { const F = game.fall, m0 = fallMul(); F.chain++; F.bestChain = Math.max(F.bestChain, F.chain); const m = fallMul(); if (m > m0) { F.mulT = game.t; sfx.ping(); } return m; }
function fallKill(e, byStomp) { const F = game.fall, m = byStomp ? fallMul() : fallChain(), K = FALL.kill; F.chainPts += fallScore((byStomp ? FALL.stompKill : 1) * (e.elite ? K.elite : e.child || e.kind === 'bat' ? K.small : K.normal) * (1 + FALL.zoneUp * F.cur.z) * m); }
function fallStomp() { const F = game.fall, m = fallChain(); if (!F.cur.carded) game.xp += FALL.stompXp; F.chainPts += fallScore(FALL.stomp * (1 + FALL.zoneUp * F.cur.z) * m); return F.chain; }
function fallLand() {   // 땅에 닿으면 연속이 끝난다. 5 이상이면 이번 연속으로 번 점수를 보여 준다
  const F = game.fall, p = game.p; if (!F.chain) return;
  if (F.chain >= FALL.step) { popup(p.x, p.y - 58, `${F.chain} 연속 +${fallNum(F.chainPts)}`, '#ffe27a', true); sfx.reward(); vibrate(15); }
  F.chain = 0; F.chainPts = 0;
}
/* ───── 끝 ───── */
function fallFinish() {
  const g = game, F = g.fall, m = modeState('fall'), s = Meta.s, z = F.cur.z, score = F.score, prev = m.best || 0, best = score > prev, pay = m.n < FALL.payN && score > 0; g.state = 'result';
  const k = 1 + modeChapter() * .35, part = clamp((F.row - F.cur.r0) / F.cur.len, 0, 1); let gold = 0, gem = 0;
  if (pay) { m.n++; for (let i = 0; i < z; i++) gold += 100 + 25 * i; gold += (100 + 25 * z) * part; gold = Math.round(gold * k); }
  const z0 = m.bestZ || 0; if (z > z0) { gem = (z - z0) * 10; m.bestZ = z; }   // 처음 넘은 구역마다 보석 10
  if (best) m.best = score; m.bestChain = Math.max(m.bestChain || 0, F.bestChain); s.gold += gold; s.gem += gem; Meta.save();
  UI.showFallResult({ score, prev, best, z, name: F.cur.B.name, depth: F.row, kills: g.kills, chain: F.bestChain, time: F.t, gold, gem, paid: pay, left: Math.max(0, FALL.payN - m.n) });
}
UI.showFallResult = function (o) {
  $('pause').classList.remove('on'); const el = $('mResult'); el.classList.remove('skip'); el.classList.add('on'); el.classList.toggle('win', !!o.best);
  const tB = 1.25, tR = o.best ? 1.7 : 1.4, tOk = tR + .6; el.style.setProperty('--rw', tR + 's'); el.style.setProperty('--ok', tOk + 's');
  const cu = (ic, n) => `<div class="cu"><img src="${uiIcon(ic)}" alt=""><b class="oL">${fmt(n)}</b></div>`;
  el.innerHTML = `${o.best ? '<div class="rs-rays"></div>' : ''}<div class="rs-t oL" style="color:#ffd24a">${o.z + 1}구역 · ${o.name}</div>
    <div class="fl-score oL" id="flScore">0</div><div class="fl-best oL ${o.best ? 'new' : ''}" style="--sd:${tB}s">${o.best ? `최고 기록 갱신!${o.prev ? ` <small>이전 ${fallNum(o.prev)}</small>` : ''}` : `최고 기록 ${fallNum(o.prev)}`}</div>
    <div class="rs-g"><div><b class="oL">${fallNum(o.depth)}m</b>내려간 깊이</div><div><b class="oL">${o.kills}</b>처치</div><div><b class="oL">${o.chain}</b>최고 연속</div></div>
    <div class="rs-r"><h4>획득 보상</h4><div class="rs-items">${o.gold ? cu('cur_gold', o.gold) : ''}${o.gem ? cu('cur_gem', o.gem) : ''}${!o.gold && !o.gem ? '<div class="rs-note">오늘 골드 보상은 다 받았어요. 점수 도전은 계속할 수 있어요!</div>' : ''}</div>${o.gem ? '<div class="rs-note">처음 넘은 구역마다 보석 10</div>' : ''}</div>
    <div class="fl-acts"><button class="btn gray" id="flLobby">로비로</button><button class="btn gold" id="rsOk">한 판 더</button></div>`;
  const n = $('flScore'), t0 = performance.now(), on = () => el.classList.contains('on') && n.isConnected, tick = () => { if (!on()) return; const k = el.classList.contains('skip') ? 1 : clamp((performance.now() - t0 - 300) / 800, 0, 1); n.textContent = fallNum(o.score * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }; tick();
  if (o.best) setTimeout(() => { if (on() && !el.classList.contains('skip')) { sfx.cardLock(3); vibrate(25); } }, tB * 1000 + 200);
  setTimeout(() => { if (on()) sfx.reward(); }, o.best ? tR * 1000 : 300);
  $('flLobby').onclick = () => { sfx.tap(); this.backToLobby(); }; $('rsOk').onclick = () => { sfx.tap(); el.classList.remove('on'); startFall(); };
  el.onclick = e => { if (!e.target.closest('button')) el.classList.add('skip'); };
};
/* 도전 창의 칸(ui.js openModes에서 부른다) */
function fallCardHTML() {
  const M = MODES.fall, open = modeOpen('fall'), m = modeState('fall'), left = Math.max(0, FALL.payN - m.n);
  return `<div class="md ${open ? '' : 'lock'}"><div class="md-t">${M.name}</div><div class="md-s">${M.sub}</div><div class="md-i">${open ? `최고 <b>${fallNum(m.best || 0)}</b> · 골드 <b>${left}/${FALL.payN}</b>` : `챕터 ${M.open}을 깨면 열립니다`}</div><button class="btn gold" data-mode="fall" ${open ? '' : 'disabled'}>${open ? '뛰어들기' : '잠김'}</button></div>`;
}

/* ───── 그리기 ───── */
/* 한 줄의 맵: 경계 앞 blend칸은 위쪽 맵 조각과 아래쪽 맵 조각이 섞이고, 아래로 갈수록 새 맵이 많아진다(이어진 발판은 한 줄이 같은 맵) */
function fallRowBiome(r) {
  const F = game.fall, Z = fallZoneOf(r), N = F.zones[Z.z + 1]; if (!N || r < Z.r1 - FALL.blend) return Z.B;
  const k = (r - (Z.r1 - FALL.blend)) / FALL.blend, h = Math.abs(Math.sin(r * 12.9898 + F.seed) * 43758.5453) % 1; return h < k ? N.B : Z.B;
}
/* 화면에 걸친 경계 하나: { y = 화면 높이, A = 위 맵, B = 아래 맵, N } */
function fallEdge() {
  const F = game.fall, s = view.s, m = view.W * FALL.bandH;
  for (const N of F.zones) { if (!N.z) continue; const y = wy(N.r0 * TILE); if (y > -m && y < view.H + m) return { y, A: F.zones[N.z - 1].B, B: N.B, N }; }
  return null;
}
const fallSkyIm = B => IMG[B.id + '_bg_sky'];
function fallSky() {
  const g = game, { W, H } = view, s = view.s, E = fallEdge(), m = W * FALL.bandH, A = E ? E.A : g.biome;
  const tile = (B, y0c, y1c) => { const im = fallSkyIm(B); if (!ok(im)) return; const h = Math.ceil(im.naturalHeight * W / im.naturalWidth), y0 = -Math.round(g.cam * .12 * s) % h; for (let y = y0; y < y1c; y += h) if (y + h > y0c) ctx.drawImage(im, 0, y, W, h + 1); };
  ctx.fillStyle = A.ink; ctx.fillRect(0, 0, W, H); tile(A, 0, H);
  const a = E ? E.y - m * .5 : H, b = E ? E.y + m * .5 : H, N = 14;
  if (E) for (let i = 0; i <= N; i++) {   // 새 하늘이 아래에서 부드럽게 올라온다(위로 갈수록 옅게)
    const y0 = i < N ? Math.floor(a + (b - a) * i / N) : Math.floor(b), y1 = i < N ? Math.floor(a + (b - a) * (i + 1) / N) : H; if (y1 <= 0 || y0 >= H || y1 <= y0) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip(); ctx.globalAlpha = i < N ? (i + 1) / (N + 1) : 1; tile(E.B, y0, y1); ctx.restore();
  }
  const kB = E ? clamp((H - E.y) / H, 0, 1) : 0, fog = (B, k) => { if (k <= 0) return; ctx.globalAlpha = k; const f = ctx.createLinearGradient(0, 0, W, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.5, B.fog); f.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = f; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  fog(A, 1 - kB); if (E) fog(E.B, kB);
  const dk = ctx.createLinearGradient(0, 0, 0, H); dk.addColorStop(0, 'rgba(6,6,16,.08)'); dk.addColorStop(1, 'rgba(6,6,16,.2)'); ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H);
  const par = g.cam * .3 * s, gap = 280 * s;
  for (let i = Math.floor(par / gap) - 1; i * gap - par < H + 80 * s; i++) {   // 먼 조각: 경계가 지나가는 동안은 옅어졌다가 새 맵 조각으로 다시 짙어진다
    const R = rng(i * 733 + 5), q = 1 + Math.floor(R() * 4), left = R() < .5, sc = .8 + R() * .3, jx = R() * 14, y = i * gap - par + R() * gap * .4, B = E && y > E.y ? E.B : A, al = .34 * (E ? clamp(Math.abs(y - E.y) / (110 * s), 0, 1) : 1), im = IMG[`${B.id}_bg_r${q}`];
    if (!ok(im) || al < .01) continue; const w = im.naturalWidth / 3.2 * s * sc, h = w * im.naturalHeight / im.naturalWidth, x = left ? (60 + jx) * s : W - (60 + jx) * s; ctx.globalAlpha = al; ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
  if (E) { const im = IMG['fall_' + E.B.id]; if (ok(im)) { const h = W * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, 0, E.y - h * .5, W, h); } }   // 경계 그림(구름 · 뿌리 · 용암 바위 · 얼음 · 버섯 · 별구름)
  const sc = g.cam * s; ctx.fillStyle = (E && kB > .5 ? E.B : A).fog.replace(/[\d.]+\)$/, '.5)'); const st = g.p ? clamp(g.p.vy / T.maxFall, 0, 1) : 0;
  for (const d of g.dust) ctx.fillRect(d.x * s, ((d.y * s - sc * d.z) % H + H) % H, d.r * s, d.r * s + st * 13 * d.z * s);
}
/* 구역을 넘으면 점수가 크게 튀며 올라간다(통과 점수가 어디로 가는지 보이게).
   위쪽 표시: 구역 · 진행 줄(판 점 자리) · 점수 · 연속과 배수 */
function drawFallHud() {
  const g = game, F = g.fall, s = view.s, W = view.W, top = view.safeT + 8 * s, Z = F.cur, x = W * .635, pw = 80 * s;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${13 * s}px ${FONT}`; textOut(`${Z.z + 1}구역`, x, top + 6 * s, '#ffe9b0', 2.8);
  hudBar(x - pw / 2, top + 15 * s, pw, 6 * s, clamp((F.row - Z.r0) / (Z.r1 - Z.r0), 0, 1), 'gold');
  const ps = F.passT === undefined ? 0 : clamp(1 - (g.t - F.passT) / .7, 0, 1), b = 1 + F.bump * .1 + .5 * Math.sin(Math.PI * Math.min(1, ps * 1.15)); F.shown = F.shown === undefined || F.score < F.shown ? F.score : Math.abs(F.score - F.shown) < 2 ? F.score : F.shown + (F.score - F.shown) * .25;
  ctx.font = `${Math.round(27 * s * b)}px ${FONT}`; textOut(fallNum(F.shown), W / 2, top + 50 * s, ps > .3 ? '#ffffff' : F.over ? '#ffb13a' : '#ffe27a', 4);
  if (F.best0 === undefined) F.best0 = modeState('fall').best || 0;   // v109 넘을 기록을 점수 밑에. 넘는 순간 점수가 크게 튀고 흰빛 → 그 뒤로 주황 점수
  if (!CUE_OLD && F.best0 && !F.over && F.score > F.best0) { F.over = true; F.passT = g.t; sfx.reward(); vibrate(30); sparks(g.p.x, g.p.y - 20, 14, '#ffe27a', 240, .5, 3, true); }
  if (!CUE_OLD && F.best0 && !F.over && F.chain < 2) { ctx.font = `${12 * s}px ${FONT}`; textOut(`최고 ${fallNum(F.best0)}`, W / 2, top + 72 * s, '#d8c8a8', 2.6); }
  if (F.chain >= 2) {
    const m = fallMul(), pop = F.mulT !== undefined ? clamp(1 - (g.t - F.mulT) / .25, 0, 1) : 0, hot = clamp((m - 1) / 3, 0, 1), col = `rgb(255,${Math.round(255 - hot * 110)},${Math.round(255 - hot * 195)})`, y = top + 73 * s;
    ctx.font = `${Math.round((15 + pop * 7) * s)}px ${FONT}`; textOut(m > 1 ? `${F.chain} 연속 ×${m % 1 ? m.toFixed(1) : m}` : `${F.chain} 연속`, W / 2, y, col, 3.2);
    if (m < FALL.mulMax) hudBar(W / 2 - 34 * s, y + 11 * s, 68 * s, 5.5 * s, (F.chain % FALL.step) / FALL.step, 'cyan');
  }
}
