'use strict';
/* v103(2026-12-28 오너 '튜토리얼 완성도가 너무 떨어지고 강조가 누를 곳과 안 맞는다. 궁수의 전설 · 랜덤다이스 · 운빨존많겜을 기준으로') 첫 낙하를 처음부터 다시 만듦.
   원칙: ① 멈추고 읽는 카드 0장 — 손이 먼저 움직여 보이고, 그 자리를 직접 눌러야 시간이 풀린다 ② 어둡게 덮은 뒤 밝힌 구멍 = 게임이 실제로 읽는 조작(ui.stickHome · ui.btn)과 같은 값 · 같은 캔버스
   ③ 글은 한 걸음에 8자 안 ④ 한 번에 하나 ⑤ 틀려도 안 죽고 바로 다시 ⑥ 1분 안에 '연속 밟기 → 신성 폭주'와 '보스가 지친 순간 밟기'까지 맛본다.
   걸음: 떨어져 착지 → 밀어서 이동(파편 2) → 눌러서 점프(파편 1, 머리 위) → 착지 충격으로 발밑이 무너짐 → 공중에서 쏘아 바닥 부수기 → 땅에서 탄이 다시 참 → 연속 밟기 5번 = 신성 폭주 → 폭주로 휩쓸기 → 가시 괴물은 쏘기 → 작은 보스(피하기 → 지치면 밟기 2번) → 선물 카드 → 포탈(챕터 1, 고른 카드를 들고 감)
   그림: assets/ui/tut/hand.webp(손 6장) · marks.webp(표시 12개). 예전 튜토리얼 = 주소 ?tut=old (tutorial.js) */
