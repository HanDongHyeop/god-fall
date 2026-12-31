/* GOD FALL 엔진: 사용자 확정 조작(조이스틱·공격·점프), 물리 충돌, 소리, 조작 UI. 프로토타입 v3에서 그대로 옮겼다. 내용 변경은 play.js에서 한다 */
'use strict';

/* ───── 조작 레이아웃: 사용자 PPT(폰 578×993) 값 ───── */
const PPT = {
  phoneW: 578, phoneH: 993,
  stick:  { left: 103, bottom: 121, knobR: 41 },
  zone:   { x0: .043, x1: .300, y0: .107, y1: 1 },   // 조이스틱이 나타날 수 있는 x 범위(그대로)
  touch:  { x0: 0, x1: .56 },                            // 조이스틱을 잡을 수 있는 x 범위: 화면 가운데까지 넓힌다(2026-11-06)
  // 2026-11-12 v30: 공격 버튼을 없애고 점프 버튼 하나로 합쳤다(v30.1: 점프 뒤 누르고 있으면 공격). 예전 공격 자리(right 188, bottom 123)보다 오른쪽으로 56, 살짝 아래로 3.
  // 판정: 버튼 반지름의 1.3배 원 + 버튼 왼쪽 끝(1.05r)·위(1.45r)부터 화면 오른쪽 끝·아래 끝까지의 빈 곳 전부(조이스틱 영역 밖만)
  btn: { right: 132, bottom: 120, r: 70, hitR: 1.3, ext: { left: 1.75, up: 3.2 } },   // v91 조이스틱 영역과 점프 영역 사이의 빈틈(폭 8%) · 버튼 바로 위 빈 곳도 점프로 받는다(빠르게 누르다 엄지가 조금 빗나가면 씹히던 것)
};
const STICK_RADIUS_RATIO = 2.45, STICK_DEAD_PX = 6;
/* 테스트용 키. 화면에 글자로 쓰지 않는다(나중에 바꿀 값) */
const KEYMAP = { KeyA: 'l', KeyD: 'r', KeyO: 'a', KeyP: 'j' };

/* ───── 조작감 수치(⚙ 패널에서 바꿔 볼 수 있다) ─────
   단위: 세계 폭 360 기준. 다운웰 측정값(논리 폭 162)에 2.2배를 곱한 값이 시작점이다 */
const TUNE_DEFAULT = {
  run: 235,          // 좌우 속도. 다운웰처럼 거의 즉시 도달
  accel: 9000,       // 가속. 클수록 미끄러지지 않는다
  grav: 1500,
  maxFall: 560,      // 다운웰 빠른 낙하 200~320 논리px/초
  jumpV: 663,        // v31(2026-11-12): 점프 1회로 줄이며 높이 +30%(620→707). v32(2026-11-13): 높이 -12%(속도 ×√0.88 = 707→663)
  airAdd: .82,       // 공중 점프: 상승 중 더해지는 비율 → 더 높이 간다
  airCap: 1.15,      // 공중 점프 최대 상승 속도 비율. 크면 빠른 2회가 느린 3회보다 높아진다
  // v31: 점프는 1회(날개 신발이면 2회). 게이지는 남은 점프 칸 표시일 뿐 공중에서 차지 않는다 — 땅에 닿거나 적을 밟으면 다시 찬다(refill)
  fireEvery: .12,    // 다운웰 머신건 측정값
  stompV: 500, stompHoldV: 600,   // v35: 그냥 밟기 430→500(점프의 약 57% 높이), 누르고 밟기 600(약 82%). 점프 버튼(663)보다는 낮게
};
const TUNE_UI = [
  ['run', '좌우 속도', 150, 340, 5], ['grav', '중력', 900, 2400, 50], ['maxFall', '최대 낙하', 300, 800, 10],
  ['jumpV', '점프 힘', 400, 860, 10], ['airAdd', '공중 점프 추가', .4, 1.2, .02], 
  ['stompV', '밟기 반동', 250, 700, 10], ['fireEvery', '발사 간격', .06, .24, .01],
];
const T = Object.assign({}, TUNE_DEFAULT);
try { const saved = JSON.parse(localStorage.getItem('gf_tune') || '{}'); delete saved.gaugeRegen; delete saved.jumpV; delete saved.recoil; delete saved.recoilFall; delete saved.stompV; Object.assign(T, saved); } catch (e) {}

const HAND_X = 6;   // 던지는 손의 가로 위치(세계 단위)
// v31: 점프 횟수 = 1(날개 신발 +1). 게이지 한 칸 = 점프 1회
const jumpMax = () => 1 + (typeof has === 'function' && has('wings') ? 1 : 0), gaugeCost = () => 100 / jumpMax();
const COYOTE = .1, BUFFER = .16;   // v91 착지 직전 · 발판 끝에서 누른 점프를 조금 더 너그럽게(.08 · .11)
const PRESS_KEEP = 180;   // v91 입력을 안 받는 짧은 순간(판 시작 · 카드 창 닫힌 직후)에 누른 점프를 이만큼(ms) 기억한다
/* v50(2026-11-23 사용자 확정): 양쪽 벽면을 없앴다. 화면에 보이는 폭(VIEW_W 360)이 전부 플레이 영역이다(예전에는 양옆 40씩이 벽이라 280).
   벽 칸(맨 왼쪽 · 맨 오른쪽 칸)은 지우지 않고 화면 바로 바깥으로 밀어냈다: 칸 수 9 → 11, 세계 폭 440, 화면은 x 40~400을 비춘다(VIEW_X).
   그래서 '벽 안쪽'을 기준으로 쓰던 식(TILE + n, WORLD_W - TILE - n, 벽 턱, 벽 튕김, 벽 타는 괴물, 샛길 문)은 그대로 '화면 끝' 기준으로 동작한다 */
const VIEW_W = 360, TILE = 40, COLS = 11, WORLD_W = COLS * TILE, VIEW_X = TILE;
const RX = x => TILE + (x - 40) * (WORLD_W - 2 * TILE) / 280;   // 예전 폭(벽 안쪽 280) 기준으로 적어 둔 가로 좌표를 지금 폭에 맞게 편다
const MINI_DX = (COLS - 9) >> 1;
const FIELD_DENSE = .85;   // 플레이 영역이 29% 넓어진 만큼 괴물 사이 간격을 0.85배로(마릿수 약 +18%). 넓어진 몫을 다 채우지는 않아 조금 여유롭다   // 7칸 폭으로 짜 둔 방 배치(중간 보스 방)를 가운데로 옮기는 칸 수
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const approachSnap = (v, target, rate, dt, eps = .004) => {
  const n = v + (target - v) * (1 - Math.exp(-rate * dt));
  return Math.abs(n - target) < eps ? target : n;
};
const $ = id => document.getElementById(id);
const stage = $('stage'), cv = $('c'), ctx = cv.getContext('2d');
const PX = 3;
const IMG = {};
const ok = im => im && im.complete && im.naturalWidth > 0;
/* 첫 화면에 쓰지 않는 그림도 IMG에는 먼저 넣는다. 묶음 경로는 빌드 도구의 분류와 같다. */
const imageLoads = new Map();
// 응답에 크기가 없으면 현재 빌드의 묶음 크기를 쓴다.
const imageLoadBytes = 16 * 1024;
const assetPacks = Object.fromEntries(Object.entries({ mon: 1909627, white: 438075, sfx: 431966 }).map(([name, bytes]) => {
  const pack = { done: false, bytes, received: 0 };
  pack.ready = new Promise(resolve => { pack.finish = resolve; });
  return [name, pack];
}));
function runPackScript(src, priority) {
  return new Promise(resolve => {
    const script = document.createElement('script');
    script.fetchPriority = priority;
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => { script.remove(); resolve(false); };
    document.head.append(script);
  });
}
async function streamAssetPack(pack, src, priority) {
  if (typeof fetch !== 'function' || typeof ReadableStream === 'undefined' || !URL.createObjectURL) return false;
  try {
    const response = await fetch(src, { priority });
    if (!response.ok || !response.body?.getReader) return false;
    const encoding = response.headers.get('Content-Encoding');
    const length = Number(response.headers.get('Content-Length'));
    if ((!encoding || encoding === 'identity') && length > 0) pack.bytes = length;
    const chunks = [], reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      pack.received += value.byteLength;
    }
    const url = URL.createObjectURL(new Blob(chunks, { type: 'text/javascript' }));
    try { return await runPackScript(url, priority); }
    finally { URL.revokeObjectURL(url); }
  } catch (_) { return false; }
}
function loadAssetPack(name) {
  const pack = assetPacks[name];
  if (!pack.started) {
    pack.started = true;
    const src = `assets/${name}_pack.js`, priority = name === 'sfx' ? 'auto' : 'high';
    streamAssetPack(pack, src, priority).then(async loaded => {
      if (!loaded) await runPackScript(src, priority);
      pack.done = true;
      pack.finish();
    });
  }
  return pack.ready;
}
function imagePack(src) {
  if (/^assets\/.*_w\.png$/.test(src)) return assetPacks.white;
  if (/^assets\/mon\/.*\.png$/.test(src)) return assetPacks.mon;
}
function loadImg(key, src, deferred = false) {
  if (IMG[key]) {
    if (!deferred) imageLoads.get(IMG[key]).start();
    return IMG[key];
  }
  const im = IMG[key] = new Image(), pack = imagePack(src);
  const load = { deferred: deferred || !!pack, started: false, done: false, bytes: pack ? 0 : imageLoadBytes };
  let resolve;
  load.ready = new Promise(r => { resolve = r; });
  load.start = () => {
    if (load.started) return;
    load.started = true;
    const apply = () => {
      const packed = window.GF_PACK && window.GF_PACK[src];
      if (!packed) load.bytes = imageLoadBytes;
      let tries = 0;
      const finish = () => { load.done = true; resolve(); };
      im.onload = finish;
      // 연결이 끊기면 이전과 같이 두 번 더 시도한다.
      im.onerror = () => {
        if (tries >= 2) { finish(); return; }
        tries++;
        setTimeout(() => { im.src = packed || `${src}?r=${tries}`; }, 700 * tries);
      };
      im.src = packed || src;
    };
    if (pack && !pack.done) pack.ready.then(apply);
    else apply();
  };
  imageLoads.set(im, load);
  if (!deferred) load.start();
  return im;
}
/* v88 코드 도형 → 그린 그림(2026-12-22 오너 결정 · 출시점검/이펙트UI_그림교체_2026-12-22). 원본 굽기 = 그 폴더 build_game.py.
   FX_ART(처치 터짐 · 고리 5색 · 잉크 방울 · 반짝이)는 늦게 받고(판 시작을 안 막음), HUD_ART(점프 단추 · 조이스틱 · 위쪽 막대 · 판 점)는 판 시작 전에 받는다(play.js runArt) */
