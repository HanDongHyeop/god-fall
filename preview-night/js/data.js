/* GOD FALL 데이터: 등급·장비·신·적·맵·카드·상자. 숫자를 고칠 때는 여기만 본다. */
'use strict';

/* ───── 등급(v36, 2026-11-18): 궁수의 전설 2처럼 일반 → 고급 → 희귀 → 에픽 → 전설 → 신화 6단계. 신화는 합성으로만 만든다.
   신 전용 무기만 그 위에 S · SS가 있다(S부터 무기 모양이 바뀌고 SS는 같은 모양에 빛과 능력이 더해진다).
   color = 칸 바탕 위, dark = 칸 바탕 아래, glow = 빛, hi = 테두리 반짝임 */
const GRADES = [
  { name: '일반', color: '#8c93a3', dark: '#454b5c', glow: 'rgba(210,218,235,.85)', hi: '#e3e8f2' },
  { name: '고급', color: '#3fbf5a', dark: '#17602a', glow: 'rgba(90,240,120,.9)', hi: '#b4ffbf' },
  { name: '희귀', color: '#3a86f0', dark: '#173f95', glow: 'rgba(110,170,255,.9)', hi: '#bcd8ff' },
  { name: '에픽', color: '#a64af0', dark: '#4e1a8c', glow: 'rgba(214,120,255,.95)', hi: '#e8c4ff' },
  { name: '전설', color: '#f4a91c', dark: '#8a4c06', glow: 'rgba(255,200,70,.95)', hi: '#fff0b0' },
  { name: '신화', color: '#ec3a48', dark: '#7c0e1c', glow: 'rgba(255,110,110,.95)', hi: '#ffc4c4' },
  { name: 'S', color: '#ffb52e', dark: '#a8261a', glow: 'rgba(255,190,60,1)', hi: '#fff6c8', weapon: true },
  { name: 'SS', color: '#ff7ad9', dark: '#3a1aa0', glow: 'rgba(255,140,240,1)', hi: '#ffffff', weapon: true },
];
const MYTH = 5, GRADE_S = 6, GRADE_SS = 7;
const gradeName = g => g >= GRADE_S ? GRADES[g].name + ' 등급' : GRADES[g].name;

/* ───── 장비 6칸. 왼쪽 3칸은 공격력, 오른쪽 3칸은 체력 ───── */
const SLOTS = [
  { id: 'weapon', name: '신의 무기', side: 'L', stat: 'atk', base: [8, 12, 22, 38, 52, 68, 90, 120], perLv: 2.2 },   // v36 일반~신화 + S · SS
  { id: 'amulet', name: '목걸이', side: 'L', stat: 'atk', base: [3, 4, 8, 14, 19, 25], perLv: .9 },
  { id: 'ring', name: '반지', side: 'L', stat: 'atk', base: [3, 4, 8, 14, 19, 25], perLv: .9 },
  { id: 'helm', name: '투구', side: 'R', stat: 'hp', base: [14, 20, 40, 70, 95, 125], perLv: 4 },
  { id: 'armor', name: '갑옷', side: 'R', stat: 'hp', base: [20, 30, 60, 100, 135, 180], perLv: 5 },
  { id: 'boots', name: '신발', side: 'R', stat: 'hp', base: [14, 20, 40, 70, 95, 125], perLv: 4 },
];
const SLOT_BY = Object.fromEntries(SLOTS.map(s => [s.id, s]));
const LV_MAX = 200;   // 참고 영상의 장비 팝업 '레벨: 8/200'. 등급과 상관없이 같다

/* 장비 도안(v36): 칸마다 3종. 같은 도안이 등급만 바뀐다(궁수의 전설 2와 같은 구조).
   skills: 그 등급이 되면 열리는 능력 [필요 등급, 설명, 효과 키, 값]. 희귀 · 에픽 · 전설 · 신화에서 하나씩 열린다 */
const GEAR = {
  weapon_a: { slot: 'weapon', name: '연사의 신물', icon: null, desc: '가볍고 빠르다. 쉼 없이 쏘아 낙하를 늦춘다.',
    skills: [[2, '공격력 +8%', 'atkPct', .08], [3, '발사 간격 -12%', 'firePct', -.12], [4, '8번째 공격마다 강화탄', 'every8', 1], [5, '탄창 +2', 'ammo', 2]] },
  weapon_b: { slot: 'weapon', name: '강타의 신물', icon: null, desc: '묵직하다. 한 발이 강하고 반동이 크다.',
    skills: [[0, '발사 간격 +15%, 공격력 +15%', 'heavy', 1], [3, '치명타 확률 +12%', 'crit', .12], [4, '공격이 적을 1번 관통', 'pierce', 1], [5, '보스 피해 +20%', 'bossPct', .2]] },
  weapon_c: { slot: 'weapon', name: '천둥의 신물', icon: null, desc: '맞힐 때마다 작은 번개가 튄다. 무리를 상대할 때 좋다.',
    skills: [[2, '공격력 +6%', 'atkPct', .06], [3, '번개가 가까운 적 1마리에게 옮겨 감', 'chain', 1], [4, '치명타 피해 +40%', 'critDmg', .4], [5, '번개 전이 +1', 'chain', 1]] },
  amulet_a: { slot: 'amulet', name: '청동 올빼미 부적', icon: 'amulet_a', desc: '아테나의 올빼미가 새겨진 낡은 부적.',
    skills: [[2, '파편 획득 +10%', 'shardPct', .1], [3, '공격력 +6%', 'atkPct', .06], [4, '보스 피해 +20%', 'bossPct', .2], [5, '공격력 +10%', 'atkPct', .1]] },
  amulet_b: { slot: 'amulet', name: '월계수 사파이어', icon: 'amulet_b', desc: '바다의 빛을 머금은 신의 목걸이.',
    skills: [[2, '치명타 확률 +5%', 'crit', .05], [3, '치명타 피해 +30%', 'critDmg', .3], [4, '신성 폭주 지속 +50%', 'highPct', .5], [5, '치명타 확률 +8%', 'crit', .08]] },
  amulet_c: { slot: 'amulet', name: '메두사 카메오', icon: 'amulet_c', desc: '눈을 마주치면 굳어 버린다는 목걸이.',
    skills: [[2, '보스 피해 +10%', 'bossPct', .1], [3, '치명타 확률 +5%', 'crit', .05], [4, '적을 처치하면 체력 1 회복', 'leech', 1], [5, '공격력 +12%', 'atkPct', .12]] },
  ring_a: { slot: 'ring', name: '올리브 인장', icon: 'ring_a', desc: '평화 협정을 찍던 은 반지.',
    skills: [[2, '밟기 반동 +15%', 'stompBounce', .15], [3, '공격력 +6%', 'atkPct', .06], [4, '밟을 때 주변에 충격파', 'stompWave', 1], [5, '밟기 반동 +20%', 'stompBounce', .2]] },
  ring_b: { slot: 'ring', name: '헤스티아의 불씨', icon: 'ring_b', desc: '꺼지지 않는 화덕 불을 담은 반지.',
    skills: [[2, '탄창 +1', 'ammo', 1], [3, '탄창 +1', 'ammo', 1], [4, '탄이 비면 다음 공격 강화', 'lastShot', 1], [5, '탄창 +2', 'ammo', 2]] },
  ring_c: { slot: 'ring', name: '아레스의 핏빛 반지', icon: 'ring_c', desc: '전쟁의 신이 끼던 무거운 반지.',
    skills: [[2, '공격력 +5%', 'atkPct', .05], [3, '치명타 피해 +25%', 'critDmg', .25], [4, '보스 피해 +15%', 'bossPct', .15], [5, '적을 처치하면 체력 1 회복', 'leech', 1]] },
  helm_a: { slot: 'helm', name: '찌그러진 청동 투구', icon: 'helm_a', desc: '여러 번 맞았지만 아직 쓸 만하다.',
    skills: [[2, '최대 체력 +6%', 'hpPct', .06], [3, '맞은 뒤 무적 +20%', 'invPct', .2], [4, '판 시작 시 체력 10% 회복', 'waveHeal', .1], [5, '최대 체력 +12%', 'hpPct', .12]] },
  helm_b: { slot: 'helm', name: '올림포스 깃털 투구', icon: 'helm_b', desc: '근위대장이 버리고 간 투구.',
    skills: [[2, '최대 체력 +6%', 'hpPct', .06], [3, '받는 피해 -8%', 'dmgCut', .08], [4, '치명적 피해를 1회 버팀', 'lastStand', 1], [5, '받는 피해 -10%', 'dmgCut', .1]] },
  helm_c: { slot: 'helm', name: '하데스의 투명 투구', icon: 'helm_c', desc: '쓰면 그림자처럼 흐려진다.',
    skills: [[2, '회피 +5%', 'dodge', .05], [3, '맞은 뒤 무적 +25%', 'invPct', .25], [4, '회피 +8%', 'dodge', .08], [5, '치명적 피해를 1회 버팀', 'lastStand', 1]] },
  armor_a: { slot: 'armor', name: '청동 흉갑', icon: 'armor_a', desc: '무겁지만 믿음직하다.',
    skills: [[2, '받는 피해 -5%', 'dmgCut', .05], [3, '최대 체력 +8%', 'hpPct', .08], [4, '맞으면 주변 적에게 반격', 'thorns', 1], [5, '최대 체력 +12%', 'hpPct', .12]] },
  armor_b: { slot: 'armor', name: '신성 대리석 갑옷', icon: 'armor_b', desc: '신전 기둥을 깎아 만들었다.',
    skills: [[2, '최대 체력 +8%', 'hpPct', .08], [3, '회복 효과 +30%', 'healPct', .3], [4, '받는 피해 -12%', 'dmgCut', .12], [5, '판 시작 시 체력 10% 회복', 'waveHeal', .1]] },
  armor_c: { slot: 'armor', name: '네메아 사자 가죽', icon: 'armor_c', desc: '화살도 칼도 뚫지 못한 사자의 가죽.',
    skills: [[2, '받는 피해 -6%', 'dmgCut', .06], [3, '최대 체력 +10%', 'hpPct', .1], [4, '맞으면 주변 적에게 반격', 'thorns', 1], [5, '받는 피해 -12%', 'dmgCut', .12]] },
  boots_a: { slot: 'boots', name: '낡은 가죽 장화', icon: 'boots_a', desc: '끈이 몇 번 끊어졌던 장화.',
    skills: [[2, '이동 속도 +5%', 'runPct', .05], [3, '최대 체력 +6%', 'hpPct', .06], [4, '점프 높이 +8%', 'jumpPct', .08], [5, '이동 속도 +10%', 'runPct', .1]] },
  boots_b: { slot: 'boots', name: '황금 날개 샌들', icon: 'boots_b', desc: '헤르메스의 여벌 신발이다. 말없이 빌렸다.',
    skills: [[2, '점프 높이 +5%', 'jumpPct', .05], [3, '이동 속도 +8%', 'runPct', .08], [4, '점프할 때 충격파', 'jumpWave', 1], [5, '점프 높이 +10%', 'jumpPct', .1]] },
  boots_c: { slot: 'boots', name: '탈로스의 청동 장화', icon: 'boots_c', desc: '청동 거인의 발을 본떠 만들었다.',
    skills: [[2, '밟기 반동 +10%', 'stompBounce', .1], [3, '최대 체력 +8%', 'hpPct', .08], [4, '밟을 때 주변에 충격파', 'stompWave', 1], [5, '이동 속도 +10%', 'runPct', .1]] },
};
const GEAR_BY_SLOT = {}; for (const k in GEAR) (GEAR_BY_SLOT[GEAR[k].slot] = GEAR_BY_SLOT[GEAR[k].slot] || []).push(k);

