// 굳기 전에 퇴근 — 회사 성장: 주가, 직원, 투자, 출근 도장, 오늘 업무, 사원증, 저장
(function (root) {
'use strict';
const KEY = 'tteoksang-v1', DAY = 864e5;
const GRADES = [[0, '동네 방앗간'], [2000, '떡볶이 포차'], [5000, '소문난 떡집'], [12000, '떡 프랜차이즈'], [30000, '코스닥 상장사'], [70000, '코스피 상장사'], [160000, '떡 대기업'], [380000, '나스닥 상장사'], [900000, '시가총액 1위']];
const HERO_IDS = Object.keys(TS.HEROES);
const HERO_GET = { garu: ['start'], chal: ['grade', 1], song: ['gem', 180], gae: ['grade', 2], heuk: ['gem', 320], muji: ['grade', 4], baek: ['gem', 480], gold: ['pass', 0] };
const INVEST = {
  atk:  { name: '업무 능력', icon: 'p_big',    txt: '전 직원 공격력', per: 5, unit: '%', max: 60, base: 90, k: 1.135, set: (s, l) => { s.dmg = (s.dmg || 0) + l * .05; } },
  luck: { name: '떡상 기운', icon: 'p_luck',   txt: '떡상 확률', per: .15, unit: '%p', max: 30, base: 160, k: 1.17, set: (s, l) => { s.luck = (s.luck || 0) + l * .0015; } },
  coin: { name: '복지 예산', icon: 'p_money',  txt: '콩 획득', per: 4, unit: '%', max: 40, base: 120, k: 1.14, set: (s, l) => { s.coin = (s.coin || 0) + l * .04; } },
  wide: { name: '찜기 확장', icon: 'p_wide',   txt: '넘침 선 높이', per: 6, unit: 'cm', max: 10, base: 400, k: 1.5, set: (s, l) => { s.line = (s.line || 0) + l * .06; } },
  desk: { name: '도장 지급', icon: 'i_stamp',  txt: '시작할 때 승진 도장', per: 1, unit: '개', max: 3, base: 900, k: 3.2, set: () => {} },
};
const QUESTS = { merge: ['떡 합치기', 160, 'i_book'], win: ['칼퇴하기', 1, 'i_trophy'], jack: ['떡상 터뜨리기', 6, 'p_luck'], kill: ['업무 처리하기', 90, 'p_shout'], boss: ['보스 물리치기', 2, 'p_crit'], run: ['출근하기', 3, 'i_id'], dae: ['대리 이상 만들기', 25, 'p_boost'], share: ['도전장·떡 보내기', 1, 'i_gift'], nep: ['가루 눌러서 넵! 듣기', 30, 'i_id'] };
const ATT = [['bean', 300], ['gem', 20], ['stamp', 2], ['bean', 700], ['gem', 40], ['chest', 1], ['gem', 120]];
const SKINS = { none: { name: '기본 소품', txt: '직급마다 다른 소품' }, santa: { name: '산타 모자', txt: '전 직원이 산타 모자를 써요', won: 2900 }, gat: { name: '선비 갓', txt: '품위 있는 떡집의 상징', gem: 260 }, night: { name: '수면 모자', txt: '재택근무 분위기', gem: 180 }, crown: { name: '전원 왕관', txt: '오늘은 모두가 회장님', pass: 1 } };
const PASS = []; for (let i = 1; i <= 20; i++) PASS.push({ f: i % 5 === 0 ? ['gem', 30] : i % 3 === 0 ? ['stamp', 1] : ['bean', 150 + i * 30], p: i === 1 ? ['hero', 'gold'] : i === 20 ? ['skin', 'crown'] : i % 4 === 0 ? ['gem', 60] : i % 3 === 0 ? ['chest', 1] : i % 2 ? ['bean', 500 + i * 60] : ['stamp', 2] });
const M = { GRADES, HERO_IDS, HERO_GET, INVEST, QUESTS, ATT, SKINS, PASS };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
M.today = today; M.dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
const fresh = () => ({ v: 1, name: '', price: 1000, hist: [], best: 0, runs: 0, wins: 0, streak: 0, bean: 200, gem: 60, heroes: { garu: { l: 1, f: 0 } }, hero: 'garu', inv: { atk: 0, luck: 0, coin: 0, wide: 0, desk: 0 }, stamp: 2, chest: 1, skins: ['none'], skin: 'none', noads: 0, premium: 0, pass: 0, pf: 0, pp: 0, att: { d: 0, n: 0 }, q: { d: 0, l: [], p: {}, c: [] }, daily: { d: 0, best: 0, n: 0 }, free: { d: 0, chest: 0, gift: 0 }, seen: Date.now(), lim: { m: 0, won: 0, max: 70000 }, set: { snd: 1, mus: 1, vib: 1, shake: 1, low: 0 }, tut: 0, max: 1, first: 0, gifts: [], pity: 0, at: 0, ep: 0, codes: [], nep: { d: 0, n: 0, t: 0 }, guest: 0, rec: '' });
let S = fresh();
M.get = () => S;
M.load = function () { try { const j = localStorage.getItem(KEY); if (j) S = merge(fresh(), JSON.parse(j)); } catch (e) { } roll(); return S; };
function merge(a, b) { for (const k in b) if (b[k] !== null && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; return a; }
M.save = function () { S.at = Date.now(); S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
M.wipe = function () { S = fresh(); roll(); M.save(); };
function roll() {                                                            // 날짜가 바뀌면 새 업무
  const d = today(); if (S.q.d !== d) { const r = TS.rng(d * 7919), ids = Object.keys(QUESTS), l = []; while (l.length < 3) { const k = ids[(r() * ids.length) | 0]; if (!l.includes(k)) l.push(k); } S.q = { d, l, p: {}, c: [] }; }
  if (S.free.d !== d) S.free = { d, chest: 0, gift: 0 }; if (S.daily.d !== d) S.daily = { d, best: 0, n: 0 }; const m = Math.floor(d / 100); if (S.lim.m !== m) { S.lim.m = m; S.lim.won = 0; }
} M.roll = roll;
M.grade = p => { p = p === undefined ? S.price : p; let i = 0; while (i < GRADES.length - 1 && p >= GRADES[i + 1][0]) i++; return i; };
M.rule = (off = 0) => TS.DAILY[(M.dayNum() + off) % TS.DAILY.length]; M.dailySeed = () => (today() * 2654435761) >>> 0;
M.dividend = function () { const mn = Math.min(480, (Date.now() - S.seen) / 6e4); if (mn < 10 || S.runs < 1) return null; const g = M.grade(); return { min: Math.floor(mn), bean: Math.max(1, Math.round(mn / 60 * (45 + g * 38) * (1 + S.inv.coin * .04))) }; };
M.boost = function () { const s = { foeHp: 0 }; for (const k in INVEST) INVEST[k].set(s, S.inv[k]); const g = M.grade(), h = S.heroes[S.hero]; s.foeHp = 1 + g * .24 + Math.max(0, g - 4) * .16; s.dmg = (s.dmg || 0) + ((h && h.l) || 1) * .02 - .02; return s; };
M.stamps = () => 1 + S.inv.desk; M.cost = (k) => { const I = INVEST[k]; return Math.round(I.base * Math.pow(I.k, S.inv[k]) / 10) * 10; };
M.invest = function (k) { const I = INVEST[k], c = M.cost(k); if (S.inv[k] >= I.max || S.bean < c) return false; S.bean -= c; S.inv[k]++; M.save(); return true; };
M.give = function (r, mul = 1) { const [k, n] = r; if (k === 'bean') S.bean += n * mul; else if (k === 'gem') S.gem += n * mul; else if (k === 'stamp') S.stamp += n * mul; else if (k === 'chest') S.chest += n; else if (k === 'hero') { if (!S.heroes[n]) S.heroes[n] = { l: 1, f: 0 }; else S.heroes[n].f += 30; } else if (k === 'skin') { if (!S.skins.includes(n)) S.skins.push(n); } M.save(); };
const RN = { bean: ['i_bean', '콩'], gem: ['i_gem', '금콩'], stamp: ['i_stamp', '승진 도장'], chest: ['i_chest', '간식상자'] };
M.rname = r => r[0] === 'hero' ? ['p_gold', TS.HEROES[r[1]].name] : r[0] === 'skin' ? ['a_crown', SKINS[r[1]].name] : [RN[r[0]][0], RN[r[0]][1] + ' ' + r[1].toLocaleString()];
M.quest = function (k, n = 1) { roll(); if (!S.q.l.includes(k)) return; S.q.p[k] = Math.min(QUESTS[k][1], (S.q.p[k] || 0) + n); };
M.qdone = () => S.q.l.filter(k => (S.q.p[k] || 0) >= QUESTS[k][1] && !S.q.c.includes(k)).length;
M.qclaim = function (k) { if (S.q.c.includes(k) || (S.q.p[k] || 0) < QUESTS[k][1]) return null; S.q.c.push(k); S.pass += 40; const r = S.q.c.length === 3 ? ['gem', 35] : ['bean', 220 + M.grade() * 80]; M.give(r); return r; };
M.attReady = () => S.att.d !== today(); M.attend = function () { if (!M.attReady()) return null; const i = S.att.n % 7, r = ATT[i]; S.att.d = today(); S.att.n++; S.pass += 20; if (S.premium) S.gem += 20; M.give(r); return r; };
M.plv = () => Math.min(PASS.length, Math.floor(S.pass / 60));
M.passReady = () => { const l = M.plv(); return (l > S.pf ? 1 : 0) + (S.premium && l > S.pp ? 1 : 0); };
// 간식상자: 공짜 재화로만 열고 확률은 화면에 그대로 적는다. 10번 안에 새 직원 조각을 꼭 준다.
M.CHEST = [['콩 200~500', 46], ['승진 도장 1개', 22], ['직원 조각 6~12개', 24], ['금콩 15~30', 7], ['직원 조각 40개', 1]];
M.openChest = function () {
  if (S.chest < 1) return null; S.chest--; S.pity++; let k = Math.random() * 100, i = 0; while (k >= M.CHEST[i][1]) { k -= M.CHEST[i][1]; i++; } if (S.pity >= 10 && i !== 2 && i !== 4) i = 2; let r;
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); if (i === 0) r = ['bean', ri(200, 500)]; else if (i === 1) r = ['stamp', 1]; else if (i === 3) r = ['gem', ri(15, 30)]; else { S.pity = 0; const id = HERO_IDS.filter(h => h !== 'gold')[ri(0, HERO_IDS.length - 2)], n = i === 4 ? 40 : ri(6, 12); r = ['frag', id, n]; if (!S.heroes[id]) S.heroes[id] = { l: 0, f: 0 }; S.heroes[id].f += n; if (S.heroes[id].l === 0 && S.heroes[id].f >= 30) { S.heroes[id].f -= 30; S.heroes[id].l = 1; r.push(1); } M.save(); return r; }
  M.give(r); return r;
};
M.hlv = id => (S.heroes[id] && S.heroes[id].l) || 0; M.hneed = id => { const l = M.hlv(id); return l ? [8 + l * 6, 150 * l * l + 200] : [30, 0]; };
M.hup = function (id) { const h = S.heroes[id]; if (!h || !h.l || h.l >= 10) return false; const [f, b] = M.hneed(id); if (h.f < f || S.bean < b) return false; h.f -= f; S.bean -= b; h.l++; M.save(); return true; };
M.hbuy = function (id) { const g = HERO_GET[id]; if (g[0] !== 'gem' || S.gem < g[1]) return false; S.gem -= g[1]; const h = S.heroes[id] || (S.heroes[id] = { l: 0, f: 0 }); h.l = Math.max(1, h.l); M.save(); return true; };
M.checkHero = function () { const g = M.grade(), n = []; for (const id of HERO_IDS) { const q = HERO_GET[id]; if (q[0] === 'grade' && g >= q[1] && !M.hlv(id)) { const h = S.heroes[id] || (S.heroes[id] = { l: 0, f: 0 }); h.l = 1; n.push(id); } } return n; };
// 한 판이 끝나면: 점수 → 주가 봉 하나
// ── 오늘의 출근 사내 순위: 직원 점수는 자동 플레이로 잰 초보·보통·고수 점수(규칙별)에 맞춘 그날의 목표 ──
const LV = { skip: [42100, 55800, 218600], magnet: [17600, 24200, 40800], lucky: [18000, 23500, 44700], moon: [15400, 21000, 38900], interns: [13900, 17100, 58600], career: [21300, 26000, 36600], bosses: [13100, 22100, 36000] };
M.staff = () => { const [a, b, c] = LV[M.rule()] || LV.magnet, r = TS.rng((today() * 104729) >>> 0); return [[3, a * .4], [7, a * .75], [5, a * 1.05], [8, b * 1.1], [10, c], [11, c * 2.2]].map(([t, s]) => ({ t, n: Object.values(TS.HEROES).find(h => h.tier === t).name, s: Math.round(s * (.92 + .16 * r()) / 10) * 10 })); };
M.ranks = () => { const l = M.staff(); if (S.daily.best) l.push({ me: 1, n: S.name || '나', s: S.daily.best }); return l.sort((x, y) => y.s - x.s); };
M.aim = (s = S.daily.best) => M.staff().find(x => x.s > s) || null;
M.finish = function (sim, o) {
  const g = M.grade(), day = sim.t / TS.HOUR, E = 9000 * (1 + g * .30), q = sim.score / E; let c;
  if (sim.win) c = 7 + 9 * Math.min(1.6, q) + (sim.overtime ? Math.min(14, (sim.mult - 1) * 9) : 0) + Math.min(4, sim.jack * .4); else if (sim.overtime) c = 4 + 4 * Math.min(1.5, q); else c = -5 + day * 1.15 + Math.min(4, q * 4);
  c /= 1 + g * .10; if (S.runs < 6) c = Math.max(c, 6 + (6 - S.runs)) * 1.6; else if (S.runs < 14) c = Math.max(c, 1.5); if (o.noloss) c = Math.max(c, .5); c = Math.max(-8, Math.min(30, c)); if (S.runs === 0) c = 30; const lim = c >= 29.9;
  const op = S.price, cl = Math.max(500, Math.floor(op * (1 + c / 100) / 10 + 1e-6) * 10), hi = Math.round(Math.max(op, cl) * (1 + (.01 + sim.maxCombo * .004))), lo = Math.round(Math.min(op, cl) * (1 - .01 - sim.leaks * .002)); const k = { o: op, c: cl, h: hi, l: lo };
  const best = sim.score > S.best, g0 = M.grade(); let bean = Math.round((sim.coins + sim.score / 260 + (sim.win ? 60 : 0)) * (sim.win || !sim.overtime ? 1 : .5) * (sim.overtime && sim.win ? sim.mult : 1));
  S.price = cl; S.hist.push(k); if (S.hist.length > 40) S.hist.shift(); S.runs++; if (sim.win) { S.wins++; S.streak++; } else S.streak = 0; S.best = Math.max(S.best, sim.score); S.max = Math.max(S.max, sim.maxTier); S.bean += bean; S.pass += 14 + Math.round(day * 1.6) + (sim.win ? 14 : 0);
  M.quest('run'); M.quest('merge', sim.merges); M.quest('jack', sim.jack); M.quest('kill', sim.kills); if (sim.win) M.quest('win'); M.quest('dae', sim.tierMade.slice(5, 12).reduce((a, b) => a + b, 0)); M.quest('boss', sim.bossKill || 0);
  if (o.mode === 'daily') { S.daily.n++; S.daily.best = Math.max(S.daily.best, sim.score); } const g1 = M.grade(), up = g1 > g0; if (up) { S.gem += 40 + g1 * 10; } const heroes = M.checkHero(); M.save(); return { k, c: (cl / op - 1) * 100, lim, bean, best, up, g1, heroes };
};
M.buy = function (won) { if (S.lim.max && S.lim.won + won > S.lim.max) return false; S.lim.won += won; return true; };
root.META = M;
})(self);
