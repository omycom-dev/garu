// 굳기 전에 퇴근 — 소리: 음악 두 겹(평소·긴박), 효과음, 목소리
(function (root) {
'use strict';
const A = { on: true, mus: true, ctx: null, ready: false, last: {}, buf: {}, map: null, off: 0 };
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31];          // 연쇄할수록 올라가는 우리 음계(계면조)
async function get(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.arrayBuffer(); }
A.raw = {};
// 소리는 첫 화면이 뜬 뒤에 받는다. 받는 중에 손가락이 먼저 닿으면 도착하는 대로 켠다
A.load = async function () { const map = fetch('audio/sfx.json').then(r => r.json()).then(j => { A.map = j; }).catch(() => {}); await Promise.all(['sfx', 'menu', 'play', 'hot'].map(async n => { try { const r = await get('audio/' + n + '.mp3'); await map; A.raw[n] = r; if (A.ctx) dec(n); } catch (e) { } })); };
function dec(n) {
  const r = A.raw[n], c = A.ctx; if (!r) return; A.raw[n] = null;
  c.decodeAudioData(r).then(b => {
    A.buf[n] = b; if (n !== 'sfx') { if (A.want && (A.want === n || (n === 'hot' && A.want === 'play'))) A.music(A.want, true); return; }
    const d = b.getChannelData(0), k = Math.min(d.length, b.sampleRate * .25); let p = 0, m = 0; for (let i = 0; i < k; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; p = i; } } A.off = p / b.sampleRate - (A.map ? A.map.mark : .05) - .0004; if (Math.abs(A.off) > .12) A.off = 0; A.ready = true;
  }).catch(() => {});
}
A.unlock = function () {                                                      // 첫 손가락 뒤에만 소리를 켤 수 있다
  if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume().catch(() => {}); return; }
  const C = root.AudioContext || root.webkitAudioContext; if (!C) return; const c = A.ctx = new C({ latencyHint: 'interactive' });
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; lim.connect(c.destination);
  A.g = c.createGain(); A.g.gain.value = .9; A.g.connect(lim); A.mg = c.createGain(); A.mg.gain.value = A.mus ? .55 : 0; A.mg.connect(lim);
  for (const n of ['sfx', 'play', 'hot', 'menu']) dec(n);
};
function trim(b, len) { return { s: Math.max(0, (b.duration - len) > .02 ? .0253 : 0), e: 0 }; }
A.music = function (n, force) {
  A.want = n; if (!A.ctx) return; if (A.cur === n && !force) return; const c = A.ctx, t = c.currentTime;
  if (A.src) { for (const s of A.src) { try { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .25); s.n.stop(t + 1.2); } catch (e) { } } } A.src = null; A.cur = n; if (!n) return;
  const st = t + .06, mk = (k, v) => { const b = A.buf[k]; if (!b) return null; const s = c.createBufferSource(), g = c.createGain(), L = k === 'menu' ? 19.2 : 38.4, z = trim(b, L); s.buffer = b; s.loop = true; s.loopStart = z.s; s.loopEnd = Math.min(b.duration, z.s + L); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, .2); s.connect(g); g.connect(A.mg); s.start(st, z.s); return { n: s, g, k }; };
  A.src = (n === 'menu' ? [mk('menu', 1)] : [mk('play', 1), mk('hot', 0)]).filter(Boolean); A.t0 = st; A.hotv = 0;
};
A.hot = function (v) { if (!A.src || !A.ctx) return; if (Math.abs((A.hotv || 0) - v) < .02) return; A.hotv = v; const h = A.src.find(s => s.k === 'hot'); if (h) h.g.gain.setTargetAtTime(v * .85, A.ctx.currentTime, .4); };
A.rate = function (r) { if (!A.src) return; for (const s of A.src) s.n.playbackRate.setTargetAtTime(r, A.ctx.currentTime, .3); };
A.duck = function (v, d) { if (!A.ctx || !A.mus) return; const t = A.ctx.currentTime; A.mg.gain.cancelScheduledValues(t); A.mg.gain.setTargetAtTime(.55 * v, t, .03); A.mg.gain.setTargetAtTime(.55, t + d, .3); };
A.set = function (on, mus) { A.on = on; A.mus = mus; if (A.mg) A.mg.gain.setTargetAtTime(mus ? .55 : 0, A.ctx.currentTime, .1); };
A.sfx = function (n, o = {}) {
  if (!A.on || !A.ready || !A.map) return; const m = A.map.s[n]; if (!m) return; const c = A.ctx, t = c.currentTime, gap = o.gap === undefined ? .035 : o.gap; if (A.last[n] && t - A.last[n] < gap) return; A.last[n] = t; if ((A.voices || 0) > 26 && !o.top) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = A.buf.sfx; s.playbackRate.value = o.r || 1; g.gain.value = o.v === undefined ? 1 : o.v; s.connect(g); if (c.createStereoPanner && o.p) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, o.p)); g.connect(p); p.connect(A.g); } else g.connect(A.g);
  A.voices = (A.voices || 0) + 1; s.onended = () => A.voices--; s.start(t + (o.d || 0), Math.max(0, m[0] + A.off), m[1]);
};
const semi = k => Math.pow(2, k / 12);
A.ev = function (n, a, b) {                                                   // 무대에서 오는 소리 신호
  const S = A.sfx;
  switch (n) {
    case 'drop': S('drop' + Math.min(2, (a - 1) >> 1), { r: 1.15 - a * .03 }); if (Math.random() < .07) S('v_neb', { v: .55, r: .95 + Math.random() * .15, gap: 6, d: .05 }); break;
    case 'thud': S('thud', { r: 1.5 - a * .07, v: Math.min(1, b / 26), gap: .05 }); break;
    case 'merge': { const k = SCALE[Math.min(SCALE.length - 1, b - 1 + Math.floor(a / 3))]; S('squish', { r: 1.35 - a * .055, v: .9, gap: .02 }); S('gaya', { r: semi(k), v: .8, gap: .02, top: 1 }); if (b >= 3) S('gaya', { r: semi(k + 7), v: .45, d: .06, gap: .02 }); if (a >= 7) S('v_up', { v: .75, r: 1.06 - (a - 7) * .05, d: .08, gap: 2 }); break; }
    case 'jackpot': A.duck(.35, 1); S('jackpot', { top: 1 }); S('v_jack', { d: .40, v: 1.1, top: 1, gap: .5 }); break;
    case 'up': S('up', { r: 1.2 - a * .03, v: .8, gap: .08 }); break; case 'reorg': S('reorg'); break;
    case 'hit': S('hit', { r: .85 + Math.random() * .35, v: Math.min(1, .35 + a / 140), gap: .045 }); break; case 'crit': S('crit', { gap: .06 }); break;
    case 'die': S('die', { r: .9 + Math.random() * .25, gap: .05 }); break; case 'bossdie': A.duck(.3, 1.4); S('bossdie', { top: 1 }); break;
    case 'leak': S('leak'); break; case 'stone': S('stone', { gap: .12, v: a ? Math.min(1, a / 18) : .8 }); break; case 'crack': S('crack', { r: a > 0 ? 1.15 : .9 }); break; case 'dry': S('crack', { r: 1.35 - a * .65, v: .75, gap: .035 }); break; case 'leave': { const k = SCALE[Math.min(SCALE.length - 1, Math.round(a * 10))]; S('gaya', { r: semi(k), v: .75, gap: .02, top: 1 }); S('pop', { r: .9 + a * .5, v: .7, gap: .03 }); break; } case 'pop': S('pop', { r: 1.4 - a * .06, gap: .03 }); break;
    case 'coin': S('coin', { r: .95 + Math.random() * .12, gap: .09 }); break; case 'throw': S('throw'); break; case 'boss': A.duck(.25, 1.6); S('boss', { top: 1 }); break; case 'hero': A.duck(.5, .8); S('hero', { top: 1 }); break;
    case 'stamp': S('stamp', { top: 1, d: .12 }); break; case 'danger': S('danger', { top: 1, gap: .3 }); break; case 'hour': S('hour', { v: .7 }); break; case 'shout': S('shout'); S('v_gae', { v: .9, gap: 7 }); break;
    case 'rainbow': S('rainbow'); break; case 'snow': S('snow'); break; case 'gold': S('gold'); break; case 'ipo': A.duck(.2, 2.4); S('ipo', { top: 1 }); S('v_ipo', { d: .5, top: 1 }); break;
    case 'fail': A.duck(0, 2.6); S('fail', { top: 1 }); S('v_full', { d: .35, v: .8, top: 1 }); break; case 'win': A.duck(.15, 2.4); S('win', { top: 1 }); S('v_home', { d: .3, top: 1 }); break; case 'beat': break;
    default: S(n, { v: a === undefined ? 1 : a });
  }
};
root.addEventListener && document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) A.ctx.suspend().catch(() => {}); else A.ctx.resume().catch(() => {}); });
root.AUD = A;
})(self);