/* ───── 신 6종. fire=발사 간격 배율, dmg=피해 배율, recoil=반동(작을수록 잘 뜸), shot=탄 종류 ───── */
const GODS = [
  { id: 'hermes', name: '헤르메스', rank: '희귀', rankCol: '#3478e6', title: '늦은 전령', shot: 'letter', fire: 1, dmg: 1, recoil: .2, ammo: 8, weapon: '날개 편지',
    passive: '파편 획득 +15%. 공중에서 더 빠르게 움직인다.', p: { shardPct: .15, runPct: .08 } },
  { id: 'artemis', name: '아르테미스', rank: '영웅', rankCol: '#a040e6', title: '달의 사냥꾼', shot: 'arrow', fire: 1.25, dmg: 1.45, recoil: .26, ammo: 8, weapon: '초승달 활',
    passive: '화살이 적을 1번 관통한다. 치명타 확률 +15%.', p: { pierce: 1, crit: .15 } },
  { id: 'dionysus', name: '디오니소스', rank: '희귀', rankCol: '#3478e6', title: '끝나도 즐거운 신', shot: 'wine', fire: 1.5, dmg: 1.05, recoil: .34, ammo: 7, weapon: '포도주 항아리',
    passive: '술이 터져 주변까지 맞힌다. 20% 확률로 피해를 흘려 넘긴다.', p: { splash: 34, dodge: .2 } },
  { id: 'hephaestus', name: '헤파이스토스', rank: '희귀', rankCol: '#3478e6', title: '아무도 안 믿는 대장장이', shot: 'bomb', fire: 2.4, dmg: 2.05, recoil: .08, ammo: 5, weapon: '대장간 망치',
    passive: '불씨 폭탄이 넓게 터지고 블록을 부순다. 반동이 가장 강하다.', p: { splash: 52, breaker: 1 } },
  { id: 'hades', name: '하데스', rank: '전설', rankCol: '#e0a020', title: '지친 명계 관리자', shot: 'soul', fire: 1.3, dmg: 1.38, recoil: .24, ammo: 8, weapon: '영혼 등불',
    passive: '영혼불이 적을 따라간다. 처치할 때마다 체력 1 회복.', p: { homing: 1, leech: 1 } },
  { id: 'zeus', name: '제우스', rank: '전설', rankCol: '#e0a020', title: '스스로 위엄 있는 왕', shot: 'bolt', fire: 1.35, dmg: 1.5, recoil: .24, ammo: 8, weapon: '번개',
    passive: '번개가 가까운 적 2마리에게 옮겨 간다. 콤보 5마다 낙뢰.', p: { chain: 2, comboStrike: 1 } },
  // v36(2026-11-18) 새 신 6종. hand = 탄이 나가는 손(아테나는 방패를 반대 팔에 든다)
  { id: 'heracles', name: '헤라클레스', rank: '희귀', rankCol: '#3478e6', title: '자랑이 끝없는 영웅', shot: 'lion', fire: 2.0, dmg: 1.48, recoil: .1, ammo: 6, weapon: '올리브 몽둥이',
    passive: '사자 충격파가 적 2마리까지 꿰뚫는다. 밟기 반동 +15%.', p: { pierce: 2, stompBounce: .15 } },
  { id: 'apollo', name: '아폴론', rank: '영웅', rankCol: '#a040e6', title: '박수가 필요한 태양', shot: 'note', fire: 1, dmg: 1.2, recoil: .22, ammo: 8, weapon: '황금 리라',
    passive: '다섯 번째 음은 태양 음표(크고 피해 2.5배). 치명타 피해 +20%.', p: { sun5: 1, critDmg: .2 } },
  { id: 'athena', name: '아테나', rank: '영웅', rankCol: '#a040e6', title: '계획에 없는 건 싫은 전략가', shot: 'gaze', fire: 1.35, dmg: 1.25, recoil: .24, ammo: 8, weapon: '아이기스 방패', hand: -1,
    passive: '메두사의 눈빛에 맞은 적은 1초 돌이 된다(멈추고, 닿아도 다치지 않음). 받는 피해 -10%.', p: { petrify: 1, dmgCut: .1 } },
  { id: 'hera', name: '헤라', rank: '영웅', rankCol: '#a040e6', title: '모든 걸 지켜보는 여왕', shot: 'feather', fire: 1.15, dmg: .78, recoil: .26, ammo: 8, weapon: '공작 깃털 부채',
    passive: '깃털 2개가 갈라져 날아간다. 맞은 적에게 공작의 눈 표식(3초간 받는 피해 +25%).', p: { mark: .25 } },
  { id: 'aphrodite', name: '아프로디테', rank: '영웅', rankCol: '#a040e6', title: '거울부터 보는 미의 여신', shot: 'rose', fire: 1.1, dmg: .66, recoil: .3, ammo: 8, weapon: '조개 손거울',
    passive: '장미 꽃잎 3장이 퍼진다. 맞은 적은 2초 매혹(공격을 멈추고, 가시가 있어도 밟힌다). 회피 +10%.', p: { charm: 2, dodge: .1 } },
  { id: 'poseidon', name: '포세이돈', rank: '전설', rankCol: '#e0a020', title: '형에게 지기 싫은 바다의 왕', shot: 'wave', fire: 1.3, dmg: 1.28, recoil: .2, ammo: 8, weapon: '황금 삼지창',
    passive: '물줄기가 적 1마리를 꿰뚫고, 맞은 자리에 물보라(주변 30% 피해). 신성 폭주 지속 +30%.', p: { pierce: 1, wave: 1, highPct: .3 } },
];
const GOD_BY = Object.fromEntries(GODS.map(g => [g.id, g]));
/* 신 성장: 레벨 1~4. 올릴 때마다 공격력·체력이 오르고 고유 능력이 강해진다(GOD_LV = 레벨 2·3·4 효과) */
const GOD_LV_MAX = 4, GOD_UNLOCK = 50;
const GOD_LV_COST = { '희귀': [100, 200, 400], '영웅': [100, 200, 400], '전설': [50, 100, 200] };   // 전설은 조각이 귀해 적게 든다
const GOD_LV_BONUS = .15;   // 레벨 1개당 공격력·체력
const RANK_STAT = { '희귀': 1, '영웅': 1.08, '전설': 1.16 };   // v37 등급 기본 배율(공격력 · 체력): 등급이 높을수록 강하다
const GOD_LV = {
  hermes: [['점프 높이 +6%', { jumpPct: .06 }], ['판 보상 골드 +20%', { goldPct: .2 }], ['탄창 +2', { ammo: 2 }]],
  artemis: [['치명타 피해 +30%', { critDmg: .3 }], ['발사 간격 -12%', { firePct: -.12 }], ['화살 관통 +1', { pierce: 1 }]],
  dionysus: [['회피 확률 +10%', { dodge: .1 }], ['폭발 범위 +16', { splash: 16 }], ['판 시작 시 체력 5% 회복', { waveHeal: .05 }]],
  hephaestus: [['탄창 +1', { ammo: 1 }], ['공격력 +10%', { atkPct: .1 }], ['폭발 범위 +20', { splash: 20 }]],
  hades: [['체력 +10%', { hpPct: .1 }], ['처치 회복 +1', { leech: 1 }], ['판마다 한 번, 쓰러질 때 체력 1로 버틴다', { lastStand: 1 }]],
  zeus: [['보스 피해 +15%', { bossPct: .15 }], ['번개 전이 +1', { chain: 1 }], ['치명타 확률 +10%', { crit: .1 }]],
  heracles: [['체력 +10%', { hpPct: .1 }], ['충격파 관통 +1', { pierce: 1 }], ['밟을 때 주변에 충격파', { stompWave: 1 }]],
  apollo: [['발사 간격 -10%', { firePct: -.1 }], ['치명타 확률 +10%', { crit: .1 }], ['태양 음표 피해 +100%', { sun5: 1 }]],
  hera: [['공격력 +8%', { atkPct: .08 }], ['표식 피해 +15%', { mark: .15 }], ['보스 피해 +20%', { bossPct: .2 }]],
  aphrodite: [['회피 +8%', { dodge: .08 }], ['매혹 시간 +1초', { charm: 1 }], ['판 시작 시 체력 8% 회복', { waveHeal: .08 }]],
  poseidon: [['보스 피해 +15%', { bossPct: .15 }], ['물보라 범위 +40%', { wave: .4 }], ['탄창 +2', { ammo: 2 }]],
  athena: [['체력 +10%', { hpPct: .1 }], ['돌이 되는 시간 +0.5초', { petrify: .5 }], ['돌이 된 적이 받는 피해 +30%', { stoneDmg: .3 }]],
};
/* v36 신 전용 무기 S · SS: 신화 무기를 합성해 S가 되면 무기 모양이 바뀌고(SS도 같은 모양), 등급마다 신 고유 능력이 하나씩 열린다 */
const WEAPON_S = {
  hermes: { name: '황금 봉인 편지', s: ['탄창 +2 · 파편 획득 +20%', { ammo: 2, shardPct: .2 }], ss: ['공격력 +15% · 이동 속도 +10%', { atkPct: .15, runPct: .1 }] },
  artemis: { name: '보름달 활', s: ['화살 관통 +1 · 치명타 확률 +8%', { pierce: 1, crit: .08 }], ss: ['치명타 피해 +50%', { critDmg: .5 }] },
  dionysus: { name: '황금 암포라', s: ['폭발 범위 +16 · 회피 +8%', { splash: 16, dodge: .08 }], ss: ['공격력 +15% · 판 시작 시 체력 8% 회복', { atkPct: .15, waveHeal: .08 }] },
  hephaestus: { name: '용암 심장 망치', s: ['폭발 범위 +20 · 탄창 +1', { splash: 20, ammo: 1 }], ss: ['공격력 +20%', { atkPct: .2 }] },
  hades: { name: '케르베로스 등불', s: ['처치 회복 +1 · 체력 +10%', { leech: 1, hpPct: .1 }], ss: ['판마다 한 번 체력 1로 버팀 · 공격력 +12%', { lastStand: 1, atkPct: .12 }] },
  zeus: { name: '독수리 번개창', s: ['번개 전이 +1 · 보스 피해 +15%', { chain: 1, bossPct: .15 }], ss: ['치명타 확률 +10% · 공격력 +12%', { crit: .1, atkPct: .12 }] },
  poseidon: { name: '파도 왕관 삼지창', s: ['물보라 범위 +30% · 탄창 +1', { wave: .3, ammo: 1 }], ss: ['보스 피해 +20% · 공격력 +12%', { bossPct: .2, atkPct: .12 }] },
  hera: { name: '여왕의 공작 부채', s: ['표식 피해 +15% · 공격력 +6%', { mark: .15, atkPct: .06 }], ss: ['표식 피해 +20% · 보스 피해 +15%', { mark: .2, bossPct: .15 }] },
  heracles: { name: '황금 사자 몽둥이', s: ['충격파 관통 +1 · 밟기 반동 +15%', { pierce: 1, stompBounce: .15 }], ss: ['공격력 +18% · 체력 +10%', { atkPct: .18, hpPct: .1 }] },
  athena: { name: '황금 아이기스', s: ['돌이 되는 시간 +0.5초 · 받는 피해 -6%', { petrify: .5, dmgCut: .06 }], ss: ['돌이 된 적이 받는 피해 +30% · 공격력 +12%', { stoneDmg: .3, atkPct: .12 }] },
  apollo: { name: '태양 리라', s: ['태양 음표 피해 +50% · 치명타 확률 +6%', { sun5: .5, crit: .06 }], ss: ['발사 간격 -10% · 치명타 피해 +40%', { firePct: -.1, critDmg: .4 }] },
  aphrodite: { name: '장미 조개 거울', s: ['매혹 시간 +1초 · 회피 +6%', { charm: 1, dodge: .06 }], ss: ['공격력 +15% · 체력 +10%', { atkPct: .15, hpPct: .1 }] },
};
/* ───── v73(2026-12-08 밤, 카드 · 성장 묶음 2) 카드 계열 강화 — 숫자 한곳(31번 문서 3절 1안) ─────
   모든 카드는 계열(line) 하나 + 원소(el) 0~1개(cards.js CARD_LINE · CARD_EL). 강화는 두 가지:
     w = 그 계열 카드가 카드 창에 더 잘 나옴(뽑기 무게 +%), d = 그 계열 카드가 만든 피해 +%(기본 탄 1발은 제외)
   출처 = 이미 있는 성장만(새 저장 칸 없음 → 옛 저장도 그대로 열림): 신 레벨 2 · 3 · 4, 전용 무기 S · SS(신의 주 계열), 전설 · 신화 장비(장비마다 정해진 계열)
   새 계정(헤르메스 Lv.1 · 고급 장비)은 강화 0 = 예전과 같다. 키운 만큼만 조금씩(궁수의 전설 2처럼, 한 번에 배로 세지지 않게)
   피해가 없는 계열(유도 · 탄창 · 기본 능력 · 신성 폭주 · 생존)은 피해 몫을 무게로 바꿔 준다(noDmgW배)
   새 신 = GOD_LINE 한 줄, 새 장비 = GEAR_LINE 한 줄, 새 카드 = CARD_LINE에 이름 하나. 계산 코드는 안 바뀐다(qa_v73_line이 빠진 곳을 잡는다) */
const LINES = {
  shot: { name: '탄 모양', s: '탄', dmg: 1, col: '#ffc24a' }, seek: { name: '유도', s: '유도', col: '#5fe0cc' }, pet: { name: '동료', s: '동료', dmg: 1, col: '#8fe06a' },
  orb: { name: '구슬', s: '구슬', dmg: 1, col: '#6ac0ff' }, bolt: { name: '번개', s: '번개', dmg: 1, col: '#ffe94a' }, elem: { name: '불꽃 · 터짐', s: '불꽃', dmg: 1, col: '#ff8a4a' },
  stomp: { name: '밟기', s: '밟기', dmg: 1, col: '#f0a860' }, ammo: { name: '탄창 · 연사', s: '탄창', col: '#e8dcc0' }, stat: { name: '기본 능력', s: '기본', col: '#f4e2a8' },
  high: { name: '신성 폭주', s: '폭주', col: '#ffd84a' }, body: { name: '생존', s: '생존', col: '#ff9a9a' },
};
/* v75(2026-12-09 밤, 오너 답 아이템 35 '지금보다 좀 덜 세지게') 강화 폭만 낮춤 — 다 키웠을 때 피해 +38% → +25%, 잘 나옴 2배 → 1.6배.
   단계마다 같은 비율로 내려서(무게 단계 +25/+20% → 모두 +12%, 피해 단계 +6~8% → +4~6%) 한 번에 확 세지지 않는 모양은 그대로.
   신마다 다른 카드 배율(동료 · 구슬 · 낙뢰)은 안 건드림. 새 계정(강화 0)은 예전과 똑같다.
   capW 1 → .8: 피해가 없는 계열(헤르메스 탄창 · 아르테미스 유도 · 하데스 생존)은 피해 몫을 무게로 받아(noDmgW) 예전엔 2배 상한에 닿았다 → 1.8배에서 멈춤 */
const LINE_K = {
  on: 1,                       // 0 = 계열 강화 끄기(측정용: tools/sim/line_boost.py가 켬/끔을 나란히 잰다)
  capW: .8, capD: .6,          // 계열마다 상한: 무게 +80% · 피해 +60%(묶음 3 숙련이 남은 칸을 채운다)
  godLv: { 2: { w: .12 }, 3: { d: .05 }, 4: { w: .12, d: .06 } },   // 신 레벨 → 그 신의 주 계열(v73: +25% · +8% · +25%/+8%)
  wS: { w: .12, d: .04 }, wSS: { w: .12, d: .05 },                  // 전용 무기 S · SS → 그 신의 주 계열(v73: +25%/+6% · +25%/+8%)
  gear: { 4: { w: .12 }, 5: { d: .05 } },                           // 전설 · 신화 장비 → 장비의 계열(어느 신이 끼어도)(v73: +20% · +8%)
  noDmgW: 2.5,
};
const GOD_LINE = { hermes: 'ammo', heracles: 'stomp', dionysus: 'elem', hephaestus: 'elem', artemis: 'seek', apollo: 'shot', hera: 'orb', aphrodite: 'pet', athena: 'orb', zeus: 'bolt', poseidon: 'pet', hades: 'body' };
const GEAR_LINE = { weapon_a: 'shot', weapon_b: 'stomp', weapon_c: 'bolt', amulet_a: 'pet', amulet_b: 'orb', ring_b: 'elem' };
/* ───── v76(2026-12-10 밤) 카드 · 성장 묶음 3 — 신 숙련(31번 문서 4절) ─────
   그 신으로 플레이해야만 쌓인다(돈 · 보석으로 못 삼). 공격력 · 체력은 하나도 주지 않는다 — 카드 고르는 판단(계열 무게 · 피해 조금 · 다시 고르기 · 시작 카드 · 부 계열)과 칭호 · 테두리만.
   저장은 점수만(s.gods[id].mp). 단계는 아래 표로 계산하므로 표를 늘리거나 바꿔도 저장이 깨지지 않는다. 20 뒤는 숙련 별(MASTERY_STAR점마다 하나, 꾸밈만).
   점수 속도 = MASTERY_PTS만, 단계 간격 = MASTERY_NEED만, 보상 = MASTERY_TRACK만 고치면 된다. 새 신 = GOD_MASTERY 한 줄 */
const QS_STEP = ['begin', 'attend', 'week', 'mail'];   // v86 N25 새 계정: 챕터 1 첫 클리어 뒤 로비에 돌아올 때마다 임무 탭 칸이 이 순서로 하나씩 생긴다(예전 저장은 처음부터 다)
const MASTERY_PTS = { stage: 2, boss: 10, firstClear: 30, high: 1, highMax: 5, hardMul: 1.5 };   // 판 통과 · 보스 · 그 신으로 처음 깬 챕터(챕터마다 한 번) · 신성 폭주(한 판 5번까지) · 어려움 ×1.5
const MASTERY_NEED = [20, 40, 60, 90, 120, 160, 200, 250, 300, 360, 420, 480, 550, 620, 700, 780, 860, 950, 1040];   // 단계 1→2 … 19→20(누적 20 · 60 · 120 · 210 … 8,000)
const MASTERY_STAR = 1200;   // 20 뒤 이 점수마다 숙련 별 하나(끝 없음, 꾸밈만 — 31번 문서의 '별마다 계정 공격력'은 오너 원칙(공격력 · 체력 없음)대로 뺐다)
/* 모든 신 공통 틀. kind = 보상 종류, v = 값, big = 큰 단계(★). 계열 무게 · 피해는 묶음 2(LINE_K)와 같은 계열 표에 더해진다(Meta.lineSources).
   피해 %는 31번 문서(+5% × 3)보다 낮춘 +3% × 3 = +9%: 묶음 2(다 키우면 +25%)와 합쳐도 +34%로, 오너가 '세다'고 낮추기 전(+38%) 아래에 머물게 */
