// 굳기 전에 퇴근 — 친구 기능: 도전장·구조 요청·떡 돌리기 링크, 실시간 대결 방
(function (root) {
'use strict';
const AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', N = {};
const enc = (n, l) => { n = Math.max(0, Math.floor(n)); let s = ''; for (let i = 0; i < l; i++) { s = AB[n % 62] + s; n = Math.floor(n / 62); } return s; };
const dec = s => { let n = 0; for (const c of s) { const i = AB.indexOf(c); if (i < 0) throw new Error('bad'); n = n * 62 + i; } return n; };
const nameEnc = s => { const a = [...(s || '')].slice(0, 6).join('').slice(0, 6); let o = enc(a.length, 1); for (let i = 0; i < a.length; i++) o += enc(a.charCodeAt(i), 3); return o; };
class Rd { constructor(s) { this.s = s; this.i = 0; } n(l) { const q = this.s.slice(this.i, this.i += l); if (q.length < l) throw new Error('short'); return dec(q); } name() { const l = this.n(1); let o = ''; for (let i = 0; i < Math.min(6, l); i++) o += String.fromCharCode(this.n(3)); return o.replace(/[<>&"'\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '') || '친구'; } end() { return this.i >= this.s.length; } }
const RULE = Object.keys(TS.RULES);
// 도전장: 같은 떡 순서 + 시간대별 점수(따라잡기 표시용)
N.vs = o => 'vs-1' + nameEnc(o.name) + enc(o.seed, 6) + enc(RULE.indexOf(o.rule || 'none'), 1) + enc(o.score, 5) + enc(o.clock, 2) + enc(o.max, 1) + o.tl.slice(0, 9).map(v => enc(Math.min(238000, v / 20), 3)).join('');
// 구조 요청: 넘치기 직전 찜기를 그대로 담는다
N.sos = o => 'sos-1' + nameEnc(o.name) + enc(o.clock, 2) + enc(o.score, 5) + o.next.slice(0, 6).map(t => enc(t, 1)).join('') + o.board.slice(0, 46).map(b => { const x = Math.round(TS.clamp(b.x / TS.W, 0, 1) * 511), y = Math.round(TS.clamp(b.y / 14, 0, 1) * 1023); return enc(b.t * 524288 + x * 1024 + y, 4); }).join('');
N.gift = o => 'gift-1' + nameEnc(o.name) + enc(o.id, 5);
N.read = function (s) {
  try {
    const m = /(vs|sos|gift)-1([0-9A-Za-z]+)/.exec(String(s || '')); if (!m) return null; const r = new Rd(m[2]);
    if (m[1] === 'vs') { const o = { k: 'vs', name: r.name(), seed: r.n(6) >>> 0, rule: RULE[r.n(1)] || 'none', score: r.n(5), clock: r.n(2), max: TS.clamp(r.n(1), 1, 11), tl: [] }; while (!r.end() && o.tl.length < 9) o.tl.push(r.n(3) * 20); return o; }
    if (m[1] === 'gift') return { k: 'gift', name: r.name(), id: r.n(5) };
    const o = { k: 'sos', name: r.name(), clock: r.n(2), score: r.n(5), next: [], board: [] }; for (let i = 0; i < 6; i++) o.next.push(TS.clamp(r.n(1), 1, 13)); while (!r.end() && o.board.length < 60) { const v = r.n(4), t = Math.floor(v / 524288), q = v % 524288; if (t < 1 || t > 12) continue; o.board.push({ t, x: Math.floor(q / 1024) / 511 * TS.W, y: (q % 1024) / 1023 * 14 }); } return o.board.length ? o : null;
  } catch (e) { return null; }
};
N.url = c => (root.SHARE_URL || location.href.split('#')[0]) + '#' + c;
N.copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'; a.readOnly = true; document.body.append(a); a.focus(); a.select(); a.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e2) { return false; } } };
N.share = async function (text, code) { const u = N.url(code), t = text + '\n' + u; if (navigator.share && !root.claude) { try { await navigator.share({ text, url: u }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'no'; } } return (await N.copy(t)) ? 'copied' : t; };
// ── 이 게임을 여는 곳이 제공하는 기능(없으면 조용히 건너뛴다) ──
const use = async (n, ms = 9000) => { try { if (!root.claude || !root.claude.use) return null; return await Promise.race([root.claude.use(n), new Promise(r => setTimeout(() => r(null), ms))]); } catch (e) { return null; } };
N.init = async () => { N.live = !!(await use('room', 15000)); };   // 저장은 이 폰에만: 로그인해야 쓰는 저장소를 선언하면 손님 화면에 로그인 안내가 떠서 뺐다
// ── 실시간 대결 방(초대받은 친구끼리) ──
N.join = async function (code, me, on) {
  const room = await use('room', 12000); if (!room) return null; let r; try { r = await room.join('g-' + code); } catch (e) { return null; } const mine = Object.assign({ v: 1, n: me, r: 0, s: 0, g: 0, o: 0, b: [] }, {}); let peer = null;
  const pick = () => { const l = r.peers().filter(p => !p.sameTab && p.presence && p.presence.v === 1); peer = l.find(p => peer && p.peer === peer.peer) || l[0] || null; on(peer ? { id: peer.peer, n: String(peer.presence.n || '친구').slice(0, 8), r: +peer.presence.r || 0, s: +peer.presence.s || 0, g: +peer.presence.g || 0, o: +peer.presence.o || 0, b: Array.isArray(peer.presence.b) ? peer.presence.b.slice(0, 180) : [], sd: +peer.presence.sd || 0 } : null); };
  const off = r.onPeers(pick, () => on(null, 'end')); let last = 0; const send = (p, force) => { Object.assign(mine, p); const t = performance.now(); if (!force && t - last < 130) return; last = t; r.presence(mine).catch(() => {}); }; send({}, true); return { send, leave() { try { off(); r.leave(); } catch (e) { } }, me: () => (r.peers().find(p => p.sameTab) || {}).peer || '' };
};
root.NET = N;
})(self);
