/* 빌드 표시 + 새 버전 자동 반영(v38.1). GF_BUILD 줄은 tools/stamp.py가 배포할 때마다 고쳐 쓴다(version.json과 같은 값).
   폰에 설치한 앱은 '껐다 켜도' 예전 화면을 그대로 되살리는 경우가 있다 → 켤 때 · 다시 돌아올 때 · 로비로 올 때 version.json을 새로 받아 다르면 저장분을 지우고 다시 연다. */
window.GF_BUILD = { v: 'v75b-night', t: '2026-12-10 01:40' };
/* v68 N02 출시 스위치: GF_RELEASE는 스토어 빌드에서만 true(지금 폰 링크 · 미리보기는 false = 개발판 그대로).
   주소 ?release=1 = 출시 모습 미리 보기(디버그 단추 · 빌드 글자 숨김), ?debug=1 = 출시여도 디버그를 보인다 */
window.GF_RELEASE = false;
window.GF_RELEASE_PREVIEW = /[?&]release=1(?:&|$)/.test(location.search);
window.GF_RELEASE_MODE = (window.GF_RELEASE || window.GF_RELEASE_PREVIEW) && !/[?&]debug=1(?:&|$)/.test(location.search);
window.GF_SHOW_DEBUG = !window.GF_RELEASE_MODE;
/* v68 N02 기록(이 기기 안에만, 최근 200줄): 판 시작 · 끝 · 사망 · 챕터 클리어 · 오류. 설정의 '기록 복사'로 꺼낸다 */
window.GFLog = (kind, detail = '') => { try { const a = JSON.parse(localStorage.getItem('gf_log_v1') || '[]'); a.push(`${new Date().toISOString()} | ${kind} | ${detail}`); localStorage.setItem('gf_log_v1', JSON.stringify(a.slice(-200))); } catch (e) {} };
window.onerror = (message, source, line, col) => { window.GFLog('오류', `${message} (${source}:${line}:${col})`); };
function verText() { const b = window.GF_BUILD || {}; return `${b.v || ''} · ${(b.t || '').slice(5)}`; }
function verCheck() {
  if ((location.protocol !== 'https:' && !window.__verTest) || verCheck.busy) return; verCheck.busy = true;   // __verTest = 자동 시험용(http에서도 확인)
  fetch('version.json?ts=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
    verCheck.busy = false; if (!j || !j.t || j.t === window.GF_BUILD.t) return;
    const inRun = typeof game !== 'undefined' && game.p && game.state !== 'title';   // 판을 하는 중에는 끊지 않는다(로비로 올 때 다시 확인)
    let tried = ''; try { tried = sessionStorage.getItem('gf_ver_try') || ''; } catch (e) {}
    if (inRun || tried === j.t) return;                                              // 같은 버전으로 한 번만 다시 연다(무한 새로고침 방지)
    try { sessionStorage.setItem('gf_ver_try', j.t); } catch (e) {}
    const go = () => location.reload();
    const wipe = window.caches ? caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))) : Promise.resolve();
    wipe.then(() => navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then(r => r && r.update()) : null).then(go, go);
  }).catch(() => { verCheck.busy = false; });
}
addEventListener('load', verCheck);
document.addEventListener('visibilitychange', () => { if (!document.hidden) verCheck(); });