const FX_ART = ['kill', 'ring_gold', 'ring_white', 'ring_red', 'ring_cyan', 'ring_green', 'drops', 'spark'].map(n => loadImg('fx2_' + n, `assets/ui/fx/${n}.webp`, true));
const HUD_ART = ['pips', 'bar_frame', 'fill_red', 'fill_green', 'fill_gold', 'fill_cyan', 'btn_rim', 'btn_face', 'btn_face_gold', 'btn_emblem', 'btn_stick_base', 'btn_knob', 'btn_gem_blue', 'btn_gem_red', 'btn_gem_empty', 'btn_chev'].map(n => loadImg('fx2_' + n, `assets/ui/fx/${n}.webp`, true));
// 색 글자 → 그림 색 이름(고리: gold · white · red · cyan · green / 방울은 + ink · pink)
const _tone = new Map(), DROP_ROW = ['ink', 'gold', 'white', 'red', 'cyan', 'green', 'pink'], SPARK_COL = ['gold', 'white', 'red', 'cyan', 'green', 'pink'];
function fxTone(col, drop) {
  const key = col + (drop ? '|d' : ''); let t = _tone.get(key); if (t) return t;
  let r = 255, g = 255, b = 255; const c = String(col);
  if (c[0] === '#') { let h = c.slice(1); if (h.length === 3) h = h.replace(/./g, q => q + q); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); }
  else { const m = c.match(/[\d.]+/g); if (m && m.length >= 3) [r, g, b] = m.map(Number); }
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; if (d) h = mx === r ? ((g - b) / d + 6) % 6 * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  if (drop && l < 95) t = 'ink';
  else if (d < 45 || (l > 222 && d < 70)) t = 'white';
  else if (drop && h >= 300 && h < 345) t = 'pink';
  else if (h < 18 || h >= 290) t = 'red';
  else if (h < 72) t = 'gold';
  else if (h < 160) t = 'green';
  else t = 'cyan';
  _tone.set(key, t); return t;
}
const rawDrawImage = ctx.drawImage.bind(ctx);
ctx.drawImage = (im, ...a) => { if (im && im.tagName === 'IMG' && !(im.complete && im.naturalWidth > 0)) return; rawDrawImage(im, ...a); };
const FONT = '"Jua","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

