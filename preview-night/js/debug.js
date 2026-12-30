/* 시험용 디버그 패널. 출시 전에 지운다: index.html의 script 태그, 이 파일, style.css의 디버그 블록.
   게임 규칙은 건드리지 않고 Meta·game 값만 바꾼다. 무적은 이 기기에 기억한다. */
'use strict';
(() => {
  const KEY = 'gf_debug', stage = document.getElementById('stage');
  if (window.GF_RELEASE_MODE || window.GF_SHOW_DEBUG === false) { const b = document.getElementById('gfDebugBtn'); if (b) b.hidden = true; return; }   // v68 N02 출시 모습이면 디버그를 만들지 않는다
  let god = false, again = 0, eel = false, combo = '', read = '', line = '', fork = '';
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); god = !!d.god; eel = !!d.eel; combo = d.combo === 'endless' ? 'endless' : ''; read = READ_MODES.includes(d.read) ? d.read : ''; line = ['max', 'off'].includes(d.line) ? d.line : ''; fork = d.fork === 'on' ? 'on' : ''; } catch (e) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ god, eel, combo, read, line, fork })); } catch (e) {} };
  const setGod = v => { god = v; game.god = v; keep(); btn.classList.toggle('god', v); btn.textContent = v ? '무적 ON' : '디버그'; };
  /* v43 뱀장어(심연의 장어) 모드 열기 · 잠그기: 조건(챕터 3 클리어) 없이 [도전]에서 바로 해 볼 수 있게. 저장은 건드리지 않고 이 기기의 디버그 기억에만 둔다 → 잠그면 원래 조건대로 */
  const setEel = v => { eel = v; window.__dbgMode = { eel: v }; keep(); };
  // v56 콤보 규칙 A/B: '' = 지금 규칙(5콤보에서 신성 폭주, 폭주 중엔 안 셈), 'endless' = 끝없는 콤보(skills.js comboEndless). 이 기기의 디버그 기억에만 남는다
  const setCombo = v => { combo = v === 'endless' ? 'endless' : ''; window.__comboRule = combo; keep(); };
  // v68 N08 판 읽기 쉽게 A/B(render.js readMode): '' 지금 · 'rim' 괴물 밝은 윤곽 · 'red' + 밟으면 안 되는 괴물 붉은 윤곽 · 'dim' + 배경 한 단계 어둡게. 기본은 지금 그대로
  const setRead = v => { read = READ_MODES.includes(v) ? v : ''; window.__readMode = read; keep(); };
  // v73 카드 계열 강화(묶음 2) 손맛 확인: '' = 실제(키운 만큼) · 'max' = 지금 신의 주 계열을 꼭대기로 미리 보기 · 'off' = 끄기. 저장은 안 건드린다
  const LINE_NAME = { '': '실제(키운 만큼)', max: '최대 미리 보기', off: '끄기' };
  const setLine = v => { line = ['max', 'off'].includes(v) ? v : ''; window.__lineDbg = line; keep(); };
  // v81 N10 갈림 포탈 + 무피격 보너스(흐름서 M-24): '' = 지금(포탈 하나) · 'on' = 전투 판 끝 포탈 둘 중 골라 다음 판을 정함. 이 기기의 디버그 기억에만 남는다(기본 꺼짐)
  const setFork = v => { fork = v === 'on' ? 'on' : ''; window.__fork = fork; keep(); };

  const btn = document.createElement('button'); btn.id = 'dbgBtn'; btn.setAttribute('aria-label', '디버그');
  const panel = document.createElement('div'); panel.id = 'dbg';
  stage.append(btn, panel);

  let resume = null;
  const open = () => {
    if (game.state === 'play') { resume = 'play'; game.state = 'pause'; input.clearAll(); }
    panel.classList.add('on'); again = 0; draw();
  };
  const close = () => {
    panel.classList.remove('on');
    if (resume && game.state === 'pause') { game.state = resume; input.blockUntil = performance.now() + 120; }
    resume = null;
    if (document.getElementById('lobby').classList.contains('on')) UI.render();
  };
  const inRun = () => !!game.p && ['play', 'descend', 'pause', 'intro', 'bossdead', 'guide'].includes(game.state);
  const say = t => UI.toast(t);
  /* 맵 바로 시작. 에너지를 쓰지 않는다 */
  const startAt = (chapter, wave, afterStart) => {
    Meta.s.chapter = chapter; UI.chapterView = chapter; Meta.save();
    for (const id of ['mResult', 'mPause', 'mCont', 'mCard']) { const el = document.getElementById(id); if (el) el.classList.remove('on'); }
    resume = null; panel.classList.remove('on'); startRun({ chapter, wave }, afterStart);
  };
  /* 함정 문(중간 보스) 바로 들어가기 */
  const startMiniAt = chapter => {
    startAt(chapter, 1 + chapter * STAGES, () => {
      game.state = 'play'; game.cine = 0; document.getElementById('pause').style.visibility = '';
      enterRoom({ x: TILE, y: game.p.y, side: 0, kind: 'mini', fake: 'shop', used: false });
    });
  };
  const lockGod = id => {
    const s = Meta.s, others = GODS.filter(g => g.id !== id && Meta.godLv(g.id));
    if (!others.length) { say('한 명은 해금되어 있어야 합니다'); return; }
    if (s.god === id) Meta.selectGod(others[0].id);
    s.gods[id] = { own: false, level: 1, shard: (s.gods[id] || {}).shard || 0 };
    if (UI.godView === id) UI.godView = s.god;
  };

  const helpCh = () => inRun() ? chapterOf(game.wave) : UI.chapterView ?? Meta.s.chapter;   // v117 막힌 판 돕기에서 보여 줄 챕터
  const b = (act, text, cls = '', dis = false) => `<button data-a="${act}" class="${cls}" ${dis ? 'disabled' : ''}>${text}</button>`;
  function draw() {
    const s = Meta.s, g = game;
    const where = inRun() ? `지금 판: 챕터 ${sectorOf(g.wave)} ${g.biome.name} · ${stageOf(g.wave)}/${STAGES}판${g.isMidWave ? ' (중간 보스)' : g.isBossWave ? ' (보스)' : isRestWave(g.wave) ? ' (휴식)' : ''} · 통산 ${g.wave} · 난이도 단계 ${(g.lv || 0).toFixed(1)}${g.minis ? ' · 중간 보스' : ''} · 문 ${g.room ? '안' : (g.doors || []).map(d => ROOM_LABEL[d.kind] || '중간 보스').join(', ') || '없음'} · 상태 ${resume || g.state}` : '판 밖(로비)';
    const gods = GODS.slice().sort(godOrder).map(G => {
      const l = Meta.godLv(G.id), i = Meta.godInfo(G.id);
      return `<div class="dr"><span>${G.name} (${G.rank}) · ${l ? 'Lv.' + l : '잠김'} · 조각 ${i.shard}${s.god === G.id ? ' · 출전 중' : ''}</span>${l ? b('lock:' + G.id, '잠금', 'no') : b('unlock:' + G.id, '해금', 'on')}${b('lv-:' + G.id, 'Lv -', '', l <= 1)}${b('lv+:' + G.id, 'Lv +', '', !l || l >= GOD_LV_MAX)}${b('sel:' + G.id, '출전', s.god === G.id ? 'on' : '', !l)}${b('sh+:' + G.id, '조각 +50')}${b('sh0:' + G.id, '조각 0')}</div><div class="dr"><span>${G.weapon}: ${(() => { const w = Meta.item(Meta.weaponOf(G.id)); return w ? GRADES[w.g].name + ' Lv.' + Meta.weaponLvOf(G.id) : '없음'; })()}</span>${b('wg-:' + G.id, '무기 등급 -', '', !l)}${b('wg+:' + G.id, '무기 등급 +', '', !l)}${b(`wl:${G.id}:-10`, 'Lv -10', '', !l)}${b(`wl:${G.id}:10`, 'Lv +10', '', !l)}${b(`giveW:${G.id}:1`, '가방에 희귀')}</div>`;
    }).join('');
    const slots = SLOTS.map(S => `<div class="dr"><span>${S.name} Lv.${s.slotLv[S.id]} · 스크롤 ${s.scrolls[S.id]}</span>${b(`sl:${S.id}:-10`, '-10')}${b(`sl:${S.id}:-1`, '-1')}${b(`sl:${S.id}:1`, '+1')}${b(`sl:${S.id}:10`, '+10')}${b(`sl:${S.id}:0`, 'Lv.1로')}</div>`).join('');
    panel.innerHTML = `<div class="dh"><span>디버그</span><button data-a="close" aria-label="닫기">✕</button></div><div class="db">
      <div class="now">${where}<br>골드 ${s.gold} · 보석 ${s.gem} · 에너지 ${s.energy}</div>
      <div class="now">모든 신 보너스: 공격력 +${(Meta.accountBonus().atk * 100).toFixed(1)}% · 체력 +${(Meta.accountBonus().hp * 100).toFixed(1)}%</div>
      <h5>전투</h5><div class="dr">${b('god', god ? '무적 켜짐 (피 안 닳음)' : '무적 꺼짐', god ? 'on' : 'no')}${b('next', '다음 판', '', !inRun())}${b('kill', '죽기 (이어하기 시험)', '', !inRun())}</div>
      <h5>맵 바로 시작 (에너지 안 씀)</h5>
      ${Array.from({ length: CHAPTERS }, (_, c) => `<div class="dr"><span>챕터 ${c + 1} · ${chapterInfo(c).name}</span>${b(`go:${c}:${W(c, 'fight')}`, '1판')}${b(`go:${c}:${W(c, 'rest')}`, '휴식 1')}${b(`go:${c}:${W(c, 'mid')}`, '중간 보스 판')}${b(`go:${c}:${W(c, 'rest', 2)}`, '휴식 2')}${b(`go:${c}:${W(c, 'fight', 5)}`, '8판')}${b(`go:${c}:${W(c, 'boss')}`, '보스')}${b(`mini:${c}`, '함정 방')}</div>`).join('')}
      <div class="dr">${b('chOpen', '챕터 전부 열기')}${b('chLock', '챕터 잠그기')}</div>
      <h5>콤보 규칙 비교(A/B) · 지금: ${combo ? '끝없이' : '지금 규칙'}</h5><div class="dr">${b('combo:', '지금 규칙', combo ? '' : 'on')}${b('combo:endless', '끝없이', combo ? 'on' : '')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">지금 규칙 = 5번 밟으면 신성 폭주, 폭주 중에는 세지 않음<br>끝없이 = 땅에 닿을 때까지 계속 셈 · 5콤보를 더 채울 때마다 폭주 시간 다시 가득 · 착지하면 콤보만큼 파편(15콤보부터 체력도)</div>
      <h5>카드 계열 강화(묶음 2) · 지금: ${LINE_NAME[line]}</h5><div class="dr">${['', 'max', 'off'].map(m => b('line:' + m, LINE_NAME[m], line === m ? 'on' : '')).join('')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">최대 미리 보기 = 저장은 그대로, 지금 출전한 신의 카드 계열을 신 Lv.4 + 전용 무기 SS + 신화 장비만큼(예: 제우스 번개 카드 더 잘 나옴 +100% · 피해 +38%). 다음 판부터 적용</div>
      <h5>신 숙련(묶음 3) · ${GOD_BY[s.god].name} 숙련 ${Meta.mastery(s.god).lv}${Meta.mastery(s.god).star ? ` · 별 ${Meta.mastery(s.god).star}` : ''} · ${Meta.godInfo(s.god).mp || 0}점</h5><div class="dr">${[1, 2, 5, 10, 15, 20].map(n => b('mlv:' + n, '숙련 ' + n, Meta.mastery(s.god).lv === n ? 'on' : '')).join('')}${b('mlv:+', '+1단계')}${b('mlv:star', '별 +1')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">지금 출전한 신의 숙련 점수를 그 단계 시작점으로 바꿉니다(저장이 바뀝니다). 신 탭 숙련 칸 · 결과 막대 · 카드 계열 강화가 그 단계대로 보입니다.</div>
      <h5>갈림 포탈 + 무피격 보너스(N10) · 지금: ${fork ? '켜짐' : '꺼짐(포탈 하나)'}</h5><div class="dr">${b('fork:', '끄기(지금 규칙)', fork ? '' : 'on')}${b('fork:on', '켜기', fork ? 'on' : '')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">켜면 챕터의 1 · 2 · 4번째 판 끝에 포탈이 둘 — 정예(단단한 적 · 끝에 좋은 카드) 또는 샛길 방 하나, 휴식 앞이면 룰렛 또는 샘. 중간 보스를 안 맞고 잡으면 카드 한 장 더. 다음 판부터 적용.</div>
      <h5>판 읽기 쉽게 비교(A/B) · 지금: ${READ_NAME[read]}</h5><div class="dr">${READ_MODES.map(m => b('read:' + m, READ_NAME[m], read === m ? 'on' : '')).join('')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">한 번에 한 가지씩 더해진다: 윤곽 = 모든 괴물 둘레에 흰 빛 → 가시 빨강 = 밟으면 다치는 괴물(가시 · 거머리 · 그림자 등)만 붉은 빛 → 배경 어둡게 = 뒤 배경만 한 단계 어둡게(괴물 · 발판은 그대로)</div>
      <h5>막힌 판 돕기(${HELP.from}번 지면 그 판 피해 ×${HELP.dmg}) · 챕터 ${helpCh() + 1}${inRun() ? ` · 지금 판 도움 ${g.help ? '켜짐' : '꺼짐'}` : ''}</h5><div class="dr">${isHard(helpCh()) ? '<span>어려움에는 없음</span>' : Array.from({ length: STAGES }, (_, i) => { const w = 1 + helpCh() * STAGES + i, n = Meta.failN(w); return b('fail:' + w, `${i + 1}판 ${n}번`, n >= HELP.from ? 'on' : ''); }).join('')}</div><div class="dr">${b('failAll:3', '모두 3번')}${b('failAll:4', '모두 4번')}${b('failAll:0', '모두 0번', 'no')}</div><div style="font-size:.82em;line-height:1.5;opacity:.85">누르면 진 횟수 +1(다음에 그 판에 들어갈 때부터). 스스로 나간 판은 안 세고, 깨면 0번. 화면에는 안 알린다</div>
      <h5>도전 모드</h5><div class="dr"><span>뱀장어(심연의 장어) · ${eel ? '디버그로 열림(횟수 제한 없음)' : Meta.clearedN() >= MODES.eel.open ? '원래 조건으로 열려 있음' : `잠김(챕터 ${MODES.eel.open} 클리어 필요)`}</span>${eel ? b('eel:0', '뱀장어 모드 잠그기', 'no') : b('eel:1', '뱀장어 모드 열기', 'on')}</div>
      <div class="dr">${b('modewk', '도전 주간 점수 +200')}</div>
      <h5>재화</h5><div class="dr">${b('gold+', '골드 +10만')}${b('gem+', '보석 +1만')}${b('en', '에너지 채우기')}${b('sc+', '스크롤 전부 +100')}${b('cur0', '재화 전부 0', 'no')}</div>
      <h5>캐릭터</h5>${gods}
      <h5>장비 레벨 (칸마다)</h5>${slots}<div class="dr">${b('slAll', '전부 Lv.1로', 'no')}</div>
      <h5>장비 지급</h5><div class="dr">${GRADES.map((G, i) => b('give:' + i, G.name + ' 6칸')).join('')}</div>
      <h5>신 숙련(v86 예전 저장 채우기)</h5><div class="dr">${b('mpReset', '숙련 초기화', 'no')}${b('mpFill', '지난 기록으로 다시 채우기')}</div>
      <h5>새싹 7일 임무(v80, 새 계정만 자동)</h5><div class="dr">${b('begOn', '지금 저장에서 시작')}${b('begDay', '하루 앞으로')}${b('begOff', '끄기', 'no')}</div>
      <h5>튜토리얼</h5><div class="dr">${b('tut', '튜토리얼 처음부터')}${b('tutLobby', '로비 안내부터')}${b('tutOff', '안내 끄기', 'no')}${b('unlDemo', '기능 열림 장면 보기')}</div>
      <h5>초기화</h5><div class="dr">${b('wipe', again ? '한 번 더 누르면 지웁니다' : '저장 전체 초기화', 'no')}</div></div>`;
  }
  function act(a) {
    if (runPending) return;
    const s = Meta.s, [k, x, y] = a.split(':');
    if (k === 'close') { close(); return; }
    if (k === 'go') { startAt(+x, +y); return; }
    if (k === 'mini') { startMiniAt(+x); return; }
    // v38 첫 플레이 흐름 다시 보기
    if (k === 'tut') { s.ftue = { stage: 0, high: 0, tips: {} }; Meta.save(); for (const id of ['mResult', 'mPause', 'mCont', 'mCard']) { const el = document.getElementById(id); if (el) el.classList.remove('on'); } resume = null; panel.classList.remove('on'); document.getElementById('lobby').classList.remove('on'); sfx.init(); if (s.god !== 'hermes') Meta.selectGod('hermes'); startTutorial({ chapter: 0 }); return; }
    if (k === 'mpReset') { Meta.masteryReset(); close(); UI.sub = 'gods'; UI.go('gear'); UI.toast('숙련을 처음부터 시작합니다(모든 신 0)'); return; }   // v86 오너가 숙련을 처음부터 시험
    if (k === 'mpFill') { Meta.masteryReset(); s.mpFill = 0; const n = Meta.masteryFill(); close(); UI.sub = 'gods'; UI.go('gear'); UI.toast(`지난 기록으로 숙련 +${n}점 (${GOD_BY[s.god].name})`); return; }
    if (k === 'begOn') { Meta.begStart(); close(); UI.qsub = 'begin'; UI.go('quest'); return; }   // v80 N13 새싹 7일 임무 미리 보기
    if (k === 'begDay') { if (!s.beg) Meta.begStart(); s.beg.start--; s.beg.days = (s.beg.days || 0) + 1; Meta.save(); close(); UI.qsub = 'begin'; UI.go('quest'); return; }
    if (k === 'begOff') { delete s.beg; Meta.save(); close(); UI.qsub = 'quest'; UI.render(); return; }
    if (k === 'unlDemo') { s.unl = { on: 1 }; Meta.save(); close(); if (inRun()) UI.backToLobby(); else { UI.go('battle'); UI.unlockFlow(); } return; }   // v69 N13 지금 저장에 '새 계정 열림 순서'를 켜서 깬 챕터만큼 열림 장면을 본다(이미 깬 사람은 재능 → 대장간 차례로)
    if (k === 'tutLobby') { s.ftue = { stage: 1, high: 0, tips: {} }; Meta.save(); close(); if (inRun()) UI.backToLobby(); else UI.ftueLobby(); return; }
    if (k === 'tutOff') { delete s.ftue; Guide.stop(); }
    if (k === 'god') setGod(!god);
    else if (k === 'fork') { setFork(x || ''); say(fork ? '갈림 포탈 켜짐 — 다음 판부터' : '갈림 포탈 꺼짐(포탈 하나)'); }
    else if (k === 'combo') { setCombo(x || ''); say(combo ? '콤보 규칙: 끝없이(땅에 닿을 때까지 계속 셈)' : '콤보 규칙: 지금 규칙으로 돌아왔습니다'); }
    else if (k === 'read') { setRead(x || ''); say('판 읽기 쉽게: ' + READ_NAME[read]); }
    else if (k === 'mlv') { const g = s.gods[s.god], m = Meta.mastery(s.god); if (g) { g.mp = x === '+' ? Meta.masteryAt(Math.min(Meta.masteryMaxLv(), m.lv + 1)) + (m.max ? (m.star + 1) * MASTERY_STAR : 0) : x === 'star' ? Meta.masteryAt(Meta.masteryMaxLv()) + (m.max ? m.star + 1 : 1) * MASTERY_STAR : Meta.masteryAt(+x); Meta.save(); if (inRun()) runStats(); } say(`${GOD_BY[s.god].name} 숙련 ${Meta.mastery(s.god).lv}`); }
    else if (k === 'line') { setLine(x || ''); if (inRun()) runStats(); say('카드 계열 강화: ' + LINE_NAME[line]); }
    else if (k === 'eel') { setEel(x === '1'); say(eel ? '뱀장어 모드를 열었습니다: 전투 탭의 [도전]에서 시작' : '뱀장어 모드를 원래 조건으로 되돌렸습니다'); }
    else if (k === 'fail') Meta.failSet(+x, Meta.failN(+x) + 1);
    else if (k === 'failAll') { for (let i = 1; i <= STAGES; i++) Meta.failSet(helpCh() * STAGES + i, +x); }
    else if (k === 'modewk') { for (const id of ['seal', 'eel']) modeState(id).wk.pts += 200; say('두 도전 모드에 주간 점수 +200'); }
    else if (k === 'next') { if (game.isBossWave && game.boss) game.boss = null; game.room = null; game.saved = null; game.minis = null; document.getElementById('mPause').classList.remove('on'); resume = null; panel.classList.remove('on'); nextWave(); return; }
    else if (k === 'kill') { setGod(false); panel.classList.remove('on'); resume = null; game.state = 'play'; game.hitStop = 0; game.p.hp = 0; gameOver(); return; }
    else if (k === 'chOpen') s.cleared = Array(CHAPTERS).fill(true);   // v43 어려움 6개까지
    else if (k === 'chLock') { s.cleared = Array(CHAPTERS).fill(false); s.chapter = 0; UI.chapterView = 0; }
    else if (k === 'gold+') s.gold += 100000;
    else if (k === 'gem+') s.gem += 10000;
    else if (k === 'en') { s.energy = 30; s.energyAt = Date.now(); }
    else if (k === 'sc+') SLOTS.forEach(S => { s.scrolls[S.id] += 100; });
    else if (k === 'cur0') { s.gold = 0; s.gem = 0; s.energy = 0; s.energyAt = Date.now(); SLOTS.forEach(S => { s.scrolls[S.id] = 0; }); }
    else if (k === 'unlock') { const i = s.gods[x] = s.gods[x] || { own: false, level: 1, shard: 0 }; i.own = true; i.level = 1; Meta.grantWeapon(x); }
    else if (k === 'wg+' || k === 'wg-') { Meta.grantWeapon(x); const w = Meta.item(Meta.weaponOf(x)); if (w) w.g = clamp(w.g + (k === 'wg+' ? 1 : -1), 0, 3); }
    else if (k === 'wl') { const l = clamp(Meta.weaponLvOf(x) + +y, 1, LV_MAX); s.weaponLv[x] = l; if (x === s.god) s.slotLv.weapon = l; }
    else if (k === 'giveW') { const it = Meta.addItem('weapon_a', +y, x); it.isNew = true; }
    else if (k === 'lock') lockGod(x);
    else if (k === 'lv+') s.gods[x].level = Math.min(GOD_LV_MAX, Meta.godLv(x) + 1);
    else if (k === 'lv-') s.gods[x].level = Math.max(1, Meta.godLv(x) - 1);
    else if (k === 'sel') Meta.selectGod(x);
    else if (k === 'sh+') Meta.addShard(x, 50);
    else if (k === 'sh0') { if (s.gods[x]) s.gods[x].shard = 0; }
    else if (k === 'sl') { s.slotLv[x] = +y === 0 ? 1 : clamp(s.slotLv[x] + +y, 1, LV_MAX); if (x === 'weapon') s.weaponLv[s.god] = s.slotLv.weapon; }
    else if (k === 'slAll') { SLOTS.forEach(S => { s.slotLv[S.id] = 1; }); s.weaponLv[s.god] = 1; }
    else if (k === 'give') { const key = {}; for (const d of Object.keys(GEAR)) { const sl = GEAR[d].slot; if (!key[sl]) { key[sl] = 1; Meta.equip(Meta.addItem(d, +x).uid); } } }
    else if (k === 'wipe') { if (!again) { again = 1; draw(); return; } if (inRun()) { resume = null; UI.backToLobby(); } Meta.reset(); UI.godView = null; UI.chapterView = 0; say('저장을 지웠습니다'); }
    again = 0; Meta.save(); draw();
    if (document.getElementById('lobby').classList.contains('on')) UI.render();
  }
  btn.onclick = () => { sfx.tap(); open(); };
  panel.onclick = e => { const t = e.target.closest('[data-a]'); if (t && !t.disabled) { sfx.tap(); act(t.dataset.a); } };
  setGod(god); setEel(eel); setCombo(combo); setRead(read); setLine(line); setFork(fork);
  window.GF.debug = { open, close, act, setGod, setEel, setCombo, setRead, setFork };
})();
