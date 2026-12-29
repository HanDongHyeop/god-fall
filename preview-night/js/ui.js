/* 로비 UI: 궁수의 전설 2 구성(위쪽 재화 띠 · 아래 5칸 메뉴 · 장비 6칸 · 대장간 · 상자). 게임 규칙은 meta.js에 있고 여기는 화면만 다룬다 */
'use strict';
const uiIcon = n => `assets/ui/${n}.webp`;
const starImg = on => `<img class="star ${on ? 'on' : ''}" src="assets/ui/star_${on ? 'on' : 'off'}.webp" alt="">`;   // v90 챕터 별
/* v87-night 흐름서 M-26 숙련 초상 테두리: 감싸는 상자(.mfw)의 안쪽으로 그림의 창이 kx · ky만큼 들어오게 맞춘다(창 둘레 띠가 초상 가장자리를 살짝 덮음).
   가로 · 세로 비율을 따로 맞추므로 상자가 세로로 길면 그림도 조금 길어진다(신 칸 1.08 → 약 4%). 위치 · 크기만 코드, 그림은 오너 승인 그림 그대로 */
const mframe = (t, kx = .06, ky = .10, cls = '') => { const w = MFRAME_WIN[t]; if (!w) return ''; const W = (1 - 2 * kx) / (w[2] - w[0]), H = (1 - 2 * ky) / (w[3] - w[1]), f = x => (x * 100).toFixed(2) + '%';
  return `<span class="mfw f${t} ${cls}"><img class="mfr" src="${uiIcon('mframe_' + t)}" alt="" style="left:${f(kx - w[0] * W)};top:${f(ky - w[1] * H)};width:${f(W)};height:${f(H)}"></span>`; };
/* v87-night 검토 반영: 작은 테두리 그림만 두면 빈 체크칸처럼 읽힘 → 그 신의 얼굴을 넣은 작은 초상(로비 프로필과 같은 얼굴 자르기) */
const mframeMini = (id, t) => `<span class="mfmini"><span class="avc"><img src="assets/god/${id}/big_bare.webp" alt=""></span>${mframe(t, .04, .04)}</span>`;
const GODS_PLANNED = 12;   // 캐릭터 칸 수(지금 6 + 앞으로 만들 6). 새 신을 넣으면 '준비 중' 칸이 하나씩 줄어든다
const CX_OLD = /[?&]open=old(?:&|$)/.test(location.search);   // 상자 · 판 밖 연출 예전 모습(?open=old). chest.js도 씀
const RANK_BG = { '희귀': ['#4a7fe0', '#213a86'], '영웅': ['#9150d6', '#45207a'], '전설': ['#d9962e', '#713f10'] };   // 카드 바탕(위·아래)
/* 터지는 빛: 고리 하나와 불꽃 n개. 무대 좌표로 맨 위에 그리고 저절로 사라진다 */
function sparkBurst(el, col, n = 14, size = 1) {
  const st = $('stage').getBoundingClientRect(), r = el.getBoundingClientRect(), w = document.createElement('div'); w.className = 'burst';
  w.style.left = (r.left + r.width / 2 - st.left) + 'px'; w.style.top = (r.top + r.height / 2 - st.top) + 'px'; w.style.setProperty('--c', col);
  let h = `<i class="brg" style="--s:${size}"></i><i class="brg b2" style="--s:${size * 1.4}"></i>`;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, d = (14 + Math.random() * 16) * size; h += `<b class="spk" style="--x:${(Math.cos(a) * d).toFixed(1)};--y:${(Math.sin(a) * d).toFixed(1)};animation-delay:${Math.round(Math.random() * 70)}ms"></b>`; }
  w.innerHTML = h; $('stage').append(w); setTimeout(() => w.remove(), 900);
}
/* v103 숫자 굴리기: from → to를 ms 동안(끝은 늘 정확한 값) */
function rollNum(el, from, to, ms, f) { const t0 = performance.now(), tick = () => { if (!el.isConnected && performance.now() - t0 > 50) return; const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = f(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(tick); }; el.textContent = f(from); requestAnimationFrame(tick); setTimeout(() => { el.textContent = f(to); }, ms + 60); }
function powerPill(p0, p1) {
  if (p1 === p0) return; const old = document.querySelector('.powpill'); if (old) old.remove();
  const el = document.createElement('div'), up = p1 > p0; el.className = 'powpill oL'; el.innerHTML = `<img src="${uiIcon('cur_power')}" alt=""><span>${p1}</span><em class="${up ? '' : 'dn'}">${up ? '▲' : '▼'}${Math.abs(p1 - p0)}</em>`;
  const pw = !CX_OLD && document.querySelector('#topbar .pw'), pr = pw && pw.getBoundingClientRect();
  if (pr && pr.width) { const S = $('stage').getBoundingClientRect(), n = el.children[1]; el.classList.add('at'); el.style.left = pr.left - S.left + 'px'; el.style.top = pr.top - S.top + 'px'; el.style.height = pr.height + 'px'; rollNum(n, p0, p1, 420, v => String(v)); $('stage').append(el); setTimeout(() => el.remove(), 1400); return; }   /* v103 흐름서 M-53: 바뀐 숫자가 제자리에서 구른다 */
  $('stage').append(el); setTimeout(() => el.remove(), 1300);
}
const fmt = n => n >= 999950 ? (n / 1e6).toFixed(1) + 'M' :   // v77 999,999가 '1000.0K'로 보이던 것(검토 지적) → 1.0M
   n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n));
const itemIconSrc = it => uiIcon(Meta.iconOf(it));
const gradeVars = g => `--c:${GRADES[g].color};--d:${GRADES[g].dark};--h:${GRADES[g].hi}`;
/* v36 장비 칸: 등급색 보석 바탕(class g0~g7). 새 장비 = 왼쪽 위 빨간 점, 지금보다 좋음 = 오른쪽 위 초록 화살표(칸 안), S·SS = 왼쪽 위 문장.
   신 전용 무기는 흑백·얼굴 말풍선 대신 칸 아래 띠에 신 이름(지금 출전한 신이면 금빛) — RPG의 '착용 조건' 표기 */
function itemTile(it, extra = '', tag = 'button') {
  const mini = extra.includes('mini'), w = GEAR[it.d].slot === 'weapon', better = !mini && !Meta.isEquipped(it.uid) && Meta.isBetter(it);
  const own = w && !extra.includes('noown') ? `<span class="it-own ${it.god === Meta.s.god ? 'me' : ''}">${GOD_BY[it.god].name}</span>` : '';
  const sb = it.g >= GRADE_S ? `<span class="it-s">${GRADES[it.g].name}</span>` : '';
  return `<${tag} class="it g${it.g} ${w && own ? 'wp' : ''} ${extra}" ${tag === 'button' ? `data-uid="${it.uid}"` : ''} style="${gradeVars(it.g)}"><img src="${itemIconSrc(it)}" alt="">${sb}${own}${it.isNew && !mini && !sb ? '<span class="it-new"></span>' : ''}${better ? '<span class="it-up"></span>' : ''}</${tag}>`;
}
/* 탭 전환 렉(2026-11-12 v30): 탭을 누를 때마다 화면 전체를 innerHTML로 다시 만들어 그림이 새로 풀리는 동안 비어 보였다.
   같은 내용이면 손대지 않고(그림·스크롤 그대로), 장비 탭의 캐릭터·장비 두 화면은 따로 들고 있다가 갈아 끼운다 */
