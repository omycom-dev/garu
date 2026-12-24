// 굳기 전에 퇴근 — 무대: 게임 상태를 받아 하늘·사무실·찜기·말랑한 떡·업무 괴물·효과를 그린다
(function (root) {
'use strict';
const { W, H, R, ROWS, NAMES, DROP_Y } = TS, ST = ART2D.STYLES, PI = Math.PI, TAU = PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t, clamp = TS.clamp, ease = t => 1 - (1 - t) * (1 - t) * (1 - t), back = t => { const c = 1.9; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 9 - .75) * TAU / 3) + 1;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// 직급별 색(가루·조각·후광)과 윤기 — 배우는 유튜브 채널 멘탈가루에 나오는 그대로
const COL = ['', '#f495ae', '#fac842', '#deb87c', '#bedc94', '#f7f0e2', '#8a463a', '#7c9040', '#93463a', '#f29ab4', '#fbf6ea', '#ffcf4a', '#a5abb3'].map(h => h && hex(h));
const GLOSS = [0, .06, .06, .0, .05, .02, 0, .07, 0, 0, 0, .10, .02], JIG = [0, 1.1, 1.2, 1.05, 1.1, 1.35, .9, .8, .75, .9, .85, 1.0, .2];
// 얼굴: 눈 간격·높이·크기(반지름 배수, 아래가 +), 입, 볼, 눈꺼풀(졸린 눈), 눈썹, 소품
const FACE = [null,
  { m: 'smile', ex: .27, ey: -.05, es: .34, my: .17, ms: .28, ck: .9, cx: .50, cy: .15, cr: .42 },
  { m: 'smile', ex: .27, ey: -.05, es: .34, my: .17, ms: .28, ck: .9, cx: .50, cy: .15, cr: .42 },
  { m: 'smile', ex: .345, ey: .05, es: .34, my: .23, ms: .29, ck: 1, cx: .61, cy: .27, cr: .46 },
  { m: 'smile', ex: .30, ey: -.02, es: .29, my: .17, ms: .25, ck: .8, cx: .52, cy: .16, cr: .38, acc: 'pine' },
  { m: 'flat',  ex: .305, ey: -.40, es: .29, my: -.215, ms: .27, ck: .8, cx: .51, cy: -.245, cr: .36, lid: .50, acc: 'cup' },
  { m: 'wavy',  ex: .27, ey: -.16, es: .26, my: .06, ms: .26, ck: .35, cx: .47, cy: .03, cr: .30, lid: .30, bag: 1 },
  { m: 'open',  ex: .335, ey: -.11, es: .275, my: .125, ms: .40, ck: 0 },
  { m: 'lens',  ex: .255, ey: -.265, es: .165, my: -.015, ms: .27, ck: 0, brow: .10, bw: 1, acc: 'wire' },
  { m: 'smile', ex: .30, ey: -.12, es: .28, my: .13, ms: .30, ck: .7, cx: .56, cy: .10, cr: .36, acc: 'shades' },
  { e: 'happy', m: 'smile', ex: .30, ey: -.10, es: .33, my: .15, ms: .32, ck: 1, cx: .54, cy: .12, cr: .42, acc: 'bow' },
  { m: 'open',  ex: .345, ey: .05, es: .34, my: .25, ms: .30, ck: 1, cx: .61, cy: .27, cr: .46, acc: 'crown' },
  { e: 'swirl', m: 'flat',  ex: .30, ey: -.02, es: .34, my: .26, ms: .30, ck: 0 },
];
// 팔: 어깨 자리, 길이, 굵기, 쉬는 각도(왼쪽·오른쪽), 색
const ARM = [null, null, null,
  { x: .88, y: .24, l: .56, w: .249, a: .62, b: .62, c: [246, 226, 197] }, { x: .92, y: .26, l: .50, w: .232, a: .70, b: .70, c: [198, 222, 154] },
  { x: .80, y: .02, l: .60, w: .241, a: .50, b: 1.25, c: [250, 244, 232] }, { x: .92, y: .26, l: .52, w: .241, a: .66, b: .66, c: [246, 222, 206] },
  { x: 1.0, y: .18, l: .62, w: .310, a: .74, b: .74, c: [255, 255, 255], k: 'b_arm7' }, { x: .78, y: .04, l: .86, w: .258, a: .40, b: .40, c: [250, 244, 232] },
  { x: .88, y: .20, l: .54, w: .241, a: .60, b: .60, c: [196, 170, 232] }, { x: .88, y: .16, l: .56, w: .249, a: .56, b: .56, c: [255, 252, 244] },
  { x: .88, y: .24, l: .56, w: .249, a: .62, b: .62, c: [246, 208, 122] }, null];
// 소품 놓는 자리: [그림, x, y, 크기(반지름 배수), 기울기]
const ACC = { cup: ['a_cup', .90, .07, .50, .03], wire: ['a_wire', 0, -.265, .93, 0], pine: ['a_pine', .52, -.66, .44, .55], shades: ['a_shades', 0, -.12, 1.16, 0], bow: ['a_bow', 0, .50, .66, 0], crown: ['a_crown', 0, -1.03, .82, 0], santa: ['a_santa', .08, -.92, 1.24, -.1], gat: ['a_gat', 0, -.86, 1.62, 0], night: ['a_night', .12, -.86, 1.24, -.1] };
const HATY = [0, 0, 0, 0, .06, -.14, 0, .05, -.10, -.06, -.04, 0, 0];      // 머리 높이가 다른 만큼 모자를 올린다
// 하늘과 빛: [분, 위, 가운데, 지평선, 해x, 해y, 밤, 열쇠빛, 바탕빛, 뒤빛, 그림 물들임]
const SKY = [
  [540,  '#58aef5', '#b9e4ff', '#fff0cc', .18, .70, 0, [.62, .57, .48], [.55, .54, .57], [.55, .50, .42], '#fffaf0'],
  [720,  '#3f9df0', '#a5dbff', '#eaf8ff', .50, .93, 0, [.60, .59, .56], [.58, .58, .60], [.55, .55, .52], '#ffffff'],
  [900,  '#4aa0ee', '#b7ddfb', '#fff3d2', .70, .84, 0, [.62, .58, .49], [.56, .55, .57], [.58, .52, .42], '#fff8ea'],
  [1020, '#6a78d8', '#ffb088', '#ffe09a', .84, .64, 0, [.70, .50, .32], [.52, .48, .55], [.80, .46, .30], '#ffe0c0'],
  [1080, '#4a4aa8', '#ff8a72', '#ffc56e', .88, .53, .10, [.72, .44, .28], [.48, .43, .54], [.90, .42, .30], '#ffc8a2'],
  [1140, '#141c56', '#4a4796', '#c9709a', .20, .62, .75, [.58, .50, .46], [.49, .45, .50], [.52, .44, .66], '#a79ad0'],
  [1260, '#070d33', '#1b2560', '#4b4a8f', .24, .82, 1, [.58, .50, .44], [.48, .44, .49], [.46, .44, .70], '#8a88c4'],
  [1560, '#050920', '#141a4a', '#3a3a7a', .70, .86, 1, [.57, .48, .43], [.47, .43, .49], [.46, .44, .70], '#7f7fbc'],
];
function mix3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
const SKYV = SKY.map(k => [k[0], ...[1, 2, 3].map(i => hex(k[i]).map(v => v / 255)), k[4], k[5], k[6], k[7], k[8], k[9], hex(k[10])]);
function skyAt(m) { let i = 0; while (i < SKYV.length - 2 && m > SKYV[i + 1][0]) i++; const a = SKYV[i], b = SKYV[i + 1], t = clamp((m - a[0]) / (b[0] - a[0]), 0, 1); return { a: mix3(a[1], b[1], t), b: mix3(a[2], b[2], t), c: mix3(a[3], b[3], t), sun: [lerp(a[4], b[4], t), lerp(a[5], b[5], t)], night: lerp(a[6], b[6], t), key: mix3(a[7], b[7], t), amb: mix3(a[8], b[8], t), rim: mix3(a[9], b[9], t), tint: mix3(a[10], b[10], t) }; }

const FOE_COL = { mail: '#fff3dc', bubble: '#ffd43b', sheet: '#46c47c', phone: '#ff4b52', ppt: '#ff8a3d', ppt2: '#ff5c5c', meet: '#ff8a8e', reject: '#d8323a', alarm: '#2cc6d8', menu: '#ffc93c', cloud: '#cfc7ff', clock: '#ffc233', moon: '#9a6bf0' };
for (const k in FOE_COL) FOE_COL[k] = hex(FOE_COL[k]);

class Stage {
  constructor(g, rects, text) { this.g = g; this.r = rects; this.t = text; this.time = 0; this.P = []; this.T = []; this.S = []; this.V = new Map(); this.F = new Map(); this.shake = 0; this.zoom = 0; this.flash = 0; this.flashC = [255, 255, 255]; this.low = false; this.min = 540; this.sk = skyAt(540); this.big = null; this.slow = 0; this.skin = 'none'; this.vign = 0; this.steamT = 0; this.sound = () => {}; this.hap = () => {}; this.beatP = 0; }
  layout(w, h, dpr, ins) {
    this.w = w; this.h = h; this.d = dpr; const top = (ins.top + 74) * dpr, bot = (ins.bottom + 70) * dpr, avail = h - top - bot, fmin = Math.min(180 * dpr, avail * .30);
    this.u = Math.min(w * .985 / (W + 1.62), (avail - fmin) / (H + 1.0)); const u = this.u; this.bx = (w - W * u) / 2; this.fy0 = h - bot - .92 * u; this.lift = this.lift === undefined ? 0 : this.lift; this.liftPx = 118 * dpr; this.fy = this.fy0 - this.lift * this.liftPx; this.top = top; this.y7 = top + 1.15 * u; this.y0 = this.fy - (H + .55) * u;
  }
  X(x) { return this.bx + x * this.u; } Y(y) { return this.fy - y * this.u; } rowY(r) { return lerp(this.y0, this.y7, r / ROWS); }
  toWorld(px, py) { return [(px - this.bx) / this.u, (this.fy - py) / this.u]; }
  reset() { this.V.clear(); this.F.clear(); this.P.length = this.T.length = this.S.length = 0; this.big = this.petr = this.out = null; this.shake = this.flash = this.vign = 0; }
  // ── 입자 ──
  p(o) { if (this.P.length > (this.low ? 240 : 620)) return; o.t = 0; o.a = o.a === undefined ? 1 : o.a; o.r = o.r || 0; o.vr = o.vr || 0; o.g = o.g || 0; o.dr = o.dr || 0; o.add = o.add || 0; o.ds = o.ds || 0; o.k = o.k || 'soft'; this.P.push(o); }
  burst(x, y, n, c, sp, o = {}) { if (this.low) n = Math.ceil(n * .5); for (let i = 0; i < n; i++) { const a = rnd(TAU), v = sp * rnd(.35, 1) * this.u; this.p(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0) * this.u, l: rnd(.35, .8) * (o.life || 1), s: rnd(.10, .26) * this.u * (o.size || 1), c, k: 'crumb', g: 22 * this.u * (o.gr === undefined ? 1 : o.gr), dr: 1.6, r: rnd(TAU), vr: rnd(-9, 9) }, o.set || {})); } }
  puff(x, y, n, c, sz = 1, al = .5) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.6, 2.6) * this.u; this.p({ x: x + Math.cos(a) * .3 * this.u, y: y + Math.sin(a) * .3 * this.u, vx: Math.cos(a) * v, vy: Math.sin(a) * v - this.u * .8, l: rnd(.4, .9), s: rnd(.7, 1.3) * this.u * sz, ds: 1.4, c, k: 'steam', a: al, dr: 3, r: rnd(TAU), vr: rnd(-1, 1) }); } }
  ring(x, y, s, c, l = .45, a = .9) { this.p({ x, y, vx: 0, vy: 0, l, s: s * .35, ds: 5.5, c, k: 'ring', add: .6, a }); }
  glow(x, y, s, c, l = .35, a = .9) { this.p({ x, y, vx: 0, vy: 0, l, s, c, k: 'glow', add: 1, a, ds: .8 }); }
  confetti(n, x = this.w / 2, y = this.h * .3) { const cs = ['#ff5a5f', '#ffc93c', '#3ecf8e', '#4aa8ff', '#c07bff', '#ffffff'].map(hex); for (let i = 0; i < n; i++) { const a = rnd(-PI, 0), v = rnd(6, 26) * this.u; this.p({ x: x + rnd(-1, 1) * this.u, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(1.4, 2.8), s: rnd(.22, .42) * this.u, c: cs[i % 6], k: 'conf', g: 17 * this.u, dr: 1.4, r: rnd(TAU), vr: rnd(-12, 12), flip: 1 }); } }
  text(s, st, x, y, o = {}) { if (this.T.length > 60) this.T.shift(); this.T.push(Object.assign({ s, st, x, y, t: 0, l: .9, vy: -1.6 * this.u, z: 1, pop: 1 }, o)); }
  title(s, sub, l = 1.2, c = [255, 206, 70]) { this.big = { t: 0, l, s, sub, x: this.w / 2, y: this.h * .5, c }; this.kick(.25); }
  kick(v) { this.shake = Math.min(1, this.shake + v); }
  // ── 사건 → 연출 ──
  on(e, sim) {
    const u = this.u; let x, y, c;
    switch (e.k) {
      case 'drop': { const v = this.v(e.id); v.sq = .10; v.ex = 'fall'; v.et = 1.2; this.sound('drop', e.t); break; }
      case 'merge': {
        x = this.X(e.x); y = this.Y(e.y); c = COL[e.t]; const r = R[e.t] * u, v = this.v(e.id), big = e.t >= 6; v.pop = 1; v.sq = -.24; v.ax = 0; v.ay = 1; v.sv = 3; v.flash = .85; v.ex = 'happy'; v.et = 1.3; v.fo = 0;
        const c0 = COL[e.from]; this.burst(x, y, 9 + e.t * 2, c0, 7 + e.t * .7, { up: 3, size: .8 + e.t * .05 }); this.puff(x, y, 3 + (e.t >> 1), c0.map(q => (q + 255) / 2), .8 + e.t * .1, .42); this.ring(x, y, r * 1.6, [255, 246, 220]); this.glow(x, y, r * 3.2, c.map(q => (q + 255) / 2), .3, .55);
        if (e.combo >= 2) { for (const q of this.T) if (q.cb) q.t = q.l; this.text(e.combo + '연쇄!', ST.combo, 0, -u * .55, { id: e.id, ax: x, ay: y - r, side: -1, z: .62 + Math.min(.6, e.combo * .07), l: .95, vy: -1.0 * u, cb: 1 }); }
        if (e.t >= 5) { for (const q of this.T) if (q.rank) q.t = Math.max(q.t, q.l * .8); this.text(NAMES[e.t] + (e.first ? ' 첫 승진!' : ' 승진!'), ST.rank, 0, 0, { id: e.id, ax: x, ay: y + r * .74, side: .74, z: .47 + e.t * .034, l: 1.05, vy: 0, rank: 1 }); }
        this.kick(.04 + e.t * .028); if (big) { this.zoom = Math.max(this.zoom, .012 + (e.t - 5) * .006); for (let i = 0; i < e.t * 2; i++) this.p({ x, y, vx: rnd(-9, 9) * u, vy: rnd(-13, -2) * u, l: rnd(.6, 1.1), s: rnd(.3, .6) * u, c: [255, 236, 170], k: 'star4', add: .8, g: 16 * u, dr: 1.2, r: rnd(TAU), vr: rnd(-5, 5) }); }
        this.sound('merge', e.t, e.combo); this.hap(e.t >= 7 ? 28 : e.t >= 5 ? 16 : 8); break;
      }
      case 'jackpot': {
        x = this.X(e.x); y = this.Y(e.y); const sub = { up: '두 계급 특진!', reorg: '하위 직원 전원 승진!', scout: '팀장 스카우트!', thaw: '굳은 떡 전부 해동!' }[e.kind];
        this.big = { t: 0, l: 1.45, s: '떡상!!', sub, x, y, c: [255, 214, 60] }; this.flash = .5; this.flashC = [255, 236, 150]; this.kick(.5); this.slow = .32; this.confetti(this.low ? 26 : 60, x, y); this.glow(x, y, 9 * u, [255, 200, 60], .8, .9);
        for (let i = 0; i < 26; i++) { const a = rnd(TAU), v = rnd(6, 20) * u; this.p({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.6, 1.2), s: rnd(.4, .8) * u, c: [255, 220, 90], k: 'star5', add: .5, dr: 2.4, r: rnd(TAU), vr: rnd(-8, 8) }); } this.sound('jackpot'); this.hap([20, 30, 60]); break;
      }
      case 'up': { x = this.X(e.x); y = this.Y(e.y); const v = this.v(e.id); v.flash = 1; v.sq = -.3; v.sv = 4; v.ax = 0; v.ay = 1; v.ex = 'happy'; v.et = 1.4; this.ring(x, y, R[e.t] * u * 1.5, [255, 240, 190]); this.p({ x, y: y - R[e.t] * u * .4, vx: 0, vy: -4 * u, l: .8, s: R[e.t] * u, c: [255, 90, 80], k: 'arrow', dr: 2 }); this.sound('up', e.t); break; }
      case 'reorg': this.sound('reorg'); break;
      case 'cast': this.cast(e, sim); break;
      case 'shot': { const f = this.F.get(e.f); if (!f) break; const w = e.kind.startsWith('work'), t = w ? +e.kind.slice(4) : 0; if (['rainbow', 'shout', 'snow', 'gold', 'stamp'].includes(e.kind)) break; const x0 = this.X(e.x), y0 = this.Y(e.y); this.S.push({ k: w ? 'work' : e.kind, x0, y0, f, t: 0, l: Math.max(.12, e.dur), c: w ? COL[t] : null, s: w ? .16 + t * .022 : .34, sw: rnd(-1, 1) * (w ? 1.2 : 2.2) * u, cr: e.cr }); if (w) { const v = this.near(sim, e.x, e.y); if (v) { v.sv += 1.0; v.ax = 0; v.ay = 1; } } break; }
      case 'hit': { const f = this.F.get(e.f); if (!f) break; const s = e.kind || ''; f.flash = 1; f.sq = .16; f.px += rnd(-1, 1) * .12 * u; x = f.x; y = f.y; if (s === 'burn') { this.text('' + e.d, ST.burn, x + rnd(-.5, .5) * u, y - .3 * u, { l: .5, z: .62 }); break; } if (!s.startsWith('work') || e.cr) { const all = e.d > 99999, tt = all ? '완료!' : e.d + '', z = e.cr ? .85 : all ? .8 : .55 + Math.min(.4, e.d / 260), wd = (tt.length * (all ? .95 : .62) + .3) * z * u, tx = x + rnd(-.3, .3) * u; let ty = y - f.w * u * .5; for (let n = 0; n < 4; n++) { const c = this.T.find(q => q.dn && q.t < .22 && Math.abs(q.x - tx) < (q.dn + wd) / 2 && Math.abs(q.y - ty) < u * z * .95); if (!c) break; ty = c.y - u * z; } this.text(tt, e.cr ? ST.crit : ST.dmg, tx, ty, { l: e.cr ? .8 : .55, z, vx: 0, vy: -3.2 * u, g: 7 * u, dn: wd }); } this.burst(x, y, e.cr ? 8 : 3, FOE_COL[f.type] || [255, 255, 255], 6, { size: .7, life: .7 }); this.glow(x, y, (e.cr ? 3 : 1.6) * u, e.cr ? [255, 180, 60] : [255, 240, 210], .16, .8); this.sound(e.cr ? 'crit' : 'hit', e.d); break; }
      case 'die': { const f = this.F.get(e.f); if (!f) break; x = f.x; y = f.y; c = FOE_COL[f.type]; f.die = .001; this.burst(x, y, e.boss ? 60 : 14, c, e.boss ? 18 : 10, { up: 3, size: e.boss ? 1.7 : 1.1 }); this.puff(x, y, e.boss ? 12 : 4, [255, 255, 255], e.boss ? 2.4 : 1.1, .55); this.ring(x, y, f.w * u * 2.2, [255, 255, 255]); this.kick(e.boss ? .8 : .10); if (e.boss) { this.flash = .7; this.flashC = [255, 255, 255]; this.slow = .55; this.confetti(this.low ? 40 : 110, x, y); this.hap([40, 40, 90]); } this.sound(e.boss ? 'bossdie' : 'die', f.type); break; }
      case 'spawn': { const f = sim.foes.find(o => o.id === e.f); if (f) this.F.set(f.id, { id: f.id, type: f.type, w: f.w, boss: f.boss, x: this.X(f.x), y: this.rowY(f.row) - 3 * u, tx: this.X(f.x), ty: this.rowY(f.row), hop: 1, px: 0, sq: 0, sv: 0, flash: 0, hp: 1, hs: 1, stun: 0, in: 0, ph: rnd(TAU), row: f.row }); break; }
      case 'beat': this.beatP = 1; for (const f of this.F.values()) f.hopped = 1; this.sound('beat', e.n); break;
      case 'leak': { const f = this.F.get(e.f); if (f) { this.puff(f.x, f.y, 5, [90, 90, 100], 1.1, .6); this.F.delete(e.f); } this.kick(.28); this.vign = 1; if (!this.T.some(q => q.lk && q.t < .5)) this.text('놓쳤다!', ST.cool, this.X(e.x), this.y0 - u, { z: .7, l: .9, lk: 1 }); this.sound('leak'); this.hap(30); break; }
      case 'stone': { const v = this.v(e.id); v.ex = 'none'; break; }
      case 'harden': x = this.X(e.x); y = this.Y(e.y); this.puff(x, y, 4, [150, 155, 165], 1, .6); this.text('굳었다…', ST.cool, x, y - u, { z: .55 }); this.sound('stone'); break;
      case 'crack': x = this.X(e.x); y = this.Y(e.y); this.burst(x, y, e.left > 0 ? 7 : 18, [178, 184, 192], 8, { up: 3 }); if (e.left <= 0) { this.puff(x, y, 5, [255, 255, 255], 1, .6); this.text('말랑!', ST.pts, x, y - .5 * u, { z: .8 }); } this.sound('crack', e.left); break;
      case 'guard': if (!this.T.some(q => q.gd && q.t < .5)) this.text('막음!', ST.cool, this.X(e.x), this.y0, { z: .7, gd: 1 }); break;
      case 'pop': x = this.X(e.x); y = this.Y(e.y); this.burst(x, y, 12, COL[Math.min(12, e.t)], 9, { up: 3 }); this.puff(x, y, 3, [255, 255, 255], .9, .5); this.sound('pop', e.t); break;
      case 'absorb': x = this.X(e.x); y = this.Y(e.y); this.S.push({ k: 'suck', x0: x, y0: y, x1: this.X(e.tx), y1: this.Y(e.ty), t: 0, l: .30 + rnd(.14), c: COL[Math.min(12, e.t)], r: R[e.t] * u, sw: rnd(-1, 1) * 2.4 * u }); this.puff(x, y, 2, [255, 244, 210], .7, .4); this.sound('pop', e.t); break;
      case 'coin': x = this.X(e.x); y = this.Y(Math.min(e.y, H + 6)); { const n = Math.min(10, Math.ceil(e.n / 2)); for (let i = 0; i < n; i++) this.p({ x, y, vx: rnd(-6, 6) * u, vy: rnd(-10, -3) * u, l: rnd(.75, 1.05), s: .5 * u, c: [255, 255, 255], k: 'bean', g: 9 * u, r: rnd(TAU), vr: rnd(-7, 7), home: 1 }); } this.sound('coin'); break;
      case 'throw': { const f = this.F.get(e.f); if (f) { f.sq = -.25; f.sv = 4; this.sound('throw'); } break; }
      case 'rage': this.text('업무 폭탄!', ST.warn, this.w / 2, this.y0 - 3 * u, { z: .6 }); this.kick(.4); break;
      case 'boss': { this.bossIn = { t: 0, type: e.type }; this.sound('boss'); this.kick(.4); this.hap([30, 60, 30]); break; }
      case 'hero': this.heroFx = { t: 0, id: e.id }; this.sound('hero'); this.kick(.35); this.flash = .35; this.flashC = [255, 255, 255]; this.hap([15, 25, 40]); break;
      case 'stampuse': x = this.X(e.x); y = this.Y(e.y); this.stampFx = { t: 0, x, y }; this.sound('stamp'); this.kick(.35); this.hap(35); break;
      case 'ipo': this.big = { t: 0, l: 2.4, s: '상장!!', sub: e.fast ? '회장 탄생, 바로 상장!' : '회장 둘이 만나 나스닥 상장', x: this.X(e.x), y: this.Y(e.y), c: [255, 90, 80] }; this.flash = 1; this.flashC = [255, 220, 120]; this.kick(1); this.slow = .8; this.confetti(160); this.sound('ipo'); this.hap([50, 50, 120]); break;
      case 'danger': this.vign = 1; this.text(e.left > 0 ? Math.ceil(e.left) + '' : '', ST.warn, this.w / 2, this.Y(H * .72), { z: 1.1, l: .9, vy: 0 }); this.sound('danger'); this.hap(20); break;
      case 'insure': this.text('산재 보험 처리!', ST.cool, this.w / 2, this.Y(H * .7), { z: 1, l: 1.4 }); this.flash = .5; this.sound('hero'); break;
      case 'revive': this.petr = null; for (const v of this.V.values()) { v.ex = 'happy'; v.et = 1.4; v.pop = 1; } this.flash = .8; this.flashC = [255, 255, 255]; this.confetti(50); this.sound('hero'); break;
      case 'hour': this.sound('hour', e.h); break;
      case 'overtime': this.text('야근 시작', ST.warn, this.w / 2, this.h * .32, { z: .9, l: 1.6, vy: 0 }); this.sound('boss'); break;
      case 'send': { const x = this.X(e.x), y = this.Y(e.y); this.text('떠넘기기 ' + e.n + '!', ST.cool, x, y - 2.4 * u, { z: .75, l: 1.1 }); for (let i = 0; i < Math.min(5, e.n + 1); i++) this.p({ x, y, vx: rnd(-7, 7) * u, vy: rnd(-9, -3) * u, l: rnd(.8, 1.1), s: rnd(.7, 1.1) * u, c: [168, 174, 184], k: 'crumb', g: 6 * u, r: rnd(TAU), vr: rnd(-9, 9), home: 1, hx: this.w - 56 * this.d, hy: this.top + 60 * this.d }); this.sound('throw'); break; }
      case 'full': { let y = 1; for (const b of sim.bodies) y = Math.max(y, b.y); this.petr = { t: 0, y, k: .95 / y, e: 0 }; } this.kick(.9); this.vign = 1.6; for (const v of this.V.values()) { v.ex = 'panic'; v.et = 9; } this.sound('fail'); this.hap([80, 60, 160]); break;
      case 'home': this.sound('win'); this.confetti(160); this.flash = .5; break;
    }
  }
  near(sim, x, y) { let m = null, bd = 9; for (const b of sim.bodies) { const d = (b.x - x) * (b.x - x) + (b.y + b.r * .7 - y) * (b.y + b.r * .7 - y); if (d < bd) { bd = d; m = b; } } return m && this.v(m.id); }
  cast(e, sim) {
    const u = this.u, x = this.X(e.x), y = this.Y(e.y);
    if (e.kind === 'shout') { let id, bd = 1e9; for (const b of sim.bodies) { const d = (b.x - e.x) ** 2 + (b.y - e.y) ** 2; if (d < bd) { bd = d; id = b.id; } } for (let i = 0; i < 3; i++) this.p({ x, y, vx: 0, vy: 0, l: .55 + i * .12, s: (1.2 + i) * u, ds: 9, c: [190, 255, 170], k: 'ring', add: .5, a: .8 }); this.text(['그거 있잖아, 그거!', '가루야~ 잠깐만~!', '5분이면 돼~'][Math.floor(rnd(3))], ST.tim, 0, 0, { id, ax: x, ay: y, side: -1, z: .66, l: 1.15, vy: -.8 * u, tk: 1 }); const q = this.T[this.T.length - 1]; q.y = this.T.some(k => k.cb && k.t < .4) ? -u * 1.95 : -u * .7; this.kick(.3); this.sound('shout'); }
    else if (e.kind === 'rainbow') { this.S.push({ k: 'rainbow', x0: x, y0: y, t: 0, l: .7 }); this.flash = .22; this.flashC = [255, 220, 255]; this.sound('rainbow'); }
    else if (e.kind === 'snow') { this.flash = .35; this.flashC = [210, 240, 255]; for (let i = 0; i < (this.low ? 24 : 54); i++) this.p({ x: rnd(this.w), y: this.top + rnd(-2, 2) * u, vx: rnd(-3, 3) * u, vy: rnd(5, 13) * u, l: rnd(.8, 1.7), s: rnd(.4, .9) * u, c: [235, 248, 255], k: 'snow', r: rnd(TAU), vr: rnd(-4, 4), a: .95 }); this.sound('snow'); }
    else if (e.kind === 'gold') { this.flash = .6; this.flashC = [255, 226, 120]; for (let i = 0; i < (this.low ? 40 : 90); i++) this.p({ x: rnd(this.w), y: this.top - rnd(0, 6) * u, vx: 0, vy: rnd(18, 30) * u, l: rnd(.7, 1.3), s: rnd(.5, .9) * u, c: [255, 255, 255], k: 'bean', r: rnd(TAU), vr: rnd(-8, 8) }); this.sound('gold'); this.kick(.6); }
    else if (e.kind === 'stamp') { this.S.push({ k: 'stamp', x0: x, y0: y, t: 0, l: .62, tgt: null }); this.sound('stamp'); }
  }
  v(id) { let v = this.V.get(id); if (!v) { v = { sq: 0, sv: 0, ax: 0, ay: 1, w3: 0, wv: 0, p3: rnd(TAU), fo: 0, bl: rnd(1, 4), bt: 0, ex: '', et: 0, pop: 0, lx: 0, ly: 0, flash: 0, sag: 0, ph: rnd(TAU), lk: 0, lkx: 0, lky: 0, seen: 0 }; this.V.set(id, v); } return v; }
  lit() { const L = this.g.light, v = [0, 1, 2].map(i => (L.amb[i] * .84 + L.key[i] * .70) * 1.13), m = Math.max(1, v[0], v[1], v[2]); return this.lt = v.map(q => q / m * 255); }   // 조각 그림도 떡과 같은 빛을 받는다
  // ── 몸 뒤: 팔과 머리 위 콩(이웃 떡에 자연스럽게 가려진다) ──
  back1(t, cx, cy, r, a, sx, sy, v, mood, o = {}) {
    const g = this.g, R_ = this.r, A = ARM[t], T = this.time, c = Math.cos(a), s = Math.sin(a), al = (o.alpha === undefined ? 1 : o.alpha) * 255, dk = o.dark || 0, Lt = this.lt || this.lit(), hd = o.hd > 0 ? o.hd : 0, gr = c => { const e = (c[0] * .3 + c[1] * .59 + c[2] * .11) * .80; return hd ? [lerp(c[0], e, hd), lerp(c[1], e, hd), lerp(c[2], e, hd)] : c; }; if (mood === 'stone') return;
    if (A) for (const q of [-1, 1]) {
      let w = q < 0 ? A.a : A.b; const cup = t === 5 && q > 0; const f = Math.sin(T * 2.1 + v.ph + q) * .06 * (1 - hd);                    // 말랑하게 흔들흔들
      if (mood === 'happy') w = 2.45 + Math.sin(T * 13 + v.ph) * .28; else if (mood === 'fall') w = 2.2 + Math.sin(T * 20 + q + v.ph) * .4; else if (mood === 'panic') w = 2.7 + Math.sin(T * 26 + q * 2) * .16; else if (mood === 'dry') w = 2.55; else if (mood === 'yell') w = q > 0 ? 1.75 + Math.sin(T * 17) * .12 : 2.5; else if (mood === 'squint') w = 1.35; else if (mood === 'tired' || mood === 'sleep') w = A.a * .55;
      if (cup && mood !== 'happy' && mood !== 'fall') w = A.b; if (o.arm) w = o.arm[q < 0 ? 0 : 1]; const k = q < 0 ? 'al' : 'ar'; v[k] = v[k] === undefined ? w : lerp(v[k], w, .22); w = (v[k] + f) * q;
      const x = (A.x * q + Math.sin(w) * A.l * .34) * sx * r, y = (A.y + Math.cos(w) * A.l * .34) * sy * r, C = gr(o.wild ? ARM[11].c : A.c); g.spr(R_[A.k || 'b_arm'], cx + x * c - y * s, cy + x * s + y * c, A.w * r, A.l * r, a - w, C[0] * Lt[0] / 255, C[1] * Lt[1] / 255, C[2] * Lt[2] / 255, al, 0, A.k ? hd * .60 : 0, dk + .04 + (A.k ? hd * .44 : 0));
    }
    if ((t === 3 || (o.wild && t === 3)) && !(o.hat)) { const j = clamp((v.sq || 0) * 1.6 + (v.w3 || 0) * 3, -.4, .4), q = R_.a_bean, x = (.01 + j * .10) * r, y = -(1.0 + Math.abs(j) * .04) * sy * r; g.spr(q, cx + x * c - y * s, cy + x * s + y * c, .33 * r, .33 * r * q.ph / q.pw, a + j * .8 + .04, Lt[0], Lt[1] * (o.wild ? .93 : 1), Lt[2] * (o.wild ? .6 : 1), al, 0, 0, dk); }
  }
  // ── 얼굴 ──
  face(t, cx, cy, r, a, sx, sy, v, mood, o = {}) {
    const g = this.g, R_ = this.r, F = FACE[t]; if (!F) return; const c = Math.cos(a), s = Math.sin(a), al = (o.alpha === undefined ? 1 : o.alpha) * 255, dk = o.dark || 0, hd = o.hd > 0 ? o.hd : 0, T = this.time, Lt = this.lt || this.lit();
    const put = (n, x, y, w, h, ro = 0, A = al, R0 = 255, G0 = 255, B0 = 255) => { const q = R_[n]; if (!q) return; if (hd) { const e = (R0 * .3 + G0 * .59 + B0 * .11) * .82; R0 = lerp(R0, e, hd); G0 = lerp(G0, e, hd); B0 = lerp(B0, e, hd); if (n === 'cheek') A *= 1 - hd * .85; } const px = x * sx * r, py = y * sy * r; g.spr(q, cx + px * c - py * s, cy + px * s + py * c, w * r * sx, (h || w * q.ph / q.pw) * r * sy, a + ro, R0, G0, B0, A, 0, 0, dk); };
    let e = F.e || 'dot', m = F.m, es = F.es, lid = F.lid || 0, sweat = 0, vein = 0, brow = F.brow, jx = 0; const blink = v.bt > 0 && mood !== 'dry' ? 1 - Math.abs(v.bt / .14 * 2 - 1) : 0, lx = v.lkx, ly = v.lky, C = ARM[t] && t !== 7 ? ARM[t].c : COL[t];
    if (mood === 'happy') { e = t === 11 ? 'star' : 'happy'; lid = 0; m = t === 5 ? 'smile' : t === 8 ? 'smile' : 'open'; } else if (mood === 'fall') { if (!F.e) e = 'spark'; lid *= .5; m = 'o'; es *= 1.08; } else if (mood === 'squint') { e = 'squint'; lid = 0; m = t === 5 ? 'flat' : 'grit'; } else if (mood === 'panic') { e = 'dot'; es *= .74; lid = 0; m = 'wavy'; sweat = 1; jx = Math.sin(T * 47 + v.ph) * .012; } else if (mood === 'tired') { if (F.e) e = 'sleep'; else lid = Math.max(lid, .52); m = t === 11 ? m : 'wavy'; sweat = t % 2; } else if (mood === 'sleep') { e = 'sleep'; lid = 0; m = 'o'; } else if (mood === 'yell') { if (F.e) e = 'dot'; lid = 0; m = 'yell'; brow = .34; vein = 1; } else if (mood === 'stone') { e = 'swirl'; m = 'flat'; lid = 0; } else if (mood === 'dry') { e = 'dot'; es *= .80; lid = 0; m = 'wavy'; }
    if (F.ck && mood !== 'stone') { const q = mood === 'happy' ? 1.12 : 1; put('cheek', -F.cx, F.cy, F.cr * q, F.cr * q * .86, 0, al * F.ck); put('cheek', F.cx, F.cy, F.cr * q, F.cr * q * .86, 0, al * F.ck); }
    if (F.bag && mood !== 'happy') { put('bag', -F.ex, F.ey + es * .52, es * .95); put('bag', F.ex, F.ey + es * .52, es * .95); }
    const op = e === 'dot' || e === 'spark', gx = op ? lx * .032 : 0, gy = op ? ly * .026 : 0;
    for (const q of [-1, 1]) { const x = q * F.ex + gx + jx, y = F.ey + gy; put(e === 'squint' ? 'e_squint' + (q < 0 ? 'L' : 'R') : 'e_' + e, x, y, es, op ? es * (1 - blink * .92) : es); if (lid && op && blink < .5) { const w = es * 1.02, q2 = R_.b_lid, h = w * q2.ph / q2.pw; put('b_lid', x, y - h * .5 + es * (lid - .47) * .95 + es * .03, w, h, 0, al, C[0] * Lt[0] / 255, C[1] * Lt[1] / 255, C[2] * Lt[2] / 255); } }
    if (brow !== undefined && mood !== 'happy' && mood !== 'stone') for (const q of [-1, 1]) { const w = F.bw ? .31 : es * .9, px = (q * F.ex + jx) * sx * r, py = (F.ey - (F.bw ? .20 : es * .62) - (mood === 'yell' ? -.03 : 0)) * sy * r, ro = q * (mood === 'panic' ? -.35 : brow); if (F.bw) { const z = R_.b_brow8; g.spr(z, cx + px * c - py * s, cy + px * s + py * c, w * r, w * r * z.ph / z.pw, a + ro, Lt[0], Lt[1], Lt[2], al, 0, 0, dk); } else g.spr(R_.brow, cx + px * c - py * s, cy + px * s + py * c, w * r, w * r * .42, a + ro, 255, 255, 255, al, 0, 0, dk); }
    if (o.m) m = o.m; const bigm = m === 'big' || m === 'yell'; put('m_' + m, jx, F.my + (bigm ? .04 : m === 'o' ? .02 : 0), Math.max(F.ms, m === 'open' ? .30 : m === 'o' ? .30 : 0) * (bigm ? 1.1 : 1));
    if (sweat) { const q = (T * .9 + v.ph) % 1; put('sweat', .66, F.ey - .22 + q * .25, .15, .22, .2, al * (1 - q)); }
    if (vein) put('vein', .52, F.ey - .40, .34);
    let acc = o.acc === undefined ? F.acc : o.acc; const hat = acc === 'santa' || acc === 'gat' || acc === 'night'; if (hat && (t === 8 || t === 5)) this.acc1(F.acc, put, R_, 0); if (acc && mood !== 'stone' && !(o.wild && acc === 'crown')) this.acc1(acc, put, R_, hat ? HATY[t] : 0);
  }
  acc1(k, put, R_, dy) { const A = ACC[k]; if (A && R_[A[0]]) { const q = R_[A[0]]; put(A[0], A[1], A[2] + dy, A[3], A[3] * q.ph / q.pw, A[4], undefined, ...this.lt); } }
  // 떡 하나(미리보기·대화창에서도 씀)
  piece(t, x, y, r, a = 0, mood = '', o = {}) { const v = o.v || (this._pv = this._pv || {})[t] || (this._pv[t] = { bt: 0, lkx: 0, lky: 0, ph: t }); const g = this.g, hat = o.acc === 'santa' || o.acc === 'gat' || o.acc === 'night'; if (mood !== v.pm) { v.pm = mood; v.al = v.ar = undefined; } this.back1(t, x, y, r, a, 1, 1, v, mood, { alpha: o.alpha, dark: o.dark, wild: o.wild, hat }); const m = g.blob({ x, y, r, ang: a, skin: (o.wild ? 11 : t) - 1, planes: [], pn: 0, sq: o.sq || 0, ax: 0, ay: 1, st: .02, shape: SHAPES[o.wild ? 11 : t], gloss: GLOSS[t], alpha: o.alpha, gold: o.wild ? .55 : 0, dark: o.dark || 0, flash: o.flash || 0 }); g.flush(); this.face(t, m.cx, m.cy, r, a, m.sx, m.sy, v, mood, o); }
  // ── 퇴근 행렬: 위에 있는 떡부터 차례로 찜기를 뛰어나가 오른쪽 문으로 나간다 ──
  leave(sim, o) {
    const L = sim.bodies.filter(b => b.kind !== 1).sort((a, b) => b.y - a.y), n = L.length; this.out = { o, L, n, i: 0, t: 0, gap: clamp(2 / Math.max(1, n), .055, .17), F: [], sp: 1, end: 0, hop: 0, left: sim.bodies.length - n };
    for (const v of this.F.values()) if (!v.die) { v.die = .001; this.puff(v.x, v.y, 3, [255, 255, 255], 1, .5); } sim.foes.length = 0; sim.boss = null; for (const b of L) { const v = this.v(b.id); v.ex = 'happy'; v.et = 9; }
  }
  leaveStep(sim, dt) {
    const q = this.out, u = this.u; dt = Math.min(dt, .05) * q.sp; q.dt = dt; q.t += dt;
    if (q.t > q.hop) { q.hop = q.t + .13; for (const b of sim.bodies) if (b.kind !== 1 && Math.random() < .5) { const v = this.v(b.id); v.ax = 0; v.ay = 1; v.sv += 2.4; } }   // 기다리는 떡은 들썩들썩
    while (q.i < q.n && q.t >= .28 + q.i * q.gap) {
      const b = q.L[q.i], v = this.v(b.id), x = this.X(b.x), y = this.Y(b.y); sim.bodies = sim.bodies.filter(e => e !== b); let a = (v.z && v.z.ang) || 0; a = ((a + PI) % TAU + TAU) % TAU - PI;
      q.F.push({ t: 0, k: b.t, w: b.kind === 2, v, x, y, a, r: b.rr * u * 1.05, D: Math.max(3.4 * u, y - this.Y(DROP_Y + rnd(.2, 1.5))), T: rnd(.90, 1.04), tr: 0, acc: this.skin !== 'none' && b.kind === 0 ? this.skin : undefined });
      this.burst(x, y + b.rr * u * .8, 5, COL[b.t], 5, { up: 1.5, size: .7 }); q.o.each(b, q.i, q.n, x, y); q.i++;
    }
    let j = 0; for (const f of q.F) { f.t += dt; if (f.t < f.T) q.F[j++] = f; } q.F.length = j;
    if (q.i >= q.n && !j) { if (!q.end) { q.end = q.t + 1.05; q.o.all(q.left); } else if (q.t >= q.end) { this.out = null; q.o.done(); } }
  }
  leaveDraw() {
    const q = this.out, W0 = .10; for (const f of q.F) {
      const s = clamp((f.t - W0) / (f.T - W0), 0, 1), B = f.D / .3025, x1 = this.w + f.r * 1.7, up = f.t < W0, e = s * s * (3 - 2 * s), sq = up ? -.24 * Math.sin(f.t / W0 * PI / 2) : .24 * Math.exp(-s * 10) * Math.cos(s * 16);
      const x = up ? f.x : lerp(f.x, x1, s * .60 + s * s * .40), y = up ? f.y - f.r * sq * .8 : f.y - 1.1 * B * s + B * s * s, r = f.r * (1 + .16 * s), a = f.k < 7 ? f.a * (1 - e) + TAU * e : f.a * (1 - e) + .30 * Math.sin(s * PI);
      this.piece(f.w ? 3 : f.k, x, y, r, a, 'happy', { v: f.v, sq, wild: f.w, acc: f.acc }); f.tr += q.dt; if (f.tr > .055 && !up) { f.tr = 0; this.puff(x, y + r * .5, 1, COL[f.k], .55, .30); }
    }
  }
  // ── 배경 ──
  back(sim, dt) {
    const g = this.g, w = this.w, h = this.h, u = this.u, target = sim && !sim.toy ? sim.clockMin() : this.menuMin || 600; this.min += (target - this.min) * Math.min(1, dt * (Math.abs(target - this.min) > 40 ? 2.5 : 1.2)); const k = this.sk = skyAt(this.min), T = k.tint;
    const hz = 1 - (this.fy - (H * .80) * u) / h; g.sky({ t: this.time, horizon: clamp(hz, .1, .8), a: k.a, b: k.b, c: k.c, sun: [k.sun[0], lerp(clamp(hz, .1, .8), 1 - this.top / h * .4, k.sun[1])], night: k.night });
    const L = g.light, s = k.sun[0] * 2 - 1; L.L = k.night > .5 ? [-.35, .62, .62] : [s * .95, .45 + .35 * (1 - Math.abs(s)), .62]; L.key = k.key; L.amb = k.amb; L.rim = k.rim; L.bounce = [.12, .08, .05]; g.time = this.time; this.lit();
    // 도시
    const c = this.r.city, cy = this.Y(H + .1), cw = Math.max(w * 1.15, (cy - this.top) * 1.45), chh = cw * c.ph / c.pw, dx = Math.sin(this.time * .05) * u * .2; g.spr(c, w / 2 + dx, cy, cw, chh, 0, T[0], T[1], T[2], 255, 0, 0, k.night * .42, .5, .86);
    if (k.night > .02 && this.r.city_mask) g.spr(this.r.city_mask, w / 2 + dx, cy, cw, chh, 0, 255, 214, 120, 255 * k.night, 1, 0, 0, .5, .86);
    // 12~2월에는 창밖에 눈
    if (this.winter === undefined) { const m = new Date().getMonth(); this.winter = m === 11 || m < 2; }
    if (this.winter && !this.low) { const top = this.top * .4, H1 = cy - top; for (let i = 0; i < 46; i++) { const q = (i * 61.803) % 1 || .37, f = ((i * 37.7) % 13) / 13, sp = .035 + f * .05, ph = ((this.time * sp + (i * .618) % 1) % 1), x = ((i * .754877 + Math.sin(this.time * (.3 + f * .5) + i) * .03 + this.time * .006 * (f - .4)) % 1 + 1) % 1, z = (.16 + f * .26) * u; g.spr(this.r.dot, x * w, top + ph * H1, z, z, 0, 255, 255, 255, 150 + 100 * f, .15); } }
    // 창틀·소품
    const rm = this.r.room, sill = this.Y(H + .20), rw = w * 1.03, rh = Math.max(rw * rm.ph / rm.pw, (sill + 6 * this.d) / .775); const bt = sill + rh * .225 - 2; if (bt < h) g.spr(this.r.px, w / 2, (bt + h) / 2, rw, h - bt + 2, 0, lerp(255, T[0], .7), lerp(255, T[1], .7) * .862, lerp(255, T[2], .7) * .69, 255, 0, 0, k.night * .30); g.spr(rm, w / 2, sill, rw, rh, 0, lerp(255, T[0], .7), lerp(255, T[1], .7), lerp(255, T[2], .7), 255, 0, 0, k.night * .30, .5, .775);
    if (k.night > .02) { g.spr(this.r.glow, w / 2 + rw * .34, sill - rh * .17, rw * .80, rw * .70, 0, 255, 200, 110, 150 * k.night, 1); }
  }
  // ── 전체 그리기 ──
  draw(sim, al, dt, ui) {
    const g = this.g, u = this.u, R_ = this.r, w = this.w, h = this.h, T = this.time += dt; this.beatP = Math.max(0, this.beatP - dt * 3.2); g.begin();
    this.shake = Math.max(0, this.shake - dt * 1.9); this.zoom *= Math.exp(-dt * 7); this.flash = Math.max(0, this.flash - dt * 2.6); this.vign = Math.max(0, this.vign - dt * 1.4); const s2 = this.shake * this.shake * 20 * this.d * (ui.still ? .15 : 1), ox = Math.sin(T * 71) * s2, oy = Math.cos(T * 83) * s2, z = 1 + this.zoom * (ui.still ? 0 : 1);
    { const L = sim && sim.toy ? 1 : 0; this.lift += (L - this.lift) * Math.min(1, dt * 7); if (Math.abs(L - this.lift) < .002) this.lift = L; this.fy = this.fy0 - this.lift * this.liftPx; this.y0 = this.fy - (H + .55) * u; }
    this.back(sim, dt); g.px(ox + (1 - z) * w / 2, oy + (1 - z) * h * .6, z);
    this.foesDraw(sim, dt, false);
    // 찜기 뒤판
    const sb = R_.steam_back, sW = 12.0 * u, sH = 14.4 * u, sx = this.X(5), sy = this.Y(5.7); const nt = this.sk.night, tt = [255 - nt * 50, 255 - nt * 62, 255 - nt * 40]; g.spr(sb, sx, sy, sW, sH, 0, tt[0], tt[1], tt[2]);
    g.spr(R_.px, sx, this.Y(H * .5 + .02), (W + .1) * u, (H + .06) * u, 0, 44, 16, 6, 96); g.spr(R_.shadow, sx, this.Y(-.2), W * 1.5 * u, 5 * u, 0, 255, 255, 255, 120);
    this.steam(dt, sim);
    if (this.petr) { const q = this.petr; q.t += dt; if (q.t > 1.28 && !q.e) { q.e = 1; this.kick(.55); this.sound('stone', 18); this.hap(70); } } if (this.out && sim) this.leaveStep(sim, dt); if (sim) this.bodiesDraw(sim, al, dt, ui);
    { const ft = RECTS._front.top, y0 = sy - sH / 2 + sH * ft; g.spr(R_.steam_front, sx, y0 + sH * (1 - ft) / 2, sW, sH * (1 - ft), 0, tt[0], tt[1], tt[2]); }
    if (sim && !sim.toy) { this.lineDraw(sim, ui); this.holdDraw(sim, dt, ui); }
    this.shots(dt); this.foesDraw(sim, dt, true); if (this.out) this.leaveDraw(dt); this.partDraw(dt); this.textDraw(dt); g.px(); this.overlay(sim, dt); this.t.sync(); g.flush();
  }
  steam(dt, sim) { this.steamT -= dt; if (this.steamT < 0 && !this.low) { this.steamT = .16; const u = this.u; this.p({ x: this.X(rnd(.5, 9.5)), y: this.Y(rnd(0, 4)), vx: rnd(-.3, .3) * u, vy: -rnd(.9, 1.8) * u, l: rnd(2.4, 4), s: rnd(1.6, 3) * u, ds: .35, c: [255, 250, 240], k: 'steam', a: .20, r: rnd(TAU), vr: rnd(-.3, .3), back: 1 }); } for (const q of this.P) if (q.back) this.pd(q); }
  bodiesDraw(sim, al, dt, ui) {
    const g = this.g, u = this.u, R_ = this.r, B = sim.bodies, n = B.length, T = this.time, V = []; const late = sim.t / TS.HOUR; const LINE = sim.line;
    for (const b of B) g.spr(R_.shadow, this.X(b.x) + u * .10, this.Y(b.y) + b.rr * u * .22, b.rr * u * 2.75, b.rr * u * 2.6, 0, 40, 12, 4, 150);
    const M = [];
    for (let i = 0; i < n; i++) {
      const b = B[i], v = this.v(b.id); v.seen = T; V.push(v); const sp = Math.hypot(b.vx, b.vy), ex = sp > 1.2 ? al : 0, x = this.X(b.x + b.vx * ex), y = this.Y(b.y + b.vy * ex); let r = b.rr * u * 1.05;
      const dvx = b.vx - v.lx, dvy = b.vy - v.ly, dv = Math.hypot(dvx, dvy); v.lx = b.vx; v.ly = b.vy; 
      // 굳는 정도: 빨간 선을 넘은 떡은 버티는 만큼, 판이 끝나면 위에서부터 모두 굳는다
      let hg = 0; if (b.kind !== 1 && !sim.toy) hg = this.petr ? (this.petr.t > .10 + (this.petr.y - b.y) * this.petr.k ? 1 : v.hd || 0) : clamp((b.top || 0) / sim.s.grace, 0, 1) * .84; const h0 = v.hd || 0, hd = v.hd = h0 + clamp(hg - h0, -dt * 2.4, dt * (this.petr ? 5.5 : 3));
      if (this.petr && h0 < .5 && hd >= .5) { this.puff(x, y, 2, [205, 200, 194], .9, .5); this.burst(x, y, 4, [178, 174, 170], 4, { up: 1, size: .8 }); this.sound('dry', clamp((this.petr.y - b.y) / this.petr.y, 0, 1)); v.ex = ''; }
      const jg = JIG[b.kind === 1 ? 12 : b.t] * (1 - hd);
      if (dv > 2.2 && jg > .3) { v.ax = dvx / dv; v.ay = -dvy / dv; v.sv -= Math.min(3.4, dv * .19) * jg; v.wv += rnd(-1, 1) * Math.min(.8, dv * .04); if (dv > 11 && b.kind !== 1) { if (b.t === 3 || b.t === 6 || b.t === 8 || b.t === 11) this.burst(x, y + r * .7, Math.min(7, dv * .3), COL[b.t], 4, { up: 1.5, size: .55, life: .8 }); if (v.ex === 'fall') v.et = 0; this.sound('thud', b.t, dv); } if (b.kind === 1 && dv > 9) { this.burst(x, y + r, 6, [170, 176, 185], 5, { up: 2 }); this.kick(.14); this.sound('stone', dv); } }
      const st = Math.min(1 / 30, dt); for (let q = 0; q < 2; q++) { const hh = st / 2; v.sv += (-430 * v.sq - 13 * v.sv) * hh; v.sq += v.sv * hh; v.wv += (-620 * v.w3 - 12 * v.wv) * hh; v.w3 += v.wv * hh; } v.sq = clamp(v.sq, -.30, .30); v.w3 = clamp(v.w3, -.07, .07);
      let sq = v.sq * jg, ax = v.ax, ay = v.ay; if (sp > 7 && b.kind !== 1) { const q = Math.min(.15, (sp - 7) * .008); if (Math.abs(sq) < q) { sq = q; ax = b.vx / sp; ay = -b.vy / sp; } }
      const press = Math.min(.09, b.press * 1.6); v.sag += (press - v.sag) * Math.min(1, dt * 8); const br = b.kind === 1 ? 0 : Math.sin(T * 2.2 + v.ph) * .010 * (1 - hd); v.pop = Math.max(0, v.pop - dt * 3.4); r *= 1 + Math.sin(v.pop * PI) * .10; v.flash = Math.max(0, v.flash - dt * 4.2);
      // 얼굴을 스스로 바로 세운다
      let fa = -(b.a + v.fo); if (sp < 1.4 && Math.abs(b.w) < 1.2) { let d = ((-(b.a + v.fo) + PI) % TAU + TAU) % TAU - PI; const q = d * Math.min(1, dt * 4.5); v.fo += q; if (Math.abs(d) > .4 && !v.tw) { v.tw = 1; v.wv += .6; } if (Math.abs(d) < .1) v.tw = 0; }
      fa = -(b.a + v.fo) + Math.sin(T * 1.7 + v.ph) * .035 * (1 - hd);
      let m = 0; const pl = v.pl = v.pl || [], ra = b.rr * 1.05; for (let j = 0; j < n; j++) { if (j === i) continue; const o = B[j], dx = o.x - b.x, dy = o.y - b.y, rb = o.rr * 1.05, far = (ra + rb) * 1.15, d2 = dx * dx + dy * dy; if (d2 >= far * far) continue; const d = Math.sqrt(d2) || 1e-4; let pd = (d2 + ra * ra - rb * rb) / (2 * d); pd = Math.max(ra * .55, pd); const cv = (1 / rb - 1 / ra) / u; pl[m++] = dx / d; pl[m++] = -dy / d; pl[m++] = pd * u; pl[m++] = Math.abs(cv) * r < .06 ? 0 : cv; }
      if (b.y < b.rr * 1.4) { pl[m++] = 0; pl[m++] = 1; pl[m++] = Math.max(b.rr * .6, b.y) * u; pl[m++] = 0; } if (b.x < b.rr * 1.4) { pl[m++] = -1; pl[m++] = 0; pl[m++] = Math.max(b.rr * .6, b.x) * u; pl[m++] = 0; } if (b.x > W - b.rr * 1.4) { pl[m++] = 1; pl[m++] = 0; pl[m++] = Math.max(b.rr * .6, W - b.x) * u; pl[m++] = 0; }
      const Z = v.z = v.z || {}; Z.x = x; Z.y = y; Z.r = r; Z.ang = fa; Z.pn = m; Z.sq = sq + br; Z.ax = br && !sq ? 0 : ax; Z.ay = br && !sq ? 1 : ay;
      if (b.kind !== 1) this.back1(b.t, x + (v.mx || 0), y + (v.my || 0), r, fa, v.msx || 1, v.msy || 1, v, b.kind === 3 ? 'stone' : v.md || '', { wild: b.kind === 2, hat: this.skin !== 'none' && b.kind === 0, hd });
    }
    for (let i = 0; i < n; i++) {                // 팔을 먼저 모두 그린 뒤 몸통을 얹는다
      const b = B[i], v = V[i], Z = v.z, k = b.kind, sk = k === 1 ? 12 : k === 2 ? 11 : b.t, q = g.blob({ x: Z.x, y: Z.y, r: Z.r, ang: Z.ang, skin: sk - 1, planes: v.pl, pn: Z.pn, sq: Z.sq, ax: Z.ax, ay: Z.ay, st: v.sag + .02, w3: v.w3, p3: v.p3, shape: SHAPES[sk], gloss: k === 3 ? 0 : GLOSS[k === 1 ? 12 : b.t], flash: v.flash * .8, ice: k === 3 ? .15 : 0, gold: k === 2 ? .55 : (b.t === 11 ? .22 : 0), dark: k === 3 ? .55 : -v.hd });
      M.push(q); q.fa = Z.ang; q.r = Z.r; v.mx = q.cx - Z.x; v.my = q.cy - Z.y; v.msx = q.sx; v.msy = q.sy;
    }
    g.flush(); const cur = ui.aim, hx = this.X(cur), hy = this.Y(DROP_Y);
    for (let i = 0; i < n; i++) {
      const b = B[i], v = V[i], m = M[i]; v.bl -= dt; if (v.bl < 0) { v.bl = rnd(1.6, 5); v.bt = .14; } if (v.bt > 0) v.bt -= dt; if (v.et > 0) { v.et -= dt; if (v.et <= 0) v.ex = ''; }
      v.lk -= dt; if (v.lk < 0) { v.lk = rnd(.5, 2.2); const q = Math.random(); if (q < .55) { const dx = hx - m.cx, dy = hy - m.cy, d = Math.hypot(dx, dy) || 1; v.gx = dx / d; v.gy = dy / d; } else { v.gx = rnd(-1, 1); v.gy = rnd(-.6, .6); } } v.lkx = lerp(v.lkx, v.gx || 0, Math.min(1, dt * 9)); v.lky = lerp(v.lky, v.gy || 0, Math.min(1, dt * 9));
      let mood = v.ex; if (b.kind === 1 || b.kind === 3) mood = 'stone'; else if (!mood) { if (b.y + b.r * .4 > LINE - 1.1 && b.touch) mood = 'panic'; else if (b.press > .035) mood = 'squint'; else if (sim.overtime && b.t < 10) mood = 'tired'; else if (late > 5.6 && late < 6.5 && (b.id % 3 === 0)) mood = 'sleep'; }
      if (v.hd > .62) mood = 'dry'; v.md = mood; this.face(b.kind === 1 ? 12 : b.t, m.cx, m.cy, m.r, m.fa, m.sx, m.sy, v, mood, { wild: b.kind === 2, dark: b.kind === 3 ? .35 : 0, hd: v.hd, acc: this.skin !== 'none' && b.kind === 0 ? this.skin : undefined });
      if (mood === 'sleep' && Math.sin(T * 1.3 + v.ph) > .2) { const q = (T * .5 + v.ph) % 1; g.spr(R_.zzz, m.cx + m.r * (.6 + q * .4), m.cy - m.r * (.6 + q * .8), m.r * .5, m.r * .5, .2, 255, 255, 255, 255 * (1 - q)); }
    }
    if (this.V.size > n + 40) for (const [id, v] of this.V) if (T - v.seen > 2) this.V.delete(id);
  }
  lineDraw(sim, ui) {
    const g = this.g, u = this.u; let top = 0; for (const b of sim.bodies) if (b.touch) top = Math.max(top, b.y + b.r * .4); this.fill = top / sim.line; const p = clamp((this.fill - .72) / .28, 0, 1), y = this.Y(sim.line), T = this.time, bl = sim.danger > 0 ? .6 + .4 * Math.sin(T * 16) : 1; if (p <= 0.01) return;
    for (let i = 0; i < 20; i++) g.spr(this.r.dash, this.X((i + .5) * W / 20), y, .30 * u, .52 * u, PI / 2, 255, 70, 60, 255 * p * bl * .95); g.spr(this.r.lineglow, this.X(5), y, W * u, 1.1 * u, 0, 255, 50, 40, 150 * p * bl, 1);
    if (sim.danger > 0) { const q = clamp(sim.danger / sim.s.grace, 0, 1); g.spr(this.r.px, this.X(0) + W * u * (1 - q) / 2, y, W * u * (1 - q), .14 * u, 0, 255, 230, 90, 255); }
  }
  holdDraw(sim, dt, ui) {
    const g = this.g, u = this.u, R_ = this.r; if (sim.over || sim.state !== 'play') return; const c = sim.cur, wild = c === 13, t = wild ? 3 : c, r = R[t], x = clamp(ui.aim, r + .01, W - r - .01), T = this.time; this.hx = this.hx === undefined ? x : lerp(this.hx, x, Math.min(1, dt * 26)); const px = this.X(this.hx), py = this.Y(DROP_Y) - .1 * u;
    let ly = r, hit = null; for (const b of sim.bodies) { const dx = b.x - x, rs = b.rr + r; if (Math.abs(dx) < rs) { const yy = b.y + Math.sqrt(rs * rs - dx * dx); if (yy > ly) { ly = yy; hit = b; } } }
    const same = hit && hit.kind === 0 && (hit.t === t || wild); const n = Math.floor((DROP_Y - ly) / .62), re = sim.cool <= 0;
    for (let i = 1; i < n; i++) { const yy = DROP_Y - r - .1 - i * .62 - ((T * 1.4) % 1) * .62; if (yy < ly) break; g.spr(R_.dot, this.X(x), this.Y(yy), .15 * u, .15 * u, 0, 255, same ? 226 : 255, same ? 90 : 255, re ? 190 : 80); }
    if (re) g.spr(R_.ring, this.X(x), this.Y(ly), r * u * 2.3, r * u * 2.3, 0, 255, same ? 214 : 255, same ? 60 : 255, same ? 230 : 95, .4);
    if (same) { const q = 1 + Math.sin(T * 9) * .05; g.spr(R_.ring, this.X(hit.x), this.Y(hit.y), hit.rr * u * 2.75 * q, hit.rr * u * 2.75 * q, 0, 255, 214, 60, 220, .7); }
    this.hv = lerp(this.hv || 0, (x - (this.ho || x)) / Math.max(dt, .008), .2); this.ho = x; const pop = clamp(1 - sim.cool / .38, 0, 1), sc = back(pop) * (1 + Math.sin(T * 3) * .02); if (sc > .02) this.piece(t, px, py + (1 - pop) * -.6 * u, r * u * 1.05 * Math.max(.05, sc), clamp(-this.hv * .02, -.4, .4), '', { wild, sq: Math.sin(T * 6) * .015 });
    // 장갑 낀 집게 대신 김 오르는 방울
    g.spr(R_.glow, px, py, r * u * 4, r * u * 4, 0, 255, 246, 220, 60, 1);
  }
  foesDraw(sim, dt, top) {
    const g = this.g, u = this.u, R_ = this.r, T = this.time; if (!top) { if (sim) for (const f of sim.foes) { const v = this.F.get(f.id); if (!v) continue; v.tx = this.X(f.x); v.ty = this.rowY(f.row); v.hp = Math.max(0, f.hp / f.max); v.stun = f.stun; v.guard = f.guarded; v.burn = f.burnT > 0; if (v.row !== f.row) { v.row = f.row; v.hop = 0; v.ox = v.x; v.oy = v.y; } } return; }
    const L = [...this.F.values()].sort((a, b) => a.y - b.y);
    for (const v of L) {
      v.in = Math.min(1, v.in + dt * 2.2); if (v.die) { v.die += dt * 4.5; if (v.die >= 1) { this.F.delete(v.id); continue; } }
      if (v.hop < 1) { v.hop = Math.min(1, v.hop + dt * 4.2); const q = ease(v.hop); v.x = lerp(v.ox === undefined ? v.x : v.ox, v.tx, q); v.y = lerp(v.oy === undefined ? v.y : v.oy, v.ty, q) - Math.sin(q * PI) * .55 * u; if (v.hop >= 1) { v.sq = .20; v.sv = 0; this.p({ x: v.x, y: v.y + v.w * u * .8, vx: 0, vy: 0, l: .4, s: v.w * u, ds: 2.2, c: [255, 255, 255], k: 'steam', a: .5 }); } } else { v.x = lerp(v.x, v.tx, Math.min(1, dt * 7)); v.y = lerp(v.y, v.ty, Math.min(1, dt * 7)); }
      const hh = Math.min(dt, 1 / 30); v.sv += (-300 * v.sq - 11 * v.sv) * hh; v.sq += v.sv * hh; v.px *= Math.exp(-dt * 14); v.flash = Math.max(0, v.flash - dt * 7); v.hs = lerp(v.hs, v.hp, Math.min(1, dt * 6));
      const q = R_['F_' + v.type]; if (!q) continue; const bs = v.boss ? 3.0 : 2.6, S = v.w * u * (v.boss ? 2.9 : 4.1) * back(clamp(v.in, 0, 1)) * (v.die ? 1 + v.die * .5 : 1), bob = v.stun ? 0 : Math.sin(T * 3 + v.ph) * .05 * u * (v.boss ? 2.4 : 1), tl = (v.type === 'phone' || v.type === 'alarm') && !v.stun ? Math.sin(T * 34) * .06 * (Math.sin(T * 3 + v.ph) > 0 ? 1 : 0) : Math.sin(T * 2 + v.ph) * .05, a = v.die ? 255 * (1 - v.die) : 255; const beat = 1 + this.beatP * .05;
      const low = v.ty > lerp(this.y0, this.y7, .32) && !v.boss && !v.die; if (low) g.spr(R_.glow, v.x, v.y, S * 1.25, S * 1.25, 0, 255, 60, 40, 120 + 80 * Math.sin(T * 10), 1);
      g.spr(R_.shadow, v.x + .12 * u, v.y + S * .30, S * .72, S * .26, 0, 20, 10, 30, 90 * (a / 255));
      g.spr(q, v.x + v.px, v.y + bob, S * (1 + v.sq) * beat, S * (1 - v.sq) * beat, tl, v.stun ? 190 : 255, v.stun ? 225 : 255, 255, a, 0, clamp(v.flash, 0, 1) * .85, 0, .5, .5);
      if (v.guard) g.spr(R_.ring, v.x, v.y, S * 1.05, S * 1.05, 0, 120, 210, 255, 200, .6); if (v.burn && Math.random() < .4) this.p({ x: v.x + rnd(-.4, .4) * S, y: v.y + rnd(-.2, .3) * S, vx: 0, vy: -3 * u, l: .4, s: .5 * u, ds: -1.4, c: [255, 140, 40], k: 'soft', add: .9 });
      if (v.stun && !v.die) for (let i = 0; i < 3; i++) { const aa = T * 4 + i * 2.1; g.spr(R_.star5, v.x + Math.cos(aa) * S * .3, v.y - S * .38 + Math.sin(aa) * S * .07, .38 * u, .38 * u, aa, 255, 226, 90, 255); }
      if (!v.die && (v.hp < 1 || v.boss)) { const bw = v.boss ? 6.4 * u : v.w * u * 1.9, bh = v.boss ? .42 * u : .20 * u, bx = v.boss ? this.w / 2 : v.x, by = v.boss ? this.top + .30 * u : v.y - S * .36; this.bar(bx, by, bw, bh, v.hs, v.hp, v.boss ? [255, 72, 72] : v.hp > .5 ? [96, 214, 110] : v.hp > .25 ? [255, 190, 50] : [255, 80, 70]); if (v.boss && sim) { const D = TS.BOSSES[v.type]; const tx = this.t.get(D.name, ST.boss); g.spr(tx, bx, by - .02 * u, tx.pw / tx.ph * .62 * u, .62 * u); } }
    }
  }
  bar(x, y, w, h, s, v, c) { const g = this.g, p = this.r.pill, q = h * .28; const seg = (x0, w0, h0, C, A = 255) => { if (w0 < h0 * .4) return; const cap = { k: p.k, x: p.x, y: p.y, w: p.w * .3, h: p.h }, mid = { k: p.k, x: p.x + p.w * .4, y: p.y, w: p.w * .2, h: p.h }, cp2 = { k: p.k, x: p.x + p.w * .7, y: p.y, w: p.w * .3, h: p.h }; const cw = Math.min(h0 * .6, w0 / 2); g.spr(cap, x0 + cw / 2, y, cw, h0, 0, C[0], C[1], C[2], A); g.spr(mid, x0 + w0 / 2, y, w0 - cw * 2 + 1, h0, 0, C[0], C[1], C[2], A); g.spr(cp2, x0 + w0 - cw / 2, y, cw, h0, 0, C[0], C[1], C[2], A); }; seg(x - w / 2 - q, w + q * 2, h + q * 2, [48, 20, 16], 235); seg(x - w / 2, w * s, h, [255, 244, 220]); seg(x - w / 2, w * v, h, c); }
  shots(dt) {
    const g = this.g, u = this.u, R_ = this.r, S = this.S;
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; s.t += dt; const q = clamp(s.t / s.l, 0, 1);
      if (s.k === 'rainbow') { const cs = [[255, 90, 90], [255, 170, 60], [255, 236, 90], [110, 224, 120], [90, 170, 255], [190, 120, 255]], a = Math.sin(q * PI), y1 = this.top - u; for (let k = 0; k < 6; k++) { const ww = u * .62, x = s.x0 + (k - 2.5) * ww * (1 + q * .8); g.quad(R_.beam, [x - ww * .9, s.y0, x + ww * .9, s.y0, x * 1 + ww * 1.7 + (k - 2.5) * u * .6, y1, x - ww * 1.7 + (k - 2.5) * u * .6, y1], ...cs[k], 235 * a, .55); } g.spr(R_.glow, s.x0, s.y0, 7 * u * a, 7 * u * a, 0, 255, 255, 255, 220 * a, 1); if (q >= 1) S.splice(i, 1); continue; }
      if (s.k === 'suck') { const e = q * q, dx = s.x1 - s.x0, dy = s.y1 - s.y0, d = Math.hypot(dx, dy) || 1, w = Math.sin(q * PI) * s.sw, x = lerp(s.x0, s.x1, e) - dy / d * w, y = lerp(s.y0, s.y1, e) + dx / d * w, z = s.r * 2.1 * (1 - e * .75), c = s.c; g.spr(R_.glow, x, y, z * 2.2, z * 2.2, 0, 255, 220, 110, 200, 1); g.spr(R_.dot, x, y, z, z * (1 + q * .5), Math.atan2(dy, dx) + PI / 2, c[0], c[1], c[2], 255); g.spr(R_.trail, x, y, z * .8, z * 2.6, Math.atan2(dy, dx) + PI / 2, 255, 226, 130, 150, .7, 0, 0, .5, 0); if (q >= 1) { this.burst(s.x1, s.y1, 4, c, 6, { size: .7, life: .6 }); S.splice(i, 1); } continue; }
      if (s.k === 'stamp') { let f = null; for (const o of this.F.values()) if (!o.die && (!f || o.hp * o.w > f.hp * f.w)) f = o; if (f && !s.f) s.f = f; const x = s.f ? s.f.x : this.w / 2, y = s.f ? s.f.y : this.y7 + 2 * u, k = q < .55 ? ease(q / .55) : 1, S0 = lerp(9, 4.4, k) * u, a = q > .8 ? (1 - q) * 5 : 1; if (R_.i_stampmark) g.spr(R_.i_stampmark, x, y, S0, S0, -.2, 255, 255, 255, 255 * a * Math.min(1, q * 5)); if (q >= .55 && !s.b) { s.b = 1; this.kick(.45); this.ring(x, y, 3 * u, [255, 80, 70]); this.burst(x, y, 16, [220, 40, 50], 12); } if (q >= 1) S.splice(i, 1); continue; }
      const f = s.f, tx = f.x, ty = f.y, e = q, x = lerp(s.x0, tx, e) + Math.sin(q * PI) * s.sw, y = lerp(s.y0, ty, e) - Math.sin(q * PI) * u * .6, dx = x - (s.lx === undefined ? s.x0 : s.lx), dy = y - (s.ly === undefined ? s.y0 : s.ly), a = Math.atan2(dy, dx) + PI / 2; s.lx = x; s.ly = y; const z = s.s * u;
      const c = s.c || { bean: [255, 206, 70], powder: [236, 190, 110], needle: [150, 230, 90], sticky: [255, 250, 244], redbean: [190, 70, 70] }[s.k] || [255, 230, 150]; g.spr(R_.trail, x, y, z * 1.1, z * 5.5, a, c[0], c[1], c[2], 170, .5, 0, 0, .5, 0); if (s.k === 'needle') g.spr(R_.needle, x, y, z * 1.1, z * 4, a); else { g.spr(R_.glow, x, y, z * 4.4, z * 4.4, 0, c[0], c[1], c[2], 170, 1); g.spr(R_[s.k === 'bean' || s.k === 'gold' ? 'bean' : 'dot'], x, y, z * 1.5, z * 1.5, s.t * 9, c[0], c[1], c[2], 255); }
      if (s.k === 'powder' && !this.low) this.p({ x, y, vx: rnd(-2, 2) * u, vy: rnd(-2, 2) * u, l: .35, s: .5 * u, c, k: 'steam', a: .6 }); if (q >= 1) S.splice(i, 1);
    }
  }
  pd(q) { const k = q.t / q.l, a = q.a * (k < .12 ? k / .12 : 1 - (k - .12) / .88), r = this.r[q.k], s = q.s * (1 + q.ds * k); if (s > 0) this.g.spr(r, q.x, q.y, s, s * (q.flip ? Math.abs(Math.cos(q.t * 9 + q.r)) * r.ph / r.pw : r.ph / r.pw), q.r, q.c[0], q.c[1], q.c[2], a * 255, q.add); }
  partDraw(dt) {
    const P = this.P, cx = this.coinX || this.w * .8, cy = this.coinY || this.top * .6; let j = 0;
    for (let i = 0; i < P.length; i++) { const q = P[i]; q.t += dt; if (q.t >= q.l) { if (q.home) this.coinHit = 1; continue; } const d = Math.exp(-q.dr * dt); q.vx *= d; q.vy = q.vy * d + q.g * dt; if (q.home && q.t > .38) { const k = (q.t - .38) / (q.l - .38), e = k * k; q.sx = q.sx || q.x; q.sy = q.sy || q.y; q.x = lerp(q.sx, q.hx || cx, e); q.y = lerp(q.sy, q.hy || cy, e); } else { q.x += q.vx * dt; q.y += q.vy * dt; } q.r += q.vr * dt; P[j++] = q; if (!q.back) this.pd(q); }
    P.length = j;
  }
  textDraw(dt) { const T = this.T, g = this.g, u = this.u; let j = 0; for (const q of T) { q.t += dt; if (q.t >= q.l || !q.s) continue; q.x += (q.vx || 0) * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; q.vy *= Math.exp(-dt * 1.5); let qx = q.x, qy = q.y; if (q.side) { const z = this.V.get(q.id); if (z && z.z && z.z.r) { q.ax = z.z.x; q.ay = z.z.y + q.side * z.z.r; } qx += q.ax; qy += q.ay; } const r = this.t.get(q.s, q.st), k = q.t / q.l, s = (q.pop ? back(Math.min(1, q.t / .20)) : 1) * q.z * u / 46, x = clamp(qx, r.pw * s / 2 + 4, this.w - r.pw * s / 2 - 4), yy = Math.min(qy, this.fy - r.ph * s * .5); g.spr(r, x, yy, r.pw * s, r.ph * s, 0, 255, 255, 255, 255 * (k > .7 ? (1 - k) / .3 : 1)); T[j++] = q; } T.length = j; }
  overlay(sim, dt) {
    const g = this.g, w = this.w, h = this.h, u = this.u, R_ = this.r; const dv = sim && sim.danger > 0 ? .5 + .3 * Math.sin(this.time * 12) : 0, vv = Math.max(this.vign * .7, dv); if (vv > .01) { for (const [x, y, a, b] of [[0, h / 2, w * .7, h * 1.5], [w, h / 2, w * .7, h * 1.5], [w / 2, h, w * 1.6, h * .35]]) g.spr(R_.glow, x, y, a, b, 0, 255, 30, 30, 150 * vv, .55); }
    if (sim && sim.magT > 0) g.spr(R_.glow, w / 2, this.Y(H / 2), w * 1.5, H * 1.6 * u, 0, 255, 150, 220, 46 + 20 * Math.sin(this.time * 8), 1); if (sim && sim.luckT > 0) g.spr(R_.glow, w / 2, this.Y(H / 2), w * 1.5, H * 1.6 * u, 0, 255, 215, 90, 60 + 24 * Math.sin(this.time * 8), 1);
    if (this.stampFx) { const s = this.stampFx; s.t += dt; const q = s.t / .5, k = q < .35 ? ease(q / .35) : 1; if (R_.i_stamp) g.spr(R_.i_stamp, s.x, s.y - (1 - k) * 7 * u - (q > .35 ? ease((q - .35) / .65) * 4 * u : 0) - 1.2 * u, 3.6 * u, 3.6 * u, 0, 255, 255, 255, 255 * (q > .7 ? (1 - q) / .3 : 1)); if (q >= 1) this.stampFx = null; }
    if (this.big) {
      const b = this.big; b.t += dt; const q = b.t / b.l; if (q >= 1) this.big = null; else {
        const a = q > .78 ? (1 - q) / .22 : Math.min(1, b.t / .08), cx = w / 2, cy = this.Y(H * .80); g.spr(R_.px, w / 2, h / 2, w, h, 0, 30, 8, 0, 95 * a); g.spr(R_.rays, cx, cy, w * 2.3, w * 2.3, b.t * 1.1, b.c[0], b.c[1], b.c[2], 210 * a, .8); g.spr(R_.rays, cx, cy, w * 1.9, w * 1.9, -b.t * .8, 255, 255, 230, 120 * a, .8); g.spr(R_.glow, cx, cy, w * 1.4, w * 1.1, 0, 255, 230, 150, 230 * a, 1);
        const r = this.t.get(b.s, ST.jack), k = elastic(Math.min(1, b.t / .75)), W0 = w * .80 * Math.max(.05, k) * (1 + Math.sin(b.t * 22) * .012), sh = b.t < .5 ? Math.sin(b.t * 90) * (0.5 - b.t) * 16 * this.d : 0; g.spr(r, cx + sh, cy, W0, W0 * r.ph / r.pw, Math.sin(b.t * 9) * .025, 255, 255, 255, 255 * a); if (b.sub && b.t > .18) { const r2 = this.t.get(b.sub, ST.jack2), k2 = back(Math.min(1, (b.t - .18) / .22)), h2 = u * 1.35 * k2; g.spr(r2, cx, cy + W0 * r.ph / r.pw * .5 + u * .55, h2 * r2.pw / r2.ph, h2, 0, 255, 255, 255, 255 * a); }
      }
    }
    if (this.bossIn) { const b = this.bossIn; b.t += dt; const q = b.t / 1.9; if (q >= 1) this.bossIn = null; else { const a = Math.min(1, b.t / .15) * (q > .85 ? (1 - q) / .15 : 1), cy = h * .40, D = TS.BOSSES[b.type]; g.spr(R_.px, w / 2, cy, w * 1.1, 5.2 * u * a, 0, 36, 8, 14, 225 * a); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) g.spr(R_.px, ((i * .13 + this.time * .22 * s) % 1.1 - .03) * w, cy + s * 2.45 * u * a, w * .055, .34 * u, -.6, 255, 206, 50, 255 * a); const x0 = w * .24, ic = R_['F_' + b.type]; if (ic) g.spr(ic, lerp(-w * .3, x0, back(Math.min(1, b.t / .35))), cy - .1 * u, 5.6 * u, 5.6 * u, Math.sin(this.time * 9) * .04, 255, 255, 255, 255 * a); const n = this.t.get(D.name, ST.boss), k = back(clamp((b.t - .12) / .3, 0, 1)), wm = w * .56, hh = Math.min(1.5 * u, wm * n.ph / n.pw); g.spr(n, lerp(w * 1.5, w * .67, k), cy - .55 * u, hh * n.pw / n.ph, hh, 0, 255, 255, 255, 255 * a); const m = this.t.get('“' + D.say + '”', ST.tag), hm = Math.min(.92 * u, wm * m.ph / m.pw); g.spr(m, lerp(w * 1.5, w * .67, k), cy + .95 * u, hm * m.pw / m.ph, hm, 0, 255, 240, 200, 255 * a); } }
    if (this.heroFx) { const b = this.heroFx; b.t += dt; const q = b.t / 1.15; if (q >= 1) this.heroFx = null; else { const a = Math.min(1, b.t / .1) * (q > .8 ? (1 - q) / .2 : 1), Hh = TS.HEROES[b.id], cy = h * .46; g.spr(R_.px, w / 2, cy, w * 1.2, 4.6 * u * a, -.07, 255, 205, 60, 235 * a); g.spr(R_.px, w / 2, cy, w * 1.2, 4.0 * u * a, -.07, 214, 48, 46, 245 * a); const r = 2.2 * u, x = lerp(-r, w * .23, back(Math.min(1, b.t / .28))); g.flush(); if (a > .3) this.piece(Hh.tier, x, cy - .1 * u, r, -.08, 'yell'); const n = this.t.get(Hh.skill + '!', ST.boss), hh = Math.min(1.55 * u, w * .56 * n.ph / n.pw); g.spr(n, lerp(w * 1.4, w * .66, back(clamp((b.t - .08) / .26, 0, 1))), cy, hh * n.pw / n.ph, hh, -.07, 255, 255, 255, 255 * a); } }
    if (this.flash > .01) g.spr(R_.px, w / 2, h / 2, w, h, 0, this.flashC[0], this.flashC[1], this.flashC[2], 200 * Math.min(1, this.flash), .3);
  }
}
root.Stage = Stage; root.STAGE = { FACE, ACC, COL, GLOSS, skyAt };
})(self);