const TUT_OLD = /[?&]tut=old(?:&|$)/.test(location.search);
loadImg('tut_hand', 'assets/ui/tut/hand.webp', true); loadImg('tut_marks', 'assets/ui/tut/marks.webp', true);
const TM = { down: 0, hop: 1, lr: 2, no: 3, yes: 4, boot: 5, shot: 6, star: 7, star0: 8, ring: 9, track: 10, gift: 11 }, TH_ = { hover: 0, press: 1, left: 2, right: 3, good: 4, palm: 5 };
/* 판 생김새(세로 줄). 가로 1~9칸이 길(가운데 = 5칸) */
const T2 = { a: 9, brk: [18, 19], re: 25, fun: 28, shaft: [31, 52], mon: [33.4, 36.4, 39.4, 42.4, 45.4], party: [55, 64], pf: 66, spikeF: 72, spike: 75.2, arena: 88, rows: 92, h: 96 };   // re = 땅에 닿아 탄을 채우는 바닥(한 번 뛰고 쏘면 뚫린다)
const BO_HP = 2;   // 작은 보스 = 두 번 밟기
const T2_STEPS = ['move', 'jump', 'drop', 'shoot', 'reload', 'stomp', 'high', 'spike', 'boss', 'gift', 'portal'];
if (!TUT_OLD) {
  const X = c => (c + .5) * TILE, Yf = r => r * TILE;   // 칸 가운데 · 줄 윗면
  setupTutorial = function (opt) {
    const g = game, p = g.p, rows = T2.h; for (const k of ['tut_hand', 'tut_marks', 'fx2_btn_chev', 'fx2_spark']) { const l = imageLoads.get(IMG[k]); if (l) l.start(); }
    lvl.rows = rows; g.floorRow = T2.arena; lvl.grid = new Uint8Array(rows * COLS); lvl.hp = new Float32Array(rows * COLS);
    const fill = (r0, r1, c0, c1, t = HARD) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { lvl.set(c, r, t); if (t === BREAK) lvl.hp[r * COLS + c] = 1; } };
    fill(0, rows - 1, 0, 0); fill(0, rows - 1, COLS - 1, COLS - 1); fill(T2.arena, rows - 1, 0, COLS - 1);
    fill(T2.a, T2.a, 1, 9);                                         // 첫 바닥: 파편 셋을 모으면 가운데가 무너진다
    fill(T2.brk[0], T2.brk[1], 1, 9, BREAK);                        // 쏘아서 뚫는 바닥
    fill(T2.re, T2.re, 1, 9); for (let i = 0; i < 3; i++) { fill(T2.fun + i, T2.fun + i, 1, 1 + i); fill(T2.fun + i, T2.fun + i, 9 - i, 9); }   // 깔때기: 어디로 떨어져도 가운데 통로로
    fill(T2.shaft[0], T2.shaft[1], 1, 3); fill(T2.shaft[0], T2.shaft[1], 7, 9); fill(T2.shaft[1] + 1, T2.shaft[1] + 1, 1, 9);   // 통로 바닥: 신성 폭주가 켜지면 무너진다
    fill(T2.pf, T2.pf, 1, 9);                                       // 휩쓸기 바닥
    fill(T2.spikeF, T2.spikeF + 1, 1, 6); fill(T2.spikeF, T2.spikeF + 1, 9, 9);   // 오른쪽 7~8칸이 통로
    fill(T2.spikeF + 2, T2.spike + 1.8 | 0, 1, 6); fill(T2.spikeF + 2, T2.spike + 1.8 | 0, 9, 9);
    g.levelH = (T2.arena + 4) * TILE;   /* 바닥을 화면 아래 3분의 1 위에 두어 단추가 싸움터를 안 가리게 */ for (const k of ['enemies', 'jars', 'shards', 'decor', 'doors', 'ebul', 'decals', 'bullets', 'haz', 'later']) g[k] = [];
    g.isBossWave = false; g.rest = null; g.room = null; g.arenaTop = 1; g.tut = true; g.state = 'play'; g.banner = null; g.descT = 0; g.cine = 0; g.hintT = 0; g.portal = null; g.combo = 0; g.cues = [];
    p.x = X(5); p.y = -60; p.vx = 0; p.vy = 420; p.onGround = false; p.inv = 0; p.combo = 0; refill(p); g.cam = 0; g.fade = 1; g.fadeOut = -1; g.whiteout = 0;
    const T = g.tutS = { v2: true, opt, t: 0, step: -1, st: 0, scale: 1, stomps: 0, i: 0, kills: 0, pips: 0, touch: 0, card: null, boss: null, items: [], done: [], say: '', sayT: 9, good: 9, dim: 0, lastX: p.x };
    T.items = [{ x: X(1) + 10, y: Yf(T2.a) - 24, k: 0 }, { x: X(9) - 10, y: Yf(T2.a) - 24, k: 0 }, { x: X(5), y: Yf(T2.a) - 122, k: 1, off: true }];
    if (typeof UI !== 'undefined') UI.enterGame(); $('pause').style.visibility = 'hidden'; tutSkipBtn(true);
    Guide.stop && Guide.stop();
  };
  const go = id => { const T = game.tutS, i = T2_STEPS.indexOf(id); if (T.step >= i) return; if (T.step >= 0) T.done.push(T2_STEPS[T.step]); T.step = i; T.i = i; T.st = 0; T.acted = false; T.touch = 0; tutSay(T2_WORD[id] || ''); };
  const good = () => { const g = game, T = g.tutS; T.good = 0; T.sayT = 9; sfx.reward(); vibrate(20); };
  const open = (r0, r1, c0, c1) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (lvl.at(c, r)) { lvl.set(c, r, EMPTY); inkBurst(X(c), Yf(r) + 20, 11, ['#8a86b8', '#3a3760'], false); } game.shake = Math.max(game.shake, 9); sfx.brk(); sfx.boom(); vibrate(30); };
  const mon = (kind, x, y, tag) => { const e = mkEnemy(kind, x, y, { baseX: x, baseY: y, ph: Math.random() * 6, still: true, shootT: 99, dir: 1, spd: 0 }); e.hp = e.maxHp = kind === 'urchin' ? 3 : 1; e.dmg = 1; e.sk = null; e.gem = 0; e.elite = false; e.tut = tag; e.hx = x; e.hy = y; game.enemies.push(e); return e; };
  const fillBrk = r => { for (let c = 1; c <= 9; c++) { lvl.set(c, r, BREAK); lvl.hp[r * COLS + c] = 1; } };   // 앞에서 쏜 탄이 미리 뚫지 않게, 다 채운 뒤에야 부서지는 돌이 된다
  const chain = () => T2.mon.forEach((r, i) => mon('eye', X(5) + (i % 2 ? 22 : -22), Yf(r), 'chain'));
  const foes = tag => game.enemies.filter(e => e.alive && e.tut === tag);
  const touching = () => input.stick.id !== null || input.keys.l || input.keys.r, pressing = () => input.jumpHeld || input.keys.j;
  const over = () => game.p.y - game.p.h / 2;

  tutTick = function (dt) {
    const g = game, p = g.p, T = g.tutS; if (!T || !T.v2) return false; const real = Math.min(.05, dt / Math.max(.02, T.scale)); T.t += real; T.st += real; T.sayT += real; T.good += real; if (T.sayQ && T.good >= .42) tutSay(T.sayQ);
    const S = T2_STEPS[T.step]; let want = 1; if (T.step < 1) input.jumpEdge = false;   // 단추는 아직 안 나왔다(배울 때 튀어나온다)
    for (const e of g.enemies) if (e.tut) { e.baseX = e.hx; e.baseY = e.hy; }   // 제자리에서 기다린다
    const pr = pressing(), tap = pr && !T.prWas; T.prWas = pr;   // 새로 누른 것만 센다(누르고 있던 손은 세지 않음)
    // 파편: 닿으면 먹는다
    for (const it of T.items) if (!it.got && !it.off && Math.hypot(p.x - it.x, p.y - it.y) < 34) { it.got = true; it.gt = 0; T.got = (T.got || 0) + 1; sfx.gem ? sfx.gem(T.got) : sfx.tap(); sparks(it.x, it.y, 10, '#ffd98a', 220, .4); g.fx.push({ type: 'ring', x: it.x, y: it.y, r: 40, col: 'rgba(255,226,120,.95)', t: 0, life: .3 }); }
    if (T.step < 0) { if (p.onGround) { g.shake = 12; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) puff(p.x + d * (14 + i * 20), p.y + p.h / 2 - 2, 1, 14 - i * 2, 14); sfx.boom(); vibrate(30); go('move'); } }
    else if (S === 'move') {   // 손이 좌우로 끄는 모습. 직접 밀어서 양쪽 파편을 먹는다
      if (Math.abs(p.x - T.lastX) > 1) T.touch += Math.abs(p.x - T.lastX); T.acted = T.touch > 26; if (T.items[0].got && T.items[1].got) { good(); T.items[2].off = false; T.items[2].x = clamp(p.x, X(1), X(9)); go('jump'); }
    } else if (S === 'jump') { T.acted = pressing() || !p.onGround; if (T.items[2].got) { good(); go('drop'); T.air = true; } }
    else if (S === 'drop') { if (T.air && p.onGround) { T.air = false; const c = clamp(Math.floor(p.x / TILE), 2, 8); T.hole = c; p.squash = .35; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) puff(p.x + d * (14 + i * 20), p.y + p.h / 2 - 2, 1, 14, 14); open(T2.a, T2.a, c - 1, c + 1); } if (p.y > Yf(T2.a + 1.4)) { good(); go('shoot'); } }
    else if (S === 'shoot') {   // 바닥에 닿기 전에 시간이 느려진다 → 단추를 누르면 풀린다
      if (tap && !p.onGround) { if (!T.acted) p.ammo = Math.min(p.ammo, 4); T.acted = true; } if (!T.acted && p.y > Yf(13.2)) want = .035; if (T.acted) want = 1;
      for (const r of T2.brk) if (!(T.brkOpen || (T.brkOpen = {}))[r]) for (let c = 1; c <= 9; c++) if (!lvl.at(c, r)) { T.brkOpen[r] = true; open(r, r, Math.max(1, c - 1), Math.min(9, c + 1)); break; }   // 칸 경계에 서 있으면 한 칸만 뚫려서는 못 떨어진다 → 옆 칸까지 같이 무너짐
      if (p.y > Yf(T2.brk[1] + 1.2)) { good(); go('reload'); p.ammo = 0; p.ammoFlash = .5; }
    } else if (S === 'reload') {   // 탄을 다 썼다 → 땅에 닿으면 단추 둘레 보석이 하나씩 차오른다 → 뛰고 쏘아 이 바닥도 뚫는다
      if (T.reT === undefined) { p.ammo = 0; if (p.onGround && p.y > Yf(T2.re - 2)) { T.reT = 0; T.reN = 0; tutSay('땅에서 장전!'); } }
      else if (T.reT < .75) { T.reT += real; want = .4; const n = Math.min(p.maxAmmo, Math.floor(T.reT / .6 * p.maxAmmo)); if (n > T.reN) { T.reN = n; sfx.gem ? sfx.gem(n) : sfx.tap(); } p.ammo = n; if (T.reT >= .75) { fillBrk(T2.re); refill(p); good(); tutSay('뛰고, 쏴!'); T.shotAir = false; } }
      else { if (tap && !p.onGround) T.acted = true; for (let c = 1; c <= 9 && !T.reOpen; c++) if (!lvl.at(c, T2.re)) { T.reOpen = true; open(T2.re, T2.re, Math.max(1, c - 1), Math.min(9, c + 1)); } }
      if (p.y > Yf(T2.re + 1.2)) { T.reOpen && good(); go('stomp'); chain(); }
    } else if (S === 'stomp') {   // 첫 괴물 위에서 느려져 '밟는 길'을 보여 준다. 누를 것은 없다(그냥 떨어지면 밟힌다)
      const c = foes('chain'), n = Math.min(5, p.combo || (p.high ? 5 : 0)); T.pips = Math.max(T.pips, n);
      { const f = c.filter(e => e.y > p.y).sort((a, q) => a.y - q.y)[0]; if (f && !touching() && f.y - p.y < 230) p.x += (f.x - p.x) * Math.min(1, real * (T.lift ? 9 : 5)); }   // 손을 안 대면 괴물 위로 살짝 끌린다(그냥 떨어지면 밟힌다)
      if (!T.stomps && c.length) { const f = c.sort((a, b) => a.y - b.y)[0], d = f.y - p.y; if (d < 150 && d > 26 && p.vy > 0) { T.slowed = (T.slowed || 0) + real; want = T.slowed < 1.7 ? .07 : 1; } }
      if (p.high) { good(); T.pips = 5; T.openAt = .7; go('high'); }
      else if (p.onGround && p.y > Yf(T2.shaft[1] - 1)) {   // 다 못 밟고 바닥에 닿음 → 바람이 다시 위로 띄우고 괴물이 다시 나온다
        T.wind = (T.wind || 0) + real; if (T.pips && !T.broke) { T.broke = 1; T.fall = { n: T.pips, t: 0, t0: T.t, x: p.x, y: p.y - 62 }; T.pips = 0; p.combo = 0; sfx.brk(); vibrate(25); }   /* 땅에 닿으면 이어 밟기가 끊긴다: 별이 깨져 떨어진다 */ if (T.wind > .6) { T.wind = 0; T.broke = 0; for (const e of c) e.alive = false; chain(); p.onGround = false; p.vy = -Math.sqrt(2 * 1500 * (p.y - Yf(T2.mon[0]) + 110)); p.spin = 1; T.lift = 1; sfx.flap(); g.fx.push({ type: 'pillar', x: p.x, y: p.y, w: 44, col: '#8fe6ff', t: 0, life: .5 }); feathers(p.x, p.y, 6, 160); }
      }
    } else if (S === 'high') {
      if (T.openAt !== undefined && T.st > T.openAt) { T.openAt = undefined; open(T2.shaft[1] + 1, T2.shaft[1] + 1, 4, 6); for (let i = 0; i < 9; i++) mon(i % 3 ? 'bat' : 'sac', X(1.2 + (i % 5) * 1.9), Yf(T2.party[0] + 1.6 + Math.floor(i / 5) * 3 + (i % 2) * 1.2), 'party'); }
      if (p.y > Yf(T2.shaft[1] + 2)) { p.highT = Math.max(p.highT || 0, 2.5); if (!foes('party').length || p.onGround && T.st > 3.4 || T.st > 7) { if (T.openAt2 === undefined) { T.openAt2 = T.st + .35; } } if (T.openAt2 !== undefined && T.st > T.openAt2 && lvl.at(7, T2.pf)) { open(T2.pf, T2.pf, 6, 8); for (const e of foes('party')) { e.alive = false; puff(e.x, e.y, 2, 8, 8); } { const u = mon('urchin', X(7.5), Yf(T2.spike), 'spike'); u.sc = 1.4; u.r *= 1.3; } } }
      if (p.y > Yf(T2.pf + 1.4)) { go('spike'); p.highT = Math.min(p.highT || 0, .01); }   // 폭주를 먼저 끝낸다(가시를 '폭주라서' 쐈다고 배우지 않게)
    } else if (S === 'spike') {   // 통로 안의 가시 괴물: 밟기 표시에 빨간 도장, 단추로 손
      const u = foes('spike')[0]; p.high = p.high && T.st < .1 ? p.high : p.high; if (u && p.x > X(6.4) && p.x < X(8.6) && u.y - p.y < 190 && u.y - p.y > 40 && !p.onGround && p.vy > 0) { if (tap) T.acted = true; if (!T.acted) { want = .035; T.spT = (T.spT || 0) + real; } }
      if (u && p.hurtT > .3 && u.y - p.y > 0 && Math.abs(p.x - u.x) < 50) { p.vy = -760; T.acted = false; }   // 밟았으면 튕겨 올라가 다시
      if (u && p.y > Yf(T2.spike + 1.7) && p.vy >= 0) {   // 벽에 붙어 닿지 않고 지나쳤다 → 바람이 두 번까지 다시 띄우고, 그래도면 그냥 보낸다(예전엔 괴물이 머리 위에 남아 다음 걸음이 영영 안 나왔다)
        T.spN = (T.spN || 0) + 1; if (T.spN <= 2) { T.acted = false; T.spT = 0; p.inv = Math.max(p.inv, 1.1); p.onGround = false; p.x = X(7.5); p.vy = -Math.sqrt(2 * 1500 * (p.y - Yf(T2.spikeF) + 90)); p.spin = 1; sfx.flap(); g.fx.push({ type: 'pillar', x: p.x, y: p.y, w: 44, col: '#8fe6ff', t: 0, life: .5 }); }
        else { u.alive = false; puff(u.x, u.y, 3, 12, 12); T.spikeOk = true; go('boss'); }
      }
      if (!u) { if (!T.spikeOk) { T.spikeOk = true; good(); } if (p.y > Yf(T2.spike + 1.5)) go('boss'); }
    } else if (S === 'boss') want = tutBoss(real, dt);
    else if (S === 'gift') { if (T.gift && !T.giftFull && T.st > .6) { T.giftFull = true; sfx.reward(); vibrate(20); } if (!T.asked && T.st > 1.5) { T.asked = true; tutGift(); } if (T.card && T.swarm === undefined && g.state === 'play') { T.swarm = T.st; T.card0 = T.t; for (let i = 0; i < 6; i++) { const e = mon(i % 2 ? 'bat' : 'sac', X(1.4 + i * 1.44), Yf(T2.arena) - 120 - (i % 3) * 44, 'swarm'); g.fx.push({ type: 'mark', x: e.x, y: e.y, r: 20, col: '#ffb45a', t: 0, life: .45 }); } }   /* 고른 카드를 바로 써 보게: 괴물이 스스로 다가오고 새 능력이 쉬지 않고 쓸어 버린다 */
      if (T.swarm !== undefined && !g.portal) { const q = T.st - T.swarm, st = g.petS, far = has('orbit') ? 34 : 74; p.inv = Math.max(p.inv, .05); for (const e of foes('swarm')) { const dx = p.x - e.hx, dy = p.y - 8 - e.hy, d = Math.hypot(dx, dy) || 1; if (d > far) { e.hx += dx / d * Math.min(d - far, 95 * dt); e.hy += dy / d * Math.min(d - far, 95 * dt); } } if (st && T.card !== 'none' && PETS[T.card]) { const P = PETS[T.card].every; if (!T.pet0) { T.pet0 = true; st.t[T.card] = P - .3; } else st.t[T.card] = Math.min(P, (st.t[T.card] || 0) + dt * (P / .45 - 1)); }
        if (!foes('swarm').length || q > 6) { for (const e of foes('swarm')) { e.alive = false; puff(e.x, e.y, 3, 10, 10); } g.portal = { x: p.x < X(5) ? X(7) : X(3), y: Yf(T2.arena) - 34, r: 34, k: 0, openT: .1 }; go('portal'); } } }
    T.lastX = p.x; T.scale = want < T.scale ? Math.max(want, T.scale - real * 6) : Math.min(want, T.scale + real * 5);
    if (g.enemies.length > 40) g.enemies = g.enemies.filter(e => e.alive);
    const po = g.portal; if (po && po.openT === undefined && g.state === 'play' && (po.suckT !== undefined || Math.hypot(p.x - po.x, p.y - po.y) < po.r * .8)) {
      if (po.suckT === undefined) { po.suckT = 0; sfx.door(); vibrate(15); } po.suckT += dt; const k = Math.min(1, po.suckT / .3); p.x += (po.x - p.x) * Math.min(1, dt * 16); p.y += (po.y + p.h * .3 - p.y) * Math.min(1, dt * 16); p.vx = p.vy = 0; p.suck = k; po.k = 1 + .28 * Math.sin(Math.PI * k);
      if (po.suckT >= .34) { p.suck = 0; exitTutorial(); } return true; }
    return false;
  };
  /* 작은 보스 맛보기: 솟음 → 기 모음(내 자리에 붉은 띠, 시간이 느려져 피하게) → 덮침 → 지침(별 · 화살표) → 밟기 두 번이면 펑 */
  const BO = { w: 104, hp: BO_HP };
  function tutBoss(real, dt) {
    const g = game, p = g.p, T = g.tutS, F = Yf(T2.arena); let b = T.boss, want = 1;
    if (!b) { if (p.onGround && p.y > F - 60) { b = T.boss = { def: BOSSES[0], x: p.x < X(5) ? X(7.4) : X(2.6), y: F, w: BO.w, floorY: F, state: 'rise', t: 0, hp: BO.hp, open: 0, sx: 1, sy: 1, rest: 0, landed: false, flash: 0, n: 0, mini: true, hh: 96 }; bossFaceImg(b, 'charge'); bossFaceImg(b, 'tired'); sfx.rumble(); g.bossCam = undefined; } return 1; }
    b.t += dt; b.flash = Math.max(0, b.flash - real); b.sx = approachSnap(b.sx, 1, 10, dt); b.sy = approachSnap(b.sy, 1, 10, dt); b.hh = b.w * .94; const dx = p.x - b.x, top = b.y - b.hh * .86, feet = p.y + p.h / 2, on = Math.abs(dx) < b.w * .44 + p.w * .4;
    if (b.state === 'rise') { b.up = Math.min(1, b.t / .7); g.shake = Math.max(g.shake, 6); if (Math.random() < .5) puff(b.x + (Math.random() - .5) * b.w, F - 3, 1, 8, 8); if (b.t > .9) { sfx.roar(); g.whiteout = .2; b.state = 'aim'; b.t = 0; b.tx = p.x; b.sy = 1.2; g.fx.push({ type: 'warn', x0: b.tx - 56, x1: b.tx + 56, y0: F - 200, y1: F, x: 0, y: 0, t: 0, life: 9, tut2: true }); T.touch = 0; T.dodge = false; T.dir = b.tx < X(5) ? 1 : -1; } }
    else if (b.state === 'aim') {   // 띠 밖으로 나가면 덮친다. 첫 번에는 나갈 때까지 거의 멈춰 기다린다
      b.atkT = g.t; const safe = Math.abs(p.x - b.tx) > 56 + p.w * .4; if (b.n === 0 && !safe) { b.t = Math.min(b.t, .3); want = touching() ? .8 : .05; } if (safe && !T.dodge) { T.dodge = true; if (!b.n) good(); }
      if (b.t > (b.n ? .8 : .45)) { b.state = 'leap'; b.t = 0; b.x0 = b.x; g.fx = g.fx.filter(f => !f.tut2); sfx.flap(); }
    } else if (b.state === 'leap') { const k = Math.min(1, b.t / .42); b.x = b.x0 + (b.tx - b.x0) * k; b.y = F - Math.sin(Math.PI * k) * 130; b.open = 1; if (k >= 1) { b.y = F; b.state = 'tired'; b.t = 0; b.rest = 9; b.landed = true; b.sy = .7; b.sx = 1.25; g.shake = 16; sfx.bigBoom(); vibrate(40); g.fx.push({ type: 'ring', x: b.x, y: F - 8, r: 90, col: '#fff', t: 0, life: .35 }); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) puff(b.x + d * (30 + i * 22), F - 4, 1, 14, 14); if (on && p.onGround) { hurt(b.x, 1); T.hp = Math.max(.3, (T.hp === undefined ? 1 : T.hp) - .22); T.hpT = T.t; p.vy = -420; p.vx = (dx < 0 ? -1 : 1) * 260; } T.touch = 0; } }
    else if (b.state === 'tired') {
      b.open = 1; b.rest = 9; if (!b.n && !p.onGround && Math.abs(dx) > b.w * .34 && !touching()) want = .22;   /* 뛰었으면 보스 쪽으로 밀 때까지 천천히 */ if (p.vy > 0 && on && feet > top - 4 && feet < b.y - 10) {   // 밟음
        p.vy = -560; refill(p); p.squash = -.3; p.spin = 1; b.hp--; b.n++; b.flash = .1; b.sy = .6; b.sx = 1.3; g.hitStop = 5 / 60; g.shake = 14; sfx.stomp(3); sfx.bossHit(); vibrate(30); dmgNum(b.x, top, 9, true); inkBurst(b.x, top + 20, 20, [b.def.col[0], b.def.col[1]], false); g.fx.push({ type: 'ring', x: b.x, y: top, r: 70, col: 'rgba(255,226,120,.95)', t: 0, life: .3 }); T.sayT = 9;
        if (b.hp <= 0) { b.state = 'dead'; b.t = 0; good(); } else { b.state = 'back'; b.t = 0; }
      } else for (const q of g.bullets) if (!q.dead && Math.abs(q.x - b.x) < b.w * .45 && q.y > top && q.y < b.y) { q.dead = true; b.flash = .05; g.fx.push({ type: 'hit', x: q.x, y: q.y, r: 14, t: 0, life: .1, rot: 0 }); sfx.hit(); }
    } else if (b.state === 'back') { b.rest = 0; b.landed = false; if (b.t > .7) { b.state = 'aim'; b.t = 0; b.tx = p.x; b.atkT = g.t; b.sy = 1.2; sfx.roar(); T.dodge = false; g.fx.push({ type: 'warn', x0: b.tx - 56, x1: b.tx + 56, y0: F - 200, y1: F, x: 0, y: 0, t: 0, life: .8, tut2: true }); } }
    else if (b.state === 'dead') { if (Math.floor(b.t * 9) !== Math.floor((b.t - dt) * 9)) { inkBurst(b.x + (Math.random() - .5) * b.w * .8, b.y - Math.random() * b.hh, 12, [b.def.col[0], b.def.col[1]], false); sfx.boom(); b.flash = .03; g.shake = 8; } b.sx = 1 + b.t * .25; if (b.t > .8) { T.boss.state = 'gone'; T.bossGone = true; g.whiteout = .8; g.shake = 22; sfx.bigBoom(); vibrate(80); inkBurst(b.x, b.y - b.hh * .5, 54, [b.def.col[0], b.def.col[1]], true); T.gift = { x: b.x, y: b.y - b.hh * .5, t: 0 }; go('gift'); } }
    return want;
  }
  /* 선물: 상자가 주인공 머리 위로 → 카드 세 장(진짜 카드 창). 고른 카드는 챕터 1 첫 판까지 들고 간다 */
  function tutGift() {
    const g = game, T = g.tutS; tutCardHand(); openCards(true, { title: '신의 선물', sub: '하나를 골라 봐!', filter: c => T2_CARDS.includes(c.id), after: () => { g.state = 'play'; input.clearAll(); input.blockUntil = performance.now() + 150; T.card = g.cardList[g.cardList.length - 1] || 'none'; good(); } });
  }
  exitTutorial = function () {
    const g = game, T = g.tutS, opt = (T && T.opt) || {}, card = T && T.card; g.tut = false; g.tutS = null; g.fx = g.fx.filter(f => !f.tut2); Guide.stop(); tutSkipBtn(false); $('pause').style.visibility = ''; $('mCard').className = 'modal';
    const f = Meta.s.ftue; if (f && f.stage < 1) { f.stage = 1; Meta.save(); } if (f) { (f.tips || (f.tips = {})).card = true; }
    if (opt.replay) { UI.backToLobby(); UI.toast('튜토리얼을 마쳤어요'); return; }
    startRun(Object.assign({}, opt, { chapter: 0, noIntro: false }), () => { const c = card && CARD_BY[card]; if (c && !game.cards.has(c.id)) { applyCard(c); later(.9, () => iconCue('c_' + c.icon, undefined, 0, { h: 46 })); } });
  };
}
/* 탄 칸을 단추 바깥에 크게(쏘기 · 장전을 배우는 동안만): 쏠 때마다 하나씩 꺼지고, 0이면 붉게 떨리고, 땅에 닿으면 하나씩 다시 찬다 */
function tutAmmo(s, p, T) {
  const S = T2_STEPS[T.step], on = S === 'shoot' && T.acted || S === 'reload' && !T.acted; T.amK = (T.amK || 0) + ((on ? 1 : 0) - (T.amK || 0)) * .25; if (T.amK < .03) return;
  const n = p.maxAmmo, b = ui.btn, R = b.r * (1.2 + .3 * T.amK), full = IMG.fx2_btn_gem_blue, emp = IMG.fx2_btn_gem_empty, red = IMG.fx2_btn_gem_red, dry = p.ammo <= 0 && !p.onGround, j = dry ? Math.sin(T.t * 46) * 4 * s : 0; if (!ok(full) || !ok(emp)) return;
  if (T.amN !== p.ammo) { T.amN = p.ammo; T.amT = T.t; }
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + Math.PI * 2 * (i + .5) / n, has_ = i < p.ammo, pop = i === p.ammo - 1 && S === 'reload' ? 1 + .6 * Math.max(0, 1 - (T.t - T.amT) * 7) : 1, d = b.r * .4 * pop, im = has_ ? full : dry && ok(red) && Math.sin(T.t * 20) > 0 ? red : emp; ctx.globalAlpha = T.amK; ctx.drawImage(im, b.x + Math.cos(a) * R - d / 2 + j, b.y + Math.sin(a) * R - d / 2, d, d); } ctx.globalAlpha = 1;
}
/* 카드 창(DOM) 위의 손: 다 펼쳐진 뒤 가운데 카드를 눌러 보인다. 누를 곳 = 카드 단추 자체(그 자리의 실제 사각형을 매 프레임 읽는다) */
function tutCardHand() {
  let h = document.getElementById('tutHand'); if (!h) { h = document.createElement('i'); h.id = 'tutHand'; $('stage').append(h); }
  const st = $('stage'), tick = () => { if (game.state !== 'card' || !game.tut) { if (game.state !== 'card' && !tick.wait) { h.remove(); return; } } else tick.wait = 0; if (tick.wait) tick.wait--; const ci = Math.floor(performance.now() / 860) % 3, c = $('cards').children[ci] || $('cards').children[1], on = modal.ready && !modal.picked && c; h.style.display = on ? 'block' : 'none'; if (on) { const S = st.getBoundingClientRect(), r = c.getBoundingClientRect(), dn = performance.now() % 860 > 400; h.style.left = r.left - S.left + r.width * .5 + (dn ? 0 : 8) + 'px'; h.style.top = r.top - S.top + r.height * .88 + (dn ? 0 : 8) + 'px'; h.style.backgroundPositionX = (dn ? 20 : 0) + '%'; } requestAnimationFrame(tick); }; tick.wait = 30; requestAnimationFrame(tick);
}
const T2_CARDS = ['pet_fire', 'orbit', 'pet_laser'];   // 고른 순간 몸 옆에서 저절로 싸우는 셋(효과가 바로 보이는 것만)
const T2_WORD = { move: '밀어서 이동', jump: '눌러서 점프', drop: '', shoot: '공중에서 탭!', reload: '', stomp: '밟아!', high: '', spike: '가시는 쏴!', boss: '', gift: '', portal: '' };
function tutSay(w) { const T = game.tutS; if (!T) return; if (w && T.good < .42) { T.sayQ = w; T.say = ''; T.sayT = 99; return; }   /* 앞 걸음의 ✓가 사라진 뒤에 */ T.sayQ = null; T.say = w; T.sayT = w ? 0 : 99; }
function tutSkipBtn(on) {
  let b = document.getElementById('tutSkip'); if (on && !b) { b = document.createElement('button'); b.id = 'tutSkip'; b.type = 'button'; b.className = 'oL'; b.textContent = '건너뛰기'; b.onclick = () => { if (!game.tut || !game.tutS || !game.tutS.v2) return; sfx.tap(); $('mPause').classList.remove('on'); if (game.state === 'pause') game.state = 'play'; if (game.state === 'card') { clearCardTimers(); game.state = 'play'; } exitTutorial(); }; $('stage').append(b); } if (b) b.style.display = on ? '' : 'none';
}
/* ───── 그리기: 게임과 같은 캔버스 · 같은 좌표(ui.* · wx/wy)라 어느 폰에서도 어긋날 수 없다 ───── */
const tutCell = (im, i, x, y, z, rot = 0, flip = false, al = 1) => { if (!ok(im)) return; const c = im.naturalHeight, a0 = ctx.globalAlpha; ctx.save(); ctx.globalAlpha = a0 * al; ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, i * c, 0, c, c, -z / 2, -z / 2, z, z); ctx.restore(); };
const tutMark = (n, x, y, z, rot, al) => tutCell(IMG.tut_marks, TM[n], x, y, z, rot, false, al);
/* 손: 손가락 끝이 (x, y)에 닿는다. 손 그림 칸 안에서 끝의 자리 = HAND_TIP(칸 폭의 몫) */
const HAND_TIP = [[.107, .085], [.107, .09], [.1, .095], [.102, .092], [.155, .278], [.142, .142]];
function tutHand(kind, x, y, z, al = 1) { const i = TH_[kind], t = HAND_TIP[i]; tutCell(IMG.tut_hand, i, x + z * (.5 - t[0]), y + z * (.5 - t[1]), z, 0, false, al); }
/* 어둡게 + 밝은 구멍들. holes = [{x, y, w, h, r}] */
function tutDim(a, holes) { if (a <= .01) return; ctx.save(); ctx.fillStyle = `rgba(8,5,20,${a})`; ctx.beginPath(); ctx.rect(0, 0, view.W, view.H); for (const q of holes) { const x = q.x - q.w / 2, y = q.y - q.h / 2, r = Math.min(q.r, q.w / 2, q.h / 2); ctx.moveTo(x + r, y); ctx.lineTo(x + q.w - r, y); ctx.arcTo(x + q.w, y, x + q.w, y + r, r); ctx.lineTo(x + q.w, y + q.h - r); ctx.arcTo(x + q.w, y + q.h, x + q.w - r, y + q.h, r); ctx.lineTo(x + r, y + q.h); ctx.arcTo(x, y + q.h, x, y + q.h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); } ctx.fill('evenodd'); ctx.restore(); }
/* 지금 밝혀야 할 곳(캔버스 px). 시험(qa_v103_tut)이 이 값을 실제로 눌러 게임이 반응하는지 본다 */
function tutFocus() {
  const g = game, T = g.tutS; if (!T || !T.v2 || g.state !== 'play') return null; const S = T2_STEPS[T.step], b = ui.btn, h = ui.stickHome, stick = { kind: 'stick', x: h.x, y: h.y, w: Math.min((ui.baseR + ui.travel * .9) * 2, (h.x - 3) * 2), h: ui.baseR * 1.7, r: ui.baseR * .85 }, btn = { kind: 'btn', x: b.x, y: b.y, w: b.r * 2.16, h: b.r * 2.16, r: b.r * 1.1 };
  if (S === 'move' && !T.acted) return stick; if (S === 'jump' && !T.acted && T.st > .25) return btn; if (S === 'shoot' && !T.acted && T.scale < .5) return btn; if (S === 'reload' && T.reT !== undefined && !T.acted) return T.reT < .75 ? { ...btn, hand: false } : btn; if (S === 'spike' && !T.acted && T.scale < .5) return btn;
  if (S === 'boss' && T.boss && T.boss.state === 'aim' && T.boss.n === 0 && !T.dodge && T.scale < .6) return { ...stick, dir: T.dir }; if (S === 'boss' && T.boss && T.boss.state === 'tired' && T.boss.n === 0 && T.boss.t > .5) { const d = T.boss.x - g.p.x; if (g.p.onGround && Math.abs(d) < 150) return { ...btn, next: { ...stick, dir: Math.sign(d) } }; if (Math.abs(d) > T.boss.w * .34) return { ...stick, dir: Math.sign(d) }; } return null;
}
/* 발에서 (x1, y1)까지 점이 흘러가는 길(그린 작은 고리). arc = 위로 볼록한 높이 */
function tutPath(x0, y0, x1, y1, arc, big = 1) { const s = view.s, T = game.tutS, n = 7; for (let i = 0; i < n; i++) { const k = (i + (T.t * 1.8) % 1) / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * arc; tutMark('ring', wx(x), wy(y), (9 + 7 * k) * s * big, 0, Math.min(1, k * 4, (1 - k) * 5)); } }
/* 판 위(괴물 · 길에 붙는 표시) */
function drawTutWorld() {
  const g = game, T = g.tutS; if (!T || !T.v2 || !ok(IMG.tut_marks)) return; const s = view.s, p = g.p, S = T2_STEPS[T.step], bob = Math.sin(g.t * 6) * 5 * s, b = T.boss;
  const rose = IMG.o_rose; for (const it of T.items) { if (it.off || it.got && it.k !== 2 && (it.gt = (it.gt || 0) + 1 / 60) > .02) continue; const x = wx(it.x), y = wy(it.y) + Math.sin(g.t * 4 + it.x) * 4 * s, z = 40 * s; if (ok(rose)) ctx.drawImage(rose, x - z * .36, y - z / 2, z * .72, z * rose.naturalHeight / rose.naturalWidth * .72); const sp = IMG.fx2_spark; if (ok(sp)) { const cs = sp.naturalHeight, D = (16 + 8 * Math.sin(g.t * 7 + it.x)) * s; ctx.drawImage(sp, 0, 0, cs, cs, x + 10 * s - D / 2, y - 14 * s - D / 2, D, D); } }
  if (S === 'jump') tutMark('down', wx(T.items[2].x), wy(T.items[2].y) + 46 * s + bob, 40 * s, Math.PI, .9);
  if (S === 'drop' && T.hole) tutMark('down', wx((T.hole + .5) * TILE), wy(T2.a * TILE) - 34 * s + bob, 60 * s);
  if (S === 'high' && T.openAt2 !== undefined && !lvl.at(7, T2.pf)) tutMark('down', wx(7.5 * TILE), wy(T2.pf * TILE) - 34 * s + bob, 60 * s);
  if (S === 'spike') { const u = g.enemies.find(e => e.alive && e.tut === 'spike'); if (u && p.onGround) tutMark('down', wx(8 * TILE), wy(T2.spikeF * TILE) - 34 * s + bob, 60 * s); if (u) { const k = T.scale < .5 ? 1.08 + .06 * Math.sin(T.t * 9) : 1, bx = wx(u.x) - 52 * s, by = wy(u.y) - 34 * s; if (T.acted || (T.spT || 0) > .8) { tutMark('shot', wx(u.x), wy(u.y) - (66 - 16 * ((T.t * 2) % 1)) * s, 46 * s * k); } else { tutMark('boot', bx, by, 34 * s * k, 0, .95); tutMark('no', bx, by, 44 * s * k); } } }
  if (S === 'stomp' && !T.stomps) { const c = g.enemies.filter(e => e.alive && e.tut === 'chain').sort((a, q) => a.y - q.y)[0]; if (c) { tutPath(p.x, p.y + p.h / 2, c.x, c.y - 26, 0); const k = Math.abs(Math.sin(T.t * 5)), near = clamp((c.y - 40 - p.y - p.h / 2) / 30, 0, 1); if (near > .02) tutMark('boot', wx(c.x), wy(c.y) - (40 + 12 * k) * s, 46 * s, 0, near); } }
  if (T.fall && T.fall.t < .8) { const q = T.fall; q.t = T.t - q.t0; for (let n = 0; n < q.n; n++) tutMark('star', wx(q.x) + ((n - 2) * 25 + (n - 2) * 26 * q.t) * s, wy(q.y) + (-70 * q.t + 330 * q.t * q.t) * s, 27 * s * (1 - q.t * .5), (n % 2 ? 6 : -6) * q.t, 1 - q.t / .8); }
  // 연속 밟기 칸 다섯: 주인공 머리 위
  if (S === 'stomp' && T.stomps || S === 'high' && T.st < .6) for (let i = 0; i < 5; i++) { const on = i < T.pips, k = on && i === T.pips - 1 ? 1 + .35 * Math.max(0, 1 - (T.t - (T.pipT || 0)) * 5) : 1; tutMark(on ? 'star' : 'star0', wx(p.x) + (i - 2) * 25 * s, wy(p.y) - 62 * s, 27 * s * k); }
  if (b && b.state !== 'gone') drawTutBoss(b, s);
  if (S === 'portal' && g.portal) tutMark('down', wx(g.portal.x), wy(g.portal.y) - 66 * s + bob, 54 * s);
}
function drawTutBoss(b, s) {
  const im0 = bossImg(b), im = ok(im0) ? im0 : null; if (!im) return; const w = b.w * s, h = w * im.naturalHeight / im.naturalWidth, x = wx(b.x), y = wy(b.y) + (b.state === 'rise' ? h * (1 - Math.min(1, (b.up || 0) * 1.05)) : 0);
  ctx.save(); if (b.state === 'rise') { ctx.beginPath(); ctx.rect(0, 0, view.W, wy(b.floorY)); ctx.clip(); } ctx.translate(x, y); const br = Math.sin(game.t * 3.2) * .02, j = b.state === 'aim' ? (Math.random() - .5) * 3 * s : 0; ctx.scale(b.sx * (1 + br), b.sy * (1 - br)); ctx.drawImage(im, -w / 2 + j, -h, w, h); if (b.flash > 0) { const wi = bossImg(b, true); if (ok(wi)) { ctx.globalAlpha = .9; ctx.drawImage(wi, -w / 2 + j, -h, w, h); } } ctx.restore(); ctx.globalAlpha = 1;
  if (b.state === 'tired') { drawWeakMark(b.x, b.y - b.hh, b.w * .8, 9); if (!b.n) { const p = game.p; if (Math.abs(p.x - b.x) > b.w * .3 || p.onGround) tutPath(p.x, p.y - 20, b.x, b.y - b.hh, 64, 1.6); } }
  if (b.state !== 'rise' && b.state !== 'dead') hudBar(wx(b.x) - 34 * s, wy(b.floorY) + 12 * s, 68 * s, 12 * s, Math.max(0, b.hp / BO_HP), 'red');
  if (b.state === 'aim' && !game.tutS.dodge) { const d = game.tutS.dir || 1, q = (game.tutS.t * 1.6) % 1; tutMark('down', wx(b.tx + d * (74 + 16 * q)), wy(b.floorY) - 40 * s, 52 * s, -d * Math.PI / 2, Math.sin(Math.PI * Math.min(1, q * 1.15))); }
}
/* 화면 위(어둡게 · 구멍 · 손 · 글). 조작 단추를 그린 뒤에 그린다 */
function drawTutHud() {
  const g = game, T = g.tutS; if (!T || !T.v2 || g.state !== 'play') return; const s = view.s, p = g.p, F = tutFocus(), W = view.W, t = T.t; T.dim += ((F ? .44 : 0) - T.dim) * .2;
  const hs = 92 * s, holes = []; if (F) T.lastF = F; if (T.lastF) { holes.push(T.lastF); if (T.lastF.next) holes.push(T.lastF.next); } holes.push({ x: wx(p.x), y: wy(p.y) - 4 * s, w: 92 * s, h: 92 * s, r: 46 * s });   // 주인공도 항상 밝게
  if (T.boss && T.boss.state !== 'gone') holes.push({ x: wx(T.boss.x), y: wy(T.boss.y) - T.boss.hh * .5 * s, w: 150 * s, h: 130 * s, r: 40 * s }); const u = T2_STEPS[T.step] === 'spike' && g.enemies.find(e => e.alive && e.tut === 'spike'); if (u) holes.push({ x: wx(u.x), y: wy(u.y) - 18 * s, w: 96 * s, h: 116 * s, r: 40 * s });
  if (T.dim > .02) tutDim(T.dim, holes);
  if (F && ok(IMG.tut_marks)) { const pu = 1 + .05 * Math.sin(t * 7);
    if (F.kind === 'stick') { const k = Math.sin(t * 2.6), kk = Math.sign(k) * Math.pow(Math.abs(k), .6), tr = F.w * .27; ctx.save(); if (F.dir) { ctx.beginPath(); ctx.rect(F.dir > 0 ? F.x - 14 * s : F.x - F.w, F.y - F.w, F.w + 14 * s, F.w * 2); ctx.clip(); }   /* 한쪽으로만 밀 때는 그쪽 화살표만 */ ctx.globalAlpha = .95; const im = IMG.tut_marks, c = im.naturalHeight, w = F.w; ctx.drawImage(im, TM.track * c, c * .3, c, c * .4, F.x - w / 2, F.y - w * .23, w, w * .46); ctx.restore(); drawStick(); if (F.dir) { const q = (t * 1.3) % 1, e = Math.min(1, q * 1.6); tutHand(F.dir < 0 ? 'left' : 'right', F.x + F.dir * tr * e, F.y - 2 * s, hs, q > .85 ? (1 - q) / .15 : 1); } else if (T.touch < 4) tutHand(kk < 0 ? 'left' : 'right', F.x + kk * tr, F.y - 2 * s, hs); }
    else if (F.hand === false) { }   // 장전 중에는 큰 탄 칸이 대신
    else { const q = (t * 1.5) % 1, dn = q > .42 && q < .72; tutMark('ring', F.x, F.y, F.w * 1.14 * (dn ? .94 : pu)); if (q > .5) tutMark('ring', F.x, F.y, F.w * (1.1 + (q - .5) * 1.1), 0, 1 - (q - .5) * 2); const st2 = T.boss && T.boss.state === 'tired' && F.next, ph = (t * .75) % 1;   /* 두 동작(뛰고 → 밀기)은 손이 번갈아 */ if (st2 && ph > .5) { const N_ = F.next, u = (ph - .5) / .5; ctx.save(); ctx.beginPath(); ctx.rect(N_.dir > 0 ? N_.x - 14 * s : N_.x - N_.w, N_.y - N_.w, N_.w + 14 * s, N_.w * 2); ctx.clip(); const im = IMG.tut_marks, c = im.naturalHeight, w = N_.w; ctx.drawImage(im, TM.track * c, c * .3, c, c * .4, N_.x - w / 2, N_.y - w * .23, w, w * .46); ctx.restore(); drawStick(); tutHand(N_.dir < 0 ? 'left' : 'right', N_.x + N_.dir * N_.w * .27 * Math.min(1, u * 1.8), N_.y - 2 * s, hs); } else tutHand(dn ? 'press' : 'hover', F.x + (dn ? 0 : 9 * s), F.y + (dn ? 0 : 9 * s), hs); } }
  if (T2_STEPS[T.step] === 'reload' && T.reT < .75 && ok(IMG.fx2_spark)) { const sp = IMG.fx2_spark, cs = sp.naturalHeight; for (let i = 0; i < 8; i++) { const u = clamp((T.reT - i * .06) / .3, 0, 1); if (u <= 0 || u >= 1) continue; const a = -Math.PI / 2 + Math.PI * 2 * (i + .5) / 8, D = 74 * s * (1 - u * .35), X0 = wx(p.x), Y0 = wy(p.y + p.h / 2), X1 = ui.btn.x + Math.cos(a) * ui.btn.r * 1.5, Y1 = ui.btn.y + Math.sin(a) * ui.btn.r * 1.5; ctx.drawImage(sp, 0, 0, cs, cs, X0 + (X1 - X0) * u * u - D / 2, Y0 + (Y1 - Y0) * u - Math.sin(Math.PI * u) * 40 * s - D / 2, D, D); } }   // 땅에서 올라온 반짝이가 단추 둘레 보석 칸으로 하나씩 들어간다
  tutAmmo(s, p, T);
  // 짧은 말: 위쪽 3분의 1, 커졌다 자리 잡음
  if (T.say && T.sayT < (F ? 99 : 1.8)) { const k = Math.min(1, T.sayT / .16), z = k < 1 ? 1.5 - .5 * k : 1, al = F ? 1 : clamp((1.8 - T.sayT) / .3, 0, 1); ctx.save(); ctx.globalAlpha = al * k; const it = T2_STEPS[T.step] === 'jump' && !T.items[2].got ? wy(T.items[2].y) - 54 * s : 1e9; ctx.translate(W / 2, Math.max(view.safeT + 62 * s, Math.min(view.H * .2, it))); ctx.scale(z, z); ctx.font = `${31 * s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; textOut(T.say, 0, 0, '#ffe9a8', 6); ctx.restore(); }
  if (T.good < .45) { const k = T.good / .45, z = k < .2 ? k / .2 * 1.25 : k < .32 ? 1.25 - (k - .2) / .12 * .25 : 1; tutMark('yes', wx(p.x) + 40 * s, wy(p.y) - 40 * s, 44 * s * z, 0, clamp((1 - k) / .3, 0, 1)); }
  // 선물 막대: 괴물을 잡을 때마다 차고, 다 차면 상자가 흔들린다 → 판 끝(보스 뒤)에 카드. 본 게임의 '선물' 막대를 여기서 처음 만난다
  const bx = 14 * s, top = view.safeT + 10 * s, gi = T2_STEPS.indexOf('gift'), sp = IMG.fx2_spark;
  if (T.step >= T2_STEPS.indexOf('stomp') && T.step <= gi && !(T.card && t - T.card0 > .9)) {   // 80%까지는 괴물로, 마지막은 보스의 빛이 채운다 → 가득 → 상자가 나와 카드 → 0
    const k = T.card ? 0 : T.giftFull ? 1 : Math.min(.8, g.kills / 13 * .8); T.gk = T.gk === undefined ? 0 : T.gk + (k - T.gk) * .16; if (k > (T.gkLast || 0)) { T.gkLast = k; T.gkT = t; } const hit = Math.max(0, 1 - (t - (T.gkT || -9)) * 4), bw = 132 * s, y = top + 22 * s, full = T.gk > .97, q = T.gift ? T.gift.t : 0;
    hudBar(bx, y - 2 * s * hit, bw, 15 * s * (1 + .3 * hit), T.gk, full ? 'gold' : 'green'); if (!(T.gift && q > .95)) tutMark('gift', bx + bw + 8 * s, y + 6 * s, (34 + 10 * hit + (full ? 4 * Math.sin(t * 14) : 0)) * s, full ? Math.sin(t * 22) * .14 : 0, .55 + .45 * T.gk);
    if (T.gift && !T.card) { T.gift.t = T.st; const X0 = wx(T.gift.x), Y0 = wy(T.gift.y), X1 = bx + bw + 8 * s, Y1 = y + 6 * s;
      if (q < .6 && ok(sp)) for (let i = 0; i < 6; i++) { const u = clamp((q - i * .035) / .42, 0, 1); if (u <= 0 || u >= 1) continue; const e = u * u, cs = sp.naturalHeight, D = (46 - i * 4) * s, a = i * 1.05; ctx.drawImage(sp, 0, 0, cs, cs, X0 + (X1 - X0) * e + Math.cos(a) * 34 * s * Math.sin(Math.PI * u) - D / 2, Y0 + (Y1 - Y0) * e + Math.sin(a) * 34 * s * Math.sin(Math.PI * u) - D / 2, D, D); }
      if (q > .95) { const u = Math.min(1, (q - .95) / .45), e = 1 - Math.pow(1 - u, 3), z = (34 + 66 * e) * s * (u >= 1 ? 1 + .1 * Math.sin(q * 40) : 1); tutMark('gift', X1 + (W / 2 - X1) * e, Y1 + (view.H * .36 - Y1) * e - Math.sin(Math.PI * u) * 40 * s, z, Math.sin(q * 26) * .12); } } }
  if (T.step >= T2_STEPS.indexOf('boss') && !T.card) { const a = t - (T.hpT === undefined ? -9 : T.hpT), sh = a < .4 ? Math.sin(a * 70) * 5 * (1 - a / .4) * s : 0, hp = T.hp === undefined ? 1 : T.hp; T.hpG = T.hpG === undefined ? 1 : T.hpG + (hp - T.hpG) * .05; hudBar(bx + sh, top, 132 * s, 18 * s * (a < .4 ? 1.25 : 1), hp, 'red', T.hpG, 'gold'); }
}
/* 첫 밟기를 배우는 동안에는 단추를 치워 둔다(첫 밟기 뒤 다시 튀어나옴)(쏘지 않고 밟게) */
function tutLock() { const T = game.tut && game.tutS; return !!(T && T.v2 && T2_STEPS[T.step] === 'stomp' && !T.stomps); }