const MASTERY_TRACK = [
  { lv: 2, kind: 'mainW', v: .10 }, { lv: 3, kind: 'title', i: 0 }, { lv: 4, kind: 'mainD', v: .03 }, { lv: 5, kind: 'sig', big: true },
  { lv: 6, kind: 'mainW', v: .10 }, { lv: 7, kind: 'frame', v: 1 }, { lv: 8, kind: 'reroll', v: 1 }, { lv: 9, kind: 'mainD', v: .03 },
  { lv: 10, kind: 'startCard', big: true }, { lv: 11, kind: 'subPick', v: .15, big: true }, { lv: 12, kind: 'subW', v: .10 }, { lv: 13, kind: 'title', i: 1 },
  { lv: 14, kind: 'mainD', v: .03 }, { lv: 15, kind: 'sig2', big: true }, { lv: 16, kind: 'frame', v: 2 }, { lv: 17, kind: 'reroll', v: 1 },
  { lv: 18, kind: 'subD', v: .03 }, { lv: 19, kind: 'frame', v: 3 }, { lv: 20, kind: 'name', big: true },
];
const MASTERY_FRAME = ['', '동', '은', '금'];
/* v87-night(흐름서 M-26) 초상 테두리 그림의 안쪽 창 위치(그림 폭 · 높이 비율 [왼, 위, 오른, 아래], _기획/GOD FALL/숙련테두리_2026-12-21/frames.json) */
const MFRAME_WIN = [null, [.1062, .1641, .8938, .8816], [.1231, .1677, .8769, .8755], [.1251, .1727, .8749, .8645]];
/* 지금 판에서 실제로 작동하는 보상 종류. 여기 없는 종류는 '숙련 길' · 결과 화면에 '곧 열림'으로 보인다(조각을 하나씩 열 때 여기에 더한다) */
const MASTERY_LIVE = ['mainW', 'mainD', 'title', 'name', 'reroll', 'startCard', 'subPick', 'subW', 'subD', 'frame'];   // v87-night frame(초상 테두리) 열림 — 그림 3장(assets/ui/mframe_1~3.webp)   // 아직: sig · sig2(비기 카드, 묶음 3+) · frame(초상 테두리 — 그림 에셋이 필요해 다음에)
/* 신마다 다른 내용: 부 계열 후보 두 개(숙련 11에서 고름, 31번 문서 3-5 표) · 칭호 두 개(숙련 3 · 13) · 신의 이름(숙련 20) */
const GOD_MASTERY = {
  hermes: { sub: ['stat', 'body'], titles: ['길을 외운 전령', '바람보다 빠른 배달'], name: '올림포스의 첫 전령' },
  heracles: { sub: ['body', 'stat'], titles: ['돌을 밟아 본 영웅', '열두 과업의 사나이'], name: '신이 된 영웅' },
  dionysus: { sub: ['pet', 'body'], titles: ['잔을 채운 신', '축제를 몰고 오는 자'], name: '끝나지 않는 잔치' },
  hephaestus: { sub: ['stomp', 'orb'], titles: ['망치를 믿는 자', '불을 길들인 장인'], name: '신들의 대장장이' },
  artemis: { sub: ['shot', 'pet'], titles: ['발자국을 읽는 자', '빗나가지 않는 활'], name: '사냥의 여신' },
  apollo: { sub: ['high', 'seek'], titles: ['박수를 받은 태양', '노래하는 빛'], name: '빛나는 아폴론' },
  hera: { sub: ['shot', 'stat'], titles: ['눈을 뜬 공작', '모든 것을 지켜보는 자'], name: '신들의 여왕' },
  aphrodite: { sub: ['body', 'orb'], titles: ['마음을 얻은 자', '사랑을 이끄는 자'], name: '거품에서 난 여신' },
  athena: { sub: ['pet', 'body'], titles: ['방패를 든 지혜', '올빼미의 벗'], name: '도시를 지키는 지혜' },
  zeus: { sub: ['shot', 'pet'], titles: ['구름을 모으는 자', '천둥의 왕'], name: '올림포스의 왕' },
  poseidon: { sub: ['high', 'elem'], titles: ['파도를 부르는 자', '바다를 가르는 삼지창'], name: '바다의 왕' },
  hades: { sub: ['pet', 'seek'], titles: ['문지기의 상사', '영혼을 세는 자'], name: '명계의 왕' },
};
/* ───── v38(2026-11-18) 캐릭터는 뽑지 않는다(궁수의 전설 2: 캐릭터 뽑기 없음 · 조각 50개로 해금 · 보석 구매 / 이벤트 보상) ─────
   GOD_GET: 얻는 길. start = 처음부터 / chapter = 그 챕터 첫 클리어 보상(무료) / gem = 보석 구매값(가진 조각만큼 깎인다: 조각 1개 = 값의 1/50)
   SHARD_SHOP: 가진 신의 조각을 보석으로 산다(레벨 업용). 신마다 하루 daily번, 한 번에 n개 */
/* 값은 우리 보석 수입 규모에 맞췄다(무과금 하루 약 100~150 → 궁수의 전설 2의 1/3쯤. 궁전2 헬릭스 3,000보석 = 무과금 약 10일치 → 영웅 1,500) */
const GOD_GET = { hermes: { start: 1 }, heracles: { chapter: 2 }, dionysus: { gem: 500 }, hephaestus: { gem: 500 }, artemis: { chapter: 5 },
  apollo: { gem: 1500 }, athena: { gem: 1500 }, hera: { gem: 1500 }, aphrodite: { gem: 1500 }, zeus: { gem: 4500 }, poseidon: { gem: 4500 }, hades: { gem: 4500 } };
const RANK_ORDER = ['희귀', '영웅', '전설'];
const GOD_TABLE_ORDER = ['hermes', 'heracles', 'dionysus', 'hephaestus', 'artemis', 'apollo', 'athena', 'hera', 'aphrodite', 'zeus', 'poseidon', 'hades'];
const godOrder = (a, b) => {
  const rank = RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank); if (rank) return rank;
  const path = g => { const x = GOD_GET[g.id] || {}; return x.start ? [0, 0] : x.chapter ? [1, x.chapter] : [2, x.gem || Infinity]; };
  const pa = path(a), pb = path(b); return pa[0] - pb[0] || pa[1] - pb[1] || GOD_TABLE_ORDER.indexOf(a.id) - GOD_TABLE_ORDER.indexOf(b.id);
};
const SHARD_SHOP = { n: 10, price: { '희귀': 60, '영웅': 90, '전설': 150 }, daily: 3 };
/* 골드 주머니: 보석 → 골드(보석이 강함으로 바뀌는 가장 빠른 길. 깬 챕터가 많을수록 많이 준다). 하루 daily번 */
const GOLD_SHOP = { gem: 100, gold: n => 1200 + 200 * n, daily: 5 };
/* v38 첫 플레이(새 계정) 흐름: 튜토리얼 뒤 첫 판을 마치면 주는 보상(빠르게 강해지게), 첫 신성 폭주 n번은 combo번만 밟아도 켜진다 */
const FTUE = { reward: { gold: 3000, gem: 300, scroll: 10 }, highEasy: { n: 3, combo: 2 } };
/* 신의 소환(캐릭터 뽑기) — v38부터 상점에서 뺐다. 디버그 · 예전 시험용으로 값만 남긴다 */
const GOD_CHEST = { id: 'god', name: '신의 소환', icon: 'chest_god', cur: 'gem', one: 150, ten: 1350, free: 24 * 3600, pity: 10, tint: '#7a3fb0',
  rate: { '희귀': .55, '영웅': .37, '전설': .08 }, shard: { '희귀': 15, '영웅': 12, '전설': 10 }, desc: '신의 조각을 얻습니다. 해금과 레벨 업에 씁니다' };
/* 신 전용 무기: 무기만 신마다 따로다. 뽑기에서 어느 신의 무기가 나올지는 등급으로 정한다(신 1명당 확률, 합 100%). 임시값 */
const WEAPON_RATE = { '희귀': .125, '영웅': .07, '전설': .05 }, WEAPON_MINE = .5;   // v37 신 12명(희귀 4 · 영웅 5 · 전설 3) → 4×12.5 + 5×7 + 3×5 = 100%
/* 계정 보너스: 출전하지 않은 신도 키울수록 모두가 강해진다. 값은 공격력·체력 %(소수). 임시값 */
const ACCOUNT = { unlock: .01, perLv: .02, weaponGrade: [.005, .01, .02, .04, .06, .08, .11, .15], weaponLv: .0005 };   // v36 등급 8단계(일반~SS)
/* 에너지: 궁수의 전설 2 기준. 회복은 상한에서 멈추지만 구매와 클리어 보상은 상한을 넘어 쌓인다 */
const ENERGY = { max: 30, cost: 5, regenMin: 12, buyGem: 100, buyN: 20, clearBack: 5 };
/* 이어하기: 판당 횟수와 보석 비용. 임시값 */
const CONTINUE_COST = [100, 200], CONTINUE_SEC = 10;

/* ───── 재능(골드로 올리는 영구 능력) ───── */
/* v70 N05 출석 7일 · 주간 임무 · 우편함(호흡-하루 · 한 주). ★보상 숫자는 전부 임시값 — 오너 확인 전까지 부담 없는 크기. 여기 한 곳만 바꾸면 된다.
   출석은 하루 한 번, 빠진 날이 있어도 이어진다(벌 없음). 7일을 채우면 다음 날 1일부터 다시. scroll = 무작위 칸 두루마리, gear = 장비 1개의 등급 번호(2 = 희귀, 3 = 에픽)
   v74(2026-12-09, 오너 답 아이템 14) 7일째만 보석 30 + 희귀 → 보석 50 + 에픽 장비. 다른 날 · 주간은 그대로 */
const ATTEND = [{ gold: 200 }, { scroll: 3 }, { gem: 20 }, { gold: 300 }, { scroll: 4 }, { gem: 30 }, { gem: 50, gear: 3 }];
/* 주간 임무: 월요일에 새로 시작(하루 임무와 같은 기준 시각). key = Meta.s.week에 세는 것 */
const WEEKLY = [
  { id: 'w_day', name: '이번 주 4일 접속', key: 'days', need: 4, gem: 20, gold: 300 },
  { id: 'w_run', name: '이번 주 15판 통과', key: 'stages', need: 15, gem: 20, gold: 300 },
  { id: 'w_kill', name: '이번 주 괴물 800마리 처치', key: 'kills', need: 800, gem: 20, gold: 300 },
  { id: 'w_boss', name: '이번 주 보스 4체 처치', key: 'bosses', need: 4, gem: 25, gold: 400 },
  { id: 'w_high', name: '이번 주 신성 폭주 10번', key: 'high', need: 10, gem: 25, gold: 400 },
];
/* 우편함: 소식 · 선물 통로. 여기 한 줄을 더하면 모든 사람에게 한 번씩 온다(id는 다시 쓰지 않는다). rw가 없으면 소식만 */
/* v80 N13 초보자 7일 임무 '새싹'(호흡-노출 · 하루: 첫 일주일 동안 무엇을 할지 늘 보이게). 새 계정만(첫 플레이 흐름을 탄 계정 = Meta.s.beg). 흐름서 M-22.
   ★목표 · 보상 · 이정표는 전부 임시값 — 오너 확인 필요. 여기 한 곳만 바꾸면 된다. 하루 = 출석과 같은 기준(빠진 날이 있어도 날짜가 지나면 열림).
   key: days = 새싹 기간에 접속한 날 수 · stages = 통과한 판 · chest = 상자에서 받은 장비 수 · up = 장비 강화 횟수 · clear = 깬 챕터 수 · boss = 보스 처치 · talent = 재능 올린 횟수 · high = 신성 폭주 · kills = 처치
   rw: gold · gem · scroll(무작위 칸 두루마리) · gear(장비 1개의 등급 번호, 2 = 희귀 · 3 = 에픽) */
const BEGIN = {
  days: [
    [{ key: 'days', need: 1, name: '첫 접속', rw: { gold: 300 } }, { key: 'stages', need: 3, name: '판 3번 통과', rw: { scroll: 3 } }, { key: 'chest', need: 1, name: '상자 1번 열기', rw: { gem: 20 } }],
    [{ key: 'days', need: 2, name: '2일 접속', rw: { gold: 300 } }, { key: 'up', need: 3, name: '장비 강화 3번', rw: { scroll: 3 } }, { key: 'clear', need: 1, name: '챕터 1 클리어', rw: { gem: 30 } }],
    [{ key: 'days', need: 3, name: '3일 접속', rw: { gold: 400 } }, { key: 'boss', need: 3, name: '보스 3체 처치', rw: { gem: 30 } }, { key: 'talent', need: 1, name: '재능 1번 올리기', rw: { scroll: 4 } }],
    [{ key: 'days', need: 4, name: '4일 접속', rw: { gold: 400 } }, { key: 'up', need: 10, name: '장비 강화 10번', rw: { scroll: 4 } }, { key: 'chest', need: 5, name: '상자에서 장비 5개 받기', rw: { gem: 30 } }],
    [{ key: 'days', need: 5, name: '5일 접속', rw: { gold: 500 } }, { key: 'clear', need: 2, name: '챕터 2 클리어', rw: { gem: 40 } }, { key: 'high', need: 10, name: '신성 폭주 10번', rw: { scroll: 5 } }],
    [{ key: 'days', need: 6, name: '6일 접속', rw: { gold: 500 } }, { key: 'up', need: 20, name: '장비 강화 20번', rw: { scroll: 5 } }, { key: 'kills', need: 1500, name: '괴물 1500마리 처치', rw: { gem: 40 } }],
    [{ key: 'days', need: 7, name: '7일 접속', rw: { gold: 600 } }, { key: 'clear', need: 3, name: '챕터 3 클리어', rw: { gem: 50 } }, { key: 'chest', need: 10, name: '상자에서 장비 10개 받기', rw: { scroll: 6 } }],
  ],
  ms: [{ n: 7, icon: 'chest_silver', rw: { gem: 100 } }, { n: 14, icon: 'chest_obsidian', rw: { gold: 2000, gear: 2 } }, { n: 21, icon: 'chest_prism', rw: { gem: 200, gear: 3 } }],
};
/* N14 도전 주간 보상. ★임시값 · 오너 확인 필요. 상자 단계는 도전 보상 기준. */
const MODE_WEEK = {
  seal: { need: [150, 400, 800, 1500, 2500], rw: [{ gold: 600, gem: 20 }, { gold: 1000, gem: 30 }, { gold: 1500, scroll: 6 }, { gold: 2000, gem: 50 }, { gem: 100, gear: 3 }], icon: ['chest_silver', 'chest_silver', 'chest_obsidian', 'chest_obsidian', 'chest_prism'] },
  eel: { need: [50, 150, 300, 500, 800], rw: [{ gold: 600, gem: 20 }, { gold: 1000, gem: 30 }, { gold: 1500, scroll: 6 }, { gold: 2000, gem: 50 }, { gem: 100, gear: 3 }], icon: ['chest_silver', 'chest_silver', 'chest_obsidian', 'chest_obsidian', 'chest_prism'] },
};
const MAILS = [{ id: 'm70_open', title: '우편함이 생겼어요', body: '앞으로 선물과 소식을 이곳으로 보내 드릴게요. 작은 선물을 넣어 두었어요!', rw: { gold: 200 } }];
/* v69 N13 기능 열림 순서(호흡-노출 시점): 첫 플레이 흐름을 탄 새 계정만 기능을 하나씩 연다. need = 보스를 깨야 하는 챕터(0 = 챕터 1).
   예전 저장 · 자동 시험 계정은 처음부터 다 열려 있다(Meta.s.unl이 없음). 열릴 때 로비에서 자물쇠가 깨지는 장면 + 안내 한 번(ui.js unlockFlow) */