/* ───── 소리: Web Audio 합성. 타격감의 절반이라 프로토타입부터 넣는다 ───── */
const sfx = {
  ctx: null, master: null, muted: false, last: {}, bgmVol: .34, sfxVol: .5,
  init() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.sfxVol;   /* v68 효과음 음량 = master(기본 .5 = 예전과 같음) */ const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .12; const soft = this.ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 7000; soft.Q.value = .5; this.master.connect(soft); soft.connect(lim); lim.connect(this.ctx.destination); this.loadPack();
    } catch (e) { this.ctx = null; }
  },
  tone(type, f0, f1, dur, vol = .3, delay = 0) {
    if (!assetPacks.sfx.done || !this.ctx || this.muted || !this.sfxVol) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, vol = .3, cut = 2000, delay = 0) {
    if (!assetPacks.sfx.done || !this.ctx || this.muted || !this.sfxVol) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + delay;
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
  },
  limit(k, ms) { const n = performance.now(); if (n - (this.last[k] || 0) < ms) return false; this.last[k] = n; return true; },
  shot() { this.noise(.07, .15, 7000); this.tone('triangle', 1300, 520, .05, .1); },   // 편지가 바람을 가르는 소리
  shotOf(k) {
    if (k === 'letter') this.shot();
    else if (k === 'arrow') { this.noise(.05, .14, 9000); this.tone('triangle', 1700, 700, .06, .12); }
    else if (k === 'wine') { this.tone('sine', 300, 700, .09, .16); this.noise(.06, .08, 1800); }
    else if (k === 'bomb') { this.tone('square', 160, 60, .14, .3); this.noise(.12, .22, 900); }
    else if (k === 'soul') { this.tone('sine', 620, 980, .1, .13); this.tone('triangle', 310, 490, .1, .06); }
    else if (k === 'bolt') { this.noise(.05, .22, 9500); this.tone('sawtooth', 1500, 300, .06, .11); }
    // v36 새 신
    else if (k === 'wave') { this.noise(.09, .2, 2600); this.tone('sine', 520, 260, .08, .12); }   // 물줄기 쏴아
    else if (k === 'feather') { this.noise(.06, .18, 6000); this.tone('triangle', 1100, 1500, .05, .12); }   // 깃털 휙
    else if (k === 'lion') { this.tone('sawtooth', 150, 70, .16, .26); this.noise(.12, .2, 900); }   // 사자 포효 쿵
    else if (k === 'gaze') { this.tone('sine', 880, 1320, .09, .12); this.tone('triangle', 440, 660, .1, .06); }   // 눈빛 핑
    else if (k === 'note') { this._ni = ((this._ni || 0) + 1) % 5; const n = [523, 587, 659, 784, 880][this._ni]; this.tone('triangle', n, n, .12, .12); this.tone('sine', n * 2, n * 2, .08, .04); }   // 리라 음계
    else if (k === 'rose') { this.noise(.05, .15, 4000); this.tone('sine', 900, 1200, .07, .12); }   // 꽃잎 사락
  },
  pop() { this.boom(); },   // v38.1 탄이 터지는 작은 폭발. 소리 파일이 없을 때만 예전 폭발음
  boom() { if (this.limit('bm', 50)) { this.noise(.2, .34, 1400); this.tone('sine', 120, 36, .2, .42); } },
  bigBoom() { this.noise(.5, .5, 1200); this.tone('sine', 90, 26, .6, .7); this.tone('square', 180, 40, .3, .24); },
  bossHit() { this.tone('square', 180, 90, .07, .22); },
  roar() { this.tone('sawtooth', 110, 46, .8, .46); this.tone('square', 74, 40, .9, .3); this.noise(.7, .22, 700); },
  rumble() { this.tone('sine', 56, 34, .8, .56); this.noise(.8, .16, 300); },
  // v46 어려움: 시작 경고(낮게 세 번 울리는 경보) · 함정 턱이 딸깍 · 가시가 솟는 쇳소리
  alarm() { if (!assetPacks.sfx.done) return; for (let i = 0; i < 3; i++) { this.tone('sine', 392, 262, .34, .34, i * .42); this.tone('triangle', 196, 131, .34, .2, i * .42); } this.noise(1.2, .1, 420); },
  trapArm() { if (!assetPacks.sfx.done) return; this.noise(.05, .22, 3200); this.tone('triangle', 520, 380, .08, .16); this.tone('triangle', 520, 380, .08, .14, .3); this.tone('triangle', 620, 420, .08, .16, .6); },
  trapUp() { if (!assetPacks.sfx.done) return; this.noise(.12, .3, 6500); this.tone('triangle', 1400, 2400, .09, .18); },
  spit() { if (this.limit('sp', 70)) { this.tone('sine', 240, 520, .08, .2); this.noise(.05, .1, 2000); } },
  zap() { if (this.limit('z', 50)) { this.noise(.08, .2, 8000); this.tone('sawtooth', 1200, 200, .08, .12); } },
  door() { this.tone('sine', 300, 900, .18, .2); this.tone('triangle', 600, 1500, .2, .1, .04); },
  buy() { [0, .06, .12, .2].forEach((d, i) => this.tone('square', 700 * (1 + i * .2), 800 * (1 + i * .2), .08, .13, d)); },
  tap() { this.tone('triangle', 900, 700, .04, .12); },
  equip() { this.tone('square', 300, 600, .08, .16); this.noise(.06, .14, 3500); this.tone('triangle', 1200, 1600, .08, .08, .05); },
  upgrade() { [0, .05, .1].forEach((d, i) => this.tone('triangle', 800 * (1 + i * .3), 1000 * (1 + i * .3), .09, .16, d)); },
  start() { [0, .08, .16, .26].forEach((d, i) => this.tone('square', 392 * Math.pow(1.26, i), 400 * Math.pow(1.26, i), .12, .14, d)); },
  cardOpen() { this.tone('sine', 200, 500, .22, .2); this.noise(.2, .08, 2000); },
  cardTick() { if (this.limit('ct', 70)) this.tone('square', 1100, 900, .02, .05); },
  cardLock(t) { this.tone('square', 500 + t * 220, 760 + t * 300, .12, .16); this.noise(.08, .14, 5000); },
  cardOpen2() { this.noise(.1, .1, 3500); },
  // 상자 두구두구: 갈수록 높고 빨라지는 북소리
  drum(i) { this.tone('triangle', 90 + i * 14, 60 + i * 10, .12, .3); this.noise(.06, .18, 900 + i * 260); },
  // 등급이 오를 때: 단계가 높을수록 높고 길고 화려하다
  cardUp(s) { this.tone('triangle', 420 + s * 180, 900 + s * 320, .16 + s * .05, .22); this.tone('sine', 840 + s * 360, 1700 + s * 500, .1 + s * .06, .12); this.noise(.12 + s * .05, .1 + s * .04, 4200 + s * 900); if (s === 3) this.tone('square', 1320, 2640, .35, .08); },
  setMute(m) { this.muted = m; if (typeof Meta !== 'undefined') { Meta.s.opt.mute = m; Meta.save(); } this.updateVolumes(); },
  setVolumes(bgm, sfxv) { this.bgmVol = Math.max(0, Math.min(1, bgm)); this.sfxVol = Math.max(0, Math.min(1, sfxv)); this.muted = false; this.updateVolumes(); if (typeof Meta !== 'undefined') { Meta.s.opt.bgmVol = this.bgmVol; Meta.s.opt.sfxVol = this.sfxVol; Meta.s.opt.mute = false; Meta.save(); } },
  updateVolumes() { if (this.master) this.master.gain.value = this.sfxVol; const v = this.bgmLevel(); if (this.bgmGain) { const g = this.bgmGain.gain; if (this.ctx && g.cancelScheduledValues) g.cancelScheduledValues(this.ctx.currentTime); g.value = v; } if (this.bgmEl) this.bgmEl.volume = v; },
  /* v57 배경음 크기: 평소 .34, 카드 · 결과 · 일시정지 창이 떠 있는 동안(duck) 절반, 소리 끄기면 0 */
  bgmLevel() { return this.muted ? 0 : this.bgmVol * (this._duck ? .5 : 1); },
  duck(on) {
    on = !!on; if (on === !!this._duck) return; this._duck = on; const v = this.bgmLevel();
    if (this.bgmGain && this.ctx) { const g = this.bgmGain.gain, t = this.ctx.currentTime; try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + .3); } catch (e) { g.value = v; } }
    if (this.bgmEl) this.bgmEl.volume = v;
  },
  /* 배경음: 앞뒤를 겹쳐 만든 파일을 버퍼로 반복한다(인코더 공백을 건너뛴다). 곡이 바뀌면 교차로 줄인다 */
  bgmCache: {}, bgmNow: null, bgmSrc: null, bgmGain: null, bgmWant: null,
  async bgmFor(kind, biome) {
    if (runPending) return;
    const name = kind === 'lobby' ? 'lobby' : kind === 'boss' ? 'boss' : biome;
    this.bgmWant = name;
    if (!this.ctx || this.bgmNow === name) return;
    if (!this.bgmGain) { this.bgmGain = this.ctx.createGain(); this.bgmGain.gain.value = this.bgmLevel(); this.bgmGain.connect(this.ctx.destination); }
    let buf = this.bgmCache[name];
    if (!buf) {
      try { const r = await fetch(`assets/bgm/${name}.mp3`), ab = await r.arrayBuffer(); buf = this.bgmCache[name] = await this.ctx.decodeAudioData(ab); }
      catch (e) {
        // 파일을 직접 못 읽는 환경: audio 태그로 반복한다
        if (this.bgmEl) this.bgmEl.pause();
        try { const el = new Audio(`assets/bgm/${name}.mp3`); el.loop = true; el.volume = this.bgmLevel(); el.play().catch(() => {}); this.bgmEl = el; this.bgmNow = name; } catch (e2) {}
        return;
      }
    }
    if (this.bgmWant !== name) return;
    const c = this.ctx, t = c.currentTime;
    if (this.bgmSrc) { const old = this.bgmSrc; old.fade.gain.setValueAtTime(1, t); old.fade.gain.linearRampToValueAtTime(0, t + .5); old.stop(t + .55); }
    const src = c.createBufferSource(), f = c.createGain(); src.buffer = buf; src.loop = true; src.loopStart = .06; src.loopEnd = buf.duration - .06; src.fade = f;
    f.gain.setValueAtTime(0, t); f.gain.linearRampToValueAtTime(1, t + .6); src.connect(f); f.connect(this.bgmGain); src.start(t, .06);
    this.bgmSrc = src; this.bgmNow = name;
  },
  flap() { this.noise(.1, .17, 2600); this.tone('sine', 240, 420, .08, .08); },   // 모자 날개 퍼덕임
  paper() { if (this.limit('pp', 40)) this.noise(.04, .12, 4200); },
  jump(n) { this.tone('square', 300 + n * 140, 620 + n * 200, .11, .16); },
  empty() { if (this.limit('e', 200)) this.tone('square', 150, 110, .05, .14); },
  fizzle() { if (this.limit('f', 180)) this.tone('sawtooth', 190, 90, .09, .12); },
  land() { if (this.limit('l', 90)) this.noise(.05, .16, 700); },
  stomp(combo = 0) { const k = 1 + Math.min(combo, 24) * .03; this.tone('square', 240 * k, 60, .12, .4); this.noise(.12, .36, 2600); this.tone('sine', 110, 40, .16, .5); this.tone('square', 900 * k, 1400 * k, .08, .12, .03); },
  kill(combo = 0) { if (this.limit('k', 26)) { const k = 1 + Math.min(combo, 24) * .035; this.noise(.14, .3, 3400); this.tone('square', 340 * k, 70, .12, .22); this.tone('sine', 150, 46, .12, .34); this.tone('triangle', 1400 * k, 1900 * k, .05, .09, .015); } },
  hit() { if (this.limit('h', 40)) { this.tone('square', 640, 300, .04, .12); this.noise(.04, .14, 5000); } },
  ping() { if (this.limit('p', 60)) this.tone('triangle', 1500, 1100, .05, .12); },
  brk() { if (this.limit('b', 40)) this.noise(.13, .26, 1500); },
  // v33 신성 폭주 '빠빰': 1박 = 짧고 단단한 타격음, 2박 = 위로 솟는 화음 + 쉭 소리. 연장 = 짧은 반짝, 꺼짐 = 내려가는 소리
  highBeat1() { this.tone('square', 520, 780, .08, .2); this.noise(.07, .26, 2400); this.tone('sine', 130, 60, .12, .4); },
  highBeat2() { this.tone('triangle', 520, 1040, .32, .2); this.tone('triangle', 780, 1560, .32, .14, .02); this.tone('square', 1040, 2080, .18, .08, .05); this.noise(.3, .22, 5200); this.tone('sine', 98, 49, .4, .45); },
  highUp() { this.tone('triangle', 880, 1320, .12, .14); this.tone('triangle', 1320, 1760, .12, .1, .06); },
  highFlick() { this.noise(.05, .07, 3200); this.tone('square', 120, 90, .05, .035); },   // v34 전등이 끊길 때 작게 지직
  highOff() { this.tone('sine', 900, 300, .25, .12); },
  gem(chain) { if (this.limit('g', 28)) this.tone('sine', 900 + Math.min(chain, 100) * 9, 1300 + Math.min(chain, 100) * 9, .05, .09); },
  hurt() { this.tone('sawtooth', 300, 60, .24, .34); this.noise(.16, .3, 1200); },
  reward() { [0, .07, .14].forEach((d, i) => this.tone('square', 620 * (1 + i * .25), 660 * (1 + i * .25), .09, .14, d)); },
  over() { this.tone('sawtooth', 300, 40, .7, .3); },
  charge() {}, warn() {}, tired() {}, wake() {}, dash() {}, light() {},   // v110 아래 SFX_FILE의 녹음 소리로만(파일이 없으면 조용히)
  card() { this.tone('square', 660, 990, .1, .16); },
};

/* ───── v37 효과음 = 녹음 질감 소리 파일(assets/sfx_pack.js). 2026-11-18 '오락실 같다 · 신경이 날카롭다' 피드백으로 합성음을 바꿨다.
   묶음을 받거나 소리를 푸는 동안에는 조용히 지나가고 실패하면 예전 합성음으로 낸다. 같은 소리 반복이 귀에 박히지 않게 재생 속도를 ±3% 흔든다.
   한꺼번에 울리는 소리는 10개까지(넘치면 새 소리를 버린다) — 겹쳐서 시끄러워지는 것을 막는다. ───── */
