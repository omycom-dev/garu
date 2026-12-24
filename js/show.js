// 굳기 전에 퇴근 × 유튜브 멘탈가루 — 극장(영상 편성표)·영상 암호·오늘의 넵·채널에서 온 손님
(function (root) {
'use strict';
const CH = 'https://www.youtube.com/channel/UCbnM8t1eHfV75To4cjeHWyQ', M = META, U = UI, S = { CH, eps: [], next: [], codes: [], log: [] }, WHO = { 3: '가루 신입 · 테스트', 5: '찰떡 대리 · 개발', 7: '개떡 팀장 · 기획', 8: '시루떡 부장 · 출시' };
const T = s => Date.parse(s + ':00+09:00'), now = () => Date.now() + (S.shift || 0), num = (v, a, b) => Math.min(b, Math.max(a, +v || 0));
S.load = async function () {                                                  // 편성표는 show.json 하나만 고치면 바뀐다
  try {
    const r = await fetch('show.json'); if (!r.ok) return; const d = await r.json();
    S.eps = (d.eps || []).filter(e => /^[\w-]{11}$/.test(e.id) && T(e.at)).map(e => ({ n: num(e.n, 0, 9999), id: e.id, at: T(e.at), t: String(e.t || '').slice(0, 80), b: e.b, c: e.c, s: e.s, f: e.f, a: e.a || [], g: String(e.g || '').slice(0, 40) })).sort((a, b) => a.at - b.at);
    S.next = (d.next || []).map(T).filter(Boolean); S.codes = (d.codes || []).filter(c => Array.isArray(c) && Array.isArray(c[1]));
    S.log = (d.log || []).filter(l => T(l.at) && Array.isArray(l.m)).map(l => ({ at: T(l.at), m: l.m.filter(q => WHO[q[0]]).slice(0, 4).map(q => [q[0], String(q[1] || '').slice(0, 60)]) })).sort((a, b) => a.at - b.at);
  } catch (e) { }
};
S.out = () => S.eps.filter(e => e.at <= now()); S.last = () => S.out().pop() || null; S.soon = () => S.eps.find(e => e.at > now()) || null;
S.when = t => { const d = new Date(t + 324e5), n = new Date(now() + 324e5), k = x => Math.floor(x.getTime() / 864e5), g = k(d) - k(n), h = d.getUTCHours(), hm = `${h < 12 ? '아침' : '저녁'} ${h % 12 || 12}시${d.getUTCMinutes() ? ' ' + d.getUTCMinutes() + '분' : ''}`; return (g === 0 ? '오늘' : g === 1 ? '내일' : `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`) + ' ' + hm; };
S.seen = () => { const s = M.get(), l = S.last(); if (l && s.ep !== l.n) { s.ep = l.n; M.save(); } }; S.isNew = () => { const l = S.last(); return !!l && M.get().ep !== l.n; };
const url = id => 'https://www.youtube.com/shorts/' + id, PC = {};
S.poster = function (e, off) {                                                // 배우들로 그 자리에서 만드는 포스터
  const k = e.n + (off ? 'x' : ''); if (PC[k]) return PC[k]; const s = root.STG; if (!s) return ''; const w = 210, h = 280, R = s.r, hx = c => { const m = /^#(..)(..)(..)$/.exec(c || '') || [0, 'f0', 'c0', '90']; return [1, 2, 3].map(i => parseInt(m[i], 16)); }, b = hx(e.b), c = hx(e.c);
  const cv = s.g.capture(w, h, () => { const L = s.g.light, o = JSON.stringify(L); Object.assign(L, { L: [-.5, .62, .6], key: [.62, .58, .50], amb: [.56, .54, .56], rim: [.55, .5, .45], bounce: [.10, .07, .05] }); s.lit(); const g = s.g;
    g.spr(R.px, w / 2, h / 2, w, h, 0, c[0], c[1], c[2], 255); g.spr(R.glow, w / 2, h * .30, w * 2.6, h * 1.9, 0, b[0], b[1], b[2], 255); g.spr(R.rays, w / 2, h * .42, h * 1.7, h * 1.7, .2, 255, 255, 255, 34);
    if (e.s) for (let i = 0; i < 26; i++) { const q = 5 + (i * 7) % 9; g.spr(R.dot, (i * 61.8) % w, (i * 97.3) % h, q, q, 0, 255, 255, 255, 170); }
    if (e.f && R['F_' + e.f[0]]) { const q = num(e.f[3], .1, 1.2) * w; g.spr(R['F_' + e.f[0]], num(e.f[1], 0, 1) * w, num(e.f[2], 0, 1) * h, q, q, .08); }
    for (const a of e.a.slice(0, 4)) { const t = num(a[0], 1, 11), x = num(a[1], 0, 1) * w, y = num(a[2], 0, 1) * h, r = num(a[3], .05, .7) * w; g.spr(R.shadow, x, y + r * .98, r * 2.3, r * .5, 0, 20, 8, 4, 130); g.flush(); s.piece(t, x, y, r, 0, a[4] || '', { v: { bt: 0, lkx: 0, lky: 0, ph: t } }); } g.flush(); Object.assign(L, JSON.parse(o)); s.lit(); });
  return PC[k] = cv.toDataURL('image/jpeg', .86);
};
// ── 극장 ──
S.sheet = function () {
  const o = S.out().slice().reverse(), up = S.eps.find(e => e.at > now()), nt = up ? up.at : S.next.find(t => t > now()), im = (t, m) => `<img alt="" src="${U.portrait(t, m)}">`;
  const row = e => `<div class="ep"><img alt="" src="${S.poster(e)}"><div class="t"><em>${e.n}화</em><h3>${U.esc(e.t)}</h3>${e.g ? `<p class="gm">게임에 생긴 것 <b>${U.esc(e.g)}</b></p>` : `<p>${S.when(e.at)}</p>`}<a class="btn red" target="_blank" rel="noopener" href="${url(e.id)}"><b>보러 가기</b></a></div></div>`;
  const code = S.codes.some(c => (!c[2] || now() <= T(c[2] + 'T23:59')) && (!c[3] || now() >= T(c[3]))) ? '<div class="it"><i class="ic" data-i="i_gift"></i><div class="t"><h3>영상 암호</h3><p>영상 끝에 나오는 암호를 넣으면 선물이 와요</p><input class="code" id="vcode" maxlength="16" placeholder="암호"></div><button class="btn green" data-a="code"><b>넣기</b></button></div>' : '';
  const lg = S.log.filter(l => l.at <= now()).pop(), le = S.last(), chat = lg ? `<div class="dv"><h3>멘탈상사 개발 단톡방</h3>${lg.m.map(([w, s]) => `<div class="bb${w === 3 ? ' me' : ''}"><img alt="" src="${U.portrait(w)}"><p><small>${WHO[w]}</small>${U.esc(s)}</p></div>`).join('')}</div>` : '';
  U.sheet('멘탈가루 극장', `<div class="mg"><div class="cast">${im(7)}${im(3, 'happy')}${im(5)}</div><p><b>이 게임을 만드는 떡들이에요</b>가루가 “넵!” 하고 떠안은 일이<br>게임 속 괴물이 됩니다. 깨야 퇴근해요.</p><a class="btn red wide" target="_blank" rel="noopener" href="${CH}?sub_confirmation=1"><b>유튜브 멘탈가루 가기</b><small>굳기 전에 퇴근합니다</small></a></div>
  ${nt ? `<div class="nx"><span>다음 편${up ? ` ${up.n}화` : ''}</span><b>${S.when(nt)} 공개</b></div>` : ''}${code}${chat}${o.slice(0, 6).map(row).join('') || '<p class="note">첫 영상을 준비하고 있어요.</p>'}${o.length > 6 ? `<a class="btn gold wide" style="margin-bottom:14px" target="_blank" rel="noopener" href="${CH}/shorts"><b>지난 이야기 더 보기</b></a>` : ''}
  ${le ? `<div class="it"><img alt="" src="${U.portrait(5)}"><div class="t"><h3>버그를 찾았다면</h3><p>영상 댓글로 알려 주세요. 버그인지 기능인지 찰떡 대리가 확인합니다</p></div><a class="btn blue" target="_blank" rel="noopener" href="${url(le.id)}"><b>댓글</b></a></div>` : ''}
  <div class="it"><img alt="" src="${U.portrait(3, 'fall')}"><div class="t"><h3>말랑송</h3><p>꾹꾹 누르면 넵! 말랑말랑 넵!</p></div><button class="btn blue" data-a="song"><b>듣기</b></button></div>
  <div class="it"><i class="ic" data-i="i_trophy"></i><div class="t"><h3>댓글로 자랑하기</h3><p>${M.get().rec ? U.esc(M.get().rec) : '한 판 놀고 오면 기록이 여기에 생겨요'}</p></div><button class="btn gold" data-a="brag" ${M.get().rec ? '' : 'disabled'}><b>복사</b></button></div>
  <p class="note">멘탈가루 채널과 이 게임은 같은 곳에서 만들어요.</p>`, a => {
    if (a === 'code') { const r = S.redeem($v('#vcode')); if (typeof r === 'string') return U.toast(r); U.again = S.sheet; U.reward(r, '암호 해제!'); } else if (a === 'song') { AUD.duck(.12, 5.6); AUD.sfx('song', { top: 1, gap: 5 }); }
    else if (a === 'brag') NET.copy(M.get().rec).then(ok => U.toast(ok ? '복사했어요. 멘탈가루 영상 댓글에 붙여 넣어 보세요!' : '복사가 막혀 있어요. 화면을 찍어 올려 주세요', 2800));
  }); S.seen(); const n = document.querySelector('#nshow'); if (n) n.hidden = true;
};
const $v = q => { const e = document.querySelector(q); return e ? e.value : ''; };
// ── 영상 암호 ──
S.hash = s => { let h = 2166136261; for (const c of '멘탈상사' + String(s).replace(/[\s!.~]/g, '').toLowerCase()) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
S.redeem = function (s) {
  if (!String(s || '').trim()) return '암호를 넣어 주세요'; const h = S.hash(s), c = S.codes.find(q => q[0] === h), g = M.get(); if (!c) return '암호가 맞지 않아요'; if (c[2] && now() > T(c[2] + 'T23:59')) return '기간이 지난 암호예요'; if (g.codes.includes(h)) return '이미 쓴 암호예요';
  const ok = ['bean', 'gem', 'stamp', 'chest'], r = c[1].filter(q => Array.isArray(q) && ok.includes(q[0])).map(q => [q[0], Math.round(num(q[1], 1, 5000))]); g.codes.push(h); for (const q of r) M.give(q); M.save(); return r;
};
// ── 채널에서 온 손님 ──
S.guest = function () {
  const g = M.get(), first = !g.guest; const R = [['bean', 500], ['gem', 20], ['stamp', 1]]; AUD.sfx('v_neb');
  U.modal(`<div class="box"><div class="cast">${`<img alt="" src="${U.portrait(5)}"><img alt="" class="big" src="${U.portrait(3, 'happy', undefined, 264)}"><img alt="" src="${U.portrait(7)}">`}</div><h2>멘탈가루에서 오셨군요!</h2><p>영상 속 그 떡들이 만드는 게임이에요.<br>${first ? '테스트하러 오셨죠? 첫 출근 선물 챙겨 왔습니다. 넵!' : '오늘도 같이 테스트해요. 넵!'}</p><div class="bs"><button class="btn red wide" data-a="ok"><b>${first ? '선물 받고 시작' : '출근하러 가기'}</b></button></div></div>`, () => { U.shut(); if (first) { g.guest = 1; for (const q of R) M.give(q); M.save(); U.reward(R, '첫 출근 선물!'); } });
};
// ── 오늘의 넵 ──
S.nep = function (n = 1) { const g = M.get(), d = M.today(); if (!g.nep || g.nep.d !== d) g.nep = { d, n: 0, t: (g.nep && g.nep.t) || 0 }; g.nep.n += n; g.nep.t += n; M.quest('nep', n); return g.nep.n; };
S.SAY = [[], ['저 알바인데요?', '꿀~', '시급 주세요'], ['배우겠습니다!', '인턴입니다!', '적어 둘게요'], ['넵!', '넵!', '넵!', '또 졌습니다. 넵!', '퇴근은요…?'], ['연차 쓸게요', '속은 안 보여요'], ['넵.', '버그 아니고, 기능입니다.', '퇴근은, 저쪽입니다.', '커피 식어요'], ['눈이 안 떠져요…', '팥 떨어진다…'], ['가루야~ 잠깐만~!', '그거 있잖아, 그거', '하나만 더 넣자~', '5분이면 돼~'], ['어이, 신입!', '이거, 오늘까지!', '출시도 오늘까지!', '건물 아니다'], ['보너스 줄까?', '컬러풀하게 가자'], ['허허, 눈이 오네', '가족 같은 회사~'], ['나도 콩가루였지', '내일 상한가야']];
S.VO = [, , , 'v_neb', , 'v_dae', , 'v_tim', 'v_bu'];
root.SHOW = S; const P0 = U.go; U.go = n => n === 'show' ? (AUD.sfx('click'), S.sheet()) : P0(n);
})(self);
