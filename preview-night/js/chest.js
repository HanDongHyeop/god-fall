/* v102 상자 열기 다시 만듦(2026-12-28 오너 '상자 오픈 모션 같은 것들이 아직 다 어색하다') 흐름서 M-03
   예전: 160px 그림을 늘려 흔들고, 가로로 잘라 뚜껑인 척함 + 코드로 그린 빛살. 결과는 그 자리에 뿅.
   지금: 신전 제단에 상자가 떨어져 앉음 → 두구두구 칠 때마다 빛 색이 한 등급씩 올라감(흰 → 파랑 → 보라 → 금) → 진짜로 열리는 뚜껑(그린 8장) → 장비가 상자 안에서 튀어나와 칸으로 날아가 꽂힘(낮은 것부터, 가장 좋은 것은 마지막에 한 박자 쉬고)
   그림: assets/ui/chest/open_*.webp(8장 한 줄) · rays.webp(흰 빛살 = 등급색으로 물들임) · altar.jpg. 예전 모습 = ?open=old */
'use strict';
const CX_ART = { chest_silver: 'silver', chest_obsidian: 'obsidian', chest_prism: 'prism' };
for (const k in CX_ART) loadImg('cx_' + CX_ART[k], `assets/ui/chest/open_${CX_ART[k]}.webp`, true);
loadImg('cx_rays', 'assets/ui/chest/rays.webp', true); loadImg('cx_altar', 'assets/ui/chest/altar.jpg', true);
/* open = 뚜껑이 활짝 열리는 순간(ms), hits = 두구두구 치는 때(open에 대한 몫), step = 그때 오르는 빛 등급. rarity 사다리: nm 흰 · rr 파랑 · ep 보라 · lg 금 */
const CX = {
  nm: { open: 860, hits: [.46, .72], tone: [0, 0] },
  rr: { open: 1120, hits: [.38, .58, .76], tone: [0, 0, 1] },
  ep: { open: 2050, hits: [.2, .38, .53, .65, .75, .83], tone: [0, 1, 1, 1, 2, 2] },
  lg: { open: 2650, hits: [.16, .3, .43, .54, .63, .71, .78, .84], tone: [0, 1, 1, 2, 2, 3, 3, 3] },
  drop: 250, fly: 430, fly10: 260, gap: 95, gap10: 62, best: 260, hero: 980, ok: 420,   // v103 fly10 = 여럿일 때 낮은 것은 짧게 · hero = 가장 좋은 것은 가운데에서 크게 멈췄다가 제 칸으로
};
const cxTone = i => ['#fff4d8', GRADES[2].color, GRADES[3].color, '#ffc640'][i];
const cxReady = ic => { const L = [IMG['cx_' + CX_ART[ic]], IMG.cx_rays, IMG.cx_altar]; L.forEach(im => { const l = im && imageLoads.get(im); if (l) l.start(); }); return L.every(ok); };
{
  const old = UI.reveal;
  UI.reveal = function (id, res) {
    const C = id === 'god' ? GOD_CHEST : CHESTS.find(x => x.id === id);
    if (CX_OLD || !C || !CX_ART[C.icon] || !cxReady(C.icon)) return old.call(this, id, res);
    const el = $('gacha'); el._closing = null; el.style.opacity = ''; el.getAnimations().forEach(a => a.cancel()); el.classList.add('on'); el.onclick = null;
    const rankOf = r => r.type === 'item' ? Math.max(0, r.item.g - 1) : r.type === 'shard' ? { '희귀': 1, '영웅': 2, '전설': 3 }[GOD_BY[r.god].rank] - 1 : -1;
    const best = Math.max(0, ...res.map(rankOf)), lv = best >= 3 ? 'lg' : best >= 2 ? 'ep' : best >= 1 ? 'rr' : 'nm', T = CX[lv], art = CX_ART[C.icon];
    (this._gaT || []).forEach(clearTimeout); const at = this._gaT = [], when = (t, f) => at.push(setTimeout(f, t));
    el.style.setProperty('--gc', cxTone(0)); el.style.setProperty('--gf', cxTone(best > 3 ? 3 : best));
    el.innerHTML = `<div class="cx"><i class="cx-bg"></i><i class="cx-rays"></i><div class="ga-stage lv-${lv}"><i class="cx-chest ga-chest go-${lv}" style="background-image:url(assets/ui/chest/open_${art}.webp)"></i></div></div>`;
    const cx = el.querySelector('.cx'), ch = el.querySelector('.cx-chest'), rays = el.querySelector('.cx-rays'), fr = i => { ch.style.backgroundPositionX = i / 7 * 100 + '%'; };
    const an = (e, k, o) => { try { return e.animate(k, o); } catch (_) { return null; } };
    // ① 떨어져 앉음: 길쭉하게 떨어지다 쿵 납작
    fr(2); an(ch, [{ transform: 'translateY(-115%) scale(.94,1.1)' }, { transform: 'none' }], { duration: CX.drop, easing: 'cubic-bezier(.5,0,.9,.6)' });
    when(CX.drop, () => { fr(1); at.push(setTimeout(() => fr(0), 60)); sfx.land(); vibrate(12); an(ch, [{ transform: 'scale(1.05,.93)' }, { transform: 'scale(.99,1.02)', offset: .45 }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });   /* v103 채점 '상자가 젤리처럼 눌린다' → 나무 · 쇠답게 살짝만, 대신 뛰고 기운다 */ an(cx, [{ transform: 'translateY(0)' }, { transform: `translateY(${el.clientHeight * .008}px)` }, { transform: 'none' }], { duration: 140 }); });
    when(CX.drop + 120, () => { fr(0); sfx.rumble(); });
    // ② 두구두구: 칠 때마다 웅크림 → 튐, 빛이 커지고 색이 오른다
    let tone = -1;
    T.hits.forEach((h, i) => when(h * T.open, () => {
      const up = T.tone[i] > tone; tone = T.tone[i]; el.style.setProperty('--gc', cxTone(tone)); const p = (i + 1) / T.hits.length, d = i % 2 ? 1 : -1;
      fr(2); at.push(setTimeout(() => fr(0), 120)); an(ch, [{ transform: 'none' }, { transform: `translateY(${-2.5 - p * 5.5}%) rotate(${d * (3 + p * 3)}deg)`, offset: .36 }, { transform: `translateY(0) rotate(${-d * (1 + p)}deg)`, offset: .74 }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.3,.1,.3,1)' });
      rays.style.opacity = (.12 + p * .5).toFixed(2); rays.style.scale = (.55 + p * .4).toFixed(2);
      sfx.drum(i); vibrate(14 + i * 4); if (up && tone > 0) { an(rays, [{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 260 }); this.cxRing(ch, cxTone(tone), cx); sfx.cardUp(tone); }
    }));
    let shown = false, opened = false;
    // ③ 뚜껑: 틈(3) → 반(4) → 활짝 + 번쩍(5) → 잦아듦(6) → 열린 채(7)
    const open = fast => {
      if (opened) return; opened = true; ch.classList.add('open'); ch.classList.remove('ga-chest'); if (fast) { fr(5); boom(); return; }
      fr(3); sfx.equip(); vibrate(20); when(0, () => 0); at.push(setTimeout(() => { fr(4); }, 100), setTimeout(boom, 200));
    };
    const boom = () => {
      if (shown) return; shown = true; fr(5); el.style.setProperty('--gc', cxTone(Math.min(3, best))); rays.style.opacity = lv === 'nm' ? .5 : .85; at.push(setTimeout(() => { rays.style.opacity = lv === 'nm' ? .25 : .45; }, 700));   /* 번쩍한 뒤에는 가라앉아 결과가 먼저 보이게 */ rays.style.scale = lv === 'lg' ? 1.5 : lv === 'ep' ? 1.3 : 1.05;
      an(ch, [{ transform: 'translateY(1.5%) scale(1.05,.94)' }, { transform: 'translateY(-3%) scale(.98,1.04)', offset: .35 }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); at.push(setTimeout(() => fr(6), 260), setTimeout(() => fr(7), 1100));
      sfx.bigBoom(); if (lv === 'ep' || lv === 'lg') { sfx.cardUp(lv === 'lg' ? 3 : 2); vibrate(80); } else vibrate(30); show();
    };
    // ④ 결과: 상자 안에서 튀어나와 칸으로. 칸 자리는 좋은 것이 앞, 나오는 순서는 낮은 것부터
    const show = () => {
      const order = res.map((r, i) => ({ r, i, k: rankOf(r) })).sort((a, b) => b.k - a.k || a.i - b.i).map(o => o.r), n = order.length, lay = n === 1 ? 'n1' : n <= 3 ? 'n3' : n <= 6 ? 'n6' : n > 15 ? 'n10 n16' : 'n10', gap = n > 6 ? CX.gap10 : CX.gap, top = rankOf(order[0]);
      const t0 = i => (n - 1 - i) * gap + (n > 1 && rankOf(order[i]) >= 2 && rankOf(order[i]) === top ? CX.best : 0), star = n > 1 && top >= 2, flyOf = i => star && i === 0 ? CX.hero : n > 6 && rankOf(order[i]) < 2 ? CX.fly10 : CX.fly, last = t0(0) + flyOf(0);
      const cells = order.map((r, i) => {
        const k = rankOf(r), land = t0(i) + flyOf(i), d = `--fd:${land}ms`, tag = k >= 2 || (n <= 3 && r.type === 'item') ? `<i class="ga-tag oL" style="--c:${r.type === 'item' ? GRADES[r.item.g].color : GOD_BY[r.god].rankCol};animation-delay:${land + 60}ms">${r.type === 'item' ? GRADES[r.item.g].name : GOD_BY[r.god].rank}</i>` : '', fx = k >= 2 ? '<i class="ga-sun"></i>' : '';
        if (r.type === 'item') { const it = r.item; return `<div class="ga-it g${k} ${star && i === 0 ? 'top' : ''}" style="--g:${GRADES[it.g].glow};${d}">${fx}${itemTile({ ...it, isNew: false }, 'mini', 'div')}${tag}<span class="ga-nm">${GEAR[it.d].slot === 'weapon' ? GOD_BY[it.god].weapon : GEAR[it.d].name}</span></div>`; }
        if (r.type === 'shard') return `<div class="ga-it ${k >= 2 ? 'g2' : ''} ${star && i === 0 ? 'top' : ''}" style="--g:${GOD_BY[r.god].rankCol};${d}">${fx}<div class="sc" style="background:${GOD_BY[r.god].rankCol};overflow:hidden"><img style="inset:0;width:100%;height:auto" src="assets/god/${r.god}/big_bare.webp" alt=""><b class="oL">${r.n}</b></div>${tag}<span class="ga-nm">${GOD_BY[r.god].name} 조각</span></div>`;
        return `<div class="ga-it" style="${d}"><div class="sc"><img src="${uiIcon('cur_scroll')}" alt=""><img class="mini" src="${uiIcon(r.slot === 'weapon' ? 'w_' + Meta.s.god : r.slot + '_a')}" alt=""><b class="oL">${r.n}</b></div><span class="ga-nm">두루마리</span></div>`;
      }).join('');
      el.insertAdjacentHTML('beforeend', `<div class="ga-flash cx-fl lv-${lv}"></div><div class="cx-top"><div class="ga-title oL" style="animation-delay:${last + (n === 1 ? 110 : 240)}ms">${lv === 'lg' ? '전설 획득!' : order.some(r => r.type === 'shard' && GOD_BY[r.god].rank === '전설') ? '전설 조각 획득!' : lv === 'ep' ? '에픽 획득!' : '획득!'}</div><div class="ga-grid ${lay}">${cells}</div></div><button class="btn gold cx-ok" id="gaOk" style="animation-delay:${last + CX.ok}ms">확인</button>`);
      const m = ch.getBoundingClientRect(), mx = m.left + m.width / 2, my = m.top + m.height * .42;
      [...el.querySelectorAll('.ga-it')].forEach((c, i) => {
        const q = c.getBoundingClientRect(), dx = mx - (q.left + q.width / 2), dy = my - (q.top + q.height / 2), k = rankOf(order[i]), s0 = Math.min(.35, m.width * .22 / q.width), del = t0(i);
        // 포물선: 위로 솟아 칸 위를 살짝 지나 내려앉는다
        const F_ = flyOf(i), G_ = star && i === 0 && el.querySelector('.ga-grid').getBoundingClientRect(), cx0 = G_ ? G_.left + G_.width / 2 - (q.left + q.width / 2) : 0, cy0 = G_ ? G_.top + G_.height * .55 - (q.top + q.height / 2) : 0;
        if (G_) an(c, [{ translate: `${dx}px ${dy}px`, scale: String(s0), rotate: '-40deg', opacity: 0, zIndex: 9, easing: 'cubic-bezier(.15,.7,.4,1)' }, { opacity: 1, offset: .06, zIndex: 9 }, { translate: `${cx0}px ${cy0}px`, scale: '1.95', rotate: '4deg', offset: .34, zIndex: 9 }, { translate: `${cx0}px ${cy0}px`, scale: '1.8', rotate: '0deg', offset: .4, zIndex: 9 }, { translate: `${cx0}px ${cy0}px`, scale: '1.84', offset: .78, zIndex: 9, easing: 'cubic-bezier(.6,0,.9,.6)' }, { translate: '0 0', scale: '1', rotate: '0deg', opacity: 1, zIndex: 9 }], { duration: F_, delay: del, fill: 'backwards' });
        else an(c, [{ translate: `${dx}px ${dy}px`, scale: String(s0), rotate: `${dx > 0 ? -50 : 50}deg`, opacity: 0, easing: 'cubic-bezier(.15,.7,.5,1)' }, { opacity: 1, offset: .12 }, { translate: `${dx * .25}px ${Math.min(-14, dy * .1 - 26)}px`, scale: '1.08', rotate: '6deg', offset: .68, easing: 'cubic-bezier(.5,0,.9,.6)' }, { translate: '0 0', scale: '1', rotate: '0deg', opacity: 1 }], { duration: F_, delay: del, fill: 'backwards' });
        at.push(setTimeout(() => { if (!c.isConnected) return; an(c, [{ scale: '1.12 .88' }, { scale: '.96 1.05', offset: .5 }, { scale: '1' }], { duration: 200, easing: 'ease-out' }); if (k >= 2) { sparkBurst(c, getComputedStyle(c).getPropertyValue('--g').trim() || '#fff', 16, 1.3); this.cxRing(c, getComputedStyle(c).getPropertyValue('--g').trim(), null, 1, true); sfx.cardLock(Math.min(3, k)); vibrate(35); } else sfx.gem(Math.min(60, (n - i) * 7)); }, del + F_));
      });
      at.push(setTimeout(() => sfx.reward(), last));
      $('gaOk').onclick = () => { sfx.tap(); this._gaT.forEach(clearTimeout); const arr = this.gearFly(el), tok = el._closing = {}, done = () => { if (el._closing !== tok) return; el._closing = null; el.classList.remove('on'); el.style.opacity = ''; }; try { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in' }).onfinish = done; el.style.opacity = '0'; } catch (_) { done(); } setTimeout(() => { if (el.style.opacity === '0') done(); }, 400); setTimeout(() => this.render(), 170); this.tabPing('gear', 1, arr); };
    };
    when(Math.max(0, T.open - 200), () => open(false));
    el.onclick = e => { if (e.target.closest('#gaOk')) return; if (shown) { el.getAnimations({ subtree: true }).forEach(a => { if (a.effect && a.effect.getComputedTiming().endTime !== Infinity) try { a.finish(); } catch (_) {} }); return; }   /* 나오는 중에 누르면 다 꽂힌 모습으로 */ this._gaT.forEach(clearTimeout); at.length = 0; ch.getAnimations().forEach(a => a.finish()); open(true); if (!shown) boom(); };   // 두구두구 중 누르면 바로 열림
  };
}
/* 등급이 오르는 순간 · 좋은 것이 꽂히는 순간의 고리(그린 고리 5장을 등급색으로) */
UI.cxRing = function (el, col, back, z = 1, under) {
  const host = back || $('stage'), st = host.getBoundingClientRect(), r = el.getBoundingClientRect(), i = document.createElement('i'); i.className = 'cx-ring';
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(String(col || '')), rg = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(String(col || '')), [R, G, B] = m ? m.slice(1).map(h => parseInt(h, 16)) : rg ? rg.slice(1).map(Number) : [255, 255, 255], purple = B > 150 && R > G + 15 && B > G + 50, t = purple ? 'purple' : fxTone(col || '#fff');   // v103 보라 고리 = 따로 칠한 그림(색 돌리기가 하늘색으로 보여 '희귀'로 읽혔음)
  i.style.cssText = `left:${r.left + r.width / 2 - st.left}px;top:${r.top + r.height * (back ? .62 : .5) - st.top}px;--s:${Math.max(r.width, 60) * (back ? 1.35 : 1.8) * z}px;background-image:url(assets/ui/fx/ring_${['gold', 'white', 'red', 'cyan', 'green', 'purple'].includes(t) ? t : 'white'}.webp)${back ? ';z-index:0' : ''}`; if (under) { i.style.left = i.style.top = '50%'; i.style.zIndex = -1; el.prepend(i); } else if (back) host.insertBefore(i, host.querySelector('.ga-stage')); else host.append(i); setTimeout(() => i.remove(), 420);
};
/* v102 합성: 재료 셋이 모여 → 망치질 세 번(칠 때마다 빛 색이 오름) → 번쩍 → 결과(ui.js forgeReveal). 누르면 바로 결과. 일괄 합성은 한 번만 */
{
  const old = UI.forgeReveal;
  UI.forgeReveal = function (items) {
    if (CX_OLD || window.__noLid || !items || !items.length || !ok(IMG.cx_rays)) { const l = imageLoads.get(IMG.cx_rays); if (l) l.start(); return old.call(this, items); }
    const it = items.slice().sort((a, b) => b.g - a.g)[0], g0 = Math.max(0, it.g - 1), el = $('gacha'), k = Math.max(0, it.g - 1), top = Math.min(3, k), mat = itemTile({ ...it, g: g0, isNew: false }, 'mini', 'div');
    el._closing = null; el.style.opacity = ''; el.getAnimations().forEach(a => a.cancel()); el.classList.add('on'); (this._gaT || []).forEach(clearTimeout); const at = this._gaT = []; let done = false;
    el.style.setProperty('--gc', cxTone(0));
    el.innerHTML = `<div class="cx fg"><i class="cx-rays"></i><div class="fg-core"><div class="fg-m a">${mat}</div><div class="fg-m b">${mat}</div><div class="fg-m c">${mat}</div></div><img class="fg-ham" src="assets/ui/w_hephaestus.webp" alt=""></div>`;
    const core = el.querySelector('.fg-core'), ham = el.querySelector('.fg-ham'), rays = el.querySelector('.cx-rays'), an = (e, f, o) => { try { return e.animate(f, o); } catch (_) { return null; } };
    const go = () => { if (done) return; done = true; at.forEach(clearTimeout); old.call(this, items); const r = document.createElement('i'); r.className = 'cx-rays res'; el.style.setProperty('--gc', cxTone(top)); el.prepend(r); };
    at.push(setTimeout(() => { sfx.equip(); vibrate(15); core.classList.add('in'); }, 330));
    [440, 650, 860].forEach((t, i) => {
      an(ham, [{ transform: `rotate(${i ? -6 : 20}deg)`, opacity: i ? 1 : 0 }, { transform: 'rotate(36deg)', opacity: 1, offset: .36, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'rotate(-38deg)', offset: .6 }, { transform: 'rotate(-38deg)', offset: .86, easing: 'ease-out' }, { transform: 'rotate(-6deg)', opacity: 1 }], { duration: 210, delay: t - 126, fill: 'both' });   /* v103 채점 '망치가 떠 있는데 칸만 납작' → 손잡이 끝을 축으로 돌아 머리가 칸 윗면에 닿고 0.05초 멈춘다. 칸은 닿은 순간에만 눌린다 */
      at.push(setTimeout(() => { el.style.setProperty('--gc', cxTone(Math.min(top, i))); rays.style.opacity = .3 + i * .22; rays.style.scale = .6 + i * .22; an(core, [{ transform: 'translateY(3%) scale(1.07,.86)' }, { transform: 'translateY(3%) scale(1.07,.86)', offset: .33 }, { transform: 'scale(.98,1.04)', offset: .65 }, { transform: 'none' }], { duration: 160 }); sparkBurst(core, cxTone(Math.min(top, i)), 10 + i * 6, .8 + i * .25); sfx.drum(3 + i * 2); vibrate(20 + i * 10); }, t));
    });
    at.push(setTimeout(go, 1010)); el.onclick = go;
  };
}
/* v102 결과 화면의 주인공: 깨면 뛰며 기뻐하고, 지면 주저앉는다(신마다 그린 두 자세, 출시점검/결과포즈_2026-12-28). 화면이 낮으면 저절로 작아진다 */
{
  const old = UI.showResult;
  UI.showResult = function (r, rw) {
    old.call(this, r, rw); if (CX_OLD) return; const el = $('mResult'), g = game.godId || Meta.s.god, h = document.createElement('div'); h.className = 'rs-hero ' + (r.clear ? 'win' : 'lose');
    const im = new Image(); im.alt = ''; im.onload = () => h.classList.add('ok'); im.onerror = () => h.remove(); im.src = `assets/god/${g}/res_${r.clear ? 'win' : 'lose'}.webp`; h.append(im); const t = el.querySelector('.rs-t'); el.insertBefore(h, t);
    // v110 마지막 한 방: 나를 쓰러뜨린 것의 그림 + 이기는 법(밟기 신발 / 쏘기 / 피하기 그림). 글 없음. 포기 · 숨 · 함정은 안 나온다
    const K = !r.clear && game.p && game.p.hp <= 0 && game.killer; if (K && (K.t === 'shot' ? ok(IMG.fx2_ebul) : ok(K.im))) {
      const k = document.createElement('div'); k.className = 'rs-kill'; const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); if (K.t === 'shot') x.drawImage(IMG.fx2_ebul, K.hue * 64, 0, 64, 64, 40, 40, 120, 120); else { const m = K.im, q = 192 / Math.max(m.naturalWidth, m.naturalHeight), w = m.naturalWidth * q, H = m.naturalHeight * q; x.drawImage(m, 100 - w / 2, 198 - H, w, H); }
      const i = document.createElement('i'); i.style.setProperty('--m', K.t === 'shot' ? TM.lr : K.stomp ? TM.boot : TM.shot); k.append(c, i); h.append(k); }
    if (!r.clear) setTimeout(() => { if (h.isConnected && el.classList.contains('on')) sfx.land(); }, 330);
  };
}

/* v102 신 합류 · 신 레벨 오름(흐름서 M-08): 예전엔 캐릭터가 한 번 떨어지고 알림 글이 정보 판을 덮었다. 이제 한 장면으로 —
   합류 = 검은 윤곽이 떨어져 앉음 → 두 번 두근(빛이 커짐) → 번쩍 하며 제 색 + 기쁜 자세 → 이름이 찍힘. 레벨 = 웅크림 없이 바로 번쩍 → 레벨 칸이 하나 켜짐 → 얻은 능력 한 줄.
   누르면 바로 끝까지, 끝난 뒤 누르면 닫힘. 저절로도 닫힌다(합류 3.6초 · 레벨 2.8초) */
UI.godRise = function (id, join, dp) {
  if (CX_OLD || window.__noTopFx || !ok(IMG.cx_rays)) { const l = imageLoads.get(IMG.cx_rays); if (l) l.start(); return false; }
  const G = GOD_BY[id], lv = Meta.godLv(id), st = $('stage'), old = st.querySelector('.grise'), el = document.createElement('div'); if (old) old.remove();
  const gain = join ? G.passive : [(GOD_LV[id][lv - 2] || [''])[0], LINE_K.godLv[lv] ? Meta.lineText(GOD_LINE[id], LINE_K.godLv[lv]) : ''].filter(Boolean).join(' · ');
  el.className = 'grise' + (join ? ' join' : ''); el.style.setProperty('--gc', G.rankCol);
  el.innerHTML = `<i class="gr-bg"></i><i class="gr-rays"></i><div class="gr-hero"><img src="assets/god/${id}/big_bare.webp" alt=""></div><div class="gr-tx"><div class="gr-t oL">${join ? G.name + ' 합류!' : `${G.name} Lv.${lv}`}</div><div class="gr-pips">${[1, 2, 3, 4].map(n => `<i class="${n < lv ? 'on' : n === lv ? 'new' : ''}"></i>`).join('')}</div><div class="gr-g oL">${gain}</div>${dp > 0 ? `<div class="gr-p oL"><img src="${uiIcon('cur_power')}" alt="">▲${dp}</div>` : ''}</div>`;
  const win = new Image(); win.src = `assets/god/${id}/res_win.webp`; const hero = el.querySelector('.gr-hero'), im = hero.firstChild, at = [], T = join ? 900 : 340;   /* v103 어두워진 뒤에 등장(밝은 화면에 캐릭터가 둘 보였음) */ let burst = false, gone = false;
  const an = (e, k, o) => { try { return e.animate(k, o); } catch (_) { return null; } };
  const close = () => { if (gone) return; gone = true; at.forEach(clearTimeout); const a = an(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); setTimeout(() => el.remove(), a ? 170 : 0); };
  const pop = () => { if (burst) return; burst = true; at.forEach(clearTimeout); if (win.complete && win.naturalWidth) im.src = win.src; el.classList.add('go'); sfx.bigBoom(); sfx.cardUp(join ? 3 : 2); vibrate(60); sparkBurst(hero, G.rankCol, 22, 1.7); this.cxRing(hero, G.rankCol); at.push(setTimeout(() => { sfx.land(); if (join && G.shot) sfx.shotOf(G.shot); }, 420), setTimeout(close, join ? 2700 : 2500)); };
  if (join) { at.push(setTimeout(() => sfx.land(), 260)); [430, 660].forEach((t, i) => at.push(setTimeout(() => { sfx.drum(2 + i * 3); vibrate(20); an(hero, [{ scale: '1' }, { scale: String(1.06 + i * .05), offset: .4 }, { scale: '1' }], { duration: 200 }); el.style.setProperty('--ro', .3 + i * .25); }, t))); }
  at.push(setTimeout(pop, T)); let t0 = performance.now(); el.onclick = e => { e.stopPropagation(); if (!burst) { pop(); t0 = performance.now(); } else if (performance.now() - t0 > 350) close(); };
  st.append(el); return true;
};
/* v102 재능: 올린 칸이 튀고 그림에서 불꽃, 숫자가 튄다(예전엔 숫자만 조용히 바뀜) */
UI.talentPop = function (id) {
  if (CX_OLD || window.__noTopFx) return; const b = $('s_talent').querySelector(`[data-t="${id}"]`), c = b && b.closest('.tc'), im = c && c.querySelector('img'), lv = c && c.querySelector('.lvv'); if (!c || !c.animate) return;
  im.animate([{ scale: '1' }, { scale: '1.22 .8', offset: .15 }, { scale: '.9 1.25', offset: .4 }, { scale: '1.08 .95', offset: .7 }, { scale: '1' }], { duration: 420, easing: 'ease-out' }); lv.animate([{ scale: '1', color: '#fff' }, { scale: '1.45', color: '#ffe27a', offset: .35 }, { scale: '1' }], { duration: 420, easing: 'ease-out' }); sparkBurst(im, '#ffd34d', 12, .9); this.cxRing(im, '#ffd34d', null, .72); { const d = c.querySelector('.dsc'); if (d) d.animate([{ scale: '1', color: '#ffe27a' }, { scale: '1.22', color: '#ffe27a', offset: .3 }, { scale: '1', color: '#ffe27a', offset: .8 }, { scale: '1' }], { duration: 700, easing: 'ease-out' }); } c.classList.add('tup'); setTimeout(() => c.classList.remove('tup'), 900);
};
