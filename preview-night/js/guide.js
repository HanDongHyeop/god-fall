'use strict';
/* v38(2026-11-18) 안내(튜토리얼) 화면: 어둡게 덮고(딤) 한 곳만 밝게(포커스) + 손가락 + 말풍선.
   궁수의 전설 2 초반 흐름처럼 '설명 → 직접 해 보기'를 한 걸음씩 시킨다.
   - Guide.card(o)  : 멈추고 설명한다. 아무 데나 누르면 넘어간다(0.45초 뒤부터)
   - Guide.force(o) : 밝은 곳만 누를 수 있다(강제 터치). 누르면 그 버튼이 실제로 눌리고 다음으로 간다
   - Guide.chip(t)  : 판 안에서 '지금 할 일' 알약(위쪽). chipDone()이면 초록 체크 뒤 사라진다
   - Guide.tip(o)   : v68 판 안 말풍선. 멈추지 않고 주인공 머리 위에 짧은 말 + 누를 곳 테두리(tipHide로 닫음)
   - Guide.run(steps, onEnd) : 로비 안내를 차례로. 걸음마다 대상이 나타나길 기다리고, 4초 안에 없으면 건너뛴다(절대 멈춰 서지 않게)
   o = { sel | el | rect{x,y,w,h}(무대 기준 px), text, round, pad, onDone, name } */
