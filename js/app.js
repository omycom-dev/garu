// 굳기 전에 퇴근 — 이 주소에서만 쓰는 것: 앱처럼 설치하기, 공유 단추, 인터넷이 끊겨도 열리기
(function () {
'use strict';
const $ = q => document.querySelector(q), UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /Android/.test(UA), kakao = /KAKAOTALK/i.test(UA);
const inapp = kakao || /Instagram|FBAN|FBAV|FB_IAB|NAVER\(inapp|Line\/|DaumApps|everytimeApp|; wv\)/i.test(UA) || (ios && !/Safari\//.test(UA)), alone = () => ['standalone', 'fullscreen'].some(m => matchMedia('(display-mode: ' + m + ')').matches) || navigator.standalone === true;
let ask = null, pill;
// 새 판이 받아져 있으면 첫 화면에서 한 번만 갈아 끼운다
const SWC = navigator.serviceWorker; let had = SWC && SWC.controller, fresh = false;
if (SWC && /^https:|localhost/.test(location.href)) {
  SWC.addEventListener('controllerchange', () => { if (had && fresh) { fresh = false; location.reload(); } had = true; });
  addEventListener('load', () => setTimeout(async () => { try { const r = await SWC.register('sw.js'); if (r.waiting && had) { fresh = true; r.waiting.postMessage('go'); } } catch (e) {} }, had ? 0 : 2500));
}
const show = () => { if (pill) pill.hidden = alone(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; show(); });
addEventListener('appinstalled', () => { ask = null; if (pill) pill.hidden = true; UI.toast('설치했어요. 이제 홈 화면에서 출근하세요. 넵!', 3200); });
const li = a => '<ol class="how">' + a.map(t => '<li>' + t + '</li>').join('') + '</ol>', SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.500 7.500 12 3l4.500 4.500M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function guide() {
  let t = '홈 화면에 두기', p, b = '';
  if (kakao || (inapp && droid)) { p = '여기서는 설치가 안 돼요.<br>인터넷 앱에서 열면 바로 할 수 있어요.'; b = '<button class="btn green wide" data-a="out"><b>인터넷 앱으로 열기</b></button>'; }
  else if (inapp && ios) p = '여기서는 설치가 안 돼요. 사파리로 열어 주세요.' + li(['화면 구석의 <b>나침반</b>이나 <b>⋯</b> 단추를 눌러요', '<b>Safari로 열기</b>를 골라요', '다시 ‘설치’를 누르면 다음을 알려 드려요']);
  else if (ios) p = '앱처럼 바로 열려요. 두 번만 누르면 돼요.' + li(['공유 단추 ' + SHARE + ' 를 눌러요 (안 보이면 <b>⋯</b> 안에 있어요)', '<b>홈 화면에 추가</b>를 눌러요']);
  else if (droid) p = '앱처럼 바로 열려요. 두 번만 누르면 돼요.' + li(['오른쪽 위 <b>⋮</b> (삼성 인터넷은 아래 <b>≡</b>) 를 눌러요', '<b>홈 화면에 추가</b>나 <b>앱 설치</b>를 눌러요']);
  else { t = '핸드폰에서 하기'; p = '핸드폰 카메라로 비추면 바로 열려요.<br><img class="hq" alt="게임을 여는 QR 코드" src="img/qr.svg">'; }
  UI.modal('<div class="box inst"><img alt="" src="img/icon-192.png" width="92" height="92"><h2>' + t + '</h2><div class="tx">' + p + '</div><div class="bs">' + b + '<button class="btn gray wide" data-a="no"><b>닫기</b></button></div><p class="fn">기록은 이 기기에만 저장돼요. <a href="about.html">게임 안내</a></p></div>', a => {
    if (a === 'out') { const u = location.href.split('#')[0]; location.href = kakao ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u) : 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; } UI.shut();
  });
}
async function install() { if (!ask) return guide(); const e = ask; ask = null; try { e.prompt(); await e.userChoice; } catch (x) { guide(); } }
function put() {
  const h = $('#home header'), s = $('claude-share'); if (!h || !self.UI || !self.NET) return;
  pill = document.createElement('button'); pill.id = 'inst'; pill.className = 'cur'; pill.setAttribute('aria-label', '핸드폰에 설치하기'); pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7 9.500l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg><b>설치</b>';
  pill.onclick = () => { AUD.unlock(); AUD.sfx('click'); install(); }; h.insertBefore(pill, s || $('#bset')); show();
  // 핸드폰 폭이 좁거나 콩이 많아지면: 공유 단추 → '설치' 글자 차례로 접는다
  const txt = pill.querySelector('b'), over = () => { const k = [...h.children].filter(e => !e.hidden); return k.reduce((n, e) => n + e.getBoundingClientRect().width, 8 * (k.length - 1)) > h.clientWidth + .5; };
  const fit = () => { if (!h.clientWidth) return; if (s) s.hidden = false; txt.hidden = false; if (over() && s) s.hidden = true; if (over()) txt.hidden = true; };
  const ro = new ResizeObserver(fit); [h, ...h.querySelectorAll('[data-go]')].forEach(e => ro.observe(e));
  if (s) { s.hidden = false; s.querySelector('button').onclick = async () => {
    AUD.unlock(); AUD.sfx('click'); const url = self.SHARE_URL, text = '떡들이 합쳐지면 승진하는 게임이에요. 저는 또 졌습니다. 넵!';
    if (navigator.share) { try { await navigator.share({ title: document.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    UI.toast((await NET.copy(text + '\n' + url)) ? '주소를 복사했어요. 친구에게 붙여 넣어 주세요' : url, 4000);
  }; }
  try { if (navigator.storage && navigator.storage.persist) addEventListener('pointerup', () => navigator.storage.persist().catch(() => {}), { once: true }); } catch (e) {}
}
put();
})();