Object.assign(sfx, {
  buf: {}, decoding: new Set(), voices: 0,
  loadPack() {
    const P = window.GF_SFX; if (!P || !this.ctx) return;
    for (const [k, url] of Object.entries(P)) {
      if (this.buf[k] || this.decoding.has(k)) continue;
      this.decoding.add(k);
      const ng = () => { this.decoding.delete(k); };
      try {
        const bin = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const ok = b => { this.buf[k] = b; ng(); };
        const pr = this.ctx.decodeAudioData(u.buffer, ok, ng); if (pr && pr.catch) pr.catch(ng);   // 옛 사파리는 콜백 방식
      } catch (e) { ng(); }
    }
  },
  play(k, vol = 1, rate = 1, delay = 0) {
    const b = this.buf[k]; if (!b) return false;
    if (!this.ctx || this.muted || !this.sfxVol) return true;
    if (this.voices >= (SFX_MAIN.has(k) ? 14 : 10)) return true;
    if (this.ctx.state !== 'running' && (document.hidden || this.voices >= 2)) return true;   // v110 소리 장치가 멈춘 동안 쌓였다가 돌아올 때 한꺼번에 터지던 것
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + delay;
    s.buffer = b; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = vol;
    s.connect(g); g.connect(this.master); s.start(t); this.voices++; s.onended = () => { this.voices--; };
    return true;
  },
});
// 이름: [파일, 크기, 재생 속도(인자 → 값), 같은 소리 최소 간격 ms]. 콤보 · 연쇄로 아주 조금씩만 높아진다(최대 +12% — '튀고 오락실 같다' 피드백).
/* v110 아이폰: 전화 · 알림 뒤 소리 장치가 'interrupted'로 멈추면 아무 곳이나 처음 누를 때 되살린다(예전엔 몇몇 단추만) */
addEventListener('pointerdown', () => { const c = sfx.ctx; if (c && c.state !== 'running' && c.state !== 'closed') { const r = c.resume(); if (r && r.catch) r.catch(() => {}); } }, true);
/* v57: 창이 떠 있는지 0.2초마다 보고 배경음을 낮춘다/되돌린다(창을 여닫는 길이 여러 갈래라 한곳에서 본다) */
setInterval(() => { try { sfx.duck(!!document.querySelector('#mCard.on, #mResult.on, #mPause.on')); } catch (e) {} }, 200);
const SFX_FILE = {
  shot: ['shot_letter', .8],
  boom: ['boom', .9, null, 50], pop: ['pop', .45, r => .94 + Math.min(Math.max((90 - (r || 60)) / 60, -.5), .5) * .12, 80],   // v38.1 pop = 탄 · 밟기 충격파가 터지는 소리(작게, 반지름이 클수록 조금 낮게)
  bigBoom: ['bigBoom', 1], bossHit: ['bossHit', .8, null, 60], roar: ['roar', .8, null, 200], rumble: ['rumble', .7, null, 250],
  spit: ['spit', .7, null, 70], zap: ['zap', .7, null, 50], door: ['door', .8],
  buy: ['buy', .8], tap: ['tap', .7, null, 40], equip: ['equip', .8], upgrade: ['upgrade', .8], start: ['start', .9],
  cardOpen: ['cardOpen', .8], cardTick: ['cardTick', .5, null, 70], cardLock: ['cardLock', .8, t => 1 + (t || 0) * .05, 45], cardOpen2: ['cardOpen', .45, () => .9, 45],
  drum: ['drum', .9, i => 1 + Math.min(i || 0, 8) * .015], cardUp: ['cardUp', .8, s => 1 + (s || 0) * .04, 45],
  flap: ['flap', .6], paper: ['shot_letter', .35, null, 40], jump: ['jump', .7, n => 1 + Math.min(n || 0, 3) * .05],
  empty: ['empty', .6, null, 200], fizzle: ['fizzle', .6, null, 180], land: ['land', .6, null, 90],
  stomp: ['stomp', 1, c => 1 + Math.min(c || 0, 24) * .005], kill: ['kill', .9, c => 1 + Math.min(c || 0, 24) * .005, 45],
  hit: ['hit', .7, null, 60], ping: ['ping', .5, null, 90], brk: ['brk', .7, null, 70],
  light: ['pop', .34, j => .86 + Math.min(j || 0, 5) * .04, 60],   // v118 등잔에 불이 붙음(이미 있는 소리를 낮고 작게, 하나씩 오름)
  highBeat1: ['drum', 1, () => .9], highBeat2: ['powerUp', 1], highUp: ['upgrade', .5, () => 1.08], highFlick: ['fizzle', .3, null, 120], highOff: ['powerOff', .8],
  gem: ['gem', .5, n => 1 + Math.min(n || 0, 100) * .0012, 45], hurt: ['hurt', .9], reward: ['reward', .8, null, 160], over: ['over', .9], card: ['card', .7],
  // v110 소리가 비어 있던 순간(이미 있는 녹음 소리를 작게): 괴물 기 모음 · 보스 예고 · 보스 숨 고르기 시작 / 끝 · 박쥐 · 그림자의 휙
  charge: ['fizzle', .4, () => .85, 320], warn: ['rumble', .38, () => 1.15, 300], tired: ['powerOff', .6, () => .95, 200], wake: ['flap', .75, () => .85, 200], dash: ['flap', .55, () => .8, 130],
};
const SFX_MAIN = new Set(['roar', 'stomp', 'hurt', 'over', 'reward', 'bigBoom', 'bossHit', 'powerUp']);   // v110 소리가 10개 겹쳐 꽉 차도 이것들은 14개까지 낸다(예전엔 보스 포효도 잘렸다)
for (const [name, [file, vol, rf, gap]] of Object.entries(SFX_FILE)) {
  const old = sfx[name];
  sfx[name] = function (...a) {
    if (!assetPacks.sfx.done || this.decoding.has(file)) return;
    if (!this.buf[file]) return old.apply(this, a);
    if (gap && !this.limit('f_' + name, gap)) return;
    this.play(file, vol, rf ? rf(...a) : 1);
  };
}
{ const old = sfx.shotOf;
  // 아폴론 음표: 다섯 음을 차례로(낮은 음역 안에서). 새 신 6종 포함 12명 모두 자기 소리 파일
  sfx.shotOf = function (k) {
    const f = 'shot_' + k;
    if (!assetPacks.sfx.done || this.decoding.has(f)) return;
    if (!this.buf[f]) return old.call(this, k);
    let r = 1; if (k === 'note') { this._ni = ((this._ni || 0) + 1) % 5; r = [1, 1.06, 1.12, 1.19, 1.26][this._ni] * .9; }
    this.play(f, .75, r);
  };
}

/* ───── 화면 치수 ───── */
const view = { W: 0, H: 0, dpr: 1, s: 1, worldH: 0, safeT: 0, safeB: 0, u: 1 };
const ui = { stickHome: { x: 0, y: 0 }, knobR: 0, baseR: 0, travel: 0, zone: {}, btn: { x: 0, y: 0, r: 0 }, attack: null, jumpCenter: null, jumpTop: { x: 0, y: 0 } };
var layout = function () {
  const vw = innerWidth, vh = innerHeight, W = Math.min(vw, Math.round(vh * 9 / 16)), H = vh;
  stage.style.width = W + 'px';
  const m = getComputedStyle($('measure'));
  view.safeT = parseFloat(m.paddingTop) || 0; view.safeB = parseFloat(m.paddingBottom) || 0;
  view.W = W; view.H = H; view.dpr = Math.min(devicePixelRatio || 1, 2.5);
  view.s = W / VIEW_W; view.worldH = H / view.s;
  cv.width = Math.round(W * view.dpr); cv.height = Math.round(H * view.dpr);
  const u = view.u = W / PPT.phoneW;
  ui.knobR = PPT.stick.knobR * u; ui.baseR = ui.knobR * STICK_RADIUS_RATIO; ui.travel = ui.baseR - ui.knobR;
  ui.stickHome.x = PPT.stick.left * u; ui.stickHome.y = H - PPT.stick.bottom * u - view.safeB;
  ui.zone = { x0: W * PPT.touch.x0, x1: W * PPT.touch.x1, y0: H * PPT.zone.y0, y1: H * PPT.zone.y1, sx0: W * PPT.zone.x0, sx1: W * PPT.zone.x1 };
  const b = ui.btn; b.x = W - PPT.btn.right * u; b.y = H - PPT.btn.bottom * u - view.safeB; b.r = PPT.btn.r * u;
  ui.attack = ui.jumpCenter = b; ui.jumpTop = { x: b.x, y: b.y - b.r };   // 예전 이름(시험·안내 글자 자리)도 같은 버튼을 가리킨다
  input.resetStickVisual();
};

