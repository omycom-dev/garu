// 굳기 전에 퇴근 — 얼굴 조각·빛·가루처럼 코드로 그리는 작은 그림과 글자
(function (root) {
'use strict';
// 오래된 아이폰(iOS 15)에는 둥근 네모 그리기가 없다
if (root.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(Array.isArray(r) ? r[0] : r || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this; };
const INK = '#3a1d16';                                                      // 멘탈가루 채널의 눈·입 선 색
function sheet(size) { const c = document.createElement('canvas'); c.width = c.height = size; return { c, x: c.getContext('2d'), px: 2, py: 2, row: 0, size, R: {} }; }
function cell(s, name, w, h, draw, k) {
  if (s.px + w + 2 > s.size) { s.px = 2; s.py += s.row + 4; s.row = 0; } const x = s.x; x.save(); x.beginPath(); x.rect(s.px, s.py, w, h); x.clip(); x.translate(s.px + w / 2, s.py + h / 2); draw(x, w, h); x.restore();
  s.R[name] = { k, x: s.px / s.size, y: s.py / s.size, w: w / s.size, h: h / s.size, pw: w, ph: h }; s.px += w + 4; s.row = Math.max(s.row, h); return s.R[name];
}
const ell = (x, a, b, rx, ry, r = 0) => { x.beginPath(); x.ellipse(a, b, Math.abs(rx), Math.abs(ry), r, 0, 7); };
function buildSprites() {
  const s = sheet(2048), K = 1, C = 128;
  // ── 눈: 멘탈가루 배우들의 유리알 눈(창문이 비친다). 반지름 60 = 눈 하나 ──
  const bead = (x, sp) => {
    let g = x.createRadialGradient(0, 0, 44, 0, 0, 61); g.addColorStop(0, '#1b1412'); g.addColorStop(.52, '#2b211c'); g.addColorStop(.80, '#5d5040'); g.addColorStop(1, 'rgba(104,90,68,.0)'); x.fillStyle = g; ell(x, 0, 0, 56, 61); x.fill();
    g = x.createLinearGradient(0, -52, 0, 52); g.addColorStop(0, '#3a3a40'); g.addColorStop(.50, '#2a282b'); g.addColorStop(.60, '#1d1512'); g.addColorStop(1, '#33221a'); x.fillStyle = g; ell(x, 0, 0, 49.5, 54); x.fill(); x.save(); ell(x, 0, 0, 49.5, 54); x.clip();
    const P = (u, v) => { const L = [-.80 - .10 * Math.sin(v * Math.PI) + .38 * (1 - v), -.10 - .70 * (1 - v)], R = [.02 - .26 * v, -.56 + .50 * v]; return [(L[0] + (R[0] - L[0]) * u) * 50, (L[1] + (R[1] - L[1]) * u) * 54]; };                     // 창문 여섯 칸
    x.fillStyle = 'rgba(236,240,246,.96)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const u0 = i / 3 + .035, u1 = (i + 1) / 3 - .035, v0 = j / 2 + .045, v1 = (j + 1) / 2 - .045; x.beginPath(); for (let k = 0; k <= 6; k++) x[k ? 'lineTo' : 'moveTo'](...P(u0, v0 + (v1 - v0) * k / 6)); for (let k = 0; k <= 6; k++) x.lineTo(...P(u1, v1 + (v0 - v1) * k / 6)); x.closePath(); x.fill(); }
    x.fillStyle = 'rgba(232,236,242,.92)'; x.beginPath(); x.moveTo(17, -27); x.lineTo(26, -28); x.lineTo(29, -18); x.lineTo(20, -16); x.closePath(); x.fill();
    g = x.createRadialGradient(4, 62, 4, 4, 62, 44); g.addColorStop(0, 'rgba(196,128,78,.62)'); g.addColorStop(1, 'rgba(196,128,78,0)'); x.fillStyle = g; x.fillRect(-60, 0, 120, 60); if (sp) { x.fillStyle = 'rgba(255,255,255,.95)'; ell(x, 20, 26, 8, 6, .5); x.fill(); ell(x, 4, 36, 4, 3); x.fill(); } x.restore(); };
  const lash = (x, up, w = 11, r = 40) => { x.strokeStyle = INK; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); if (up) x.arc(0, 22, r, Math.PI * 1.14, Math.PI * 1.86); else x.arc(0, -26, r, Math.PI * .16, Math.PI * .84); x.stroke(); };
  cell(s, 'e_dot', C, C, x => bead(x), K); cell(s, 'e_spark', C, C, x => bead(x, 1), K);
  cell(s, 'e_happy', C, C, x => lash(x, true), K); cell(s, 'e_sleep', C, C, x => lash(x, false), K);
  cell(s, 'e_closed', C, C, x => { lash(x, false, 11); x.lineWidth = 6; for (const a of [-1, 0, 1]) { x.beginPath(); x.moveTo(a * 25, 11 + (a ? -5 : 4)); x.lineTo(a * 34, 26 + (a ? -5 : 3)); x.stroke(); } }, K);
  cell(s, 'e_squintL', C, C, x => { x.strokeStyle = INK; x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-28, -28); x.lineTo(26, 0); x.lineTo(-28, 28); x.stroke(); }, K);
  cell(s, 'e_squintR', C, C, x => { x.strokeStyle = INK; x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(28, -28); x.lineTo(-26, 0); x.lineTo(28, 28); x.stroke(); }, K);
  cell(s, 'e_star', C, C, x => { const g = x.createLinearGradient(0, -46, 0, 46); g.addColorStop(0, '#fff6b8'); g.addColorStop(1, '#ff9d00'); x.fillStyle = g; x.strokeStyle = '#7a3a00'; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 46, a = -Math.PI / 2 + i * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r + 3); } x.closePath(); x.stroke(); x.fill(); }, K);
  cell(s, 'e_swirl', C, C, x => { x.strokeStyle = INK; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 13, r = 3 + i * .62; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }, K);
  // ── 입: 채널과 같은 붉은 갈색 ──
  const st = (x, w) => { x.strokeStyle = '#6b3128'; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); };
  const cres = (x, w, a, b) => { const g = x.createLinearGradient(0, a * .3, 0, b * .62); g.addColorStop(0, '#4c1c14'); g.addColorStop(.6, '#6b3128'); g.addColorStop(1, '#9a5f55'); x.fillStyle = g; x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(0, a, w, 0); x.quadraticCurveTo(w * .98, b * .16, w * .86, b * .22); x.quadraticCurveTo(0, b, -w * .86, b * .22); x.quadraticCurveTo(-w * .98, b * .16, -w, 0); x.fill(); };
  cell(s, 'm_smile', C, 96, x => { x.translate(0, -12); cres(x, 44, 26, 50); }, K);
  cell(s, 'm_flat', C, 96, x => { const g = x.createLinearGradient(0, -6, 0, 7); g.addColorStop(0, '#4c1c14'); g.addColorStop(1, '#93594e'); x.fillStyle = g; ell(x, 0, 0, 34, 6.5); x.fill(); }, K);
  cell(s, 'm_lens', C, 96, x => { const g = x.createLinearGradient(0, -9, 0, 11); g.addColorStop(0, '#4a1a15'); g.addColorStop(1, '#8a4038'); x.fillStyle = g; x.beginPath(); x.moveTo(-50, 0); x.quadraticCurveTo(0, -19, 50, 0); x.quadraticCurveTo(0, 21, -50, 0); x.fill(); }, K);
  cell(s, 'm_frown', C, 96, x => { x.translate(0, 14); x.scale(1, -1); cres(x, 36, 24, 44); }, K);
  cell(s, 'm_wavy', C, 96, x => { st(x, 10); for (let i = 0; i <= 24; i++) { const a = i / 24; x[i ? 'lineTo' : 'moveTo'](-34 + a * 68, Math.sin(a * Math.PI * 4) * 8); } x.stroke(); }, K);
  const mo = (x, w, h) => { const D = () => { x.beginPath(); x.moveTo(-w, -h * .62); x.quadraticCurveTo(0, -h * .50, w, -h * .62); x.quadraticCurveTo(w * 1.02, h * .30, w * .42, h * .84); x.quadraticCurveTo(0, h * 1.08, -w * .42, h * .84); x.quadraticCurveTo(-w * 1.02, h * .30, -w, -h * .62); x.closePath(); }; x.lineJoin = 'round'; x.strokeStyle = 'rgba(150,74,62,.85)'; x.lineWidth = 6; D(); x.stroke(); const g = x.createLinearGradient(0, -h * .6, 0, h); g.addColorStop(0, '#3c0d0d'); g.addColorStop(1, '#7c211f'); x.fillStyle = g; D(); x.fill(); x.save(); D(); x.clip(); const t = x.createLinearGradient(0, h * .2, 0, h); t.addColorStop(0, '#f09a8c'); t.addColorStop(1, '#cf6256'); x.fillStyle = t; ell(x, 0, h * .84, w * .60, h * .52); x.fill(); x.restore(); };
  cell(s, 'm_open', C, 96, x => mo(x, 36, 32), K); cell(s, 'm_big', C, 128, x => mo(x, 47, 46), K);
  const oo = (x, a, b) => { x.fillStyle = 'rgba(150,74,62,.85)'; ell(x, 0, 0, a + 4, b + 4); x.fill(); const g = x.createLinearGradient(0, -b, 0, b); g.addColorStop(0, '#3c0d0d'); g.addColorStop(1, '#7c211f'); x.fillStyle = g; ell(x, 0, 0, a, b); x.fill(); x.save(); x.clip(); x.fillStyle = '#d9776a'; ell(x, 0, b * .78, a * .74, b * .55); x.fill(); x.restore(); };
  cell(s, 'm_o', C, 96, x => oo(x, 18, 21), K); cell(s, 'm_yell', C, 128, x => oo(x, 42, 48), K);
  cell(s, 'm_grit', C, 96, x => { x.fillStyle = '#fffaf2'; x.strokeStyle = '#6b3128'; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); x.roundRect(-36, -15, 72, 30, 10); x.fill(); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(-34, 0); x.lineTo(34, 0); for (const a of [-18, 0, 18]) { x.moveTo(a, -13); x.lineTo(a, 13); } x.stroke(); }, K);
  cell(s, 'm_grin', C, 96, x => { x.fillStyle = '#fffaf2'; x.strokeStyle = '#6b3128'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-40, -14); x.quadraticCurveTo(0, -6, 40, -14); x.quadraticCurveTo(36, 24, 0, 25); x.quadraticCurveTo(-36, 24, -40, -14); x.fill(); x.stroke(); }, K);
  // ── 볼·눈썹·땀·주름 ──
  cell(s, 'cheek', C, 96, x => { const g = x.createRadialGradient(0, 0, 2, 0, 0, 46); g.addColorStop(0, 'rgba(236,98,76,.62)'); g.addColorStop(.45, 'rgba(236,98,76,.40)'); g.addColorStop(.75, 'rgba(236,98,76,.14)'); g.addColorStop(1, 'rgba(236,98,76,0)'); x.fillStyle = g; x.scale(1.12, .98); ell(x, 0, 0, 46, 46); x.fill(); }, K);
  cell(s, 'brow', C, 64, x => { x.fillStyle = INK; x.beginPath(); x.roundRect(-40, -9, 80, 18, 9); x.fill(); }, K);
  cell(s, 'bag', C, 64, x => { st(x, 7); x.globalAlpha = .55; x.arc(0, -26, 34, .25 * Math.PI, .75 * Math.PI); x.stroke(); }, K);
  cell(s, 'sweat', 64, 96, x => { const g = x.createLinearGradient(0, -34, 0, 34); g.addColorStop(0, '#d9f4ff'); g.addColorStop(1, '#5cc3ff'); x.fillStyle = g; x.strokeStyle = '#2a7fb8'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -36); x.bezierCurveTo(8, -12, 20, 2, 20, 16); x.arc(0, 16, 20, 0, Math.PI); x.bezierCurveTo(-20, 2, -8, -12, 0, -36); x.fill(); x.stroke(); x.fillStyle = '#fff'; ell(x, -7, 14, 5, 8, .2); x.fill(); }, K);
  cell(s, 'vein', C, C, x => { x.strokeStyle = '#ff2d2d'; x.lineWidth = 13; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + .3); x.beginPath(); x.moveTo(12, 44); x.quadraticCurveTo(14, 14, 44, 12); x.stroke(); x.restore(); } }, K);
  cell(s, 'zzz', C, C, x => { x.font = '700 70px "Bagel Fat One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#4b3a8c'; x.strokeText('Z', 0, 4); x.fillStyle = '#e9e2ff'; x.fillText('Z', 0, 4); }, K);
  // ── 빛과 입자 ──
  const rad = (name, S, stops) => cell(s, name, S, S, x => { const g = x.createRadialGradient(0, 0, 0, 0, 0, S / 2 - 1); for (const [p, c] of stops) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S); }, K);
  rad('glow', 256, [[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,255,255,.62)'], [.45, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
  rad('soft', 128, [[0, 'rgba(255,255,255,1)'], [.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); rad('shadow', 256, [[0, 'rgba(0,0,0,.9)'], [.55, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
  cell(s, 'dot', 64, 64, x => { x.fillStyle = '#fff'; ell(x, 0, 0, 28, 28); x.fill(); }, K); cell(s, 'px', 16, 16, x => { x.fillStyle = '#fff'; x.fillRect(-8, -8, 16, 16); }, K);
  cell(s, 'crumb', 64, 64, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-20, -12); x.lineTo(4, -24); x.lineTo(24, -4); x.lineTo(14, 20); x.lineTo(-14, 22); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(24, -4); x.lineTo(14, 20); x.lineTo(-14, 22); x.lineTo(2, 2); x.fill(); }, K);
  cell(s, 'ring', 256, 256, x => { const g = x.createRadialGradient(0, 0, 84, 0, 0, 126); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.62, 'rgba(255,255,255,.95)'); g.addColorStop(.8, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); }, K);
  cell(s, 'star4', 128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -62); x.quadraticCurveTo(6, -6, 62, 0); x.quadraticCurveTo(6, 6, 0, 62); x.quadraticCurveTo(-6, 6, -62, 0); x.quadraticCurveTo(-6, -6, 0, -62); x.fill(); }, K);
  cell(s, 'star5', 128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 25 : 56, a = -Math.PI / 2 + i * Math.PI / 5; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }, K);
  cell(s, 'rays', 512, 512, x => { for (let i = 0; i < 16; i++) { x.save(); x.rotate(i / 16 * Math.PI * 2); const g = x.createLinearGradient(0, 0, 0, -250); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-24 - (i % 2) * 12, -254); x.lineTo(24 + (i % 2) * 12, -254); x.fill(); x.restore(); } }, K);
  cell(s, 'beam', 128, 32, (x, w, h) => { const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); }, K);
  cell(s, 'trail', 32, 128, (x, w, h) => { const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-w / 2 + 2, -h / 2, w - 4, h); }, K);
  cell(s, 'steam', 256, 256, x => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 62, S = 58 - i * .7; const g = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, S); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); } }, K);
  cell(s, 'bean', 64, 64, x => { const g = x.createRadialGradient(-8, -10, 2, 0, 0, 26); g.addColorStop(0, '#fff7c9'); g.addColorStop(.5, '#ffd34d'); g.addColorStop(1, '#d9921a'); x.fillStyle = g; ell(x, 0, 0, 21, 25, .5); x.fill(); x.strokeStyle = 'rgba(120,60,0,.7)'; x.lineWidth = 3; x.stroke(); }, K);
  cell(s, 'needle', 32, 128, x => { const g = x.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#c9ff8a'); g.addColorStop(1, '#2f8f3a'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -62); x.lineTo(7, 40); x.lineTo(0, 62); x.lineTo(-7, 40); x.fill(); }, K);
  cell(s, 'snow', 96, 96, x => { x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -40); x.moveTo(0, -24); x.lineTo(-11, -34); x.moveTo(0, -24); x.lineTo(11, -34); x.stroke(); x.restore(); } }, K);
  cell(s, 'conf', 32, 48, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6); }, K);
  cell(s, 'dash', 32, 64, x => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-7, -24, 14, 48, 7); x.fill(); }, K);
  cell(s, 'pill', 128, 64, x => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-60, -28, 120, 56, 28); x.fill(); }, K);
  cell(s, 'arrow', 128, 128, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -56); x.lineTo(50, 2); x.lineTo(22, 2); x.lineTo(22, 52); x.lineTo(-22, 52); x.lineTo(-22, 2); x.lineTo(-50, 2); x.closePath(); x.fill(); }, K);
  cell(s, 'lineglow', 256, 32, (x, w, h) => { const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); x.globalCompositeOperation = 'destination-in'; const q = x.createLinearGradient(-w / 2, 0, w / 2, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.12, '#000'); q.addColorStop(.88, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(-w / 2, -h / 2, w, h); }, K);
  return s;
}
// ── 글자: 처음 쓸 때 한 번만 그려 둔다 ──
class TextAtlas {
  constructor(gfx, slot, size = 2048) { this.g = gfx; this.slot = slot; this.S = size; this.c = document.createElement('canvas'); this.c.width = this.c.height = size; this.x = this.c.getContext('2d', { willReadFrequently: false }); this.reset(); }
  reset() { this.m = new Map(); this.px = 2; this.py = 2; this.row = 0; this.x.clearRect(0, 0, this.S, this.S); this.dirty = true; }
  get(txt, st) {
    const key = st.id + txt; let r = this.m.get(key); if (r) return r; const x = this.x, f = st.font || '"Bagel Fat One"', sz = st.size; x.font = `${st.w || 400} ${sz}px ${f}, "Jua", sans-serif`;
    const pad = (st.o || 0) + 6, w = Math.ceil(x.measureText(txt).width) + pad * 2, h = Math.ceil(sz * 1.22) + pad * 2;
    if (this.px + w + 2 > this.S) { this.px = 2; this.py += this.row + 3; this.row = 0; } if (this.py + h + 2 > this.S) { this.reset(); return this.get(txt, st); }
    x.save(); x.translate(this.px + w / 2, this.py + h / 2 + sz * .04); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (st.o) { if (st.o2) { x.lineWidth = st.o * 2 + 8; x.strokeStyle = st.o2; x.strokeText(txt, 0, 3); } x.lineWidth = st.o * 2; x.strokeStyle = st.oc; x.strokeText(txt, 0, 2); x.strokeText(txt, 0, 0); }
    if (Array.isArray(st.c)) { const g = x.createLinearGradient(0, -sz * .5, 0, sz * .5); st.c.forEach((c, i) => g.addColorStop(i / (st.c.length - 1), c)); x.fillStyle = g; } else x.fillStyle = st.c; x.fillText(txt, 0, 0); x.restore();
    r = { k: this.slot, x: this.px / this.S, y: this.py / this.S, w: w / this.S, h: h / this.S, pw: w, ph: h, sz }; this.m.set(key, r); this.px += w + 3; this.row = Math.max(this.row, h); this.dirty = true; return r;
  }
  sync() { if (this.dirty) { this.dirty = false; this.g.texture(this.slot, this.c, false); } }
}
const TS_ = {
  dmg: { id: 'd', size: 44, c: ['#ffffff', '#ffe9c2'], o: 5, oc: '#5a2a18' }, crit: { id: 'c', size: 60, c: ['#fff36b', '#ff7a00'], o: 7, oc: '#6b1200' }, burn: { id: 'b', size: 36, c: '#ffb05c', o: 5, oc: '#6b1200' },
  combo: { id: 'k', size: 76, c: ['#fff8d6', '#ffb400'], o: 9, oc: '#7a2600', o2: '#ffffff' }, jack: { id: 'j', size: 200, c: ['#fffbd1', '#ffd21f', '#ff7a00'], o: 18, oc: '#8c1200', o2: '#ffffff' }, jack2: { id: 'q', size: 84, c: ['#ffffff', '#ffe48a'], o: 10, oc: '#8c1200' },
  rank: { id: 'r', size: 64, c: ['#ffffff', '#ffe9b8'], o: 9, oc: '#4a1d10' }, pts: { id: 'p', size: 40, c: '#ffffff', o: 5, oc: '#3a1a10' }, say: { id: 's', size: 38, c: '#3a1a10', o: 0, font: '"Jua"' }, warn: { id: 'w', size: 120, c: ['#ffffff', '#ffb3a8'], o: 14, oc: '#c0121f', o2: '#ffffff' },
  boss: { id: 'z', size: 72, c: ['#ffffff', '#ffd9d0'], o: 10, oc: '#5a0d16' }, cool: { id: 'o', size: 60, c: ['#e8fbff', '#7fd4ff'], o: 8, oc: '#0d3a66' }, nep: { id: 'n', size: 84, c: ['#ffd84a', '#ff9a1f', '#f2641c'], o: 11, oc: '#3b1c10' }, talk: { id: 'v', size: 60, c: '#fffaf0', o: 9, oc: '#3b1c10', font: '"Jua"' }, tim: { id: 'g', size: 60, c: '#d3f2a8', o: 9, oc: '#3b1c10', font: '"Jua"' }, tag: { id: 't', size: 34, c: '#ffffff', o: 0, font: '"Jua"' },
};
root.ART2D = { buildSprites, TextAtlas, STYLES: TS_ };
})(self);
