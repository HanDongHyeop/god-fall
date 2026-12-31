/* 보스: 챕터의 6번째 판에 맨 아래 포탈 자리에서 올라온다. 불규칙해 보이지만 표(가중치)와 예고 규칙을 따른다.
   흐름 = 인트로(조작 불가) → 대기 → 공격(예고 → 이동 → 강조) → 대기 ... → 처치 연출 → 포탈 */
'use strict';
function buildArena(F, top) {
  // 아래에서 위로 발판을 깐다. 점프 1회(3칸)로 닿는 간격
  const layout = [[[1, 2], [6, 7]], [[3, 5]], [[1, 2], [6, 7]], [[3, 5]], [[1, 2], [6, 7]]];
  for (let i = 0; i < layout.length; i++) {
    const r = F - 3 - i * 3; if (r <= top + 2) break;
    for (const [c0, c1] of layout[i]) for (let c = c0; c <= c1; c++) lvl.set(c, r, ONEWAY);
  }
}
/* v31: 싸움터 위 끝(보이지 않는 천장). 화면 맨 위 + 위쪽 정보 막대 아래. 보스 공격 범위·뜨는 보스 높이의 기준 */
function bossTopY() { const g = game; return Math.max((g.arenaTop || 0) * TILE, g.cam + (view.safeT || 0) / view.s + 56); }
function startBossIntro() {
  const g = game, p = g.p, b = BOSSES[g.biome.boss];
  g.state = 'intro'; input.clearAll(); g.camLock = true; g.bossCam = Math.max(0, g.levelH + TILE - view.worldH); g.bullets = [];
  const floorY = g.floorRow * TILE;
  g.boss = { def: b, idx: g.biome.boss, alive: true, x: WORLD_W / 2, y: floorY + b.h + 20, w: b.w, h: b.h, floorY, hp: DIFF.bossHp(g.wave) * b.hpMul, maxHp: DIFF.bossHp(g.wave) * b.hpMul, state: 'intro', t: 0, flash: 0, pop: 0, open: 0, barK: 0, cool: 1, phase: 1, vy: 0, vx: 0, sx: 1, sy: 1, dir: 1, last: '' };
  g.boss.hp = g.boss.maxHp = g.boss.maxHp * bossLong('hp');   // v119
  // 첫 챕터 보스는 익히는 보스: 체력 0.75배, 공격 박자 0.85배(2026-11-06 봇 대조로 정함)
  if (chapterOf(g.wave) === 0) { g.boss.hp = g.boss.maxHp = g.boss.maxHp * FIRST_BOSS.hp; g.boss.easy = FIRST_BOSS.tempo; }
  for (const n of b.frames) loadImg('m_' + n + '_rg', `assets/mon/rage/${n}.webp`);   // v102 분노 뒤 붉은 몸빛
  if (FACE_HAVE.includes(b.frames[0].slice(0, 2))) { bossFaceImg(g.boss, 'charge'); bossFaceImg(g.boss, 'tired'); }   // v102 표정
  g.portal = { x: WORLD_W / 2, y: floorY - 34, r: 34, k: 0 };
  g.introT = 0; p.inv = 9;
  for (const e of g.enemies) e.alive = false; g.ebul = [];
  sfx.bgmFor && sfx.bgmFor('boss');
}
function drawCine() {
  const s = view.s, H = view.H, W = view.W, h = 64 * s * game.cine;
  ctx.fillStyle = '#05050c'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
  if (game.state === 'descend') { if (!CUE_OLD) return;   /* v103 '전투 준비' 글 뺌(판 안 알림 글자 금지) */ ctx.globalAlpha = game.cine; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${17 * s}px ${FONT}`; textOut('전투 준비', W / 2, H - h / 2, '#ffe9b0', 3); ctx.globalAlpha = 1; return; }
  const b = game.boss; if (!b || game.state !== 'intro') return;
  const t = game.introT; if (t < 2.05) return;
  const k = clamp((t - 2.05) / .18, 0, 1), sc = 1 + (1 - k) * 1.6, al = clamp((3.5 - t) / .25, 0, 1), y = H * .4;
  ctx.globalAlpha = al * k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (!CUE_OLD && inrOk()) {   // v103 보스 이름 = 붉은 두루마리가 가운데에서 펼쳐지고 → 이름이 쾅 찍힘 → 도로 말림(예전엔 코드로 그린 검은 띠)
    const u = clamp((t - 2.05) / .26, 0, 1), v = clamp((3.5 - t) / .18, 0, 1), e = Math.min(1 - Math.pow(1 - u, 3), v * v * (3 - 2 * v)), pw = Math.min(W - 6 * s, 460 * s) * (.2 + .8 * e), n = clamp((t - 2.2) / .16, 0, 1), z = 1 + (1 - n) * (1 - n) * 1.3;
    ctx.globalAlpha = clamp(u * 6, 0, 1) * clamp(v * 5, 0, 1); inrPlate('plateR', W / 2, y, pw, 84 * s);
    ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - pw * .42, y - 60 * s, pw * .84, 120 * s); ctx.clip(); const vo = clamp(v * 5, 0, 1); /* v111 띠가 말려 사라질 때 이름만 허공에 남던 것 */ ctx.globalAlpha = n * vo; ctx.save(); ctx.translate(W / 2, y - 8 * s); ctx.scale(z, z); ctx.font = `${32 * s}px ${FONT}`; textOut(b.def.name, 0, 0, '#ffe9b0', 5); ctx.restore(); ctx.globalAlpha = clamp((t - 2.42) / .16, 0, 1) * vo; ctx.font = `${13 * s}px ${FONT}`; textOut(b.def.sub, W / 2, y + 20 * s, '#ffd9c0', 2.4); ctx.restore(); ctx.globalAlpha = 1; return;
  }
  ctx.fillStyle = 'rgba(8,4,16,.74)'; ctx.fillRect(0, y - 44 * s, W, 88 * s);
  ctx.fillStyle = b.def.col[2]; ctx.fillRect(0, y - 44 * s, W, 3 * s); ctx.fillRect(0, y + 41 * s, W, 3 * s);
  ctx.save(); ctx.translate(W / 2, y - 6 * s); ctx.scale(sc, sc); ctx.font = `${36 * s}px ${FONT}`; textOut(b.def.name, 0, 0, '#fff', 5); ctx.restore();
  ctx.font = `${14 * s}px ${FONT}`; textOut(b.def.sub, W / 2, y + 26 * s, '#e8c8d8', 2.6);
  ctx.globalAlpha = 1;
}
/* v102 보스 표정(assets/mon/face): 기 모음(이 악물기) = 공격 상태로 들어선 뒤 0.55초 · 분노하는 순간, 지침(혀 내밀기) = 내려앉아 쉬는 동안 · 헛물어 어지러운 동안 · 쓰러질 때. 예전엔 입 다묾 · 벌림 두 장뿐이라 '지금 때릴 때인지 피할 때인지'가 몸에서 안 읽혔다. 예전 = ?cue=old */
function bossFace(b) {
  if (CUE_OLD || !FACE_HAVE.includes(b.def.frames[0].slice(0, 2))) return ''; const st = b.state;
  if (b.rest > 0 && b.landed || b.miss && st === 'fury' && b.step === 3 || st === 'dead') return 'tired';
  if (st === 'rage' || b.atkT !== undefined && game.t - b.atkT < .55 && !['idle', 'intro', 'hop', 'dead', 'dive'].includes(st)) return 'charge';
  return '';
}
const FACE_HAVE = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
const FACE_OWN = ['b2', 'b3', 'b5', 'b6'];   // 표정마다 윤곽이 다른 보스(흰 실루엣도 따로)
function bossFaceImg(b, f) { const n = b.def.frames[0].slice(0, 2), k = 'm_' + n + '_' + f; if (!IMG[k]) loadImg(k, `assets/mon/face/${n}_${f}.webp`); if (FACE_OWN.includes(n) && !IMG[k + '_w']) loadImg(k + '_w', `assets/mon/face/${n}_${f}_w.webp`); return IMG[k]; }
const bossFr = b => { const f = bossFace(b); return f === 'charge' ? 0 : f === 'tired' ? 1 : b.open > .5 ? 1 : 0; };
function bossImg(b, white) { const f = bossFace(b), own = FACE_OWN.includes(b.def.frames[0].slice(0, 2)), im = f && bossFaceImg(b, f), wi = white && own && f && IMG['m_' + b.def.frames[0].slice(0, 2) + '_' + f + '_w']; if (f && ok(im) && (!white || own && ok(wi))) return white ? wi : im; return IMG['m_' + b.def.frames[bossFr(b)] + (white ? '_w' : '')]; }
const BOSS_RIM = { on: !/[?&]rim=off(?:&|$)/.test(location.search), px: 1.5, a: .5, miniPx: 1.6, miniA: .8 /* v98 중간 보스는 몸이 절반이라 보스보다 진하게(채점 '몸 색이 배경과 비슷' 2점) */, dirs: [[-1, 0], [1, 0], [0, -1], [-.7, -.7], [.7, -.7]] };   // 비교: ?rim=off
function drawBoss() {
  const g = game, b = g.boss, s = view.s, im = bossImg(b); if (!ok(im) || b.hidden) return;
  const w = b.w * s, h = w * im.naturalHeight / im.naturalWidth, x = wx(b.x), y = wy(b.y);
  b.drawH = h / s;
  // 바닥 그림자: 높이 올라갈수록 작아진다
  const air = clamp((b.floorY - b.y) / 420, 0, 1), under = b.y > b.floorY + 4;
  if (!under) { ctx.fillStyle = `rgba(6,4,14,${.5 - air * .3})`; ctx.beginPath(); ctx.ellipse(x, wy(b.floorY), w * .46 * (1 - air * .45), 6 * s, 0, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(x, y);
  const breathe = Math.sin(g.t * 3.2) * .02, pk = b.pop * .08;
  // 영상의 보스처럼 몸 전체가 앞뒤로 기우뚱거린다
  const rock = Math.sin(g.t * 2.7) * .055 + clamp((b.vx || 0) * .00085, -.2, .2) * (b.state === 'hop' || b.mini && b.state === 'idle' ? 1 : 0) + (b.state === 'sweep' && b.step === 2 ? b.dir * .2 : 0);
  ctx.rotate(rock);
  ctx.scale(b.sx * (1 + breathe + pk), b.sy * (1 - breathe + pk));
  if (b.state === 'rage') ctx.translate((Math.random() - .5) * 4 * s, 0);
  const A0 = b.alpha === undefined ? 1 : b.alpha;
  if (b.def.fury && BOSS_RIM.on) { const wi = bossImg(b, true), d = (b.mini ? BOSS_RIM.miniPx : BOSS_RIM.px) * s, k = BOSS_RIM.dirs; if (ok(wi)) { ctx.globalAlpha = A0 * (b.mini ? BOSS_RIM.miniA : BOSS_RIM.a); for (const [dx, dy] of k) ctx.drawImage(wi, -w / 2 + dx * d, -h + dy * d, w, h); } }   // v98 어두운 배경에 묻히던 챕터 1 · 2 보스 몸: 같은 그림의 밝은 판(맞을 때 번쩍이는 그림)을 뒤에 살짝 비껴 깔아 윤곽만 밝힌다. 보스 그림은 그대로
  /* v102 분노(체력 절반 아래) 뒤로는 죽을 때까지 몸 둘레가 붉게 숨 쉰다 — 화면 붉은 테두리는 1초 만에 사라져서 '지금 더 세진 상태'인지 알 수 없었다. 그림 = 몸 그림에서 뽑은 테 빛(assets/mon/rage) */
  if (b.phase === 2 && !b.mini && !CUE_OLD) { const rg = IMG['m_' + b.def.frames[bossFr(b)] + '_rg']; b.rgT = (b.rgT || 0) + 1 / 60; if (ok(rg) && !(FACE_OWN.includes(b.def.frames[0].slice(0, 2)) && bossFace(b))) { const u = Math.min(1, b.rgT / .35), k = .5 + .5 * Math.sin(b.rgT * 5.2), z = 1 + .02 * k, pd = .12 * w; ctx.globalAlpha = A0 * u * (.7 + .3 * k); ctx.drawImage(rg, (-w / 2 - pd) * z, -h - pd * z, (w + pd * 2) * z, (h + pd * 2) * z); } }
  ctx.globalAlpha = A0;
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.globalAlpha = 1;
  if (b.flash > 0) { const wi = bossImg(b, true); if (ok(wi)) { ctx.globalAlpha = .92 * (b.flS || 1); ctx.drawImage(wi, -w / 2, -h, w, h); ctx.globalAlpha = 1; } }
  ctx.restore();
  if (b.rest > 0 && b.landed) drawWeakMark(b.x, b.y - h / s * .92 * Math.min(1, b.sy), b.w * .8, b.rest); else if (b.miss && b.state === 'fury' && b.step === 3) drawDizzy(b.x, b.y - h / s * .92, b.w * .8, b.rest);   // v91 '지금 밟아' 표시
}
function drawBossBits() {
  const g = game, b = g.boss; if (g.minis && !g.drawingMini) { g.drawingMini = true; const cur = g.boss; for (const m of g.minis) if (m.alive) { g.boss = m; drawBossBits(); } g.boss = cur; g.drawingMini = false; return; }
  if (!b || b.state !== 'split' || b.step !== 2 || !b.bits) return;
  const im = bossImg(b), s = view.s; if (!ok(im)) return; const w = 54 * s * (b.mini ? b.w / b.def.w0 : 1), h = w * im.naturalHeight / im.naturalWidth;
  for (const q of b.bits) { ctx.save(); ctx.translate(wx(q.x), wy(q.y)); ctx.rotate(q.a + Math.PI / 2); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
}
function bossHitTest(bu) { if (game.boss.hidden) return false; const b = game.boss, hh = b.drawH || b.h; return Math.abs(bu.x - b.x) < b.w * .42 + bu.r && bu.y > b.y - hh * .95 - bu.r && bu.y < b.y && b.y - hh * .4 < b.floorY + 4; }
function hitBoss(dmg, crit, x, y, raw) {
  const g = game, b = g.boss; if (!b || !b.alive || b.state === 'intro' || b.state === 'dead') return;
  const d = raw ? dmg : Math.round(dmg * (1 + (g.st.bossPct || 0) + ((b.markU || 0) > g.t ? g.st.mark || 0 : 0)) * (b.open > .5 ? 1.25 : 1));   // v36 헤라 표식은 보스에도   // raw = 밟기(고정 피해, 보스 피해 보너스·입 벌림 배율 없음)
  b.hp -= d; { const d1 = CUE_OLD ? 9 : game.t - (b.flT ?? -9); b.flS = d1 < .06 || d1 >= .16 ? 1 : .34; if (d1 >= .16) b.flT = game.t; } b.flash = .06;   /* v108 연사로 맞는 동안 온몸이 내내 하얘 표정 · 예고가 안 보이던 것 → 새하얀 번쩍임은 0.16초에 한 번, 그 사이는 옅게 */ b.pop = 1; b.hitC = (b.hitC || 0) + 1;
  dmgNum(x, y - 6, d, !!(crit || b.open > .5), b);
  g.fx.push({ type: 'hit', x, y, r: crit ? 20 : 14, t: 0, life: .1, rot: Math.random() * 3 });   // v89 M-29 크기 단계: 보스 타격 = 큰 타격
  chunks(x, y, 3, [b.def.col[0], b.def.col[1]], 200, 3.4);
  g.shake = Math.max(g.shake, crit ? 3.5 : 2); g.hitStop = Math.max(g.hitStop, 1 / 60); sfx.hit(); if (b.hitC % 3 === 0) sfx.bossHit();
  if (b.mini) { if (b.hp <= 0) miniDie(b); return; }
  if (b.phase === 1 && b.hp < b.maxHp * paceOf('rage', .5)) { b.phase = 2; if (['erupt', 'dive', 'sweep', 'split', 'laser', 'inhale', 'spiral', 'toll', 'geyser', 'icicle', 'blink', 'spore', 'fury'].includes(b.state)) b.pendRage = true; else bossSet('rage'); sfx.roar(); g.whiteout = .3; g.shake = 14; cueText(WORLD_W / 2, g.cam + view.worldH * .3, '분노!', '#ff5068', true); rageCue(b); }
  if (b.hp <= 0) bossDie();
}
function bossDie() {
  const g = game, b = g.boss;
  if (g.mode === 'seal' && g.seal) { g.seal.dmg += b.maxHp; b.hp = b.maxHp; g.whiteout = .25; if (!CUE_OLD) { g.seal.fillT = g.t; b.barGhost = 0; g.whiteout = .4; g.shake = Math.max(g.shake, 14); g.hitStop = Math.max(g.hitStop, 6 / 60); sfx.bigBoom(); sfx.roar(); vibrate(60); chunks(b.x, b.y - b.h * .5, 26, ['#ffd86a', '#ffb23a', '#fff3c0'], 420, 6); g.fx.push({ type: 'ring', x: b.x, y: b.y - b.h * .5, r: 200, col: 'rgba(255,214,120,.8)', t: 0, life: .7 }); } cueText(b.x, b.y - b.h - 20, '봉인이 다시 조여든다', '#ffd28a', true); g.fx.push({ type: 'ring', x: b.x, y: b.y - b.h * .5, r: 130, col: 'rgba(255,214,120,.95)', t: 0, life: .5 }); b.sy = .7; b.sx = 1.2; return; }   // v42 봉인전: 보스는 쓰러지지 않고 체력이 다시 찬다(준 피해는 계속 센다)
  g.bossDone = true; b.hp = 0; b.rest = 0; b.landed = false; b.hidden = false; b.alpha = 1; g.darkT = 0; g.haz = []; g.fx = g.fx.filter(f => !f.back);   /* v99 끊긴 공격의 예고 띠는 지운다 */ b.state = 'dead'; b.t = 0; g.state = 'bossdead'; g.timeScale = .28; g.bosses++; input.clearAll(); g.ebul = []; for (const e of g.enemies) if (e.alive) killEnemy(e, false);
  sfx.roar(); g.whiteout = .6; g.shake = 18; vibrate(120);
}
function bossWarn(b, x0, x1, y0, y1, life, up) {   /* v99 크로노스(보스 시계 0.6배)는 engine.js fxUpdate가 띠의 시계를 같이 늦춘다 */ b.path = { x0, x1, y0, y1 }; game.fx.push({ type: 'warn', x0, x1, y0, y1, x: 0, y: 0, t: 0, life, up, back: true }); }
function bossSet(st) { const b = game.boss; if (!b || b.state === 'dead') return;   // v75 쓰러진 보스는 다른 상태로 못 돌아간다: 머리 밟기 · 들이받기로 마지막 한 방을 치면 bossTick 안에서 죽고, 같은 틱 끝의 기본 bossSet('idle')이 'dead'를 덮어써 처치 연출 · 포탈이 영영 안 나와 판이 멈췄다(시뮬레이터 챕터 3 보통 seed 7002 30분 정체로 발견, stuck_probe.py · qa_v75_bossdead)
    // v36: 중간 보스가 공격 중에 죽어 game.boss가 비는 드문 순간(qa_v16에서 한 번 멈춤)
  if (st === 'idle' && b.pendRage) { st = 'rage'; b.pendRage = false; }
  if (st === 'idle' && b.def.float && !['intro', 'idle', 'rage'].includes(b.state)) { b.rest = FLOAT.rest[b.mini ? 'mini' : 'boss']; b.landed = false; }   // v91 떠 있는 보스는 공격을 마치면 내려앉아 쉰다
  if (st === 'rage' || st === 'fury') { b.rest = 0; b.landed = false; }   // v97 쉬던 중에 분노 · 이어치기로 넘어가면 '부딪혀도 안 다침'과 '지금 밟아' 표시를 끈다
  if (BREATHE.on && st === 'idle' && !b.def.float && !b.mini && !game.mode && !['intro', 'idle', 'rage', 'fury'].includes(b.state) && b.y > b.floorY - 8) { b.rest = BREATHE.sec; b.landed = true; b.y = b.floorY; b.sy = .72; b.sx = 1.22; sfx.tired(); }
  b.state = st; b.t = 0; b.step = 0; if (st !== 'idle') b.atkT = game.t; if (['spit', 'ring', 'spiral', 'summon', 'brood', 'spore', 'orbs', 'toll'].includes(st)) sfx.warn(); }   // v110 예고에 소리가 없던 기술
const miniFury = b => FURY.mini.on && b.mini && b.def.fury && !!game.midStage && !game.mode && chapterOf(game.wave) < 2;   // v98 M-43 챕터 1 · 2의 6판 중간 보스만(함정 방 · 도전 · 어려움은 그대로)
function pickAttack(b) {
  const w = Object.assign({}, b.def.weights), pool = [];
  if (b.phase === 2 && !b.mini && b.def.p2) for (const k in b.def.p2) w[k] = (w[k] || 0) + b.def.p2[k];
  if (b.def.fury && !b.mini && b.hp < b.maxHp * (b.def.furyAt || FURY.at)) { if (!b.furyN) { b.furyN = 1; b.last = 'fury'; return 'fury'; } if (b.last !== 'fury') w.fury = FURY.w; }   // v97 M-42
  if (miniFury(b) && b.hp < b.maxHp * FURY.mini.at[chapterOf(game.wave)]) { if (!b.furyN) { b.furyN = 1; b.last = 'fury'; return 'fury'; } if (b.last !== 'fury') w.fury = FURY.mini.w[chapterOf(game.wave)]; }   // v98 M-43
  if (b.mini || game.darkT > 0) delete w.dark;
  const S = !b.mini && bossLong('hp') > 1 ? b.seen || (b.seen = {}) : null; if (S) { if (b.last) S[b.last] = 1; if (Object.keys(w).some(k => !S[k])) for (const k in w) if (S[k]) delete w[k]; }   // v119 오래 싸우는 대신 아직 안 보여 준 공격부터(같은 공격 되풀이가 아니라 새 공격을 더 보게)
  for (const k in w) { if (k === b.last && pool.length) continue; for (let i = 0; i < w[k]; i++) pool.push(k); }
  const a = pool[Math.floor(Math.random() * pool.length)] || 'erupt'; b.last = a; return a;
}
function bossShot(x, y, vx, vy, b, gv = 0) { game.ebul.push({ x, y, vx, vy, g: gv, r: 7, dmg: Math.round(22 * DIFF.dmg(game.wave)), t: 0, col: b.def.col[2], ghost: true }); }
function bossTick(dt) {
  const g = game, b = g.boss, p = g.p; if (!b) return;
  b.t += dt; if (b.stompT > 0) b.stompT -= dt; if (b.buttT > 0) b.buttT -= dt; b.flash = Math.max(0, b.flash - dt); b.pop = Math.max(0, b.pop - dt * 8);
  b.sx = approachSnap(b.sx, 1, 10, dt); b.sy = approachSnap(b.sy, 1, 10, dt);
  if (!b.mini) { if (g.darkT > 0) g.darkT -= dt; g.dark = approachSnap(g.dark || 0, g.darkT > 0 ? 1 : 0, 3, dt, .01); }
  // moveK = 몸의 움직임, speedK = 공격 박자. 중간 보스는 움직임만 진짜 보스와 같고 공격은 느리다
  const moveK = (b.phase === 2 ? 1.22 : 1) * Math.min(1.4, DIFF.speed(g.wave)), speedK = moveK * (b.mini ? (g.midStage ? paceOf('midTempo', MINI.tempo) : MINI.tempo) : paceOf('tempo')) * (b.easy || 1), floorY = b.floorY, topY = bossTopY() + 40;
  const hh = b.drawH || b.h;
  if (b.state === 'intro') {
    g.introT += dt; const t = g.introT; g.cine = approachSnap(g.cine, t < 3.45 ? 1 : 0, 8, dt);
    const po = g.portal;
    if (po) { if (t < .55) po.k = clamp(t / .35, 0, 1); else if (t < 1.05) { po.k = clamp(1 - (t - .55) / .5, 0, 1); g.shake = Math.max(g.shake, 6); if (Math.random() < .5) puff(po.x + (Math.random() - .5) * 160, floorY - 2, 1, 6, 8); } else g.portal = null; }
    if (t > .95 && !b.roared) { b.roared = true; sfx.rumble(); }
    if (t > 1.05 && t < 2.05) { const k = clamp((t - 1.05) / .8, 0, 1), e = 1 - Math.pow(1 - k, 3); b.y = floorY + (hh + 20) * (1 - e); g.shake = Math.max(g.shake, 10 * (1 - k) + 4); if (Math.random() < .7) puff(b.x + (Math.random() - .5) * b.w, floorY - 4, 1, 8, 9); b.open = t > 1.6 ? 1 : 0; }
    if (t > 1.65 && !b.roar2) { b.roar2 = true; sfx.roar(); g.whiteout = .28; b.sy = 1.12; b.sx = .92; for (let i = 0; i < 6; i++) chunks(b.x + (i - 3) * 22, floorY - 6, 2, [g.biome.bits, g.biome.ink], 340, 5); }
    if (!CUE_OLD && t > 2.34 && !b.nmS) { b.nmS = 1; sfx.boom(); g.shake = Math.max(g.shake, 7); vibrate(25); }   /* 이름이 찍히는 순간 */ if (t > 2.05) { b.barK = clamp((t - 2.05) / 1.1, 0, 1); }
    if (t > 2.9) b.open = 0;
    if (t > 3.55) {
      b.state = 'idle'; b.t = 0; b.cool = .7; g.state = 'play'; g.cine = 0; p.inv = .8; b.barK = 1;
      // v31: 위쪽을 벽돌로 막지 않는다 — 화면 위 끝의 보이지 않는 천장(playerCeil)이 막는다
      input.blockUntil = performance.now() + 60;
    }
    return;
  }
  if (b.state === 'dead') {
    // 처치 연출: 여러 번 터지고 → 큰 섬광 → 파편 비
    if (Math.floor(b.t * 14) !== Math.floor((b.t - dt) * 14)) { const x = b.x + (Math.random() - .5) * b.w, y = b.y - Math.random() * hh; inkBurst(x, y, 16 + Math.random() * 12, [b.def.col[0], b.def.col[1]], true); sfx.boom(); g.shake = Math.max(g.shake, 8); b.flash = CUE_OLD ? .05 : .018;   /* v102 터질 때만 희게(느린 시간이라 0.05면 내내 하얘서 쓰러지는 표정이 안 보였음) */ }
    b.sy = 1 - Math.min(.5, b.t * .55); b.sx = 1 + Math.min(.3, b.t * .3);
    if (b.t > .55 && !b.done) {
      b.done = true; b.alive = false; g.whiteout = .95; g.shake = 22; sfx.bigBoom(); g.timeScale = 1; if (!g.mode) { g.hitStop = Math.max(g.hitStop, .3); }   /* v86 흐름서 M-04(오너 2026-12-21): 챕터 보스만 흰 번쩍 뒤 0.3초 멈춤(중간 보스 = rooms.js miniDie, 도전 모드는 그대로) */
      inkBurst(b.x, b.y - hh * .5, 60, [b.def.col[0], b.def.col[1]], true);
      const n0 = g.shards.length; for (let i = 0; i < 26; i++) spawnShards(b.x + (Math.random() - .5) * b.w, b.y - Math.random() * hh, 10, 0, i * .03);   // v77 흐름서 M-04 ⑤: 한 프레임에 다 빨려 오던 것 → 0.03초 간격으로 차례로(약 0.8초, gem 음이 이어 오름)
      for (let i = n0; i < g.shards.length; i++) g.shards[i].bl = 1; g.bossLoot = { n: g.shards.length - n0, v: 0 };   // v78 흐름서 M-04 ⑥ 여운(F05): 보스 파편을 세어 마지막이 닿을 때 받은 양을 보여 준다
      const full = p.hp >= p.maxHp, hp0 = p.hp; healBy(p.maxHp * .25); if (!full) { healCue(b.x, b.y - hh * .5, 5); g.hpFrom = hp0; g.hudHp = p.hp; g.hpFlash = 1; popup(p.x, p.y - 44, '+' + (p.hp - hp0), '#7dffa8', true, null, 44); } cueText(WORLD_W / 2, g.cam + view.worldH * .36, full ? '보스 처치!' : '보스 처치! 체력 25% 회복', '#ffe27a', 3); /* v78 E11 크기 사다리(검토 2026-12-14): 처치 글(26px)이 뒤에 오는 '+받은 양'(21px)보다 커야 함 */   // v77 흐름서 M-04 검토: 체력이 가득일 때 '회복' 글이 닿는 곳 없이 뜨던 것
      g.portal = { x: WORLD_W / 2, y: floorY - 34, r: 34, k: 1 }; later(.35, () => { if (g.portal) sfx.door(); });   // v77 흐름서 M-04 검토: 포탈이 보이고 0.6초 뒤에야 나던 소리 → 0.35초(파편 소리가 시작되기 전)   // v69 Y07 보스 처치 뒤 조용하던 포탈: 폭발이 잦아들 무렵 열리는 소리
      g.boss = null; g.state = 'play'; p.inv = 1.5; g.camLock = true;
    }
    return;
  }
  // 몸통 판정
  const feet = p.y + p.h / 2, topB = b.y - hh * .92, overX = Math.abs(p.x - b.x) < b.w * .42 + p.w / 2, overY = p.y + p.h / 2 > topB && p.y - p.h / 2 < b.y - 4;
  const lunge = FURY.lunge && (b.state === 'erupt' && b.step === 2 || b.state === 'fury' && b.up);   // v97 입을 벌리고 솟구치는 동안에는 위에서 닿아도 물린다(전에는 가만히 서 있으면 60번 중 60번 '머리 밟기'가 됐다)
  const slip = b.state === 'fury' && (b.step === 0 || b.step === 4 || b.mini && ((b.bit || b.dodged) && b.step < 3 || b.step === 1));   // 자리로 빠져나가는 동안(예고 띠 없음)은 닿아도 아무 일 없음
  if (overX && overY && b.y - hh * .5 < floorY && !b.hidden && !slip) {
    if (!lunge && p.vy > -40 && feet - topB < 26) {
      // 머리 밟기(v32): 밟기만으로는 보스 45번, 중간 보스 무리 전체 18번(data.js STOMP). 재장전은 없다(탄이 주 공격)
      p.stT = STOMP_FIX.near; if (!(b.stompT > 0)) { b.stompT = .2; const n = bossStomps(b); addCombo(); hitBoss(Math.ceil(b.maxHp / n), false, p.x, p.y + p.h / 2, true); }
      p.vy = (input.jumpHeld || input.keys.j ? -T.stompHoldV : -T.stompV) * (1 + (g.st.stompBounce || 0)); p.squash = -.3; p.spin = 1; g.kick = 5; feathers(p.x, p.y + 6, 3, 110); CUE_OLD ? sfx.land() : sfx.stomp(p.combo); g.shake = Math.max(g.shake, 4);   /* v110 보스를 밟는 것이 보통 괴물보다 약하게 들리던 것 */
    } else if (famLv('butt') >= 2 && p.vy < 0 && p.y > b.y - hh * .55) {
      // v33 들이받기(미노타우로스의 뿔·포세이돈의 황소): 몸 아래쪽을 올라가며 치면 다치지 않고 밟기와 같은 피해(황소 ×1.5, 흡혈 20%)
      if (!(b.buttT > 0)) {
        b.buttT = .25; const lv = famLv('butt'), n = bossStomps(b), sd = Math.ceil(b.maxHp / n) * (lv >= 3 ? 1.5 : 1);
        g.fx.push({ type: 'ring', x: p.x, y: p.y - p.h / 2, r: 40 + lv * 8, col: lv >= 3 ? 'rgba(255,90,110,.95)' : 'rgba(255,214,120,.95)', t: 0, life: .22 });
        chunks(p.x, p.y - p.h / 2, 6, lv >= 3 ? ['#ff6c7b', '#ffffff', '#7fe8ff'] : ['#ffd27a', '#ffffff', '#c08040'], 260, 3);
        if (lv >= 3) { const hn = Math.max(1, Math.round(sd * .2)); healBy(hn); popup(p.x, p.y - 40, '+' + hn, '#ff8aa0'); }
        hitBoss(Math.round(sd), false, p.x, p.y - p.h / 2, true);
      }
      if (p.vy < 60) p.vy = 60; p.squash = .22; g.kick = -4;
    } else if (p.inv <= 0 && !(b.rest > 0) && !(STOMP_FIX.on && (b.stompT > 0 || p.stT > 0) && p.vy < 0)) {   /* v93 머리를 밟고 튀어 오르는 동안 아직 겹쳐 있어도 되맞지 않는다 */ refill(p); if (b.mini && b.state === 'fury') { b.bit = 1; if (b.up) { b.open = 0; b.snap = .16; b.bitten = true; } }   /* v98 무는 순간 입을 다문다 */   /* v98 한 번 물기에는 한 번만 다친다 */ const hn = g.hurtN || 0; hurt(b.x, Math.round(28 * DIFF.dmg(g.wave) * (b.state === 'fury' ? b.mini ? FURY.mini.dmg[chapterOf(g.wave)] || 1.5 : FURY.dmg : 1))); if (g.state === 'dying') return; if (b.mini && b.state === 'fury' && (g.hurtN || 0) === hn && !g.tut) { b.bit = 0; b.dodged = true; }   /* v99 흘림 · 올리브 관으로 안 다쳤으면 물지 못한 것(오래 지친다). dodged = 이 공격에는 다시 안 닿음 */ }   // v91 내려앉아 쉬는 보스에는 부딪혀도 안 다친다
  }
  if (b.mini && !b.alive) return;   // v99 방금 밟아 · 들이받아 쓰러뜨린 중간 보스는 여기서 끝(착지까지 이어져 새 충격파를 내던 것)
  const s = b.state;
  if (b.def.float) floatWatch(b, dt);
  if (s === 'idle' && (b.def.float || b.mini) && floatRest(b, dt)) return;
  if (s === 'idle' || s === 'rage') {
    if (s === 'idle' && b.rest > 0 && b.landed && !b.def.float && !b.mini) {   // v103 숨 고르기(BREATHE)
      b.rest -= dt; b.y = floorY; b.open = 1; const sh = b.rest < .3 ? Math.sin(b.rest * 60) * .05 : 0; b.sy = .82 + Math.sin(b.rest * 9) * .04 + sh; b.sx = 1.13 - Math.sin(b.rest * 9) * .03 - sh;
      b.t = 0; if (b.rest <= 0) { b.rest = 0; sfx.wake(); b.landed = false; b.open = 0; b.sy = 1.16; b.sx = .88; b.t = Math.max(0, (b.cool - BREATHE.after) / speedK); } return;
    }
    b.open = s === 'rage' && b.t < .6 ? 1 : 0;
    if (b.mini) miniRoam(b, dt, moveK);
    else if (b.def.float) {
      // v31: 뜨는 보스는 넓어진 싸움터 전체 높이를 천천히 오르내린다(예전엔 바닥 위 150±60에만 있었다)
      const lo = floorY - 60, hi = Math.min(lo - 60, topY - 30 + hh), mid = (lo + hi) / 2, amp = (lo - hi) / 2;
      const wv = .5 - .5 * Math.sin(g.t * 2.1 + b.idx), forced = b.upT > FLOAT.up, ty = b.isUp ? Math.min(lo - 90, lo - amp * (.7 + 1.1 * wv)) : floorY - FLOAT.low[0] - wv * (FLOAT.low[1] - FLOAT.low[0]);   // 2026-12-24 아래 구역 70% · 위 30%(rooms.js floatZone)
      b.y = approachSnap(b.y, forced ? floatLow(b) : ty, forced ? 4 : b.isUp ? 2.6 : 3.4, dt); b.x = clamp(b.x + (forced ? Math.sign(b.x - p.x || 1) * 90 : Math.sin(g.t * .9) * 40) * dt, TILE + b.w * .42, WORLD_W - TILE - b.w * .42);
    }
    if (!b.air && b.t > (s === 'rage' ? .8 : b.cool) / speedK && !(b.def.float && b.upT > .25 && b.t < 3)) {   /* v91 주인공 위에서는 공격을 시작하지 않고 먼저 내려온다(최대 3초) */ bossSet(pickAttack(b)); b.cool = b.mini ? (2.7 + Math.random() * .8) * (g.midStage ? paceOf('midCool') : 1) : (.7 + Math.random() * .7) * paceOf('cool'); }
    return;
  }
  if (s === 'erupt' || s === 'dive' || s === 'sweep') {
    // 사라짐 → 예고 띠 → 띠의 끝까지 곧게 돌진해 화면 밖으로 → 잠시 뒤 땅에서 다시 등장. 띠와 실제 경로가 같다
    const half = b.w * .42, minX = TILE + half, maxX = WORLD_W - TILE - half, off = 8, spd = (s === 'sweep' ? 760 : 1180) * moveK;
    if (b.step === 0) {
      b.y = approachSnap(b.y, floorY + hh + 16, 7, dt); b.open = 0;
      if (b.t > .45) {
        b.step = 1; b.t = 0; b.open = 1; sfx.rumble();
        const life = .72 / speedK;
        if (s === 'sweep') {
          const y = clamp(p.y + p.h / 2, g.cam + view.safeT / view.s + 72 + hh * .92, floorY);
          b.dir = p.x < WORLD_W / 2 ? -1 : 1; b.x = b.dir > 0 ? -b.w * .6 : WORLD_W + b.w * .6; b.y = y;
          bossWarn(b, 0, WORLD_W, y - hh * .92, y, life);
        } else {
          b.x = clamp(p.x + (Math.random() - .5) * 40, minX, maxX);
          if (s === 'dive') b.y = g.cam - off;
          bossWarn(b, b.x - half, b.x + half, g.cam - off, floorY, life, s === 'erupt');
        }
      }
    } else if (b.step === 1) {
      g.shake = Math.max(g.shake, 3);
      if (s === 'erupt' && Math.random() < .5) puff(b.x + (Math.random() - .5) * b.w * .8, floorY - 3, 1, 6, 7);
      if (b.t > .72 / speedK) { b.step = 2; b.t = 0; sfx.roar(); b.sy = 1.18; b.hitFloor = false; }
    } else if (b.step === 2) {
      let out = false;
      if (s === 'erupt') { b.y -= spd * dt; out = b.y < g.cam - off; }
      else if (s === 'dive') {
        b.y += spd * dt; out = b.y - hh > floorY;
        if (!b.hitFloor && b.y >= floorY) { b.hitFloor = true; g.shake = 18; sfx.bigBoom(); g.hitStop = Math.max(g.hitStop, 3 / 60); shockwave(b.x, floorY, b); }
      } else { b.x += b.dir * spd * dt; if (Math.floor(b.t * 30) % 2 === 0) puff(b.x - b.dir * b.w * .4, b.y - hh * .4, 1, 6, 8); out = b.dir > 0 ? b.x > WORLD_W + b.w * .6 : b.x < -b.w * .6; }
      if (out) { b.step = 3; b.t = 0; b.open = 0; b.y = floorY + hh + 16; b.x = minX + Math.random() * (maxX - minX); }
    } else if (b.step === 3) {
      if (b.t > .35 / moveK) { b.step = 4; b.t = 0; bossWarn(b, b.x - half, b.x + half, floorY - hh * .92, floorY, .5 / speedK); sfx.rumble(); }
    } else if (b.step === 4) {
      if (Math.random() < .5) puff(b.x + (Math.random() - .5) * b.w * .8, floorY - 3, 1, 6, 7);
      if (b.t > .5 / speedK) { b.step = 5; b.t = 0; b.open = 1; b.sy = 1.14; }
    } else {
      b.y -= 1000 * dt;
      if (b.y <= floorY) { b.y = floorY; b.open = 0; b.sy = .82; b.sx = 1.16; g.shake = 12; sfx.boom(); if (!b.def.float) shockwave(b.x, floorY, b); bossSet('idle'); }
    }
    return;
  }
  if (s === 'fury' && b.mini) { miniFuryTick(b, dt, hh); return; }
  if (s === 'fury') {
    /* v97 후반 이어치기(흐름서 M-42): 심연의 입 = 땅에서 세 번 물어 올라온다, 망자의 종 = 하늘에서 세 번 내려찍는다 → 마지막에 바닥에 박혀 지친다(갚을 기회) */
    const bite = b.def.fury === 'bite', half = b.w * .42, minX = TILE + half, maxX = WORLD_W - TILE - half, off = 8, W_ = FURY.warn[b.def.fury], first = !!g.firstRun;
    const aim = down => { b.x = clamp(p.x, minX, maxX); b.y = down ? g.cam - off : floorY + hh + 16; const life = first ? FURY.firstWarn : W_[b.k ? 1 : 0]; b.wT = life; bossWarn(b, b.x - half, b.x + half, g.cam - off, floorY, life, !down); sfx.rumble(); };
    if (b.step === 0) {   // 예고: 포효하며 사라진다(입 = 땅속, 종 = 하늘)
      if (!b.k0) { b.k0 = 1; b.k = 0; b.n = first ? FURY.firstN : FURY.n; b.up = false; sfx.roar(); g.shake = Math.max(g.shake, 8); b.sy = 1.2; b.sx = .88; }
      b.open = 1; if (bite) b.y = approachSnap(b.y, floorY + hh + 16, 7, dt); else b.y -= 1100 * Math.min(1, b.t / .3) * dt;
      if (b.t > .45 && (bite || b.y < g.cam - off || b.t > 1.5)) { b.step = 1; b.t = 0; aim(!bite); }   // 종은 화면 위로 다 나간 뒤에
    } else if (b.step === 1) {   // 예고 띠. 뜬 뒤로는 자리가 안 움직인다
      if (Math.random() < .5) puff(b.x + (Math.random() - .5) * b.w * .8, floorY - 3, 1, 6, 7);
      if (b.t > b.wT) { b.step = 2; b.t = 0; b.up = bite && !b.fin; b.open = 1; b.sy = 1.3; b.sx = .82; sfx.roar(); g.shake = Math.max(g.shake, 8); if (b.up) { puff(b.x, floorY - 4, 6, 26, 12); chunks(b.x, floorY - 8, 14, [g.biome.bits, b.def.col[0], '#ffffff'], 380, 5); } }
    } else if (b.step === 2) {
      b.sy = 1.26; b.sx = .84;
      if (b.up) { b.y -= 1450 * dt; if (b.y < g.cam - off) { b.up = false; b.k++; b.fin = b.k >= b.n; b.step = 1; b.t = 0; aim(b.fin); } }
      else {
        b.y += 1450 * dt;
        if (b.y >= floorY) {
          b.y = floorY; b.sy = .72; b.sx = 1.26; g.shake = 16; sfx.bigBoom(); g.hitStop = Math.max(g.hitStop, 3 / 60); shockwave(b.x, floorY, b, FURY.waveWait); vibrate(20);
          if (bite || ++b.k >= b.n) { b.step = 3; b.t = 0; b.rest = FURY.rest; b.landed = true; b.open = 1; } else { b.step = 4; b.t = 0; }
        }
      }
    } else if (b.step === 4) {   // 종: 튕겨 올라가 다시
      b.open = 1; if (b.t > .12) b.y -= 1700 * dt; if (b.y < g.cam - off) { b.step = 1; b.t = 0; aim(true); }
    } else {   // 지침: 바닥에 박혀 입을 벌린 채
      b.rest -= dt; b.y = floorY; b.open = 1; const sh = b.rest < .35 ? Math.sin(b.t * 60) * .05 : 0; b.sy = .8 + Math.sin(b.t * 5) * .045 + sh; b.sx = 1.14 - Math.sin(b.t * 5) * .03 - sh;   /* 납작하게 퍼져 헐떡이다가, 끝나기 0.35초 전에 부르르 */
      if (b.rest <= 0) { b.rest = 0; b.landed = false; b.open = 0; b.k0 = 0; b.fin = false; b.up = false; b.sy = 1.2; b.sx = .86; bossSet('idle'); if (b.def.float) b.rest = 0; }
    }
    return;
  }
  if (s === 'split') {
    // 분신: 별(망자의 종) 또는 십자(티탄의 심장) 모양 예고선 → 분신이 그 선을 따라 화면 밖까지 날아간다
    const cx = b.x, cy = b.y - hh * .5;
    if (b.step === 0) {
      const star = b.def.split === 'star', n = b.mini ? (star ? 3 : 2) : star ? (b.phase === 2 ? 8 : 5) : 4, a0 = star ? -Math.PI / 2 + Math.random() : (Math.random() < .5 ? 0 : Math.PI / 4);
      b.open = 1; b.sy = 1.1; b.sx = .94; b.step = 1; b.t = 0; b.rays = []; sfx.rumble();
      for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; b.rays.push(a); g.fx.push({ type: 'warnRay', x: cx, y: cy, a, w: 48, len: 1400, t: 0, life: .8 / speedK }); }
    } else if (b.step === 1) {
      b.sx = 1 + Math.sin(b.t * 34) * .04;
      if (b.t > .8 / speedK) { b.step = 2; b.t = 0; const v = 520 * speedK; b.bits = b.rays.map(a => ({ x: cx, y: cy, x0: cx, y0: cy, a, vx: Math.cos(a) * v, vy: Math.sin(a) * v })); g.shake = 11; sfx.boom(); b.pop = 1; b.flash = .1; }
    } else {
      for (const q of b.bits) {
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (Math.hypot(p.x - q.x, p.y - q.y) < (b.mini ? 27 * b.w / b.def.w0 : 24) + p.w / 2 && p.inv <= 0) { hurt(q.x, Math.round(22 * DIFF.dmg(g.wave))); if (g.state === 'dying') return; }
      }
      b.bits = b.bits.filter(q => q.x > -60 && q.x < WORLD_W + 60 && q.y > g.cam - 60 && q.y < g.cam + view.worldH + 60);
      if (!b.bits.length) { b.open = 0; bossSet('idle'); }
    }
    return;
  }
  if (s === 'laser') {
    // 레이저: 띠와 똑같은 자리에 발사한다. 망자의 종은 세로, 티탄의 심장은 가로
    if (b.step === 0) {
      const life = .85 / speedK; b.open = 1; b.step = 1; b.t = 0; sfx.rumble();
      const hw = b.mini ? 14 : 22; if (b.def.laser === 'v') { const xc = clamp(p.x, TILE + 22, WORLD_W - TILE - 22); bossWarn(b, xc - hw, xc + hw, g.cam - 8, floorY, life); }
      else { const hh2 = b.mini ? 13 : 20, yc = clamp(p.y, g.cam + view.safeT / view.s + 92, floorY - 20); bossWarn(b, 0, WORLD_W, yc - hh2, yc + hh2, life); }
    } else if (b.step === 1) {
      b.sy = 1 + Math.sin(b.t * 30) * .03;
      if (b.t > .85 / speedK) { b.step = 2; b.t = 0; const r = b.path; g.fx.push({ type: 'beam', x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, x: 0, y: 0, t: 0, life: .45, col: b.def.col[2] }); g.shake = 9; sfx.boom(); b.pop = 1; g.fx.push({ type: 'hit', x: b.x, y: b.y - b.h * .5, r: 34, t: 0, life: .12, rot: 0 }); }
    }
    if (b.step === 2) {   // v89 M-29: 광선이 보이는 그 프레임부터 피해(예전엔 한 프레임 뒤)
      const r = b.path;
      if (p.inv <= 0 && p.x + p.w / 2 > r.x0 && p.x - p.w / 2 < r.x1 && p.y + p.h / 2 > r.y0 && p.y - p.h / 2 < r.y1) { hurt(p.x, Math.round(24 * DIFF.dmg(g.wave))); if (g.state === 'dying') return; }
      if (b.t > .45) { b.open = 0; bossSet('idle'); }
    }
    return;
  }
  if (s === 'hop') {
    if (b.step === 0) { b.left = b.mini ? 1 : 2 + (b.phase === 2 ? 1 : 0); b.step = 1; b.t = 0; b.sy = .84; b.sx = 1.12; }
    else if (b.step === 1) { if (b.t > .22 / moveK) { b.step = 2; b.t = 0; b.vy = -640; b.vx = clamp((p.x - b.x) * 1.5, -320, 320) * moveK; b.sy = 1.14; b.sx = .9; } }
    else if (b.step === 2) { b.vy += 1700 * dt; b.y += b.vy * dt; b.x = clamp(b.x + b.vx * dt, TILE + b.w * .42, WORLD_W - TILE - b.w * .42); if (b.y >= floorY && b.vy > 0) { b.y = floorY; b.sy = .8; b.sx = 1.18; g.shake = 12; sfx.land(); sfx.boom(); puff(b.x, floorY - 3, 5, 18, 9); if (--b.left <= 0) { shockwave(b.x, floorY, b); bossSet('idle'); } else { b.step = 1; b.t = 0; } } }
    return;
  }
  if (s === 'spit') {
    b.open = 1;
    if (b.step === 0) { b.sy = 1.08; b.sx = .94; if (b.t > .42 / speedK) { b.step = 1; b.n = b.mini ? 1 : b.phase === 2 ? 3 : 2; b.t = 0; } }
    else if (b.t > .28 / speedK) { b.t = 0; const dx = p.x - b.x, dy = (p.y - 10) - (b.y - hh * .6), a0 = Math.atan2(dy, dx), v = 240 * speedK; for (const o of [-.34, 0, .34]) bossShot(b.x, b.y - hh * .62, Math.cos(a0 + o) * v, Math.sin(a0 + o) * v, b, 60); b.sy = .92; b.pop = 1; sfx.spit(); if (--b.n <= 0) bossSet('idle'); }
    return;
  }
  if (s === 'ring') {
    b.open = 1;
    if (b.step === 0) { b.sy = 1 + Math.min(.14, b.t * .3); b.sx = 1 + Math.min(.14, b.t * .3); if (b.t > .55 / speedK) { b.step = 1; b.t = 0; b.n = b.mini ? 1 : b.phase === 2 ? 2 : 1; } }
    else if (b.t > .36) { b.t = 0; const n = b.mini ? 6 : 12, off = Math.random() * 3; for (let i = 0; i < n; i++) { if (i % 6 === 0) continue; const a = i / n * 6.283 + off, v = 170 * speedK; bossShot(b.x, b.y - hh * .5, Math.cos(a) * v, Math.sin(a) * v, b); } g.shake = 7; sfx.spit(); b.sy = .86; b.sx = 1.16; if (--b.n <= 0) bossSet('idle'); }
    return;
  }
  if (s === 'summon' || s === 'brood') {
    // 소환: 보스마다 부르는 몬스터가 다르다(땅 위 몬스터는 보스 양옆 바닥에서, 날아다니는 몬스터는 공중에서)
    b.open = 1; b.sy = 1 + Math.min(.12, b.t * .3);
    if (b.t > .55) {
      const kind = b.def.minion || 'bat', n = b.phase === 2 ? 3 : 2, ground = kind === 'mound' || kind === 'tick' || kind === 'spit';
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, x = clamp(b.x + side * (b.w * .5 + 20 + i * 18), TILE + 16, WORLD_W - TILE - 16), y = ground ? floorY - ENEMY[kind].r : floorY - 90 - Math.random() * 170;
        const e = mkEnemy(kind, x, y, { sleep: false, ph: Math.random() * 6, baseX: x, baseY: y, dir: side, spd: 40 + g.lvM * 3, shootT: 1.5 });
        if (kind === 'bat') { const d = Math.hypot(p.x - x, p.y - y) || 1, v = 150 + g.lvM * 5; e.vx = (p.x - x) / d * v; e.vy = (p.y - y) / d * v; }
        e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * .6)); e.pop = 1; g.enemies.push(e); inkBurst(x, y, 10, ENEMY[kind].col, false); g.fx.push({ type: 'ring', x, y, r: 34, col: 'rgba(210,160,255,.95)', t: 0, life: .28 });   /* v89 M-29 */
      }
      sfx.spit(); b.sy = .86; bossSet('idle');
    }
    return;
  }
  if (s === 'inhale') {
    // 빨아들이기(심연의 입): 입 앞이 붉게 예고 → 바람이 입으로 몰려 주인공이 끌려간다(반대로 뛰면 버틴다) → 입에 닿으면 깨문다 → 삼킨 돌을 위로 뱉는다
    const zone = b.w * .3, dur = (b.mini ? 1.2 : 1.7) / Math.max(.75, speedK), mouthY = b.y - hh * .45;
    if (b.step === 0) { b.open = 1; b.step = 1; b.t = 0; sfx.rumble(); bossWarn(b, b.x - zone, b.x + zone, b.y - hh * .95, b.y, dur); }
    else if (b.step === 1) {
      b.sx = 1.04 + Math.sin(b.t * 30) * .03; b.sy = .97;
      if (g.fx.length < 170 && Math.random() < dt * 40) { const side = Math.random() < .5 ? -1 : 1, y0 = mouthY + (Math.random() - .5) * 180; g.fx.push({ type: 'dot', x: b.x + side * (130 + Math.random() * 90), y: y0, vx: -side * 560, vy: (mouthY - y0) * 2.4, t: 0, life: .26, r: 2.2, col: 'rgba(255,255,255,.75)', g: 0 }); }
      const dx = b.x - p.x;
      if (b.t > .3 && Math.abs(dx) > 4) moveX(p, Math.sign(dx) * (b.mini ? 105 : 150) * clamp(1.2 - Math.abs(dx) / 400, .35, 1) * dt);
      if (b.t > .3 && p.inv <= 0 && Math.abs(dx) < zone && p.y + p.h / 2 > b.y - hh * .95) { hurt(b.x, Math.round(30 * DIFF.dmg(g.wave))); p.vy = -560; b.sy = .8; sfx.bigBoom(); if (g.state === 'dying') return; }
      if (b.t > dur) { b.step = 2; b.t = 0; const n = b.mini ? 3 : b.phase === 2 ? 7 : 5; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * .32, v = 430 * speedK; bossShot(b.x, mouthY, Math.cos(a) * v, Math.sin(a) * v, b, 640); } g.shake = 9; sfx.spit(); b.sy = 1.16; }
    } else if (b.t > .35) { b.open = 0; bossSet('idle'); }
    return;
  }
  if (s === 'spiral') {
    // 회전 탄막(망자의 종): 몸이 부풀며 예고 → 2~3갈래 탄이 돌면서 퍼진다. 갈래 사이로 돌아 들어가면 피한다
    const cx = b.x, cy = b.y - hh * .5;
    if (b.step === 0) {
      b.open = 1; b.sy = 1 + Math.min(.12, b.t * .3); b.sx = b.sy;
      if (!b.marked) { b.marked = true; g.fx.push({ type: 'mark', x: cx, y: cy, r: 34, col: b.def.col[2], t: 0, life: .55 / speedK }); }
      if (b.t > .55 / speedK) { b.step = 1; b.t = 0; b.marked = false; b.spA = Math.random() * 6.28; b.spDir = Math.random() < .5 ? -1 : 1; b.shotT = 0; }
    } else {
      const arms = b.mini ? 2 : b.phase === 2 ? 3 : 2; b.spA += b.spDir * 2.3 * dt; b.shotT -= dt;
      if (b.shotT <= 0) { b.shotT = .1 / Math.min(1.2, speedK); for (let i = 0; i < arms; i++) { const a = b.spA + i / arms * 6.283, v = 150 * speedK; bossShot(cx, cy, Math.cos(a) * v, Math.sin(a) * v, b); } if (sfx.limit('spz', 280)) sfx.spit(); }   /* v110 0.1초마다 이어지던 뱉는 소리 → 0.28초마다 */
      if (b.t > (b.mini ? 1.5 : 2.3)) { b.open = 0; bossSet('idle'); }
    }
    return;
  }
  if (s === 'toll') {
    // 종소리(망자의 종): 고리 탄이 3번 울려 퍼진다. 고리마다 틈이 하나 있고, 틈은 울릴 때마다 옆으로 옮겨 간다
    const cx = b.x, cy = b.y - hh * .5;
    if (b.step === 0) { b.open = 1; b.n = b.mini ? 2 : 3; b.k = 0; b.step = 1; b.t = .1; b.gap0 = Math.atan2(p.y - cy, p.x - cx); b.gapD = Math.random() < .5 ? -.75 : .75; sfx.rumble(); g.fx.push({ type: 'mark', x: cx, y: cy, r: 40, col: b.def.col[1], t: 0, life: .5 / speedK }); }
    else if (b.t > .58 / speedK) {
      b.t = 0; const n = b.mini ? 12 : 18, gap = b.gap0 + b.k * b.gapD, v = 135 * speedK;
      // 틈 = 주인공 쪽 방향에서 시작해 울릴 때마다 옮겨 가는 3칸
      for (let i = 0; i < n; i++) { if (i < 3) continue; const a = gap + (i - 1) / n * 6.283; bossShot(cx, cy, Math.cos(a) * v, Math.sin(a) * v, b); }
      g.fx.push({ type: 'ring', x: cx, y: cy, r: 90, col: b.def.col[1], t: 0, life: .3 }); b.sy = .86; b.sx = 1.14; g.shake = 6; sfx.spit();
      if (++b.k >= b.n) { b.open = 0; bossSet('idle'); }
    }
    return;
  }
  if (s === 'geyser') {
    // 박동(티탄의 심장): 심장이 뛸 때마다 바닥 기둥 몇 줄이 붉게 예고되고 → 용암이 솟는다. 줄은 박동마다 엇갈린다
    const H = Math.max(b.mini ? 150 : 215, floorY - topY + 40), beat = (b.phase === 2 ? .78 : .95) / speedK, warnT = .6 / speedK;
    if (b.step === 0) { b.n = b.mini ? 2 : b.phase === 2 ? 4 : 3; b.k = 0; b.step = 1; b.t = beat; b.open = 1; b.par = Math.random() < .5 ? 1 : 0; }
    else if (b.step === 1 && b.t >= beat) {
      b.t = 0; b.step = 2; b.fired = false; const par = (b.k + b.par) % 2; b.cols = [];
      for (let c = 1; c < COLS - 1; c++) if (c % 2 === par) b.cols.push(c);
      for (const c of b.cols) g.fx.push({ type: 'warn', x0: c * TILE + 2, x1: (c + 1) * TILE - 2, y0: floorY - H, y1: floorY, x: 0, y: 0, t: 0, life: warnT });
      b.sx = 1.14; b.sy = 1.12; b.pop = 1; g.shake = Math.max(g.shake, 6); sfx.boom();
    } else if (b.step === 2) {
      if (b.t > warnT && !b.fired) { b.fired = true; for (const c of b.cols) g.fx.push({ type: 'beam', x0: c * TILE + 2, x1: (c + 1) * TILE - 2, y0: floorY - H, y1: floorY, x: 0, y: 0, t: 0, life: .32, col: '#ff8a3a' }); for (const c of b.cols) g.fx.push({ type: 'hit', x: (c + .5) * TILE, y: floorY - 8, r: 22, t: 0, life: .12, rot: 0 }); g.shake = Math.max(g.shake, 8); sfx.bigBoom(); }   // v89 M-29 바닥 섬광
      if (b.fired && b.t < warnT + .32 && p.inv <= 0 && p.y + p.h / 2 > floorY - H) { const pc = Math.floor(p.x / TILE); if (b.cols.includes(pc)) { hurt(p.x, Math.round(24 * DIFF.dmg(g.wave))); p.vy = -460; if (g.state === 'dying') return; } }
      if (b.t > warnT + .35) { if (++b.k >= b.n) { b.open = 0; bossSet('idle'); } else { b.step = 1; b.t = beat * .35; } }
    }
    return;
  }
  if (s === 'icicle') {
    // 고드름 비(얼어붙은 왕): 천장에서 떨어질 줄이 가늘게 예고 → 고드름이 떨어진다. 발판 밑에 숨으면 막힌다
    if (b.step === 0) { b.open = 1; b.vol = b.mini ? 1 : b.phase === 2 ? 2 : 1; b.step = 1; b.t = 0; b.sy = 1.12; sfx.rumble(); b.ice = null; }
    if (b.step === 1 && !b.ice) {
      const n = b.mini ? 4 : b.phase === 2 ? 8 : 6, xs = [];
      if (Math.random() < .7) xs.push(clamp(p.x, TILE + 14, WORLD_W - TILE - 14));   // 한 줄은 주인공 머리 위
      for (let k = 0; k < 400 && xs.length < n; k++) { const x = TILE + 14 + Math.random() * (WORLD_W - TILE * 2 - 28); if (xs.every(o => Math.abs(o - x) > 30)) xs.push(x); }
      while (xs.length < n) xs.push(TILE + 14 + Math.random() * (WORLD_W - TILE * 2 - 28));   // v32: 자리가 엉켜 못 채우면(약 1%) 간격 없이 채운다. 예전엔 가끔 한 줄이 빠졌다
      b.ice = xs; b.t = 0; for (const x of xs) g.fx.push({ type: 'warn', x0: x - 7, x1: x + 7, y0: g.cam, y1: floorY, x: 0, y: 0, t: 0, life: .75 / speedK });
    } else if (b.step === 1 && b.t > .75 / speedK) {
      // 천장(막힌 줄) 바로 아래에서 떨어진다
      for (const x of b.ice) { const c = Math.floor(x / TILE); let r = Math.max(0, Math.floor(g.cam / TILE)); while (r < g.floorRow && lvl.at(c, r)) r++; g.ebul.push({ x, y: r * TILE + 4, vx: 0, vy: 380 * speedK, g: 900, r: 7, dmg: Math.round(22 * DIFF.dmg(g.wave)), t: 0, col: '#bfeaff', shape: 'ice' }); }
      g.shake = Math.max(g.shake, 5); sfx.spit(); b.ice = null; b.t = 0;
      if (--b.vol <= 0) b.step = 2;
    } else if (b.step === 2 && b.t > .5) { b.open = 0; bossSet('idle'); }
    return;
  }
  if (s === 'spore') {
    // 포자(썩은 어머니): 떨어질 자리에 표식 → 포자가 포물선으로 날아가 터지고 독 장판이 남는다
    const n = b.mini ? 2 : b.phase === 2 ? 5 : 3, T_ = 1.05 / Math.min(1.2, speedK), G = 700;
    if (b.step === 0) {
      b.open = 1; b.sy = 1 + Math.min(.14, b.t * .4);
      if (b.t > .45 / speedK) {
        b.step = 1; b.t = 0; const x0 = b.x, y0 = b.y - hh * .7;
        for (let i = 0; i < n; i++) {
          const tx = clamp(p.x + (i - (n - 1) / 2) * 70 + (Math.random() - .5) * 24, TILE + 16, WORLD_W - TILE - 16), c = Math.floor(tx / TILE);
          let ty = floorY; for (let r = Math.max(0, Math.floor((p.y - 10) / TILE)); r <= g.floorRow; r++) { const t = lvl.at(c, r); if (t && t !== SPIKE) { ty = r * TILE; break; } }
          g.ebul.push({ x: x0, y: y0, vx: (tx - x0) / T_, vy: (ty - 4 - y0) / T_ - .5 * G * T_, g: G, r: 8, dmg: Math.round(20 * DIFF.dmg(g.wave)), t: 0, col: '#c8e060', pool: 'poison', poolW: b.mini ? 52 : 70, poolT: b.phase === 2 ? 4 : 3 });
          g.fx.push({ type: 'mark', x: tx, y: ty - 8, r: 22, col: '#ff5068', t: 0, life: T_ });
        }
        b.sy = .84; b.sx = 1.14; sfx.spit();
      }
    } else if (b.t > .5) { b.open = 0; bossSet('idle'); }
    return;
  }
  if (s === 'blink') {
    // 순간이동(첫 번째 어둠): 흐려져 사라짐 → 주인공 옆에 큰 보라 표식 → 그 자리에 나타나며 사방으로 탄이 터진다
    if (b.step === 0) {
      b.alpha = clamp(1 - b.t / .3, 0, 1);
      if (b.t > .3) {
        b.hidden = true; b.step = 1; b.t = 0; const side = p.x < WORLD_W / 2 ? 1 : -1;
        b.dest = { x: clamp(p.x + side * (b.w * .5 + 40), TILE + b.w * .42, WORLD_W - TILE - b.w * .42), y: b.mini ? floorY : clamp(p.y + hh * .55, topY + hh, floorY) };
        g.fx.push({ type: 'mark', x: b.dest.x, y: b.dest.y - hh * .5, r: b.w * .4, col: '#ff5068', t: 0, life: .75 / speedK }); sfx.rumble();
      }
    } else if (b.step === 1) {
      if (b.t > .75 / speedK) {
        b.x = b.dest.x; b.y = b.dest.y; b.hidden = false; b.alpha = 1; b.step = 2; b.t = 0; b.open = 1; b.sy = 1.2; b.sx = .86; g.shake = 10; sfx.boom();
        const n = b.mini ? 6 : b.phase === 2 ? 14 : 10, off = Math.random(); for (let i = 0; i < n; i++) { const a = off + i / n * 6.283, v = 165 * speedK; bossShot(b.x, b.y - hh * .5, Math.cos(a) * v, Math.sin(a) * v, b); }
        inkBurst(b.x, b.y - hh * .5, 40, [b.def.col[0], b.def.col[1]], false);
      }
    } else if (b.t > .45) { b.open = 0; bossSet('idle'); }
    return;
  }
  if (s === 'orbs' || s === 'dark') {
    // 유도 구슬: 잠깐 빛나다가 천천히 따라오는 구슬을 쏜다(도는 힘이 약해 옆으로 비키면 빗나간다). 어둠: 화면이 어두워지고 구슬이 나온다
    if (b.step === 0) { b.open = 1; if (s === 'dark') { g.darkT = 5.5; sfx.roar(); cueText(WORLD_W / 2, g.cam + view.worldH * .3, '어둠이 내린다', '#d8b8ff', true); } b.step = 1; b.t = 0; g.fx.push({ type: 'mark', x: b.x, y: b.y - hh * .55, r: 30, col: b.def.col[2], t: 0, life: .45 / speedK }); }
    else if (b.step === 1 && b.t > .45 / speedK) {
      const n = b.mini ? 2 : b.phase === 2 ? 4 : 3, base = Math.atan2(p.y - (b.y - hh * .55), p.x - b.x);
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .7, v = 125 * speedK; g.ebul.push({ x: b.x, y: b.y - hh * .55, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, dmg: Math.round(22 * DIFF.dmg(g.wave)), t: 0, col: b.def.col[1], ghost: true, home: 2.4 }); }
      sfx.spit(); b.step = 2; b.t = 0;
    } else if (b.step === 2 && b.t > .4) { b.open = 0; bossSet('idle'); }
    return;
  }
  if (s === 'floor') {
    // 바닥이 달아오른다: 발판으로 피해야 한다
    if (b.step === 0) { b.open = 1; g.fx.push({ type: 'warn', x0: TILE, x1: WORLD_W - TILE, y0: floorY - 26, y1: floorY, x: 0, y: 0, t: 0, life: .95 / speedK }); b.step = 1; b.t = 0; sfx.rumble(); }
    else if (b.step === 1) { if (b.t > .95 / speedK) { b.step = 2; b.t = 0; g.shake = 10; sfx.boom(); } }
    else if (b.step === 2) {
      if (Math.random() < .9) g.fx.push({ type: 'dot', x: TILE + Math.random() * (WORLD_W - TILE * 2), y: floorY - 2, vx: 0, vy: -120 - Math.random() * 180, t: 0, life: .5, r: 3.4, col: Math.random() < .5 ? '#ff9a50' : '#ffd27a', g: 100 });
      g.fx.push({ type: 'warn', x0: TILE, x1: WORLD_W - TILE, y0: floorY - 10, y1: floorY, x: 0, y: 0, t: 0, life: .02 });
      if (p.onGround && Math.abs(p.y + p.h / 2 - floorY) < 6 && p.inv <= 0) { hurt(p.x + (Math.random() - .5) * 20, Math.round(20 * DIFF.dmg(g.wave))); p.vy = -480; if (g.state === 'dying') return; }
      if (b.t > (b.mini ? 1.2 : 2)) { b.open = 0; bossSet('idle'); }
    }
    return;
  }
  bossSet('idle');
}
/* v98 흐름서 M-43 중간 보스의 한 번짜리(보스 '이어치기'의 작은 판): 작은 심연의 입 = 땅에서 한 번 물어 올랐다가 그 자리로 떨어짐, 작은 망자의 종 = 하늘에서 한 번 내려찍음 → 짧게 지친다. 예고 띠 · 지침 표시는 보스와 같은 그림, 크기는 몸 폭만큼(보스의 절반) */
function miniMiss(b) { const p = game.p; if (!b.bit && !CUE_OLD) { dodgeCue(b.x, true); return; } if (!b.bit) { popup(p.x, p.y - 40, '피했다!', '#ffe27a', true, null, 54); if (DMG_LOOK) game.popups[game.popups.length - 1].look = 'm'; } }   // 헛문 그 순간 · 헛찍은 그 순간에 바로 알린다
function miniFuryTick(b, dt, hh) {
  const g = game, p = g.p, M = FURY.mini, bite = b.def.fury === 'bite', half = b.w * .42, floorY = b.floorY, off = 8;
  const over = () => Math.abs(p.x - b.x) < half + p.w / 2 + 4, shove = () => { if (over()) moveX(p, (p.x < b.x && b.x - half - p.w > TILE || b.x + half + p.w > WORLD_W - TILE ? -1 : 1) * (bite ? 260 : 460) * dt); };
  if (b.step === 0) {   // ① 사라진다(입 = 땅속, 종 = 하늘)
    if (!b.k0) { b.k0 = 1; b.bit = 0; b.up = false; b.air = false; b.vx = 0; sfx.rumble(); g.shake = Math.max(g.shake, 4); b.sy = 1.18; b.sx = .88; }
    if (bite && b.t > .1 && Math.random() < .6) puff(b.x + (Math.random() - .5) * b.w, floorY - 3, 1, 6, 8);   // 채점: 가라앉은 뒤 띠가 뜰 때까지 화면이 비던 것 → 땅이 울리는 먼지
    b.open = 1; if (bite) b.y = approachSnap(b.y, floorY + hh + 12, 9, dt); else b.y -= 1100 * Math.min(1, b.t / .3) * dt;
    if (b.t > .4 && (bite || b.y < g.cam - off || b.t > 1.5)) {   // ② 예고 띠: 주인공이 선 줄. 뜬 뒤로 안 움직인다
      b.step = 1; b.t = 0; b.x = clamp(p.x, TILE + half, WORLD_W - TILE - half); b.y = bite ? floorY + hh + 12 : g.cam - off; b.wT = g.firstRun ? FURY.firstWarn : M.warn;
      const D = floorY - (g.cam - off), fall = bite ? 0 : (Math.sqrt(M.slamV * M.slamV + 2 * M.slamG * D) - M.slamV) / M.slamG;   // 종은 띠가 바닥에 닿을 때까지 켜져 있다(채점: 띠가 먼저 꺼져 '끝났다'로 읽힘)
      bossWarn(b, b.x - half, b.x + half, bite ? floorY + hh * .3 - M.jump * M.jump / (2 * M.grav) - hh : g.cam - off, floorY, b.wT + fall, bite); sfx.rumble();
    }
  } else if (b.step === 1) {
    if (Math.random() < .35) puff(b.x + (Math.random() - .5) * b.w * .8, floorY - 3, 1, 5, 6);
    if (bite && b.t > b.wT - M.peek) { if (!b.peek) { b.peek = true; sfx.rumble(); } b.open = 1; b.y = approachSnap(b.y, floorY + hh * .3, 16, dt); b.sy = 1 + Math.sin(b.t * 70) * .05; b.sx = 1 - Math.sin(b.t * 70) * .04; }   // 물기 직전 벌린 입이 땅 위로 먼저 나온다(아직 안 닿음)
    if (b.t > b.wT) { b.peek = false; b.bitten = b.dodged = false; b.step = 2; b.t = 0; b.up = bite; b.vy = bite ? -M.jump : M.slamV; b.open = 1; b.sy = 1.26; b.sx = .84; sfx.boom(); g.shake = Math.max(g.shake, 5); if (bite) { puff(b.x, floorY - 4, 4, 16, 9); chunks(b.x, floorY - 6, 8, [g.biome.bits, b.def.col[0], '#ffffff'], 300, 4); } }
  } else if (b.step === 2) {   // ③ 띠 그대로 문다 · 찍는다
    if (!bite) b.vy += M.slamG * dt;   // 갈수록 빨라지는 낙하(무게)
    if (b.bit && !b.up) shove();   // 물린 사람 위로 다시 떨어져 덮지 않게 내려오는 동안 밀어낸다
    if (bite) { b.vy += M.grav * dt; if (b.up && !b.bitten && b.y < floorY - M.biteAt) { b.bitten = true; b.open = 0; b.snap = .16; sfx.land(); if (!over()) { b.dodged = true; miniMiss(b); }   // 이미 비켜 선 사람만: 이때부터 이 공격에는 안 다친다(글이 뜬 뒤에 물리지 않게)
      chunks(b.x, b.y - hh * .45, 6, ['#ffffff', b.def.col[1]], 220, 3); } if (b.vy >= 0) b.up = false; }   // 주인공 키 높이에서 '덥석' 다물고, 다문 채 솟았다가 떨어진다(피하면 바로 옆에서 헛입질)
    if (b.snap > 0) { b.snap -= dt; b.sy = .84; b.sx = 1.18; } else {   // '덥석' 다문 순간 납작
    b.sy = b.up || !bite ? 1.16 : 1; b.sx = b.up || !bite ? .9 : 1; }
    b.y += b.vy * dt;
    if (b.y >= floorY && b.vy > 0) {   // ④ 바닥 ⑥ 지침
      b.y = floorY; b.vy = 0; b.sy = .74; b.sx = 1.24; g.shake = Math.max(g.shake, 8); vibrate(12); b.step = 3; b.t = 0; b.miss = !b.bit; b.rest = b.miss ? M.rest : M.restHit; b.landed = bite && b.miss; b.open = b.miss ? 1 : 0; if (!b.dodged && bite && b.miss) miniMiss(b); b.hn0 = g.hurtN || 0; b.told = bite;   // 피한 보람: 맞히지 못하면 오래 지치고, 물었으면 금방 일어난다
        // 종은 충격파가 떠난 뒤에 '지금 밟아'(채점: '피해라'와 '다가가라'가 겹쳤다)
      if (bite) { sfx.boom(); puff(b.x, floorY - 3, 5, 16, 9); } else { sfx.boom(); shockwave(b.x, floorY, b, .25, .55); }
    }
  } else {
    if (b.miss && b.t > .4 && b.told) b.landed = true;   // v99 종은 충격파가 나를 지나간 뒤에('피했다!'와 같이) — 오는 중에 '지금 밟아'가 켜지던 것
    if (b.miss && !b.told) {   // 종: 충격파까지 피해야 '피했다!'. 충격파에 맞았으면 맞은 것으로 친다(금방 일어남)
      if ((g.hurtN || 0) > b.hn0) { b.told = true; b.miss = b.landed = false; b.rest = Math.min(b.rest, Math.max(.25, M.restHit - b.t)); }
      else if (!g.fx.some(f => f.wave && f.t < f.life && (f.wait > 0 || (p.x - f.x) * Math.sign(f.vx) > -20))) { b.told = true; miniMiss(b); }
    }
    const on = over() && p.y + p.h / 2 > floorY - 14; if (on && b.t < .5) shove();   // 물려서 제자리에 떨어진 사람은 몸 밖으로 밀어낸다(겹쳐 서 있다가 또 맞던 것)
    b.rest -= dt; b.y = floorY; b.open = b.miss ? 1 : 0; const sh = b.rest < .3 ? Math.sin(b.t * 60) * .05 : 0;
    if (b.miss) { b.sy = .77 + Math.sin(b.t * 6) * .07 + sh; b.sx = 1.16 - Math.sin(b.t * 6) * .05 - sh; } else { b.sy = .93 + Math.sin(b.t * 19) * .13; b.sx = 1.06 - Math.sin(b.t * 19) * .09; }   // 헛물었으면 입을 벌리고 납작하게 헐떡임, 물었으면 입을 다물고 우물우물('지금 밟아' 표시도 없음)
    if (b.rest <= 0) { b.landed = false; b.open = 0; b.k0 = 0; b.up = false; b.sy = 1.16; b.sx = .88; bossSet('idle'); b.rest = 0; b.roamT = .7; b.roamX = b.x; b.roamY = floorY - 40; b.vx = 0;   /* 일어나자마자 옆 사람을 덮치지 않게 한 박자 */ if (on) p.inv = Math.max(p.inv, .6); }
  }
}
function shockwave(x, floorY, b, wait = 0, size = 1) {   // v97 wait = 보스 옆에서 이만큼 뭉쳐 있다가 달린다(바로 옆에 비켜 선 사람도 보고 뛸 틈)
  // 양쪽으로 달려가는 충격파: 뛰어서 피한다
  const g = game;
  for (const dir of [-1, 1]) g.fx.push({ type: 'wave', x: x + dir * b.w * .4, y: floorY, vx: dir * 420, t: 0, life: 1.4 + wait, col: b.def.col[2], wave: true, wait });
  for (let i = 0; i < 8; i++) puff(x + (i - 4) * 18, floorY - 3, 1, 8, 9);
  g.fx.push({ type: 'hit', x, y: floorY - 6, r: 46 * size, t: 0, life: .14, rot: 0 }, { type: 'ring', x, y: floorY - 4, r: 110 * size, col: 'rgba(255,236,200,.95)', t: 0, life: .3 });   // v89 M-29 바닥 섬광 + 고리 충격파 + 파편
  chunks(x, floorY - 6, 12, [b.def.col[2], '#ffffff', b.def.col[0]], 300, 4);
}
function tickWaves(dt) {
  const g = game, p = g.p;
  for (const f of g.fx) {
    if (f.wave) {
      if (f.wait > 0) { f.wait -= dt; continue; }
      f.x += f.vx * dt; if (f.x < TILE || f.x > WORLD_W - TILE) { f.t = f.life; continue; }
      if (p.onGround && Math.abs(p.x - f.x) < 18 && Math.abs(p.y + p.h / 2 - f.y) < 8 && p.inv <= 0) { refill(p); hurt(f.x, Math.round(20 * DIFF.dmg(g.wave))); p.vy = -380; if (g.state === 'dying') return; }
    }
    if (f.type === 'delay' && !f.done && f.t >= f.life - .02) { f.done = true; explode(f.x, f.y, f.boom, { tiles: false, dmg: Math.round(atkNow() * CARD_K.corpse * famMul('elem')), ink: '#6a2a9a', cols: ['#b070e0', '#3a1a5a', '#fff'] }); }
  }
}