/* ───── 입력 ───── */
const input = {
  ptr: new Map(), axis: 0, attackHeld: false, jumpHeld: false, jumpEdge: false, attackEdge: false,
  stick: { id: null, tx: 0, bias: 0, ox: 0, oy: 0, dx: 0, knobX: 0, knobY: 0, baseX: 0, baseY: 0, baseAlpha: 0, pop: 0, dirL: 0, dirR: 0, centerX: 0, centerY: 0 },
  keys: { l: false, r: false, a: false, j: false }, blockUntil: 0, lateTap: 0,
  resetStickVisual() { const s = this.stick; if (s.id !== null) return; s.knobX = s.centerX = s.baseX = ui.stickHome.x; s.knobY = s.centerY = s.baseY = ui.stickHome.y; },
  inZone(x, y) { const z = ui.zone; return x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1; },
  hitJump(x, y, pad = 0) {
    const b = ui.btn, B = PPT.btn; if (Math.hypot(x - b.x, y - b.y) <= b.r * B.hitR + pad) return true;
    return x > ui.zone.x1 && x >= b.x - b.r * B.ext.left - pad && y >= b.y - b.r * B.ext.up - pad;
  },
  /* v91(2026-12-23 오너 '이동 · 점프가 살짝 씹힘'): 화면에 닿은 손가락은 상태와 상관없이 모두 기억한다.
     예전에는 ① 카드 창 · 판 시작 · 보스 등장 뒤에 누르고 있던 손가락을 잊어버려 뗐다 다시 눌러야 했고 ② 앞 손가락을 떼기 전에 닿은 새 손가락이 버려졌고
     ③ 엄지가 옆으로 밀려나면 되돌아올 때 그만큼 헛돌았고 ④ 조이스틱 옆쪽을 톡 누르면 아무 일도 없었다 */
  live() { return game.state === 'play' && performance.now() >= this.blockUntil; },
  down(e) {
    sfx.init();
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const role = this.hitJump(x, y) ? 'jump' : this.inZone(x, y) ? 'stick' : null;
    if (!role) return;
    this.ptr.set(e.pointerId, { role, x, y, x0: x, y0: y, at: performance.now(), wait: true });
    if (this.live()) this.wake();
  },
  /* 기다리던 손가락을 쓰기 시작한다(입력을 받는 때가 되면 매 프레임) */
  wake() {
    for (const [id, p] of this.ptr) {
      if (!p.wait) continue;
      if (p.role === 'stick') { if (this.stick.id !== null) continue; p.wait = false; this.beginStick(id, p.x0, p.y0); this.pull(p.x); }
      else { p.wait = false; if (performance.now() - p.at < PRESS_KEEP) { this.jumpEdge = true; btnAnim.ring = 1; } this.syncButtons(); }
    }
  },
  move(e) {
    const p = this.ptr.get(e.pointerId); if (!p) return;
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    p.x = x; p.y = y;
    if (p.role === 'stick' && this.stick.id === e.pointerId) this.pull(x);
  },
  /* 조이스틱 끌기. 톡 누름(bias): 쉬는 자리의 옆쪽을 누르면 그쪽으로 바로 간다. 끌기 시작하면 누른 점 기준.
     끝까지 민 뒤 더 밀면 기준점이 따라온다 → 반대로 꺾을 때 헛도는 거리가 없다(그림 중심은 그대로) */
  pull(x) {
    const s = this.stick, d = x - s.tx;
    if (s.bias && Math.abs(d) > STICK_DEAD_PX) { s.ox = Math.sign(d) === Math.sign(s.bias) ? s.tx - s.bias : s.tx; s.bias = 0; }
    s.dx = s.bias || x - s.ox;
    const m = ui.travel * 1.2; if (Math.abs(s.dx) > m) { s.ox = x - Math.sign(s.dx) * m; s.dx = x - s.ox; }
  },
  up(e) {
    const p = this.ptr.get(e.pointerId); if (!p) return; this.ptr.delete(e.pointerId);
    if (p.role !== 'stick') { if (p.wait && p.at && performance.now() - p.at < PRESS_KEEP) this.lateTap = p.at; this.syncButtons(); return; }   // 막힌 순간에 톡 눌렀다 뗀 점프도 기억
    if (this.stick.id === e.pointerId) { this.endStick(); if (this.live()) this.wake(); }   // 먼저 닿아 있던 다른 손가락이 바로 이어받는다
  },
  beginStick(id, x, y) {
    // 화면 맨 왼쪽 끝(16px 안)에 엄지를 대면 더 밀 자리가 없으므로, 시작점을 16px로 잡아 그 자리 그대로 왼쪽 입력이 되게 한다(2026-11-07)
    const s = this.stick; s.id = id; s.ox = Math.max(x, 16); s.oy = y; s.dx = x - s.ox; s.tx = s.ox; s.bias = 0;
    { const h = ui.stickHome, b = s.ox - h.x; if (Math.abs(b) > ui.knobR * .5 && Math.abs(b) <= ui.baseR && Math.abs(y - h.y) <= ui.baseR) s.dx = s.bias = clamp(b, -ui.travel, ui.travel); }
    const ax = clamp(x, ui.knobR + 3, Math.max(ui.knobR + 3, ui.zone.sx1)), ay = clamp(y, ui.knobR + 3, view.H - ui.knobR - 3 - view.safeB * .5);
    s.centerX = s.baseX = s.knobX = ax; s.centerY = s.baseY = s.knobY = ay; s.baseAlpha = .35; s.pop = 0;
  },
  endStick() { const s = this.stick; s.id = null; s.dx = 0; s.centerX = ui.stickHome.x; s.centerY = ui.stickHome.y; },
  syncButtons() { let j = false; for (const p of this.ptr.values()) if (p.role === 'jump' && !p.wait) j = true; this.attackHeld = false; this.jumpHeld = j; },
  /* 누름을 모두 멈춘다. 아직 화면에 닿아 있는 손가락은 '기다림'으로 남겨, 다시 받을 때 뗐다 누르지 않아도 이어진다(점프는 새로 눌러야 뛴다) */
  clearAll() { for (const p of this.ptr.values()) { p.wait = true; p.at = 0; p.x0 = p.x; p.y0 = p.y; } this.lateTap = 0; this.attackHeld = this.jumpHeld = this.jumpEdge = this.attackEdge = false; if (this.stick.id !== null) this.endStick(); this.keys.l = this.keys.r = this.keys.a = this.keys.j = false; },
  /* 폰이 알려 주는 실제 손가락 수(n)로 유령 손가락을 치운다: 뗀 소식(pointerup)을 놓쳐도 조이스틱이 잠기지 않게 */
  sweep(n) { if (this.ptr.size <= n) return; const ids = [...this.ptr.keys()]; for (const id of ids.slice(0, ids.length - n)) { const st = this.stick.id === id; this.ptr.delete(id); if (st) this.endStick(); } this.syncButtons(); if (n && this.live()) this.wake(); },
  reset() { this.ptr.clear(); this.clearAll(); },   // 손가락 기록까지 지움(창을 벗어남)
  update(dt) {
    if (this.live()) { if (this.ptr.size) this.wake(); if (this.lateTap) { if (performance.now() - this.lateTap < PRESS_KEEP) { this.jumpEdge = true; btnAnim.ring = 1; } this.lateTap = 0; } }
    const s = this.stick; let axis = 0;
    if (s.id !== null) {
      const dx = s.dx, leftReach = Math.max(14, Math.min(ui.travel, s.ox - 2)), reach = dx < 0 ? leftReach : ui.travel;
      const dead = Math.min(STICK_DEAD_PX, reach * .3), mag = clamp((Math.abs(dx) - dead) / (reach - dead), 0, 1);
      axis = Math.sign(dx) * Math.pow(mag, .55);   // 살짝만 밀어도 빠르게. 끊어 누르는 다운웰 손맛
      s.knobX = s.centerX + clamp(dx, -ui.travel, ui.travel); s.knobY = s.centerY; s.baseX = s.centerX; s.baseY = s.centerY;
      s.baseAlpha = approachSnap(s.baseAlpha, 1, 22, dt); s.pop = approachSnap(s.pop, 1, 26, dt);
    } else {
      const k = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); if (k) axis = k;
      s.knobX = approachSnap(s.knobX, ui.stickHome.x + k * ui.travel * .9, 24, dt, .3);
      s.knobY = approachSnap(s.knobY, ui.stickHome.y, 24, dt, .3);
      s.baseAlpha = approachSnap(s.baseAlpha, k ? 1 : 0, k ? 22 : 18, dt);
      if (k) { s.baseX = ui.stickHome.x; s.baseY = ui.stickHome.y; s.pop = 1; }
    }
    this.axis = axis;
    const on = Math.min(Math.abs(axis) * 2.2, 1);
    s.dirL = approachSnap(s.dirL, axis < 0 ? on : 0, 20, dt); s.dirR = approachSnap(s.dirR, axis > 0 ? on : 0, 20, dt);
  },
};
for (const [t, fn] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up'], ['lostpointercapture', 'up']])
  cv.addEventListener(t, e => { e.preventDefault(); input[fn](e); }, { passive: false });
for (const t of ['touchstart', 'touchend', 'touchcancel']) cv.addEventListener(t, e => { if (e.touches && e.touches.length < 2) input.sweep(e.touches.length); }, { passive: true });   // v91
for (const t of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'dblclick', 'contextmenu']) cv.addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('blur', () => input.reset());
document.addEventListener('visibilitychange', () => { if (document.hidden) { input.reset(); if (sfx.ctx) sfx.ctx.suspend(); if (game.state === 'play' && typeof UI !== 'undefined') UI.pause(); } else if (sfx.ctx) sfx.ctx.resume(); });
addEventListener('keydown', e => {
  sfx.init();
  const k = KEYMAP[e.code];
  if (!k) return;
  e.preventDefault();
  if (e.repeat) return;
  // 모달: 왼쪽·오른쪽으로 고르고 공격 키로 결정
  if (game.state !== 'play') { modalKey(k); return; }
  if (k === 'j' && !input.keys.j) { input.jumpEdge = true; btnAnim.ring = 1; }
  if (k === 'a' && !input.keys.a) input.attackEdge = true;   // O 키 = 문·좌판·휴식 물건 쓰기(시험용). 버튼으로는 그 앞 바닥에서 점프 버튼
  input.keys[k] = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) input.keys[k] = false; });

/* ───── 난수 ───── */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ───── 지형: 칸 격자 ───── */
const EMPTY = 0, HARD = 1, BREAK = 2, ONEWAY = 3, SPIKE = 4, TRAP = 5;   // TRAP = v46 가시 함정 턱(밟으면 잠시 뒤 가시가 솟는다, zones.js)
const lvl = { rows: 0, grid: null, hp: null, at(c, r) { if (c < 0 || c >= COLS) return HARD; if (r < 0 || r >= this.rows) return EMPTY; return this.grid[r * COLS + c]; }, set(c, r, v) { if (c >= 0 && c < COLS && r >= 0 && r < this.rows) this.grid[r * COLS + c] = v; } };
const isSolid = t => t === HARD || t === BREAK || t === SPIKE || t === TRAP;

/* ───── 상태 ───── */
const game = {
  state: 'title', t: 0, wave: 1, seed: 7, rand: Math.random,
  enemies: [], jars: [], shards: [], bullets: [], fx: [], popups: [], dust: [], decor: [],
  levelH: 0, cam: 0, kick: 0, shake: 0, hitStop: 0, flash: 0, portal: null,
  cards: new Set(), choiceBonus: 0, kills: 0, maxCombo: 0, shardTotal: 0, god: false, p: null,
  stats: { jumps: 0 }, fall: null,
};
const has = id => game.cards.has(id);
function newPlayer() {
  return {
    x: WORLD_W / 2, y: 40, vx: 0, vy: 0, w: 20, h: 34, face: 1, onGround: false,
    hp: 100, maxHp: 100, ammo: 8, maxAmmo: 8, gauge: 100, jumps: 0, gaugeFlash: 0,
    coyote: 0, buffer: 0, fireT: 0, inv: 0, combo: 0, shards: 0, sndChain: 0, sndT: 0, high: false, highT: 0,
    attackPose: 0, throwT: 0, shotN: 0, hurtT: 0, landT: 0, tilt: 0, flip: -1, breath: 0, glide: 3, squash: 0, emptyT: 0, spin: 0, walk: 0,
  };
}
$('gear').onclick = () => $('tools').classList.toggle('on');
$('optGod').onchange = e => { game.god = e.target.checked; };
$('optMute').onchange = e => { sfx.muted = e.target.checked; };
(function buildTuner() {
  const box = $('tuner');
  for (const [key, label, min, max, step] of TUNE_UI) {
    const row = document.createElement('label');
    row.className = 'tn';
    const fmt = v => (step < 1 ? (+v).toFixed(2) : Math.round(v));
    row.innerHTML = `<span>${label}</span><input type="range" id="tn_${key}" min="${min}" max="${max}" step="${step}" value="${T[key]}"><b>${fmt(T[key])}</b>`;
    const inp = row.querySelector('input'), val = row.querySelector('b');
    inp.oninput = () => { T[key] = +inp.value; val.textContent = fmt(T[key]); try { localStorage.setItem('gf_tune', JSON.stringify(T)); } catch (e) {} };
    box.appendChild(row);
  }
  $('tnReset').onclick = () => {
    Object.assign(T, TUNE_DEFAULT);
    try { localStorage.removeItem('gf_tune'); } catch (e) {}
    for (const [key, , , , step] of TUNE_UI) { const i = $('tn_' + key); i.value = T[key]; i.nextElementSibling.textContent = step < 1 ? (+T[key]).toFixed(2) : Math.round(T[key]); }
  };
})();

