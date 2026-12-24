/* v94 심연의 장어 시작 능력: 9장을 한 화면에 펼쳐 놓고 3장을 고른다(2026-12-24 오너, 흐름서 09b M-41).
   카드 = 메인 카드 창과 다른 장어 모드 전용 '심연 석판'(assets/ui/eel/pk_*.webp, 굽기 = _기획/GOD FALL/출시점검/장어_2026-12-24/bake_pick.py).
   코드는 자리 · 크기 · 투명도 · 장 넘기기만. 누르면 이빨이 석판을 무는 금빛 터짐 → 아이콘이 아래 자리 칸으로 날아가 꽂힘. 고른 석판을 다시 누르면 취소.
   셋째가 꽂히고 0.55초 뒤: 안 고른 6장은 떨어지고, 고른 3장이 가운데로 모였다가 주인공 몸으로 들어간다 → 시작 */
'use strict';
const EELPK_ART = ['cards', 'sel', 'title', 'tray', 'medal', 'fx'].map(n => loadImg('eel_pk_' + n, `assets/ui/eel/pk_${n}.webp`, true));
/* 작은 석판에 적는 짧은 효과(| = 줄 바꿈). 전체 설명은 아래 판에 나온다. EEL_DESC = 장어 싸움에서 값이 다른 카드의 설명 */
const EEL_SHORT = {
  might: '공격력|+12%', rapid1: '발사 빠르게|탄창 +1', seek1: '코앞의 적에게|탄이 휨', mag: '탄창|+3칸', aegis: '맞은 뒤 무적|80% 길게', keen: '치명타 확률|+6%', hide: '받는 피해|-8%', swift: '이동 속도|+12%',
  pet_fire: '도롱뇽이|불씨를 뱉음', pet_snake: '히드라가|독을 뱉음', pet_bolt: '독수리가|번개를 침', twin: '탄이 나란히|2발씩', seek2: '가까운 적에게|탄이 휨', rapid: '발사 25% 빠름|탄창 +2', bounce: '벽에 튕기는|탄 1발 더',
  owl: '올빼미가|같이 쏨', pet_ice: '정령이 얼음|조각을 쏨', pet_laser: '떠다니는 눈이|광선을 쏨', triple: '탄이|세 갈래로', hawk: '먼 적에게도|탄이 휨', horn: '아래에서 머리로|들이받기', strike: '5번 쏠 때마다|벼락',
  echo: '3번 쏠 때마다|한 번 더', heavy: '공격력 +25%|탄도 커짐', ares: '치명타 +12%|피해 +40%', wings: '공중에서|한 번 더 점프', giant: '최대 체력|+40%', fan5: '탄이 부채처럼|5갈래', seek3: '어디 있든|탄이 쫓아감',
  bull: '들이받으면|체력도 회복', orbit3: '원소 구슬 4개가|돌며 때림', storm: '2.2초마다|벼락', avatar: '공격력 +35%|탄 1.5배', hydra: '맞으면 독니|3발로 갈라짐', thanatos: '죽는 순간|한 번 부활', atlas: '탄창 +4|공중 자동 장전', kronos: '장어가|40% 느려짐',
};
const EEL_DESC = {
  horn: '아래에서 위로 들이받아 장어를 칩니다. 피해는 밟기의 절반이고 다치지 않습니다.', bull: '아래에서 위로 들이받아 장어를 치고 체력을 회복합니다. 피해는 밟기의 75%입니다.',
  kronos: '장어의 모든 움직임이 40% 느려집니다.', orbit3: '불 · 얼음 · 번개 · 바람 구슬 4개가 몸 주위를 돌며 가까이 온 장어를 때립니다(70%).', storm: '2.2초마다 화면에 보이는 장어에게 벼락이 떨어집니다(공격력 100%).',
  strike: '5번 공격할 때마다 장어에게 벼락이 떨어집니다(공격력 85%).', avatar: '싸우는 내내 공격력 +35%, 탄 1.5배.', thanatos: '한 번, 죽는 순간 체력을 모두 채워 되살아납니다.',
};
/* 틀 그림은 CSS 배경이 아니라 이미 받아 둔 그림(IMG)을 캔버스에 직접 그린다.
   2026-12-24 배포한 주소를 아이폰 엔진으로 열었더니, 배경 그림이 화면을 연 뒤에 도착해 9장 중 2장만 석판이 그려지고 나머지는 글자만 떠 있었다 */