const UNLOCK = { talent: { need: 0, name: '재능' }, forge: { need: 1, name: '대장간' }, modes: { need: 1, name: '도전', scene: true } };   // modes = 열림 장면만(잠금 자체는 예전대로 modes.js MODES.open)
/* v69 N12 방치 보상 '신전의 공물'(호흡-하루: 다시 들어올 이유). ★숫자는 임시값 — 오너 확인 필요(카드 · 성장 설계와 함께 정한다). 여기 한 곳만 바꾸면 된다.
   챕터 1을 깬 뒤부터 시간이 흐르는 만큼 쌓이고(앱을 꺼 둔 동안도) capH 시간에서 멈춘다. 깬 챕터 수(보통 + 어려움, Meta.clearedN)가 많을수록 많이 쌓인다.
   어림: 챕터 1만 깬 사람 8시간 = 골드 320(챕터 1 한 판 ≈ 380) + 두루마리 4장 */
const IDLE = { capH: 8, minMin: 10, goldH: c => 40 + 30 * Math.max(0, c - 1), scrollEveryH: 2 };
const TALENTS = [
  { id: 'atk', name: '신의 힘', desc: '공격력 +2', icon: 'cur_power', cost: l => 120 + l * 90, max: 30, effect: l => ({ atk: l * 2 }) },
  { id: 'hp', name: '신의 몸', desc: '체력 +8', icon: 'armor_a', cost: l => 120 + l * 90, max: 30, effect: l => ({ hp: l * 8 }) },
  { id: 'shard', name: '수집가', desc: '파편 획득 +3%', icon: 'cur_shard', cost: l => 200 + l * 140, max: 15, effect: l => ({ shardPct: l * .03 }) },
  { id: 'gold', name: '전리품', desc: '판 보상 골드 +5%', icon: 'cur_gold', cost: l => 200 + l * 140, max: 15, effect: l => ({ goldPct: l * .05 }) },
  { id: 'crit', name: '날카로운 눈', desc: '치명타 확률 +1%', icon: 'ring_b', cost: l => 300 + l * 180, max: 15, effect: l => ({ crit: l * .01 }) },
  { id: 'heal', name: '암브로시아', desc: '판 시작 시 체력 +1% 회복', icon: 'amulet_a', cost: l => 300 + l * 180, max: 10, effect: l => ({ waveHeal: l * .01 }) },
];

/* ───── 상자. rate = { 등급 번호: 확률 } (v36: 0 일반 · 1 고급 · 2 희귀 · 3 에픽). 전설 이상은 합성으로만 ─────
   2026-11-06 상자마다 나오는 것을 나눴다(궁수의 전설 2: 은 상자 = 낮은 등급, 흑요석 = 전 부위 51/37/12, 신화석 = 회차마다 바뀌는 세트).
   slots = 나올 수 있는 부위, scroll = 뽑을 때마다 함께 주는 두루마리 [확률, 최소, 최대], shard = 신 조각 [확률, 개수],
   featured = 회차마다 바뀌는 '이번 신'의 무기·조각 확률이 오른다 */
const CHESTS = [
  { id: 'silver', name: '실버 상자', icon: 'chest_silver', cur: 'gold', one: 800, ten: 7200, rate: { 0: .3, 1: .55, 2: .15 }, slots: ['amulet', 'ring', 'helm', 'armor', 'boots'], scroll: [1, 1, 3], shard: [0, 0], free: 8 * 3600, tint: '#2e5f8e',
    desc: '방어구·장신구와 강화 두루마리. 무기는 나오지 않습니다', note: '일반~희귀 방어구와 장신구가 나오고, 뽑을 때마다 강화 두루마리 1~3장을 함께 줍니다.' },
  { id: 'obsidian', name: '흑요석 상자', icon: 'chest_obsidian', cur: 'gem', one: 150, ten: 1350, rate: { 1: .51, 2: .37, 3: .12 }, slots: ['weapon', 'amulet', 'ring', 'helm', 'armor', 'boots'], scroll: [.3, 1, 2], shard: [.25, 6], free: 24 * 3600, pity: 10, tint: '#4a2670',
    desc: '모든 부위 장비와 신의 조각. 10회 안에 에픽 확정', note: '6부위 장비가 모두 나옵니다. 25% 확률로 신의 조각 6개를 함께 줍니다.' },
  { id: 'prism', name: '환채석 상자', icon: 'chest_prism', cur: 'gem', one: 400, ten: 3600, rate: { 2: .7, 3: .3 }, slots: ['weapon'], scroll: [0, 0, 0], shard: [.4, 10], featured: .5, pity: 5, tint: '#a0621a',
    desc: '신 전용 무기만 나옵니다. 이번 회차 신의 무기 확률 50%', note: '희귀 이상 신 전용 무기만 나옵니다. 절반은 이번 회차 신의 무기이고, 40% 확률로 그 신의 조각 10개를 함께 줍니다. 이번 회차 신은 3일마다 바뀝니다.' },
];
const FEATURE_DAYS = 3;

/* ───── 적. 그림은 assets/mon. 위가 어두운 덩어리는 밟아도 되고, 진홍 가시·보랏빛 그림자는 밟으면 다친다 ───── */
/* 가시를 위로 늘려 그림이 커진 프레임: 위쪽으로 늘린 칸 수. 몸 크기는 그대로 그린다(tools/mon_rules.py가 만든다) */
const MON_EXT = {"b1":{"leech_a":8,"leech_b":8,"shade_a":22,"shade_b":22},"b4":{"shade_a":22,"shade_b":22},"b5":{"shade_a":22,"shade_b":22},"b6":{"shade_a":22,"shade_b":22},"b2":{"leech_a":8,"leech_b":8,"shade_a":22,"shade_b":22},"b3":{"leech_a":8,"leech_b":8,"shade_a":22,"shade_b":22}};
/* v90 걸음 길이(흐름서 0-7 · M-31). hero = 달리기 4장 한 바퀴에 나아가는 px(그림의 두 발 벌림 23px × 2걸음 × 뜀 1.8), crawl · fly = 몬스터 키의 몇 배를 가면 한 바퀴인가, hover = 제자리 날갯짓 빠르기(예전의 몇 배) */
const GAIT = { hero: 84, crawl: .8, fly: 2.4, hover: .75 };
const ENEMY = {
  mound: { hp: 20, r: 13, stomp: true, gem: 6, dmg: 20, h: 30, frames: ['mound_a', 'mound_b'], rate: 5, col: ['#2b1626', '#7a5a70'] },
  tick: { hp: 30, r: 14, stomp: true, shield: true, gem: 10, dmg: 20, h: 32, frames: ['tick_a'], rate: 0, col: ['#c8bfa9', '#2b1626'] },
  eye: { hp: 20, r: 12, stomp: true, gem: 6, dmg: 20, h: 44, frames: ['eye_a', 'eye_b'], rate: 5, col: ['#2b1626', '#e8dfc9'] },
  sac: { hp: 30, r: 15, stomp: true, gem: 8, dmg: 20, h: 44, frames: ['sac_a'], rate: 0, col: ['#2b1626', '#e88a80'] },
  urchin: { hp: 30, r: 14, stomp: false, gem: 10, dmg: 25, h: 44, frames: ['urchin_a'], rate: 0, col: ['#2b1626', '#c23c62'] },
  leech: { hp: 20, r: 12, stomp: false, gem: 8, dmg: 25, h: 32, frames: ['leech_a', 'leech_b'], rate: 3, col: ['#2b1626', '#c23c62'] },
  shade: { hp: 26, r: 13, stomp: false, gem: 10, dmg: 25, h: 46, frames: ['shade_a', 'shade_b'], rate: 4, ghost: true, col: ['#3a2358', '#d27ae0'] },
  spit: { hp: 34, r: 14, stomp: true, gem: 12, dmg: 20, h: 38, frames: ['spit_a', 'spit_b'], rate: 0, col: ['#2b1626', '#e88a80'] },
  bat: { hp: 10, r: 9, stomp: true, gem: 3, dmg: 15, h: 24, frames: ['bat_a', 'bat_b'], rate: 9, col: ['#2b1626', '#7a5a70'] },
};

/* ───── 챕터별 몬스터 능력(2026-11-06) ─────
   궁수의 전설 2처럼 같은 종이라도 챕터가 바뀌면 다른 능력을 쓴다(같은 몬스터가 등급이 오르면 탄 수·방향·분열이 는다).
   챕터 안 웨이브 1→2→3으로 갈수록 능력을 가진 개체가 늘고, 웨이브 2부터 강화 개체(크고 붉은 기운, 체력 2.4배, 능력 강화)가 섞인다.
   능력 이름 → monskill.js. shot 조준 1발 / fan 부채꼴 3발 / spike 십자 4방향 / drip 벽에서 물방울 / lob 포물선 독(떨어진 곳에 장판)
   laser 가로 광선 / dash 붉은 선 예고 뒤 돌진 / blink 사라졌다가 내 앞에 나타남 / charge 같은 발판에서 돌진
   죽을 때: split 작은 2마리로 분열 / ring 0.35초 뒤 사방으로 탄 / burn 불 장판 */
const MON_SKILL = {
  b1: { eye: 'shot', sac: 'ring' },
  b2: { eye: 'shot', leech: 'drip', bat: 'dash', shade: 'blink', sac: 'split' },
  b3: { urchin: 'spike', spit: 'fan', mound: 'burn', sac: 'ring', tick: 'charge' },
  b4: { eye: 'fan', sac: 'split', bat: 'dash', urchin: 'spike', tick: 'charge', leech: 'drip' },
  b5: { spit: 'lob', mound: 'split', sac: 'ring', leech: 'drip', eye: 'shot', bat: 'dash' },
  b6: { shade: 'blink', eye: 'laser', urchin: 'spike', bat: 'dash', spit: 'fan', mound: 'burn' },
};
/* v63(2026-11-26 밤) 챕터 1 → 2 난이도 계단(호흡보고: 챕터 2 첫 판 받는 피해가 분당 약 490 = 챕터 1 끝의 6배, 원인 1위 그림자).
   shade2 = 챕터 2에서 그림자 비율 배수(판 1 · 2 / 4 · 5 / 그 뒤), shadeTaste = 챕터 1 마지막 전투 판에 미리 섞는 그림자 무게, wi2 = 챕터 2 판별 능력 · 강화 단계(원래 [0,1,1,2,2,...]), skill2 = 챕터 2 첫 두 판 능력 개체 비율 배수 */
const CLIFF = { shade2: [.3, .6, 1], shadeTaste: 1, wi2: [0, 0, 0, 1, 1, 1, 1, 2, 2], skill2: .6, dmg: [.65, .8],
  // v70(2026-12-02 밤, 오너 허락) 챕터 2 → 3 계단: 보통 챕터 3에만. [판 1 · 2, 판 4 · 5, 그 뒤] — dmg3 = 괴물 피해 배수, shade3 · urchin3 = 그림자 · 가시 성게 비율 배수, wall3 = 가시 장벽 확률 배수, space3 = 공중 괴물 간격 배수(클수록 성김, 1.4 = 챕터 2 첫 판 간격), wi3 = 판별 능력 · 강화 단계, skill3 = 첫 두 판 능력 개체 비율 배수
  // v74(2026-12-09, 오너 답 아이템 14) 판 1 · 2 몫만 예전(v70 전) 쪽으로 20% 되돌림 — 몬스터 피해 -10%(v72) 뒤 챕터 3 첫 두 판이 챕터 2 첫 판보다 쉬워서. 50%면 2판까지 통과 0/60이라 20%(stair.py 두 시드, 출시점검/계단_되돌림_2026-12-09.md). 판 4 · 5와 그 뒤는 그대로
  dmg3: [.466, .5, 1], shade3: [.6, .5, 1], urchin3: [.4, .25, 1], wall3: [.36, .5, 1], space3: [1.4, 1.3, 1], wi3: [0, 0, 0, 1, 1, 1, 1, 2, 2], skill3: .6,
  // v93(2026-12-23 밤) 챕터 1: 가시 성게(못 밟는 괴물)가 모든 방식에서 피해 1위(21~29%)라 밟기로 놀 수가 없었다 → [판 1 · 2, 판 4 · 5, 그 뒤] 성게 비율 · 가시 장벽 확률 배수. 준 자리는 밟을 수 있는 괴물이 채운다
  urchin1: [1, .5, .5], wall1: [1, .4, .4],   /* v98 8판도 절반: '서둘러 내려감'이 받는 피해의 50%가 못 밟는 성게였고(다른 방식 35%) 지는 판도 8 · 9판에 몰렸다 */ space1: [1, 1, .9], space2: [1, 1, .9],
  // v97 챕터 1이 목표(40~60%)보다 쉬워져(67%) 4판 · 8판 괴물 피해만 조금 올림. 괴물을 더 촘촘히 놓는 것은 밟을 것이 늘어 오히려 쉬워진다(재 봄)
  dmg1: { 2: 1.4, 4: 1.75, 5: 1.2, 6: 1.4, 8: 1.55 },   /* v103 보스가 숨을 고르며 밟을 틈을 주게 되어(BREATHE) 보스 앞 판의 괴물을 올려 맞춤. 목표보다 쉽던 2 · 4 · 6 · 8판부터 */   /* v98 성게를 줄인 만큼 · 너무 쉽던 4판 */ dmg2: { 4: .9, 5: .95, 8: 1.12, 9: 1.12 } /* v115 챕터 2가 v100보다 어려워져(기준 봇 57 → 46%, 보스에서 지는 비율 13 → 31%) 챕터 3보다도 어려웠음 → 막판 · 보스를 낮춤 */, dmg3x: { 8: 1.12 },
  // v97-night(2026-12-25 밤, 오너 카드 1) 보통 챕터 4~6 앞쪽 판. 챕터 3을 막 깬 성장으로 챕터 4에 들어가면 360판 중 359판이 첫 판에서 졌다 → 판마다 피해 배수(없는 판 = 예전 dmg), wiE = 판별 능력 · 강화 단계, spaceE = 괴물 간격 배수, mixE = 그림자 · 가시 성게 · 가시 장벽 배수, gapE = 챕터 4 가시 바닥 틈에 더할 칸([판 1 · 2, 판 4 · 5, 그 뒤]). 도전 모드(장어가 1판 번호를 쓴다) · 어려움에는 안 들어간다
  dmgE: { 4: { 1: .3, 2: .34, 4: .7, 5: .88, 8: 1.12 } /* v119 지형 덩어리를 넣으니 조금 쉬워져(49 → 57%) 4 · 5 · 8판을 10% 안팎 더 아프게 */, 5: { 1: .22, 2: .235, 4: .35, 5: .43 }, 6: { 1: .15, 2: .18, 4: .33, 5: .48, 8: 1.1, 9: 1.2 } /* v104 v102에서 챕터 6을 너무 낮췄음: 봇 한 도전의 시간 한도(8분)에 걸려 '40번 못 깸'으로 보였는데, 한도를 풀면 첫 도전에 깸 → 다시 올려 3 · 8 · 27번 */ },
  wiE: [0, 0, 0, 1, 2, 2, 2, 2, 2], spaceE: [1.4, 1.2, 1], mixE: [.4, .55, 1], gapE: [1, 0, 0] };   // v97 챕터 2 8판 · 보스 피해(보스에서 지는 비율 10 → 19%, 목표 15~28%)   // dmg = 보통 챕터 2~6에서 판 1 · 2 / 4 · 5의 괴물 피해 배수(그 뒤 1)