/* ───── 이펙트 ─────
   헤르메스의 무기는 바람에 실어 던지는 날개 편지다. 총구 불꽃 대신 바람·깃털·종이로 통일한다 */
/* v68 N19 '효과 줄이기'(설정, 느린 폰용): 입자 수를 절반으로, 화면의 작은 입자를 최대 FX_LOW_CAP개로. 타격 반응(흔들림 · 멈칫 · 소리 · 숫자)은 그대로 */
const FX_LOW_CAP = 110, FX_SMALL = new Set(['dot', 'chunk', 'spr', 'puff', 'bit']);
const fxLow = () => { try { return !!Meta.s.opt.lowFx; } catch (e) { return false; } };
const fxN = n => fxLow() ? Math.ceil(n / 2) : n;
function puff(x, y, n = 3, spread = 12, r = 6) {
  n = fxN(n); for (let i = 0; i < n; i++) game.fx.push({ type: 'puff', x: x + (i - (n - 1) / 2) * spread * .55, y: y - Math.random() * 7, vx: (i - (n - 1) / 2) * (38 + Math.random() * 44), vy: -4 - Math.random() * 38, r: r * (.5 + Math.random() * .75), t: 0, life: .2 + Math.random() * .09 });
}
function gust(x, y, r = 30) { game.fx.push({ type: 'gust', x, y, r, t: 0, life: .22 }); }
function feathers(x, y, n, sp = 90) {
  n = fxN(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    game.fx.push({ type: 'spr', name: Math.random() < .5 ? 'fx_feather1' : 'fx_feather2', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 20, g: 110, drag: 4, rot: Math.random() * 6, vr: (Math.random() - .5) * 7, w: 10 + Math.random() * 3, flutter: 22, ph: Math.random() * 6, t: 0, life: .55 + Math.random() * .35 });
  }
}
function paperBits(x, y, n = 2) {
  n = fxN(n);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, sp = 90 + Math.random() * 120;
    game.fx.push({ type: 'spr', name: 'fx_scrap', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520, drag: 1.6, rot: Math.random() * 6, vr: (Math.random() - .5) * 16, w: 6 + Math.random() * 3, t: 0, life: .3 + Math.random() * .15 });
  }
  if (Math.random() < .3) game.fx.push({ type: 'spr', name: 'fx_seal', x, y, vx: (Math.random() - .5) * 120, vy: -110, g: 700, drag: 1, rot: 0, vr: 12, w: 6, t: 0, life: .34 });
}
// 그림 조각: 블록·항아리 그림을 그대로 잘라 날린다(같은 질감)
function popup(x, y, text, col = '#fff', big = false, icon = null, follow = 0) { game.popups.push({ x, y, text, col, t: 0, big, icon, follow }); }   // v79 icon = 글 왼쪽 그림(IMG 이름) · follow = 캐릭터 발에서 위로 몇 px(0 = 세계에 고정)
function sparks(x, y, n, col, sp = 150, life = .35, r = 2.4, spk = false) {   // v88 spk = 그린 반짝이로
  n = fxN(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (.3 + Math.random());
    game.fx.push({ type: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (.5 + Math.random() * .7), r: r * (.6 + Math.random() * .8), col, g: 400, spk });
  }
}
function chunks(x, y, n, cols, sp = 220, size = 4.5) {
  n = fxN(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (.4 + Math.random());
    game.fx.push({ type: 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, life: .55 + Math.random() * .3, r: size * (.6 + Math.random() * .8), rot: Math.random() * 6, vr: (Math.random() - .5) * 18, col: cols[i % cols.length] });
  }
}
/* piece: 한 알의 값을 정할 때(루비 광맥 = 5, 작은 루비 그림). 없으면 10짜리 황금과 2짜리 루비로 나눈다 */
function spawnShards(x, y, value, piece, delay = 0) {   // v77 delay: 이 파편이 주인공에게 날아오기 시작하는 시각을 늦춘다(보스 처치 때 차례로 빨려 오게)
  let left = Math.max(1, Math.round(value * SHARD.k));   // v40 양 × 0.8, 작은 조각 값 2 → 3(조각 수는 약 절반)
  while (left > 0) {
    const v = piece ? Math.min(piece, left) : left >= 10 ? 10 : Math.min(SHARD.small, left); left -= v;
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, sp = 150 + Math.random() * 190;
    game.shards.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, v, t: 0, dl: delay });
  }
}
/* ───── 충돌 ───── */
function moveX(p, dx) {
  p.x += dx;
  const left = p.x - p.w / 2, right = p.x + p.w / 2, r0 = Math.floor((p.y - p.h / 2 + 2) / TILE), r1 = Math.floor((p.y + p.h / 2 - 2) / TILE);
  if (dx > 0) { const c = Math.floor(right / TILE); for (let r = r0; r <= r1; r++) if (isSolid(lvl.at(c, r))) { p.x = c * TILE - p.w / 2 - .01; p.vx = 0; return; } }
  else if (dx < 0) { const c = Math.floor(left / TILE); for (let r = r0; r <= r1; r++) if (isSolid(lvl.at(c, r))) { p.x = (c + 1) * TILE + p.w / 2 + .01; p.vx = 0; return; } }
}
function moveY(p, dy) {
  const before = p.y + p.h / 2; p.y += dy;
  const left = p.x - p.w / 2 + 1, right = p.x + p.w / 2 - 1, c0 = Math.floor(left / TILE), c1 = Math.floor(right / TILE);
  if (dy >= 0) {
    const after = p.y + p.h / 2, r = Math.floor(after / TILE), top = r * TILE;
    if (before > top + 1) return null;
    for (let c = c0; c <= c1; c++) {
      const t = lvl.at(c, r);
      if (t === EMPTY) continue;
      p.y = top - p.h / 2; return t;
    }
  } else {
    const head = p.y - p.h / 2, r = Math.floor(head / TILE);
    if (r < 0) return null;
    const lt = isSolid(lvl.at(c0, r)), rt = isSolid(lvl.at(c1, r));
    if (lt || rt) {
      // 머리가 모서리에 살짝 걸리면 옆으로 밀어 준다(걸리는 느낌 제거)
      const nudge = 7;
      if (lt && !rt && (c0 + 1) * TILE - left <= nudge) { p.x += (c0 + 1) * TILE - left + .1; return null; }
      if (rt && !lt && right - c1 * TILE <= nudge) { p.x -= right - c1 * TILE + .1; return null; }
      p.y = (r + 1) * TILE + p.h / 2; p.vy = Math.max(p.vy, 0);
    }
  }
  return null;
}

// 바닥이나 몬스터에 닿으면 탄과 점프가 둘 다 리셋된다
function refill(p) { p.ammo = p.maxAmmo; p.gauge = 100; p.jumps = 0; p.glide = 3; p.airJumped = false; }

/* ───── 1프레임(1/60초) 갱신 ───── */
function fxUpdate(dt) {
  const g = game;
  const bossK = g.hitStop > 0 ? 0 : g.timeScale * (g.slowT > 0 ? .35 : 1) * (has('kronos') ? .6 : 1);   // v99 보스 예고 띠(back)는 보스와 같은 시계로: 타격 멈춤 · 느려짐 동안 띠만 먼저 꺼지던 것
  for (const f of g.fx) {
    f.t += f.back ? dt * bossK : dt;
    if (f.type === 'spr' || f.type === 'bit' || f.type === 'puff') {
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; const dr = Math.exp(-(f.drag || 3) * dt); f.vx *= dr; if (f.flutter) { f.x += Math.sin(f.t * 8 + f.ph) * f.flutter * dt; f.vy *= dr; } if (f.vr) f.rot += f.vr * dt;
    } else if (f.type === 'dot' || f.type === 'chunk') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.type === 'chunk' ? 950 : (f.g || 200)) * dt; if (f.vr) f.rot += f.vr * dt; f.vx *= Math.exp(-1.6 * dt); }
  }
  g.fx = g.fx.filter(f => f.t < f.life);
  if (g.fx.length > FX_LOW_CAP && fxLow()) { let over = g.fx.length - FX_LOW_CAP; g.fx = g.fx.filter(f => over <= 0 || !FX_SMALL.has(f.type) || (over--, false)); }   // v68 N19 오래된 작은 입자부터 뺀다
  for (const m of g.popups) m.t += dt;
  if (g.hudBump) g.hudBump = Math.max(0, g.hudBump - dt * 4);   // v78 F05 위쪽 파편 숫자 튐이 0.25초에 가라앉음
  g.popups = g.popups.filter(m => m.t < (m.dmg ? .6 : 1));
}

/* ───── 그리기: 세계 ───── */
const wx = x => (x - VIEW_X) * view.s, wy = y => (y - game.cam) * view.s;
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// 칸 경계를 기기 픽셀에 맞춘다
// 탄 = 날개 편지. 날갯짓(펼침·접힘)과 작은 흔들림, 위로 남는 바람 줄기
// 상태 → 프레임. 원본 그림은 왼쪽을 보고 있어 오른쪽으로 갈 때 뒤집는다
/* v90(2026-12-23) 고리 박자 = 오너 타격 기준(흐름서 0-6 · M-30): 닿는 그 프레임이 가장 밝고 크며, 그 뒤로는 줄기만 한다(예전: 작은 빛살로 시작해 5~10프레임 뒤에 가장 밝았고 옅은 장 다음에 진한 장이 와 한 번 더 번쩍였다).
   그림 5장은 그대로, 순서만: 소용돌이(1) + 빛살(0) 겹 → 소용돌이 → 끊긴 붓 고리(2) → 반짝이(4), 옅은 고리(3)는 안 씀. [끝나는 때, 장, 투명도 시작 → 끝, 겹칠 장] */