const Guide = (() => {
  const $id = id => document.getElementById(id), stage = $id('stage');
  const root = document.createElement('div'); root.id = 'guide';
  root.innerHTML = `<i class="g-hole"></i><i class="g-b g-bt"></i><i class="g-b g-bb"></i><i class="g-b g-bl"></i><i class="g-b g-br"></i><i class="g-catch"></i>
    <i class="g-ring"></i><i class="g-hand"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 6c3.3 0 6 2.7 6 6v15.5l2.2-.4c2.3-.4 4.5.6 5.7 2.4 2-.9 4.5-.4 6 1.300 1 .2 2.900 1.100 4.100 2.600C50.400 35.900 52 38.800 52 42v4c0 8.800-7.200 16-16 16h-4c-5.300 0-10.200-2.600-13.200-7L9.700 41.600c-1.700-2.500-1.100-5.900 1.300-7.700 2.300-1.700 5.500-1.400 7.400.7l-.4.500V12c0-3.300 2.700-6 6-6z" fill="#fff" stroke="#1a1838" stroke-width="3" stroke-linejoin="round"/></svg></i>
    <div class="g-box"><img class="g-face" src="assets/god/hermes/big_bare.webp" alt=""><div class="g-tx"><b class="g-name oL">헤르메스</b><p class="g-p"></p><small class="g-more">화면을 누르면 계속</small></div></div>
    <div class="g-chip"><i></i><span class="oL"></span></div><button class="g-skip" type="button">건너뛰기</button>
    <i class="g-tring"></i><div class="g-tip"><p></p></div>`;
  stage.appendChild(root);
  const q = c => root.querySelector(c), hole = q('.g-hole'), ring = q('.g-ring'), hand = q('.g-hand'), box = q('.g-box'), ptx = q('.g-p'), more = q('.g-more'), chipEl = q('.g-chip'), skip = q('.g-skip');
  const B = { t: q('.g-bt'), b: q('.g-bb'), l: q('.g-bl'), r: q('.g-br') }, catcher = q('.g-catch');
  let cur = null, chipT = 0, seq = null, lockUntil = 0, follow = 0, armed = false;
  const sRect = () => stage.getBoundingClientRect();
  function rectOf(o) {
    if (o.rect) return typeof o.rect === 'function' ? o.rect() : o.rect;
    const el = o.el || (o.sel && document.querySelector(o.sel)); if (!el) return null;
    const r = el.getBoundingClientRect(), s = sRect(); if (!r.width || !r.height) return null;
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  }
  function place() {
    if (!cur) return;
    const s = sRect(), W = s.width, H = s.height, u = W / 100, r0 = rectOf(cur);
    const pad = (cur.pad !== undefined ? cur.pad : 1.2) * u;
    const r = r0 ? { x: r0.x - pad, y: r0.y - pad, w: r0.w + pad * 2, h: r0.h + pad * 2 } : { x: W / 2, y: H * .42, w: 0, h: 0 };
    const rad = cur.round ? Math.max(r.w, r.h) : 2.4 * u;
    const set = (el, x, y, w, h) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; };
    set(hole, r.x, r.y, r.w, r.h); hole.style.borderRadius = rad + 'px';
    set(ring, r.x, r.y, r.w, r.h); ring.style.borderRadius = rad + 'px'; ring.style.display = r0 ? '' : 'none';
    set(B.t, 0, 0, W, r.y); set(B.b, 0, r.y + r.h, W, H - r.y - r.h); set(B.l, 0, r.y, r.x, r.h); set(B.r, r.x + r.w, r.y, W - r.x - r.w, r.h);
    /* v86(2026-12-21 오너 '손가락이 실제 누를 곳과 어긋난다'): 예전에는 밝힌 곳 아래 끝(여백 포함)을 가리켜 손가락 끝이 단추 밖(시작 단추 1px 아래 · 탭 위 끝 · 강화 단추 아래)에 있었다.
       이제 손가락 끝(그림 속 검지 끝 = 가로 37.5% · 세로 9.4%)이 단추 가운데(조금 아래)에 닿고, 손은 아래로 늘어진다. 아래에 손 둘 자리가 없으면 위에서 거꾸로(끝 = 26.5% · 90.6%) */
    const hs = 11 * u, tx = r0 ? r0.x + r0.w / 2 : 0, ty = r0 ? r0.y + r0.h / 2 + Math.min(r0.h * .12, 1.5 * u) : 0, below = ty + hs * .92 < H - 1 * u;
    hand.style.display = r0 && cur.hand !== false ? '' : 'none'; hand.style.width = hand.style.height = hs + 'px';
    hand.style.left = (tx - hs * (below ? .375 : .265)) + 'px'; hand.style.top = (ty - hs * (below ? .094 : .906)) + 'px'; hand.classList.toggle('flip', !below);
    // 말풍선: 밝은 곳이 화면 아래쪽이면 위에, 아니면 아래에
    box.style.display = cur.text ? '' : 'none';
    if (cur.text) {
      const bh = box.offsetHeight || 18 * u, cy = r.y + r.h / 2, gap = (r0 ? 15 : 0) * u;
      let top = !r0 ? H * .4 - bh / 2 : cy > H * .52 ? r.y - bh - gap : r.y + r.h + gap;
      top = Math.max(s.top < 0 ? 0 : 9 * u, Math.min(H - bh - 4 * u, top));
      // 말풍선이 밝은 곳을 덮으면 반대쪽으로
      if (r0 && top < r.y + r.h && top + bh > r.y) top = cy > H / 2 ? Math.max(9 * u, r.y - bh - 3 * u) : Math.min(H - bh - 4 * u, r.y + r.h + 3 * u);
      box.style.top = top + 'px';
    }
  }
  function open(o, mode) {
    cur = Object.assign({ mode }, o); lockUntil = performance.now() + (mode === 'card' ? (o.lock || 800) : 250);   // 설명 카드는 0.8초 동안 넘어가지 않는다(버튼을 연타하던 손에 읽기도 전에 넘어가지 않게)
    armed = false;   // v99 위 주석에 같이 먹혀 안 돌던 줄: 앞 카드에서 누른 채 남은 표시로 새 카드가 바로 넘어가지 않게
    ptx.innerHTML = o.text || ''; q('.g-name').textContent = o.name || '헤르메스';
    more.style.display = mode === 'card' ? '' : 'none';
    root.className = 'on ' + mode + (o.dim === false ? ' nodim' : '');
    skip.style.display = seq ? '' : 'none';
    place(); cancelAnimationFrame(follow);
    const tick = () => { if (!cur) return; place(); follow = requestAnimationFrame(tick); }; follow = requestAnimationFrame(tick);   // 대상이 움직이거나 화면이 바뀌어도 따라간다
    if (typeof sfx !== 'undefined' && sfx.tap) sfx.tap();
  }
  function close() { cur = null; cancelAnimationFrame(follow); root.classList.remove('on', 'card', 'force', 'nodim'); }
  function done() { const c = cur; if (!c) return; close(); if (c.onDone) c.onDone(); }
  // 설명 카드: 아무 데나 누르면 넘어간다
  // (카드가 뜨기 전부터 누르고 있던 손가락을 떼는 것은 세지 않는다: 카드가 뜬 뒤 새로 누른 탭만 인정)
  const anyDown = e => { if (!cur || cur.mode !== 'card') return; e.preventDefault(); e.stopPropagation(); armed = performance.now() >= lockUntil; };
  const anyTap = e => { if (!cur || cur.mode !== 'card') return; e.preventDefault(); e.stopPropagation(); if (!armed) return; armed = false; done(); };
  for (const el of [catcher, B.t, B.b, B.l, B.r]) { el.addEventListener('pointerdown', anyDown); el.addEventListener('pointerup', anyTap); }
  // 강제 터치: 밝은 곳을 누른 '진짜' 누르기를 그대로 통과시키고, 그 직후 다음 걸음으로
  document.addEventListener('click', e => {
    if (!cur || cur.mode !== 'force') return;
    if (e.target === skip) return;
    const r = rectOf(cur), s = sRect(), x = e.clientX - s.left, y = e.clientY - s.top;
    const inside = r && x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6;
    if (!inside || performance.now() < lockUntil) { e.preventDefault(); e.stopPropagation(); hand.classList.remove('nudge'); void hand.offsetWidth; hand.classList.add('nudge'); return; }
    setTimeout(done, 40);
  }, true);
  for (const k in B) B[k].addEventListener('pointerdown', e => { if (cur && cur.mode === 'force') { e.preventDefault(); e.stopPropagation(); } });
  skip.addEventListener('click', e => { e.stopPropagation(); const s = seq; seq = null; close(); if (s && s.onEnd) s.onEnd(true); });
  addEventListener('resize', place);

  /* 로비 안내 차례: steps = [{ sel, text, mode: 'force' | 'card', pre(), wait(), round, pad, skipIf() }] */
  function run(steps, onEnd) {
    seq = { steps, i: -1, onEnd };
    const next = () => {
      const S = seq; if (!S) return; S.i++;
      if (S.i >= S.steps.length) { seq = null; close(); if (onEnd) onEnd(false); return; }
      const st = S.steps[S.i]; if (st.skipIf && st.skipIf()) { next(); return; }
      if (st.pre) st.pre();
      const t0 = performance.now(), limit = st.limit || 4000;
      const poll = () => {
        if (seq !== S) return;
        if (st.skipIf && st.skipIf()) { next(); return; }
        const ready = (!st.wait || st.wait()) && (!st.sel || rectOf(st));
        if (ready) {
          if (st.sel) { const el = document.querySelector(st.sel); if (el && el.scrollIntoView && st.scroll !== false) try { el.scrollIntoView({ block: 'center' }); for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) if (q.scrollTop && getComputedStyle(q).overflowY !== 'auto' && getComputedStyle(q).overflowY !== 'scroll') q.scrollTop = q.scrollLeft = 0; } catch (e) {} }   // v102 넘침을 숨긴 판(#stage · 상자 화면)까지 밀려 올라가 단추가 엇나가고, 첫 상자가 안 닫힌 채 안내가 끝나던 것
          setTimeout(() => { if (seq !== S) return; if (st.call) { st.call(next); return; } open(Object.assign({}, st, { onDone: () => { if (st.after) st.after(); setTimeout(next, st.gap || 260); } }), st.mode || 'force'); watch(S, st); }, st.sel ? 120 : 0);
        } else if (performance.now() - t0 > limit) next();   // 대상이 끝내 없으면 건너뛴다
        else setTimeout(poll, 100);
      };
      poll();
    };
    /* v84(2026-12-18) 강제 터치 걸음에서 누를 곳이 0.6초 넘게 사라지면(톡톡 두 번 눌러 창이 닫힘 등) st.recover()로 되살리고(두 번까지),
       없거나 안 되면 다음 걸음으로. 전에는 사라진 단추를 기다리며 화면을 막아 '건너뛰기'만 눌렸다(12/17 판 밖 호흡 봇 · 첫 로비 '한 번에 강화') */
    const watch = (S, st) => {
      if ((st.mode || 'force') !== 'force') return;
      const o = cur; let lost = 0, tries = 0;
      const chk = () => {
        if (seq !== S || cur !== o) return;
        if (rectOf(o)) lost = 0;
        else if ((lost += 150) >= 600) {
          lost = 0;
          if (st.recover && tries++ < 2) st.recover();
          else { close(); next(); return; }
        }
        setTimeout(chk, 150);
      };
      setTimeout(chk, 150);
    };
    next();
  }
  /* v68 N17 판 안 말풍선(멈추지 않는다): 주인공 머리 위에 짧은 말 + (있으면) 눌러야 할 곳에 깜박이는 테두리.
     o = { text, anchor: () => rect(말풍선이 붙을 곳, 보통 주인공), at: () => rect | null(테두리), round } */
  const tipEl = q('.g-tip'), tipP = q('.g-tip p'), tring = q('.g-tring');
  let tipO = null, tipRaf = 0;
  function tipPlace() {
    if (!tipO) return;
    const s = sRect(), W = s.width, u = W / 100, a = tipO.anchor && tipO.anchor();
    if (a) {
      const bw = tipEl.offsetWidth, bh = tipEl.offsetHeight, cx = a.x + a.w / 2;
      const x = Math.max(3 * u, Math.min(W - bw - 3 * u, cx - bw / 2));
      let y = a.y - bh - 2.2 * u; const below = y < 24 * u; if (below) y = a.y + a.h + 2.2 * u;   // 위쪽 알약 · 체력 막대와 겹치면 아래로
      tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px'; tipEl.style.setProperty('--tx', Math.max(3 * u, Math.min(bw - 3 * u, cx - x)) + 'px'); tipEl.classList.toggle('below', below);
    }
    const r = tipO.at && tipO.at();
    tring.style.display = r ? 'block' : 'none';
    if (r) { const pad = 1.2 * u, x0 = Math.max(1.2 * u, r.x - pad), x1 = Math.min(W - 1.2 * u, r.x + r.w + pad);   // 화면 밖으로 나간 테두리는 화면 안쪽에서 끊는다
      tring.style.left = x0 + 'px'; tring.style.top = (r.y - pad) + 'px'; tring.style.width = Math.max(0, x1 - x0) + 'px'; tring.style.height = (r.h + pad * 2) + 'px'; tring.style.borderRadius = (tipO.round ? Math.max(r.w, r.h) : 2.4 * u) + 'px'; }
  }
  function tip(o) {
    tipO = o; tipP.innerHTML = o.text || ''; tipEl.className = 'g-tip'; void tipEl.offsetWidth; tipEl.className = 'g-tip on';
    cancelAnimationFrame(tipRaf); const tick = () => { if (!tipO) return; tipPlace(); tipRaf = requestAnimationFrame(tick); }; tick();
  }
  function tipHide() { tipO = null; cancelAnimationFrame(tipRaf); tipEl.className = 'g-tip'; tring.style.display = 'none'; }
  function chip(text) { clearTimeout(chipT); chipEl.querySelector('span').textContent = text; chipEl.className = 'g-chip on'; }
  function chipDone(text) { chipEl.querySelector('span').textContent = text || '잘했어요!'; chipEl.className = 'g-chip on ok'; if (typeof sfx !== 'undefined' && sfx.reward) sfx.reward(); clearTimeout(chipT); chipT = setTimeout(() => { chipEl.className = 'g-chip'; }, 1100); }
  function chipHide() { clearTimeout(chipT); chipEl.className = 'g-chip'; }
  return { card: o => { tipHide(); open(o, 'card'); }, force: o => open(o, 'force'), close, run, chip, chipDone, chipHide, tip, tipHide, get tipText() { return tipO ? tipP.textContent : ''; }, get active() { return !!cur; }, state() { return cur ? { mode: cur.mode, rect: rectOf(cur), text: cur.text || '', sel: cur.sel || '' } : null; }, get running() { return !!seq; }, stop() { seq = null; close(); chipHide(); tipHide(); } };
})();