const cliffE = w => { const c = chapterOf(w); return c > 2 && c < 6 && !game.mode; };   // v98 앞쪽 판 계단이 걸리는 보통 챕터 4~6
const cliffStep = w => { const s = stageOf(w); return s <= 2 ? 0 : s <= 5 ? 1 : 2; };
const cliffDmg = w => { const c = chapterOf(w), i = cliffStep(w); const m = !!game.mode;   /* v97 새로 올린 몫(dmg1 · dmg2)은 도전 모드(봉인전 · 장어 · 끝없는 낙하)에 넣지 않는다 */ return c === 0 ? !m && CLIFF.dmg1[stageOf(w)] || 1 : c === 1 && !m && CLIFF.dmg2[stageOf(w)] ? CLIFF.dmg2[stageOf(w)] : c < 1 || c > 5 ? 1 : c === 2 ? CLIFF.dmg3[i] * (!m && CLIFF.dmg3x[stageOf(w)] || 1) : !m && CLIFF.dmgE[c + 1] && CLIFF.dmgE[c + 1][stageOf(w)] ? CLIFF.dmgE[c + 1][stageOf(w)] : i < 2 ? CLIFF.dmg[i] : 1; };
const shadeRamp = w => chapterOf(w) === 1 ? CLIFF.shade2[cliffStep(w)] : chapterOf(w) === 2 ? CLIFF.shade3[cliffStep(w)] : cliffE(w) ? CLIFF.mixE[cliffStep(w)] : 1;
const urchinRamp = w => chapterOf(w) === 0 ? CLIFF.urchin1[cliffStep(w)] : chapterOf(w) === 2 ? CLIFF.urchin3[cliffStep(w)] : cliffE(w) ? CLIFF.mixE[cliffStep(w)] : 1, wallRamp = w => chapterOf(w) === 0 ? CLIFF.wall1[cliffStep(w)] : chapterOf(w) === 2 ? CLIFF.wall3[cliffStep(w)] : cliffE(w) ? CLIFF.mixE[cliffStep(w)] : 1, spaceRamp = w => { const k = ['space1', 'space2', 'space3'][chapterOf(w)]; return k ? CLIFF[k][cliffStep(w)] : cliffE(w) ? CLIFF.spaceE[cliffStep(w)] : 1; };   // v93 챕터 1 · 2 막판(8판)은 괴물 간격 0.9배(약 11% 더) — 막판에 몰아치게
/* v118(2026-12-30 밤, 36번 문서 카드 3 · 영상 '새 적은 혼자 → 짝 → 섞어서') 등장 순서표. 보통 챕터 1 · 2의 본 게임에만(도전 · 끝없는 낙하 · 어려움 · 샛길은 그대로).
   판마다 air = 공중 괴물 무게, ground = 땅 괴물 무게, wall = 가시 장벽 확률 배수, sk = 능력을 쓸 수 있는 종(없으면 예전대로), neu = 이 판에서 처음 나오는 것, pal = 그 짝이 되는 아는 괴물.
   neu가 있는 판은 마리 수를 줄이고(few = 간격 배수), 앞쪽 first 구간에는 neu와 pal만 나온다. 매번 같은 뼈대라 '판마다 성격 흔들기'와는 다르다. 없는 판(9판 등)은 예전 무게표 */
const INTRO = { on: [1],   // 켠 챕터(0부터). true = 둘 다
  few: 1.15, first: .34, neuRate: .7, soft: .4,   // neuRate = 새 능력은 그 판에서 적어도 이만큼의 개체가 쓴다(열에 둘만 쓰면 배울 수가 없다). soft = 새 괴물은 소개하는 판에서만 이만큼만 아프다, dmg = 그 판 괴물 피해 배수(종류를 줄인 만큼 아는 괴물이 더 아프게, v119)
  // v119(2026-12-31 밤) 챕터 1은 배우는 1 · 2판만 순서대로(셋 → 가시 성게), 4판부터는 예전 표. 챕터 2는 능력이 8판에 몰아 나오던 것을 판마다 하나씩. air가 없는 판 = 예전 무게표 그대로
  0: {
    1: { air: { eye: 4, bat: 3 }, ground: { mound: 1, tick: 0, spit: 0 }, wall: 0, dmg: 1.2 },
    2: { air: { eye: 4, bat: 3, urchin: 2 }, ground: { mound: 1, tick: 0, spit: 0 }, wall: 0, dmg: 1.15, neu: 'urchin', pal: 'eye' },
    4: { soft: ['sac', 'leech', 'tick', 'spit'] }, 8: { soft: ['shade'] },   // 종류 · 비율은 예전 표 그대로(여기를 줄이면 '서둘러 내려감'이 18 → 39~43%로 유리해졌다, 세 번 재 봄). 처음 보는 것만 덜 아프게
  },
  1: {
    1: { air: { eye: 4, bat: 4, sac: 3, urchin: 1, shade: 2 }, wall: 0, sk: ['shade'], neu: 'shade', pal: 'eye' },
    2: { air: { eye: 4, bat: 4, sac: 3, urchin: 1, shade: 1, leech: 3 }, wall: 0, sk: ['shade', 'leech'], neu: 'leech', pal: 'eye' },
    4: { air: { eye: 4, bat: 4, sac: 3, urchin: 2, shade: 2, leech: 3 }, sk: ['shade', 'leech', 'eye'], neu: 'eye', pal: 'bat' },
    5: { air: { eye: 4, bat: 5, sac: 3, urchin: 2, shade: 2, leech: 3 }, sk: ['shade', 'leech', 'eye', 'bat'], dmg: 1.12, neu: 'bat', pal: 'eye' },
    8: { air: { shade: 4, eye: 4, leech: 3, urchin: 2, bat: 4, sac: 3 }, dmg: 1.12, soft: ['sac'] },
  },
};
const introOf = w => { const g = game, c = chapterOf(w); return (INTRO.on === true || INTRO.on && INTRO.on.includes(c)) && c < 2 && !g.mode && !g.fall && INTRO[c][stageOf(w)] || null; };
/* v119(2026-12-31 밤, 오너 '판마다 성격 주기는 좋은데') 판 성격: 보통 챕터 전투 판마다 하나를 뽑아 괴물 종류의 무게를 바꾼다(up = 1.3배, 나머지 0.7배). 위험 합(괴물 경험치 합)은 base에 맞춰 ±5% 안(play.js buildWave).
   on = 켠 챕터(0부터). 등장 순서표가 새 괴물을 소개하는 판은 절반 세기(intro), 새 괴물과 짝만 나오는 앞쪽 구간은 그대로. 도전 · 끝없는 낙하 · 장어 · 어려움 · 갈림 포탈 판은 그대로. 알림 글자는 띄우지 않는다. 끄기 = 주소 ?vibe=old
   base = 성격 없는 판 200개의 위험 합 평균(tools/sim/vibe_base.py로 다시 잰다. 괴물 표나 간격을 바꾸면 꼭 다시) */
