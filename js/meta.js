/* 판 밖 성장: 저장, 장비·슬롯·합성·뽑기·신·재능·임무, 능력치 계산. 화면 코드 없음 */
'use strict';
const SAVE_KEY = 'gf_save_v1';
const SAVE_BACKUP_KEY = 'gf_save_v1_bak';
const Meta = {
  s: null,
  fresh() {
    const inv = [], add = (d, g) => { const o = { uid: 'u' + (inv.length + 1), d, g, isNew: false }; if (GEAR[d].slot === 'weapon') o.god = 'hermes'; inv.push(o); };
    // 시작 장비: 무기 하나를 끼고 시작한다. 다른 칸은 합성·교체를 익히도록 조금 준다
    // v36: 등급이 6단계가 되어 예전 '고급'(능력치 그대로)은 1번이다. 시작 장비 · 해금 무기는 고급으로 준다(초반 밸런스 유지)
    add('weapon_a', 1); add('armor_a', 1); add('boots_a', 1); add('amulet_a', 1); add('ring_a', 1); add('helm_a', 1);
    add('armor_a', 1); add('armor_a', 1); add('ring_b', 1);
    return {
      v: 1, gradeV: 2, bestV: 3, name: '올림포스 생존자', gold: REWARD.startGold, gem: REWARD.startGem, energy: 30, energyAt: Date.now(), lastDay: '', inv, nextUid: 100,
      equip: { weapon: 'u1', amulet: null, ring: null, helm: null, armor: null, boots: null },
      // 무기는 신마다 따로다. equip.weapon과 slotLv.weapon은 지금 출전한 신의 값이다
      weapons: { hermes: 'u1' }, weaponLv: { hermes: 1 },
      slotLv: { weapon: 1, amulet: 1, ring: 1, helm: 1, armor: 1, boots: 1 },
      scrolls: { weapon: 6, amulet: 6, ring: 6, helm: 6, armor: 6, boots: 6 },
      god: 'hermes', gods: { hermes: { own: true, level: 1, shard: 0 } }, talent: {},
      chapter: 0, cleared: Array(CHAPTERS).fill(false), best: Array(CHAPTERS).fill(0),
      chest: { god: { freeAt: 0, pity: 0 }, silver: { freeAt: 0, pity: 0 }, obsidian: { freeAt: 0, pity: 0 }, prism: { pity: 0 } },
      quest: { day: '', runs: 0, kills: 0, bosses: 0, combo: 0, high: 0, claimed: {} }, total: { kills: 0, bosses: 0, runs: 0, bestWave: 0, bestCombo: 0, bestHigh: 0, highN: 0, claimed: {} },
      opt: { mute: false, bgm: true }, seenTip: false, abyss: 0,   // abyss = v46 심연석(어려움 전용 재화). 예전 저장에는 없으므로 0으로 채워진다
    };
  },
  load() {
    const valid = t => { try { const o = JSON.parse(t); return o && o.v === 1 ? o : null; } catch (e) { return null; } };
    let o = null; try { o = valid(localStorage.getItem(SAVE_KEY)); } catch (e) {}
    if (!o) { try { o = valid(localStorage.getItem(SAVE_BACKUP_KEY)); } catch (e) {} }
    if (o) { const old = !o.weapons, oldG = o.gradeV !== 2; this.s = Object.assign(this.fresh(), o, { bestV: o.bestV || 0 }); this.migrate(old, oldG); this.masteryFill(); this.tick(); return; }   /* v86 masteryFill = 예전 저장 숙련 채우기(한 번) */
    this.s = this.fresh(); this.s.mpFill = 1; this.isNew = true;   /* v86 새 계정은 채울 기록 없음 */   // v38 저장이 없던 새 계정(첫 플레이 흐름을 켤지 ui.js가 정한다)
  },
  /* 예전 저장(별 0~8)을 레벨 1~4로 옮긴다. 참고 영상의 2·5·8성 = 능력 Lv.2·3·4 */
  migrate(oldWeapons, oldGrades) {
    const s = this.s;
    // v36: 등급 4단계(고급·희귀·에픽·신화) → 6단계(일반·고급·희귀·에픽·전설·신화). 예전 0~3을 1 · 2 · 3 · 5로 옮긴다
    if (oldGrades) { for (const it of s.inv) it.g = [1, 2, 3, 5][it.g] ?? it.g; s.gradeV = 2; }
    if (oldWeapons) {
      // 공용 무기 저장을 신 전용으로 옮긴다: 끼고 있던 무기는 출전 신의 것, 나머지는 헤르메스의 것
      s.weapons = { [s.god]: s.equip.weapon }; s.weaponLv = { [s.god]: s.slotLv.weapon };
      for (const it of s.inv) if (GEAR[it.d].slot === 'weapon') it.god = it.uid === s.equip.weapon ? s.god : 'hermes';
      for (const g of GODS) if (s.gods[g.id] && s.gods[g.id].own) this.grantWeapon(g.id);
    }
    // v61 bestV 2(0~6판)를 bestV 3(0~9판)로 한 번만 올림 변환한다. 버전 없는 통산 기록은 초기화.
    for (let i = 0; i < CHAPTERS; i++) { s.cleared[i] = !!s.cleared[i]; s.best[i] = s.cleared[i] ? STAGES : s.bestV === 3 ? Math.min(STAGES, Math.max(0, s.best[i] || 0)) : s.bestV === 2 ? Math.min(STAGES, Math.ceil(Math.max(0, s.best[i] || 0) * STAGES / 6)) : 0; }
    s.bestV = 3;
    s.chest.god = s.chest.god || { freeAt: 0, pity: 0 };
    for (const g of Object.values(s.gods)) if (g.level === undefined) { const a = g.star || 0; g.level = 1 + (a >= 2) + (a >= 5) + (a >= 8); delete g.star; }
    for (const k of Object.keys(s.slotLv)) s.slotLv[k] = Math.min(LV_MAX, s.slotLv[k]);
  },
  save() { try { const next = JSON.stringify(this.s), prev = localStorage.getItem(SAVE_KEY); if (prev) { try { const p = JSON.parse(prev); if (p && p.v === 1) localStorage.setItem(SAVE_BACKUP_KEY, prev); } catch (e) {} } localStorage.setItem(SAVE_KEY, next); } catch (e) {} },
  reset() { this.s = this.fresh(); this.s.mpFill = 1; this.save(); },
  /* 시간 흐름: 에너지 회복, 하루 초기화 */
  tick() {
    const s = this.s, now = Date.now(), ev = ENERGY.regenMin * 60 * 1000;
    if (s.energy < 30) { const n = Math.floor((now - s.energyAt) / ev); if (n > 0) { s.energy = Math.min(30, s.energy + n); s.energyAt += n * ev; } } else s.energyAt = now;
    const day = new Date().toISOString().slice(0, 10);
    if (s.quest.day !== day) s.quest = { day, runs: 0, kills: 0, bosses: 0, combo: 0, high: 0, claimed: {} };
    this.weekTick(now);
  },
  item(uid) { return this.s.inv.find(i => i.uid === uid) || null; },
  equipped(slot, god) { const u = slot === 'weapon' && god ? this.weaponOf(god) : this.s.equip[slot]; return u ? this.item(u) : null; },
  levelOf(slot, god) { return slot === 'weapon' && god ? this.weaponLvOf(god) : this.s.slotLv[slot]; },
  isEquipped(uid) { return Object.values(this.s.equip).includes(uid) || Object.values(this.s.weapons).includes(uid); },
  /* 신 전용 무기 */
  weaponOf(god) { const s = this.s; return god === s.god ? s.equip.weapon : s.weapons[god] || null; },
  weaponLvOf(god) { const s = this.s; return god === s.god ? s.slotLv.weapon : s.weaponLv[god] || 1; },
  grantWeapon(id) { const s = this.s; if (s.weapons[id]) return; const it = this.addItem('weapon_a', 1, id); it.isNew = false; s.weapons[id] = it.uid; s.weaponLv[id] = s.weaponLv[id] || 1; if (id === s.god) { s.equip.weapon = it.uid; s.slotLv.weapon = s.weaponLv[id]; } },
  // v36: 신이 12명이라 무기가 흩어진다 → 절반(WEAPON_MINE)은 지금 출전한 신의 무기, 나머지는 신 등급별 확률
  rollWeaponGod() { if (Math.random() < WEAPON_MINE) return this.s.god; let r = Math.random(); for (const g of GODS) { r -= WEAPON_RATE[g.rank]; if (r < 0) return g.id; } return GODS[0].id; },
  /* 계정 보너스: 이 신이 모두에게 주는 몫과 전체 합 */
  godShare(id) { const l = this.godLv(id); if (!l) return { atk: 0, hp: 0 }; const w = this.item(this.weaponOf(id)), base = ACCOUNT.unlock + (l - 1) * ACCOUNT.perLv; return { atk: base + (w ? ACCOUNT.weaponGrade[w.g] + (this.weaponLvOf(id) - 1) * ACCOUNT.weaponLv : 0), hp: base }; },
  accountBonus() { const o = { atk: 0, hp: 0 }; for (const g of GODS) { const b = this.godShare(g.id); o.atk += b.atk; o.hp += b.hp; } return o; },
  iconOf(it) { const d = it.d || it, g = GEAR[d]; return g.slot === 'weapon' ? 'w_' + (it.god || this.s.god) + (it.g >= GRADE_S ? '_s' : '') : g.icon; },   // v36 S부터 무기 모양이 바뀐다
  /* 장비 한 개의 기본 수치 */
  itemStat(it) { const G = GEAR[it.d], S = SLOT_BY[G.slot]; return { stat: S.stat, val: S.base[it.g] }; },
  itemSkills(it) {
    const out = GEAR[it.d].skills.map(([g, t, k, v]) => ({ g, t, k, v, on: it.g >= g }));
    // v36 신 전용 무기의 S · SS 능력(신마다 다름). e = 여러 효과를 한 줄로
    const W = GEAR[it.d].slot === 'weapon' && WEAPON_S[it.god];
    if (W) { out.push({ g: GRADE_S, t: W.s[0], e: W.s[1], on: it.g >= GRADE_S, sig: true }); out.push({ g: GRADE_SS, t: W.ss[0], e: W.ss[1], on: it.g >= GRADE_SS, sig: true }); }
    // v73 계열 강화 글(효과 계산은 lineSources 한 곳에서만 — 여기는 보이는 글만 덧붙인다)
    const gl = GEAR_LINE[it.d], wl = W && GOD_LINE[it.god];
    for (const sk of out) {
      const e = gl && LINE_K.gear[sk.g] && !sk.sig ? [gl, LINE_K.gear[sk.g]] : wl && sk.g === GRADE_S ? [wl, LINE_K.wS] : wl && sk.g === GRADE_SS ? [wl, LINE_K.wSS] : null;
      if (e) sk.t += ' · ' + this.lineText(e[0], e[1]);
    }
    return out;
  },
  /* v73 계열 강화 한 줄 글: '번개 카드 더 잘 나옴 +25% · 피해 +8%'(피해가 없는 계열은 무게로 바꿔 적는다) */
  lineText(line, e) {
    const L = LINES[line], w = (e.w || 0) + (!L.dmg && e.d ? e.d * LINE_K.noDmgW : 0), d = L.dmg ? e.d || 0 : 0, pc = x => Math.round(x * 100);
    return `${L.name} 카드 ${[w ? `더 잘 나옴 +${pc(w)}%` : '', d ? `피해 +${pc(d)}%` : ''].filter(Boolean).join(' · ')}`;
  },
  /* v73 이 신이 받는 계열 강화 출처 전부(켜진 것 · 아직인 것). 계산(stats)과 화면(성장 창)이 같은 표를 쓴다
     [{ src: 보이는 이름, line, w, d, on: 지금 들었나, need: 켜지는 조건 글, kind: 'god' | 'weapon' | 'gear' }] */
  lineSources(godId) {
    const s = this.s, god = GOD_BY[godId || s.god], L = GOD_LINE[god.id], lv = this.godLv(god.id) || 1, K = LINE_K, out = [];
    const put = (src, line, e, on, need, kind) => { if (!line || !LINES[line]) return; const dm = LINES[line].dmg; out.push({ src, line, w: (e.w || 0) + (!dm && e.d ? e.d * K.noDmgW : 0), d: dm ? e.d || 0 : 0, on, need, kind }); };
    for (const l in K.godLv) put(`${god.name} Lv.${l}`, L, K.godLv[l], lv >= +l, `신 레벨 ${l}`, 'god');
    const w = this.equipped('weapon', god.id);
    put(`전용 무기 S`, L, K.wS, !!w && w.g >= GRADE_S, '전용 무기 S 등급', 'weapon');
    put(`전용 무기 SS`, L, K.wSS, !!w && w.g >= GRADE_SS, '전용 무기 SS 등급', 'weapon');
    for (const S of SLOTS) {
      const it = this.equipped(S.id, god.id), gl = it && GEAR_LINE[it.d]; if (!gl) continue;
      for (const g in K.gear) put(GEAR[it.d].name, gl, K.gear[g], it.g >= +g, `${GRADES[g].name} 등급`, 'gear');
    }
    // v76 신 숙련(묶음 3): 주 계열 무게 · 피해 칸, 부 계열은 고른 뒤에만(숙련 11)
    const ml = this.mastery(god.id).lv, sub = this.godInfo(god.id).sub;
    for (const T of MASTERY_TRACK) {
      if (T.kind === 'mainW' || T.kind === 'mainD') put(`숙련 ${T.lv}`, L, T.kind === 'mainW' ? { w: T.v } : { d: T.v }, ml >= T.lv, `숙련 ${T.lv}`, 'mastery');
      else if (sub && (T.kind === 'subPick' || T.kind === 'subW' || T.kind === 'subD')) put(`숙련 ${T.lv} 부 계열`, sub, T.kind === 'subD' ? { d: T.v } : { w: T.v }, ml >= T.lv, `숙련 ${T.lv}`, 'mastery');
    }
    return out;
  },
  /* 계열마다 합(상한 적용). LINE_K.on이 0이면 모두 0 */
  lineTotals(godId) {
    const fw = {}, fd = {}, dbg = window.__lineDbg; if (!LINE_K.on || dbg === 'off') return { fw, fd };
    let src = this.lineSources(godId);
    // v73 디버그 '최대 미리 보기': 저장은 그대로 두고 이 신의 주 계열을 Lv.4 + 전용 무기 SS + 그 계열 신화 장비를 낀 것처럼(오너 손맛 확인용)
    if (dbg === 'max') { const L = GOD_LINE[GOD_BY[godId || this.s.god].id], dm = LINES[L].dmg; src = src.filter(x => x.kind !== 'gear').map(x => x.kind === 'mastery' ? x : ({ ...x, on: true })); for (const g in LINE_K.gear) { const e = LINE_K.gear[g]; src.push({ line: L, w: (e.w || 0) + (!dm && e.d ? e.d * LINE_K.noDmgW : 0), d: dm ? e.d || 0 : 0, on: true }); } }
    for (const x of src) if (x.on) { if (x.w) fw[x.line] = (fw[x.line] || 0) + x.w; if (x.d) fd[x.line] = (fd[x.line] || 0) + x.d; }
    for (const k in fw) fw[k] = Math.min(LINE_K.capW, fw[k]);
    for (const k in fd) fd[k] = Math.min(LINE_K.capD, fd[k]);
    return { fw, fd };
  },
  weaponName(it) { const G = GOD_BY[it.god]; return it.g >= GRADE_S && WEAPON_S[it.god] ? WEAPON_S[it.god].name : G.weapon; },
  lvCap() { return LV_MAX; },
  /* 슬롯 레벨 수치. 장비를 바꿔도 칸에 남는다. 장비를 빼면 보너스도 쉰다 */
  slotBonus(slot, god) { const S = SLOT_BY[slot]; return this.equipped(slot, god) ? Math.round((this.levelOf(slot, god) - 1) * S.perLv) : 0; },
  costAt(l) { return { gold: Math.round(40 + 10 * l + .45 * l * l), scroll: 1 + Math.floor(l / 10) }; },   // 레벨 l → l+1 비용
  upgradeCost(slot, god) { return this.costAt(this.levelOf(slot, god)); },
  canUpgrade(slot, god) { const c = this.upgradeCost(slot, god), s = this.s; return !!this.equipped(slot, god) && this.levelOf(slot, god) < this.lvCap(slot) && s.gold >= c.gold && s.scrolls[slot] >= c.scroll; },
  upgrade(slot, god) {
    if (!this.canUpgrade(slot, god)) return false;
    const c = this.upgradeCost(slot, god), s = this.s; s.gold -= c.gold; s.scrolls[slot] -= c.scroll;
    if (slot === 'weapon') { const id = god || s.god, l = this.weaponLvOf(id) + 1; s.weaponLv[id] = l; if (id === s.god) s.slotLv.weapon = l; } else s.slotLv[slot]++;
    this.begAdd({ up: 1 });   // v80 N13 새싹 임무
    this.save(); return true;
  },
  /* 무기는 그 무기의 주인 신에게 끼운다. 신이 없으면 낄 수 없다 */
  equip(uid) {
    const it = this.item(uid), s = this.s; if (!it) return false; const slot = GEAR[it.d].slot;
    if (slot === 'weapon') { const id = it.god || s.god; if (!this.godLv(id) && id !== s.god) return false; s.weapons[id] = uid; if (id === s.god) s.equip.weapon = uid; }
    else s.equip[slot] = uid;
    it.isNew = false; this.save(); return true;
  },
  unequip(slot, god) { const s = this.s; if (slot === 'weapon') { const id = god || s.god; s.weapons[id] = null; if (id === s.god) s.equip.weapon = null; } else s.equip[slot] = null; this.save(); },
  /* 내 능력치: 기본 + 장비 + 슬롯 레벨 + 등급 스킬 + 재능 + 신 */
  stats(godId) {
    const s = this.s, god = GOD_BY[godId || s.god], lv = this.godLv(god.id) || 1;
    const o = { atk: 10, hp: 100, atkPct: 0, hpPct: 0, firePct: 0, crit: .05, critDmg: .5, shardPct: 0, goldPct: 0, runPct: 0, jumpPct: 0, stompBounce: 0, dmgCut: 0, invPct: 0, healPct: 0, highPct: 0, bossPct: 0, ammo: 0, waveHeal: 0, pierce: 0, heavy: 0, every8: 0, stompWave: 0, jumpWave: 0, lastShot: 0, lastStand: 0, thorns: 0, splash: 0, dodge: 0, breaker: 0, homing: 0, leech: 0, chain: 0, comboStrike: 0, sun5: 0, mark: 0, charm: 0, wave: 0, petrify: 0, stoneDmg: 0 };
    const addEff = (k, v) => { if (k in o) o[k] += v; };   // v73: 계열 강화(fw · fd)는 lineSources 한 표에서만 더한다(아래)
    for (const S of SLOTS) {
      const it = this.equipped(S.id, god.id); if (!it) continue;
      o[S.stat] += S.base[it.g] + this.slotBonus(S.id, god.id);
      for (const sk of this.itemSkills(it)) if (sk.on) { if (sk.e) for (const k in sk.e) addEff(k, sk.e[k]); else addEff(sk.k, sk.v); }
    }
    for (const T_ of TALENTS) { const l = s.talent[T_.id] || 0, e = T_.effect(l); for (const k in e) addEff(k, e[k]); }
    for (const k in god.p) addEff(k, god.p[k]);
    GOD_LV[god.id].slice(0, lv - 1).forEach(([, e]) => { for (const k in e) addEff(k, e[k]); });
    const acc = this.accountBonus(); o.atkPct += acc.atk; o.hpPct += acc.hp;
    const star = (1 + (lv - 1) * GOD_LV_BONUS) * (RANK_STAT[god.rank] || 1);   // v37 등급 배율
    if (o.heavy) { o.atkPct += .15; o.firePct += .15; }
    o.atk = Math.round(o.atk * (1 + o.atkPct) * star); o.hp = Math.round(o.hp * (1 + o.hpPct) * star);
    o.unarmed = !this.weaponOf(god.id);
    if (o.unarmed) o.atk = Math.round(o.atk * .6);
    o.power = Math.round(o.atk * 8 + o.hp * 1.2 + o.crit * 200);
    const lt = this.lineTotals(god.id); o.fw = lt.fw; o.fd = lt.fd;   // v73 계열 강화(전투력 숫자에는 넣지 않는다: 카드를 골라야 드는 값)
    o.god = god;
    return o;
  },
  power() { return this.stats().power; },
  /* 지금 낀 것보다 나으면 초록 화살표 */
  isBetter(it) { const w = GEAR[it.d].slot === 'weapon'; if (w && !this.godLv(it.god)) return false; const cur = this.equipped(GEAR[it.d].slot, w ? it.god : null); return !cur || it.g > cur.g; },
  anyUpgrade() { return SLOTS.some(S => this.canUpgrade(S.id)); },
  /* 일괄 장착: 칸마다 지금 낀 것보다 등급이 높은 것만 끼운다(초록 화살표와 같은 기준). 무기는 해금한 신마다 그 신의 전용 무기 중 가장 높은 것 */
  bestPlan() {
    const s = this.s, plan = [], num = u => +u.slice(1);
    const pick = (list, cur) => { const b = list.sort((a, c) => c.g - a.g || num(c.uid) - num(a.uid))[0]; return b && (!cur || b.g > cur.g) ? b : null; };
    const free = slot => s.inv.filter(i => GEAR[i.d].slot === slot && !this.isEquipped(i.uid));
    for (const S of SLOTS) {
      if (S.id !== 'weapon') { const cur = this.equipped(S.id), b = pick(free(S.id), cur); if (b) plan.push({ slot: S.id, god: null, uid: b.uid, from: cur ? cur.g : -1, to: b.g }); continue; }
      for (const g of GODS) {
        if (!this.godLv(g.id) && g.id !== s.god) continue;
        const cur = this.equipped('weapon', g.id), b = pick(free('weapon').filter(i => i.god === g.id), cur);
        if (b) plan.push({ slot: 'weapon', god: g.id, uid: b.uid, from: cur ? cur.g : -1, to: b.g });
      }
    }
    return plan;
  },
  equipBest() { const p = this.bestPlan(); for (const x of p) this.equip(x.uid); return p; },
  /* 일괄 업그레이드(장비 칸 팝업): 이 칸 하나를 골드나 두루마리가 떨어질 때까지, 최대 레벨까지 올린다 */
  slotUpPlan(slot, god) {
    const s = this.s, from = this.levelOf(slot, god), cap = this.lvCap(slot); let l = from, gold = 0, scroll = 0, why = '';
    if (!this.equipped(slot, god)) return { from, to: from, gold, scroll, why: '장착 안 됨' };
    while (l < cap) { const c = this.costAt(l); if (s.gold - gold < c.gold) { why = '골드 부족'; break; } if (s.scrolls[slot] - scroll < c.scroll) { why = '두루마리 부족'; break; } gold += c.gold; scroll += c.scroll; l++; }
    if (l >= cap) why = '최대 레벨';
    return { from, to: l, gold, scroll, why };
  },
  upgradeMax(slot, god) { const p = this.slotUpPlan(slot, god); let n = 0; for (let i = p.from; i < p.to; i++) if (this.upgrade(slot, god)) n++; return { ...p, n }; },
  /* 분해: 장비를 그 부위 강화 두루마리와 골드로 바꾼다(고급 1장 · 희귀 3장 · 에픽 9장, 골드는 장당 20). 무기·신화·착용 중인 장비는 분해하지 않는다 */
  salvageGain(it) { const k = [1, 2, 4, 10][it.g] || 0; return { slot: GEAR[it.d].slot, scroll: k, gold: 20 * k }; },   // v36 일반 1 · 고급 2 · 희귀 4 · 에픽 10장
  canSalvage(it) { return !!it && it.g <= 3 && GEAR[it.d].slot !== 'weapon' && !this.isEquipped(it.uid); },   // 전설 이상은 분해하지 않는다
  salvage(uids) {
    const s = this.s, out = { n: 0, gold: 0, scrolls: {} };
    for (const u of uids) {
      const it = this.item(u); if (!this.canSalvage(it)) continue;
      const g = this.salvageGain(it); s.inv = s.inv.filter(o => o.uid !== u); s.scrolls[g.slot] += g.scroll; s.gold += g.gold;
      out.n++; out.gold += g.gold; out.scrolls[g.slot] = (out.scrolls[g.slot] || 0) + g.scroll;
    }
    if (out.n) this.save(); return out;
  },
  /* 일괄 분해 대상: 고른 등급만. 지금 낀 것보다 나은 장비(초록 화살표)와 바로 합성할 수 있는 3개 묶음은 남긴다 */
  salvageList(grades) {
    const groups = {};
    for (const i of this.s.inv) if (this.canSalvage(i) && grades.includes(i.g) && !this.isBetter(i)) (groups[i.d + ':' + i.g] = groups[i.d + ':' + i.g] || []).push(i);
    return Object.values(groups).flatMap(g => g.slice(Math.floor(g.length / 3) * 3));
  },
  /* 합성(v36, 궁수의 전설 2 사다리를 줄인 것). 무기는 늘 같은 신의 무기끼리
     일반 → 고급 → 희귀 → 에픽: 같은 장비 2개 / 에픽 → 전설: 같은 부위 에픽 2개 / 전설 → 신화: 같은 부위 전설 1개
     무기만: 신화 → S: 같은 신 무기 신화 1개 / S → SS: 같은 신 무기 신화 2개 */
  topGrade(it) { return GEAR[it.d].slot === 'weapon' ? GRADE_SS : MYTH; },
  mergeNeed(it) {
    if (!it || it.g >= this.topGrade(it)) return null;
    if (it.g <= 2) return { n: 2, same: true, matG: it.g };
    if (it.g === 3) return { n: 2, same: false, matG: 3 };
    if (it.g === 4) return { n: 1, same: false, matG: 4, stone: ABYSS.need[4] };   // v46 전설부터는 심연석도 든다
    return { n: it.g === GRADE_S ? 2 : 1, same: false, matG: MYTH, stone: ABYSS.need[it.g] };
  },
  mergeMats(it) {
    const need = this.mergeNeed(it); if (!need) return [];
    const slot = GEAR[it.d].slot;
    return this.s.inv.filter(o => o.uid !== it.uid && !this.isEquipped(o.uid) && o.g === need.matG && (need.same ? o.d === it.d : GEAR[o.d].slot === slot) && (slot !== 'weapon' || o.god === it.god));
  },
  merge(uid, matUids) {
    const it = this.item(uid), need = this.mergeNeed(it); if (!need) return null;
    const mats = matUids.map(u => this.item(u)).filter(Boolean);
    if (mats.length !== need.n || mats.some(m => !this.mergeMats(it).includes(m))) return null;
    if (need.stone) { if ((this.s.abyss || 0) < need.stone) return null; this.s.abyss -= need.stone; }
    this.s.inv = this.s.inv.filter(o => !matUids.includes(o.uid));
    it.g++; it.isNew = true; this.save(); return it;
  },
  /* 일괄 합성: 낮은 등급부터 3개씩 묶는다. 착용 중인 장비는 재료로 쓰지 않는다 */
  mergeAll() {
    const results = []; let guard = 0, done = true;
    while (done && guard++ < 200) {
      done = false;
      for (const it of this.s.inv.slice().sort((a, b) => a.g - b.g)) {
        if (it.g >= 3) continue;   // v36 일괄 합성은 에픽까지(같은 장비 3개 묶음). 전설 이상은 재료를 직접 고른다
        const m = this.mergeMats(it);
        if (m.length >= 2) { const r = this.merge(it.uid, m.slice(0, 2).map(o => o.uid)); if (r) { results.push(r); done = true; break; } }
      }
    }
    return results;
  },
  addItem(d, g, god) { const s = this.s, it = { uid: 'u' + (s.nextUid++), d, g, isNew: true }; if (GEAR[d].slot === 'weapon') it.god = god || s.god; s.inv.push(it); return it; },
  chestOdds(id) { const C = CHESTS.find(c => c.id === id); return C ? Object.entries(C.rate).map(([tier, probability]) => ({ tier: +tier, probability })) : []; },
  rollGrade(C, forceEpic) {
    if (forceEpic) return 3;
    const e = Object.entries(C.rate).map(([g, p]) => [+g, p]); let r = Math.random();
    for (const [g, p] of e) { if (r < p) return g; r -= p; } return e[0][0];
  },
  /* 뽑기. 돌려주는 값 = 얻은 것 목록. 비용을 못 내면 null */
  pull(chestId, count, free) {
    const s = this.s, C = CHESTS.find(c => c.id === chestId); if (!C) return null;
    if (!free) { const price = count >= 10 ? C.ten : C.one; if (s[C.cur] < price) return null; s[C.cur] -= price; }
    else s.chest[chestId].freeAt = Date.now() + C.free * 1000;
    const out = [], st = s.chest[chestId], keys = Object.keys(GEAR).filter(k => C.slots.includes(GEAR[k].slot)), feat = this.featuredGod();
    for (let i = 0; i < count; i++) {
      let force = false;
      if (C.pity) { st.pity = (st.pity || 0) + 1; if (st.pity >= C.pity) force = true; }
      const g = this.rollGrade(C, force); if (g >= 3) st.pity = 0;
      const d = keys[Math.floor(Math.random() * keys.length)], wgod = GEAR[d].slot !== 'weapon' ? null : C.featured && Math.random() < C.featured ? feat : this.rollWeaponGod();
      out.push({ type: 'item', item: this.addItem(d, g, wgod) });
      if (C.shard[0] && Math.random() < C.shard[0]) {
        const pool = GODS.filter(x => x.id !== 'hermes'), pick = C.featured ? GOD_BY[feat] : pool[Math.floor(Math.random() * pool.length)];
        // 전설 조각은 더 귀하다
        const amt = pick.rank === '전설' ? Math.ceil(C.shard[1] * .5) : C.shard[1];
        this.addShard(pick.id, amt); out.push({ type: 'shard', god: pick.id, n: amt });
      }
      if (C.scroll[0] && Math.random() < C.scroll[0]) {
        const sl = GEAR[d].slot, n = C.scroll[1] + Math.floor(Math.random() * (C.scroll[2] - C.scroll[1] + 1));
        s.scrolls[sl] += n; out.push({ type: 'scroll', slot: sl, n });
      }
    }
    this.begAdd({ chest: out.length });   // v80 N13 새싹 임무
    this.save(); return out;
  },
  /* 환채석 상자의 이번 회차 신: FEATURE_DAYS일마다 순서대로 바뀐다. left = 남은 밀리초 */
  featuredGod(now = Date.now()) { const per = FEATURE_DAYS * 864e5; return GODS[Math.floor(now / per) % GODS.length].id; },
  featuredLeft(now = Date.now()) { const per = FEATURE_DAYS * 864e5; return per - now % per; },
  /* 신의 소환 */
  pullGod(count, free) {
    const s = this.s, C = GOD_CHEST, st = s.chest.god = s.chest.god || { freeAt: 0, pity: 0 };
    if (free) { if ((st.freeAt || 0) > Date.now()) return null; st.freeAt = Date.now() + C.free * 1000; }
    else { const price = count >= 10 ? C.ten : C.one; if (s.gem < price) return null; s.gem -= price; }
    const out = [];
    for (let i = 0; i < count; i++) {
      st.pity = (st.pity || 0) + 1;
      let rank = '전설'; const x = Math.random();
      if (st.pity < C.pity) rank = x < C.rate['희귀'] ? '희귀' : x < C.rate['희귀'] + C.rate['영웅'] ? '영웅' : '전설';
      if (rank === '전설') st.pity = 0;
      const pool = GODS.filter(g => g.rank === rank), pick = pool[Math.floor(Math.random() * pool.length)], n = C.shard[rank];
      this.addShard(pick.id, n); out.push({ type: 'shard', god: pick.id, n });
    }
    this.save(); return out;
  },
  addShard(id, n) { const s = this.s, g = s.gods[id] = s.gods[id] || { own: false, level: 1, shard: 0 }; g.shard += n; },
  godInfo(id) { return this.s.gods[id] || { own: false, level: 1, shard: 0 }; },
  godLv(id) { const g = this.godInfo(id); return g.own ? (g.level || 1) : 0; },
  /* ───── v76 신 숙련(묶음 3). 저장 = s.gods[id].mp(점수) · mc(그 신으로 처음 깬 챕터 비트) · sub(고른 부 계열). 단계는 표로 계산 ───── */
  masteryAt(lv) { let n = 0; for (let i = 0; i < Math.min(lv - 1, MASTERY_NEED.length); i++) n += MASTERY_NEED[i]; return n; },   // 단계 lv까지 필요한 누적 점수(lv 1 = 0)
  /* 점수 → { lv, pts, cur(이 단계에서 모은 점수), need(다음 단계까지 필요, 끝이면 별 간격), star(숙련 별 수), max(20 도달) } */
  masteryOf(pts) {
    pts = Math.max(0, Math.floor(pts || 0)); let lv = 1, base = 0;
    while (lv - 1 < MASTERY_NEED.length && pts >= base + MASTERY_NEED[lv - 1]) { base += MASTERY_NEED[lv - 1]; lv++; }
    const max = lv - 1 >= MASTERY_NEED.length, over = pts - base, star = max ? Math.floor(over / MASTERY_STAR) : 0;
    return { lv, pts, cur: max ? over % MASTERY_STAR : over, need: max ? MASTERY_STAR : MASTERY_NEED[lv - 1], star, max };
  },
  mastery(id) { return this.masteryOf(this.godInfo(id).mp || 0); },
  /* v86(2026-12-21 오너 답): 숙련(v76)이 생기기 전에 쌓은 기록으로 숙련 점수를 한 번 채워 준다(s.mpFill 없을 때 한 번).
     신별 기록이 저장에 없으므로 지금 출전한 신이 받는다. 깬 챕터마다 '그 챕터를 처음 깬 판' 점수(9판 통과 + 보스 + 첫 클리어, 어려움 ×1.5)를 주고 그 챕터 첫 클리어 표시(mc)를 켠다
     = 나중에 같은 챕터를 깨도 두 번 받지 않는다. 숙련 점수가 하나도 없는 저장(= 숙련 전에 놀던 저장)이면 그 밖의 보스 처치 · 신성 폭주(판당 5번까지)도 더한다 */
  masteryFill() {
    const s = this.s; if (s.mpFill) return 0; s.mpFill = 1;
    const id = s.god, g = s.gods[id]; if (!g || !g.own) return 0;
    const P = MASTERY_PTS, none = Object.values(s.gods).every(x => !x.mp && !x.mc); let pts = 0, n = 0;
    for (let c = 0; c < CHAPTERS; c++) if (s.cleared[c]) { n++; if (!((g.mc || 0) & (1 << c))) { pts += Math.round((STAGES * P.stage + P.boss + P.firstClear) * (isHard(c) ? P.hardMul : 1)); g.mc = (g.mc || 0) | (1 << c); } }
    if (none) { const t = s.total || {}; pts += Math.max(0, (t.bosses || 0) - n) * P.boss + Math.min(t.highN || 0, (t.runs || 0) * P.highMax) * P.high; }
    g.mp = (g.mp || 0) + pts; this.save(); return pts;
  },
  masteryReset() { const s = this.s; for (const g of Object.values(s.gods)) { delete g.mp; delete g.mc; delete g.sub; } s.mpFill = 1; this.save(); },   // v86 디버그: 숙련을 처음부터(채우기도 다시 안 함)

  /* 숙련 11 부 계열 고르기(언제든 바꿀 수 있음). 그 신의 후보 두 개 중 하나만 */
  masterySubLv() { const T = MASTERY_TRACK.find(x => x.kind === 'subPick'); return T ? T.lv : 99; },
  setSub(id, k) { const g = this.s.gods[id], M = GOD_MASTERY[id]; if (!g || !g.own || !M || !M.sub.includes(k) || this.mastery(id).lv < this.masterySubLv()) return false; g.sub = k; this.save(); return true; },
  masteryMaxLv() { return MASTERY_NEED.length + 1; },
  /* 단계 lv까지 켜진 보상 줄 / 이 신의 보상 글(화면 · 결과 · 시험이 같은 글을 쓴다) */
  masteryOn(id, kind) { const lv = this.mastery(id).lv; return MASTERY_TRACK.filter(T => T.lv <= lv && (!kind || T.kind === kind)); },
  masterySum(id, kind) { return this.masteryOn(id, kind).reduce((a, T) => a + (T.v || 0), 0); },
  masteryTitle(id) { const M = GOD_MASTERY[id], on = this.masteryOn(id); if (!M) return ''; if (on.some(T => T.kind === 'name')) return M.name; const t = on.filter(T => T.kind === 'title').pop(); return t ? M.titles[t.i] : ''; },
  masteryFrame(id) { const f = this.masteryOn(id, 'frame').pop(); return f ? f.v : 0; },
  /* v87-night M-26: 로비 프로필 초상이 새 테두리로 한 번 톡 — 이번에 처음 보는 단계면 true를 돌려주고 본 것으로 적는다(저장 gods[id].mfs, 없던 칸이라 예전 저장도 안전) */
  masteryFrameSeen(id) { const g = this.s.gods[id], f = this.masteryFrame(id); if (!g || !f || (g.mfs || 0) >= f) return false; g.mfs = f; this.save(); return true; },
  masteryText(id, T) {
    const M = GOD_MASTERY[id] || {}, L = LINES[GOD_LINE[id]], pc = x => Math.round(x * 100), sub = this.godInfo(id).sub, SL = sub && LINES[sub];
    const lt = e => Meta.lineText(GOD_LINE[id], e);
    switch (T.kind) {
      case 'mainW': return lt({ w: T.v });
      case 'mainD': return L.dmg ? lt({ d: T.v }) : lt({ d: T.v });
      case 'title': return `칭호 '${(M.titles || [])[T.i] || ''}'`;
      case 'sig': return '비기 카드';
      case 'sig2': return '비기 카드 전설 칸';
      case 'frame': return `초상 테두리(${MASTERY_FRAME[T.v]})`;
      case 'reroll': return `카드 다시 고르기 +${T.v}(판마다)`;
      case 'startCard': return `시작 카드: 첫 선물을 판 시작에 미리(${L.name} 계열 일반 · 희귀)`;
      case 'subPick': return `부 계열 고르기(${(M.sub || []).map(k => LINES[k].name).join(' / ')}) · 고른 쪽 더 잘 나옴 +${pc(T.v)}%`;
      case 'subW': return `부 계열${SL ? `(${SL.name})` : ''} 더 잘 나옴 +${pc(T.v)}%`;
      case 'subD': return `부 계열${SL ? `(${SL.name})` : ''} ${SL && !SL.dmg ? `더 잘 나옴 +${pc(T.v * LINE_K.noDmgW)}%` : `피해 +${pc(T.v)}%`}`;
      case 'name': return `신의 이름 '${M.name || ''}'`;
    }
    return '';
  },
  /* 한 판의 숙련 점수(무작위 없음). r = finishRun의 r, cleared = 통과한 판 수. 그 신으로 처음 깬 챕터면 firstClear */
  masteryGain(r, cleared, godId) {
    const P = MASTERY_PTS, g = this.godInfo(godId || this.s.god), bit = 1 << (r.chapter || 0), first = r.bosses > 0 && !((g.mc || 0) & bit);
    const raw = Math.min(STAGES, cleared || 0) * P.stage + (r.bosses || 0) * P.boss + Math.min(P.highMax, r.high || 0) * P.high + (first ? P.firstClear : 0);
    return { pts: Math.round(raw * (isHard(r.chapter || 0) ? P.hardMul : 1)), first };
  },
  /* 지금 출전한 신에 점수를 더한다(정산 때 한 번). 결과 화면 막대용 전/후를 돌려준다 */
  masteryAdd(r, cleared) {
    const id = this.s.god, g = this.s.gods[id]; if (!g || !g.own) return null;
    const b = this.masteryOf(g.mp || 0), G = this.masteryGain(r, cleared, id);
    g.mp = (g.mp || 0) + G.pts; if (G.first) g.mc = (g.mc || 0) | (1 << (r.chapter || 0));
    const a = this.masteryOf(g.mp), ups = MASTERY_TRACK.filter(T => T.lv > b.lv && T.lv <= a.lv);
    return { god: id, gain: G.pts, first: G.first, before: b, after: a, ups, starUp: a.star - b.star };
  },
  /* 해금 또는 레벨 업에 드는 조각. 최대 레벨이면 null */
  godCost(id) { const l = this.godLv(id); return l === 0 ? GOD_UNLOCK : l < GOD_LV_MAX ? GOD_LV_COST[GOD_BY[id].rank][l - 1] : null; },
  godReady() { return GODS.some(g => { const c = this.godCost(g.id); return c !== null && this.godInfo(g.id).shard >= c; }); },
  godUp(id) {
    const g = this.s.gods[id] = this.godInfo(id), c = this.godCost(id);
    if (c === null || g.shard < c) return false;
    g.shard -= c; if (!g.own) { g.own = true; g.level = 1; this.grantWeapon(id); } else g.level = (g.level || 1) + 1;
    this.save(); return true;
  },
  /* v38 캐릭터 얻기(뽑기 없음): 보석 구매값은 가진 조각만큼 깎인다. 조각이 50개면 예전처럼 조각으로 해금(godUp) */
  godPrice(id) { const G = GOD_GET[id]; if (!G || !G.gem || this.godLv(id)) return null; return Math.max(0, Math.ceil(G.gem * (1 - Math.min(1, this.godInfo(id).shard / GOD_UNLOCK)) / 10) * 10); },
  buyGod(id) { const s = this.s, pr = this.godPrice(id); if (pr === null || s.gem < pr) return false; const g = s.gods[id] = this.godInfo(id); s.gem -= pr; g.shard = 0; g.own = true; g.level = 1; this.grantWeapon(id); this.save(); return true; },
  giveGod(id) { const g = this.s.gods[id] = this.godInfo(id); if (g.own) { g.shard += 20; return false; } g.own = true; g.level = 1; this.grantWeapon(id); return true; },
  shardDay() { const s = this.s, day = new Date().toISOString().slice(0, 10); if (!s.shop || s.shop.day !== day) s.shop = { day, n: {} }; return s.shop; },
  shardLeft(id) { return SHARD_SHOP.daily - (this.shardDay().n[id] || 0); },
  buyShards(id) { const s = this.s, G = GOD_BY[id]; if (!this.godLv(id) || this.godCost(id) === null || this.shardLeft(id) <= 0) return false; const pr = SHARD_SHOP.price[G.rank]; if (s.gem < pr) return false; s.gem -= pr; const d = this.shardDay(); d.n[id] = (d.n[id] || 0) + 1; this.addShard(id, SHARD_SHOP.n); this.save(); return true; },
  goldLeft() { return GOLD_SHOP.daily - (this.shardDay().gold || 0); },
  hardN() { return this.s.cleared.slice(6).filter(Boolean).length; },   // v111 어려움에서 깬 수만(예전엔 보통 챕터까지 세어 챕터 1만 깨도 1/9로 찼다)
  buyGold() { const s = this.s, d = this.shardDay(); if (this.goldLeft() <= 0 || s.gem < GOLD_SHOP.gem) return 0; const n = GOLD_SHOP.gold(this.clearedN()); s.gem -= GOLD_SHOP.gem; s.gold += n; d.gold = (d.gold || 0) + 1; this.save(); return n; },
  ftueReward() { const s = this.s, R = FTUE.reward; s.gold += R.gold; s.gem += R.gem; for (const S of SLOTS) s.scrolls[S.id] += R.scroll; this.save(); },
  selectGod(id) { const s = this.s; if (!this.godInfo(id).own) return; s.weapons[s.god] = s.equip.weapon; s.weaponLv[s.god] = s.slotLv.weapon; s.god = id; s.equip.weapon = s.weapons[id] || null; s.slotLv.weapon = s.weaponLv[id] || 1; this.save(); },
  /* v59 알림 점: 지금 무료로 열 수 있는 상자가 있나 / 가진 골드로 올릴 수 있는 재능이 있나 */
  freeChestReady() { const now = Date.now(); return CHESTS.some(C => C.free && ((this.s.chest[C.id] || {}).freeAt || 0) <= now); },
  talentReady() { return TALENTS.some(T => { const l = this.s.talent[T.id] || 0; return l < T.max && this.s.gold >= T.cost(l); }); },
  talentUp(id) {
    const T_ = TALENTS.find(t => t.id === id), l = this.s.talent[id] || 0;
    if (l >= T_.max) return false; const c = T_.cost(l); if (this.s.gold < c) return false;
    this.s.gold -= c; this.s.talent[id] = l + 1; this.begAdd({ talent: 1 }); this.save(); return true;
  },
  /* 임무 */
  quests() {
    const q = this.s.quest, t = this.s.total;
    return [
      // v34.2(사용자): 하루 임무를 살짝 어렵게(1판 → 2판, 100 → 150마리), 콤보 임무는 '신성 폭주 횟수'로. 보상은 그대로
      { id: 'd_run', daily: true, name: '오늘 2판 통과', cur: q.runs, need: 2, gem: 15, gold: 200 },
      { id: 'd_kill', daily: true, name: '오늘 괴물 150마리 처치', cur: q.kills, need: 150, gem: 25, gold: 300 },
      { id: 'd_boss', daily: true, name: '오늘 보스 1체 처치', cur: q.bosses, need: 1, gem: 35, gold: 400 },
      { id: 'd_high', daily: true, name: '도전 한 번에 신성 폭주 2번', cur: q.high || 0, need: 2, gem: 25, gold: 300 },
      { id: 'a_w3', name: '챕터 1 클리어', cur: this.clearedN(), need: 1, gem: 100, gold: 500 },
      { id: 'a_w6', name: '챕터 3 클리어', cur: this.clearedN(), need: 3, gem: 200, gold: 1000 },
      { id: 'a_w9', name: '챕터 6 클리어', cur: this.clearedN(), need: 6, gem: 300, gold: 2000 },
      { id: 'a_w15', name: '어려움 3 클리어', cur: this.hardN(), need: 3, gem: 600, gold: 4000 },
      { id: 'a_w36', name: '어려움 6 클리어', cur: this.hardN(), need: 6, gem: 1000, gold: 8000 },
      { id: 'a_k1000', name: '누적 1000마리 처치', cur: t.kills, need: 1000, gem: 200, gold: 1500 },
      { id: 'a_h3', name: '도전 한 번에 신성 폭주 3번', cur: t.bestHigh || 0, need: 3, gem: 150, gold: 1000 },
      { id: 'a_h6', name: '도전 한 번에 신성 폭주 6번', cur: t.bestHigh || 0, need: 6, gem: 300, gold: 2500 },
      { id: 'a_hn20', name: '신성 폭주 누적 20번', cur: t.highN || 0, need: 20, gem: 200, gold: 1500 },
      { id: 'a_hn100', name: '신성 폭주 누적 100번', cur: t.highN || 0, need: 100, gem: 500, gold: 4000 },
    ];
  },
  questClaimed(q) { return q.daily ? !!this.s.quest.claimed[q.id] : !!this.s.total.claimed[q.id]; },
  questClaim(id) {
    const q = this.quests().find(x => x.id === id); if (!q || q.cur < q.need || this.questClaimed(q)) return false;
    (q.daily ? this.s.quest : this.s.total).claimed[id] = true; this.s.gem += q.gem; this.s.gold += q.gold; this.save(); return true;
  },
  questBadge() { return this.quests().some(q => q.cur >= q.need && !this.questClaimed(q)) || (this.qsOpen('attend') && this.attendReady()) || (this.qsOpen('week') && this.weekBadge()) || (this.qsOpen('mail') && this.mailBadge()) || (this.qsOpen('begin') && this.begBadge()); },   /* v86 N25 아직 안 보이는 칸은 점도 안 켬 */
  /* v70 N05 주간 임무: s.week = { id(주 번호), days, lastDay, stages, kills, bosses, high, claimed }. 월요일에 새로 센다 */
  weekTick(now = Date.now()) {
    const s = this.s, d = Math.floor(now / 864e5), id = Math.floor((d + 3) / 7);
    if (!s.week || s.week.id !== id) s.week = { id, days: 0, lastDay: 0, stages: 0, kills: 0, bosses: 0, high: 0, claimed: {} };
    if (s.week.lastDay !== d) { s.week.lastDay = d; s.week.days++; }
  },
  weekly() { this.weekTick(); const w = this.s.week; return WEEKLY.map(q => ({ ...q, cur: w[q.key] || 0 })); },
  weekClaim(id) { const q = this.weekly().find(x => x.id === id), w = this.s.week; if (!q || q.cur < q.need || w.claimed[id]) return false; w.claimed[id] = true; this.s.gem += q.gem; this.s.gold += q.gold; this.save(); return true; },
  weekBadge() { return this.weekly().some(q => q.cur >= q.need && !this.s.week.claimed[q.id]); },
  weekLeft(now = Date.now()) { const d = Math.floor(now / 864e5); return ((Math.floor((d + 3) / 7) + 1) * 7 - 3) * 864e5 - now; },
  /* 출석: s.att = { n: 지금까지 받은 날 수, day: 마지막으로 받은 날(1970년부터 센 날) }. 시계를 뒤로 돌려도 다시 받지 못한다 */
  attendState(now = Date.now()) { const a = this.s.att || { n: 0, day: 0 }, d = Math.floor(now / 864e5), can = d > a.day, pos = a.n % ATTEND.length, full = !can && a.n > 0 && pos === 0; return { can, got: full ? ATTEND.length : pos, next: pos, n: a.n }; },
  attendReady() { return this.attendState().can; },
  giveReward(rw) {
    const s = this.s, out = { gold: rw.gold || 0, gem: rw.gem || 0, scrolls: {}, item: null }; s.gold += out.gold; s.gem += out.gem;
    for (let i = 0; i < (rw.scroll || 0); i++) { const sl = SLOTS[Math.floor(Math.random() * SLOTS.length)].id; out.scrolls[sl] = (out.scrolls[sl] || 0) + 1; s.scrolls[sl]++; }
    if (rw.gear !== undefined) { const keys = Object.keys(GEAR), d = keys[Math.floor(Math.random() * keys.length)]; out.item = this.addItem(d, rw.gear, GEAR[d].slot === 'weapon' ? this.rollWeaponGod() : null); }
    return out;
  },
  attendClaim(now = Date.now()) { const st = this.attendState(now); if (!st.can) return null; const r = this.giveReward(ATTEND[st.next]); this.s.att = { n: st.n + 1, day: Math.floor(now / 864e5) }; this.save(); return r; },
  /* 우편함: s.mail = 받은(읽은) 우편 id 목록 */
  mails() { const got = this.s.mail || {}; return MAILS.map(m => ({ ...m, got: !!got[m.id] })); },
  mailClaim(id) { const m = this.mails().find(x => x.id === id); if (!m || m.got) return null; const r = m.rw ? this.giveReward(m.rw) : {}; this.s.mail = { ...(this.s.mail || {}), [id]: 1 }; this.save(); return r; },
  mailBadge() { return this.mails().some(m => !m.got); },
  /* v80 N13 초보자 7일 임무 '새싹'(흐름서 M-22, 숫자 data.js BEGIN). s.beg = { start: 시작한 날, d: 마지막으로 센 날, days: 접속한 날 수, stages · chest · up · boss · talent · high · kills: 시작 뒤 센 값, got: { '날-번호': 1 }, ms: { 이정표 번호: 1 } }.
     s.beg가 없으면 꺼짐(예전 저장 · 자동 시험 계정). 이정표 3개를 다 받으면 끝(임무 탭의 [새싹] 칸이 사라짐). 날짜는 출석과 같은 기준, 시계를 되돌려도 센 날은 줄지 않는다 */
  begStart(now = Date.now()) { this.s.beg = { start: Math.floor(now / 864e5), d: 0, days: 0, got: {}, ms: {} }; this.begTick(now); this.save(); },
  begOn() { const b = this.s.beg; return !!b && !BEGIN.ms.every((_, i) => b.ms && b.ms[i]); },
  begTick(now = Date.now()) { const b = this.s.beg, d = Math.floor(now / 864e5); if (b && d > (b.d || 0)) { b.d = d; b.days = (b.days || 0) + 1; } },
  begAdd(o) { const b = this.s.beg; if (!b || !this.begOn()) return; for (const k in o) b[k] = (b[k] || 0) + (o[k] || 0); },
  begOpen(now = Date.now()) { const b = this.s.beg; return b ? Math.max(1, Math.min(BEGIN.days.length, Math.floor(now / 864e5) - b.start + 1)) : 0; },   // 지금 열린 날 수(1~7)
  begCur(key) { return key === 'clear' ? this.clearedN() : (this.s.beg[key] || 0); },
  begList(now = Date.now()) {
    this.begTick(now); const b = this.s.beg, open = this.begOpen(now);
    return BEGIN.days.map((L, d) => L.map((q, i) => { const id = d + '-' + i, c = this.begCur(q.key); return { ...q, id, day: d, open: d < open, cur: Math.min(c, q.need), done: c >= q.need, got: !!b.got[id] }; }));
  },
  begGotN() { return Object.keys((this.s.beg || {}).got || {}).length; },
  begClaim(id, now = Date.now()) { const q = this.begList(now).flat().find(x => x.id === id); if (!q || !q.open || !q.done || q.got) return null; this.s.beg.got[id] = 1; const r = this.giveReward(q.rw); this.save(); return r; },
  begMsReady(i) { const b = this.s.beg, M = BEGIN.ms[i]; return !!b && !!M && !b.ms[i] && this.begGotN() >= M.n; },
  begMsClaim(i) { if (!this.begMsReady(i)) return null; this.s.beg.ms[i] = 1; const r = this.giveReward(BEGIN.ms[i].rw); this.save(); return r; },
  begBadge(now = Date.now()) { if (!this.begOn()) return false; return this.begList(now).flat().some(q => q.open && q.done && !q.got) || BEGIN.ms.some((_, i) => this.begMsReady(i)); },
  /* 판 시작·끝 */
  canStart() { return this.s.energy >= 5 && !!this.weaponOf(this.s.god); },
  spendEnergy() { const s = this.s; if (s.energy >= 30) s.energyAt = Date.now(); s.energy -= 5; this.save(); },
  /* 판 결과 반영. r = {wave, kills, bosses, combo, chapter} */
  /* 정산 없이 보상 크기만 계산한다. 무작위 없음. startWave가 없으면 그 챕터의 첫 웨이브로 본다 */
  runReward(r) {
    const c = r.chapter || 0, start = r.startWave !== undefined ? r.startWave : 1 + c * STAGES, cleared = Math.max(0, r.wave - start), progress = cleared * 6 / STAGES, R_ = REWARD;
    // v46 어려움 보상 = 같은 섬 보통(골드는 줄이기 전 값)의 HARDM 배수. 그래서 판 번호를 보통 섬의 것으로 바꿔 계산한다
    const hard = isHard(c), n = c % BIOMES.length, back = hard ? BIOMES.length * STAGES : 0, mul = hard ? HARDM.gold : R_.normalGold;
    let gold = r.kills * R_.killGold, left = r.bosses;
    for (let w = start; w < r.wave; w++) gold += R_.waveGold(w - back);
    for (let w = start; left > 0; w++) if (isBossWave(w)) { gold += R_.bossGold(w - back); left--; }
    gold *= mul;
    const nScroll = Math.min(R_.scrollMax * (hard ? HARDM.scroll : 1), Math.round((progress * R_.scrollPerWave + r.bosses * R_.scrollPerBoss) * (1 + R_.scrollChapter * n) * (hard ? HARDM.scroll : 1)));
    const nGear = Math.min(R_.gearMax, Math.floor(progress / R_.gearEveryWaves) + r.bosses);
    const abyss = hard ? Math.floor(progress * ABYSS.wave) + r.bosses * (ABYSS.boss + n) : 0;   // 심연석: 어려움에서만
    return { cleared, gold, nScroll, nGear, gem: r.bosses * R_.gemPerBoss * (hard ? HARDM.gem : 1), abyss };
  },
  /* v117 막힌 판 돕기: 저장 s.fail = { '챕터-판': 진 횟수 }. 그 판을 깰 때까지 쌓이고(그 사이 앞 판에서 져도 안 지워짐) 깨면 지운다. 예전 저장에는 없다 = 0번 */
  failN(w) { const f = this.s.fail; return (f && f[chapterOf(w) + '-' + stageOf(w)]) || 0; },
  failSet(w, n) { const f = this.s.fail = this.s.fail || {}, k = chapterOf(w) + '-' + stageOf(w); if (n > 0) f[k] = Math.min(99, n); else delete f[k]; this.save(); },
  helpOn(w) { return !isHard(chapterOf(w)) && this.failN(w) >= HELP.from; },
  settle(r) {
    const s = this.s, st = this.stats(), q = s.quest, t = s.total, R = this.runReward(r), done = R.cleared > 0 || r.bosses > 0;
    const first = r.bosses > 0 && !s.cleared[r.chapter];
    const gold = Math.round(R.gold * (1 + st.goldPct));
    const hard = isHard(r.chapter), gem = R.gem + (first ? REWARD.gemFirstClear * (hard ? HARDM.gemFirst : 1) : 0), scrolls = {}, drops = [];
    const abyss = R.abyss + (first && hard ? ABYSS.first : 0); s.abyss = (s.abyss || 0) + abyss;
    s.gold += gold; s.gem += gem;
    const nScroll = R.nScroll;
    for (let i = 0; i < nScroll; i++) { const sl = SLOTS[Math.floor(Math.random() * 6)].id; scrolls[sl] = (scrolls[sl] || 0) + 1; s.scrolls[sl]++; }
    // 웨이브마다 장비를 조금씩 떨어뜨린다. 보스를 잡으면 더 좋은 등급
    const keys = Object.keys(GEAR), nGear = R.nGear;
    for (let i = 0; i < nGear; i++) { const g = Math.random() < REWARD.gearEpicBoss * r.bosses * (hard ? HARDM.epic : 1) ? 3 : Math.random() < (REWARD.gearRare + REWARD.gearRareBoss * r.bosses) * (hard ? HARDM.rare : 1) ? 2 : Math.random() < REWARD.gearFine ? 1 : 0; const d = keys[Math.floor(Math.random() * keys.length)]; drops.push(this.addItem(d, g, GEAR[d].slot === 'weapon' ? this.rollWeaponGod() : null)); }
    if (r.bosses) s.energy += ENERGY.clearBack;
    // 시작하자마자 포기한 판은 임무·기록에 넣지 않는다
    if (done) q.runs++;
    this.begAdd({ stages: R.cleared, kills: r.kills, boss: r.bosses, high: r.high || 0 });   // v80 N13 새싹 임무
    this.weekTick(); const wk = s.week; wk.stages += R.cleared; wk.kills += r.kills; wk.bosses += r.bosses; wk.high += r.high || 0;   // v70 N05 주간 임무
    q.kills += r.kills; q.bosses += r.bosses; q.combo = Math.max(q.combo, r.combo || 0); q.high = Math.max(q.high || 0, r.high || 0);
    t.runs++; t.kills += r.kills; t.bosses += r.bosses; if (done) t.bestWave = Math.max(t.bestWave, r.wave); t.bestCombo = Math.max(t.bestCombo, r.combo || 0); t.bestHigh = Math.max(t.bestHigh || 0, r.high || 0); t.highN = (t.highN || 0) + (r.high || 0);
    const mastery = this.masteryAdd(r, R.cleared);   // v76 신 숙련 점수(지금 출전한 신에만)
    const best0 = s.best[r.chapter] || 0;   // v51 결과 화면 '새 기록' 표시용(저장 구조는 그대로)
    if (done) s.best[r.chapter] = r.clear || r.bosses > 0 ? STAGES : Math.min(STAGES, Math.max(s.best[r.chapter] || 0, R.cleared));
    const stars = this.starSettle(r);   // v90 챕터 별(흐름서 M-16). s.cleared를 바꾸기 전에 불러 '이번에 새로 딴 별'을 가린다
    // 첫 보스를 잡으면 다음 챕터가 열린다
    if (r.bosses > 0) { s.cleared[r.chapter] = true; }
    // v38 챕터 첫 클리어 보상으로 주는 신(GOD_GET.chapter)
    let newGod = null; if (first) for (const id in GOD_GET) if (GOD_GET[id].chapter === r.chapter + 1 && this.giveGod(id)) newGod = id;
    if (newGod && s.unl && s.unl.on) s.unl.gods = [...(s.unl.gods || []), newGod];   // v70 N13 새 신 합류 장면을 로비에서 한 번(새 계정만)
    this.save();
    return { newBest: done && (s.best[r.chapter] || 0) > best0, gold, gem: gem + (stars ? stars.gem : 0), stars, scrolls, drops, cleared: R.cleared, first, newGod, abyss, mastery, firstGem: first ? REWARD.gemFirstClear * (hard ? HARDM.gemFirst : 1) : 0 };
  },
  /* ───── v90 챕터 별. 저장 s.stars[챕터] = 비트 3개(1 · 2 · 4). ★1은 s.cleared가 곧 답이라 예전 저장도 그대로 맞는다 ───── */
  starBits(c) { const s = this.s; return ((s.stars && s.stars[c]) || 0) & 6 | (s.cleared[c] ? 1 : 0); },
  starN(c) { const b = this.starBits(c); return (b & 1) + (b >> 1 & 1) + (b >> 2 & 1); },
  starSum(hard) { const N = BIOMES.length; let n = 0; for (let i = 0; i < N; i++) n += this.starN(i + (hard ? N : 0)); return n; },
  /* 챕터 c의 조건 셋: { name 짧은 이름, text 창에 쓰는 글, gem, ok(r) 도전 기록 → 됐나, cur(r) 화면에 쓸 '지금/목표' 글 } */
  starRules(c) {
    const h = isHard(c), i = c % BIOMES.length, T = STAR.third[i], n2 = STAR.hurt[i] + (h ? STAR.hardHurt : 0), mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, has = v => v !== undefined, gem = k => Math.round(STAR.gem[k] * (h ? STAR.hardMul : 1));
    const third = {
      time: { name: `${mm(T.n)} 안에`, text: `${T.n % 60 ? `${Math.floor(T.n / 60)}분 ${T.n % 60}초` : `${T.n / 60}분`} 안에 깨기`, ok: r => has(r.time) && r.time <= T.n, cur: r => mm(r.time) },
      high: { name: `신성 폭주 ${T.n}번`, text: `신성 폭주 ${T.n}번 켜고 깨기`, ok: r => (r.high || 0) >= T.n, cur: r => `${r.high || 0}번` },
      bossHurt: { name: T.n ? `보스전 ${T.n}번 이하` : '보스전 안 맞기', text: T.n ? `챕터 보스에게 ${T.n}번 이하로 맞고 깨기` : '챕터 보스에게 안 맞고 깨기', ok: r => has(r.bossHurt) && r.bossHurt <= T.n, cur: r => r.bossHurt ? `${r.bossHurt}번 맞음` : '안 맞음' },
    }[T.kind];
    return [
      { name: '클리어', text: '챕터 보스를 처치하고 깨기', gem: 0, ok: () => true, cur: () => '성공' },
      { name: `맞기 ${n2}번 이하`, text: `${n2}번 이하로 맞고 깨기`, gem: gem(1), ok: r => has(r.hurt) && r.hurt <= n2, cur: r => r.hurt ? `${r.hurt}번 맞음` : '안 맞음' },
      { ...third, gem: gem(2) },
    ];
  },
  /* 정산: 처음 판부터 시작해 보스까지 깬 도전만. 돌려주는 값 = 결과 화면용 { before, after, gem, rows:[{ name, cur, ok, had }] } */
  starSettle(r) {
    const s = this.s, c = r.chapter || 0, first = 1 + c * STAGES; if (!(r.bosses > 0) || r.hurt === undefined || (r.startWave !== undefined && r.startWave !== first)) return null;
    const before = this.starBits(c), rows = this.starRules(c).map((R, k) => ({ name: R.name, cur: R.cur(r), ok: R.ok(r), had: !!(before & 1 << k), gem: R.gem }));
    let after = before, gem = 0; rows.forEach((x, k) => { if (x.ok) { after |= 1 << k; if (!x.had) gem += x.gem; } });
    if (!Array.isArray(s.stars)) s.stars = Array(CHAPTERS).fill(0); s.stars[c] = after; s.gem += gem;
    return { before, after, gem, rows };
  },
  /* 별 상자: 난이도마다 별 3 · 6 · … · 18개. 저장 s.starBox = { '0-3': 1 }(0 보통 · 1 어려움) */
  starBoxes(hard) {
    const B = STAR.box, sum = this.starSum(hard), got = this.s.starBox || {}, k = hard ? STAR.hardMul : 1, out = [];
    for (let at = B.every; at <= BIOMES.length * 3; at += B.every) { const big = at % B.bigEvery === 0, rw = { ...(big ? B.big : B.rw) }; for (const x of ['gem', 'scroll']) if (rw[x]) rw[x] = Math.round(rw[x] * k); const g = !!got[(hard ? 1 : 0) + '-' + at]; out.push({ at, big, rw, got: g, ready: !g && sum >= at }); }
    return out;
  },
  starBoxReady(hard) { return this.starBoxes(hard).some(b => b.ready); },
  starBoxClaim(hard, at) { const b = this.starBoxes(hard).find(x => x.at === at); if (!b || !b.ready) return null; this.s.starBox = { ...(this.s.starBox || {}), [(hard ? 1 : 0) + '-' + at]: 1 }; const r = this.giveReward(b.rw); this.save(); return r; },
  clearedN() { let n = 0; while (n < CHAPTERS && this.s.cleared[n]) n++; return n; },
  // v43 보통은 앞 챕터를 깨면 열린다. 어려움 n은 보통 n+2(마지막은 보통 6)를 깨고, 앞 어려움도 깨야 열린다(예전 '차례로 12개'보다 일찍 열릴 뿐 닫히는 것은 없다)
  chapterOpen(i) { const c = this.s.cleared, N = BIOMES.length; if (i < N) return i === 0 || !!c[i - 1]; return i < CHAPTERS && !!c[hardNeed(i)]; },   // v49 어려움 n = 보통 n의 보스를 깨면 열린다(앞 어려움을 깰 필요 없음)
  // v69 N12 신전의 공물(방치 보상): s.idleAt = 마지막으로 받은(또는 처음 열린) 시각. 챕터 1을 깨야 열린다
  idleOpen() { return !!this.s.cleared[0]; },
  idleState(now = Date.now()) {
    const s = this.s; if (!this.idleOpen()) return null;
    if (!s.idleAt || s.idleAt > now) { s.idleAt = now; this.save(); }   // 처음 열림 · 기기 시계를 되돌린 경우는 지금부터 다시
    const cap = IDLE.capH * 3600e3, ms = Math.min(now - s.idleAt, cap), h = ms / 3600e3, c = this.clearedN();
    return { ms, h, full: ms >= cap, ready: ms >= IDLE.minMin * 60e3, gold: Math.floor(h * IDLE.goldH(c)), scroll: Math.floor(h / IDLE.scrollEveryH), perH: IDLE.goldH(c), cap };
  },
  idleClaim(now = Date.now()) {
    const st = this.idleState(now); if (!st || !st.ready) return null;
    const s = this.s, scrolls = {}; s.gold += st.gold;
    for (let i = 0; i < st.scroll; i++) { const sl = SLOTS[Math.floor(Math.random() * SLOTS.length)].id; scrolls[sl] = (scrolls[sl] || 0) + 1; s.scrolls[sl]++; }
    s.idleAt = now; this.save(); return Object.assign(st, { scrolls });
  },
  /* v69 N12 로비 '오늘 할 일': 오늘 남은 것(받을 임무 보상 · 남은 하루 임무 · 무료 상자 · 도전 횟수 · 공물). n = 지금 할 수 있는 것 수 */
  todayList(now = Date.now()) {
    const s = this.s, L = [], qs = this.quests(), daily = qs.filter(q => q.daily), claim = qs.filter(q => q.cur >= q.need && !this.questClaimed(q)).length, doneD = daily.filter(q => q.cur >= q.need).length;
    if (this.begOn() && this.qsOpen('begin')) { const bb = this.begBadge(now), all = this.begList(now).flat(), op = all.filter(q => q.open && !q.got); L.push({ id: 'begin', icon: 'nav_quest', name: '새싹 임무', act: bb, txt: bb ? '받을 보상이 있어요' : op.length ? `${this.begOpen(now)}일째 · 남은 임무 ${op.length}개` : '내일 새 임무가 열려요', go: 'begin', done: !bb && !op.length }); }   // v80 N13
    L.push({ id: 'quest', icon: 'nav_quest', name: '임무', act: claim > 0, txt: claim > 0 ? `받을 보상 ${claim}개` : doneD < daily.length ? `하루 임무 ${doneD} / ${daily.length}` : '오늘 하루 임무 끝!', go: 'quest', done: !claim && doneD >= daily.length });
    const at = this.attendState(now); if (this.qsOpen('attend')) L.push({ id: 'attend', icon: 'cur_gem', name: '출석', act: at.can, txt: at.can ? `${at.next + 1}일째 보상 받기` : `오늘 받음 · ${at.got} / ${ATTEND.length}일`, go: 'attend', done: !at.can });
    const free = CHESTS.filter(C => C.free), ready = free.filter(C => ((s.chest[C.id] || {}).freeAt || 0) <= now), nextAt = Math.min(...free.map(C => (s.chest[C.id] || {}).freeAt || 0));
    L.push({ id: 'chest', icon: 'chest_obsidian', name: '무료 상자', act: ready.length > 0, txt: ready.length ? `지금 열 수 있음 ${ready.length}개` : `다음 무료까지 ${fmtLeft(nextAt - now)}`, go: 'shop' });
    if (typeof modeOpen === 'function' && (modeOpen('seal') || modeOpen('eel'))) { const left = (modeOpen('seal') ? modeLeft('seal') : 0) + (modeOpen('eel') ? modeLeft('eel') : 0), boxes = (modeOpen('seal') ? modeWeekReady('seal') : 0) + (modeOpen('eel') ? modeWeekReady('eel') : 0); L.push({ id: 'modes', icon: 'ico_skull', name: '도전', act: left > 0 || boxes > 0, txt: boxes ? `받을 상자 ${boxes}개` : left ? `오늘 남은 횟수 ${left}번` : '오늘 횟수를 다 썼어요', go: 'modes', done: !left && !boxes }); }
    const ist = this.idleState(now); if (ist) L.push({ id: 'idle', icon: 'chest_open', name: '신전의 공물', act: ist.ready, txt: ist.full ? '가득 찼어요! 받으세요' : ist.ready ? `${fmtLeft(ist.ms)} 쌓임` : `조금만 기다리면 쌓여요`, go: 'idle' });
    return { list: L, n: L.filter(x => x.act).length };
  },
  // v69 N13 기능 열림: s.unl = { on: 1, talent: 1(열림 장면을 봄) … }. on이 없으면(예전 저장 · 시험 계정) 전부 열림
  /* v86 N25: 새 계정 첫 로비 줄이기. QS_STEP = 임무 탭 칸이 하나씩 열리는 순서(s.unl.qs = 지금까지 연 수). 예전 저장(unl 없음)은 전부 true */
  qsOpen(k) { const u = this.s.unl; if (!u || !u.on || k === 'quest') return true; const i = QS_STEP.indexOf(k); return i < 0 || i < (u.qs || 0); },
  qsStep() { const u = this.s.unl; if (!u || !u.on || !this.s.cleared[0] || (u.qs || 0) >= QS_STEP.length) return null; u.qs = (u.qs || 0) + 1; this.save(); return QS_STEP[u.qs - 1]; },
  early() { const u = this.s.unl; return !!(u && u.on && !this.s.cleared[0]); },   // 챕터 1을 깨기 전 새 계정 = 잠긴 기능 자리 숨김
  featOpen(id) { const u = this.s.unl, U = UNLOCK[id]; if (U && U.scene) return true; return !u || !u.on || !U || !!u[id] || !!this.s.cleared[U.need]; },
  featNew() { const u = this.s.unl; if (!u || !u.on) return null; if (u.gods && u.gods.length) return 'god'; return Object.keys(UNLOCK).find(k => !u[k] && this.s.cleared[UNLOCK[k].need]) || (this.hardNew() ? 'hard' : null); },   // v70 새 신 합류가 먼저(챕터 보상), 어려움은 맨 뒤
  hardNew() { const s = this.s; return this.chapterOpen(BIOMES.length) && !s.hardSeen && !s.cleared[BIOMES.length] && !(s.unl && s.unl.hard); },
  featSeen(id) { const u = this.s.unl; if (!u) return; if (id === 'god') { if (u.gods && u.gods.length) { u.gods.shift(); this.save(); } } else if (!u[id]) { u[id] = 1; this.save(); } },
  featLockMsg(id) { const n = UNLOCK[id].need; return `챕터 ${n + 1} · ${chapterInfo(n).name} 보스를 처치하면 열립니다`; },
  chapterLockMsg(i) { const c = this.s.cleared, N = BIOMES.length; if (i < N) return `${chapterInfo(i - 1).name} 보스를 처치하면 열립니다`; return `보통 ${hardNeed(i) + 1} · ${chapterInfo(hardNeed(i)).name} 보스를 처치하면 열립니다`; },
};
Meta.load();
/* v69 N12 남은 시간 · 쌓인 시간 글자(1시간 20분 · 35분 · 1분 미만) */
function fmtLeft(ms) { ms = Math.max(0, ms); const m = Math.floor(ms / 60e3), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : m ? `${m}분` : '1분 미만'; }