let warmExisting = null;
/* v101(오너 2026-12-28): 신을 누르거나 임무를 받거나 재능을 올리면 화면을 새로 만들어 목록이 맨 위로 튀었다 → 같은 화면(view 이름이 같음)이면 보던 자리를 돌려놓는다. 탭 · 정렬을 바꾸면 view가 달라져 맨 위부터 */
const setHTML = (el, h, view = '') => {
  if (el._h === h) return false;
  const at = el._view === view ? [...el.querySelectorAll('.scroll')].map(x => x.scrollTop) : [];
  el._h = h; el._view = view;
  if (!warmExisting) {
    el.innerHTML = h;
    if (at.some(Boolean)) el.querySelectorAll('.scroll').forEach((x, i) => { if (at[i]) x.scrollTop = at[i]; });
    return true;
  }
  // 이미 받아 둔 그림은 숨은 탭을 미리 그릴 때 다시 요청하지 않는다.
  const template = document.createElement('template');
  template.innerHTML = h;
  for (const im of template.content.querySelectorAll('img[src]')) {
    if (warmExisting.has(new URL(im.getAttribute('src'), location.href).href)) im.loading = 'lazy';
  }
  el.replaceChildren(template.content);
  return true;
};
const UI = {
  tab: 'battle', sub: 'gear', chapterView: 0, sort: 'grade',
  boot() {
    Meta.tick(); this.pressFx();
    sfx.muted = !!Meta.s.opt.mute;
    sfx.bgmVol = Meta.s.opt.bgmVol == null ? (Meta.s.opt.bgm === false ? 0 : .34) : Meta.s.opt.bgmVol;
    sfx.sfxVol = Meta.s.opt.sfxVol == null ? .5 : Meta.s.opt.sfxVol;
    this.chapterView = Meta.s.chapter;
    this.buildNav(); this.go('battle');
    $('tver').textContent = verText();   // v38.1 타이틀 아래 빌드 표시(폰에 새 버전이 들어왔는지 눈으로 확인)
    $('tver').hidden = !!window.GF_RELEASE_MODE;
    document.body.classList.toggle('release-mode', !!window.GF_RELEASE_MODE);
    const dev = /[?&]dev=1/.test(location.search);
    if (dev) { $('gear').style.display = 'block'; }
    $('pause').onclick = () => this.pause();
    $('bLearned').onclick = () => this.popup(`<div class="card-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">얻은 능력</div><button class="x" data-close>✕</button>${learnedHTML()}</div>`);
    setInterval(() => { if ($('lobby').classList.contains('on')) { Meta.tick(); this.refreshTop(); } }, 5000);
    // 타이틀: 첫 터치에서 오디오를 깨우고 로비로
    const enter = () => { UI.cover(); $('mTitle').classList.remove('on'); $('lobby').classList.add('on'); };
    const lobbyMusic = () => { if (!runPending && $('lobby').classList.contains('on')) sfx.bgmFor('lobby'); };
    // 타이틀(로고)을 누르면 매번 인트로(js/intro.js)부터 시작한다(핍의 젤리광산처럼, 건너뛰기 있음). 한 번도 판을 안 한 사람은 인트로의 다이브가 그대로 챕터 1 낙하로 이어진다
    // 자동 시험에서 로비로 바로 가려면 window.__skipIntro 또는 localStorage gf_skipIntro=1
    // v38 새 계정(저장 없음 · 판을 해 본 적 없음)은 타이틀을 누를 때 첫 플레이 흐름을 켠다: 튜토리얼 판 → 챕터 1 → 로비 안내. 자동 시험(인트로 건너뛰기)은 켜지 않는다
    const go = () => {
      sfx.init(); sfx.card(); $('mTitle').onclick = null;
      if (Meta.isNew && !Meta.s.seenTip && !noIntro() && !Meta.s.ftue) { Meta.s.ftue = { stage: 0, high: 0, tips: {} }; Meta.s.unl = { on: 1 }; Meta.begStart(); }   // v69 N13 새 계정만 기능을 하나씩 연다
      if (typeof Intro !== 'undefined' && !noIntro()) {
        const fresh = !Meta.s.seenTip;
        Intro.play(() => {
          Meta.s.introSeen = true; Meta.save(); enter();
          const f = Meta.s.ftue;
          if (f && f.stage === 0) startTutorial({ chapter: 0 });
          else if (f && f.stage === 1) this.ftueLobby();
          else if (fresh) { this.chapterView = 0; this.render(); this.start(); }
          else this.unlockFlow();
          lobbyMusic();
        });
        return;
      }
      enter(); lobbyMusic();
    };
    const firstImages = [...imageLoads.entries()].filter(([, load]) => !load.deferred).map(([im]) => im);
    firstImages.push(...document.querySelectorAll('#mTitle img, #s_battle img, #topbar img, #nav img'));
    const titleImages = [...new Map(firstImages.map(im => [im.src, im])).values()];
    let preloadDone = false, ready = false;
    const preload = preloadGame(noIntro()).then(() => { preloadDone = true; updateTitle(); });
    // 첫 화면은 1단 그림 85% 또는 15초. 그림이 도착하면 다음 간격을 기다리지 않고 확인한다.
    const wait0 = performance.now();
    const updateTitle = () => {
      if (ready) return;
      const ratio = titleImages.filter(im => im.complete).length / titleImages.length;
      ready = (ratio >= .85 || performance.now() - wait0 > 15000) && (!noIntro() || preloadDone);
      this.loadProgress($('tgo'), $('tbar'), Math.min(99, Math.round(ratio * 100)), ready, Math.min(100, Math.round(ratio / .85 * 100)));
      if (ready) {
        clearInterval(wait);
        for (const im of titleImages) {
          im.removeEventListener('load', updateTitle);
          im.removeEventListener('error', updateTitle);
        }
        $('mTitle').onclick = () => {
          if (noIntro() && !preloadDone) { sfx.init(); $('mTitle').onclick = null; preload.then(go); }
          else go();
        };
      }
    };
    const wait = setInterval(updateTitle, 120);
    for (const im of titleImages) {
      if (im.complete) continue;
      im.addEventListener('load', updateTitle);
      im.addEventListener('error', updateTitle);
    }
    updateTitle();
    addEventListener('beforeunload', () => Meta.save());
  },
  /* v77 흐름서 M-06 모자람(E7): 누른 단추가 좌우로 0.2초 떨리고(±6px · 0.32초), 모자란 재화 칸(energy · gold · gem)이 같은 박자로 떨리며 숫자가 0.5초 밝은 빨강. 소리 · 알림 글은 부르는 쪽 그대로 */
  /* v86(2026-12-21 오너 '잠긴 단추 떨림이 가운데가 아니라 왼쪽으로 치우친다 · 만들다 만 것 같다', 흐름서 M-21): 자리 잡기를 transform: translate(-50%, -50%)로 하는 부품(잠긴 챕터 이유 글 등)에
     크기(scale)를 키우면 크기 기준점이 '자리 잡기 전' 상자 가운데라 부품이 왼쪽 · 위로 밀렸다(이유 글 폭 225px × 1.1배 → 왼쪽 11px). 크기 기준점을 지금 보이는 가운데로 옮긴다 */
  ctrO(el) { try { const t = el && getComputedStyle(el).transform; if (!t || t === 'none') return; const m = new DOMMatrix(t); if (Math.abs(m.a - 1) > .001 || Math.abs(m.b) > .001 || Math.abs(m.d - 1) > .001 || (!m.e && !m.f)) return; el.style.transformOrigin = (el.offsetWidth / 2 + m.e) + 'px ' + (el.offsetHeight / 2 + m.f) + 'px'; } catch (_) {} },
  lack(btn, key) {
    const sh = el => { if (el && el.animate) el.animate([0, -9, 9, -9, 9, -7, 7, -3, 0].map(x => ({ translate: `${x}px 0` })), { duration: 600, easing: 'ease-out' }); };   /* v86 transform → translate 속성: 부품의 원래 자리 잡기(transform)를 덮어쓰지 않는다 */   /* F11(2026-12-16 밤) 검토 '0.1초 캡처에 거의 안 잡힘 1점' → ±9px(흐름서 M-21 F11) */   // F10(2026-12-16) 최종 채점 '폰에서 흔들림이 1~2프레임뿐' → ±6px 2번 반 0.32초 → ±7px 3번 0.45초(흐름서 M-21)
    sh(btn); if (btn && btn.classList) { btn.classList.remove('lack'); void btn.offsetWidth; btn.classList.add('lack'); clearTimeout(btn._lk); btn._lk = setTimeout(() => btn.classList.remove('lack'), 520); }   // 단추의 값(가격)도 0.5초 빨강
    const i = { energy: 0, gold: 1, gem: 2 }[key], chip = i === undefined ? null : ($('topbar') || document).querySelectorAll('.cur')[i];
    if (chip) { sh(chip); chip.classList.remove('lack', 'bump'); void chip.offsetWidth; chip.classList.add('lack'); clearTimeout(chip._lk); chip._lk = setTimeout(() => chip.classList.remove('lack'), 520); }
    this.nextHint(key);   // v78 F04 흐름서 M-06: 떨림 뒤 얻는 곳 탭이 숨 쉼
  },
  /* v78 F04: 꺼진 강화 단추의 이유(M-21 data-why · data-next) */
  upWhy(slot, god) { const c = Meta.upgradeCost(slot, god), s = Meta.s; if (!Meta.equipped(slot, god)) return ''; if (Meta.levelOf(slot, god) >= Meta.lvCap(slot)) return 'data-why="최대 강화입니다"'; if (s.gold < c.gold) return `data-why="골드가 모자랍니다. 전투와 상점 골드 주머니에서 얻습니다" data-next="gold"`; if (s.scrolls[slot] < c.scroll) return `data-why="두루마리가 모자랍니다. 상점 상자에서 얻습니다" data-next="scroll"`; return ''; },
  /* v78 F04(흐름서 M-06 모자람 뒤 다음 할 일): 0.35초 뒤 얻는 곳 아래 탭 아이콘이 두 번 숨 쉼(1.0 → 1.18배 × 2, 1.0초). 보석 = 임무, 에너지 · 골드 · 주문서 = 상점. 지금 탭 · 잠긴 탭이면 안 함 */
  /* v78b: 아래 탭 아이콘 숨 쉼(n번, 지연 ms) — nextHint(F04) · 상자 확인 뒤 장비 탭(F07) 공통. 지금 탭 · 잠긴 탭이면 안 함 */
  tabPing(tab, n = 1, delay = 0) { if (!tab || tab === this.tab) return; const b = document.querySelector(`#nav .nb[data-tab="${tab}"]`); if (!b || b.classList.contains('lock')) return; const im = b.querySelector('img'); if (!im || !im.animate) return; const up = { scale: '1.28', translate: '0 -5px', filter: 'brightness(1.45)' }, dn = { scale: '1', translate: '0 0', filter: 'brightness(1)' }, kf = [dn]; for (let i = 0; i < n; i++) kf.push(up, dn); try { im.animate(kf, { duration: 550 * n, delay, easing: 'ease-in-out' }); } catch (_) {} },
  nextHint(key) { const tab = { gem: 'quest', energy: 'shop', gold: 'shop', scroll: 'shop' }[key]; if (!tab || tab === this.tab) return; const b = document.querySelector(`#nav .nb[data-tab="${tab}"]`); if (!b || b.classList.contains('lock')) return; const im = b.querySelector('img'); if (im && im.animate) try { this.ctrO(im); im.animate([{ scale: '1', translate: '0 0', filter: 'brightness(1)' }, { scale: '1.28', translate: '0 -5px', filter: 'brightness(1.45)' }, { scale: '1', translate: '0 0', filter: 'brightness(1)' }, { scale: '1.28', translate: '0 -5px', filter: 'brightness(1.45)' }, { scale: '1', translate: '0 0', filter: 'brightness(1)' }], { duration: 1100, delay: 350, easing: 'ease-in-out' }); /* 검토(2026-12-14): 1.18배는 '!' 다섯 개 사이에서 안 도드라짐 → 1.28배 + 5px 들림 + 밝게 */  } catch (_) {} },
  /* v80 F12(흐름서 M-22 · M-23): 아직 못 받는 상자를 누르면 그 상자 위에 든 보상을 작은 말풍선으로(알림 판 부품, 하나만 · 1.8초) */
  rwTip(el, rw, head, left) {
    const S = $('stage'); if (!S || !el) return; if (this._tip) this._tip.remove(); clearTimeout(this._tipT);
    const d = document.createElement('div'); d.className = 'rw-tip oL'; d.innerHTML = `<b>${head}${left ? `<small>${left}</small>` : ''}</b>${this.rwHtml(rw).map(([ic, x]) => `<span><img src="${uiIcon(ic)}" alt="">${x}</span>`).join('')}`; S.appendChild(d); this._tip = d;
    const sr = S.getBoundingClientRect(), r = el.getBoundingClientRect(), box = (el.closest('.card-pop, .screen') || S).getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight, lo = Math.max(4, box.left - sr.left + 6), hi = Math.min(sr.width - 4, box.right - sr.left - 6) - w, x = Math.max(lo, Math.min(hi, r.left + r.width / 2 - sr.left - w / 2)), y = Math.max(4, r.top - sr.top - h - 6);   /* F12 60장/초 채점(2026-12-17) '도전 창 말풍선이 판 테 밖 화면 끝까지 삐져나감' → 누른 상자가 든 창 안에 가둔다 */
    d.style.left = x + 'px'; d.style.top = y + 'px'; const im = el.querySelector('img'); if (im && im.animate) im.animate([[0, 0], [-4, -6], [4, -6], [-3, -5], [3, -3], [0, 0]].map(([v, u]) => ({ translate: `${v}px ${u}px` })), { duration: 300, easing: 'ease-out' });   /* F12 60장/초 채점 '떨림이 손가락 아래라 안 보임(반응 1)' → 6px 들려서 떨림(손가락 위로 보이게) */   /* 채점 '누른 상자에 반응 없음' → 상자가 '아직 안 됨' 떨림(M-21 꺼진 단추와 같은 ±4px 0.26초) */ if (d.animate) d.animate([{ scale: '.8', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 120, easing: 'ease-out' });
    this._tipT = setTimeout(() => { if (d.animate) d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).onfinish = () => d.remove(); else d.remove(); if (this._tip === d) this._tip = null; }, 1800);
  },
  tipOff() { document.querySelectorAll('.rw-tip').forEach(d => d.remove()); this._tip = null; },
  toast(t, ms = 1500) { const el = $('toast'); el.textContent = t; el.style.top = this.tab === 'gear' && $('lobby').classList.contains('on') && !$('pop').classList.contains('on') ? '42%' : '';   /* v111 장비 탭에서는 주인공 얼굴 대신 목록 위 */ el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); },
  /* v78 M-21 단추 누름(흐름서 09 M-21, 2026-12-13 밤): 판 밖 모든 단추 · 칸 · 카드가 같은 눌림.
     누르는 순간 0.05초 작아짐(작은 것일수록 더: 지름 50px 이하 0.90 · 90 이하 0.93 · 140 이하 0.95 · 그 위 0.97) → 떼면 0.16초 1.04배 넘쳤다 1.0(동작은 지금처럼 뗄 때 바로) / 밖으로 빠지거나 스크롤 = 0.1초 조용히 돌아옴.
     꺼진 단추(disabled)는 눌리지 않고 ±3px 0.22초 떨림 + empty(모자람 ±6px보다 작게), data-why가 있으면 이유를 알림 글로.
     크기는 CSS 'scale' 속성을 Web Animations로만 움직인다(기존 transform · 애니메이션과 겹치지 않음). 시험에서 window.__noPress로 끈다 */
  pressFx() {
    if (this._pressOn) return; this._pressOn = true;
    const SEL = 'button, .slot, .gc, .pcard', st = $('stage'); let cur = null;
    const ok = el => el && st.contains(el) && !el.closest('#tools, #gear') && el.id !== 'gear';
    const amt = el => { const r = el.getBoundingClientRect(), d = Math.sqrt(Math.max(1, r.width * r.height)); return d <= 50 ? .9 : d <= 90 ? .93 : d <= 140 ? .95 : .97; };
    const anim = (el, kf, o) => { try { if (el._pa) el._pa.cancel(); this.ctrO(el); el._pa = el.animate(kf, o); return el._pa; } catch (_) { return null; } };   /* v86 눌림 크기도 보이는 가운데 기준 */
    const back = (bounce) => { const c = cur; cur = null; if (!c) return; const a = anim(c.el, bounce ? [{ scale: String(c.s) }, { scale: '1.04', offset: .45 }, { scale: '1' }] : [{ scale: String(c.s) }, { scale: '1' }], { duration: bounce ? 160 : 100, easing: 'ease-out' }); if (a) a.onfinish = () => { if (c.el._pa === a) { a.cancel(); c.el._pa = null; } }; };
    document.addEventListener('pointerdown', e => {
      if (window.__noPress || (e.pointerType === 'mouse' && e.button)) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY), el = hit && hit.closest(SEL); if (!ok(el)) return;
      if (cur) back(false);
      if (el.disabled) {   // 꺼진 단추: 눌리는 척 대신 짧은 떨림 + 이유
        { const f0 = getComputedStyle(el).filter, b0 = f0 && f0 !== 'none' ? f0 + ' ' : '', fb = k => ({ filter: b0 + 'brightness(' + k + ')' }); anim(el, [fb(1), { ...fb(.38), offset: .25 }, { ...fb(1), offset: .5 }, { ...fb(.5), offset: .75 }, fb(1)], { duration: 460, easing: 'ease-in-out' }); }   /* v79e 재검토: 0.55 · 0.7 · 0.36초는 얕고 한 번만 보임 → 0.38 · 0.5 · 0.46초 */   // v79 F09(흐름서 M-21 '세 가지 안 됨'): 꺼진 단추 = 움직이지 않고 어두워짐 두 번(모자람 = 좌우 흔듦, 잠긴 기능 = 자물쇠 덜컥과 몸짓으로 갈림)
        const nd = el.dataset.nudge && document.querySelector(el.dataset.nudge);   // 이유가 화면에 이미 쓰여 있으면 알림을 또 띄우지 않고 그 글을 흔들어 가리킨다(E14 알림 한 곳)
        if (nd && nd.animate) try { this.ctrO(nd); nd.animate([{ scale: '1', translate: '0 0' }, { scale: '1.08', translate: '-5px 0', offset: .15 }, { scale: '1.08', translate: '5px 0', offset: .35 }, { scale: '1.06', translate: '-4px 0', offset: .55 }, { scale: '1.04', translate: '4px 0', offset: .75 }, { scale: '1', translate: '0 0' }], { duration: 460, easing: 'ease-in-out' }); } catch (_) {}   /* v86 제자리 좌우 대칭(±5 · ±4px) + 보이는 가운데 기준 크기 — 예전엔 크기 1.1배가 왼쪽으로 11px 밀어 '왼쪽으로만' 떨렸다 */
        sfx.init(); sfx.empty(); if (el.dataset.why && !nd) this.toast(el.dataset.why); if (el.dataset.next) this.nextHint(el.dataset.next); return;
      }
      const s = amt(el); cur = { el, s, x: e.clientX, y: e.clientY, id: e.pointerId };
      anim(el, [{ scale: '1' }, { scale: String(s) }], { duration: 50, easing: 'ease-out', fill: 'forwards' });
    }, true);
    document.addEventListener('pointermove', e => { if (cur && e.pointerId === cur.id && Math.hypot(e.clientX - cur.x, e.clientY - cur.y) > 14) back(false); }, true);
    document.addEventListener('pointerup', e => { if (cur && e.pointerId === cur.id) back(true); }, true);
    document.addEventListener('pointercancel', () => back(false), true);
  },
  /* v78 M-21 '받기 → 완료': 다시 그린 뒤 새 '완료' 단추가 0.18초 흐린 0.85배 → 또렷한 1.0배로 자리 잡음 */
  /* v79d 흐름서 M-03 ⑤: 결과 창의 가장 좋은 장비 그림 하나가 0.45초 동안 아래 장비 탭으로 날아감(작아지며 빨라짐). 닿는 시각(ms)을 돌려줌 — 장비가 없거나 · 지금 장비 탭 · 잠긴 탭이면 날지 않고 120 */
  gearFly(box) {
    const src = box && box.querySelector('.ga-it .it img, .ga-it img'), b = document.querySelector('#nav .nb[data-tab="gear"]'), st = $('stage');
    if (!src || !b || this.tab === 'gear' || b.classList.contains('lock') || !st || !st.animate || !box.querySelector('.ga-it .it')) return 120;
    const L = st.getBoundingClientRect(), a = src.getBoundingClientRect(), t = (b.querySelector('img') || b).getBoundingClientRect();
    const c = document.createElement('img'); c.src = src.src; c.alt = ''; c.className = 'gear-fly'; c.style.cssText = `position:absolute;left:${a.left - L.left}px;top:${a.top - L.top}px;width:${a.width}px;height:${a.height}px;object-fit:contain;pointer-events:none;z-index:999`; st.appendChild(c);   /* v79e 재검토: z 80은 아래 탭 줄 뒤라 탭 130px 위에서 사라져 보였다 */
    const dx = t.left + t.width / 2 - (a.left + a.width / 2), dy = t.top + t.height / 2 - (a.top + a.height / 2), k = Math.max(.2, t.width / Math.max(1, a.width));
    try { const an = c.animate([{ translate: '0 0', scale: '1' }, { translate: '0 -12px', scale: '1.08', offset: .18, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { translate: `${dx}px ${dy}px`, scale: String(k) }], { duration: 450, fill: 'forwards' }); an.onfinish = an.oncancel = () => c.remove(); } catch (_) { c.remove(); return 120; }
    setTimeout(() => c.remove(), 900); return 430;
  },
  doneIn(root, sel) { const b = root && root.querySelector(sel); if (b && b.animate) try { this.ctrO(b); b.animate([{ opacity: .1, scale: '.6' }, { opacity: 1, scale: '1.15', offset: .55 }, { opacity: 1, scale: '1' }], { duration: 340, easing: 'ease-out' }); /* 검토(2026-12-14) 1점: 0.18초 · 0.85배는 안 읽힘 → 0.34초 · 0.6 → 1.15 → 1.0 */  } catch (_) {} },
  buildNav() {
    const items = [['shop', 'nav_shop', '상점'], ['gear', 'nav_gear', '장비'], ['battle', 'nav_battle', '전투'], ['quest', 'nav_quest', '임무'], ['talent', 'nav_talent', '재능']];
    $('nav').innerHTML = items.map(([k, ic, nm]) => `<button class="nb" data-tab="${k}"><img src="${uiIcon(ic)}" alt=""><span class="oL">${nm}</span><i class="nbadge" data-b="${k}"></i></button>`).join('');
    $('nav').onclick = e => { const b = e.target.closest('.nb'); if (!b) return; sfx.init(); if (b.classList.contains('lock')) { this.lockNudge(b, b.dataset.tab); return; } sfx.tap(); this.go(b.dataset.tab); };
    $('screens').innerHTML = items.map(([k]) => `<div class="screen" id="s_${k}"></div>`).join('');
    this.refreshTop();
  },
  /* 2단 뒤쪽에서 아직 열지 않은 탭과 신 그림을 미리 풀어 둔다. */
  warm() {
    const selector = '#screens img, #topbar img, #nav img';
    const firstArt = [...imageLoads].filter(([, load]) => !load.deferred).map(([im]) => im);
    const images = new Map([...firstArt, ...document.querySelectorAll(selector)].filter(ok).map(im => [im.src, im]));
    warmExisting = images;
    try {
      for (const k of ['shop', 'quest', 'talent']) if (k !== this.tab) this['r_' + k]();
      if (this.tab !== 'gear') {
        const sub = this.sub;
        this.sub = 'gods'; this.r_gear();
        this.sub = 'gear'; this.r_gear();
        this.sub = sub;
      }
      for (const s of $('screens').children) s.classList.toggle('on', s.id === 's_' + this.tab);
    } finally {
      warmExisting = null;
    }
    for (const im of document.querySelectorAll(selector)) {
      if (!images.has(im.src)) images.set(im.src, im);
    }
    for (const g of GODS) for (const pose of ['bare', 'armed']) {
      // 다른 신의 무장 그림은 장비 화면에서 그 신을 고를 때 받는다.
      if (pose === 'armed' && g.id !== Meta.s.god && g.id !== 'hephaestus') continue;
      const url = new URL(`assets/god/${g.id}/big_${pose}.webp`, location.href).href;
      if (images.has(url)) continue;
      const im = new Image();
      im.decoding = 'async';
      im.src = url;
      images.set(url, im);
    }
    this._warm = [...images.values()];   // 풀린 그림을 다시 쓸 수 있도록 붙잡아 둔다.
    return Promise.all(this._warm.map(im => im.decode ? im.decode().catch(() => {}) : null));
  },
  go(tab) { if (tab !== this.tab) { this._qAllDone = null; this._qo = null; this._qBar = null; } this.tab = tab; [...$('nav').children].forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); for (const s of $('screens').children) s.classList.toggle('on', s.id === 's_' + tab); this.render(); },
  render() { $('lobby').classList.toggle('early', Meta.early()); this['r_' + this.tab](); this.refreshTop(); },   /* v86 N25 챕터 1 전 새 계정: 잠긴 기능 자리 숨김(style.css #lobby.early) */
  refreshTop() {
    const s = Meta.s, st = Meta.stats();
    const mf = Meta.masteryFrame(s.god), mfNew = mf && (performance.now() < (this._mfPopTo || 0) || $('lobby').classList.contains('on') && !$('mResult').classList.contains('on') && Meta.masteryFrameSeen(s.god) && (this._mfPopTo = performance.now() + 700));   // 톡 도중 위쪽 칸을 다시 그려도(재화 숫자 등) 0.7초 동안은 톡 표시를 유지   // v87-night M-26 ⑤ 새 테두리는 로비가 보일 때 한 번 톡
    setHTML($('topbar'), `${mf ? `<button class="ava mf ${mfNew ? 'mfpop' : ''}" data-go="gods"><span class="avc"><img src="assets/god/${s.god}/big_bare.webp" alt=""></span>${mframe(mf, .05, .09)}</button>` : `<button class="ava" data-go="gods"><img src="assets/god/${s.god}/big_bare.webp" alt=""></button>`}<div class="tb-r"><div class="tb-1"><div class="cur oL"><img src="${uiIcon('cur_energy')}" alt="">${s.energy}/30</div><div class="cur oL"><img src="${uiIcon('cur_gold')}" alt="">${fmt(s.gold)}</div><div class="cur oL"><img src="${uiIcon('cur_gem')}" alt="">${fmt(s.gem)}</div></div><div class="tb-2"><span class="oL">${s.name}</span><span class="pw oL"><img src="${uiIcon('cur_power')}" alt="">${st.power}</span><button class="set" data-go="set">⚙</button></div></div>`);
    $('topbar').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; sfx.tap(); if (b.dataset.go === 'gods') { this.sub = 'gods'; this.go('gear'); } else this.settings(); };
    const qb = document.querySelector('.nb[data-tab=quest]'), gb = document.querySelector('.nb[data-tab=gear]');
    const setB = (el, on, up) => { if (!el) return; let d = el.querySelector('.badge'); if (on && !d) { d = document.createElement('i'); d.className = 'badge'; d.textContent = '!'; el.appendChild(d); d.style.right = '12%'; d.style.top = '6%'; } else if (!on && d) d.remove(); if (on && d) d.classList.toggle('up', !!up); };   // v102 빨간 점 = 받을 것 · 새 것, 초록 화살표(up) = 올릴 수 있음(장비 칸의 화살표와 같은 뜻). 전부 빨간 점이라 무엇이 급한지 안 보이던 것
    setB(qb, Meta.questBadge()); { const fresh = s.inv.some(i => i.isNew); setB(gb, Meta.anyUpgrade() || Meta.godReady() || fresh, !fresh); }
    // v59 알림 점 통일(Y08): 받을 것 · 할 것이 있는 탭에는 같은 빨간 점
    setB(document.querySelector('.nb[data-tab=shop]'), Meta.freeChestReady()); setB(document.querySelector('.nb[data-tab=talent]'), Meta.talentReady() && Meta.featOpen('talent'), true);
    this.navLocks(); this.topFx(s);
  },
  /* v69 N13 잠긴 탭: 그림을 어둡게 + 자물쇠 + '챕터 n'. 누르면 떨리고 열리는 조건을 알려 준다 */
  navLocks() {
    for (const id of ['talent']) {
      const b = document.querySelector(`.nb[data-tab="${id}"]`); if (!b || b.classList.contains('brk')) continue;
      const lk = !Meta.featOpen(id); b.classList.toggle('lock', lk); let o = b.querySelector('.nlock');
      if (lk && !o) { o = document.createElement('i'); o.className = 'nlock'; o.innerHTML = `<img src="${uiIcon('ico_lock')}" alt=""><b class="oL">챕터 ${UNLOCK[id].need + 1}</b>`; b.appendChild(o); } else if (!lk && o) o.remove();
    }
  },
  lockNudge(el, id) { sfx.empty(); const lk = el.querySelector('.nlock > img'); if (lk && lk.animate) { try { const up = -Math.round(el.getBoundingClientRect().height * .35) + 'px'; lk.animate([{ rotate: '0deg', translate: '0 0', scale: '1' }, { rotate: '0deg', translate: `0 ${up}`, scale: '1.35', offset: .16 }, { rotate: '-20deg', translate: `0 ${up}`, scale: '1.35', offset: .3 }, { rotate: '20deg', translate: `0 ${up}`, scale: '1.35', offset: .45 }, { rotate: '-12deg', translate: `0 ${up}`, scale: '1.3', offset: .56 }, { rotate: '12deg', translate: `0 ${up}`, scale: '1.28', offset: .65 }, { rotate: '0deg', translate: `0 ${up}`, scale: '1.25', offset: .72, easing: 'cubic-bezier(.55, 0, .9, .45)' }, { rotate: '0deg', translate: '0 3px', scale: '1', offset: .86, easing: 'ease-out' }, { rotate: '0deg', translate: '0 0', scale: '1' }], { duration: 560 });   /* F11(2026-12-16 밤) 검토 '떠서 아래 그림이 드러나는 모습이 해금 연출과 같다(잠김 1점)' → 0.35배 · 1.35배 · 0.42초 떠 있다가 3px 아래로 '쿵' 걸리고 제자리(다시 잠김, 흐름서 M-21 F11) */   /* F10(2026-12-16) 최종 채점 '폰에서 자물쇠가 손가락에 가림' → 탭 높이의 0.6배 위로 떠올라(1.5배) 덜컥 뒤 내려앉음(흐름서 M-21) */   /* v79e 재검토: ±14°는 25px 자물쇠에서 확대해야 보임 → 1.35배로 커지며 ±22° */ } catch (_) {} } else { el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); } this.toast(Meta.featLockMsg(id)); },   /* v79 F09(흐름서 M-21): 잠긴 기능 = 자물쇠 그림만 위 고리를 축으로 덜컥(탭 · 단추는 제자리) */
  /* v69 N13 자물쇠 깨기(0.75초): 흔들림 0.3초 → 두 조각으로 갈라져 날아감 + 금빛 고리 · 불꽃 → 그림이 색을 되찾으며 튄다. 끝나면 잠금 표시를 지운다 */
  breakLock(el, done) {
    const o = el.querySelector('.nlock'); if (!o) { if (done) done(); return; }
    el.classList.add('brk'); o.classList.add('shake'); sfx.cardLock(0); setTimeout(() => sfx.cardLock(1), 150);
    setTimeout(() => {
      const img = o.querySelector('img'); o.classList.remove('shake'); o.classList.add('split');
      if (img) for (const side of ['l', 'r']) { const c = img.cloneNode(); c.className = 'nlk-half ' + side; o.appendChild(c); }
      sfx.brk(); sfx.cardUp(2); if (typeof vibrate === 'function') vibrate(20); sparkBurst(img || el, '#ffd34d', 16, 1.1);
      el.classList.remove('lock', 'lockd'); el.classList.add('unlk');
    }, 320);
    setTimeout(() => { o.remove(); el.classList.remove('brk', 'unlk'); if (done) done(); }, 1050);
  },
  /* v69 N13 잠금 해제 장면: 로비에 돌아왔을 때 새로 열린 기능이 있으면 한 번 — 자물쇠가 깨지고 그 자리를 누르게 안내한다.
     창 · 다른 안내가 떠 있으면 잠깐 기다렸다가(최대 15초) 다시 본다 */
  unlockFlow(tries = 0) {
    const id = (this.unlN || 0) >= 2 ? null : Meta.featNew();   // v70 한 번 로비에 올 때 장면은 둘까지(나머지는 다음에 돌아올 때)
    if (!id || !$('lobby').classList.contains('on')) return;
    const f = Meta.s.ftue; if (f && f.stage < 2) return;   // 첫 로비 안내가 먼저(끝나면 다시 부른다)
    if (Guide.running || Guide.active || $('pop').classList.contains('on') || $('forge').classList.contains('on') || $('gacha').classList.contains('on')) { if (tries < 25) setTimeout(() => this.unlockFlow(tries + 1), 600); return; }
    const tab = k => `.nb[data-tab="${k}"]`, god = id === 'god' ? GOD_BY[Meta.s.unl.gods[0]] : null, view0 = this.chapterView; let seen = false;
    const done = () => { if (!seen) { seen = true; Meta.featSeen(id); } }, brk = sel => () => { done(); const el = document.querySelector(sel); if (el) this.breakLock(el, () => this.refreshTop()); };
    const steps = id === 'talent' ? [
      { sel: tab('talent'), pre: brk(tab('talent')), text: '<b>재능</b>이 열렸어!' },
      { sel: '#s_talent .tc', mode: 'card', limit: 2500, text: '골드로 <b>영원히</b> 강해져!' },
    ] : id === 'god' ? [   // v70 새 신 합류(챕터 첫 클리어 보상): 얼굴을 눌러 신 목록으로 → 그 신 카드가 빛난다
      { mode: 'card', text: `새 신 <b>${god.name}</b> 합류!`, pre: () => { done(); sfx.cardUp(2); } },
      { sel: '#topbar .ava', text: '여기서 <b>신을 바꿔</b>!' },
      { sel: `.gc[data-god="${god.id}"]`, mode: 'card', limit: 2500, text: `<b>${god.name}</b>, 고르고 출전!`, wait: () => { const el = document.querySelector(`.gc[data-god="${god.id}"]`); if (el && !el.classList.contains('joined')) { el.classList.add('joined'); sparkBurst(el, god.rankCol, 18, 1.1); } return !!el; } },
    ] : id === 'hard' ? [   // v70 어려움 첫 열림: 자물쇠가 깨지고 한 번 눌러 보게 한 뒤 보던 보통 섬으로 되돌린다
      { sel: tab('battle'), skipIf: () => this.tab === 'battle', text: '<b>어려움</b>이 열렸어!' },
      { pre: brk('#s_battle .dt.hd'), sel: '#s_battle .dt.hd', text: '<b>어려움</b>, 보상은 세 배!' },
      { sel: '#s_battle .ch-hard', mode: 'card', limit: 2500, text: '괴물이 <b>분노</b>해. 조심!', hand: false, after: () => { if (isHard(this.chapterView)) { this.chapterView = view0; this.r_battle(); } } },
    ] : id === 'modes' ? [
      { sel: tab('battle'), skipIf: () => this.tab === 'battle', text: '<b>도전</b>이 열렸어!' },
      { pre: brk('#bModes'), sel: '#bModes', text: '하루 두 번 <b>도전</b>!' },
      { sel: '#pop .md', mode: 'card', limit: 2500, text: '2분 동안 <b>준 피해</b>가 점수!', hand: false },
    ] : [
      { sel: tab('gear'), skipIf: () => this.tab === 'gear', text: '<b>대장간</b>이 열렸어!' },
      { pre: () => { if (this.sub !== 'gear') { this.sub = 'gear'; this.r_gear(); } brk('#bForge')(); }, sel: '#bForge', text: '모아서 <b>한 등급 위</b>로!' },
      { sel: '#fgAll', mode: 'card', limit: 2500, text: '<b>한 번에</b> 합성!' },
    ];
    this.unlN = (this.unlN || 0) + 1; const run = L => Guide.run(L, () => { done(); this.refreshTop(); if (Meta.featNew()) setTimeout(() => this.unlockFlow(), 500); });
    // v102 새 신은 말로 알리기 전에 합류 장면부터(chest.js godRise). 장면이 끝나면 '얼굴을 누르면 신을 바꿀 수 있어'로 이어진다
    if (id === 'god' && this.godRise && this.godRise(god.id, true, 0)) { done(); const w = setInterval(() => { if ($('stage').querySelector('.grise')) return; clearInterval(w); if ($('lobby').classList.contains('on')) run(steps.slice(1)); }, 120); } else run(steps);
  },
  /* v52 재화 연출(Y02): 위쪽 칸의 에너지 · 골드 · 보석이 바뀌면 —
     늘었을 때: 방금 누른 자리에서 재화 그림이 칸으로 날아와 꽂히고(0.5초) 숫자가 올라가며 칸이 한 번 튄다.
     줄었을 때: 숫자가 빠르게 내려가고 칸 아래에 -값이 떠오른다.
     저장 값은 이미 바뀐 뒤다. 보이는 것만 늦춘다(그사이 화면을 다시 그리면 끝 값이 바로 보인다). 시험에서는 window.__noTopFx로 끈다 */
  topFx(s) {
    const now = { energy: s.energy, gold: s.gold, gem: s.gem }, old = this._top; this._top = now;
    if (!this._tapOn) { this._tapOn = true; document.addEventListener('pointerdown', e => { this._tapPt = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true); }
    const lob = $('lobby'); if (!old || !lob.classList.contains('on') || window.__noTopFx) return;
    const chips = $('topbar').querySelectorAll('.cur'), keys = ['energy', 'gold', 'gem'], show = (k, v) => k === 'energy' ? v + '/30' : fmt(v), L = lob.getBoundingClientRect();
    const tp = this._tapPt && performance.now() - this._tapPt.t < 2500 ? this._tapPt : null; let nSnd = 0;
    keys.forEach((k, i) => {
      const d = now[k] - old[k], chip = chips[i]; if (!d || !chip) return;
      const txt = [...chip.childNodes].find(n => n.nodeType === 3); if (!txt) return;
      const count = (from, to, wait, dur) => { const t0 = performance.now() + wait; txt.textContent = show(k, from); const f = () => { if (!txt.isConnected) return; if (performance.now() < t0) { requestAnimationFrame(f); return; } const q = Math.max(0, Math.min(1, (performance.now() - t0) / dur)); txt.textContent = show(k, Math.round(from + (to - from) * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
      if (d < 0) {
        count(old[k], now[k], 0, 260);
        const m = document.createElement('i'); m.className = 'cur-d oL'; m.textContent = '-' + fmt(-d); chip.appendChild(m); setTimeout(() => m.remove(), 800);
        return;
      }
      const C = chip.getBoundingClientRect(), img = chip.querySelector('img'), ex = C.left + C.height * .5 - L.left, ey = C.top + C.height * .5 - L.top, fly = !!(tp && img && lob.animate);
      if (fly) {
        const n = Math.max(3, Math.min(8, Math.round(Math.log10(d + 1) * 2.2))), sx = tp.x - L.left, sy = tp.y - L.top;
        for (let j = 0; j < n; j++) {
          const c = document.createElement('img'); c.className = 'cur-fly'; c.src = img.src; c.alt = ''; lob.appendChild(c);
          const a = Math.random() * Math.PI * 2, r = L.width * (.05 + Math.random() * .07), mx = sx + Math.cos(a) * r, my = sy + Math.sin(a) * r;
          const an = c.animate([{ transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1)`, opacity: 1, offset: .28 }, { transform: `translate(${ex}px,${ey}px) scale(.6)`, opacity: 1 }], { duration: 520, delay: j * 45, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
          an.onfinish = an.oncancel = () => c.remove(); setTimeout(() => c.remove(), 1500);
        }
        if (nSnd < 3) { for (let j = 0; j < 3; j++) setTimeout(() => { if (lob.classList.contains('on')) sfx.gem(j * 8); }, 480 + j * 70); nSnd = 3; }
      }
      // v77 흐름서 M-06 ⑥(검토 반영): 도착하면 칸 숫자 자리에 초록 '+값'이 0.5초(칸 튐과 함께) → 그다음 숫자가 굴러 오른다.
      //   칸 아래에 띄우면 본 링크의 디버그 단추 · 톱니 단추에 가려지고 글자가 작았다. 1.0M처럼 줄여 보이는 큰 수에서도 얼마 받았는지 보인다
      const at = fly ? 470 : 0;
      setTimeout(() => { if (!txt.isConnected) return; txt.textContent = '+' + fmt(d); chip.classList.add('gain'); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }, at);
      setTimeout(() => { if (chip.isConnected) chip.classList.remove('gain'); }, at + 500);
      count(old[k], now[k], at + 500, 380);
    });
  },

  /* ───── 전투 ───── */
  r_battle() {
    if (this._leapG !== Meta.s.god) { this._leapG = Meta.s.god; setTimeout(() => { this._leapI = ['land', 'jump', 'fall_a'].map(k => { const im = new Image(); im.src = `assets/god/${Meta.s.god}/${k}.png`; return im; }); }, 1500); }   // v103 출발 도약 그림을 미리
    const v = this.chapterView, CI = chapterInfo(v), open = Meta.chapterOpen(v), s = Meta.s, el = $('s_battle'), best = s.cleared[v] ? STAGES : s.best[v] || 0;
    // v43 [보통 | 어려움] 탭: 같은 섬 6개를 두 난이도로 본다. 화살표는 고른 난이도 안에서만 움직인다. 어려움 탭은 어려움 1이 열릴 때(보통 3 클리어) 풀린다
    const N = BIOMES.length, hard = CI.deep, n = v % N, hardOn = Meta.chapterOpen(N), hardNew = hardOn && !s.cleared[N] && !s.hardSeen;
    const hardLk = !hard && !!(s.unl && s.unl.on) && Meta.hardNew();   // v70 새 계정은 열림 장면을 볼 때까지 자물쇠를 남긴다(눌러도 열린다)
    const today = Meta.todayList(), idle = Meta.idleState();   // v69 N12
    const mLock = !(modeOpen('seal') || modeOpen('eel')) || (s.unl && s.unl.on && !s.unl.modes);   // v69 N13 새 계정은 열림 장면을 볼 때까지 자물쇠를 남긴다(누르면 창은 열림)
    const dtab = `<button class="todaybtn oL" id="bToday"><img src="${uiIcon('cur_scroll')}" alt=""><span>할 일</span>${today.n ? `<b class="cnt">${today.n}</b>` : ''}</button><div class="dtab"><button class="dt oL ${hard ? '' : 'on'}" data-h="0">보통</button><button class="dt hd oL ${hard ? 'on' : ''} ${hardOn && !hardLk ? '' : 'lock'}" data-h="1">${hardLk ? `<i class="nlock"><img src="${uiIcon('ico_lock')}" alt=""></i>` : hardOn ? '' : `<img src="${uiIcon('ico_lock')}" alt="">`}어려움${hardNew && !hard && !hardLk ? '<i class="dot"></i>' : ''}</button></div>`;
    const hardInfo = hard ? `<div class="ch-hard oL"><span><b>규칙</b> 분노한 괴물 · 가시 함정 턱 · 하트 절반</span><span><b>보상</b> 골드 · 두루마리 · 보석 3배 + <img src="${uiIcon('cur_abyss')}" alt="">${ABYSS.name}</span></div>` : '';
    el.className = 'screen on battle';
    // 판 9칸 미리보기: 전투 ● · 휴식 잎 · 중간 보스 ◆ · 보스. 넘은 판은 금색
    const rec = typeof REC_POWER !== 'undefined' ? REC_POWER[v] : 0;   // v38 권장 전투력(성장 시뮬레이션에서 뽑은 값)
    const pips = STAGE_PLAN.map((k, i) => `<i class="sp ${k} ${i < best ? 'done' : i === best && !s.cleared[v] ? 'now' : ''}"></i>`).join('');   // v88 다음에 할 판 = now(금 고리 — .cur는 재화 칸 이름이라 피함)
    // v45 섬 슬라이드: 같은 난이도의 섬 6개를 옆으로 늘어놓는다(가운데 = 보는 챕터, 좌우 2개까지만 보인다). 손가락으로 끌거나 화살표로 넘긴다
    const base = hard ? N : 0, isles = BIOMES.map((B, i) => { const o = i - n; return `<div class="isl ${o ? '' : 'c'} ${Math.abs(o) > 2 ? 'far' : ''}" style="--o:${o}" data-i="${i}"><img class="isle ${Meta.chapterOpen(base + i) ? '' : 'lock'} ${hard ? 'deep' : ''}" src="assets/ui/isle${i + 1}.webp" alt="">${o || !open || CX_OLD ? '' : `<i class="isl-hero" data-n="${i}"><img src="assets/god/${s.god}/idle.png" alt=""></i>`}</div>`; }).join('');
    // 지금 깨야 하는 섬(이 난이도에서 아직 못 깬 첫 챕터)으로 바로 가는 단추: 그 섬이 오른쪽에 있으면 오른쪽 화살표 위, 왼쪽에 있으면 왼쪽 화살표 위
    const tgt = BIOMES.findIndex((B, i) => !s.cleared[base + i]), jump = tgt >= 0 && tgt !== n ? `<button class="jump ${tgt > n ? 'r' : 'l'}" data-jump="${tgt}"><small>깰 차례</small><b>${tgt > n ? '' : '‹‹ '}${tgt + 1}${tgt > n ? ' ››' : ''}</b></button>` : '';
    const starOn = open && !!s.cleared[0], sb = Meta.starBits(v), stars = starOn ? `<button class="ch-stars" id="bStars" aria-label="챕터 별 ${Meta.starN(v)}개">${[0, 1, 2].map(k => starImg(sb >> k & 1)).join('')}${Meta.starBoxReady(hard) ? '<i class="dot"></i>' : ''}</button>` : '';   // v90 흐름서 M-16
    setHTML(el, `${dtab}<div class="ch-title oL"><span class="ch-no ${hard ? 'hd' : ''}">${CI.no}</span>${CI.B.name}</div><div class="ch-sub oL">${CI.sub}</div><div class="ch-line"><div class="ch-best oL">${s.cleared[v] ? '클리어' : `최고 기록: ${best} / ${STAGES}판`}</div><div class="ch-pips">${pips}</div>${rec ? `<div class="ch-rec ${s.cleared[v] && !CX_OLD ? 'done' : ''} ${Meta.power() >= rec ? 'ok' : 'low'} oL"><img src="${uiIcon('cur_power')}" alt="">권장 전투력 <b>${fmt(rec)}</b></div>` : ''}</div>
      <div class="isle-wrap"><div class="isles">${isles}</div><button class="arrow l oL" data-d="-1" ${n === 0 ? 'disabled' : ''}>‹</button><button class="arrow r oL" data-d="1" ${n === N - 1 ? 'disabled' : ''}>›</button>${jump}${open ? '' : `<div class="lockmsg oL">${Meta.chapterLockMsg(v)}</div>`}${stars}${hardInfo}</div>
      <div class="startbar"><button class="btn gold start" id="bStart" ${open ? '' : `disabled data-why="${Meta.chapterLockMsg(this.chapterView)}" data-nudge="#s_battle .lockmsg"`}><span>시작</span><small><img src="${uiIcon('cur_energy')}" alt="">×5</small></button><div class="bsub">전투 ${STAGE_PLAN.filter(k => k === 'fight').length}판 · 휴식 ${STAGE_PLAN.filter(k => k === 'rest').length}판 · 중간 보스 · 최종 보스</div><button class="btn blue modesbtn ${mLock ? 'lock' : ''}" id="bModes">${!mLock ? '' : `<i class="nlock"><img src="${uiIcon('ico_lock')}" alt=""></i>`}도전${((modeOpen('seal') ? modeLeft('seal') : 0) + (modeOpen('eel') ? modeLeft('eel') : 0) > 0 || (modeOpen('seal') ? modeWeekReady('seal') : 0) + (modeOpen('eel') ? modeWeekReady('eel') : 0) > 0) ? '<i class="dot"></i>' : ''}</button>${idle ? `<button class="btn idlebtn ${idle.ready ? 'ready' : ''} ${idle.full ? 'full' : ''}" id="bIdle"><img src="${uiIcon('chest_open')}" alt=""><span class="oL">공물</span><i class="ibar"><i style="width:${Math.round(idle.ms / idle.cap * 100)}%"></i></i>${idle.ready ? '<i class="dot"></i>' : ''}</button>` : ''}</div>`);
    this.heroSpot();
    el.onclick = e => {
      if (!CX_OLD && e.target.closest('.ch-line')) { const b = el.querySelector('.bsub'); if (b) { sfx.tap(); this.toast(b.textContent, 2200); } return; }   // v103 시작 아래 있던 구성 설명은 판 점 줄을 누르면
      const a = e.target.closest('.arrow'); if (a && !a.disabled) { sfx.tap(); this.slideTo(base + clamp(n + +a.dataset.d, 0, N - 1), 260); return; }
      const jp = e.target.closest('.jump'); if (jp) { sfx.tap(); this.slideTo(base + +jp.dataset.jump, 420); return; }
      const dt = e.target.closest('.dt'); if (dt) { const h = +dt.dataset.h; if (h === +hard) return; sfx.tap();
        if (h && !hardOn) { this.toast(Meta.chapterLockMsg(N)); return; }
        if (h && !s.hardSeen) { s.hardSeen = true; Meta.save(); }
        { let v = (h ? N : 0) + n; if (h && !CX_OLD) while (v > N && !Meta.chapterOpen(v)) v--;   /* v113 보던 섬의 어려움이 아직 잠겼으면 열린 것까지 내려간다(챕터 1을 막 깨고 '어려움이 열렸어!'를 누르면 잠긴 어려움 2가 나오던 것) */ this.chapterView = v; } this.r_battle(); return; }
      if (e.target.closest('#bStart')) this.start();
      if (e.target.closest('#bModes')) { sfx.tap(); this.openModes(); }
      if (e.target.closest('#bIdle')) { sfx.tap(); this.idlePop(); }
      if (e.target.closest('#bStars')) { sfx.tap(); this.starPop(v); }
      if (e.target.closest('#bToday')) { sfx.tap(); this.todayPop(); }
    };
    this.bindIsles(el, n, N, base);
    const sl = this._slide; this._slide = null; if (sl && sl.from) { this.isleAnim(el, n, sl.from, sl.dur); el.classList.remove('info-l', 'info-r'); void el.offsetWidth; el.classList.add(sl.from < 0 ? 'info-r' : 'info-l'); } else el.classList.remove('info-l', 'info-r');
  },
  /* v90 챕터 별 창(흐름서 M-16): 조건 세 줄 + 이 난이도의 별 상자 6개 */
  starPop(c) {
    const hard = isHard(c), CI = chapterInfo(c), bits = Meta.starBits(c), sum = Meta.starSum(hard), max = BIOMES.length * 3, boxes = Meta.starBoxes(hard), next = boxes.find(b => sum < b.at);
    const rows = Meta.starRules(c).map((R, k) => { const on = bits >> k & 1; return `<div class="td-row sp-row ${on ? 'act' : ''}">${starImg(on)}<div><b class="oL">${R.text}</b></div>${on ? '<span class="sp-ok oL">획득</span>' : R.gem ? `<span class="sp-gem oL"><img src="${uiIcon('cur_gem')}" alt="">${R.gem}</span>` : ''}</div>`; }).join('');
    const mk = boxes.map((b, i) => `<button class="bg-mk sp-mk ${b.big ? 'big' : ''} ${b.ready ? 'ready' : ''} ${b.got ? 'got' : ''}" data-sb="${b.at}" style="left:${b.at / max * 100}%" aria-label="별 ${b.at}개 상자 ${b.got ? '받음' : b.ready ? '받기' : ''}"><img src="${uiIcon(b.big ? 'chest_obsidian' : 'chest_silver')}" alt=""><em class="oL">${b.got ? '받음' : b.at}</em></button>`).join('');
    this.popup(`<div class="card-pop today-pop star-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">${hard ? '어려움' : '챕터'} ${CI.no} 별</div><button class="x" data-close>✕</button><div class="td-list">${rows}</div><div class="sp-sum oL">${starImg(1)}${hard ? '어려움' : '보통'} 별 ${sum} / ${max}</div><div class="bg-ms sp-ms"><div class="bar"><i style="width:${Math.round(sum / max * 100)}%"></i></div>${mk}</div><div class="note">${boxes.some(b => b.ready) ? '받을 상자가 있어요! 상자를 누르세요.' : next ? `다음 상자까지 별 ${next.at - sum}개 · 도전마다 하나씩 따도 돼요.` : boxes.every(b => b.got) ? '별 상자를 모두 받았어요!' : ''}</div></div>`);
    $('pop').querySelectorAll('[data-sb]').forEach(b => b.onclick = () => {
      const at = +b.dataset.sb, B = Meta.starBoxes(hard).find(x => x.at === at); if (B.got) return;
      if (!B.ready) { sfx.empty(); this.rwTip(b, B.rw, `별 ${at}개면`, `${at - Meta.starSum(hard)}개 남음`); return; }
      const r = Meta.starBoxClaim(hard, at); if (!r) return; sfx.reward(); this.starPop(c); const x = $('pop').querySelector(`[data-sb="${at}"]`); if (x) { x.classList.add('pop'); sparkBurst(x, '#ffd34d', 16, 1); this.rwTip(x, B.rw, '받았어요!'); }   /* v113 별 상자: 받은 것 모두를 상자 위 말풍선으로(예전엔 어두운 위쪽 줄의 보석만 올랐다) */
      if (r.item && !x) this.toast(`${GRADES[r.item.g].name} 장비를 받았어요`); this.refreshTop(); this.r_battle();
    });
  },
  /* v90 결과 화면 별 줄(흐름서 M-16). tS = 첫 새 별이 내려앉기 시작하는 시각 */
  starRes(S, tS) {
    if (!S) return ''; let n = 0;
    return `<div class="rs-st3 ${S.after === 7 && S.before !== 7 ? 'full' : ''}" style="--fl:${tS + (S.rows.filter(x => x.ok && !x.had).length - 1) * .25 + .31}s">${S.rows.map(x => { const nw = x.ok && !x.had, d = nw ? tS + n++ * .25 : 0; return `<div class="${nw ? 'new' : x.had ? 'had' : 'no'}" style="--sd:${d}s"><span class="s3">${starImg(x.had)}${nw ? starImg(1) : ''}</span><b class="oL">${x.name}</b><small>${x.had && !x.ok ? '이미 획득' : x.cur}</small>${nw && x.gem ? `<em class="oL"><img src="${uiIcon('cur_gem')}" alt="">+${x.gem}</em>` : ''}</div>`; }).join('')}</div>`;
  },
  /* v69 N12 신전의 공물 창: 쌓인 시간 · 막대(최대 8시간) · 받을 것 → 받기(재화가 위쪽 칸으로 날아감) */
  idlePop() {
    const st = Meta.idleState(); if (!st) return;
    const sc = st.scroll ? `<div><img src="${uiIcon('cur_scroll')}" alt=""><b class="oL">×${st.scroll}</b></div>` : '';
    this.popup(`<div class="card-pop idle-pop" style="--c:#c98a2a;--d:#6a3b10"><div class="hd">신전의 공물</div><button class="x" data-close>✕</button><img class="idle-img" src="${uiIcon('chest_open')}" alt=""><div class="note">자리를 비운 동안에도 신전에 공물이 쌓여요.<br>최대 <b>${IDLE.capH}시간</b>까지 · 챕터를 깰수록 많아져요.</div><div class="idle-t oL">${st.full ? '가득 찼어요!' : `${fmtLeft(st.ms)} 쌓임`}<small>${IDLE.capH}시간</small></div><div class="ibar big"><i style="width:${Math.round(st.ms / st.cap * 100)}%"></i></div><div class="ft-rw"><div><img src="${uiIcon('cur_gold')}" alt=""><b class="oL">${fmt(st.gold)}</b></div>${sc}</div><button class="btn gold" id="idGo" style="width:100%" ${st.ready ? '' : 'disabled'}>${st.ready ? '받기' : `${IDLE.minMin}분 뒤부터 받을 수 있어요`}</button><div class="idle-rate">지금 시간당 골드 ${fmt(st.perH)} · 두루마리 ${IDLE.scrollEveryH}시간마다 1장</div></div>`);
    const go = $('idGo'); if (go) go.onclick = () => { const r = Meta.idleClaim(); if (!r) return; sfx.reward(); this.closePop(); this.render(); this.toast(`공물을 받았습니다 · 골드 +${fmt(r.gold)}${r.scroll ? ` · 두루마리 +${r.scroll}` : ''}`); };
  },
  /* v73 카드 계열 성장 창(묶음 2): 이 신의 주 계열이 어디서 얼마나 세지는지 + 아직 안 연 칸(다음 목표). 장비가 키우는 다른 계열도 함께 */
  linePop(id) {
    const G = GOD_BY[id], main = GOD_LINE[id], L = LINES[main], src = Meta.lineSources(id), lt = Meta.lineTotals(id), pc = x => Math.round(x * 100);
    const bar = (v, cap) => `<span class="lp-bar"><i style="width:${Math.min(100, v / cap * 100)}%"></i></span>`;
    const head = `<div class="lp-head" style="--lc:${L.col}"><img src="assets/god/${id}/big_bare.webp" alt=""><div><small>${G.name}의 카드 계열</small><b class="oL">${L.name}</b>
      <div class="lp-st"><span>더 잘 나옴</span>${bar(lt.fw[main] || 0, LINE_K.capW)}<em>+${pc(lt.fw[main] || 0)}%</em></div>${L.dmg ? `<div class="lp-st"><span>카드 피해</span>${bar(lt.fd[main] || 0, LINE_K.capD)}<em>+${pc(lt.fd[main] || 0)}%</em></div>` : ''}</div></div>`;
    const row = x => `<div class="td-row lp-row ${x.on ? 'act' : 'lock'}" style="--lc:${LINES[x.line].col}"><i class="lp-dot"></i><div><b class="oL">${x.src}</b><small>${Meta.lineText(x.line, { w: x.w, d: x.d })}</small></div><span class="lp-on oL">${x.on ? '✓' : x.need}</span></div>`;
    // v76 숙련 줄은 하나로 묶어 보인다(단계별 자세한 표는 '숙련 길'). 숙련이 아직 아무것도 안 줬으면 줄이 없다
    const ms = {}; for (const x of src) if (x.kind === 'mastery' && x.on) { const o = ms[x.line] = ms[x.line] || { src: `숙련 Lv.${Meta.mastery(id).lv}`, line: x.line, w: 0, d: 0, on: true }; o.w += x.w || 0; o.d += x.d || 0; }
    const mine = src.filter(x => x.kind !== 'gear' && x.kind !== 'mastery').concat(Object.values(ms)), gear = src.filter(x => x.kind === 'gear');
    const others = Object.keys(LINES).filter(k => k !== main && ((lt.fw[k] || 0) + (lt.fd[k] || 0)) > 0).map(k => `<span class="lp-chip" style="--lc:${LINES[k].col}">${LINES[k].name} ${[(lt.fw[k] ? `잘 나옴 +${pc(lt.fw[k])}%` : ''), (lt.fd[k] ? `피해 +${pc(lt.fd[k])}%` : '')].filter(Boolean).join(' · ')}</span>`).join('');
    this.popup(`<div class="card-pop today-pop line-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">카드 계열 성장</div><button class="x" data-close>✕</button>${head}<div class="td-list">${mine.map(row).join('')}${gear.map(row).join('')}</div>${others ? `<div class="lp-oth"><small>장비가 키우는 다른 계열</small>${others}</div>` : ''}<div class="note">키운 계열의 카드는 카드 창에 더 자주 나오고, 그 카드가 만든 피해가 늘어납니다(기본 탄은 그대로). 전설 · 신화 장비는 장비마다 정해진 계열을 키웁니다.</div></div>`);
  },
  /* v69 N12 오늘 할 일 창: 줄마다 지금 상태 + '가기' */
  todayPop() {
    const T = Meta.todayList(), row = x => `<div class="td-row ${x.act ? 'act' : ''} ${x.done ? 'done' : ''}"><img src="${uiIcon(x.icon)}" alt=""><div><b class="oL">${x.name}</b><small>${x.txt}</small></div><button class="btn ${x.act ? 'green' : 'glass'}" data-td="${x.go}">${x.done ? '✓' : '가기'}</button></div>`;
    this.popup(`<div class="card-pop today-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">오늘 할 일</div><button class="x" data-close>✕</button><div class="td-list">${T.list.map(row).join('')}</div><div class="note">하루 임무 · 도전 횟수는 날마다 새로 채워져요.</div></div>`);
    $('pop').querySelector('.td-list').onclick = e => { const b = e.target.closest('[data-td]'); if (!b) return; sfx.tap(); const k = b.dataset.td; this.closePop();
      if (k === 'idle') this.idlePop(); else if (k === 'attend') { this.qsub = 'attend'; this.go('quest'); } else if (k === 'begin') { this.qsub = 'begin'; this.go('quest'); } else if (k === 'quest') { this.qsub = 'quest'; this.go('quest'); } else if (k === 'modes') this.openModes(); else this.go(k); };
  },
  /* ───── v45 섬 슬라이드 ─────
     챕터는 곧바로 바뀌고(화면 내용도 새 챕터로 다시 그린다), 섬 줄만 '이전 자리'에서 새 자리로 미끄러져 온다. off = 가운데에서 벗어난 정도(섬 개수 단위) */
  slideTo(c, dur) { const N = BIOMES.length, d = c - this.chapterView; if (!d) return; this.chapterView = c; this._slide = Math.abs(d) < N ? { from: -d, dur: dur || 260 } : null; this.r_battle(); },
  isleStop() { if (this._isleRaf) cancelAnimationFrame(this._isleRaf); this._isleRaf = 0; },
  isleLayout(el, n, off) {
    const all = el.querySelectorAll('.isl'); if (all.length < 2) return 0;
    const P = this._isleP || (this._isleP = (() => { const pr = document.createElement('i'); pr.style.cssText = 'position:absolute;width:var(--pitch);height:0'; el.querySelector('.isles').appendChild(pr); const w = pr.offsetWidth; pr.remove(); return w || el.querySelector('.isle-wrap').clientWidth * .62; })());   // 섬 사이 간격(--pitch)을 px로
    for (const d of all) { const k = +d.dataset.i - n - off, a = Math.min(1, Math.abs(k)); d.style.display = Math.abs(k) > 2.6 ? 'none' : 'flex'; d.style.transform = `translate(-50%, -50%) translateX(${(k * P).toFixed(1)}px) scale(${(1 - .36 * a).toFixed(3)})`; d.style.opacity = (1 - .3 * a).toFixed(3); d.style.zIndex = a < .5 ? 1 : 0; }
    return P;
  },
  isleReset(el) { for (const d of el.querySelectorAll('.isl')) d.style.display = d.style.transform = d.style.opacity = d.style.zIndex = ''; el.style.removeProperty('--dragk'); },
  isleAnim(el, n, from, dur) {
    this.isleStop(); const t0 = performance.now();
    const tick = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); this.isleLayout(el, n, from * (1 - e)); el.style.setProperty('--dragk', Math.max(0, Math.min(1, Math.abs(from * (1 - e)) * 1.6))); if (k < 1 && el.isConnected) this._isleRaf = requestAnimationFrame(tick); else { this._isleRaf = 0; this.isleReset(el); } };
    tick();
  },
  bindIsles(el, n, N, base) {
    const wrap = el.querySelector('.isle-wrap'); if (!wrap) return; this._isleP = 0; let st = null;
    wrap.onpointerdown = e => { if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button)) return; st = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, lx: e.clientX, lt: performance.now(), v: 0, off: 0 }; };
    wrap.onpointermove = e => {
      if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x;
      if (!st.on) { if (Math.abs(dx) < 8) return; if (Math.abs(e.clientY - st.y) > Math.abs(dx)) { st = null; return; } st.on = true; this.isleStop(); try { wrap.setPointerCapture(st.id); } catch (_) {} }
      const now = performance.now(), P = this.isleLayout(el, n, st.off) || 1; st.v = .6 * st.v + .4 * (e.clientX - st.lx) / Math.max(1, now - st.lt); st.lx = e.clientX; st.lt = now;
      let off = -dx / P; const lo = -n, hi = N - 1 - n; if (off < lo) off = lo + (off - lo) * .3; if (off > hi) off = hi + (off - hi) * .3;   // 끝에서는 고무줄처럼 덜 끌린다
      st.off = off; this.isleLayout(el, n, off); el.style.setProperty('--dragk', Math.min(1, Math.abs(off) * 1.6));
    };
    const end = e => {
      if (!st || (e && e.pointerId !== st.id)) return; const s0 = st; st = null; if (!s0.on) return;
      const P = this._isleP || 1, t = clamp(Math.round(s0.off + clamp(-s0.v * 160 / P, -.6, .6)), -n, N - 1 - n);   // 반 넘게 끌었거나 빠르게 튕기면 넘어간다
      if (!t) { this.isleAnim(el, n, s0.off, 200); return; }
      sfx.tap(); this.chapterView = base + n + t; this._slide = { from: s0.off - t || .001, dur: 240 }; this.r_battle();
    };
    wrap.onpointerup = end; wrap.onpointercancel = end;
  },
  start() {
    if (runPending || this._leap) return;
    const s = Meta.s; Meta.tick(); sfx.init();
    if (!Meta.chapterOpen(this.chapterView)) return;
    if (!s.equip.weapon) { this.toast('무기를 장착해야 출발할 수 있습니다'); this.sub = 'gear'; this.go('gear'); return; }
    if (s.energy < 5) { sfx.empty(); this.lack($('bStart') || document.querySelector('.startbtn'), 'energy'); this.toast('에너지가 모자랍니다. 상점에서 채울 수 있습니다'); return; }
    Meta.spendEnergy(); s.chapter = this.chapterView; Meta.save();
    const ch = this.chapterView, go = () => { this.closePop(); this.cover(); startRun({ chapter: ch, startSound: true }); }; if (!this.leap(go)) go();
  },
  /* v103 로비 섬 위에 지금 신이 서 있다(출발하면 여기서 뛰어내린다). 자리 = 섬 그림마다 앞쪽 땅(그림 폭 · 높이의 몫) */
  heroSpot() {
    const h = document.querySelector('#s_battle .isl.c .isl-hero'), im = h && h.parentNode.querySelector('.isle'); if (!h || !im || !im.naturalWidth || !im.offsetWidth) { if (im && !im.complete) im.addEventListener('load', () => this.heroSpot(), { once: true }); return; }
    const P = [[.47, .655], [.42, .55], [.52, .47], [.5, .665], [.47, .66], [.5, .575]][+h.dataset.n] || [.5, .65], k = Math.min(im.offsetWidth / im.naturalWidth, im.offsetHeight / im.naturalHeight), w = im.naturalWidth * k, H = im.naturalHeight * k;
    h.style.left = im.offsetLeft + (im.offsetWidth - w) / 2 + w * P[0] + 'px'; h.style.top = im.offsetTop + (im.offsetHeight - H) / 2 + H * P[1] + 'px'; h.style.visibility = ''; h.classList.add('ok'); if (!this._spotR) { this._spotR = true; addEventListener('resize', () => this.heroSpot()); }
  },
  /* v103 흐름서 M-51 출발 도약: 예전엔 [시작]을 누르면 화면만 어두워졌다가 판 안에서 떨어지고 있었다 → 고른 신이 섬 앞에 톡 나타나 뛰어올랐다가 화면 아래로 떨어지고(0.56초), 그대로 판 안의 낙하로 이어진다. 그림 = 판 안과 같은 프레임. ?leap=old = 예전 */
  leap(go) {
    const isl = document.querySelector('#s_battle .isl.c .isle'), S = $('stage'), id = Meta.s.god; if (/[?&]leap=old/.test(location.search) || window.__noLeap || !isl || !isl.animate || document.hidden || this.tab !== 'battle') return false;
    const F = ['land', 'jump', 'fall_a'].map(k => `assets/god/${id}/${k}.png`), sr = S.getBoundingClientRect(), r = isl.getBoundingClientRect(), u = sr.width / 100, hs = document.querySelector('#s_battle .isl.c .isl-hero.ok'), hr = hs && hs.getBoundingClientRect(), z = 34 * u, x = hr ? hr.left - sr.left : r.left - sr.left + r.width / 2, y = hr ? hr.top - sr.top : r.top - sr.top + r.height * .66; if (hs) hs.style.visibility = 'hidden';
    const h = document.createElement('div'); h.id = 'leap'; h.innerHTML = F.map((f, i) => `<img src="${f}" alt="" style="opacity:${i ? 0 : 1}">`).join(''); h.style.cssText = `position:absolute;z-index:80;pointer-events:none;width:${z}px;height:${z}px;left:${x - z / 2}px;top:${y - z * .75}px;transform-origin:50% 75%`; for (const im of h.children) im.style.cssText += ';position:absolute;inset:0;width:100%;height:100%'; S.appendChild(h); this._leap = h; const lid = document.createElement('i'); lid.style.cssText = 'position:absolute;inset:0;z-index:79'; S.appendChild(lid);   // 뛰어내리는 동안 다른 것이 눌리지 않게
    const D = 620, down = sr.height - y + z; h.animate([{ transform: hs ? 'none' : 'scale(.2)', offset: 0, easing: 'cubic-bezier(.2,1,.4,1)' }, { transform: 'scale(1.14, .8)', offset: .2, easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: `translateY(${-26 * u}px) scale(.96, 1.06)`, offset: .52, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translateY(${down}px) scale(2)`, offset: 1 }], { duration: D, fill: 'both' });
    const [a, b, c] = h.children; a.animate([{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: 0, offset: .201 }, { opacity: 0 }], { duration: D, fill: 'both' }); b.animate([{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .201 }, { opacity: 1, offset: .55 }, { opacity: 0, offset: .551 }, { opacity: 0 }], { duration: D, fill: 'both' }); c.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1, offset: .551 }, { opacity: 1 }], { duration: D, fill: 'both' });
    isl.animate([{ translate: '0 0' }, { translate: '0 0', offset: .2 }, { translate: `0 ${3.2 * u}px`, offset: .32 }, { translate: `0 ${-1 * u}px`, offset: .7 }, { translate: '0 0' }], { duration: D }); setTimeout(() => sfx.flap && sfx.flap(), 110); vibrate(15);
    setTimeout(() => { h.remove(); lid.remove(); this._leap = null; go(); }, D - 60); return true;
  },
  /* v38 새 계정 로비 안내(첫 판을 마치고 돌아왔을 때 한 번): 보상 → 상자 열기 → 일괄 장착 → 강화 → 전투력 → 다시 도전.
     궁수의 전설 2 초반처럼 한 걸음씩 '여기를 누르세요'(딤 · 포커스 · 강제 터치). 건너뛰어도 보상은 받는다 */
  ftueLobby() {
    const f = Meta.s.ftue; if (!f || f.stage !== 1 || Guide.running || !$('lobby').classList.contains('on')) return;
    const R = FTUE.reward, give = () => { if (!f.rewarded) { f.rewarded = true; Meta.ftueReward(); } };
    const end = skipped => { if (skipped && !f.rewarded) { give(); this.toast('첫 낙하 보상을 받았어요'); } f.stage = 2; Meta.save(); this.render(); setTimeout(() => this.unlockFlow(), 500); };
    const reward = next => {
      this.popup(`<div class="card-pop" style="--c:#d9962e;--d:#713f10"><div class="hd">첫 낙하 보상</div><div class="note" style="color:#fff;text-align:center">다시 일어설 선물이야!</div><div class="ft-rw"><div><img src="${uiIcon('cur_gold')}" alt=""><b class="oL">${fmt(R.gold)}</b></div><div><img src="${uiIcon('cur_gem')}" alt=""><b class="oL">${R.gem}</b></div><div><img src="${uiIcon('cur_scroll')}" alt=""><b class="oL">×${R.scroll * 6}</b></div></div><button class="btn gold" id="ftGo" style="width:100%">받기</button></div>`);
      $('pop').onclick = null;
      $('ftGo').onclick = () => { sfx.reward(); give(); this.closePop(); this.render(); next(); };
    };
    const tab = k => `.nb[data-tab="${k}"]`;
    // v84 칸을 톡톡 두 번 누르면 두 번째 누름이 강화 창 바깥(배경)에 닿아 창이 닫힌다 → 강화 걸음에서 창이 닫혀 있으면 다시 연다
    const upPop = () => { const p = $('pop'); if (!p.classList.contains('on') || p.classList.contains('out')) this.slotPop('weapon'); };
    Guide.run([
      { call: reward },
      { sel: tab('shop'), text: '<b>상자</b>를 열러 가자!' },
      { sel: '[data-pull="obsidian"][data-free="1"]', text: '<b>무료</b>로 한 번!', limit: 2500 },
      { sel: '#gaOk', dim: false, text: '', limit: 12000, wait: () => { const b = $('gaOk'); return !!b && (!b.getAnimations || b.getAnimations().every(x => x.playState === 'finished')); }, skipIf: () => !$('gacha').classList.contains('on') },
      { sel: tab('gear'), text: '<b>장비</b>를 입자!', pre: () => { const b = $('gaOk'); if ($('gacha').classList.contains('on') && b) b.click(); } },   // v102 상자 화면이 남아 있으면 닫고 간다
      { sel: '.st[data-sub="gear"]', skipIf: () => this.sub === 'gear', limit: 1500 },
      { sel: '#bBest', text: '좋은 것만 <b>한 번에!</b>', skipIf: () => !Meta.bestPlan().length, limit: 2500 },
      { sel: '.slot[data-slot="weapon"]', text: '<b>무기</b>를 더 세게!', limit: 2500 },
      { sel: '#pop.on:not(.out) #ipUpMax', text: '<b>한 번에</b> 강화!', limit: 1500, pre: upPop, recover: upPop, skipIf: () => { const b = $('ipUpMax'), p = $('pop'); return p.classList.contains('on') && !p.classList.contains('out') && (!b || b.disabled); } },
      { sel: '#pop.on:not(.out) #ipUp', text: '<b>강화</b>!', limit: 1500, pre: upPop, recover: upPop, skipIf: () => Meta.s.slotLv.weapon > 1 },
      { sel: tab('battle'), pre: () => this.closePop(), text: '<b>강해졌어!</b> 다시 가자' },
      { sel: '#bStart', text: '<b>출발!</b>', limit: 2500 },   // v103 읽는 카드 둘(전투력 · 권장 전투력)을 빼고 바로 다음 판으로 보낸다(기준표: 보상은 바로 쓰고 곧장 다음 판)
    ], end);
  },
  enterGame() { $('lobby').classList.remove('on'); $('pause').classList.add('on'); $('mResult').classList.remove('on'); },
  backToLobby() { if (runPending) return; eelPickClose(); verCheck(); this.unlN = 0; this.cover(); game.state = 'title'; game.p = null; if (game.tut) { game.tut = false; game.tutS = null; } tutSkipBtn(false); { const nq = Meta.qsStep(); if (nq) setTimeout(() => { if (!Guide.running && !Guide.active) this.toast(`임무 탭에 [${{ begin: '새싹', attend: '출석', week: '주간', mail: '우편' }[nq]}] 칸이 생겼어요`); }, 1400); }   /* v86 N25 챕터 1 첫 클리어 뒤 돌아올 때마다 임무 탭 칸 하나씩 */ $('pause').classList.remove('on'); $('mResult').classList.remove('on'); $('mPause').classList.remove('on'); $('lobby').classList.add('on'); this.go('battle'); sfx.bgmFor && sfx.bgmFor('lobby'); ctx.clearRect(0, 0, view.W, view.H); if (Meta.s.ftue && Meta.s.ftue.stage === 1) setTimeout(() => this.ftueLobby(), 1150)   /* v111 돌아와 골드가 오르는 것을 보고 나서 선물 창 */; else setTimeout(() => this.unlockFlow(), 600); },
  pause() {
    const g = game; if (g.state !== 'play') return;
    g.state = 'pause'; input.clearAll(); sfx.tap();
    const st = g.st, p = g.p, run = { hurt: g.hurtN || 0, bossHurt: g.bossHurtN || 0, time: g.runT || 0, high: g.highN || 0 };   // v90 챕터 별 지금 기록
    const el = $('mPause'); el.classList.add('on');
    el.innerHTML = `<div class="card-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">일시정지</div><div class="ip-st">능력치</div><div class="ip-sk"><div>공격력 ${CUE_OLD ? p.atk : Math.round(atkNow())} · 체력 ${p.hp}/${p.maxHp} · 탄창 ${p.maxAmmo}</div><div>${g.fall ? `${g.fall.cur.z + 1}구역 · 점수 ${fallNum(g.fall.score)}` : `챕터 ${chapterOf(g.wave) + 1} · ${stageOf(g.wave)}/${STAGES}판`} · 처치 ${g.kills} · 파편 ${p.shards}</div>${g.mode || g.tut ? '' : (R => `<div class="ip-star">${starImg(1)}${R[1].name}: ${R[1].cur(run)} · ${R[2].name}: ${R[2].cur(run)}</div>`)(Meta.starRules(g.chapter))}</div><div class="ip-st">얻은 능력</div>${learnedHTML()}<div class="ip-acts"><button class="btn red" id="pQuit">포기</button><button class="btn gray" id="pMute">소리 ${sfx.muted ? '켜기' : '끄기'}</button><button class="btn green" id="pGo">계속</button></div></div>`;
    $('pGo').onclick = () => { el.classList.remove('on'); g.state = 'play'; input.blockUntil = performance.now() + 120; };
    $('pMute').onclick = e => { sfx.setMute(!sfx.muted); e.target.textContent = `소리 ${sfx.muted ? '켜기' : '끄기'}`; };
    $('pQuit').onclick = () => { el.classList.remove('on'); if (g.tut && g.tutS && g.tutS.v2) { g.state = 'play'; exitTutorial(); return; }   /* v106 튜토리얼에서 [포기] = 건너뛰기(결과 화면 · 정산 없이) */ finishRun(true); };
  },
  /* 죽은 뒤 이어하기. 횟수가 남았으면 창을 띄우고 true */
  offerContinue() {
    const g = game, n = g.contN || 0; if (n >= CONTINUE_COST.length) return false;
    g.state = 'continue'; input.clearAll();
    const cost = CONTINUE_COST[n], el = $('mCont'), can = Meta.s.gem >= cost; let left = CONTINUE_SEC, tm = 0;
    el.classList.add('on');
    el.innerHTML = `<div class="card-pop ct-pop" style="--c:#b0304a;--d:#6a1830"><div class="hd">이어하기</div><div class="ct-n oL" id="ctN">${left}</div><div class="ct-d">체력 50%와 탄창을 채우고 3초 동안 무적입니다.<br>주변 적과 탄이 사라집니다.</div><div class="ct-l">남은 횟수 ${CONTINUE_COST.length - n}회 · 보유 보석 ${fmt(Meta.s.gem)}</div><div class="ip-acts"><button class="btn gray" id="ctNo">포기</button><button class="btn green" id="ctYes" ${can ? '' : 'disabled'}><span class="pr oL"><img src="${uiIcon('cur_gem')}" alt="">${cost}</span>${can ? '' : '<span class="oL" style="font-size:calc(var(--u)*2.8)">보석 부족</span>'}</button></div></div>`;
    const close = () => { clearInterval(tm); el.classList.remove('on'); };
    const quit = () => { close(); sfx.tap(); finishRun(false); };
    tm = setInterval(() => { left--; const c = $('ctN'); if (c) c.textContent = left; if (left <= 0) quit(); else if (left <= 3) sfx.tap(); }, 1000);
    $('ctNo').onclick = quit;
    $('ctYes').onclick = () => { if (Meta.s.gem < cost) return; Meta.s.gem -= cost; Meta.save(); close(); revive(); };
    return true;
  },
  showResult(r, rw) {
    if (rw.cleared && typeof GFLog === 'function') GFLog('챕터 클리어', `챕터 ${r.chapter + 1}`);
    $('pause').classList.remove('on');
    const again = !r.clear && !CX_OLD && !(Meta.s.ftue && Meta.s.ftue.stage < 2) /* 튜토리얼을 거친 계정은 끝나도 stage 2로 남는다 */ && Meta.s.energy >= 5 && Meta.s.total.runs > 3 && Meta.chapterOpen(r.chapter);   /* v110 졌을 때 한 번에 다시 도전(에너지가 있을 때만 · 처음 세 판은 로비에서 강해지는 법을 먼저 보게) */
    const items = rw.drops.map(it => itemTile(it, 'mini', 'div')).join('');
    const sc = Object.keys(rw.scrolls).map(k => `<div class="cu"><img src="${uiIcon('cur_scroll')}" alt=""><img class="mini" style="inset:auto;left:-6%;top:-6%;width:44%;height:44%" src="${uiIcon(k === 'weapon' ? 'w_' + Meta.s.god : k + '_a')}" alt=""><b class="oL">${rw.scrolls[k]}</b></div>`).join('');
    const el = $('mResult'); el.classList.add('on'); el.classList.remove('skip'); el.classList.toggle('win', !!r.clear);
    // v51 결과 화면 연출: 제목(0초) → 숫자 칸(0.35초부터 0.1초 간격, 0.5초 동안 올라감) → 새 기록 도장 → 보상 칸(0.12초 간격) → 확인 단추
    const nTile = (rw.gold ? 1 : 0) + (rw.gem ? 1 : 0) + (rw.abyss ? 1 : 0) + rw.drops.length + Object.keys(rw.scrolls).length, tRw = rw.newBest ? 1.35 : 1.1, gap = nTile > 8 ? .07 : .12, tT = tRw + .15 + Math.min(nTile, 12) * gap;   /* v86 흐름서 M-05(오너 2026-12-21 '8개 넘으면 더 빨리'): 칸이 8개 넘으면 0.12 → 0.07초 간격 — 12칸 확인 단추 3.2 → 2.3초 */
    /* v79 F08(흐름서 M-05 'F08 박자표'): 첫 클리어 · 새 신 합류 줄은 보상 칸이 다 나온 뒤 0.15초에 도장처럼 찍힘(첫 클리어 → 0.3초 뒤 새 신). 확인 단추는 마지막 도장이 닿은 뒤(찍힘 시작 + 0.2초) 0.35초. F10(2026-12-16): 예전 식은 도장 길이 0.36초를 더해 닿은 뒤 0.51초(찍힘 시작 + 0.71초)였음 → 검토 '도장 + 0.7초, 흐름서 0.35초' */
    const fNewT = rw.mastery && rw.mastery.ups ? rw.mastery.ups.filter(T => T.kind === 'frame').map(T => T.v).pop() || 0 : 0, tFr = fNewT ? tRw + .7 + [0, .3, .34, .4][fNewT] * .7 : 0;   /* v87-night M-26 테두리가 맞물리는 순간(내려앉기 70% 지점) */
    const nStar = rw.stars ? rw.stars.rows.filter(x => x.ok && !x.had).length : 0, tS = tT + .15, tSe = nStar ? tS + (nStar - 1) * .25 + .21 : 0;   /* v90 M-16 새 별: 0.25초 간격, 0.3초의 70%(0.21초)에 닿음 */
    const full3 = nStar && rw.stars.after === 7;   // 셋을 다 채우면 별 줄이 톡(0.3초) 튀는 동안 첫 클리어 도장이 기다린다
    const tA = nStar ? tSe + (full3 ? .5 : .15) : tT + .15, tB = rw.first ? tA + .3 : tA, tLast = rw.newGod ? tB : rw.first ? tA : 0, tOk = Math.max(tLast ? tLast + .2 + .35 : tT + .25, tFr ? tFr + .2 + .35 : 0, tSe ? tSe + .35 : 0);
    el.style.setProperty('--rw', tRw + 's'); el.style.setProperty('--ok', tOk + 's'); el.style.setProperty('--gap', gap + 's');
    el.innerHTML = `${r.clear ? '<div class="rs-rays"></div>' : ''}<div class="rs-t oL" style="color:${r.clear ? '#ffd24a' : '#ff6a78'}">${r.clear ? (isHard(r.chapter) ? `어려움 ${chapterInfo(r.chapter).no} 클리어!` : `챕터 ${r.chapter + 1} 클리어!`) : '심연에 떨어졌다'}</div>
      <div class="rs-g"><div><b class="oL" data-n="${Math.min(STAGES, rw.cleared)}" data-suf="/${STAGES}">${Math.min(STAGES, rw.cleared)}/${STAGES}</b>${rw.newBest ? '<i class="rs-new oL">새 기록!</i>' : ''}통과한 판</div><div><b class="oL" data-n="${r.kills}">${r.kills}</b>처치</div><div><b class="oL" data-n="${r.high || 0}" data-suf="번">${r.high || 0}번</b>신성 폭주</div></div>
      ${this.masteryRes(rw.mastery)}${this.starRes(rw.stars, tS)}<div class="rs-r"><h4>획득 보상</h4>${rw.first ? `<div class="rs-note first st oL" style="--sd:${tA}s">첫 클리어 보너스 · 보석 +${rw.firstGem || REWARD.gemFirstClear}</div>` : ''}${rw.newGod ? `<div class="rs-note first st god oL" style="--sd:${tB}s"><img src="assets/god/${rw.newGod}/idle.png" alt="">새 신 ${GOD_BY[rw.newGod].name} 합류!</div>` : ''}<div class="rs-items">${rw.gold ? `<div class="cu"><img src="${uiIcon('cur_gold')}" alt=""><b class="oL">${fmt(rw.gold)}</b></div>` : '<div class="rs-note">받은 보상이 없습니다</div>'}${rw.gem ? `<div class="cu"><img src="${uiIcon('cur_gem')}" alt=""><b class="oL">${rw.gem}</b></div>` : ''}${rw.abyss ? `<div class="cu ab"><img src="${uiIcon('cur_abyss')}" alt=""><b class="oL">${rw.abyss}</b></div>` : ''}${items}${sc}${!rw.cleared && !r.bosses && !CX_OLD ? `<div class="cu miss"><img src="${uiIcon('cur_scroll')}" alt=""></div><div class="cu miss"><img src="${uiIcon('armor_a')}" alt=""></div>` : ''}</div>${!rw.cleared && !r.bosses ? `<div class="rs-note">${CX_OLD ? '판을 통과해야 두루마리와 장비를 받습니다' : '한 판만 통과해도 받아요'}</div>` : ''}</div>
      ${again ? `<div class="rs-acts"><button class="btn gray" id="rsOk">로비로</button><button class="btn gold" id="rsRe">다시 도전 <small><img src="${uiIcon('cur_energy')}" alt="">×5</small></button></div>` : '<button class="btn gold" id="rsOk" style="width:calc(var(--u)*56)">확인</button>'}`;
    if (again) $('rsRe').onclick = () => { if (runPending) return; sfx.tap(); Meta.tick(); if (Meta.s.energy < 5) { this.backToLobby(); return; } Meta.spendEnergy(); Meta.save(); el.classList.remove('on'); this.cover(); startRun({ chapter: r.chapter, startSound: true }); };
    $('rsOk').onclick = () => { sfx.tap(); if (r.clear && rw.first && !CX_OLD && (r.chapter + 1) % BIOMES.length && Meta.chapterOpen(r.chapter + 1) && !Meta.s.cleared[r.chapter + 1]) { this.chapterView = Meta.s.chapter = r.chapter + 1; Meta.save(); }   /* v113 처음 깼으면 큰 [시작]이 다음 챕터를 가리키게 */ this.backToLobby(); };
    [...el.querySelectorAll('.rs-items > *')].forEach((t, i) => t.style.setProperty('--i', Math.min(i, 12)));
    // 숫자 올라가기 + 소리 박자. 창이 닫히거나 다시 열리면 멈춘다(run 번호로 구분)
    const run = this._rsRun = (this._rsRun || 0) + 1, t0 = performance.now(), nums = [...el.querySelectorAll('.rs-g b[data-n]')], alive = () => this._rsRun === run && el.classList.contains('on');
    const setNums = k => nums.forEach((b, i) => { const n = +b.dataset.n, q = Math.max(0, Math.min(1, k - i * .2)); b.textContent = Math.round(n * (1 - Math.pow(1 - q, 3))) + (b.dataset.suf || ''); });
    const later = (sec, f) => setTimeout(() => { if (alive() && !el.classList.contains('skip')) f(); }, sec * 1000);
    setNums(0);
    const tick = () => { if (!alive()) return; if (el.classList.contains('skip')) { setNums(9); return; } const k = (performance.now() - t0 - 350) / 500; setNums(k); if (k < 1.5) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    if (r.clear) { sfx.bigBoom(); later(.3, () => sfx.reward()); }
    if (rw.newBest) later(.95, () => { sfx.cardLock(2); vibrate(20); });
    if (rw.mastery && rw.mastery.gain) { later(tRw - .2, () => sfx.ping()); if (el.querySelector('.rs-m.lvup')) later(tRw + .5, () => { sfx.cardLock(1); vibrate(15); }); }   // v76 숙련 막대가 차고 · 단계가 오르면 도장
    for (let i = 0; i < Math.min(nTile, 12); i++) later(tRw + .15 + i * .12, () => sfx.ping());
    for (let i = 0; i < nStar; i++) later(tS + i * .25 + .21, () => { sfx.cardLock(i + 1); vibrate(12); });   /* v90 M-16 별이 닿는 순간 */
    if (rw.first) later(tA + .2, () => { sfx.cardLock(2); vibrate(20); });   /* v79 F08 도장이 닿는 순간 */
    if (fNewT) later(tFr, () => { sfx.cardLock(fNewT); if (fNewT >= 3) vibrate(20); });   /* v87-night M-26 테두리 맞물림: 동 1 · 은 2 · 금 3 */
    if (rw.newGod) later(tB + .2, () => { sfx.cardLock(3); vibrate(25); });
    if (!r.clear && nTile) later(tRw, () => sfx.reward());
    el.onclick = e => { if (e.target.closest('#rsOk') || el.classList.contains('skip')) return; el.classList.add('skip'); setNums(9); };   // 빈 곳을 누르면 연출을 건너뛰고 바로 끝 모습
  },

  /* v42 도전 모드: 목록 창과 결과 창 */
  openModes() {
    const card = id => { const M = MODES[id], open = modeOpen(id), m = modeState(id), left = modeLeft(id);
      const D = MODE_WEEK[id], w = m.wk, unlocked = D.need.filter((n, i) => w.pts >= n && !w.got[i]).length, max = D.need[D.need.length - 1];
      const boxes = open ? `<div class="bg-ms mw-ms"><div class="bar"><i style="width:${modeWeekPct(id, w.pts)}%"></i><span>${w.got && D.need.every((_, j) => w.got[j]) ? '이번 주 다 받음' : `이번 주 ${w.pts}점`}</span></div>${D.need.map((n, i) => { const got = !!w.got[i], ready = w.pts >= n && !got, icon = D.icon[i]; return `<button class="bg-mk mw-mk ${ready ? 'ready' : ''} ${got ? 'got' : ''}" data-mw="${id}:${i}" style="left:${(i + 1) / D.need.length * 100}%" aria-label="${i + 1}단계 ${got ? '받음' : ready ? '받기' : n + '점 필요'}"><img src="${uiIcon(icon)}" alt=""><em class="oL">${got ? '받음' : n}</em></button>`; }).join('')}</div><div class="mw-note">${w.got && D.need.every((_, i) => w.got[i]) ? '' : unlocked ? `받을 상자 ${unlocked}개` : `다음 상자까지 ${Math.max(0, D.need.find(n => w.pts < n) - w.pts)}점`}</div>` : '';
      return `<div class="md ${open ? '' : 'lock'}"><div class="md-t">${M.name}</div><div class="md-s">${M.sub}</div><div class="md-i">${open ? `최고 <b>${m.best || 0}%</b> · ${modeDbg(id) ? '<b>디버그로 열림</b> · 횟수 제한 없음' : `오늘 <b>${left}/${M.tries}</b>`}` : `챕터 ${M.open}을 깨면 열립니다`}</div><button class="btn ${CX_OLD && id === 'eel' ? 'red' : 'gold'}" data-mode="${id}" ${open && left > 0 ? '' : 'disabled'}>${open ? (left > 0 ? '도전하기' : '내일 다시') : '잠김'}</button>${boxes}</div>`; };
    this.popup(`<div class="card-pop modes" style="--c:#a64af0;--d:#4e1a8c"><div class="hd">도전</div><button class="x" data-close>✕</button>${card('seal')}${card('eel')}${fallCardHTML()}<div class="note">도전은 에너지를 쓰지 않습니다. 하루 횟수는 날이 바뀌면 다시 찹니다.</div></div>`);
    $('pop').querySelectorAll('[data-mw]').forEach(b => b.onclick = () => { const [id, ix] = b.dataset.mw.split(':'), i = +ix, m = modeState(id), got = !!m.wk.got[i], need = MODE_WEEK[id].need[i]; if (got) return; if (m.wk.pts < need) { sfx.empty(); this.rwTip(b, MODE_WEEK[id].rw[i], `이번 주 ${need}점이면`, `${need - m.wk.pts}점 남음`)   /* F12 채점 '이번 주 150점이 지금 점수로 읽힘' → '…점이면' */; return; } const r = modeWeekClaim(id, i); if (!r) return; sfx.reward(); b.classList.remove('ready'); b.classList.add('got', 'pop'); b.querySelector('em').textContent = '받음'; const count = (modeOpen('seal') ? modeWeekReady('seal') : 0) + (modeOpen('eel') ? modeWeekReady('eel') : 0); const note = b.closest('.md').querySelector('.mw-note'); note.textContent = m.wk.got && MODE_WEEK[id].need.every((_, j) => m.wk.got[j]) ? '이번 주 다 받음' : modeWeekReady(id) ? `받을 상자 ${modeWeekReady(id)}개` : `다음 상자까지 ${Math.max(0, MODE_WEEK[id].need.find(n => m.wk.pts < n) - m.wk.pts)}점`; sparkBurst(b, '#ffd34d', 16, 1); if (r.item) this.toast(`${GRADES[r.item.g].name} 장비를 받았습니다`); this.refreshTop(); });
    $('pop').querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (!Meta.s.equip.weapon) { this.toast('무기를 장착해야 출발할 수 있습니다'); return; } this.closePop(); $('lobby').classList.remove('on'); if (!startMode(b.dataset.mode)) { $('lobby').classList.add('on'); this.toast('지금은 도전할 수 없습니다'); } });
  },
  showModeResult(o) {
    $('pause').classList.remove('on');
    const el = $('mResult'); el.classList.remove('skip'); el.classList.add('on');
    const D = MODE_WEEK[o.id], max = D.need[D.need.length - 1], stages = o.wkStages || [], B = 1.1 + .15 + (o.gem ? 1 : 0) * .12 + .3, crossAt = stages.length ? B + Math.max(...stages.map(n => (D.need[n - 1] - o.wkFrom) / Math.max(1, o.wkTo - o.wkFrom))) * .4 : 0, stampAt = crossAt, okAt = stages.length ? stampAt + .55 : Math.max(2, B + .6);   /* 흐름서 M-23: 보상 칸이 다 나온 순간(B)부터 0.4초 동안 막대가 차고, 문턱을 지나는 순간 도장 · 확인 = 도장 닿음(+0.2) + 0.35초 */
    el.style.setProperty('--rw', '1.1s'); el.style.setProperty('--ok', okAt + 's');
    el.innerHTML = `<div class="rs-t oL" style="color:${o.win ? '#ffd24a' : '#ff6a78'}">${o.title}</div>
      <div class="rs-g">${o.stats.map(([v, l]) => `<div><b class="oL">${v}</b>${l}</div>`).join('')}</div>
      <div class="rs-r"><h4>획득 보상</h4>${o.best ? `<div class="rs-note first oL">최고 기록 갱신! ${o.bestScore}%</div>` : `<div class="rs-note">최고 기록 ${o.bestScore || 0}%</div>`}<div class="rs-items"><div class="cu"><img src="${uiIcon('cur_gold')}" alt=""><b class="oL">${fmt(o.gold)}</b></div>${o.gem ? `<div class="cu"><img src="${uiIcon('cur_gem')}" alt=""><b class="oL">${o.gem}</b></div>` : ''}</div><div class="mw-result"><div class="bar"><i style="width:${modeWeekPct(o.id, o.wkFrom || 0)}%"></i><span>이번 주 누적 <b>${o.wkFrom || 0}</b> → <b>${o.wkFrom || 0}</b>점</span></div>${stages.length ? `<div class="rs-note first st oL" style="--sd:${stampAt}s">주간 보상 ${stages[0]}${stages.length > 1 ? `~${stages[stages.length - 1]}` : ''}단계! <small>도전 창에서 받기</small></div>` : (n => n ? `<div class="rs-note mw-next">다음 상자까지 ${n - (o.wkTo || 0)}점</div>` : '')(D.need.find(n => (o.wkTo || 0) < n))}</div></div>
      ${!CUE_OLD && o.left > 0 ? `<div class="fl-acts"><button class="btn gray" id="mdLobby">로비로</button><button class="btn gold" id="rsOk">한 판 더 <small>${o.left}번 남음</small></button></div>` : '<button class="btn gold" id="rsOk" style="width:calc(var(--u)*56)">확인</button>'}`;
    const bar = el.querySelector('.mw-result .bar'), num = bar.querySelector('span'); setTimeout(() => { if (!el.classList.contains('on')) return; const t0 = performance.now(), tick = () => { if (!el.classList.contains('on')) return; const k = Math.min(1, (performance.now() - t0) / 400), v = Math.round(o.wkFrom + (o.wkTo - o.wkFrom) * k); bar.querySelector('i').style.width = modeWeekPct(o.id, v) + '%'; num.innerHTML = `이번 주 누적 <b>${o.wkFrom}</b> → <b>${v}</b>점`; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, B * 1000);
    if ($('mdLobby')) { $('mdLobby').onclick = () => { sfx.tap(); this.backToLobby(); }; $('rsOk').onclick = () => { sfx.tap(); el.classList.remove('on'); if (!startMode(o.id)) this.backToLobby(); }; } else $('rsOk').onclick = () => { sfx.tap(); this.backToLobby(); };   // v109 남은 횟수가 있으면 바로 한 판 더
    if (stages.length) setTimeout(() => { if (el.classList.contains('on')) sfx.cardLock(2); }, stampAt * 1000 + 200);
    sfx.reward();
  },

  /* ───── 장비 ───── */
  heroHTML() {
    const s = Meta.s, wi = Meta.equipped('weapon'), show = this.sub === 'gods' && this.godView ? this.godView : s.god, sw = Meta.godLv(show) && Meta.equipped('weapon', show), src = `assets/god/${show}/${sw ? (sw.g >= GRADE_S ? 'big_armed_s' : 'big_armed') : 'big_bare'}.webp`;
    return `<div class="aura" style="--ac:${wi ? GRADES[wi.g].glow : 'transparent'}"></div><div class="hero ${this._swap ? (this._swap === 'drop' ? 'swap drop' : 'swap') : ''}"><img src="${src}" alt=""></div>`;
  },
  slotHTML(S) {
    const it = Meta.equipped(S.id), lv = Meta.s.slotLv[S.id], up = Meta.canUpgrade(S.id);
    const ph = uiIcon(S.id === 'weapon' ? 'w_' + Meta.s.god : S.id + '_a');
    if (!it) return `<button class="slot empty" data-slot="${S.id}"><img class="ph" src="${ph}" alt=""><span class="sl-nm">${S.name}</span><span class="lv oL">Lv.${lv}</span></button>`;
    return `<button class="slot" data-slot="${S.id}">${itemTile(it, 'mini noown', 'span')}<span class="lv oL">Lv.${lv}</span>${up ? '<span class="it-up lvup"></span>' : ''}</button>`;
  },
  r_gear() {
    const s = Meta.s, godsTab = this.sub === 'gods', el = $('s_gear'), st = Meta.stats(godsTab && this.godView ? this.godView : s.god); el.className = 'screen on';
    const side = godsTab ? this.godPanelHTML() : `<div class="col l">${SLOTS.filter(x => x.side === 'L').map(x => this.slotHTML(x)).join('')}</div><div class="col r">${SLOTS.filter(x => x.side === 'R').map(x => this.slotHTML(x)).join('')}</div>`;
    const stage = `<div class="hero-stage ${godsTab ? 'gods-on' : ''}">${this.heroHTML()}${side}<div class="statbar oL"><img src="${uiIcon('cur_power')}" alt=""><span><span class="sl">공격력</span>${st.atk}</span><span style="width:calc(var(--u)*1)"></span><img src="${uiIcon('armor_a')}" alt=""><span><span class="sl">체력</span>${st.hp}</span><button class="iw" id="bInfo">i</button></div></div>`;
    const tabs = `<div class="sub-tabs"><button class="st oL ${this.sub === 'gods' ? 'on' : ''}" data-sub="gods">캐릭터</button><button class="st oL ${this.sub === 'gear' ? 'on' : ''}" data-sub="gear">장비${s.inv.some(i => i.isNew) ? '<i class="badge" style="top:8%;right:30%">!</i>' : ''}</button></div>`;
    const P = this._panes || (this._panes = { gear: document.createElement('div'), gods: document.createElement('div') }), pane = P[this.sub];
    pane.className = 'gpane'; setHTML(pane, stage + tabs + (this.sub === 'gear' ? this.gearPane() : this.godsPane()), this.sub === 'gear' ? this.sort : 'gods');
    if (el.firstChild !== pane || el.childNodes.length !== 1) el.replaceChildren(pane);
    this._swap = false;
    el.onclick = e => this.gearClick(e);
  },
  gearPane() {
    const s = Meta.s, list = s.inv.filter(i => !Meta.isEquipped(i.uid));
    list.sort(this.sort === 'grade' ? (a, b) => b.g - a.g || SLOTS.findIndex(x => x.id === GEAR[a.d].slot) - SLOTS.findIndex(x => x.id === GEAR[b.d].slot) : (a, b) => SLOTS.findIndex(x => x.id === GEAR[a.d].slot) - SLOTS.findIndex(x => x.id === GEAR[b.d].slot) || b.g - a.g);
    const sc = SLOTS.map(S => `<div class="sc"><img src="${uiIcon('cur_scroll')}" alt=""><img class="mini" src="${uiIcon(S.id === 'weapon' ? 'w_' + s.god : S.id + '_a')}" alt=""><b class="oL">${s.scrolls[S.id]}</b></div>`).join('');
    const nb = Meta.bestPlan().length;
    return `<div class="toolbar"><button class="btn glass" id="bSort"><i class="ic-sort"></i>${this.sort === 'grade' ? '등급순' : '부위순'}</button><span class="tb-gap"></span><button class="btn ${nb ? 'green' : 'glass dimb'}" id="bBest">일괄 장착${nb ? `<b class="cnt">${nb}</b>` : ''}</button>${this.forgeBtn()}</div><div class="scroll" id="gearScroll"><div class="sect top"><span>보유 장비</span><b>${list.length}</b></div><div class="grid">${list.map(i => itemTile(i)).join('') || '<div class="muted" style="grid-column:1/6;text-align:center;padding:calc(var(--u)*8)">가방이 비었습니다</div>'}</div><div class="sect"><span>강화 두루마리</span></div><div class="scgrid">${sc}</div>${s.abyss || s.cleared.slice(BIOMES.length).some(Boolean) || Meta.chapterOpen(BIOMES.length) ? `<div class="sect ab"><span><img src="${uiIcon('cur_abyss')}" alt="">${ABYSS.name}</span><b>${s.abyss || 0}</b><i>어려움에서 얻고, 전설 이상 합성에 듭니다</i></div>` : ''}</div>`;
  },
  /* 캐릭터 탭의 무대: 장비 칸 대신 오른쪽 패널(이름 · 고유 능력 Lv.1~4 · 해금/출전/레벨 업 버튼). 궁수의 전설 2 배치 */
  godPanelHTML() {
    const s = Meta.s, cur = this.godView || s.god, G = GOD_BY[cur], lv = Meta.godLv(cur), info = Meta.godInfo(cur), cost = Meta.godCost(cur);
    const rows = [[G.passive, 1], ...GOD_LV[cur].map(([t], n) => [t + (LINE_K.godLv[n + 2] ? ` · ${Meta.lineText(GOD_LINE[cur], LINE_K.godLv[n + 2])}` : ''), n + 2])].map(([t, n]) => `<div class="gl ${n <= lv ? 'on' : ''} ${CX_OLD || this._glAll || n === Math.max(1, lv) || n === Math.max(1, lv) + 1 || lv === 4 && n === 3 ? '' : 'hid'}"><b class="oL">Lv.${n}</b> ${t}</div>`).join('') + (CX_OLD ? '' : `<button class="gl-more" type="button">${this._glAll ? '간단히' : '모든 레벨 보기'}</button>`);   // v103 채점 '작은 글 네 줄이 한꺼번에' → 지금 · 다음 레벨만   // v73 레벨마다 계열 강화 글
    const cnt = c => `<small>${info.shard}/${c}</small>`;
    const price = Meta.godPrice(cur), get = GOD_GET[cur] || {};   // v38 뽑기 없음: 조각 50개면 해금, 모자라면 보석 구매(조각만큼 깎임) 또는 챕터 클리어 보상
    const act = !lv ? (info.shard >= cost ? `<button class="btn green" id="gUp">해금 ${cnt(cost)}</button>` : price !== null ? `<button class="btn gold" id="gBuy"><img src="${uiIcon('cur_gem')}" alt="">${fmt(price)} <small>데려오기</small></button>` : `<span class="gmax oL">챕터 ${get.chapter} 클리어 보상</span>`)
      : `${s.god !== cur ? '<button class="btn gold" id="gSel">출전</button>' : ''}${cost !== null ? `<button class="btn green" id="gUp" ${info.shard >= cost ? '' : 'disabled data-why="신 조각이 모자랍니다. 상자에서 얻습니다"'}>레벨 업 ${cnt(cost)}</button>` : '<span class="gmax oL">최대 레벨</span>'}`;
    return `<div class="gpanel"><div class="gname oL"><span style="--rk:${G.rankCol}" class="grk">${G.rank}</span>${G.name}</div><div class="gsub">${G.title} · ${(w => w ? Meta.weaponName(w) : G.weapon)(Meta.godLv(cur) && Meta.equipped('weapon', cur))}</div><div class="gpips">${[1, 2, 3, 4].map(n => `<i class="${n <= lv ? 'on' : ''}"></i>`).join('')}</div>${rows}<div class="god-act">${act}</div></div>`;
  },
  /* 캐릭터 목록: 4열 카드(등급 색 바탕 · 얼굴 위주 · 조각 막대). 새 신이 들어올 자리(준비 중)를 미리 채워 12칸을 맞춘다. 안내 글은 목록 아래 */
  godsPane() {
    const s = Meta.s, cur = this.godView || s.god, G = GOD_BY[cur], lv = Meta.godLv(cur);
    // v67a: 낮은 등급부터 표시하고, 같은 등급은 얻는 길 순으로 고정한다.
    const TIERS = RANK_ORDER.map(r => [r, { '희귀': 't1', '영웅': 't2', '전설': 't3' }[r]]);
    const card = g => {
      const i = Meta.godInfo(g.id), c = Meta.godCost(g.id), l = Meta.godLv(g.id), pct = c ? Math.min(100, i.shard / c * 100) : 100, t = (TIERS.find(x => x[0] === g.rank) || TIERS[2])[1];
      return `<button class="gc ${t} ${l ? '' : 'lock'} ${g.id === cur ? 'sel' : ''} ${c !== null && i.shard >= c ? 'ready' : ''}" data-god="${g.id}" aria-label="${g.rank} ${g.name}"><span class="pt"><img src="assets/god/${g.id}/big_bare.webp" alt=""><span class="gfx"></span>${l ? `<span class="rk oL">Lv.${l}</span>` : `<img class="lk" src="${uiIcon('ico_lock')}" alt="">`}<span class="gnm oL">${g.name}</span></span>${l ? mframe(Meta.masteryFrame(g.id)) : ''}${s.god === g.id ? '<span class="on oL">출전 중</span>' : ''}<span class="pg oL"><i style="width:${pct}%"></i><img src="${uiIcon('cur_shard')}" alt=""><span>${c === null ? '최대' : i.shard + '/' + c}</span></span></button>`;
    };
    const cards = TIERS.map(([r, t]) => { const gs = GODS.filter(g => g.rank === r).sort(godOrder); if (!gs.length) return ''; const own = gs.filter(g => Meta.godLv(g.id)).length;
      return `<div class="gtier ${t}"><span class="gem"></span><b class="oL">${r}</b><i>${own}/${gs.length}</i><span class="ln"></span></div>` + gs.map(card).join(''); }).join('');
    const soon = Array.from({ length: Math.max(0, GODS_PLANNED - GODS.length) }, () => '<div class="gc soon"><span class="pt"><b>?</b></span><span class="pg oL"><span>준비 중</span></span></div>').join('');
    const nextBonus = lv && lv < GOD_LV_MAX ? ` · 다음 레벨 +${Math.round(GOD_LV_BONUS * 100)}%` : '';
    const share = Meta.godShare(cur), all = Meta.accountBonus(), pc = x => (x * 100).toFixed(x * 100 % 1 ? 1 : 0);
    const acc = `<div class="gacc oL"><b>모든 신에게 주는 보너스</b><span>이 신 공격력 +${pc(share.atk)}% · 체력 +${pc(share.hp)}%</span><span>전체 합계 공격력 +${pc(all.atk)}% · 체력 +${pc(all.hp)}%</span></div>`;
    const about = `<div class="gabout oL"><b>${G.name}</b> 연사 ${Math.round(100 / G.fire)}% · 피해 ${Math.round(G.dmg * 100)}% · 탄창 ${G.ammo}${RANK_STAT[G.rank] > 1 ? ` · ${G.rank} 등급 +${Math.round((RANK_STAT[G.rank] - 1) * 100)}%` : ''}${lv ? ` · 레벨 효과 +${Math.round((lv - 1) * GOD_LV_BONUS * 100)}%${nextBonus}` : (GOD_GET[cur] && GOD_GET[cur].chapter ? `<br>챕터 ${GOD_GET[cur].chapter}을 처음 깨면 함께합니다` : '<br>보석으로 데려올 수 있습니다. 가진 조각만큼 값이 내려갑니다')}</div>`;
    // v73 카드 계열 강화(묶음 2): 이 신이 키운 계열 한 줄 + '성장 보기'
    const L = LINES[GOD_LINE[cur]], lt = Meta.lineTotals(cur), lw = lt.fw[GOD_LINE[cur]] || 0, ld = lt.fd[GOD_LINE[cur]] || 0, pcl = x => Math.round(x * 100);
    const gline = `<button class="gline oL" id="gLine" style="--lc:${L.col}"><span class="gl-k">카드 계열</span><b>${L.name}</b><span class="gl-v">${lw || ld ? `${lw ? `잘 나옴 +${pcl(lw)}%` : ''}${lw && ld ? ' · ' : ''}${ld ? `피해 +${pcl(ld)}%` : ''}` : '아직 강화 없음'}</span><span class="gl-go">성장 보기 ›</span></button>`;
    return `<div class="scroll" id="godScroll"><div class="gods">${cards}${soon}</div>${about}${acc}${this.masteryLine(cur)}${gline}</div>`;
  },
  /* ───── v76 신 숙련(묶음 3) 화면: 신 탭 숙련 줄 · '숙련 길' 창 · 결과 화면 막대 ─────
     다음 단계 하나와 그다음 큰 단계(★) 하나만 보여 준다(끝이 바로 보이지 않게, 31번 문서 4-3). 전체 표는 '숙련 길'에서 */
  masteryTag(T) { return MASTERY_LIVE.includes(T.kind) ? '' : ' <i class="ms-soon">곧 열림</i>'; },
  masteryLine(id) {
    const m = Meta.mastery(id), t = Meta.masteryTitle(id), own = Meta.godLv(id) > 0;
    const next = MASTERY_TRACK.find(T => T.lv > m.lv), big = MASTERY_TRACK.find(T => T.big && T.lv > m.lv && T !== next);
    const nx = m.max ? `숙련 별 ★${m.star + 1}까지 ${fmt(m.need - m.cur)}점` : `다음 Lv.${next.lv} · ${Meta.masteryText(id, next)}${this.masteryTag(next)}`;
    const bg = !m.max && big ? `<span class="gm-nx big">★ Lv.${big.lv} · ${Meta.masteryText(id, big)}${this.masteryTag(big)}</span>` : '';
    const subAsk = own && m.lv >= Meta.masterySubLv() && !Meta.godInfo(id).sub ? `<span class="gm-nx big">부 계열을 고를 수 있어요(${(GOD_MASTERY[id] || { sub: [] }).sub.map(k => LINES[k].name).join(' / ')}) ›</span>` : '';
    return `<button class="gline gmast oL" id="gMast"><span class="gl-k">숙련</span><b>Lv.${m.lv}${m.star ? ` ★${m.star}` : ''}</b><span class="gl-v">${t ? `「${t}」` : own ? '이 신으로 플레이하면 쌓여요' : '데려오면 쌓이기 시작해요'}</span><span class="gl-go">숙련 길 ›</span><span class="ibar gm-bar"><i style="width:${Math.round(m.cur / m.need * 100)}%"></i></span><span class="gm-nx">${nx}</span>${subAsk || bg}</button>`;
  },
  masteryPop(id) {
    const G = GOD_BY[id], m = Meta.mastery(id), t = Meta.masteryTitle(id), P = MASTERY_PTS;
    const mfH = Meta.godLv(id) ? Meta.masteryFrame(id) : 0;   // v87-night M-26 ③
    const head = `<div class="lp-head" style="--lc:#ffd34d">${mfH ? `<span class="mfh"><img src="assets/god/${id}/big_bare.webp" alt="">${mframe(mfH, .07, .07)}</span>` : `<img src="assets/god/${id}/big_bare.webp" alt="">`}<div><small>${G.name}의 숙련${t ? ` · 「${t}」` : ''}</small><b class="oL">Lv.${m.lv}${m.star ? ` ★${m.star}` : ''}</b>
      <div class="lp-st"><span>${m.max ? `별 ★${m.star + 1}` : `Lv.${m.lv + 1}까지`}</span><span class="lp-bar"><i style="width:${Math.round(m.cur / m.need * 100)}%"></i></span><em>${fmt(m.cur)}/${fmt(m.need)}</em></div></div></div>`;
    const row = T => { const on = m.lv >= T.lv; return `<div class="td-row lp-row ms-row ${on ? 'act' : 'lock'} ${T.big ? 'big' : ''}" style="--lc:${T.big ? '#ffd34d' : LINES[GOD_LINE[id]].col}"><span class="ms-lv oL">${T.big ? '★' : ''}Lv.${T.lv}</span><div><small${T.kind === 'frame' ? ' class="mfr-t"' : ''}>${T.kind === 'frame' ? mframeMini(id, T.v) : ''}${Meta.masteryText(id, T)}${this.masteryTag(T)}</small></div><span class="lp-on oL">${on && MASTERY_LIVE.includes(T.kind) ? '✓' : ''}</span></div>`; };
    const M = GOD_MASTERY[id], subLv = Meta.masterySubLv(), sub = Meta.godInfo(id).sub, canSub = Meta.godLv(id) > 0 && m.lv >= subLv;
    const pick = M ? `<div class="ms-sub"><small>${canSub ? (sub ? '부 계열 · 언제든 바꿀 수 있어요' : '부 계열을 고르세요 · 고른 쪽 카드가 더 잘 나와요') : `부 계열 · Lv.${subLv}에 고를 수 있어요`}</small>${M.sub.map(k => `<button class="lp-chip ms-sb ${sub === k ? 'on' : ''}" data-sub="${k}" style="--lc:${LINES[k].col}" ${canSub ? '' : 'disabled'}>${LINES[k].name}${sub === k ? ' ✓' : ''}</button>`).join('')}</div>` : '';
    this.popup(`<div class="card-pop today-pop line-pop ms-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">숙련 길</div><button class="x" data-close>✕</button>${head}${pick}<div class="td-list">${MASTERY_TRACK.map(row).join('')}<div class="td-row lp-row ms-row ${m.max ? 'act' : 'lock'}" style="--lc:#ffd34d"><span class="ms-lv oL">★</span><div><small>Lv.20 뒤 ${fmt(MASTERY_STAR)}점마다 숙련 별 하나(끝 없음)</small></div><span class="lp-on oL">${m.star ? '★' + m.star : ''}</span></div></div><div class="note">숙련은 <b>${G.name}</b>(으)로 플레이해야만 쌓여요. 공격력 · 체력은 그대로이고, 카드 고르는 판이 달라집니다.<br>판 통과 ${P.stage} · 보스 ${P.boss} · 이 신으로 처음 깬 챕터 ${P.firstClear} · 신성 폭주 ${P.high}(한 판 ${P.highMax}번까지) · 어려움 ×${P.hardMul}</div></div>`);
    const at = $('pop').querySelector(`.ms-row.lock`); if (at) at.scrollIntoView({ block: 'center' });   // 다음 단계가 보이게
    $('pop').querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { if (!Meta.setSub(id, b.dataset.sub)) return; sfx.reward(); this.masteryPop(id); this.toast(`부 계열: ${LINES[b.dataset.sub].name}`); if ($('lobby').classList.contains('on')) this.render(); });
  },
  /* 결과 화면 숙련 막대: 전 → 후. 단계가 오르면 막대를 0부터 채우고 '숙련 Lv.n!'과 받은 보상 */
  masteryRes(M) {
    if (!M || !M.gain) return '';
    const a = M.after, b = M.before, up = a.lv > b.lv || M.starUp > 0, pc = x => Math.round(x.cur / x.need * 100);
    const ups = M.ups.map(T => `<span${T.kind === 'frame' ? ` class="mfr-t f${T.v}"` : ''}>${M.ups.length > 1 ? `Lv.${T.lv} ` : ''}${T.kind === 'frame' ? mframeMini(M.god, T.v) : ''}${Meta.masteryText(M.god, T)}${this.masteryTag(T)}</span>`).join('');
    /* v87-night M-26: 테두리는 지금 가진 가장 높은 단계 하나. 이번 판에 새로 얻었으면(두 단계를 넘어도 높은 것 하나만) 숙련 글(rw+0.5초) 뒤 rw+0.7초에 내려앉음 */
    const fNow = Meta.masteryFrame(M.god), fNew = M.ups.filter(T => T.kind === 'frame').map(T => T.v).pop() || 0;
    return `<div class="rs-m ${up ? 'lvup' : ''}" style="--w0:${up ? 0 : pc(b)}%;--w1:${pc(a)}%">${fNow ? `<span class="mfh"><img src="assets/god/${M.god}/big_bare.webp" alt="">${mframe(fNow, .07, .07, fNew ? 'new' : '')}</span>` : `<img src="assets/god/${M.god}/big_bare.webp" alt="">`}<div class="rs-mb"><div class="rs-mt oL"><b>${GOD_BY[M.god].name} 숙련 Lv.${a.lv}${a.star ? ` ★${a.star}` : ''}</b><em>+${M.gain}${M.first ? ' · 처음 깬 챕터' : ''}</em></div><span class="ibar"><i></i></span>${up ? `<div class="rs-mu oL"><b>${a.lv > b.lv ? `숙련 Lv.${a.lv}!` : `숙련 별 ★${a.star}!`}</b>${ups}</div>` : `<small class="oL">${a.max ? `다음 별까지 ${fmt(a.need - a.cur)}` : `Lv.${a.lv + 1}까지 ${fmt(a.need - a.cur)}`}</small>`}</div></div>`;
  },
  gearClick(e) {
    const t = e.target, sl = t.closest('.slot'), it = t.closest('.grid .it'), st = t.closest('.st'), gc = t.closest('.gc');
    if (st) { sfx.tap(); this.sub = st.dataset.sub; this.r_gear(); return; }
    if (sl) { sfx.tap(); this.slotPop(sl.dataset.slot); return; }
    if (it) { sfx.tap(); this.itemPop(it.dataset.uid); return; }
    if (t.closest('#bSort')) { sfx.tap(); this.sort = this.sort === 'grade' ? 'slot' : 'grade'; this.r_gear(); return; }
    if (t.closest('#bForge')) { if (!Meta.featOpen('forge')) { this.lockNudge(t.closest('#bForge'), 'forge'); return; } sfx.tap(); this.openForge(); return; }
    if (t.closest('#bBest')) { this.equipAll(); return; }
    if (t.closest('#bInfo')) { sfx.tap(); this.statPop(); return; }
    if (t.closest('#gLine')) { sfx.tap(); this.linePop(this.godView || Meta.s.god); return; }
    if (t.closest('.gl-more')) { sfx.tap(); this._glAll = !this._glAll; this.r_gear(); return; }
    if (t.closest('#gMast')) { sfx.tap(); this.masteryPop(this.godView || Meta.s.god); return; }
    if (gc) { sfx.tap(); if (gc.dataset.god !== this.godView) this.heroDrop(); this.godView = gc.dataset.god; this.r_gear(); return; }
    if (t.closest('#gSel')) { const p0 = Meta.power(); sfx.tap(); loadGod(this.godView); Meta.selectGod(this.godView); this.heroDrop(GOD_BY[this.godView].shot); this.render(); powerPill(p0, Meta.power()); /* v113 신을 바꾸면 전투력이 얼마나 달라지는지 */ this.toast(GOD_BY[this.godView].name + ' 출전'); return; }
    if (t.closest('#gBuy')) { const id = this.godView, p0 = Meta.power(); if (Meta.buyGod(id)) { sfx.reward(); loadGod(id); const rise = this.godRise && this.godRise(id, true, Meta.power() - p0); if (!rise) this.toast(GOD_BY[id].name + ' 합류!'); this.heroDrop(GOD_BY[id].shot); this.render(); if (!rise) powerPill(p0, Meta.power()); } else { sfx.empty(); this.lack(t.closest('#gBuy'), 'gem'); this.toast('보석이 모자랍니다. 임무에서 받을 수 있습니다'); } return; }
    if (t.closest('#gUp')) { const id = this.godView || Meta.s.god, p0 = Meta.power(); if (Meta.godUp(id)) { sfx.reward(); if (this.godRise && this.godRise(id, Meta.godLv(id) === 1, Meta.power() - p0)) { this._swap = true; this.render(); return; } setTimeout(() => powerPill(p0, Meta.power()), 0); this.toast(Meta.godLv(id) > 1 ? `Lv.${Meta.godLv(id)}이 되었습니다${LINE_K.godLv[Meta.godLv(id)] ? ` · ${Meta.lineText(GOD_LINE[id], LINE_K.godLv[Meta.godLv(id)])}` : ''}` : '해금했습니다'); this._swap = true; this.render(); } return; }
  },
  /* v58 장비 장착 이동(Y06): 상세 창의 장비 그림이 장착 칸까지 0.28초 날아가 끼워지고, 도착하면 칸이 튀며 불꽃(예전에는 창이 닫히자마자 칸에 들어가 있었다).
     장착 자체는 누른 순간 끝나 있다. 보이는 것만 늦춘다. 시험에서는 window.__noTopFx로 끈다 */
  flyGrab(el) { return el ? { node: el.cloneNode(true), r: el.getBoundingClientRect() } : null; },
  equipFly(src, sl, done) {
    const lob = $('lobby'), it = sl.querySelector('.it');
    if (!src || !src.r.width || !it || !lob.animate || window.__noTopFx) { done(); return; }
    const L = lob.getBoundingClientRect(), a = src.r, b = it.getBoundingClientRect(), g = src.node, k = b.width / a.width, dx = b.left - a.left, dy = b.top - a.top;
    g.classList.add('eq-fly'); g.style.left = (a.left - L.left) + 'px'; g.style.top = (a.top - L.top) + 'px'; g.style.width = a.width + 'px'; g.style.height = a.height + 'px';
    lob.appendChild(g); it.style.visibility = 'hidden';
    const an = g.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * .5}px,${dy * .5 - L.height * .04}px) scale(${(1 + k) / 2 * 1.1})`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: 280, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    let fin = false; const end = () => { if (fin) return; fin = true; g.remove(); if (it.isConnected) it.style.visibility = ''; done(); };
    an.onfinish = end; an.oncancel = end; setTimeout(end, 520);
  },
  /* v54 캐릭터 등장(Y06): 다음에 그릴 때 캐릭터가 위에서 떨어져 착지한다(0.55초). 착지 순간 발 소리, 출전 · 합류면 그 신의 발사음 한 번 */
  heroDrop(shot) { this._swap = 'drop'; const k = this._dropK = (this._dropK || 0) + 1; setTimeout(() => { if (this._dropK !== k || !$('lobby').classList.contains('on')) return; sfx.land(); if (shot) setTimeout(() => { if (this._dropK === k && $('lobby').classList.contains('on')) sfx.shotOf(shot); }, 160); }, 300); },
  /* v53 화면 전환 덮개(Y03): 화면이 바뀐 직후 어두운 안개가 0.42초에 걸쳐 걷힌다. 화면을 바꾸는 일 자체는 늦추지 않는다(조작 · 시험 흐름 그대로) */
  loadProgress(label, bar, percent, ready = false, width = percent, readyText = '화면을 터치하세요', busyText = '불러오는 중') {
    label.textContent = ready ? readyText : `${busyText} ${percent}%`;
    bar.firstElementChild.style.width = (ready ? 100 : width) + '%';
    if (ready) bar.classList.add('done');
  },
  /* M-20 판 앞 기다림은 첫 로딩 타이틀과 같은 화면이라 글로 구분한다(채점: '되돌아간 것처럼 보임') */
  /* v86 흐름서 M-20(오너 2026-12-21 '판 앞 기다림을 다른 게임들처럼'): 예전엔 타이틀 화면을 그대로 다시 띄워 '타이틀로 돌아간 것'처럼 보였다(채점 3번 같은 지적).
     이제 모바일 게임 로딩 화면 = 들어갈 챕터 섬 그림(로비에서 쓰던 그림) + 챕터 이름 + 진행 막대와 % + 아래 팁 한 줄(3.5초마다 바뀜). 로고 · 부제 · 빌드 글은 숨긴다 */
  showRunLoading(ch) {
    const title = $('mTitle'), label = $('tgo'), bar = $('tbar'), fill = bar.firstElementChild;
    const c = ch ?? Meta.s.chapter ?? 0, I = chapterInfo(c), tips = RUN_TIPS.slice(); let ti = Meta.s.total && Meta.s.total.runs ? Math.floor(Math.random() * tips.length) : 0, tipT = 0;
    let rl = title.querySelector('.rl'); if (!rl) { rl = document.createElement('div'); rl.className = 'rl'; title.appendChild(rl); }
    rl.innerHTML = `<img class="rl-art" src="assets/ui/isle${c % BIOMES.length + 1}.webp" alt=""><div class="rl-ch oL">${I.deep ? '어려움 ' + I.no : '챕터 ' + I.no}</div><div class="rl-nm oL">${I.B.name}</div><div class="rl-tip oL"><b>TIP</b><span>${tips[ti]}</span></div>`;
    const sp = rl.querySelector('.rl-tip span'); tipT = setInterval(() => { ti = (ti + 1) % tips.length; sp.classList.remove('in'); void sp.offsetWidth; sp.textContent = tips[ti]; sp.classList.add('in'); }, 3500);
    const shown = title.classList.contains('on'), done = bar.classList.contains('done');
    const text = label.textContent, width = fill.style.width;
    bar.classList.remove('done');
    this.loadProgress(label, bar, 0, false, 0, undefined, RUN_LOAD_TEXT);
    title.classList.add('on', 'run-load');
    return () => {
      clearInterval(tipT); rl.remove();
      title.classList.remove('run-load');
      title.classList.toggle('on', shown);
      bar.classList.toggle('done', done);
      label.textContent = text;
      fill.style.width = width;
    };
  },
  cover(wait = false) {
    let c = $('cover');
    if (!c) { c = document.createElement('div'); c.id = 'cover'; $('stage').appendChild(c); }
    c.classList.remove('go');
    c.classList.toggle('waiting', wait);
    if (!wait) { void c.offsetWidth; c.classList.add('go'); }
    return c;
  },
  /* v53 팝업을 사람이 닫을 때(✕ · 바깥 누름)는 0.12초 줄어들며 사라진다. 코드가 닫는 closePop()은 예전처럼 바로 닫는다 */
  popup(html) { const el = $('pop'), k = el._k = (el._k || 0) + 1, was = el.classList.contains('on') && !el.classList.contains('out') && el.firstElementChild, wc = was ? was.className.replace(' same', '') : '', wasHd = was ? (was.querySelector('.hd') || {}).textContent : '', pos = was ? [...was.querySelectorAll('*')].filter(x => x.scrollTop > 0).map(x => [x.className, x.scrollTop]) : []; el.innerHTML = html;
    if (pos.length && el.firstElementChild && el.firstElementChild.className === wc) for (const [c, t] of pos) { const x = [...el.querySelectorAll('*')].find(x => x.className === c); if (x) x.scrollTop = t; }   // v101 같은 창을 다시 그리면 보던 자리 그대로
    if (wasHd && !CX_OLD && (el.querySelector('.hd') || {}).textContent === wasHd && el.firstElementChild.className === wc) el.firstElementChild.classList.add('same');   // v102 같은 창이면 다시 '열리는' 모션 없이 내용만 바뀐다(강화할 때마다 창이 깜박이던 것)
    el.classList.remove('out'); el.classList.add('on'); el.onclick = e => { const sm = e.target.closest('.sk-more'); if (sm) { sfx.tap(); this._skAll = sm.parentNode.classList.toggle('all'); return; } if (e.target === el || e.target.closest('[data-close]')) { if (el.classList.contains('out')) return; sfx.tap(); this.tipOff(); el.classList.add('out'); setTimeout(() => { if (el._k === k && el.classList.contains('out')) el.classList.remove('on', 'out'); }, 120); } }; },
  closePop() { this.tipOff();   /* v90 채점: 창을 닫아도 '아직 모자람' 풍선이 로비에 남던 것 */ const el = $('pop'); el._k = (el._k || 0) + 1; el.classList.remove('on', 'out'); },
  itemBody(it, lvBonus) {
    const S = SLOT_BY[GEAR[it.d].slot], G = GEAR[it.d], stat = Meta.itemStat(it), lab = stat.stat === 'atk' ? '공격력' : '체력';
    const owner = S.id === 'weapon' ? it.god : null, name = owner ? `${Meta.weaponName(it)} · ${G.name}` : G.name;
    const usable = !owner || (Meta.godLv(owner) && owner === Meta.s.god);
    const own = owner ? `<div class="ip-own ${usable ? 'ok' : 'no'}"><b>${GOD_BY[owner].name} 전용</b>${usable ? '' : !Meta.godLv(owner) ? ` · ${GOD_BY[owner].name}를 해금하면 쓸 수 있습니다` : ` · 장착하면 ${GOD_BY[owner].name}의 무기 칸에 들어갑니다`}</div>` : '';
    /* v102 창 단순하게: 켜진 능력 + 바로 다음 등급 하나만. 나머지는 단추로 펼침(펼친 상태는 기억) */ const SK = Meta.itemSkills(it), off0 = SK.findIndex(k => !k.on), nHid = SK.filter((k, i) => !k.on && i > off0).length;
    const sk = SK.map((k, i) => `<div class="sk ${k.on ? 'on' : 'off'} ${!k.on && i > off0 ? 'hid' : ''} ${k.sig ? 'sig' : ''}" style="--c:${GRADES[k.g].color};--h:${GRADES[k.g].hi}"><i></i><em>${GRADES[k.g].name}</em><span>${k.t}</span></div>`).join('');
    return { name, usable, html: `<div class="ip-top"><div class="ip-big">${itemTile(it, 'mini noown', 'div')}</div><div class="ip-meta"><div class="ip-tags"><span class="ip-gr g${it.g}" style="${gradeVars(it.g)}">${gradeName(it.g)}</span><span class="ip-slot">${S.name}</span></div><span class="ip-lv">레벨 ${Meta.levelOf(S.id, owner)} / ${LV_MAX}</span>${own}<div class="ip-ds">${G.desc}</div></div></div>${owner ? `<div class="ip-acc">장착하면 모든 신의 공격력 +${(ACCOUNT.weaponGrade[it.g] * 100).toFixed(1).replace('.0', '')}% (등급이 오를수록 커집니다)</div>` : ''}<div class="ip-st"><img src="${uiIcon(stat.stat === 'atk' ? 'cur_power' : 'armor_a')}" alt=""><span>${lab}</span><b>+${CX_OLD ? stat.val : stat.val + (lvBonus || 0)}</b>${CX_OLD && lvBonus ? `<em>레벨 +${lvBonus}</em>` : ''}</div><div class="ip-sk ${this._skAll ? 'all' : ''}">${sk}${nHid ? `<button class="sk-more" type="button"><span>${CX_OLD ? `높은 등급 능력 ${nHid}개 더 보기` : '자세히 보기'}</span><span>접기</span></button>` : ''}</div>` };
  },
  itemPop(uid) {
    const it = Meta.item(uid); it.isNew = false; Meta.save();
    const slot = GEAR[it.d].slot, w = slot === 'weapon', owner = w ? it.god : null, b = this.itemBody(it, CX_OLD ? 0 : Math.round((Meta.levelOf(slot, owner) - 1) * SLOT_BY[slot].perLv)), /* v103 칸 레벨까지 더한 실제 값으로(장착 중인 것과 바로 비교되게) */ own = !w || !!Meta.godLv(owner), cur = Meta.equipped(slot, owner), other = w && owner !== Meta.s.god;
    const note = '';   // v36 전용 표기는 몸통(ip-own)에 한 줄로
    // 다른 신의 무기도 그 신의 무기 칸에 끼울 수 있다(해금했을 때). 지금 출전한 신이 아니면 '○○에게 장착'
    const usable = own, label = !own ? '장착 불가' : other ? `${GOD_BY[owner].name}에게 장착` : cur ? '교체' : '장착';
    const sg = Meta.canSalvage(it) && Meta.salvageGain(it);
    this.popup(`<div class="card-pop" style="${gradeVars(it.g)}"><div class="hd">${b.name}</div><button class="x" data-close>✕</button>${b.html}${note}<div class="ip-acts">${sg ? '<button class="btn red" id="ipSalv">분해</button>' : ''}<button class="btn blue" id="ipForge" ${Meta.mergeNeed(it) && Meta.featOpen('forge') ? '' : 'disabled'}>${Meta.featOpen('forge') ? '' : `<img class="ilk" src="${uiIcon('ico_lock')}" alt="">`}합성</button><button class="btn green" id="ipEq" ${usable ? '' : 'disabled'}>${label}</button></div></div>`);
    $('ipEq').onclick = () => { const p0 = Meta.power(), src = this.flyGrab($('pop').querySelector('.ip-big .it')); if (!Meta.equip(uid)) return; sfx.equip(); if (w) this._swap = true; this.closePop(); this.render(); powerPill(p0, Meta.power()); const sl = document.querySelector(`.slot[data-slot="${slot}"]`); if (sl) this.equipFly(src, sl, () => { sl.classList.add('upg'); sparkBurst(sl, GRADES[it.g].glow, 12, 1); }); };
    $('ipForge').onclick = () => { this.closePop(); this.openForge(uid); };
    if (sg) $('ipSalv').onclick = e => {
      const bt = e.currentTarget;
      if (!bt.classList.contains('arm')) { sfx.tap(); bt.classList.add('arm'); bt.innerHTML = `<span class="arm-t">한 번 더<br><small>두루마리 +${sg.scroll}</small></span>`; return; }   // 실수로 지우지 않게 두 번 누른다
      const r = Meta.salvage([uid]); if (!r.n) return; sfx.buy(); this.closePop(); this.render(); this.toast(`분해: ${SLOT_BY[sg.slot].name} 두루마리 +${sg.scroll} · 골드 +${sg.gold}`);
    };
  },
  /* 일괄 장착: 확인 없이 바로(더 좋은 것만 끼우고 빼지는 않는다). 바뀐 칸마다 빛, 전투력 변화 표시 */
  equipAll() {
    const p0 = Meta.power(), plan = Meta.equipBest();
    if (!plan.length) { sfx.tap(); this.toast('지금보다 좋은 장비가 없습니다'); return; }
    sfx.equip(); if (plan.some(x => x.slot === 'weapon')) this._swap = true; this.render(); powerPill(p0, Meta.power());
    const mine = plan.filter(x => !x.god || x.god === Meta.s.god), others = plan.length - mine.length;
    mine.forEach((x, i) => setTimeout(() => { const sl = document.querySelector(`.slot[data-slot="${x.slot}"]`); if (sl) { sl.classList.add('upg'); sparkBurst(sl, GRADES[x.to].glow, 12, 1); } }, i * 70));
    this.toast(`${mine.length ? `${mine.length}칸 장착` : ''}${mine.length && others ? ' · ' : ''}${others ? `다른 신 무기 ${others}개 장착` : ''}`);
  },
  /* 일괄 분해 확인 창(대장간): 등급을 고르고, 받을 두루마리·골드를 미리 보여 준다 */
  salvagePop(gr) {
    const s = Meta.s; gr = gr || this._salvGr || [0]; this._salvGr = gr;
    const list = Meta.salvageList(gr), sum = { gold: 0 }, by = {};
    for (const it of list) { const g = Meta.salvageGain(it); sum.gold += g.gold; by[g.slot] = (by[g.slot] || 0) + g.scroll; }
    const gain = SLOTS.filter(S => by[S.id]).map(S => `<span class="sv-g"><img src="${uiIcon(S.id + '_a')}" alt=""><img class="mini" src="${uiIcon('cur_scroll')}" alt="">+${by[S.id]}</span>`).join('');
    this.popup(`<div class="card-pop" style="--c:#dc3a46;--d:#7a141e"><div class="hd">일괄 분해</div><button class="x" data-close>✕</button>
      <div class="ua-tabs sv">${[0, 1, 2].map(g => `<button class="${gr.includes(g) ? 'on' : ''}" data-sg="${g}" style="--gc:${GRADES[g].color}">${gr.includes(g) ? '✓ ' : ''}${GRADES[g].name}</button>`).join('')}</div>
      <div class="sv-list">${list.length ? list.slice(0, 30).map(i => itemTile(i, 'mini')).join('') + (list.length > 30 ? `<span class="more">+${list.length - 30}</span>` : '') : '<div class="note">분해할 장비가 없습니다</div>'}</div>
      ${list.length ? `<div class="sv-gain">${gain}<span class="sv-g"><img src="${uiIcon('cur_gold')}" alt="">+${fmt(sum.gold)}</span></div>` : ''}
      <div class="note">착용 중 · 무기 · 지금보다 좋은 장비 · 바로 합성할 수 있는 3개 묶음은 분해하지 않습니다.</div>
      <div class="ip-acts"><button class="btn gray" data-close>취소</button><button class="btn red" id="svGo" ${list.length ? '' : 'disabled'}>분해 ${list.length ? `<small>${list.length}개</small>` : ''}</button></div></div>`);
    $('pop').querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { sfx.tap(); const g = +b.dataset.sg, n = gr.includes(g) ? gr.filter(x => x !== g) : [...gr, g].sort(); this.salvagePop(n); });
    $('svGo').onclick = () => { const r = Meta.salvage(list.map(i => i.uid)); if (!r.n) return; sfx.upgrade(); this.closePop(); this.r_forge(); this.toast(`${r.n}개 분해 · 두루마리 +${Object.values(r.scrolls).reduce((a, b) => a + b, 0)} · 골드 +${fmt(r.gold)}`); };
  },
  /* god: 무기 칸만 쓴다. 출전하지 않은 신의 전용 무기도 여기서 올린다 */
  slotPop(slot, god) {
    const S = SLOT_BY[slot], it = Meta.equipped(slot, god), s = Meta.s;
    if (!it) { this.toast(`가방에서 ${S.name}를 골라 장착하세요`); this.sub = 'gear'; return; }
    const b = this.itemBody(it, Meta.slotBonus(slot, god)), c = Meta.upgradeCost(slot, god), cap = Meta.lvCap(slot), lv = Meta.levelOf(slot, god), maxed = lv >= cap;
    const lab = S.stat === 'atk' ? '공격력' : '체력', bp = Meta.slotUpPlan(slot, god), bn = bp.to - bp.from;
    this.popup(`<div class="card-pop" style="${gradeVars(it.g)}"><div class="hd">${b.name}</div><button class="x" data-close>✕</button>${b.html}
      <div class="ip-up"><div class="row"><span>레벨 ${lv} / ${cap}</span><span style="color:#2a8c3a">다음 레벨 ${lab} +${S.perLv}</span></div>${maxed ? `<div class="row no">최대 레벨입니다</div>` : `<div class="row"><span class="${s.gold < c.gold ? 'no' : ''}"><img src="${uiIcon('cur_gold')}" alt=""> ${fmt(c.gold)}</span><span class="${s.scrolls[slot] < c.scroll ? 'no' : ''}"><img src="${uiIcon('cur_scroll')}" alt=""> ${CX_OLD ? `${s.scrolls[slot]} / ` : ''}${c.scroll}</span></div>`}${maxed ? '' : `<div class="row bulk ${bn ? '' : 'off'}"><span>일괄 ${bn ? `<b>Lv.${bp.from} → Lv.${bp.to}</b>` : `<i>${bp.why}</i>`}</span>${bn ? `<span><img src="${uiIcon('cur_gold')}" alt=""> ${fmt(bp.gold)} <img src="${uiIcon('cur_scroll')}" alt=""> ${bp.scroll}</span>` : ''}</div>`}</div>
      <div class="ip-acts up3"><button class="btn gray" id="ipOff">해제</button><button class="btn green" id="ipUp" ${Meta.canUpgrade(slot, god) ? '' : `disabled ${this.upWhy(slot, god)}`}>강화</button><button class="btn gold" id="ipUpMax" ${bn ? '' : 'disabled'}><span>일괄 강화</span>${bn ? `<small>+${bn}레벨</small>` : ''}</button></div></div>`);
    $('ipOff').onclick = () => { Meta.unequip(slot, god); sfx.tap(); if (slot === 'weapon') this._swap = true; this.closePop(); this.render(); };
    $('ipUp').onclick = () => {
      const p0 = Meta.power(), v0 = Meta.slotBonus(slot, god); if (!Meta.upgrade(slot, god)) { sfx.empty(); return; }
      sfx.upgrade(); this.render(); this.slotPop(slot, god);
      const pop = $('pop'), ic = pop.querySelector('.ip-top .it'), lvEl = pop.querySelector('.ip-lv'), plus = document.createElement('span');
      ic.classList.add('upg'); lvEl.classList.add('bump'); plus.className = 'ip-plus oL'; plus.textContent = `${lab} +${S.perLv}`; if (!this.statRoll(pop, v0 - Meta.slotBonus(slot, god))) { const row = !CX_OLD && pop.querySelector('.ip-st'); if (row) plus.classList.add('row'); (row || ic).append(plus); }
      sparkBurst(ic, GRADES[it.g].glow, 16, 1); powerPill(p0, Meta.power());
    };
    $('ipUpMax').onclick = () => {   // 한 번에 여러 레벨: 같은 강화 연출을 크게, 올린 레벨 수를 띄운다
      const p0 = Meta.power(), v0 = Meta.slotBonus(slot, god), r = Meta.upgradeMax(slot, god); if (!r.n) { sfx.empty(); return; }
      sfx.upgrade(); this.render(); this.slotPop(slot, god);
      const pop = $('pop'), ic = pop.querySelector('.ip-top .it'), lvEl = pop.querySelector('.ip-lv'), plus = document.createElement('span');
      ic.classList.add('upg'); lvEl.classList.add('bump'); plus.className = 'ip-plus oL'; plus.textContent = `Lv.+${r.n} · ${lab} +${Math.round(r.n * S.perLv)}`; if (!this.statRoll(pop, v0 - Meta.slotBonus(slot, god))) { const row = !CX_OLD && pop.querySelector('.ip-st'); if (row) plus.classList.add('row'); (row || ic).append(plus); }
      sparkBurst(ic, GRADES[it.g].glow, 26, 1.25); powerPill(p0, Meta.power());
      const sl = document.querySelector(`.slot[data-slot="${slot}"]`); if (sl) sl.classList.add('upg');
    };
  },
  /* v103 채점 '올랐는지 모르겠다(같은 뜻이 네 곳)' → 창의 큰 숫자 하나가 예전 값에서 새 값으로 구르며 톡 튄다 */
  statRoll(pop, d) { const b = !CX_OLD && pop.querySelector('.ip-st b'); if (!b) return false; const v = +b.textContent.replace(/[^0-9]/g, ''); b.classList.add('roll'); rollNum(b, v + d, v, 320, x => '+' + x); if (b.animate) b.animate([{ scale: '1' }, { scale: '1.45', offset: .4 }, { scale: '1.3', offset: .75 }, { scale: '1' }], { duration: 620, easing: 'ease-out' }); setTimeout(() => b.classList.remove('roll'), 800); return true; },
  statPop() {
    const o = Meta.stats();
    this.popup(`<div class="card-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">능력치</div><button class="x" data-close>✕</button><div class="ip-sk"><div>전투력 ${o.power}</div><div>모든 신 보너스: 공격력 +${(Meta.accountBonus().atk * 100).toFixed(1)}% · 체력 +${(Meta.accountBonus().hp * 100).toFixed(1)}%</div><div>공격력 ${o.atk} · 체력 ${o.hp}</div><div>치명타 확률 ${Math.round(o.crit * 100)}% · 치명타 피해 +${Math.round((.5 + o.critDmg) * 100)}%</div><div>받는 피해 -${Math.round(o.dmgCut * 100)}%</div><div>파편 획득 +${Math.round(o.shardPct * 100)}% · 이동 속도 +${Math.round(o.runPct * 100)}%</div><div>탄창 ${o.god.ammo + o.ammo}칸 · 점프 높이 +${Math.round(o.jumpPct * 100)}%</div></div><div class="note">장비 칸을 강화하고, 대장간에서 합성해 더 높은 등급을 만드세요.</div></div>`);
  },

  /* ───── 대장간 ───── */
  forgeBtn() { const o = Meta.featOpen('forge'); return `<button class="btn gold ${o ? '' : 'lockd'}" id="bForge"><img src="${uiIcon('ico_forge')}" alt="">대장간${o ? '' : `<i class="nlock"><img src="${uiIcon('ico_lock')}" alt=""><b class="oL">챕터 ${UNLOCK.forge.need + 1}</b></i>`}</button>`; },
  openForge(uid) { const it0 = uid && Meta.item(uid); this.fg = { target: it0 && Meta.mergeNeed(it0) ? uid : null, mats: [] }; if (this.fg.target) this.fg.mats = Meta.mergeMats(it0).slice(0, Meta.mergeNeed(it0).n).map(o => o.uid); $('forge').classList.add('on'); this.r_forge(); },
  r_forge() {
    const f = this.fg, tgt = f.target ? Meta.item(f.target) : null, s = Meta.s;
    let say = '합성할 대상 장비를 고르시오.';
    let list = s.inv.filter(i => !Meta.isEquipped(i.uid) && Meta.mergeNeed(i));
    const need = tgt ? Meta.mergeNeed(tgt) : null, nM = need ? need.n : 2;
    if (tgt) {
      const cands = Meta.mergeMats(tgt), w = GEAR[tgt.d].slot === 'weapon';
      const what = need.same ? `같은 장비 ${gradeName(need.matG)}` : w ? `${GOD_BY[tgt.god].name}의 무기 ${gradeName(need.matG)}` : `같은 부위 ${gradeName(need.matG)}`;
      list = cands;
      say = `${gradeName(tgt.g)} → <b style="color:${GRADES[tgt.g + 1].color}">${gradeName(tgt.g + 1)}</b><br>재료: ${what} ${need.n}개${tgt.g + 1 === GRADE_S ? '<br>S가 되면 무기 모양이 바뀌오!' : tgt.g + 1 >= 4 && !w ? '' : ''}`;
      if (need.stone) say += `<br><span class="fg-ab ${(s.abyss || 0) >= need.stone ? '' : 'no'}"><img src="${uiIcon('cur_abyss')}" alt="">${ABYSS.name} ${s.abyss || 0} / ${need.stone}</span>`;
      if (cands.length < need.n) say = `재료가 부족하오.<br>${what} ${need.n - cands.length}개가 더 필요하오.`;
      else if (need.stone && (s.abyss || 0) < need.stone) say = `${ABYSS.name}이 모자라오.<br><span class="fg-ab no"><img src="${uiIcon('cur_abyss')}" alt="">${s.abyss || 0} / ${need.stone}</span><br>어려움에서 구해 오시오.`;
    }
    list.sort((a, b) => b.g - a.g || SLOTS.findIndex(x => x.id === GEAR[a.d].slot) - SLOTS.findIndex(x => x.id === GEAR[b.d].slot));
    // v112 대상 고르기: 지금 합성할 수 있는 것만 화살표 + 앞으로, 나머지는 흐리게(예전 화살표는 '낀 것보다 좋음'이라 눌러 봐야 재료가 모자란 줄 알았다)
    const fgOk = i => { const n = Meta.mergeNeed(i); return !!n && Meta.mergeMats(i).length >= n.n && (!n.stone || (s.abyss || 0) >= n.stone); }, okSet = tgt || CX_OLD ? null : new Set(list.filter(fgOk).map(i => i.uid));
    if (okSet) list.sort((a, b) => okSet.has(b.uid) - okSet.has(a.uid));
    const fgTile = i => { const h = itemTile(i, (f.mats.includes(i.uid) || f.target === i.uid) ? 'sel' : okSet && !okSet.has(i.uid) ? 'fgno' : ''); return CX_OLD ? h : h.replace('<span class="it-up"></span>', '').replace(/<\/button>$/, okSet && okSet.has(i.uid) ? '<span class="it-up"></span></button>' : '</button>'); };
    const can = tgt && f.mats.length === nM && (!need.stone || (s.abyss || 0) >= need.stone);
    const res = tgt ? itemTile({ ...tgt, g: tgt.g + 1, isNew: false }, 'mini noown', 'div') : '';
    $('forge').innerHTML = `<div class="fg-top"><img class="fg-smith" src="assets/god/hephaestus/big_armed.webp" alt=""><div class="fg-slots"><div class="fbox ${this._fgFlash ? 'flash' : ''}" id="fgRes" data-cap="결과">${this._fgDone ? itemTile({ ...this._fgDone, isNew: false }, 'mini noown pop', 'div') : res}</div><div class="fg-arrow"></div><div class="fbox" id="fgT" data-cap="대상">${tgt ? itemTile(tgt, 'mini noown', 'div') : ''}</div><div class="fg-mats">${Array.from({ length: nM }, (_, i) => { const m = f.mats[i] ? Meta.item(f.mats[i]) : null; return `<div class="fbox m" data-m="${i}" data-cap="재료">${m ? itemTile(m, 'mini noown', 'div') : ''}</div>`; }).join('')}</div></div><div class="fg-say"><span>${this._fgDone ? `${gradeName(this._fgDone.g)} 완성이오!${this._fgDone.g === GRADE_S ? '<br>무기 모양이 바뀌었소!' : ''}` : say}</span></div></div>
      <div class="fg-title oL">${tgt ? '재료 장비' : '대상 장비'}</div>
      <div class="scroll fg-grid"><div class="grid">${list.map(fgTile).join('') || `<div class="muted" style="grid-column:1/6;text-align:center;padding:calc(var(--u)*6)">${tgt ? '재료가 없습니다' : '합성할 장비가 없습니다'}</div>`}</div></div>
      <div class="fg-bot"><button class="back oL" id="fgBack">←</button>${tgt ? `<button class="btn gray" id="fgClr">선택 취소</button><button class="btn green" id="fgGo" ${can ? '' : 'disabled'}>합성</button>` : `<button class="btn red" id="fgSalv">일괄 분해</button><button class="btn green" id="fgAll" ${okSet && !s.inv.some(i => i.g < 3 && Meta.mergeNeed(i) && Meta.mergeMats(i).length >= 2) ? 'disabled' : ''}>일괄 합성</button>`}</div>`;
    this._fgDone = null; this._fgFlash = false;
    $('forge').onclick = e => {
      const t = e.target, it = t.closest('.grid .it');
      if (t.closest('#fgBack')) { sfx.tap(); if (this.fg.target) { this.fg = { target: null, mats: [] }; this.r_forge(); } else { $('forge').classList.remove('on'); this.render(); } return; }
      if (t.closest('#fgClr')) { sfx.tap(); this.fg = { target: null, mats: [] }; this.r_forge(); return; }
      if (t.closest('#fgSalv')) { sfx.tap(); this.salvagePop(); return; }
      if (t.closest('#fgAll')) { const r = Meta.mergeAll(); if (r.length) { sfx.upgrade(); this._fgDone = r[r.length - 1]; this._fgFlash = true; this.r_forge(); this.forgeReveal(r); } else this.toast('일괄로 합성할 장비가 없습니다. 전설 이상은 직접 고르세요'); return; }
      if (t.closest('#fgGo')) { const r = Meta.merge(this.fg.target, this.fg.mats); if (r) { this._fgDone = r; this._fgFlash = true; this.fg = { target: null, mats: [] }; this.r_forge(); this.forgeReveal([r]); } return; }
      if (it) {
        sfx.tap(); const uid = it.dataset.uid, f2 = this.fg;
        if (!f2.target) { f2.target = uid; f2.mats = []; const t2 = Meta.item(uid), cands = Meta.mergeMats(t2); f2.mats = cands.slice(0, Meta.mergeNeed(t2).n).map(o => o.uid); }
        else { const i = f2.mats.indexOf(uid), n = Meta.mergeNeed(Meta.item(f2.target)).n; if (i >= 0) f2.mats.splice(i, 1); else if (f2.mats.length < n) f2.mats.push(uid); }
        this.r_forge();
      }
    };
  },

  /* ───── 상점 ───── */
  r_shop() {
    const el = $('s_shop'), s = Meta.s, now = Date.now(); el.className = 'screen on shop';
    const order = ['prism', 'obsidian', 'silver'];
    const html = order.map(id => {
      const C = CHESTS.find(x => x.id === id), st = s.chest[id] || {}, ic = uiIcon('cur_' + C.cur), fr = C.free && (st.freeAt || 0) <= now;
      const left = C.free ? Math.max(0, (st.freeAt || 0) - now) : 0, tm = left ? `${Math.floor(left / 3600000)}시간 ${Math.floor(left / 60000) % 60}분 뒤 무료` : '';
      const pity = (C.pity ? `<span class="pity">에픽 확정까지 ${Math.max(1, C.pity - (st.pity || 0))}회</span>` : '') + (C.featured ? (() => { const fg = GOD_BY[Meta.featuredGod()], l = Meta.featuredLeft(); return `<div class="feat"><img src="${uiIcon('w_' + fg.id)}" alt=""><span>이번 회차 <b style="color:${fg.rankCol}">${fg.name}</b> · ${Math.floor(l / 864e5)}일 ${Math.floor(l / 36e5) % 24}시간 남음</span></div>`; })() : '');
      return `<div class="chest" style="--t:${C.tint}"><div class="hd2 oL"><span>${C.name}</span><button class="info" data-rate="${id}">i</button></div><div class="bd"><img class="cimg" src="${uiIcon(C.icon)}" alt=""><div>${CX_OLD ? `<div class="dsc">${C.desc}</div>` : C.featured ? '' : `<div class="wh">${C.slots.map(k => `<img src="${uiIcon(k === 'weapon' ? 'w_' + s.god : k + '_a')}" alt="">`).join('')}${C.scroll[0] === 1 ? `<img src="${uiIcon('cur_scroll')}" alt="">` : ''}</div>`}${pity}${tm ? `<div class="pity" style="display:block;margin-top:calc(var(--u)*1)">${tm}</div>` : ''}</div></div><div class="acts">${fr ? `<button class="btn gold free" data-pull="${id}" data-n="1" data-free="1"><span>무료 1회</span></button>` : ''}<button class="btn green" data-pull="${id}" data-n="1"><span class="oL">1회 뽑기</span><span class="pr oL${s[C.cur] < C.one ? ' no' : ''}"><img src="${ic}" alt="">${fmt(C.one)}</span></button><button class="btn green" data-pull="${id}" data-n="10"><span class="oL">10회 뽑기</span><span class="pr oL${s[C.cur] < C.ten ? ' no' : ''}"><img src="${ic}" alt="">${fmt(C.ten)}</span></button></div></div>`;
    }).join('');
    const GC = GOD_CHEST, gst = s.chest.god || {}, gfr = (gst.freeAt || 0) <= now, gleft = Math.max(0, (gst.freeAt || 0) - now), gic = uiIcon('cur_gem');
    const gtm = gleft ? `${Math.floor(gleft / 3600000)}시간 ${Math.floor(gleft / 60000) % 60}분 뒤 무료` : '';
    const gcard = `<div class="chest" style="--t:${GC.tint}"><div class="hd2 oL"><span>${GC.name}</span><button class="info" data-rategod="1">i</button></div><div class="bd"><img class="cimg" src="${uiIcon(GC.icon)}" alt=""><div><div class="dsc">${GC.desc}</div><span class="pity">전설 확정까지 ${Math.max(1, GC.pity - (gst.pity || 0))}회</span>${gtm ? `<div class="pity" style="display:block;margin-top:calc(var(--u)*1)">${gtm}</div>` : ''}</div></div><div class="acts">${gfr ? `<button class="btn gold free" data-pullgod="1" data-free="1"><span>무료 1회</span></button>` : ''}<button class="btn green" data-pullgod="1"><span class="oL">1회 소환</span><span class="pr oL${s.gem < GC.one ? ' no' : ''}"><img src="${gic}" alt="">${GC.one}</span></button><button class="btn green" data-pullgod="10"><span class="oL">10회 소환</span><span class="pr oL${s.gem < GC.ten ? ' no' : ''}"><img src="${gic}" alt="">${GC.ten}</span></button></div></div>`;
    // v38 캐릭터 뽑기(신의 소환)는 없앴다 → 함께하는 신의 조각을 사는 상점(레벨 업용)
    const owned = GODS.filter(g => Meta.godLv(g.id) && Meta.godCost(g.id) !== null).sort(godOrder);
    const srow = g => { const left = Meta.shardLeft(g.id), i = Meta.godInfo(g.id); return `<div class="ss-r"><img class="ss-f" src="assets/god/${g.id}/big_bare.webp" alt=""><div class="ss-n"><b class="oL" style="--rk:${g.rankCol}">${g.name}</b><small>조각 ${i.shard}/${Meta.godCost(g.id)} · 오늘 ${left}/${SHARD_SHOP.daily}</small></div><button class="btn green" data-shard="${g.id}" ${left > 0 ? '' : 'disabled'}><span>조각 ×${SHARD_SHOP.n}</span><small><img src="${gic}" alt="">${SHARD_SHOP.price[g.rank]}</small></button></div>`; };
    const scard = `<div class="chest" style="--t:#7a3fb0"><div class="hd2 oL"><span>신의 조각 상점</span></div><div class="dsc" style="margin:calc(var(--u)*1) 0">함께하는 신의 조각을 삽니다(레벨 업). 새 신은 캐릭터 화면에서 데려옵니다.</div><div class="ss">${owned.map(srow).join('') || '<div class="note">레벨을 올릴 수 있는 신이 없습니다</div>'}</div></div>`;
    const gl = Meta.goldLeft(), gcard2 = `<div class="chest" style="--t:#9a6a12"><div class="hd2 oL"><span>골드 주머니</span></div><div class="bd"><img class="cimg" src="${uiIcon('cur_gold')}" alt=""><div><div class="dsc">보석으로 골드 <b style="color:#ffe27a">${fmt(GOLD_SHOP.gold(Meta.clearedN()))}</b>을 삽니다. 챕터를 깰수록 많아집니다.</div><span class="pity">오늘 ${gl}/${GOLD_SHOP.daily}</span></div></div><div class="acts"><button class="btn green" id="buyGold" style="grid-column:1/3" ${gl > 0 ? '' : 'disabled'}><span>골드 사기</span><span class="pr oL${s.gem < GOLD_SHOP.gem ? ' no' : ''}"><img src="${gic}" alt="">${GOLD_SHOP.gem}</span></button></div></div>`;
    setHTML(el, `<div class="scroll">${html}${scard}${gcard2}<div class="chest" style="--t:#2a6a3a"><div class="hd2 oL"><span>에너지 충전</span></div><div class="dsc" style="margin:calc(var(--u)*1) 0">에너지 ${ENERGY.buyN}을 채웁니다. 상한을 넘어 쌓입니다.</div><div class="acts"><button class="btn green" id="buyEn" style="grid-column:1/3"><span class="pr oL${s.gem < ENERGY.buyGem ? ' no' : ''}"><img src="${uiIcon('cur_gem')}" alt="">${ENERGY.buyGem}</span></button></div></div><div style="height:calc(var(--u)*2)"></div></div>`);
    el.onclick = e => {
      const t = e.target, p = t.closest('[data-pull]'), r = t.closest('[data-rate]');
      if (r) { sfx.tap(); this.ratePop(r.dataset.rate); return; }
      if (t.closest('[data-rategod]')) { sfx.tap(); this.godRatePop(); return; }
      const pg = t.closest('[data-pullgod]');
      if (pg) { const res = Meta.pullGod(+pg.dataset.pullgod, !!pg.dataset.free); if (!res) { sfx.empty(); this.lack(pg, 'gem'); this.toast('보석이 모자랍니다. 임무에서 받을 수 있습니다'); return; } this.reveal('god', res); return; }
      const sh = t.closest('[data-shard]'); if (sh && !sh.disabled) { if (Meta.buyShards(sh.dataset.shard)) { sfx.buy(); this.render(); this.toast('조각 +' + SHARD_SHOP.n); } else { sfx.empty(); this.lack(sh, 'gem'); this.toast('보석이 모자랍니다. 임무에서 받을 수 있습니다'); } return; }
      if (t.closest('#buyGold')) { const n = Meta.buyGold(); if (n) { sfx.buy(); this.render(); this.toast('골드 +' + fmt(n)); } else { sfx.empty(); if (Meta.goldLeft() > 0) this.lack(t.closest('#buyGold'), 'gem'); this.toast(Meta.goldLeft() > 0 ? '보석이 모자랍니다. 임무에서 받을 수 있습니다' : '오늘은 다 샀습니다'); } return; }
      if (t.closest('#buyEn')) { if (s.gem >= ENERGY.buyGem) { s.gem -= ENERGY.buyGem; s.energy += ENERGY.buyN; Meta.save(); sfx.reward(); this.render(); } else { sfx.empty(); this.lack(t.closest('#buyEn'), 'gem'); this.toast('보석이 모자랍니다. 임무에서 받을 수 있습니다'); } return; }
      if (p) { const res = Meta.pull(p.dataset.pull, +p.dataset.n, !!p.dataset.free); if (!res) { sfx.empty(); const C_ = CHESTS.find(x => x.id === p.dataset.pull); this.lack(p, C_ && C_.cur); this.toast(C_ && C_.cur === 'gold' ? '골드가 모자랍니다. 전투와 상점 골드 주머니에서 얻습니다' : '보석이 모자랍니다. 임무에서 받을 수 있습니다'); return; } this.reveal(p.dataset.pull, res); }
    };
  },
  godRatePop() {
    const C = GOD_CHEST, row = r => { const names = GODS.filter(g => g.rank === r).map(g => g.name).join(', '), col = GODS.find(g => g.rank === r).rankCol; return `<div class="r" style="--c:${col}"><span>${r} 조각 ${C.shard[r]}개</span><span>${Math.round(C.rate[r] * 100)}%</span></div><div class="note" style="margin:0 0 calc(var(--u)*1)">${names}</div>`; };
    this.popup(`<div class="card-pop" style="--c:#7a3fb0;--d:#4a2470"><div class="hd">${C.name} 확률</div><button class="x" data-close>✕</button><div class="rates">${['희귀', '영웅', '전설'].map(row).join('')}</div><div class="note">${C.pity}회 안에 전설 조각이 확정으로 나옵니다. 해금에는 조각 ${GOD_UNLOCK}개가 듭니다.</div></div>`);
  },
  ratePop(id) {
    const C = CHESTS.find(x => x.id === id);
    this.popup(`<div class="card-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">${C.name} 확률</div><button class="x" data-close>✕</button><div class="rates">${Object.entries(C.rate).filter(([, v]) => v > 0).map(([i, v]) => `<div class="r pc" style="--c:${GRADES[i].color};--p:${(v * 100).toFixed(0)}%"><span>${GRADES[i].name}</span><span>${(v * 100).toFixed(0)}%</span></div>`).join('')}<div class="r" style="--c:#8a7a7a"><span>전설 · 신화</span><span>합성으로만</span></div></div><div class="note" style="color:#fff">${C.note}${C.pity ? ` ${C.pity}회 안에 에픽 1개가 확정됩니다.` : ''}</div><div class="note">전설 · 신화는 뽑기로 나오지 않습니다. 대장간에서 같은 부위 에픽 3개로 전설을, 전설 2개로 신화를 만듭니다. 신 전용 무기는 같은 신의 무기끼리 합성하고, 신화 위로 S · SS까지 올라 S부터 모양이 바뀝니다. ${C.slots.includes('weapon') ? `${C.featured ? '이번 회차 신이 아닐 때 ' : ''}무기의 절반은 지금 출전한 신의 무기이고, 나머지는 신 1명당 ${['희귀', '영웅', '전설'].map(k => `${k} 신 ${+(WEAPON_RATE[k] * 100).toFixed(1)}%`).join(', ')}입니다.` : ''}</div></div>`);
  },
  /* 뽑기 결과(2026-11-06): 가장 좋은 결과에 따라 상자 연출이 달라진다. 일반 = 짧게 흔들림, 희귀 = 파란 빛,
     에픽 = 두구두구(점점 세게 세 번 튀고 보라 빛이 새어 나옴), 전설 조각 = 금빛 햇살까지. 화면을 누르면 바로 결과로 넘어간다.
     결과 칸은 개수에 따라 1개 = 크게 가운데, 2~3개 = 한 줄, 4~6개 = 3칸씩, 그 이상 = 5칸씩. 좋은 것부터 앞에 둔다 */
  reveal(id, res) {
    const C = id === 'god' ? GOD_CHEST : CHESTS.find(x => x.id === id), el = $('gacha'); el._closing = null; el.style.opacity = ''; el.getAnimations().forEach(a => a.cancel()); el.classList.add('on');   /* v79e: 확인 뒤 닫히는 중이던 창을 새 상자가 이어받음 */
    const rankOf = r => r.type === 'item' ? Math.max(0, r.item.g - 1) : r.type === 'shard' ? { '희귀': 1, '영웅': 2, '전설': 3 }[GOD_BY[r.god].rank] - (id === 'god' ? 0 : 1) : -1;
    const best = Math.max(0, ...res.map(rankOf)), lv = best >= 3 ? 'lg' : best >= 2 ? 'ep' : best >= 1 ? 'rr' : 'nm';
    const col = { nm: '#ffffff', rr: GRADES[2].color, ep: GRADES[3].color, lg: '#ffc640' }[lv], dur = { nm: 760, rr: 980, ep: 2000, lg: 2500 }[lv];
    el.style.setProperty('--gc', col);
    el.innerHTML = `<div class="ga-stage lv-${lv}"><div class="ga-rays"></div><div class="ga-glow"></div><img class="ga-chest go-${lv}" src="${uiIcon(C.icon)}" alt=""><div class="ga-hint">${lv === 'ep' || lv === 'lg' ? '<b class="oL">무언가 대단한 것이…!</b>' : ''}</div></div>`;
    sfx.rumble(); (this._gaT || []).forEach(clearTimeout); this._gaT = [];
    // 두구두구: 튈 때마다 북소리가 빨라지고 높아진다
    if (lv === 'ep' || lv === 'lg') [180, 640, 1020, 1300, 1500, 1640, 1740, 1820].forEach((t, i) => this._gaT.push(setTimeout(() => { sfx.drum(i); if (i % 2 === 0) vibrate(18 + i * 4); }, t * dur / 2000)));
    let shown = false, lidded = false;
    /* v69 Y04 뚜껑 들림(0.28초): 두구두구가 끝나면 상자 그림을 뚜껑(이음매 위) · 몸통 두 조각으로 나눠 뚜껑만 튀어 오르고 틈에서 빛이 솟은 뒤 번쩍 → 결과.
       새 그림 없이 지금 그림을 자른다(이음매 높이 = LID). 신의 소환 상자는 이미 열린 그림이라 하지 않는다. 누르면 바로 결과 */
    const LID = { chest_silver: .5, chest_obsidian: .47, chest_prism: .5 };
    const show = () => {
      if (shown || lidded) return; const ch = el.querySelector('.ga-chest'), seam = LID[C.icon];
      if (!ch || !seam || window.__noLid) { showRes(); return; }
      lidded = true; this._gaT.forEach(clearTimeout); this._gaT = [];
      const st = ch.parentNode, box = `left:${ch.offsetLeft}px;top:${ch.offsetTop}px;width:${ch.offsetWidth}px;height:${ch.offsetHeight}px;--seam:${seam * 100}%`;
      ch.style.visibility = 'hidden';
      st.insertAdjacentHTML('beforeend', `<i class="ga-beam" style="${box}"></i><img class="ga-chest ga-half base" src="${ch.src}" alt="" style="${box}"><img class="ga-chest ga-half lid" src="${ch.src}" alt="" style="${box}">`);
      sfx.equip(); vibrate(25);
      this._gaT.push(setTimeout(showRes, 280));
    };
    const showRes = () => {
      if (shown) return; shown = true; this._gaT.forEach(clearTimeout); this._gaT = []; el.onclick = null;
      sfx.bigBoom(); sfx.reward(); if (lv === 'ep' || lv === 'lg') { sfx.cardUp(lv === 'lg' ? 3 : 2); vibrate(80); }
      const order = res.map((r, i) => ({ r, i, k: rankOf(r) })).sort((a, b) => b.k - a.k || a.i - b.i).map(o => o.r), n = order.length;
      const lay = n === 1 ? 'n1' : n <= 3 ? 'n3' : n <= 6 ? 'n6' : 'n10';
      const cells = order.map((r, i) => {
        const d = `animation-delay:${120 + i * (n > 6 ? 55 : 110)}ms`, k = rankOf(r);
        const tag = k >= 2 || (n <= 3 && r.type === 'item') ? `<i class="ga-tag oL" style="--c:${r.type === 'item' ? GRADES[r.item.g].color : GOD_BY[r.god].rankCol}">${r.type === 'item' ? GRADES[r.item.g].name : GOD_BY[r.god].rank}</i>` : '';
        const fx = k >= 2 ? `<i class="ga-sun"></i>` : '';
        if (r.type === 'item') { const it = r.item; return `<div class="ga-it g${k}" style="--g:${GRADES[it.g].glow};${d}">${fx}${itemTile({ ...it, isNew: false }, 'mini', 'div')}${tag}<span class="ga-nm">${GEAR[it.d].slot === 'weapon' ? GOD_BY[it.god].weapon : GEAR[it.d].name}</span></div>`; }
        if (r.type === 'shard') return `<div class="ga-it ${k >= 2 ? 'g2' : ''}" style="--g:${GOD_BY[r.god].rankCol};${d}">${fx}<div class="sc" style="background:${GOD_BY[r.god].rankCol};overflow:hidden"><img style="inset:0;width:100%;height:auto" src="assets/god/${r.god}/big_bare.webp" alt=""><b class="oL">${r.n}</b></div>${tag}<span class="ga-nm">${GOD_BY[r.god].name} 조각</span></div>`;
        return `<div class="ga-it" style="${d}"><div class="sc"><img src="${uiIcon('cur_scroll')}" alt=""><img class="mini" src="${uiIcon(r.slot === 'weapon' ? 'w_' + Meta.s.god : r.slot + '_a')}" alt=""><b class="oL">${r.n}</b></div><span class="ga-nm">두루마리</span></div>`;
      }).join('');
      el.innerHTML = `<div class="ga-flash lv-${lv}"></div><div class="ga-title oL">${lv === 'lg' ? '전설 획득!' : lv === 'ep' ? '에픽 획득!' : '획득!'}</div><div class="ga-grid ${lay}">${cells}</div><button class="btn gold" id="gaOk" style="width:calc(var(--u)*50);margin-top:calc(var(--u)*2);animation:gaOkIn .25s ${120 + (n - 1) * (n > 6 ? 55 : 110) + 250}ms both">확인</button>`;   /* v79d 검토(2026-12-15): 확인 단추가 번쩍 때 결과보다 먼저 보였음 → 마지막 칸 다음 */
      // 에픽 이상 칸은 나타나는 순간 불꽃이 튄다
      [...el.querySelectorAll('.ga-it.g2,.ga-it.g3')].forEach(c => this._gaT.push(setTimeout(() => { if (c.isConnected) sparkBurst(c, getComputedStyle(c).getPropertyValue('--g').trim() || '#fff', 16, 1.3); }, parseInt(c.style.animationDelay) + 180)));
      $('gaOk').onclick = () => { sfx.tap(); this._gaT.forEach(clearTimeout); const arr = this.gearFly(el), tok = el._closing = {}; const done = () => { if (el._closing !== tok) return; el._closing = null; el.classList.remove('on'); el.style.opacity = ''; };   /* 닫히는 0.15초 사이에 새 상자를 열면 그 창은 닫지 않는다(reveal · forgeReveal이 _closing을 비움) */ try { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in' }).onfinish = done; el.style.opacity = '0'; } catch (_) { done(); } setTimeout(() => { if (el.style.opacity === '0') done(); }, 400); setTimeout(() => this.render(), 170); this.tabPing('gear', 1, arr); };   /* v79e 최종 채점: 다시 그리기를 흐려짐 뒤로 */   /* v78b F07 흐름서 M-03 ⑤ + v79d 검토(2026-12-15) 연결 1: 창 0.15초 흐려짐 · 받은 장비 그림이 장비 탭으로 날아가 닿는 순간 탭이 튐 */
    };
    this._gaT.push(setTimeout(show, Math.max(0, dur - 280)));   // 뚜껑 장면(0.28초)을 끝부분에 겹쳐 전체 시간은 그대로
    el.onclick = e => { if (!shown && !e.target.closest('#gaOk')) showRes(); };   // 누르면(두구두구 · 뚜껑 중 언제든) 바로 결과 — 예전처럼
  },

  /* v69 Y04 합성 공개(기대): 합성이 끝나면 상자와 같은 공개 화면 — 번쩍 → '합성 성공!' → 결과 장비가 가운데 크게(등급 이름표 · 높은 등급은 빛 · 불꽃) → 확인.
     일괄 합성은 결과를 높은 등급부터 최대 10칸. 확인을 누르면 대장간으로 돌아간다 */
  forgeReveal(items) {
    if (!items || !items.length) return;
    const el = $('gacha'), all = items.slice().sort((a, b) => b.g - a.g), shown = all.slice(0, 10), n = shown.length, best = all[0].g, k0 = Math.max(0, best - 1); el._closing = null; el.style.opacity = ''; el.getAnimations().forEach(a => a.cancel());   /* v79e 같은 이어받기 */
    const lv = k0 >= 3 ? 'lg' : k0 >= 2 ? 'ep' : k0 >= 1 ? 'rr' : 'nm', lay = n === 1 ? 'n1' : n <= 3 ? 'n3' : n <= 6 ? 'n6' : 'n10';
    el.style.setProperty('--gc', { nm: '#ffffff', rr: GRADES[2].color, ep: GRADES[3].color, lg: '#ffc640' }[lv]); el.classList.add('on'); el.onclick = null;
    (this._gaT || []).forEach(clearTimeout); this._gaT = [];
    sfx.bigBoom(); sfx.reward(); if (k0 >= 2) { sfx.cardUp(k0 >= 3 ? 3 : 2); vibrate(80); } else vibrate(30);
    const cells = shown.map((it, i) => { const k = Math.max(0, it.g - 1), d = `animation-delay:${140 + i * (n > 6 ? 55 : 110)}ms`;
      return `<div class="ga-it g${k}" ${k >= 1 ? 'data-sp="1"' : ''} style="--g:${GRADES[it.g].glow};${d}">${k >= 2 ? '<i class="ga-sun"></i>' : ''}${itemTile({ ...it, isNew: false }, 'mini', 'div')}<i class="ga-tag oL" style="--c:${GRADES[it.g].color}">${GRADES[it.g].name}</i><span class="ga-nm">${GEAR[it.d].slot === 'weapon' ? GOD_BY[it.god].weapon : GEAR[it.d].name}</span></div>`; }).join('');
    const sub = items.length > 1 ? `<div class="ga-sub oL">${items.length}번 합성${items.length > n ? ` · 높은 등급 ${n}개만 보여요` : ''}</div>` : best === GRADE_S && items[0].d && GEAR[items[0].d].slot === 'weapon' ? '<div class="ga-sub oL">무기 모양이 바뀌었소!</div>' : '';
    el.innerHTML = `<div class="ga-flash lv-${lv}"></div><div class="ga-title oL">합성 성공!</div>${sub}<div class="ga-grid ${lay}">${cells}</div><button class="btn gold" id="gaOk" style="width:calc(var(--u)*50);margin-top:calc(var(--u)*2)">확인</button>`;
    [...el.querySelectorAll('.ga-it[data-sp]')].forEach(c => this._gaT.push(setTimeout(() => { if (c.isConnected) sparkBurst(c, getComputedStyle(c).getPropertyValue('--g').trim() || '#fff', 16, 1.3); }, parseInt(c.style.animationDelay) + 180)));
    $('gaOk').onclick = () => { sfx.tap(); this._gaT.forEach(clearTimeout); el.classList.remove('on'); if ($('forge').classList.contains('on')) this.r_forge(); else this.render(); };
  },

  /* ───── 임무 ───── */
  /* v70 N05 임무 탭 = [임무 | 주간 | 출석 | 우편]. 받을 것이 있는 칸에 빨간 점 */
  rwHtml(rw) { return [rw.gold && ['cur_gold', fmt(rw.gold)], rw.gem && ['cur_gem', rw.gem], rw.scroll && ['cur_scroll', rw.scroll], rw.gear !== undefined && [CX_OLD ? 'chest_silver' : rw.gear >= 3 ? 'armor_c' : 'armor_b', GRADES[rw.gear].name + ' 장비']].filter(Boolean); },
  qOn() { const q = this.qsub && Meta.qsOpen(this.qsub) ? this.qsub : '', bo = Meta.begOn() && Meta.qsOpen('begin'); return q === 'begin' && !bo ? 'quest' : q || (bo ? 'begin' : 'quest'); },   /* v86 N25 아직 안 생긴 칸이면 [임무] */   // v80 새싹 기간에는 [새싹]이 먼저, 다 끝나면 [임무]
  questTabs() {
    const qb = Meta.quests().some(q => q.cur >= q.need && !Meta.questClaimed(q)), T = [['quest', '임무', qb], ['week', '주간', Meta.weekBadge()], ['attend', '출석', Meta.attendReady()], ['mail', '우편', Meta.mailBadge()]].filter(x => Meta.qsOpen(x[0])), on = this.qOn();   /* v86 N25 새 계정은 칸이 하나씩 */
    if (Meta.begOn() && Meta.qsOpen('begin')) T.unshift(['begin', '새싹', Meta.begBadge()]);
    return `<div class="sub-tabs q${T.length}">${T.map(([k, n, b]) => `<button class="st oL ${on === k ? 'on' : ''}" data-qs="${k}">${n}${b ? '<i class="badge" style="top:8%;right:12%">!</i>' : ''}</button>`).join('')}</div>`;
  },
  /* v81 M-25 임무 '모두 받기'(흐름서 M-25, 판 밖 호흡 봇 B: 접속마다 숙제 누름 16~31번). 오늘의 임무 · 업적 · 주간 · 새싹(열린 날 해낸 줄)만.
     출석 · 이정표 상자 · 도전 주간 상자 · 우편 · 무료 상자는 빼고 각자 누른다. 보상 숫자는 그대로(줄마다 받는 함수를 차례로 부름) */
  qAllList() {
    const L = [];
    Meta.quests().forEach(q => { if (q.cur >= q.need && !Meta.questClaimed(q)) L.push(['quest', q.id]); });
    if (Meta.qsOpen('week')) Meta.weekly().forEach(q => { if (q.cur >= q.need && !Meta.s.week.claimed[q.id]) L.push(['week', q.id]); });
    if (Meta.begOn() && Meta.qsOpen('begin')) Meta.begList().flat().forEach(q => { if (q.open && q.done && !q.got) L.push(['begin', q.id]); });
    return L;
  },
  qAllHtml() {
    const L = this.qAllList(), n = L.length, nm = { begin: '새싹', quest: '임무', week: '주간' }, by = ['begin', 'quest', 'week'].map(k => [nm[k], L.filter(x => x[0] === k).length]).filter(x => x[1]);
    if (n >= 2) this._qBar = this.qOn(); const keep = this._qBar === this.qOn();   // v103 하나씩 받아 1개 · 0개가 되어도 칸을 지켜 목록이 위로 튀지 않게
    if (n >= 2 || n && keep) return `<div class="qall"><span class="qall-n oL">${by.length > 1 || CX_OLD ? by.map(([a, c]) => `${a} ${c}`).join(' · ') : ''}</span><button class="btn gold" id="qAll"><span class="oL">${['attend', 'mail'].includes(this.qOn()) ? '임무 ' : ''}모두 받기</span><b class="cnt oL">${n}</b></button></div>`;
    return this._qAllDone === this.qOn() || keep ? `<div class="qall"><button class="btn gray" id="qAll" disabled><span class="oL">임무 모두 받음</span></button></div>` : '';   // 검토 1점(목록이 위로 튐) → 받은 뒤에도 자리를 지키고 회색 '모두 받음'(칸을 옮기면 사라짐)
  },
  qAll() {
    const on = this.qOn(), s = Meta.s, g0 = s.gold, m0 = s.gem, sc0 = Object.values(s.scrolls || {}).reduce((a, b) => a + b, 0), p0 = Meta.begOn() ? Meta.begGotN() : 0, got = { quest: [], week: [], begin: [] }, items = [];
    for (let pass = 0; pass < 3; pass++) {   // 받으면서 새로 해낸 줄이 생길 수 있어 최대 3번 훑는다
      const L = this.qAllList(); if (!L.length) break;
      for (const [k, id] of L) {
        if (k === 'quest') { if (Meta.questClaim(id)) got.quest.push(id); }
        else if (k === 'week') { if (Meta.weekClaim(id)) got.week.push(id); }
        else { const r = Meta.begClaim(id); if (r) { got.begin.push(id); if (r.item) items.push(r.item); } }
      }
    }
    const N = got.quest.length + got.week.length + got.begin.length; if (!N) return;
    this._qAllDone = on; sfx.reward(); this.render(); this.doneIn($('screens'), '#s_quest #qAll');   // 3차 채점: '모두 받음'도 뚝 바뀌지 않게 M-21 자리잡음
    const el = $('s_quest'), attr = { quest: 'data-q', week: 'data-w', begin: 'data-bg' }[on], mine = got[on] || [], gap = mine.length > 10 ? 50 : 90;
    mine.forEach((id, i) => { const b = el.querySelector(`[${attr}="${id}"]`); if (b) { b.classList.replace('gray', 'green'); b.textContent = '받기'; b.disabled = false; } setTimeout(() => { if (b && b.isConnected) { b.classList.replace('green', 'gray'); b.textContent = '완료'; b.disabled = true; } this.doneIn($('screens'), `[${attr}="${id}"]`); }, 80 + i * gap); });   // 2차 채점(0.0초에 모든 단추가 빈 칸) → 받은 줄은 '받기'로 남았다가 위에서부터 차례로 '완료'
    const tEnd = 80 + mine.length * gap + 120;
    Object.keys(got).filter(k => got[k].length).forEach((k, j) => setTimeout(() => { const t = el.querySelector(`.st[data-qs="${k}"]`); if (t && t.animate) t.animate([{ scale: '1' }, { scale: '1.16', offset: .45 }, { scale: '1' }], { duration: 320, easing: 'ease-out' }); }, tEnd + j * 90));   // 2차 채점 '결과 구분 1점' → 받은 칸 이름표가 차례로 톡(다른 칸에서 받은 것도 눈으로)   // 흐름서 M-25 ③ 위에서부터 0.07초 간격으로 '완료'
    if (on === 'begin' && got.begin.length) {
      const i = el.querySelector('.bg-bar > i'), tot = BEGIN.days.flat().length; if (i && i.animate) i.animate([{ width: p0 / tot * 100 + '%' }, { width: Meta.begGotN() / tot * 100 + '%' }], { duration: 300, easing: 'ease-out' });
      [...new Set(got.begin.map(id => +id.split('-')[0]))].filter(d => Meta.begList()[d].every(q => q.got)).forEach((d, k) => setTimeout(() => { const c = el.querySelector(`[data-bd="${d}"]`); if (!c) return; c.classList.add('pop'); const u = c.querySelector('u'); if (u && u.animate) u.animate([{ scale: '.6', opacity: .1 }, { scale: '1.15', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 340, easing: 'ease-out' }); }, k * 70));
    }
    const nm = { quest: '임무', week: '주간', begin: '새싹' }, other = Object.keys(got).filter(k => k !== on && got[k].length).map(k => `${nm[k]} ${got[k].length}`);
    const gem = s.gem - m0, gold = s.gold - g0, sc = Object.values(s.scrolls || {}).reduce((a, b) => a + b, 0) - sc0;
    setTimeout(() => this.toast(`임무 ${N}개 받음${gem > 0 ? ` · 보석 +${fmt(gem)}` : ''}${gold > 0 ? ` · 골드 +${fmt(gold)}` : ''}${sc > 0 ? ` · 두루마리 +${sc}` : ''}${other.length ? ` (${other.join(' · ')}${mine.length ? ' 포함' : ''})` : ''}${items.length ? ` · ${items.map(it => GRADES[it.g].name).join(' · ')} 장비 ${items.length}개` : ''}`, 2600), tEnd);   // 알림은 차례 '완료'가 끝난 뒤(첫 줄을 가리지 않게)
  },
  questMore(el, on) {
    const rows = on === 'begin' ? this.begHtml() : on === 'week' ? `<div class="h2 oL">이번 주 임무<small class="q-left">${Meta.weekLeft() >= 864e5 ? Math.floor(Meta.weekLeft() / 864e5) + '일' : fmtLeft(Meta.weekLeft())} 남음</small></div>` + Meta.weekly().map(q => { const done = q.cur >= q.need, cl = !!Meta.s.week.claimed[q.id], c = Math.min(q.cur, q.need); return `<div class="qrow"><div><div class="nm">${q.name}</div><div class="bar"><i style="width:${c / q.need * 100}%"></i><span>${c} / ${q.need}</span></div><div class="rw"><span><img src="${uiIcon('cur_gem')}" alt=""> ${q.gem}</span><span><img src="${uiIcon('cur_gold')}" alt=""> ${fmt(q.gold)}</span></div></div><button class="btn ${cl ? 'gray' : 'green'}" data-w="${q.id}" ${done && !cl ? '' : 'disabled'}>${cl ? '완료' : '받기'}</button></div>`; }).join('')
      : on === 'attend' ? (st => `<div class="h2 oL">7일 출석</div><div class="at-g">${ATTEND.map((rw, i) => { const got = i < st.got, now = st.can && i === st.next, r = this.rwHtml(rw); return `<div class="at-c ${got ? 'got' : ''} ${now ? 'now' : ''} ${i === ATTEND.length - 1 ? 'last' : ''}"><b class="oL">${i + 1}일</b><span class="at-r">${r.map(([ic, t]) => `<i><img src="${uiIcon(ic)}" alt=""><em class="oL">${t}</em></i>`).join('')}</span>${got ? '<u class="oL">✓</u>' : ''}</div>`; }).join('')}</div><button class="btn gold at-go" id="atGo" ${st.can ? '' : 'disabled'}>${st.can ? `${st.next + 1}일째 받기` : '내일 또 받을 수 있어요'}</button><div class="note at-n">빠진 날이 있어도 이어서 받아요.</div>`)(Meta.attendState())
      : `<div class="h2 oL">우편함</div>` + (Meta.mails().slice().reverse().map(m => `<div class="qrow mailrow"><div><div class="nm">${m.title}</div><div class="ml-b">${m.body}</div>${m.rw ? `<div class="rw">${this.rwHtml(m.rw).map(([ic, t]) => `<span><img src="${uiIcon(ic)}" alt=""> ${t}</span>`).join('')}</div>` : ''}</div><button class="btn ${m.got ? 'gray' : 'green'}" data-m="${m.id}" ${m.got ? 'disabled' : ''}>${m.got ? '완료' : m.rw ? '받기' : '확인'}</button></div>`).join('') || '<div class="note">아직 우편이 없어요.</div>');
    setHTML(el, this.questTabs() + this.qAllHtml() + `<div class="scroll"><div class="list">${rows}</div></div>`, on);
  },
  /* v80 N13 초보자 7일 임무 '새싹'(흐름서 M-22): 이정표 막대 · 날 칸 7개(출석 칸 부품) · 고른 날 임무 3줄(임무 줄 부품) */
  begHtml() {
    const B = Meta.begList(), open = Meta.begOpen(), got = Meta.begGotN(), tot = B.flat().length, M = BEGIN.ms;
    if (this.begSel === undefined || this.begSel >= BEGIN.days.length) { const r = B.findIndex((L, d) => d < open && L.some(q => q.done && !q.got)); this.begSel = r >= 0 ? r : open - 1; }
    const next = M.find((m, i) => !Meta.s.beg.ms[i] && got < m.n), sel = this.begSel;
    const mk = M.map((m, i) => { const rd = Meta.begMsReady(i), gt = !!Meta.s.beg.ms[i]; return `<button class="bg-mk ${rd ? 'ready' : ''} ${gt ? 'got' : ''}" data-bm="${i}" style="left:${m.n / tot * 100}%"><img src="${uiIcon(m.icon)}" alt=""><em class="oL">${gt ? '받음' : m.n}</em></button>`; }).join('');
    const days = B.map((L, d) => { const all = L.every(q => q.got), bd = d < open && L.some(q => q.done && !q.got); return `<button class="at-c bg-d ${d === sel ? 'now' : ''} ${d < open ? '' : 'off'} ${all ? 'got' : ''}" data-bd="${d}"><b class="oL">${d + 1}일</b>${d === open && !all ? '<small class="oL">내일</small>' : ''}${bd ? '<i class="badge" style="top:-8%;right:-6%">!</i>' : ''}${all ? '<u class="oL">✓</u>' : ''}</button>`; }).join('');
    const row = q => `<div class="qrow ${q.open ? '' : 'bg-off'}"><div><div class="nm">${q.name}</div><div class="bar"><i style="width:${q.open ? q.cur / q.need * 100 : 0}%"></i><span>${q.open ? `${q.cur} / ${q.need}` : `${q.day + 1}일째에 열려요`}</span></div><div class="rw">${this.rwHtml(q.rw).map(([ic, x]) => `<span><img src="${uiIcon(ic)}" alt=""> ${x}</span>`).join('')}</div></div>${!q.open ? `<button class="btn gray" disabled>${q.day + 1}일째 열림</button>` : `<button class="btn ${q.got ? 'gray' : 'green'}" data-bg="${q.id}" ${q.done && !q.got ? '' : 'disabled'}>${q.got ? '완료' : '받기'}</button>`}</div>`;
    return `<div class="h2 oL">새싹 7일 임무<small class="q-left">${open}일째</small></div><div class="bg-ms"><div class="bar bg-bar"><i style="width:${got / tot * 100}%"></i><span>${got} / ${tot}</span></div>${mk}</div><div class="note bg-nx">${M.some((m, i) => Meta.begMsReady(i)) ? '상자를 눌러 받으세요!' : next ? `다음 상자까지 ${next.n - got}개` : ''}</div><div class="at-g bg-dg">${days}</div>${B[sel].map(row).join('')}`;
  },
  begFill(p0, d) { const el = $('s_quest'), i = el.querySelector('.bg-bar > i'), tot = BEGIN.days.flat().length; if (i && i.animate) i.animate([{ width: p0 / tot * 100 + '%' }, { width: Meta.begGotN() / tot * 100 + '%' }], { duration: 300, easing: 'ease-out' });   // 흐름서 M-22 ④ 막대가 0.3초에 한 칸
    if (BEGIN.days[d] && Meta.begList()[d].every(q => q.got)) { const c = el.querySelector(`[data-bd="${d}"]`); if (c) { c.classList.add('pop'); const u = c.querySelector('u'); if (u && u.animate) u.animate([{ scale: '.6', opacity: .1 }, { scale: '1.15', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 340, easing: 'ease-out' }); } } },   // 하루 3개를 다 받으면 ✓ 도장
  /* v103 받을 것을 위로, 이미 받은 것은 아래로. 탭에 들어올 때 한 번만 줄 세운다(받는 순간 줄이 튀지 않게) */
  qSort(L) { if (CX_OLD) return L; const O = this._qo || (this._qo = {}); const v = q => O[q.id] !== undefined ? O[q.id] : (O[q.id] = Meta.questClaimed(q) ? 2 : q.cur >= q.need ? 0 : 1); return L.map((q, i) => [v(q), i, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); },
  r_quest() {
    const el = $('s_quest'), Q = Meta.quests(), on = this.qOn(); el.className = 'screen on bg-dark bg-quest';
    const row = q => { const done = q.cur >= q.need, cl = Meta.questClaimed(q), c = Math.min(q.cur, q.need); return `<div class="qrow"><div><div class="nm">${q.name}</div><div class="bar"><i style="width:${c / q.need * 100}%"></i><span>${c} / ${q.need}</span></div><div class="rw"><span><img src="${uiIcon('cur_gem')}" alt=""> ${q.gem}</span><span><img src="${uiIcon('cur_gold')}" alt=""> ${fmt(q.gold)}</span></div></div><button class="btn ${cl ? 'gray' : 'green'}" data-q="${q.id}" ${done && !cl ? '' : 'disabled'}>${cl ? '완료' : '받기'}</button></div>`; };
    if (on !== 'quest') this.questMore(el, on); else setHTML(el, this.questTabs() + this.qAllHtml() + `<div class="scroll"><div class="list"><div class="h2 oL">오늘의 임무</div>${this.qSort(Q.filter(q => q.daily)).map(row).join('')}<div class="h2 oL">업적</div>${this.qSort(Q.filter(q => !q.daily)).map(row).join('')}</div></div>`, on);
    el.onclick = e => {
      const st = e.target.closest('[data-qs]'); if (st) { sfx.tap(); this.qsub = st.dataset.qs; this._qAllDone = null; this._qBar = null; this.r_quest(); return; }
      if (e.target.closest('#qAll')) { this.qAll(); return; }   // v81 M-25
      const bd = e.target.closest('[data-bd]'); if (bd) { sfx.tap(); this.begSel = +bd.dataset.bd; this.r_quest(); return; }   // v80 새싹: 날 칸(안 열린 날도 미리 보기)
      const bq = e.target.closest('[data-bg]'); if (bq && !bq.disabled) { const p0 = Meta.begGotN(), d = +bq.dataset.bg.split('-')[0], r = Meta.begClaim(bq.dataset.bg); if (!r) return; sfx.reward(); this.render(); this.doneIn($('screens'), `[data-bg="${bq.dataset.bg}"]`); this.begFill(p0, d); if (r.item) this.toast(`${GRADES[r.item.g].name} 장비를 받았습니다`); return; }
      const bm = e.target.closest('[data-bm]'); if (bm) { const i = +bm.dataset.bm; if (!Meta.begMsReady(i)) { if (Meta.s.beg.ms[i]) { sfx.tap(); return; } sfx.empty(); this.rwTip(bm, BEGIN.ms[i].rw, `임무 ${BEGIN.ms[i].n}개 받으면`, `${BEGIN.ms[i].n - Meta.begGotN()}개 남음`); return; } const r = Meta.begMsClaim(i); sfx.reward(); const end = !Meta.begOn(); this.render(); const x = el.querySelector(`[data-bm="${i}"]`); if (x) { x.classList.add('pop'); sparkBurst(x, '#ffd34d', 16, 1); } if (r && r.item) this.toast(`${GRADES[r.item.g].name} 장비를 받았습니다`); else if (end) this.toast('새싹 임무를 모두 마쳤어요!'); return; }
      const b = e.target.closest('[data-q]'); if (b && !b.disabled && Meta.questClaim(b.dataset.q)) { sfx.reward(); this.render(); this.doneIn($('screens'), `[data-q="${b.dataset.q}"]`); return; }
      const w = e.target.closest('[data-w]'); if (w && !w.disabled && Meta.weekClaim(w.dataset.w)) { sfx.reward(); this.render(); this.doneIn($('screens'), `[data-w="${w.dataset.w}"]`); return; }
      const m = e.target.closest('[data-m]'); if (m && !m.disabled && Meta.mailClaim(m.dataset.m)) { sfx.reward(); this.render(); this.doneIn($('screens'), `[data-m="${m.dataset.m}"]`); return; }
      if (e.target.closest('#atGo')) { const r = Meta.attendClaim(); if (!r) return; sfx.reward(); this.render(); const c = el.querySelectorAll('.at-c.got'); if (c.length) { const x = c[c.length - 1]; x.classList.add('pop'); sparkBurst(x, '#ffd34d', 14, 1); } if (r.item) this.toast(`${GRADES[r.item.g].name} 장비를 받았습니다`); }
    };
  },
  /* ───── 재능 ───── */
  r_talent() {
    const el = $('s_talent'), s = Meta.s; el.className = 'screen on bg-dark bg-talent';
    setHTML(el, `<div class="scroll"><div class="h2 oL" style="padding:calc(var(--u)*3) calc(var(--u)*3) 0">재능: 골드로 영구히 강해집니다</div><div class="tal">${TALENTS.map(t => { const l = s.talent[t.id] || 0, mx = l >= t.max, c = t.cost(l); return `<div class="tc"><img src="${uiIcon(t.icon)}" alt=""><div class="nm oL">${t.name}</div><div class="lvv">Lv.${l} / ${t.max}</div><div class="dsc">${t.desc}</div><button class="btn green" data-t="${t.id}" ${mx || s.gold < c ? 'disabled' : ''}><span class="pr oL${!mx && s.gold < c ? ' no' : ''}">${mx ? '최대' : `<img src="${uiIcon('cur_gold')}" alt="">${fmt(c)}`}</span></button></div>`; }).join('')}</div></div>`);
    el.onclick = e => { const b = e.target.closest('[data-t]'); const p0 = Meta.power(); if (b && !b.disabled && Meta.talentUp(b.dataset.t)) { sfx.upgrade(); this.render(); powerPill(p0, Meta.power()); if (this.talentPop) this.talentPop(b.dataset.t); } };
  },
  /* v68 N20 확률 정보(한국 출시 때 확률형 상품 확률 공개). 숫자는 모두 코드의 실제 값에서 계산한다(data.js CHESTS · GOD_CHEST · CARD_UP · CARD_EARLY · CARD_PITY,
     meta.js chestOdds · cards.js cardTierOdds) → 수치를 바꾸면 표도 저절로 바뀐다 */
  oddsInfo() {
    const pc = v => (v * 100).toFixed(1) + '%', row = (name, cells, note) => `<div class="odds-row"><b>${name}</b><div class="odds-cells">${cells.map(([n, v]) => `<span><i>${n}</i>${pc(v)}</span>`).join('')}</div>${note ? `<small>${note}</small>` : ''}</div>`;
    const god = row(GOD_CHEST.name, Object.entries(GOD_CHEST.rate).map(([k, v]) => [k + ' 신', v]), `${GOD_CHEST.pity}회 안에 전설 신 조각 확정`);
    const boxes = CHESTS.map(C => row(C.name, Meta.chestOdds(C.id).map(x => [GRADES[x.tier].name, x.probability]), [C.pity ? `${C.pity}회 안에 ${GRADES[3].name} 이상 1개 확정` : '', C.featured ? `무기는 ${pc(C.featured)} 확률로 이번 회차 신의 무기` : '', C.shard && C.shard[0] ? `${pc(C.shard[0])} 확률로 신의 조각 ${C.shard[1]}개 함께` : ''].filter(Boolean).join(' · '))).join('');
    const ranges = []; let from = 0; for (const [n] of CARD_EARLY) { ranges.push([from, n, from === 0 ? `챕터 ${n}개 깨기 전` : `챕터 ${from}~${n - 1}개 깬 뒤`]); from = n; }
    ranges.push([from, null, ranges.length ? `챕터 ${from}개 이상 깬 뒤` : '']);
    const cards = [[true, '판 끝 선물 · 중간 보스'], [false, '도전 모드 카드 창']].map(([boost, nm]) => ranges.map(([n, , lb]) => row(nm + (lb ? ' · ' + lb : ''), cardTierOdds(boost, n).map((v, i) => [TIER_SEQ[i], v]))).join('')).join('');
    this.popup(`<div class="card-pop odds-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">확률 정보</div><button class="x" data-close>✕</button><div class="odds-scroll">
      <h4 class="oL">상점: 한 번 뽑을 때 등급 확률</h4>${god}${boxes}
      <h4 class="oL">판 안 능력 카드: 카드 한 장의 등급 확률</h4>${cards}
      <p class="odds-note">카드 창에 나오는 카드 한 장마다 위 확률로 등급이 정해집니다. 영웅 이상이 ${CARD_PITY.after}번 넘게 안 나오면 다음부터 조금씩 오릅니다(전설은 판 끝 선물 · 중간 보스에서만). 처음 하는 판은 첫 카드 창에 전설 1장이 확정이고, 그 뒤는 영웅까지만 나옵니다.</p></div></div>`);
  },
  settings() {
    const o = Meta.s.opt, legacy = o.bgmVol == null;
    // v68 음량 막대는 '기본 = 100%'로 보인다(0~150%). 저장은 실제 크기(배경음 기본 .34 · 효과음 기본 .5)
    const DEF = { stBgm: .34, stSfx: .5 }, pct = (id, v) => Math.round(v / DEF[id] * 10) * 10;
    const range = (id, label, v) => `<label class="st-range">${label}<input id="${id}" type="range" min="0" max="150" step="10" value="${pct(id, v)}" style="--v:${pct(id, v) / 1.5}%"><b id="${id}v">${pct(id, v)}%</b></label>`;
    const enc = t => btoa(unescape(encodeURIComponent(t))), dec = t => decodeURIComponent(escape(atob(t.trim())));
    this.popup(`<div class="card-pop st-pop" style="--c:#a2622a;--d:#5e3414"><div class="hd">설정</div><button class="x" data-close>✕</button><div class="st-scroll">${range('stBgm','배경음',legacy ? (o.bgm === false || o.mute ? 0 : .34) : o.bgmVol)}${range('stSfx','효과음',legacy && o.mute ? 0 : (o.sfxVol == null ? .5 : o.sfxVol))}<label class="st-vib"><input id="stVib" type="checkbox" ${o.vibrate === false ? '' : 'checked'}> 진동</label><label class="st-vib"><input id="stLowFx" type="checkbox" ${o.lowFx ? 'checked' : ''}> 효과 줄이기(느린 폰)</label><div class="ip-acts"><button class="btn blue" id="stMute">소리 ${sfx.muted ? '켜기' : '끄기'}</button></div><div class="ip-acts"><button class="btn blue" id="stCopy">저장 코드 복사</button><button class="btn blue" id="stPaste">저장 코드 붙여넣기</button></div><div class="st-paste" id="stPasteBox" hidden><textarea id="stCode" rows="3" placeholder="복사해 둔 저장 코드를 여기에 붙여넣으세요" spellcheck="false"></textarea><div class="ip-acts"><button class="btn red" id="stApply">이 코드로 바꾸기</button></div></div><div class="ip-acts"><button class="btn blue" id="stOdds">확률 정보</button><button class="btn blue" id="stLog">기록 복사</button></div><div class="ip-acts"><button class="btn blue" id="stIntro">인트로 다시 보기</button></div><div class="ip-acts"><button class="btn blue" id="stTut">튜토리얼 다시 하기</button></div><div class="ip-acts"><button class="btn red" id="stReset">처음부터 다시</button></div><div class="note">GOD FALL${window.GF_RELEASE_MODE ? '' : ` 개발판 ${verText()}`}. 저장은 이 브라우저에 됩니다.</div></div></div>`);
    $('stIntro').onclick = () => { this.closePop(); Intro.play(() => {}); };
    $('stTut').onclick = () => { this.closePop(); $('lobby').classList.remove('on'); sfx.init(); startTutorial({ chapter: 0, replay: true }); };   // v38.1 예전 계정도 튜토리얼을 볼 수 있게
    $('stMute').onclick = e => { sfx.setMute(!sfx.muted); e.target.textContent = `소리 ${sfx.muted ? '켜기' : '끄기'}`; };
    const update = () => { for (const k of ['stBgm', 'stSfx']) $(k).style.setProperty('--v', $(k).value / 1.5 + '%'); sfx.setVolumes(+$('stBgm').value / 100 * DEF.stBgm, +$('stSfx').value / 100 * DEF.stSfx); $('stBgmv').textContent = $('stBgm').value + '%'; $('stSfxv').textContent = $('stSfx').value + '%'; $('stMute').textContent = '소리 끄기'; };
    $('stBgm').oninput = $('stSfx').oninput = update;
    $('stVib').onchange = e => { Meta.s.opt.vibrate = e.target.checked; Meta.save(); };
    $('stLowFx').onchange = e => { Meta.s.opt.lowFx = e.target.checked; Meta.save(); };   // v68 N19 입자 절반 · 상한
    $('stCopy').onclick = async () => { try { await navigator.clipboard.writeText(enc(JSON.stringify(Meta.s))); this.toast('저장 코드를 복사했습니다'); } catch (e) { this.toast('복사할 수 없습니다'); } };
    // v68 저장 코드 붙여넣기: 브라우저 입력창(prompt) 대신 설정 창 안 입력칸 + 두 번 눌러 확인(처음부터 다시와 같은 방식).
    //   새로 고칠 때 beforeunload 자동 저장이 옛 상태로 덮어쓰지 않게 Meta.s를 먼저 바꾸고 저장한 뒤 다시 연다(옮기기 · 이전 처리는 다시 열 때 load()가 한다)
    $('stPaste').onclick = () => { const b = $('stPasteBox'); b.hidden = !b.hidden; if (!b.hidden) { $('stCode').value = ''; $('stCode').focus(); } };
    $('stApply').onclick = e => {
      let v = null; try { v = JSON.parse(dec($('stCode').value)); } catch (er) {}
      if (!v || v.v !== 1) { this.toast('저장 코드가 올바르지 않습니다'); e.target.dataset.k = ''; e.target.textContent = '이 코드로 바꾸기'; return; }
      if (!e.target.dataset.k) { e.target.dataset.k = 1; e.target.textContent = '한 번 더 누르면 지금 저장이 바뀝니다'; return; }
      Meta.s = v; Meta.save(); location.reload();
    };
    $('stOdds').onclick = () => { this.closePop(); setTimeout(() => this.oddsInfo(), 140); };
    $('stLog').onclick = async () => { try { await navigator.clipboard.writeText(localStorage.getItem('gf_log_v1') || ''); this.toast('기록을 복사했습니다'); } catch (e) { this.toast('복사할 수 없습니다'); } };
    $('stReset').onclick = e => { if (e.target.dataset.k) { Meta.reset(); this.closePop(); this.go('battle'); this.toast('처음부터 시작합니다'); } else { e.target.dataset.k = 1; e.target.textContent = '한 번 더 누르면 지워집니다'; } };
  },
};

/* ───── 부팅 ───── */
loadImg('ui_skull', uiIcon('ico_skull')); loadImg('ui_heart', uiIcon('ico_heart')); loadImg('ui_power', uiIcon('cur_power'));
const _layout0 = layout;
layout = function () { _layout0(); stage.style.setProperty('--u', (view.W / 100) + 'px'); };
window.GF = { W, game, input, ui, view, PPT, CARDS, startRun, T, lvl, TILE, COLS, step, sfx, IMG, heroFrame, Meta, UI, DIFF, ENEMY, buildWave, mkEnemy, nextWave, revive, finishRun, openCards, startBossIntro, enterRoom, exitRoom, killEnemy, hurt, applyCard, CARD_BY, famLv, cardPool, interactNear, ORB, SEEK };
if (/[?&]debug=1/.test(location.search)) { $('optZone').checked = true; $('optHit').checked = true; }
// 타이틀을 누를 수 있게 하기 전에 무대 치수와 로비를 준비한다.
Promise.resolve(window.gfCssReady).then(() => {
  layout();
  addEventListener('resize', layout);
  addEventListener('orientationchange', layout);
  requestAnimationFrame(frame);
  UI.boot();
});