const eelPkCv = (key, cls, n = 0, of = 1) => `<canvas class="${cls}" data-pk="${key}" data-n="${n}" data-of="${of}"></canvas>`;
function eelPkPaint(cv) {
  const im = IMG['eel_pk_' + cv.dataset.pk]; if (!im) return;
  if (!ok(im)) { if (im.addEventListener) im.addEventListener('load', () => { if (cv.isConnected) eelPkPaint(cv); }, { once: true }); return; }
  const w = im.naturalWidth / +cv.dataset.of, h = im.naturalHeight; if (cv.width !== w) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(im, +cv.dataset.n * w, 0, w, h, 0, 0, w, h);
}
const eelPickUI = { on: false, list: [], sel: [], lock: true, timer: 0, done: null };
/* 9장 뽑기: 3장씩 세 번 뽑되(마지막 3장은 좋은 카드 사다리) 본 카드 · 같은 묶음(갈래 탄 · 유도 …)은 다시 안 나오게 한 뒤 섞는다 */
function eelDeal() {
  const out = [], fam = new Set();
  for (let k = 0; k < 3; k++) for (const c of pickCards(k === 2, c => EEL_CARDS.has(c.id) && !out.includes(c) && !(c.fam && fam.has(c.fam)))) if (!(c.fam && fam.has(c.fam))) { out.push(c); if (c.fam) fam.add(c.fam); }
  for (let n = 0; out.length < 9 && n < 30; n++) { const c = pickCards(false, c => EEL_CARDS.has(c.id) && !out.includes(c) && !(c.fam && fam.has(c.fam)))[0]; if (!c) break; out.push(c); if (c.fam) fam.add(c.fam); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, 9);
}
/* done(고른 카드 3장)을 부른다 */
function openEelPick(list, done) {
  const g = game, P = eelPickUI, root = $('mEel'); g.state = 'card'; g.shake = g.kick = g.whiteout = 0; input.clearAll(); sfx.cardOpen();
  Object.assign(P, { on: true, list, sel: [], lock: true, done }); clearTimeout(P.timer);
  // 화면 높이에 맞춰 카드 크기를 정한다: 폭 31u가 기본, 짧은 폰에서는 세 줄이 다 들어오게 줄인다
  const st = $('stage'), u = parseFloat(getComputedStyle(st).getPropertyValue('--u')) || 3.9, H = st.clientHeight / u, safe = ((view.safeT || 0) + (view.safeB || 0)) / u, side = clamp((H - safe) / 214, .8, 1);
  const cw = clamp((H - safe - 17.5 * side - 36 * side - 9) / 3 * .672, 20, 31.4); root.style.setProperty('--cw', cw); root.style.setProperty('--sd', side);
  root.className = 'eelpk on';
  root.innerHTML = `<div class="ek-title">${eelPkCv('title', 'ek-pl')}<b>능력 3개를 고르세요</b></div><div class="ek-grid">${list.map((c, i) => { const [a, b] = (EEL_SHORT[c.id] || c.desc).split('|'); return `<button class="ek" data-card="${c.id}" data-i="${i}" aria-label="${c.tier} ${c.name}" style="--n:${i};--t:${TIER_SEQ.indexOf(c.tier)}">${eelPkCv('cards', 'ek-bg', TIER_SEQ.indexOf(c.tier), 4)}${eelPkCv('sel', 'ek-on')}<img class="ek-ic" src="assets/card/${c.id}.webp" alt=""><span class="ek-nm">${c.name}</span><span class="ek-ds">${a}${b ? '<br>' + b : ''}</span><span class="ek-no">${eelPkCv('medal', 'ek-md')}<em></em></span></button>`; }).join('')}</div>
    <div class="ek-tray">${eelPkCv('tray', 'ek-pl')}<div class="ek-slot"></div><div class="ek-slot"></div><div class="ek-slot"></div><p class="ek-info"></p></div>`;
  root.querySelectorAll('canvas[data-pk]').forEach(eelPkPaint);
  root.querySelectorAll('.ek').forEach(b => b.onclick = () => eelPickTap(+b.dataset.i));
  root.querySelectorAll('.ek-nm').forEach(n => { const w = n.clientWidth, sw = n.scrollWidth; if (sw > w) n.style.fontSize = `calc(var(--k) * ${(4.1 * w / sw * .98).toFixed(2)})`; });   // 긴 이름은 한 줄에 들어오게만 줄인다
  eelPickInfo(null);
  list.forEach((c, i) => setTimeout(() => { if (!P.on) return; sfx.cardTick(); const b = root.querySelector(`.ek[data-i="${i}"]`); if (b && TIER_SEQ.indexOf(c.tier) >= 2) eelPickFx(b, c.tier === '전설' ? 1.7 : 1.35); }, 230 + i * 50));   // 영웅 · 전설은 놓일 때 한 번 번쩍
  setTimeout(() => { if (P.on) { P.lock = false; root.querySelectorAll('.ek').forEach(b => b.classList.add('set')); } }, 780);   // 다 놓인 뒤부터 누를 수 있다
}
/* 판을 떠나거나 새 판을 시작할 때: 화면이 남지 않게 */
function eelPickClose() { const P = eelPickUI; if (!P.on) return; P.on = false; P.done = null; clearTimeout(P.timer); const r = $('mEel'); r.className = 'eelpk'; r.innerHTML = ''; }
function eelPickInfo(c) { const P = eelPickUI, el = $('mEel').querySelector('.ek-info'); el.innerHTML = c ? `<b style="color:${TIER[c.tier].hi}">${c.name}</b> ${EEL_DESC[c.id] || c.desc0 || c.desc}` : `이 세 능력으로 끝까지 싸웁니다. 고른 능력은 다시 눌러 바꿀 수 있어요.`; }
function eelPickFx(el, k) { const root = $('mEel'), R = root.getBoundingClientRect(), r = el.getBoundingClientRect(), f = document.createElement('canvas'); f.className = 'ek-fx'; f.dataset.pk = 'fx'; f.dataset.of = 8; f.dataset.n = 0; eelPkPaint(f); f.style.cssText = `left:${r.left + r.width / 2 - R.left}px;top:${r.top + r.height / 2 - R.top}px;--s:${k}`; root.appendChild(f); for (let n = 1; n < 8; n++) setTimeout(() => { if (f.isConnected) { f.dataset.n = n; eelPkPaint(f); } }, n * 62); setTimeout(() => f.remove(), 500); }
function eelPickTap(i) {
  const P = eelPickUI, root = $('mEel'), b = root.querySelector(`.ek[data-i="${i}"]`), c = P.list[i]; if (!P.on || P.lock || !b) return;
  const at = P.sel.indexOf(i);
  if (at >= 0) {   // 취소
    P.sel.splice(at, 1); clearTimeout(P.timer); root.querySelectorAll('.ek-fx').forEach(f => f.remove()); b.classList.remove('on', 'hit', 'off'); void b.offsetWidth; b.classList.add('off'); sfx.fizzle(); vibrate(10); eelPickSlots(at); eelPickInfo(null); return;
  }
  if (P.sel.length >= 3) { const t = root.querySelector('.ek-tray'); t.classList.remove('no'); void t.offsetWidth; t.classList.add('no'); sfx.empty(); return; }
  P.sel.push(i); b.classList.remove('hit', 'off'); void b.offsetWidth; b.classList.add('on', 'hit'); eelPickInfo(c); eelPickNums();
  const r = TIER_SEQ.indexOf(c.tier), n = P.sel.length - 1;
  setTimeout(() => { if (!P.on) return; eelPickFx(b, 2.05 + r * .14); sfx.cardLock(r); sfx.bossHit(); vibrate(20 + r * 12); }, 70);   // 무는 프레임 = 가장 밝은 첫 장
  eelPickFly(b, n, i);
  if (P.sel.length === 3) { clearTimeout(P.timer); P.timer = setTimeout(eelPickEnd, 1350); }
}
const eelPickNums = () => { const P = eelPickUI; $('mEel').querySelectorAll('.ek').forEach(b => { const k = P.sel.indexOf(+b.dataset.i); b.querySelector('.ek-no em').textContent = k >= 0 ? k + 1 : ''; }); const n = P.sel.length, root = $('mEel'); root.classList.toggle('some', n > 0); root.querySelector('.ek-title b').textContent = n === 3 ? '이대로 시작!' : n ? `${3 - n}개 더 고르세요` : '능력 3개를 고르세요'; };
/* 자리 칸 다시 채우기(취소하면 뒤의 것이 앞으로 당겨진다). from = 비워진 칸 */
function eelPickSlots(from) {
  const P = eelPickUI, S = [...$('mEel').querySelectorAll('.ek-slot')]; const old = S[from] && S[from].firstChild;
  if (old && old.animate) { const g = old.cloneNode(); g.className = 'ek-gone'; S[from].appendChild(g); g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(140%) rotate(30deg)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => g.remove(), 210); }
  S.forEach((s, k) => { const id = P.sel[k] !== undefined ? P.list[P.sel[k]].id : null, im = s.querySelector('img:not(.ek-gone)'); if (!id) { if (im) im.remove(); } else if (!im) s.insertAdjacentHTML('afterbegin', `<img src="assets/card/${id}.webp" alt="">`); else im.src = `assets/card/${id}.webp`; }); eelPickNums();
}
/* 아이콘이 휘어 날아가 자리 칸에 꽂힌다 */
function eelPickFly(b, n, i) {
  const P = eelPickUI, root = $('mEel'), s = root.querySelectorAll('.ek-slot')[n], ic = b.querySelector('.ek-ic'), R = root.getBoundingClientRect(), a = ic.getBoundingClientRect(), z = s.getBoundingClientRect(), f = document.createElement('img');
  f.src = ic.src; f.alt = ''; f.className = 'ek-flyer'; f.style.cssText = `left:${a.left - R.left}px;top:${a.top - R.top}px;width:${a.width}px;height:${a.height}px`; root.appendChild(f);
  const dx = z.left + z.width / 2 - a.left - a.width / 2, dy = z.top + z.height / 2 - a.top - a.height / 2, k = z.width * .8 / Math.max(1, a.width), side = dx > 0 ? -1 : 1;
  const land = () => { f.remove(); if (!P.on || P.sel[P.sel.indexOf(i)] !== i) return; eelPickSlots(-1); const at = P.sel.indexOf(i), t = root.querySelectorAll('.ek-slot')[at]; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); eelPickFx(t, .92); sfx.equip(); };
  if (f.animate) f.animate([{ transform: 'none', offset: 0 }, { transform: 'translateY(-22%) scale(1.25)', offset: .3, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(${dx * .55 + side * 30}px,${dy * .5}px) scale(${(1.1 + k) / 2}) rotate(${side * -14}deg)`, offset: .68, easing: 'cubic-bezier(.2,.4,.6,1)' }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, offset: 1 }], { duration: 400, delay: 60, fill: 'both' });
  setTimeout(land, 460);
}
/* 셋을 다 골랐다: 나머지는 떨어지고 고른 셋이 모였다가 주인공 몸으로 */
function eelPickEnd() {
  const P = eelPickUI, g = game, root = $('mEel'); if (!P.on || P.sel.length !== 3 || g.state !== 'card') return; P.lock = true;
  const R = root.getBoundingClientRect(), cv = $('c').getBoundingClientRect(), p = g.p, all = [...root.querySelectorAll('.ek')], hx = p ? cv.left + wx(p.x) : R.left + R.width / 2, hy = p ? cv.top + wy(p.y - 6) : R.top + R.height * .7, got = P.sel.map(i => P.list[i]);
  root.classList.add('end'); sfx.reward();
  all.forEach((b, i) => {
    const k = P.sel.indexOf(i); if (k < 0) { b.style.setProperty('--d', `${(i % 3) * .03 + Math.floor(i / 3) * .04}s`); b.classList.add('drop'); return; }
    const r = b.getBoundingClientRect(), cx = R.left + R.width * (.175 + .325 * k) - r.left - r.width / 2, cy = R.top + R.height * .42 - r.top - r.height / 2, tx = hx - r.left - r.width / 2, ty = hy - r.top - r.height / 2; b.classList.add('go');
    if (b.animate) b.animate([{ transform: 'none', opacity: 1, offset: 0, easing: 'cubic-bezier(.2,1.3,.4,1)' }, { transform: `translate(${cx}px,${cy}px) scale(.92)`, opacity: 1, offset: .34 }, { transform: `translate(${cx}px,${cy}px) scale(1.01)`, opacity: 1, offset: .46 }, { transform: `translate(${cx}px,${cy}px) scale(.95)`, opacity: 1, offset: .62, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${tx}px,${ty}px) scale(.12)`, opacity: .9, offset: 1 }], { duration: 820, delay: k * 45, fill: 'both' });
  });
  setTimeout(() => { root.className = 'eelpk'; root.innerHTML = ''; P.on = false; if (game.state !== 'card' || !game.p) return; const d = P.done; P.done = null; d(got); cardFx(got.slice().sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier])[0]); }, 920);
}