const RING_STEPS = [[.12, 1, 1, .95, 0], [.22, 1, .86, .68], [.76, 2, 1, .55], [1, 4, 1, .4]];
function drawRingArt(im, x, y, r, k) {
  const cs = im.naturalHeight, S = RING_STEPS, j = Math.max(0, S.findIndex(q => k < q[0])), q = S[j], k0 = j ? S[j - 1][0] : 0, u = (k - k0) / (q[0] - k0), g = Math.max(0, (k - .12) / .88), D = r / .4 * (.72 + .48 * (1 - (1 - g) * (1 - g)));
  const put = (i, d, a) => { ctx.globalAlpha = a; ctx.drawImage(im, i * cs, 0, cs, cs, x - d / 2, y - d / 2, d, d); };
  put(q[1], D, q[2] + (q[3] - q[2]) * u); if (q[4] !== undefined) put(q[4], D, 1); ctx.globalAlpha = 1;
}
function drawFx() {
  const s = view.s;
  for (const f of game.fx) {
    const k = f.t / f.life, x = wx(f.x), y = wy(f.y);
    if ((f.type === 'puff' || f.type === 'line' || f.type === 'streak' || f.type === 'gust' || f.type === 'gustHand') && inrFx(f, k, x, y, s)) continue;   // v91 그린 먼지 · 속도 줄 · 바람(inrun.js)
    if (f.type === 'dot') {
      const im = f.spk && IMG.fx2_spark;   // v88 처치 반짝이 = 그린 반짝이(그 밖의 작은 점은 그대로)
      if (im && ok(im)) { const cs = im.naturalHeight, i = Math.max(0, SPARK_COL.indexOf(fxTone(f.col))), D = f.r * s * 3.4; ctx.globalAlpha = 1 - k; ctx.drawImage(im, i * cs, 0, cs, cs, x - D / 2, y - D / 2, D, D); ctx.globalAlpha = 1; continue; }
      if (f.spk) continue;
      // v88 그 밖의 작은 점(불씨 · 물방울 · 독 거품 · 꼬리)도 네모 대신 그린 둥근 방울(색은 7벌 중 가까운 것)
      const dr = IMG.fx2_drops; if (!ok(dr)) continue; const cs = dr.naturalWidth / 4, row = Math.max(0, DROP_ROW.indexOf(fxTone(f.col, true))), D = f.r * s * 2.4;
      ctx.globalAlpha = 1 - k; ctx.drawImage(dr, 0, row * cs, cs, cs, x - D / 2, y - D / 2, D, D); ctx.globalAlpha = 1; }
    else if (f.type === 'ring') {
      // v88 고리 = 그린 금빛 충격파 5장(빛살 → 소용돌이 → 붓 고리 → 옅어짐 → 반짝이), 색은 5벌 중 가까운 것. 그린 원 반지름이 칸의 0.4 → 예전 원 크기에 맞춘다
      if (f.kill) continue;   // 처치 터짐 그림 안에 고리가 이미 있다
      const im = IMG['fx2_ring_' + fxTone(f.col)]; if (!ok(im)) continue;
      // 중요도별(오너 2026-12-22): 큰 고리(전설 · 신성 폭주 · 카드 · 보스 = big 또는 예전 반지름 70 이상)는 크게, 보통 고리(줍기 · 얼음 · 표식 등)는 0.78배 · 1.3배 빨리 끝남. 첫 프레임부터 투명도 1(페이드인 없음)
      const big = f.big || f.r >= 70, kk = big ? k : k * 1.3; if (kk >= 1) continue;
      drawRingArt(im, x, y, f.r * s * (big ? 1 : .78), kk); }
    else if (f.type === 'burst') {
      // v88 처치 터짐 = 그린 8장(흰 번쩍 → 잉크가 터짐 → 붓 고리 · 방울 → 흩어짐). 폭발(fire)은 큰 흰 번쩍 1장만(3장째부터 보라 잉크) 쓰고 나머지는 고리 · 조각이 맡는다
      const im = IMG.fx2_kill; if (!ok(im)) continue;
      // 오너 타격 기준(2026-12-22): 닿는(처치되는) 바로 그 프레임에 가장 센 장이 터진다 — 시트 첫 장(작은 별 = 커지는 앞장)은 건너뛰고 큰 흰 번쩍부터
      const cs = im.naturalHeight, n = f.fire ? 1 : 7, i = 1 + Math.min(n - 1, Math.floor(k * n)), D = f.r * s * (f.fire ? 2.4 : f.imp > 1 ? 3.5 : 2.8);   // 중요도별 크기: 일반 작게 · 정예/보스 크게
      ctx.drawImage(im, i * cs, 0, cs, cs, x - D / 2, y - D / 2, D, D);
    } else if (f.type === 'line') { ctx.fillStyle = '#fff'; const w = 62 * s * (1 - k * .3), h = 5 * s * (1 - k); ctx.fillRect(x - w / 2, y - h / 2, w, h); }
    else if (f.type === 'gustHand') {
      // 던지는 순간 손끝의 바람: 아래로 벌어지는 작은 호
      const r = (7 + k * 10) * s; ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * .95})`; ctx.lineWidth = (3.4 * (1 - k) + .8) * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(x, y + k * 8 * s, r, r * .42, 0, .15, Math.PI - .15); ctx.stroke();
    } else if (f.type === 'gust') {
      // 발밑으로 퍼지는 바람 고리
      const rx = f.r * s * (.35 + k * .9), ry = rx * .3; ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * .9})`; ctx.lineWidth = (4.5 * (1 - k) + .8) * s; ctx.beginPath(); ctx.ellipse(x, y + k * 7 * s, rx, ry, 0, -.3, Math.PI + .3); ctx.stroke();
      ctx.strokeStyle = `rgba(190,232,255,${(1 - k) * .7})`; ctx.lineWidth = (2.6 * (1 - k) + .5) * s; ctx.beginPath(); ctx.ellipse(x, y + 5 * s + k * 13 * s, rx * .62, ry * .62, 0, -.2, Math.PI + .2); ctx.stroke();
    } else if (f.type === 'puff') {
      // 먼지 구름: 칠한 동그라미 두 겹. 사라질 때 작아진다
      const rr2 = f.r * s * (k < .25 ? .6 + k * 1.6 : 1 - (k - .25) * 1.2), al = (k < .5 ? 1 : (1 - k) / .5) * .85;
      ctx.globalAlpha = al; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, Math.max(.1, rr2), 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    } else if (f.type === 'streak') {
      ctx.fillStyle = `rgba(255,255,255,${(1 - k) * .75})`; ctx.fillRect(x - .9 * s, y - f.l * s, 1.8 * s, f.l * s);
    } else if (f.type === 'spr') {
      const im = IMG[f.name]; if (!ok(im)) continue; const w = f.w * s, h = w * im.naturalHeight / im.naturalWidth;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
    } else if (f.type === 'bit') {
      const im = IMG[f.name]; if (!ok(im)) continue; const w = f.w * s, h = f.h * s;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; ctx.drawImage(im, f.sx, f.sy, f.sw, f.sh, -w / 2, -h / 2, w, h); ctx.restore();
    } else if (f.type === 'chunk') {
      // v88 네모 조각 → 그린 잉크 방울 4모양 × 7색
      const im = IMG.fx2_drops; if (!ok(im)) continue; if (f.di === undefined) f.di = Math.random() * 4 | 0;
      const cs = im.naturalWidth / 4, row = Math.max(0, DROP_ROW.indexOf(fxTone(f.col, true))), D = f.r * s * 2.2;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.rot); ctx.globalAlpha = 1 - k * k; ctx.drawImage(im, f.di * cs, row * cs, cs, cs, -D / 2, -D / 2, D, D); ctx.restore();
    }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const m of game.popups) {
    if (m.dmg) continue;
    const k = m.t, fs = (m.big === 3 ? 26 : m.big === 2 ? 21 : m.big ? 17 : 12) * s;   // v78 big 2 = 보스 처치 '+받은 양'
    ctx.font = `${fs}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = (m.big >= 2 ? 4.5 : 3) * s; ctx.strokeStyle = 'rgba(10,14,28,.9)';
    if (m.follow && game.p) { m.x = game.p.x; m.y = game.p.y - m.follow; }   // v79e 재검토: '+받은 양' · 카드 이름이 카메라를 따라 쓸려 올라가 체력 막대 뒤로 숨던 것
    const hw = Math.max(80 * s, ctx.measureText(m.text).width / 2 + 10 * s), x = clamp(wx(m.x), Math.min(hw, view.W / 2), Math.max(view.W - hw, view.W / 2)), y = Math.max(wy(m.y) - k * 28 * s, (m.big >= 2 ? 78 : 64) * s);
    ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    if (m.look) { ctx.globalAlpha = 1; continue; }   // v99 시안: render.js 피해 숫자 뒤에(맨 위에) 그린다
    const im = m.icon && IMG[m.icon];
    if (im && im.complete && im.naturalWidth) {   // v79 F09 흐름서 M-04 ⑥: 글 높이만큼의 그림을 글 왼쪽에 — 그림 + 글을 한 덩어리로 가운데
      const ih = fs * 1.15, iw = ih * im.naturalWidth / im.naturalHeight, tw = ctx.measureText(m.text).width, gap = fs * .15, x0 = x - (iw + gap + tw) / 2;
      ctx.drawImage(im, x0, y - ih / 2, iw, ih); const tx = x0 + iw + gap + tw / 2; ctx.strokeText(m.text, tx, y); ctx.fillStyle = m.col; ctx.fillText(m.text, tx, y);
    } else { ctx.strokeText(m.text, x, y); ctx.fillStyle = m.col; ctx.fillText(m.text, x, y); }
    ctx.globalAlpha = 1;
  }
}

/* ───── HUD ───── */
/* ───── 조작 UI ───── */
function drawStick() {
  // v88 조이스틱 = 그린 받침판 · 손잡이 · 방향 꺾쇠(예전 반투명 원 · 그라데이션 손잡이 · 초승달 대신). 배치 · 크기 · 투명도만 코드
  const s = input.stick, R = ui.baseR, kr = ui.knobR, base = IMG.fx2_btn_stick_base, knob = IMG.fx2_btn_knob, chev = IMG.fx2_btn_chev;
  if (s.baseAlpha > .004) {
    const a = s.baseAlpha, rNow = R * (.88 + .12 * s.pop), x = s.baseX, y = s.baseY;
    ctx.globalAlpha = a * .62; if (ok(base)) ctx.drawImage(base, x - rNow, y - rNow, rNow * 2, rNow * 2);
    for (const [dir, k] of [[-1, s.dirL], [1, s.dirR]]) {
      if (k < .01 || !ok(chev)) continue;
      const h = R * .42 * (1 + .12 * k), w = h * chev.naturalWidth / chev.naturalHeight; let cx = x + dir * (R + w * .55); cx = clamp(cx, w / 2 + 3, view.W - w / 2 - 3);
      ctx.globalAlpha = k * a; ctx.save(); ctx.translate(cx, y); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(chev, -w / 2, -h / 2, w, h); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  const active = s.id !== null || s.baseAlpha > .5, kx = s.knobX, ky = s.knobY;
  ctx.globalAlpha = active ? .96 : .72; if (ok(knob)) ctx.drawImage(knob, kx - kr, ky - kr, kr * 2, kr * 2);
  ctx.globalAlpha = 1;
}
/* 점프 버튼(v30): 금빛 테두리 메달 + 청금석 면 + 날개 도약 무늬. 공격 버튼과 합쳐 점프 상태에서 누르고 있으면 공격한다(v30.1).
   v88부터 모두 그린 조각(assets/ui/fx/btn_*.webp): 금 테 → 탄창 보석 → 면 → 날개 문양 → 공격 꺾쇠 → 글 → 고리 그림.
   문·좌판·휴식 물건 앞 바닥에서는 면이 금빛으로 바뀌고 무늬 대신 할 일(들어가기·사기 등)을 적는다 */
const btnAnim = { j: 0, act: 0, fire: 0, ring: 0, dim: 0, actLab: '' };
function drawButtons(dt) {
  const b = ui.btn, p = game.p, on = input.jumpHeld || input.keys.j;
  const act = typeof interactNear === 'function' ? interactNear() : null;
  if (act) btnAnim.actLab = act;
  btnAnim.j = approachSnap(btnAnim.j, on ? 1 : 0, 30, dt);
  btnAnim.act = approachSnap(btnAnim.act, act ? 1 : 0, 14, dt);
  btnAnim.fire = approachSnap(btnAnim.fire, p && p.fireGlow > 0 ? 1 : 0, p && p.fireGlow > 0 ? 30 : 8, dt);
  btnAnim.ring = Math.max(0, btnAnim.ring - dt * 3.2);
  const canJump = !p || p.onGround || p.coyote > 0 || p.ammo > 0 || (has('wings') && !p.airJumped);   // v35: 공중에서는 쏠 탄(또는 날개 신발 점프)이 있으면 켜 둔다
  btnAnim.dim = approachSnap(btnAnim.dim, canJump || act ? 0 : 1, 12, dt);
  const R = b.r * (1 - .06 * btnAnim.j), x = b.x, y = b.y, fR = R * .72, A = btnAnim.act;
  // v88 그린 조각으로 쌓는다: 금 테(홈 포함) → 탄창 보석 → 청금석 면(할 일 = 금빛 면) → 날개 문양 → 아래 공격 꺾쇠 → 글 → 고리 그림. 예전 그라데이션 · 곡선 날개 · 광택은 지움
  const I = n => { const im = IMG['fx2_' + n]; return ok(im) ? im : null; }, disc = (im, r) => { if (im) ctx.drawImage(im, x - r, y - r, r * 2, r * 2); };
  const ringAt = (key, fr, rad, al) => { const im = I('ring_' + key); if (!im || al <= .01) return; const cs = im.naturalHeight, D = rad / .4; ctx.globalAlpha = al; ctx.drawImage(im, fr * cs, 0, cs, cs, x - D / 2, y - D / 2, D, D); ctx.globalAlpha = 1; };
  ctx.save();
  disc(I('btn_rim'), R);
  // 탄창 홈(v32.1): 위에서 시계 방향으로 한 칸씩, 쏠 때마다 끝에서부터 꺼진다 → 홈 위에 보석을 놓는다(파랑 = 남음, 2개 이하 = 빨강, 빈 자리 = 어두운 홈)
  const gR = R * .79, nA = p ? Math.max(1, p.maxAmmo) : 8, left = p ? p.ammo : nA, low = left <= 2, H2 = Math.PI / 2;   // 그린 테의 남색 홈 = 반지름 0.74~0.83
  const gd = Math.min(R * .17, Math.PI * 2 * gR / nA * .86), gFull = I(low ? 'btn_gem_red' : 'btn_gem_blue'), gEmpty = I('btn_gem_empty');
  for (let i = 0; i < nA; i++) {
    const a = -H2 + Math.PI * 2 * (i + .5) / nA, im = i < left ? gFull : gEmpty, d = i < left ? gd : gd * .86;
    if (im) { ctx.globalAlpha = i < left || !(p && p.ammoFlash > 0) ? 1 : .55; ctx.drawImage(im, x + Math.cos(a) * gR - d / 2, y + Math.sin(a) * gR - d / 2, d, d); }
  }
  ctx.globalAlpha = 1;
  const fD = fR * 1.01, face = I('btn_face'), gold = I('btn_face_gold');
  disc(face, fD);
  if (A > .01 && gold) { ctx.globalAlpha = A; disc(gold, fD); ctx.globalAlpha = 1; }
  if (btnAnim.fire > .01 && face) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = btnAnim.fire * .22; disc(face, fD); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  // 점프를 쓸 수 없을 때(게이지 부족)는 면을 어둡게: 같은 면 그림을 곱하기로 한 번 더
  if (btnAnim.dim > .01 && face) { ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = btnAnim.dim * .75; disc(A > .5 && gold ? gold : face, fD); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  const ic = 1 - A, em = I('btn_emblem'), chev = I('btn_chev');
  if (ic > .01 && em) {
    ctx.globalAlpha = ic * (1 - .45 * btnAnim.dim);
    const w = fR * 1.42, h = w * em.naturalHeight / em.naturalWidth; ctx.drawImage(em, x - w / 2, y - h * .62, w, h);
    // 아래로 쏘는 표시: 평소엔 흐리고, 공중에서 쏘는 동안 밝게 깜빡인다(그린 꺾쇠를 아래로 돌림)
    if (chev) { const fa = .32 + .68 * btnAnim.fire * (.65 + .35 * Math.sin(game.t * 40)), ch = fR * .3, cw = ch * chev.naturalWidth / chev.naturalHeight; ctx.globalAlpha = ic * fa; ctx.save(); ctx.translate(x, y + fR * .55); ctx.rotate(H2); ctx.drawImage(chev, -cw / 2, -ch / 2, cw, ch); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  if (A > .01) {
    ctx.globalAlpha = A; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = Math.max(13, Math.min(fR * .5, fR * 1.86 / Math.max(2, btnAnim.actLab.length)));   // 글자 15px 안팎, 면 폭 안에 들어가게
    ctx.font = `${fs}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = fs * .26; ctx.strokeStyle = 'rgba(90,45,0,.85)';
    ctx.strokeText(btnAnim.actLab, x, y + fR * .06); ctx.fillStyle = '#fffbe8'; ctx.fillText(btnAnim.actLab, x, y + fR * .06);
    // 할 일이 있을 때 바깥으로 퍼지는 금빛 고리(누를 수 있다는 표시) = 그린 고리(옅어지는 장)
    const k = (game.t * 1.4) % 1; ringAt('gold', 3, R * (1 + k * .32), A * (1 - k) * .9);
  }
  // 누른 순간 퍼지는 고리 = 그린 고리(붓 고리 장)
  if (btnAnim.ring > 0) { const k = 1 - btnAnim.ring; ringAt(A > .5 ? 'gold' : 'cyan', 2, R * (1 + k * .38), btnAnim.ring); }
  ctx.restore();
}
function drawDebug() {
  const z = ui.zone;
  if ($('optZone').checked) { ctx.fillStyle = 'rgba(255,80,80,.18)'; ctx.fillRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); ctx.strokeStyle = 'rgba(255,60,60,.8)'; ctx.lineWidth = 1; ctx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); }
  if ($('optHit').checked) {
    const b = ui.btn, B = PPT.btn; ctx.strokeStyle = 'rgba(0,255,255,.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * B.hitR, 0, 7); ctx.stroke();
    const ex = Math.max(ui.zone.x1, b.x - b.r * B.ext.left), ey = b.y - b.r * B.ext.up; ctx.strokeRect(ex, ey, view.W - ex, view.H - ey);
    const p = game.p; if (p) { ctx.strokeStyle = '#0f0'; ctx.strokeRect(wx(p.x - p.w / 2), wy(p.y - p.h / 2), p.w * view.s, p.h * view.s); }
  }
}
/* ───── 메인 루프: 물리는 1/60초 고정. 화면 주사율과 상관없이 손맛이 같다 ───── */
const FIXED = 1 / 60;
let last = performance.now(), acc = 0, uiDt = 0;
function frame(now) {
  requestAnimationFrame(frame);   // 맨 앞에 둔다: 아래에서 오류가 나도 게임이 멈추지 않는다
  const dt = Math.min((now - last) / 1000, .1); last = now; acc += dt; uiDt = dt;
  let n = 0;
  if (window.__manual) acc = 0;   // 자동 검증 때 시간을 코드로 돌린다
  while (acc >= FIXED && n < 5) { step(FIXED); acc -= FIXED; n++; }
  if (n === 5) acc = 0;
  render(uiDt);
}