const VIBE = { on: [1, 2, 3], k: .3, intro: .5, tries: 6, tol: .03, force: null,
  list: [
    { id: 'bats', name: '박쥐 떼', kinds: ['bat'] }, { id: 'eyes', name: '눈알', kinds: ['eye'] }, { id: 'sacs', name: '주머니', kinds: ['sac'] },
    { id: 'ground', name: '땅 괴물', kinds: ['ground'] }, { id: 'stone', name: '돌밭', tiles: [.18, .68, .78, .86] },   // 괴물 비율은 보통, 부서지는 돌이 28 → 50%
  ],
  ch: { 2: ['bats', 'sacs', 'ground', 'stone'], 3: ['bats', 'eyes'] },   // 그 챕터에서 쓰는 성격(없으면 모두). 고정해서 잰 승률이 다른 것과 10%p 넘게 벌어진 것은 뺐다: 챕터 3 눈알 44%(나머지 51~58), 챕터 4 주머니 38%(박쥐 52 · 눈알 44). 챕터 4는 발판이 없어 땅 · 돌은 못 씀
  base: { 0: { 1: 65, 2: 70, 4: 74, 5: 79, 8: 105 }, 1: { 1: 46, 2: 46, 4: 54, 5: 57, 8: 72 }, 2: { 1: 122, 2: 124, 4: 146, 5: 151, 8: 221 }, 3: { 1: 195, 2: 195, 4: 244, 5: 263, 8: 314 }, 4: { 1: 157, 2: 159, 4: 193, 5: 204, 8: 244 }, 5: { 1: 129, 2: 129, 4: 156, 5: 161, 8: 200 } },
  baseIntro: { 0: { 1: 60, 2: 60, 4: 74, 5: 79, 8: 105 }, 1: { 1: 37, 2: 38, 4: 45, 5: 46, 8: 71 } },   // 등장 순서표가 켜진 판의 기준값
};
const vibeBase = w => (introOf(w) ? VIBE.baseIntro : VIBE.base)[chapterOf(w)][stageOf(w)];
const vibeK = (V, k) => !V || !V.kinds ? 1 : 1 + (V.kinds.includes(k) ? 1 : -1) * VIBE.k * V.m;
function vibeOf(w) {
  const g = game, c = chapterOf(w), s = stageOf(w), off = typeof location !== 'undefined' && /[?&]vibe=old/.test(location.search);
  if (off || c > 5 || !VIBE.on.includes(c) || !VIBE.base[c] || g.mode || g.fall || g.fk || STAGE_PLAN[s - 1] !== 'fight') return null;
  const N = introOf(w), m = N && N.neu ? VIBE.intro : 1, B = BIOMES[c].enemies, has = k => k === 'ground' ? 1 : N && N.air ? N.air[k] : B[k];
  const L = VIBE.list.filter(v => (!VIBE.ch[c] || VIBE.ch[c].includes(v.id)) && (!v.kinds || v.kinds.some(has))).map(v => ({ ...v, m })); if (VIBE.force) return L.find(v => v.id === VIBE.force) || { id: 'plain' };
  // 한 도전 안에서는 겹치지 않게: 도전 씨앗으로 섞은 차례에서 전투 판 순서대로 뽑는다
  const R = rng(g.seed * 31 + c * 977 + 5), o = L.map(v => [R(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]), n = STAGE_PLAN.slice(0, s - 1).filter(k => k === 'fight').length;
  return o[n % o.length];
}
const MON_SKILL_RATE = [.3, .6, .9];          // 챕터 안 웨이브 1·2·3에서 능력을 가진 개체 비율. 챕터 1은 기본 행동만 익히는 챕터라 능력이 없다(MON_SKILL.b1은 심층 챕터 7에서 쓴다)
const ELITE = { rate: [0, .08, .16], hp: 2.4, size: 1.3, gem: 3 };
/* 재사용 대기(초)와 강화 개체일 때 바뀌는 값 */
const SKILL_DEF = {
  shot: { cd: 2.6, col: '#ff9a8a' }, fan: { cd: 2.9, col: '#ffb070' }, spike: { cd: 3, col: '#ff7a9a' }, drip: { cd: 2.3, col: '#c8e060' },
  lob: { cd: 3.2, col: '#c8e060' }, laser: { cd: 3.4, col: '#ff5aa0' }, charge: { cd: 2.4 }, blink: { cd: 3.4, col: '#d27ae0' },
  dash: {}, split: {}, ring: { col: '#ff9a8a' }, burn: { col: '#ff8a3a' },
};

/* ───── 맵 6종: 1~3 심연 계열, 4~6 새 계열 ───── */
const BIOMES = [
  { id: 'b1', name: '무너진 올림포스', sub: '신들의 집이 무너진 밤', ink: '#2a2238', tint: 'rgba(120,150,255,', fog: 'rgba(170,185,255,.20)', door: '#ffd98a',
    enemies: { mound: 5, eye: 4, sac: 3, urchin: 2, bat: 3, tick: 2, leech: 2, spit: 1, shade: 0 }, boss: 0, bits: '#c9c3d8' },
  { id: 'b2', name: '스틱스 강', sub: '죽은 자의 강이 흐르는 동굴', ink: '#14272a', tint: 'rgba(120,255,200,', fog: 'rgba(150,255,210,.16)', door: '#a8ffd8',
    enemies: { shade: 4, eye: 4, leech: 3, urchin: 2, bat: 4, mound: 3, sac: 3, tick: 2, spit: 2 }, boss: 1, bits: '#b5c4bc' },
  { id: 'b3', name: '타르타로스', sub: '티탄을 가둔 가장 깊은 곳', ink: '#2a1414', tint: 'rgba(255,150,90,', fog: 'rgba(255,170,120,.18)', door: '#ffb070',
    enemies: { urchin: 4, spit: 3, tick: 3, shade: 2, bat: 4, leech: 3, mound: 3, eye: 3, sac: 2 }, boss: 2, bits: '#c9a597' },
  { id: 'b4', name: '코키토스', sub: '눈물이 얼어붙은 강', ink: '#10202e', tint: 'rgba(140,210,255,', fog: 'rgba(170,225,255,.18)', door: '#bfe8ff',
    enemies: { eye: 5, urchin: 4, bat: 4, mound: 3, leech: 3, tick: 3, sac: 2, shade: 3, spit: 2 }, boss: 3, bits: '#a8d4ee' },
  { id: 'b5', name: '썩은 엘리시온', sub: '썩어 버린 낙원', ink: '#1a2212', tint: 'rgba(190,220,90,', fog: 'rgba(200,225,110,.16)', door: '#e4f08a',
    enemies: { spit: 5, sac: 4, mound: 4, tick: 3, urchin: 3, bat: 3, leech: 3, eye: 2, shade: 2 }, boss: 4, bits: '#b6c070' },
  { id: 'b6', name: '에레보스', sub: '태초의 어둠', ink: '#160f26', tint: 'rgba(190,120,255,', fog: 'rgba(200,150,255,.16)', door: '#e0b8ff',
    enemies: { shade: 5, urchin: 4, bat: 4, eye: 4, leech: 3, spit: 3, tick: 3, mound: 2, sac: 2 }, boss: 5, bits: '#b49ad8' },
];
/* 보스(2026-11-06 개편): 보스마다 대표 기술(sig)이 따로 있고, 공통 기술은 조금만 섞는다. p2 = 체력 절반 아래에서 더해지는 기술(궁수의 전설 2: 2단계에 소환·패턴 추가).
   minion = 소환할 때 부르는 몬스터. 대표 기술: inhale 빨아들이기 / spiral 회전 탄막 / toll 틈 있는 고리 3겹 / geyser 용암 기둥 박동 / icicle 고드름 비 / spore 포자 장판 / brood 새끼 낳기 / blink 순간이동 폭발 / orbs 유도 구슬 / dark 어둠 */
const BOSSES = [
  { name: '심연의 입', sub: '올림포스를 삼킨 것', frames: ['b1_shut', 'b1_open'], w: 150, h: 112, col: ['#2b1626', '#e8dfc9', '#e88a80'], sig: '빨아들이기', weights: { inhale: 4, hop: 3, spit: 2, erupt: 2 }, p2: { summon: 2, inhale: 1 }, fury: 'bite', minion: 'mound', hpMul: 1 },
  { name: '망자의 종', sub: '스틱스 밑바닥을 떠도는 것', frames: ['b2_shut', 'b2_open'], w: 150, h: 130, col: ['#123036', '#a8ffd8', '#5ad8a8'], sig: '종소리', weights: { toll: 4, spiral: 3, laser: 2, dive: 1 }, p2: { summon: 2, spiral: 1 }, fury: 'slam', furyAt: .7, minion: 'shade', hpMul: 1.25, float: true, laser: 'v', split: 'star' },
  { name: '티탄의 심장', sub: '아직도 뛰고 있다', frames: ['b3_shut', 'b3_open'], w: 150, h: 130, col: ['#3a1212', '#ff9a50', '#c23c1e'], sig: '박동', weights: { geyser: 4, laser: 3, floor: 2, ring: 2 }, p2: { split: 3, geyser: 1 }, minion: 'bat', hpMul: 1.55, laser: 'h', split: 'cross', float: true },   // v31: 바닥에만 있지 않고 떠서 오르내린다(뛰기 hop → 박동 고리 ring)
  { name: '얼어붙은 왕', sub: '코키토스 얼음 속에서 눈을 뜬 것', frames: ['b4_shut', 'b4_open'], w: 150, h: 130, col: ['#12263a', '#bfeaff', '#5ad0f0'], sig: '고드름 비', weights: { icicle: 4, sweep: 3, ring: 2, erupt: 1 }, p2: { split: 3, icicle: 1 }, minion: 'bat', hpMul: 1.3, laser: 'h', split: 'cross' },
  { name: '썩은 어머니', sub: '낙원을 먹어 치운 곰팡이', frames: ['b5_shut', 'b5_open'], w: 160, h: 130, col: ['#1e2610', '#e4f08a', '#b8d040'], sig: '포자', weights: { spore: 4, spit: 2, hop: 2, brood: 2 }, p2: { brood: 2, spore: 1 }, minion: 'sac', hpMul: 1.4, split: 'star' },
  { name: '첫 번째 어둠', sub: '빛이 생기기 전부터 있던 것', frames: ['b6_shut', 'b6_open'], w: 160, h: 140, col: ['#160f26', '#e8ccff', '#b070f0'], sig: '순간이동', weights: { blink: 4, orbs: 3, laser: 2, split: 2 }, p2: { dark: 3 }, minion: 'shade', hpMul: 1.5, float: true, laser: 'v', split: 'star' },
];

/* v33(2026-11-16) 신성 폭주: 몬스터를 땅에 닿지 않고 combo번 밟을 때마다 켜진다(이미 켜져 있으면 시간을 다시 가득).
   dur = 기본 지속(초, 장비 '신성 폭주 지속'·카드 '신성 과부하'로 늘어남), blink = 꺼지기 몇 초 전부터 깜박일지, beat = '빠빰'의 두 박 사이(초) */
const HIGH = { combo: 5, dur: 8, blink: 3, beat: .17 };
/* 샛길 문: 웨이브마다 최대 1개, 보스 웨이브에는 없다. 파편이 모인 뒤 만나도록 웨이브 뒤쪽에 둔다.
   mini = 문이 함정(중간 보스)일 확률. 겉모습은 보통 문과 같다 */
const DOOR = { chance: .8, from: .6, to: .88, mini: .16 };
/* v81 N10 갈림 포탈(디버그 '갈림 포탈'을 켰을 때만, 흐름서 M-24) — 임시값, 오너 확인 필요. at = 갈림이 생기는 판(챕터 안 번호), x = 두 포탈 자리(화면 폭 비율), eliteHp = 정예 판 괴물 체력 배율, rooms = 오른쪽 포탈에 나올 샛길 방 */
const FORK = { at: [1, 2, 4], x: [.28, .72], eliteHp: 1.3, rooms: ['shop', 'treasure', 'altar', 'spring'], img: { elite: 'trap', shop: 'shop', treasure: 'treasure', altar: 'altar', spring: 'spring', wheel: 'treasure', nymph: 'spring' } };   // 2026-11-06 함정 10% → 16%
/* 중간 보스: 그 챕터 보스의 작은 판. 움직임은 진짜 보스와 같은 속도, 공격은 약하다.
   power = 피해 배율, tempo = 공격 박자 배율(예고·탄속·대기), hp = 진짜 보스 체력 대비, minShots = 최소 몇 발을 맞혀야 잡히는지 */
/* v91(2026-12-23 오너 '작은 티탄이 캐릭터보다 위에 있어 타격이 안 된다'): 떠 있는 보스(망자의 종 · 티탄의 심장 · 첫 번째 어둠과 그 작은 판)의 높이 규칙.
   ★2026-12-24 오너: 늘 내려와 있는 것이 아니라 '아래 구역(맨 아래 줄 + 위로 2칸)'에서 노는 시간이 약 70%, 나머지 30%는 더 높이 올라가거나 무작위. 위에 있을 때는 치기 어렵고(뿔 · 황소가 있으면 쉬움), 숨 고를 때 아래로 내려온다.
   zone = 아래 구역 높이(발이 바닥에서 zone px 안 = 2칸), share = 아래에서 보낼 몫(실제로 지난 시간을 재서 맞춘다. 공격이 위로 데려가는 시간이 있어 0.78로 두어야 실제 70% 이상이 된다), seg = [아래, 위]에 한 번 머무는 초 [최소, 더하기]
   ① 아래에서는 낮게 떠다니고(low = 발이 바닥에서 뜨는 높이 px) ② 몫이 남을 때만 높이 오르고
   ③ 주인공보다 위에 up초 넘게 못 있고(내려온다) ④ 공격을 마치면 바닥에 내려앉아 rest초 쉰다(그동안 밟기 · 쏘기 1.25배, 부딪혀도 안 다침).
   2026-12-24 오너가 a(보스가 내려옴)로 확정 → b(들이받기) · c(위로 쏘기) 시안 스위치는 없앴다. 뿔 · 황소 카드(들이받기)를 고르면 위에 있는 보스도 칠 수 있다(boss.js) */
const FLOAT = { low: [6, 64], zone: 80, share: .78, seg: [[1.7, 1.3], [1.2, .9]], up: 2.4, rest: { mini: 1.5, boss: 1.2 } };
const MINI = { power: .4, tempo: .55, hp: .55, minShots: 24,
  byBoss: [
    { n: 1, scale: .48, weights: { hop: 3, inhale: 2, spit: 2 } },
    { n: 1, scale: .48, weights: { toll: 3, spiral: 2 } },
    { n: 2, scale: .384, weights: { geyser: 2, spit: 2, hop: 2 } },
    { n: 1, scale: .48, weights: { icicle: 3, ring: 2, sweep: 1 } },
    { n: 3, scale: .32, weights: { spore: 2, hop: 3 } },
    { n: 2, scale: .384, weights: { blink: 3, laser: 1 } },
  ] };

/* ───── 판 구성(2026-11-06 v21) ─────
   v61 챕터 = 9판: 전투 → 전투 → 휴식 → 전투 → 전투 → 중간 보스 → 휴식 → 전투 → 보스. 보스를 잡으면 챕터 클리어로 판이 끝난다(궁수의 전설 2처럼 챕터 단위).
   예전에는 3판마다 보스였다(사용자: 보스가 너무 빨리 나온다). 휴식 판 = 행운의 룰렛·님프의 샘·황금 낙하(rest.js).
   챕터 12개: 1~6은 맵 6종, 7~12는 같은 맵의 '심층'(더 어둡고, 능력·강화 몬스터가 많고, 더 단단하다).
   g.wave = 통산 판 번호(챕터 c의 s번째 판 = c*STAGES + s). 난이도는 판 번호가 아니라 난이도 단계 dlv로 잰다 */
const STAGES = 9, STAGE_PLAN = ['fight', 'fight', 'rest', 'fight', 'fight', 'mid', 'rest', 'fight', 'boss'];
/* 챕터는 0부터, 같은 종류의 판 순서는 1부터. 시험·디버그도 이 표를 따른다. */
function W(c, kind = 'fight', n = 1) {
  const stages = STAGE_PLAN.map((k, i) => k === kind ? i + 1 : 0).filter(Boolean);
  if (!Number.isInteger(c) || c < 0 || !stages[n - 1]) throw new RangeError('없는 챕터/판 종류');
  return c * STAGES + stages[n - 1];
}
/* v41 구역 규칙(zones.js): 챕터마다 하나. 테마에 맞췄다 — 2 스틱스 강 = 수중, 4 코키토스(얼음) = 가시 림보, 6 에레보스(어둠) = 지하묘지. 1 · 3 · 5는 기본 규칙(쉬어 가는 챕터).
   심연(7~12챕터)은 기본 없이 세 규칙이 돌아간다. 보스 판 · 휴식 판에는 규칙이 없다 */
const ZONE_PLAN = [null, 'water', null, 'spike', null, 'dark', 'spike', 'dark', 'water', 'dark', 'water', 'spike'];
const CHAPTERS = 12;
/* 휴식 판(rest.js): 어떤 휴식이 나올지와 룰렛 칸(w = 무게). 카드 칸은 희귀부터 사다리로 오른다 */
const REST = {
  pick: { wheel: .45, nymph: .3, gold: .25 },
  wheel: [
    { id: 'shard', name: '파편 주머니', icon: 'r_ruby', col: '#d8344e', w: 3, apply: p => { const n = 120 + game.chapter * 30; p.shards += n; game.shardTotal += n; } },
    { id: 'heal', name: '체력 40% 회복', icon: 'c_ambrosia', col: '#2f9e48', w: 2, apply: p => healBy(p.maxHp * .4) },
    { id: 'atk', name: '공격력 +8%', icon: 'c_heavy', col: '#d8572a', w: 2, apply: p => { p.atk = Math.round(p.atk * 1.08); } },
    { id: 'hp', name: '최대 체력 +20', icon: 'c_giant', col: '#b8306e', w: 2, apply: p => { p.maxHp += 20; p.hp += 20; } },
    { id: 'ammo', name: '탄창 +2', icon: 'c_mag', col: '#2f6fd8', w: 1.5, apply: p => { p.maxAmmo += 2; p.ammo = p.maxAmmo; } },
    { id: 'card', name: '신의 선물', icon: 'fall_card', col: '#9038d8', w: 1 }   /* v101 예전 'c_olympus'는 v30에서 뺀 카드라 그림이 없어 보라 칸이 늘 비어 있었다 */,
  ],
  nymph: [
    { id: 'heal', name: '회복의 샘', sub: '체력 60% 회복', icon: 'c_ambrosia', col: '#37b24d', glow: 'rgba(120,255,160,.45)', apply: p => healBy(p.maxHp * .6) },
    { id: 'power', name: '힘의 샘', sub: '공격력 +10%', icon: 'c_heavy', col: '#e0603a', glow: 'rgba(255,140,90,.45)', apply: p => { p.atk = Math.round(p.atk * 1.1); } },
  ],
};
const DEEP_SUB = ['무너진 신전 아래, 더 깊은 곳', '강바닥 아래의 강', '사슬이 끊어진 감옥', '눈물마저 얼어 버린 밑바닥', '썩은 뿌리가 엉킨 땅속', '어둠보다 오래된 어둠'];
const chapterOf = w => Math.floor((w - 1) / STAGES), stageOf = w => (w - 1) % STAGES + 1;
/* v43 어려움 모드: 챕터 7~12(예전 '심층')는 같은 섬의 어려움 판이다. 저장 · 챕터 번호는 그대로(어려움 n = 챕터 번호 6 + n).
   open = 보통 챕터를 몇 개 더 깨야 열리나(어려움 1은 보통 3), heart = 하트가 나올 확률 배율, trap = 함정 샛길 확률,
   gemFirst = 첫 클리어 보석 배율, epic = 보스 장비 영웅 등급 확률 배율. 구역 규칙(ZONE_PLAN)과 능력 · 강화 개체(monskill.js)는 예전 심층 그대로 */
/* v46 어려움 강화(2026-11-23 사용자 요청: 능력치만 센 것이 아니라 겉모습 · 몬스터 · 기믹 · 보상으로 구분되게)
   lvFrom · lvK = 난이도 단계: 어려움 n의 시작 단계 = ch × (lvFrom + (n-1) × lvK). 어려움 1 ≈ 보통 4 시작 수준(예전에는 보통 6 뒤에서 이어졌다) — 대신 아래 것들로 어렵다
   spacing = 적 사이 간격 배율(마릿수 약 +22%), rage = 분노 개체 비율(붉은 불길 · 이동 rageSpd배 · 피해 rageDmg배), shots = 능력 탄 추가 수, cd = 능력 쿨타임 배율
   wallTrap = 벽 턱이 가시 함정 턱이 될 확률, spikeDelay = 밟고 나서 가시가 솟기까지(초), spikeUp = 솟아 있는 시간, spikeCool = 다시 밟을 수 있을 때까지
   gold = 같은 섬 보통(줄이기 전) 골드의 배수, scroll · gem = 같은 섬 보통의 배수, epic · rare = 장비 등급 확률 배수 */
/* v49(사용자 요청): 어려움 n은 보통 n의 보스를 깨면 바로 열린다(예전: 보통 n+2 + 앞 어려움). 그래서 난이도 단계도 '같은 섬 보통 + 2챕터 수준'으로 다시 놓았다(lvFrom 2 · lvK 1: 어려움 1 = 보통 3 시작 수준 … 어려움 6 = 보통 6보다 2챕터 위) */
const HARDM = { open: 0, heart: .5, trap: .25, gemFirst: 3, epic: 3, rare: 2, gold: 3, scroll: 3, gem: 3, lvFrom: 2, lvK: 1, spacing: .82, rage: .3, rageSpd: 1.25, rageDmg: 1.15, shots: 1, cd: .85, wallTrap: .4, spikeDelay: 1.2, spikeUp: 1.4, spikeCool: .9 };
/* 심연석: 어려움에서만 나오는 재화. 전설 → 신화 · 신화 → S · S → SS 합성에 든다(need[지금 등급]).
   쓰임새를 최고 등급 합성으로 정한 까닭: 보통만 돌아서는 끝까지 못 가게 해 어려움에 갈 이유를 만들고, 이미 있는 합성 사다리에 얹어 새 화면 없이 바로 쓰인다
   얻기: 어려움 판을 넘을 때마다 wave개(버림), 보스 boss + 섬 번호, 첫 클리어 first → 완주 한 번에 어려움 1 = 6개 … 어려움 6 = 11개, 첫 클리어는 +10 */
const ABYSS = { name: '심연석', wave: .5, boss: 3, first: 10, need: { 4: 10, 5: 25, 6: 50 } };
const isHard = c => c >= BIOMES.length;
/* v90 챕터 별 3개(2026-12-23, 성장 묶음 4 A안 — 오너 확정, 설계 _기획/GOD FALL/32번, 흐름서 M-16). ★1 깨기 · ★2 맞은 횟수 n 이하로 깨기 · ★3 챕터마다 다른 시험. 도전마다 하나씩 따도 되고, 한 번 딴 별은 표를 바꿔도 빼앗지 않는다
   hurt = ★2 챕터별 맞은 횟수(어려움은 + hardHurt), third = ★3(kind: time 초 안 · high 신성 폭주 n번 · bossHurt 챕터 보스에게 n번 이하로 맞기)
   gem = 별마다 처음 한 번 보석(★1은 지금 첫 클리어 보상이 그 몫), box = 난이도마다 별 3개씩 모을 때 상자(big = 9 · 18번째). 어려움은 모두 hardMul배 */
const STAR = {
  hurt: [28, 30, 80, 120, 130, 150], hardHurt: 10,
  third: [{ kind: 'time', n: 330 }, { kind: 'high', n: 3 }, { kind: 'bossHurt', n: 3 }, { kind: 'high', n: 15 }, { kind: 'time', n: 570 }, { kind: 'bossHurt', n: 8 }],   // 값 = 봇 측정(2026-12-23, 출시점검/별조건_측정_2026-12-23.md). 제안서의 콤보 15(콤보는 5에서 멈춰 불가능) · 전설 없이(거의 저절로 됨)는 뺌
  gem: [0, 15, 25], hardMul: 1.5,
  box: { every: 3, rw: { gem: 20, scroll: 4 }, bigEvery: 9, big: { gem: 80, gear: 3 } },
};
const hardNeed = c => Math.min(BIOMES.length - 1, c - BIOMES.length + HARDM.open);   // v49: open 0 → 같은 섬의 보통   // 어려움 챕터 c가 열리려면 깨야 하는 보통 챕터 번호
const chapterInfo = c => { const B = BIOMES[c % BIOMES.length], deep = c >= BIOMES.length; return { B, deep, no: c % BIOMES.length + 1, name: (deep ? '어려움 · ' : '') + B.name, sub: deep ? DEEP_SUB[c % BIOMES.length] : B.sub }; };
/* 난이도 단계: 챕터 1~6은 예전 3판 구성과 같은 값(챕터 c의 첫 판 = 3c+1, 보스 = 3c+3)을 6판에 고르게 나눈다.
   심층(챕터 7~12)은 단계마다 DEEP_STEP씩 더 가파르다(tools/test/econ_v21.py 성장 시뮬레이션으로 정함) */
/* ch = 챕터 하나에 오르는 단계, deep = 심층에서 그 배율. econ_v21.py로 정했다(2026-11-06, 봇으로 잰 '깊을수록 자주 맞는 정도' 반영):
   하루 10판 기준 3챕터 1.5일, 6챕터 약 6일, 9챕터 약 12일, 12챕터 약 26일. 후반은 성장이 골드에 묶여 느려지므로 심층 기울기를 줄였다 */
const DIFF_STEP = { ch: 3.4, deep: .6 };
/* 몬스터 이동·탄 속도는 이 단계에서 멈춘다(6챕터 수준). 넘으면 그림자·외눈이 주인공(초당 235)보다 빨라져 피할 수 없다(bot_v21.py 측정, 2026-11-06) */
const MOVE_L_CAP = 16;
/* v93(2026-12-23 밤) 챕터 1 · 2의 중간 보스 · 보스가 너무 순했다(봇이 거기서 죽는 비율 0~1% · 5~12%, 목표 5~14% · 15~28%). 체력은 그대로 두고 공격 사이 쉼과 박자만. [챕터 1, 챕터 2], 없으면 1배
   mid = 중간 보스(6판): cool 쉼 배수 · tempo 공격 박자 · power 피해, boss = 보스(9판): cool 쉼 배수 · tempo 박자 배수. 함정 방 · 도전 · 챕터 3부터는 그대로 */
const BOSS_PACE = { midCool: [.3, .15], midTempo: [.9, 1.1], midPower: [.8, 1.2], cool: [.25, .15], tempo: [1.25, 1.1], rage: [.9, .9] };
const paceOf = (k, d = 1) => { const v = game.mode ? undefined : BOSS_PACE[k][chapterOf(game.wave)]; return v === undefined ? d : v; };
/* v97 후반 이어치기(흐름서 M-42, 오너 카드 1): 체력 at(보스 표의 furyAt이 먼저) 아래에서 처음 한 번은 꼭, 그 뒤로는 무게 w로 섞인다. n = 번 수, warn = 예고 띠 [첫 번째, 그 뒤] 초, rest = 끝나고 지치는 초, 처음 하는 사람의 첫 판은 firstN · firstWarn */
const FURY = { at: .6, w: 4, n: 3, warn: { bite: [.95, .85], slam: [.95, .85] }, rest: 1.9, waveWait: .35, dmg: 1.5, firstN: 2, firstWarn: 1.1, lunge: true,
  // v98 흐름서 M-43 챕터 1 · 2 중간 보스(6판)의 한 번짜리: 체력 at 아래에서 처음 한 번은 꼭, 그 뒤 무게 w. jump = 솟는 첫 속도, grav = 떨어지는 힘(입을 내민 자리에서 jump²/2grav = 233px 올라 바닥 위 약 215px, 화면 끝까지 가는 보스보다 낮게), rest = 지침(보스 1.9)
  // v98(2026-12-27) at · w · dmg = [챕터 1, 챕터 2]. 챕터 1은 v97 그대로: 어떤 식으로 세게 해도 '서둘러 내려감' 승률부터 떨어졌다(9가지 안, 출시점검/중간보스_안비교_2026-12-27.md)
  mini: { on: true, at: [.65, .9], w: [2, 4], warn: .85, peek: .3, biteAt: 14, rest: 1.6, restHit: .9, slamV: 700, slamG: 3600, jump: 1100, grav: 2600, dmg: [1.5, 1.5] } };
/* v119(2026-12-31 밤, 보스가 7~18초면 죽음 → 첫 목표 20~30초) 보통 챕터 보스 판: hp = 체력 배수, dmg = 보스와 싸우는 동안의 피해 배수(보스 방에 내려가기 전 괴물은 그대로), 챕터 1~6. 밟는 횟수는 늘어난 체력의 60%만큼만 늘린다(stomp: 똑같이 늘리면 밟기로 노는 사람이 챕터 3에서 65 → 50%로 떨어졌다). 도전 · 어려움은 그대로 */
const BOSS_LONG = { hp: [2.1, 4, 3, 2.9, 2.8, 1.9], dmg: [.6, .38, .31, .42, .45, .58], stomp: .6 };
const bossLong = k => { const c = chapterOf(game.wave); return c < 6 && !game.mode && !game.fall ? BOSS_LONG[k][c] : 1; };
const FIRST_BOSS = { hp: .75, tempo: .85 };   // 챕터 1 보스만
const SHADE = { sight: 300, leash: 360, maxSpd: 140 };   // 그림자: 알아채는 거리, 자기 자리에서 따라오는 한계, 최고 속도(주인공 235)
/* 옛 6판 좌표로 환산: 첫 판=1, 마지막=6을 정확히 유지한다. */
const wEq = w => chapterOf(w) * 6 + 1 + (stageOf(w) - 1) * 5 / (STAGES - 1);
const dlv = w => { if (game.fall && game.state !== 'title') return game.fall.L; const c = chapterOf(w), s = wEq(w) - c * 6 - 1, k = c < 6 ? 1 : HARDM.lvK, base = c < 6 ? c * DIFF_STEP.ch : DIFF_STEP.ch * (HARDM.lvFrom + (c - 6) * k); return base + 1 + s * DIFF_STEP.ch / 7.5 * k; };   // v46 어려움은 보통 6 뒤가 아니라 보통 4쯤에서 다시 시작한다
/* ───── 난이도 곡선: 단계 L이 오를수록 적과 보스가 강해진다. DIFF는 판 번호를 받아 단계로 바꿔 쓴다 ───── */
const DIFF_L = {
  hp: L => (1 + .24 * (L - 1)) * Math.pow(1.045, L - 1),
  // 단계 1~5의 부담만 낮추고 단계 6부터는 그대로 둔다. 2026-11-06 봇 대조: 시작 장비로 1챕터를 못 깨서 .75 → .6에서 시작
  dmg: L => (L < 6 ? .6 + .08 * (L - 1) : 1) * (1 + .11 * (L - 1)),
  speed: L => 1 + Math.min(.6, .05 * (L - 1)),
  spacing: L => Math.max(70, 148 - L * 8 + Math.max(0, 6 - L) * 6 + Math.max(0, 3 - L) * 30),     // 적 사이 세로 간격(다운웰 수준으로 촘촘하게). v38: 챕터 1 앞쪽(단계 3 전)은 더 듬성듬성(괴물 수 약 -25%)
  rows: L => Math.round(Math.min(157.5, 126 + L * 1.25)),   // v61 9판 호흡 측정(호흡보고_2026-11-25)으로 정함: 챕터 1 약 5.5분 · 챕터 3 8분 아래가 되게 기울기를 눕혔다(칸 수는 정수). 수중 구역은 zones.js ZONE.water.rows 배수를 더 곱한다
  bossHp: L => 900 * DIFF_L.hp(L) * (L <= 3 ? .7 : L <= 6 ? .85 : 1),
  spike: L => L < 6 ? .08 + L * .05 : Math.min(.5, .18 + L * .04),
};
const DIFF = {};
for (const k in DIFF_L) DIFF[k] = w => DIFF_L[k](dlv(w));
/* v101 판 끝 카드가 '막대를 채우면 한 장'이 되어(예전 채우면 두 장) 한 도전에 받는 카드가 9~10장 → 6장쯤으로 줄었다. 준 만큼 괴물 · 보스의 체력(hp)과 피해(dmg)를 뒤 판으로 갈수록 덜어 준다: 1판은 그대로, 6판부터 -CARD_EASE[챕터]. 도전 모드는 카드를 따로 받으므로 그대로 */
/* v104 챕터 1 체력만 -.05(= 5% 단단하게): 밟기는 정해진 횟수라 그대로이고 쏘기만 조금 덜 쉬워진다 → 근접 45 · 원거리 47 · 기준 38%(60판씩, 전 45 · 65 · 45) */
/* v117(2026-12-30 오너 '4번 이상 진 경우로 해주고 약간만 체감되도록') 막힌 판 돕기: 보통 챕터의 같은 판을 못 깨고 from번 이상 졌으면 그 판에 들어갈 때 괴물 · 보스 · 가시의 피해(dmg)와 체력(hp)에 곱한다.
   한 단계뿐이라 더 져도 더 쉬워지지 않는다. 깨면 그 판의 횟수가 지워진다(meta.js failAdd · failClear). 화면에 알리지 않는다. 도전 모드 · 끝없는 낙하 · 어려움에는 없다. game.help는 판을 만들 때 한 번 정한다(play.js beginWave) */
const HELP = { from: 4, dmg: .8, hp: 1 }, helpK = k => game.help ? HELP[k] : 1;
const CARD_EASE = { hp: [-.05, .3, .46, .45, .52, .42], dmg: [.1, .14, .25, .34, .3, .22], hard: { hp: .35, dmg: .15 } }, cardEase = (w, k) => game.mode || game.fall ? 1 : 1 - (chapterOf(w) > 5 ? CARD_EASE.hard[k] : CARD_EASE[k][chapterOf(w)] || 0) * Math.min(1, (stageOf(w) - 1) / 5);   // 1판 0 → 6판부터 다
for (const k of ['hp', 'bossHp']) { const f = DIFF[k]; DIFF[k] = w => f(w) * cardEase(w, 'hp') * helpK('hp'); }
{ const d0 = DIFF.dmg; DIFF.dmg = w => d0(w) * cliffDmg(w) * cardEase(w, 'dmg') * helpK('dmg') * ((introOf(w) || 0).dmg || 1) * (game.boss && game.boss.alive && !game.boss.mini && w === game.wave ? bossLong('dmg') : 1); }   // v63 챕터 안 계단: 보통 챕터 2~6의 앞쪽 판은 괴물 피해를 낮췄다가 6판(중간 보스)부터 원래대로
/* 판 보상은 '이번 판에 통과한 판·처치·보스'로만 계산한다. 시작 판 번호만으로는 아무것도 받지 못한다.
   깊은 판일수록 한 칸의 값이 크고, 높은 챕터일수록 스크롤이 많다(높은 챕터를 깨는 편이 이득). 값은 난이도 단계 L 기준 */
const REWARD = {
  waveGold: w => (16 + 3 * dlv(w)) * 6 / STAGES, bossGold: w => 100 + 5 * dlv(w), killGold: 1.5,
  scrollPerWave: 1, scrollPerBoss: 3, scrollChapter: .25, scrollMax: 16,
  // 2026-11-06 econ_v21 시뮬레이션: 판마다 장비가 최대 5개라 합성으로 에픽이 쏟아졌다 → 궁전2처럼 판당 1~2개, 보스 처치 시 +1
  gearEveryWaves: 3, gearMax: 3, gearEpicBoss: .03, gearRare: .15, gearRareBoss: .08, gearFine: .85,   // v36 나머지는 고급 85% · 일반 15%(econ_v21: 예전 진행 속도 유지)
  normalGold: .85,   // v46 보통 골드 15% 줄임(어려움 보상과 벌리기)
  gemPerBoss: 10, gemFirstClear: 50,    // 같은 보스를 되풀이해 보석을 모으지 못하게 한다. 챕터 첫 클리어에 몰아 준다
  startGold: 2000, startGem: 150,       // 시작 보석 900 → 150: 첫날 전 부위 에픽이 되는 것을 막는다
};

/* ───── 카드 등급: 궁수의 전설 2와 같은 4단계(초록·파랑·보라·주황 금빛) ───── */
const TIER = {
  일반: { col: '#37b24d', dark: '#10381a', hi: '#a6f3b5' },
  희귀: { col: '#3478e6', dark: '#10244e', hi: '#a9ccff' },
  영웅: { col: '#b23ef0', dark: '#2a0f4a', hi: '#efb0ff' },
  전설: { col: '#f0a018', dark: '#4a2a06', hi: '#ffe59a' },
};
/* 등급 사다리(2026-11-06): 카드 한 장마다 일반에서 시작해 확률에 걸리면 한 칸씩 오른다. [일반→희귀, 희귀→영웅, 영웅→전설]
   기본: 장당 희귀 이상 45%, 영웅 이상 15.8%, 전설 4.7% → 3장 중 전설이 1장이라도 나올 확률 약 13.5%(궁수의 전설 2처럼 후하게)
   boost(보스 전리품·함정 방): 장당 희귀 이상 62%, 영웅 이상 27.9%, 전설 10.6% */
/* v31(2026-11-12) 등급 사다리 확률 상향: 희귀·영웅·전설이 잘 안 보인다는 피드백. 카드 1장 기준 영웅 이상 16%→27%, 전설 4.7%→9.5%(보스·함정 전리품 18.6%)
   + 연속 보정 CARD_PITY: 카드 창 2번 연속 영웅 이상이 없으면 다음부터 희귀→영웅 +25%p씩, 전설이 2번 연속 없으면 영웅→전설 +20%p씩(희귀→영웅도 +10%p씩) */
/* v31.1 밟기 피해는 공격력·카드·장비와 무관한 고정값(탄보다 훨씬 약하고 점점 세지지 않는다). 보스·중간 보스도 밟으면 이만큼 깎인다. 들이받기(뿔) = 같은 값, 황소 ×1.5 */
/* v32(2026-11-13) 밟기는 '몇 번 밟으면 죽는지'로 정한다(공격력·카드·챕터와 상관없이 같은 횟수).
   작은 몬스터(박쥐, 분열한 새끼) 1번 · 보통 3번 · 큰 강화 개체 5번 · 중간 보스 무리 전체 18번(마리 수로 나눔) · 보스 45번.
   피해 = 최대 체력 ÷ 횟수(올림). 탄으로 깎아 둔 만큼 덜 밟아도 된다. 들이받기도 같은 값(황소 전설은 ×1.5) */
/* v103 채점 '첫 보스에서 언제 밟나가 안 읽힌다' → 땅에 있는 챕터 보스는 큰 공격을 마칠 때마다 납작하게 헐떡이며 쉰다(지친 얼굴 · 별 고리 · 꺾쇠, 닿아도 안 다침). 쉰 만큼 다음 공격까지의 뜸(cool)을 줄여 전체 박자는 거의 그대로. ?breathe=old = 예전 */
const BREATHE = { on: !/[?&]breathe=old/.test(typeof location === 'undefined' ? '' : location.search), sec: .95, after: .3 };
const STOMP = { small: 1, normal: 3, elite: 5, mini: 18, boss: 45, c1: { mini: 14, boss: 34 } };   // v103 c1 = 챕터 1만: 밟기로 노는 사람이 쏘기보다 30%p 덜 깼다(32 대 62) → 보스를 밟는 보람을 올림(62 대 70)
const bossStomps = b => { const c = !game.mode && !game.fall && chapterOf(game.wave) === 0 ? STOMP.c1 : STOMP; return b.mini ? Math.max(1, Math.round(c.mini / ((game.minis && game.minis.length) || 1))) : Math.round(c.boss * (1 + (bossLong('hp') - 1) * BOSS_LONG.stomp)); };
const stompN = e => e.child || e.kind === 'bat' ? STOMP.small : e.elite ? STOMP.elite : STOMP.normal;
const stompDmg = e => Math.ceil((e.maxHp || e.hp) / stompN(e));
/* v93(2026-12-23 밤) 밟은 직후 되맞기 고침: 제대로 밟았는데 아직 몸이 겹친 다음 1프레임에 같은 괴물에게 다치던 것(밟기의 14~28%, tools/sim/stomp_repro.py).
   safe = 방금 밟은 괴물은 튀어 오르는 동안 이만큼(초) 닿아도 안 다침, near = 밟은 직후 이만큼은 옆 괴물도 발이 위에 있으면 안 다침. 같은 순간에 두 마리 위로 떨어지면 둘 다 밟는다. 예전 판정 = 주소 끝 ?stomp=old */
const STOMP_FIX = { on: !/[?&]stomp=old/.test(typeof location === 'undefined' ? '' : location.search), safe: .25, near: .12, side: [.42] };
const sideK = () => STOMP_FIX.on ? STOMP_FIX.side[chapterOf(game.wave)] || 1 : 1;   // 챕터 1(배우는 곳)만: 밟을 수 있는 괴물에 옆으로 부딪히면 절반만 아프다(v103 30% → 50%)(가시 괴물 · 탄 · 보스는 그대로)
/* v48(2026-11-23 사용자: "전설이 너무 자주 나온다 · 너무 빨리 강해진다"): 카드 1장이 전설일 확률 4.2% → 1.5%(보스 · 함정 전리품 18.6% → 5.9%). 카드 창(3장)에 전설이 끼는 비율 12% → 4.5%(전리품 46% → 17%)
   FIRST_SHOW = 첫 판 첫 카드 창에 확정으로 나오는 '바로 눈에 보이는' 영웅 카드 */
const FIRST_SHOW = ['triple', 'orbit2', 'chain', 'strike', 'pet_laser', 'hawk'];
const CARD_UP = { base: [.55, .30, 0], boost: [.75, .45, .10] };   // v67a: 판 끝 창 전설 없음, 전설은 중간 보스·빛나는 선물에서만(제안 A [.55,.38,0]·[.75,.50,.16]은 덱 100개로 다시 재니 전설 1.9장 → 영웅 · 전설 칸을 낮춤, 31번 문서 2-5 · 2-6)
/* v40(2026-11-19 사용자 요청) 파편 줄이기 · 자동 흡수 · 하트 · 레벨업
   SHARD: k = 나오는 양 배수, small = 작은 파편 1개 값(조각 수가 준다), auto = 나온 뒤 이 시간이 지나면 주인공에게 날아온다
   HEART: 괴물을 잡으면 chance 확률로(강화 개체 elite) 하트. 몸이 닿아야 먹는다(자동 흡수 아님). heal = 최대 체력 비율, life = 사라질 때까지 초
   XP: 잡은 괴물 경험치(박쥐 · 새끼 1, 보통 2, 강화 5). v62부터 판 안에서 레벨업하지 않는다. '이번 판 괴물 경험치 합 × k'를 채우면 그 판 끝 카드 창이 '빛나는 선물'(좋은 카드가 잘 나옴)이 된다 */
const SHARD = { k: .8, small: 3, auto: .45 };
const HEART = { chance: .05, small: .02, elite: .22, heal: .08, life: 14, r: 11 };
/* v101(오너 2026-12-28) 판 끝 카드 창은 한 번. full = 막대를 채웠을 때 장수(예전 2), miss = 못 채웠을 때 장수(0 = 카드 없이 바로 다음 판) */
const GIFT = { full: 1, miss: 0 };
const XP = { k: .28, min: 8, cap: 12 };   // v62 k = 빛나는 선물까지 잡아야 하는 몫(예전 .34 = 레벨업 한 번). cap은 옛 저장 · 시험 호환용으로만 남긴다
const xpOf = e => e.child || e.kind === 'bat' ? 1 : e.elite ? 5 : 2;
/* 카드 창을 묶음으로 내기(궁수의 전설 2: 화염 · 번개 · 폭탄 요정 3장처럼 같은 계열이 한꺼번에 나올 때가 있다). chance 확률로 한 묶음에서만 3장, 두 번 연속은 없다 */
const CARD_THEME = { chance: .2 };
/* v38 초반 후한 카드: 깬 챕터 수가 적을수록 등급 사다리가 잘 오른다(띵띵띵 승급 연출이 자주 보이게). [깬 챕터 수 미만, 사다리]
   챕터 1을 깨기 전: 카드 창에 영웅 이상 약 95% · 전설 약 63% / 챕터 3을 깨기 전: 영웅 약 79% · 전설 약 42% / 그 뒤 = 기본(영웅 61% · 전설 26%) */
const CARD_EARLY = [];   // v39 초반 후한 확률을 없앴다(예전 [[1, [.85, .70, .50]], [3, [.72, .56, .42]]]: 챕터 1을 깨기 전 카드 창의 63%에 전설 → 보스가 한 방). 이제 첫 판만 '첫 카드 창 전설 1장 확정 + 그 뒤 영웅까지'(cards.js firstRun), 두 번째 판부터 기본 확률
/* v38 챕터별 권장 전투력: 성장 시뮬레이션(tools/test/econ_v38.py)에서 '이 전투력이면 60판쯤 해 본 실력으로 60% 깬다'로 뽑은 값. 전투 화면에 내 전투력과 견주어 보여 준다 */
const REC_POWER = [440, 990, 1600, 2020, 2260, 2730, 1800, 2250, 2550, 3050, 3750, 4400];   // v46 어려움 6개: 새 난이도 단계를 보통 값에 견주어 잡고 몬스터 · 기믹 몫 12%를 얹었다(추정, 성장 시뮬은 다시 안 돌림)   // econ_v38 무과금 하루 10판 프로필, 클리어율 60% 지점
/* v97 생존 카드(오너 2026-12-24 '생존 카드 살리기도 해도 됨'): 체력 · 회복 카드를 먼저 고르면 챕터 1 · 3에서 꼴찌였다(33% · 20%). 후보 3가지를 210판씩 재서(이긴 판 71 → 값만 86 · 공격만 95 · 섞기 +8% 105 · 섞기 +5% 92) 순한 '섞기 +5%'를 넣음.
   hp 암브로시아(fill = 늘어난 만큼 바로 회복) · hebe 헤베의 잔 · hide 두꺼운 가죽 · snack 넥타르 · nike 월계관(웨이브마다) · feast 포식의 제단 · atk = 생존 카드 10종에 붙는 공격력. 주소 ?surv=old = 예전 세기. 장어 모드는 오너 확정 값이라 늘 예전 세기 */
const SURV_OLD = { hp: .2, fill: 0, hebe: .3, hide: .08, snack: .06, nike: .15, feast: .08, atk: 0 }, SURV_NEW = { hp: .2, fill: 1, hebe: .4, hide: .11, snack: .08, nike: .18, feast: .1, atk: .05 };
const SURV = { .../[?&]surv=old(?:&|$)/.test(location.search) ? SURV_OLD : SURV_NEW }, surv = () => game.mode === 'eel' ? SURV_OLD : SURV;
const CARD_K = { atlas: .4, atlasN: 3, chain: .28, chainN: 1, corpse: .18, pierceN: 1, hydra: .09, avatarPct: .35, side: .2, fanIn: .22, fanOut: .16, owl: .24, strike: .85, heavyPct: .25, aresCrit: .12, seek: [36, 70, 120, 180] };   // v119(오너 '센 카드 3장 조금 너프'): 아틀라스 공중 충전 0.3 → 0.4초 · 탄창 +4 → +3, 독니 10 → 9%. 번개 탄은 다시 재 보니 이미 같은 등급 가운데보다 약해 그대로(출시점검/센카드3장_2026-12-31.md)
// v67a 카드 숫자 한곳(문구와 같은지 qa_v67a가 본다): 번개 탄 옮겨 가는 피해 · 마리 수, 망자의 폭죽 폭발, 관통 횟수, 히드라 독니, 신의 현현 공격력 %. v67b(오너 '아직 세, 더 낮춰', 31번 문서 2-5) 더 낮추고 세 갈래 양옆 · 부채 안쪽/바깥 · 올빼미 · 낙뢰 · 무거운 일격(+20%로 내리면 발사 간격 +20%와 상쇄돼 이득이 0 → +25% 그대로) · 아레스 치명 · 유도 거리(일반 ~ 전설)도 여기로 모았다
const CARD_PITY = { after: 4, hero: .12, legend: .05, specialLegendOnly: true };   // v67a 전설 연속 보정은 중간 보스·빛나는 선물에만
/* v99(2026-12-27 밤, 흐름서 M-44 · 카드 5) 피해 숫자를 또렷하게 — v100(오너 2026-12-28) **c 확정 = 기본**. 비교 주소: ?dmg=old = 예전(v99까지) 모습 · ?dmg=a · ?dmg=b · ?dmg=c(기본과 같음). a = 밝은 겉테 한 겹 더 · b = 크기 · c = 흰 글자 + 뜻은 테 색 + 좌우로 비켜 뜸.
   n 보통 · c 치명/밟기 · h 내가 맞음 · m 피함 = [크기 px, 글자색, 테 색, 테 굵기, 겉테 색, 겉테 굵기]. up = 내가 맞음 · 피함이 시작하는 자리를 더 올리는 px, side = 좌우로 비키는 px, stack = 0.35초 안에 같은 곳에 이어지면 두 개마다 위로 한 칸(px) */
const DMG_LOOK = (() => { const k = (/[?&]dmg=(a|b|c|old)(?:&|$)/.exec(typeof location === 'undefined' ? '' : location.search) || [])[1] || 'c', cream = '#fff3d6', ink = '#1a0a1e'; return k === 'old' ? null : { k, ...({
  a: { n: [15, '#ffffff', ink, 4, null, 0], c: [19, '#ffd83a', ink, 3.8, cream, 1.3], h: [21, '#ff3f55', ink, 4, cream, 1.6], m: [19, '#ffd83a', ink, 3.8, cream, 1.3], up: 3, side: 0 },
  b: { n: [18, '#ffffff', ink, 5, null, 0], c: [23, '#ffe05a', ink, 5.6, null, 0], h: [27, '#ff6a76', ink, 6.4, null, 0], m: [22, '#ffe27a', ink, 5.6, null, 0], up: 7, side: 0 },
  c: { n: [17, '#ffffff', '#3a2a5a', 4.4, ink, .9], c: [20, '#fff0a0', '#b8460a', 4.6, ink, 1], h: [26, '#ffffff', '#d0142e', 6, ink, 1.3], m: [20, '#ffffff', '#1c7a3a', 4.6, ink, 1], up: 6, side: 16, stack: 14 },
})[k] }; })();
