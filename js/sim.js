// 굳기 전에 퇴근 — 게임 규칙과 물리(화면·소리와 무관, 같은 씨앗이면 어느 기기에서나 똑같이 돌아간다)
// 삼각함수·Math.random을 쓰지 않는다: 도전장·구조 요청에서 같은 판을 다시 만들기 위해서다.
(function (root) {
'use strict';

const W = 10, H = 11.4;                 // 찜기 안쪽 크기
const DROP_Y = H + 1.35;                // 떡을 들고 있는 높이
const TPS = 60, DT = 1 / TPS, SUB = 5, h = DT / SUB;
const G = 46, MAXV = 34;
const ROWS = 7;                         // 업무가 내려오는 칸 수
// 직급(1~11)과 굳은 떡(12)
const R = [0, .45, .58, .73, .90, 1.08, 1.28, 1.50, 1.74, 2.00, 2.28, 2.60, .80];
const NAMES = ['', '알바', '인턴', '신입', '주임', '대리', '과장', '팀장', '부장', '이사', '사장', '회장'];
const TTEOK = ['', '분홍 꿀떡', '노랑 꿀떡', '가루', '송편', '찰떡', '팥떡', '개떡', '시루떡', '무지개떡', '백설기', '금가루'];
const STONE = 12;
const MASS = R.map(r => Math.sqrt(r) * r);

function rng(seed) {                    // mulberry32
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.state = () => a; f.set = v => { a = v >>> 0; };
  return f;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sq = v => v * v;

// ── 업무 괴물 ──────────────────────────────────────────
// hp: 기본 체력, w: 반지름, every: 몇 박자마다 한 칸, stones: 놓치면 떨어지는 굳은 떡 수
const FOES = {
  mail:   { name: '새 메일',        hp: 16,  w: .62, every: 1, stones: 1, pts: 10, coin: 1 },
  bubble: { name: '단톡방 알림',    hp: 9,   w: .50, every: 1, stones: 1, pts: 7,  coin: 1 },
  sheet:  { name: '엑셀 정리',      hp: 42,  w: .74, every: 1, stones: 1, pts: 20, coin: 2 },
  phone:  { name: '급한 전화',      hp: 26,  w: .66, every: 1, hop: 2, stones: 1, pts: 18, coin: 2 },
  ppt:    { name: '최종.ppt',       hp: 40,  w: .74, every: 1, stones: 1, pts: 22, coin: 2, split: 'ppt2' },
  ppt2:   { name: '진짜최종.ppt',   hp: 20,  w: .56, every: 1, stones: 1, pts: 12, coin: 1 },
  meet:   { name: '회의 소집',      hp: 48,  w: .80, every: 1, stones: 1, pts: 26, coin: 3, aura: 1 },
  reject: { name: '반려',           hp: 95,  w: .84, every: 2, stones: 2, pts: 40, coin: 4 },
  alarm:  { name: '마감 알람',      hp: 30,  w: .60, every: 1, hop: 2, stones: 1, pts: 24, coin: 2 },
};
const BOSSES = {
  menu:  { name: '점심 메뉴 룰렛',   say: '아무거나? 아무거나 뭐?',   hp: 420,  w: 1.55, pts: 300, coin: 25, throwEvery: 3 },
  cloud: { name: '오후 3시 식곤증',  say: '딱 5분만 눈 붙여…',         hp: 900,  w: 1.75, pts: 600, coin: 40, throwEvery: 3 },
  clock: { name: '5분이면 되지 대왕', say: '퇴근 전에 5분이면 되지?',   hp: 900, w: 1.75, pts: 1200, coin: 80, throwEvery: 3 },
  moon:  { name: '월요일',           say: '내일이 월요일인데?',         hp: 3600, w: 1.8,  pts: 2400, coin: 120, throwEvery: 2 },
};

// ── 사내 복지(판마다 고르는 카드) ─────────────────────────
// r: 0 일반 · 1 희귀 · 2 전설, max: 겹칠 수 있는 횟수
const PERKS = {
  luck:    { r: 1, max: 3, name: '떡상 부적',     txt: '떡상 확률 +5%p, 떡상 기운이 더 빨리 참', add: s => { s.luck += .05; s.luckGain += .35; } },
  combo:   { r: 0, max: 3, name: '콤보 수당',     txt: '연쇄로 합칠수록 공격력 +25%씩 더', add: s => { s.comboDmg += .25; } },
  magnet:  { r: 1, max: 2, name: '찰떡궁합',      txt: '같은 직급끼리 스르르 끌려감', add: s => { s.magnet += 1; } },
  start:   { r: 1, max: 2, name: '경력직 채용',   txt: '가장 낮은 직급은 더 이상 안 뽑음', add: s => { s.minTier += 1; } },
  powder:  { r: 0, max: 3, name: '콩가루 폭발',   txt: '합칠 때 콩가루가 터져 주변 업무까지 피해', add: s => { s.splash += .35; } },
  coffee:  { r: 0, max: 3, name: '무한 아메리카노', txt: '전 직원 공격 속도 +25%', add: s => { s.rate *= 1.25; } },
  spicy:   { r: 0, max: 3, name: '떡볶이 회식',   txt: '공격이 불타서 계속 피해를 줌', add: s => { s.burn += .3; } },
  honey:   { r: 1, max: 2, name: '꿀 바른 말',    txt: '맞은 업무가 20% 확률로 한 박자 멈춤', add: s => { s.sticky += .2; } },
  crit:    { r: 1, max: 3, name: '성과급 한 방',  txt: '12% 확률로 3배 피해', add: s => { s.crit += .12; } },
  shout:   { r: 1, max: 2, name: '부장님 호통',   txt: '10초마다 가장 높은 직원이 모두 밀어냄', add: s => { s.shout += 1; } },
  big:     { r: 1, max: 2, name: '연봉 협상',     txt: '팀장 이상 공격력 +60%', add: s => { s.big += .6; } },
  small:   { r: 0, max: 2, name: 'MZ 파워',       txt: '주임 이하 공격력 +80%', add: s => { s.small += .8; } },
  soft:    { r: 0, max: 2, name: '탕비실 전자레인지', txt: '12초마다 굳은 떡 하나가 말랑해짐', add: s => { s.micro += 1; } },
  slow:    { r: 1, max: 2, name: '업무 메신저 꺼짐', txt: '업무가 내려오는 속도 -15%', add: s => { s.beat *= 1.18; } },
  wide:    { r: 0, max: 2, name: '넓은 찜기',     txt: '넘침 선이 올라가고 버티는 시간 +1.5초', add: s => { s.line += .45; s.grace += 1.5; } },
  guard:   { r: 0, max: 3, name: '단단한 멘탈',   txt: '굳은 떡이 떨어질 때 35% 확률로 막음', add: s => { s.guard += .35 * (1 - s.guard); } },
  money:   { r: 0, max: 3, name: '복지 포인트',   txt: '콩 획득 +35%', add: s => { s.coin += .35; } },
  stamp:   { r: 0, max: 3, name: '승진 도장',     txt: '아무 떡이나 바로 승진시키는 도장 +1', add: (s, g) => { g.stamps++; } },
  insure:  { r: 1, max: 1, name: '산재 보험',     txt: '한 번은 넘쳐도 위쪽 떡을 치워 줌', add: s => { s.insure += 1; } },
  boost:   { r: 2, max: 2, name: '전 직원 특별 승진', txt: '찜기 안의 과장 이하 전원 한 단계 승진', add: (s, g) => { g.promoteAll(6); } },
  gold:    { r: 2, max: 1, name: '황금 떡 정기구독', txt: '20번째 떡마다 아무하고나 합쳐지는 황금 떡', add: s => { s.gold += 1; } },
  twin:    { r: 2, max: 1, name: '일당백 계약서',  txt: '합칠 때 공격이 두 번 나감', add: s => { s.twin += 1; } },
  rain:    { r: 2, max: 1, name: '상한가 기운',    txt: '떡상할 때마다 화면 전체에 황금 콩비', add: s => { s.rain += 1; } },
};
const PERK_IDS = Object.keys(PERKS);

// ── 대표 직원 기술(합칠 때마다 차오름) ───────────────────────
const HEROES = {
  garu:    { tier: 3,  name: '가루 신입',    skill: '멘탈 가루 폭발',     need: 22, txt: '작은 떡(인턴 이하)을 모두 터뜨려 큰 피해' },
  chal:    { tier: 5,  name: '찰떡 대리',    skill: '찰떡같이 알아듣기', need: 26, txt: '6.5초 동안 같은 떡끼리 멀리서도 끌어당김' },
  gae:     { tier: 7,  name: '개떡 팀장',    skill: '그거 있잖아, 그거', need: 24, txt: '찜기를 흔들어 굳은 떡에 금을 내고 업무를 두 칸 밀어냄' },
  song:    { tier: 4,  name: '송편 주임',    skill: '황금연휴',         need: 28, txt: '업무가 네 박자 동안 멈춤' },
  heuk:    { tier: 8,  name: '시루떡 부장',  skill: '이거, 오늘까지!',    need: 30, txt: '위쪽 작은 떡 여섯을 결재하고, 다음 떡 셋이 딱 맞게 나옴' },
  muji:    { tier: 9,  name: '무지개떡 이사', skill: '무지개 보너스',     need: 30, txt: '10초 동안 떡상 확률 50%, 더 많이 빨아들임' },
  baek:    { tier: 10, name: '백설기 사장',  skill: '첫눈 오는 날',       need: 32, txt: '굳은 떡을 모두 녹이고 업무를 얼림' },
  gold:    { tier: 11, name: '금가루 회장',  skill: '상한가 선언',       need: 34, txt: '다음 합치기 세 번이 무조건 떡상 + 황금 콩비' },
};

// ── 매일 바뀌는 특별 규칙 ───────────────────────────────
const RULES = {
  none:    { name: '평소처럼', txt: '특별 규칙 없음' },
  lucky:   { name: '떡상의 날', txt: '떡상 확률이 세 배', set: s => { s.luck += .12; s.luckGain += 1; } },
  skip:    { name: '초고속 승진의 날', txt: '두 직급씩 승진, 회장이 되면 바로 상장!', set: s => { s.skip = 1; s.pool = [1, 1, 3]; } },
  moon:    { name: '달나라 출장', txt: '중력이 절반, 떡이 둥실둥실', set: s => { s.grav = .45; } },
  magnet:  { name: '찰떡궁합의 날', txt: '같은 떡끼리 서로 끌어당김', set: s => { s.magnet += 2.4; } },
  interns: { name: '신입 공채의 날', txt: '알바와 인턴만 나오지만 공격력 세 배', set: s => { s.pool = [1, 2]; s.small += 2; } },
  career:  { name: '경력직 특채의 날', txt: '과장까지 바로 입사', set: s => { s.minTier += 2; } },
  bosses:  { name: '보스 러시', txt: '보스가 두 배로 등장, 보상도 두 배', set: s => { s.bossX = 2; s.bossHp = .72; s.coin += .6; } },
};
const DAILY = ['skip', 'magnet', 'lucky', 'moon', 'interns', 'career', 'bosses'];

// 난이도 손잡이(봇으로 맞춘 값)
const TUNE = { hp: 3.6, grow: .5, late: .3, bossHp: 2.5, budget: 1.2, budGrow: .42, gap: 6.4, gapDn: .22, beat: 2.4, luck: .022, bar: .5, xp0: 14, xp1: 11, auto: .16, absR: 4, absN: 6, absLo: 3, absHi: 7, absD: 1, otHp: .14, otCap: 1.2, otGap: 9, otDn: 1.15, otMin: .9 };   // absR·absN: 떡상할 때 빨아들이는 거리와 개수
const POOL = [[1, 30], [2, 28], [3, 22], [4, 14], [5, 6]];
const HOUR = 25;                        // 게임 속 한 시간 = 25초
const DAY_END = 9 * HOUR;               // 18:00
const BOSS_AT = [[3 * HOUR - 4, 'menu'], [6 * HOUR - 4, 'cloud'], [8.35 * HOUR, 'clock']];

class Sim {
  constructor(o = {}) {
    this.seed = (o.seed === undefined ? 1 : o.seed) >>> 0;
    this.mode = o.mode || 'day';        // day 본편 · daily 오늘의 출근 · duel 대결 · sos 구조
    this.rule = o.rule || 'none';
    this.hero = o.hero || 'garu';
    this.tut = !!o.tutorial;
    this.rDrop = rng(this.seed ^ 0x9E3779B9); this.rWave = rng(this.seed ^ 0x51ED270B); this.rLuck = rng(this.seed ^ 0x2545F491); this.rPerk = rng(this.seed ^ 0x7F4A7C15);
    this.s = { luck: TUNE.luck, luckGain: 1, comboDmg: .18, magnet: 0, minTier: 0, splash: 0, rate: 1, burn: 0, sticky: 0, crit: .04, shout: 0, big: 0, small: 0, micro: 0, beat: 1, line: 0, grace: 3, guard: 0, coin: 1, insure: 0, gold: 0, twin: 0, rain: 0, skip: 0, grav: 1, pool: null, bossX: 1, dmg: 1, score: 1 };
    if (o.boost) for (const k in o.boost) this.s[k] = (typeof this.s[k] === 'number' ? this.s[k] : 0) + o.boost[k];
    const rl = RULES[this.rule]; if (rl && rl.set) rl.set(this.s);
    this.bodies = []; this.foes = []; this.hits = []; this.ev = [];
    this.id = 1; this.t = 0; this.now = 0; this.tick = 0; this.score = 0; this.coins = 0; this.xp = 0; this.lvl = 0; this.need = TUNE.xp0 * .7;
    this.combo = 0; this.comboT = 0; this.best = 0; this.merges = 0; this.jack = 0; this.maxTier = 0; this.kills = 0; this.leaks = 0; this.drops = 0; this.maxCombo = 0;
    this.stamps = o.stamps === undefined ? 1 : o.stamps; this.charge = 0; this.luckBar = 0; this.perks = {}; this.pending = null;
    this.beatT = 0; this.beatN = 0; this.nextWave = 2.2; this.waveN = 0; this.boss = null; this.bossI = 0;
    this.cool = 0; this.danger = 0; this.over = false; this.win = false; this.overtime = false; this.mult = 1; this.state = 'play';
    this.magT = 0; this.luckT = 0; this.sure = 0; this.freeze = 0; this.forced = []; this.shoutT = 0; this.microT = 0; this.stoneCap = 5; this.sent = 0; this.recv = 0;
    this.queue = []; this.aimX = W / 2; this.held = null; this.revived = 0; this.tierMade = new Array(13).fill(0);
    if (this.tut) this.forced = [2, 2, 3, 3, 1, 1, 2, 3, 4, 2, 2];
    for (let i = 0; i < 4; i++) this.queue.push(this._pick());
  }
  // ── 다음 떡 ──
  _pick() {
    if (this.forced.length) return this.forced.shift();
    this.drops2 = (this.drops2 || 0) + 1;
    if (this.s.gold && this.drops2 % 20 === 0) return 13;              // 황금 떡(아무하고나)
    if (this.s.pool) return this.s.pool[(this.rDrop() * this.s.pool.length) | 0];
    let tot = 0; for (const p of POOL) tot += p[1];
    let k = this.rDrop() * tot, t = 1; for (const p of POOL) { if (k < p[1]) { t = p[0]; break; } k -= p[1]; }
    return Math.min(6, Math.max(t, 1 + this.s.minTier));
  }
  get cur() { return this.queue[0]; }
  curR() { const c = this.cur; return c === 13 ? R[3] : R[c]; }
  canDrop() { return this.state === 'play' && !this.over && !this.pending && this.cool <= 0; }
  drop(x) {
    if (!this.canDrop()) return false;
    const t = this.queue.shift(); this.queue.push(this._pick()); const wild = t === 13, tt = wild ? 3 : t, r = R[tt];
    const b = this._body(tt, clamp(x, r + .01, W - r - .01), DROP_Y, wild ? 2 : 0); b.vy = -9; b.fresh = 1;
    this.cool = .38; this.drops++; this.ev.push({ k: 'drop', id: b.id, t: tt, x: b.x, wild });
    return b;
  }
  _body(t, x, y, kind = 0, grow = 0) {
    const r = R[t];
    const b = { id: this.id++, t, kind, x, y, px: x, py: y, vx: 0, vy: 0, a: 0, w: 0, r, rr: r, grow, im: 1 / MASS[t], age: 0, hard: kind === 1 ? 2 : 0, dead: false, top: 0, act: 1 + (this.id % 13) / 13, touch: 0, press: 0, fresh: 0 };
    if (grow) b.rr = r * .62; this.bodies.push(b); return b;
  }
  stone(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      const c = this.bodies.reduce((a, b) => a + (b.kind === 1 ? 1 : 0), 0);
      if (this.s.guard && this.rWave() < this.s.guard) { this.ev.push({ k: 'guard', x, y }); continue; }
      if (c < this.stoneCap) { const b = this._body(STONE, clamp(x + (i - (n - 1) / 2) * 1.4 + (this.rWave() - .5) * .5, .9, W - .9), y + i * .3, 1); b.vy = -6; this.ev.push({ k: 'stone', x: b.x, y: b.y, id: b.id }); }
      else {                                                            // 이미 많으면 위쪽의 작은 떡 하나가 굳는다
        let m = null; for (const b of this.bodies) if (b.kind === 0 && b.t <= 5 && (!m || b.y > m.y)) m = b;
        if (m) { m.kind = 3; m.hard = 1; this.ev.push({ k: 'harden', x: m.x, y: m.y, id: m.id }); }
      }
    }
  }
  // ── 물리(작은 걸음 × 5, 살짝 눌리는 떡) ──
  _phys() {
    const B = this.bodies, n = B.length, g = G * this.s.grav;
    B.sort((a, b) => (a.x - a.rr) - (b.x - b.rr) || a.id - b.id);
    for (const b of B) b.press = 0;
    const mag = (this.s.magnet > 0 ? 7 + this.s.magnet * 6 : 0) + (this.magT > 0 ? 58 : 0);
    if (mag) for (let i = 0; i < n; i++) { const a = B[i]; if (a.kind === 1 || a.kind === 3) continue; for (let j = i + 1; j < n; j++) { const b = B[j]; if (b.t !== a.t || b.kind === 1 || b.kind === 3) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy); const reach = a.rr * 2 + 2.6 + (this.magT > 0 ? 5 : 0); if (d < reach && d > .01) { const f = mag * (1 - d / reach) * DT / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; } } }
    for (let s = 0; s < SUB; s++) {
      for (let i = 0; i < n; i++) { const b = B[i]; b.vy -= g * h; const v2 = b.vx * b.vx + b.vy * b.vy; if (v2 > MAXV * MAXV) { const q = MAXV / Math.sqrt(v2); b.vx *= q; b.vy *= q; } b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.da = b.w * h; }
      for (let i = 0; i < n; i++) {
        const a = B[i]; const ax2 = a.x + a.rr + .12;
        for (let j = i + 1; j < n; j++) {
          const b = B[j]; if (b.x - b.rr > ax2 + .6) break;
          const dx = b.x - a.x, dy = b.y - a.y, rs = a.rr + b.rr, d2 = dx * dx + dy * dy; if (d2 >= rs * rs) continue;
          const d = Math.sqrt(d2) || 1e-6, nx = d > 1e-5 ? dx / d : 1, ny = d > 1e-5 ? dy / d : 0, pen = rs - d;
          if (!a.dead && !b.dead && !a.grow && !b.grow && this._match(a, b)) { this._merge.push(a, b); a.dead = b.dead = true; continue; }
          const wa = a.im, wb = b.im, ws = wa + wb, l = pen / (ws * 1.16);   // 1.16: 떡이 살짝 눌리게
          a.x -= nx * wa * l; a.y -= ny * wa * l; b.x += nx * wb * l; b.y += ny * wb * l;
          a.touch = b.touch = 1; a.press += l * wa; b.press += l * wb;
          // 마찰(굴림 포함)
          const tx = -ny, ty = nx, rel = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty - (a.da * a.rr + b.da * b.rr);
          const lim = .34 * pen; let f = rel * .5; f = f > lim ? lim : f < -lim ? -lim : f;
          const k = f / ws; a.x += tx * wa * k; a.y += ty * wa * k; b.x -= tx * wb * k; b.y -= ty * wb * k; a.da += f * .5 / a.rr; b.da += f * .5 / b.rr;
        }
      }
      for (let i = 0; i < n; i++) {
        const b = B[i], r = b.rr;
        if (b.y < r) { const pen = r - b.y; b.y += pen * .9; b.touch = 1; b.press += pen; const rel = (b.x - b.px) + b.da * r; const lim = .5 * pen; let f = rel * .6; f = f > lim ? lim : f < -lim ? -lim : f; b.x -= f; b.da -= f * .6 / r; }
        if (b.x < r) { const pen = r - b.x; b.x += pen * .95; b.press += pen * .5; const rel = (b.y - b.py) - b.da * r; const lim = .22 * pen; let f = rel * .5; f = f > lim ? lim : f < -lim ? -lim : f; b.y -= f; b.da += f * .5 / r; }
        else if (b.x > W - r) { const pen = b.x - (W - r); b.x -= pen * .95; b.press += pen * .5; const rel = (b.y - b.py) + b.da * r; const lim = .22 * pen; let f = rel * .5; f = f > lim ? lim : f < -lim ? -lim : f; b.y -= f; b.da -= f * .5 / r; }
        b.vx = (b.x - b.px) / h * .9985; b.vy = (b.y - b.py) / h * .9992; b.w = b.da / h * .992; b.a += b.da;
      }
    }
  }
  _match(a, b) { if (a.kind === 1 || b.kind === 1 || a.kind === 3 || b.kind === 3) return false; if (a.kind === 2 && b.kind === 2) return false; if (a.kind === 2 || b.kind === 2) return (a.kind === 2 ? b : a).t < 11; return a.t === b.t; }
  // ── 합치기 ──
  _doMerges() {
    const M = this._merge; if (!M.length) return;
    for (let i = 0; i < M.length; i += 2) {
      const a = M[i], b = M[i + 1]; this.bodies = this.bodies.filter(o => o !== a && o !== b);
      const wild = a.kind === 2 || b.kind === 2; const base = wild ? (a.kind === 2 ? b : a) : a; let t = base.t;
      const ma = MASS[a.t], mb = MASS[b.t], x = (a.x * ma + b.x * mb) / (ma + mb), y = (a.y * ma + b.y * mb) / (ma + mb);
      this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 1.15; if (this.combo > this.maxCombo) this.maxCombo = this.combo; this.merges++;
      if (t >= 11) { this._ipo(x, y); continue; }                       // 회장 둘 = 나스닥 상장
      let nt = t + 1 + (this.s.skip ? 1 : 0); nt = Math.min(11, nt); if (this.s.skip && nt === 11) { this.maxTier = 11; this.tierMade[11]++; this._ipo(x, y); continue; }
      // 떡상: 바로 옆에 연쇄 상대가 있으면 연쇄를 먼저 살리고 다음에 터뜨린다
      const chain = this.bodies.some(o => !o.dead && o.kind === 0 && o.t === nt && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < (R[nt] * 2 + .35) * (R[nt] * 2 + .35));
      this.luckBar += (2.6 + t * .55) * TUNE.bar * this.s.luckGain; let jk = null;
      const p = this.luckT > 0 ? Math.max(.5, this.s.luck * 4) : this.s.luck;
      if (!chain && nt < 11 && (t >= 2 || this.sure)) { if (this.sure > 0) { jk = 'sure'; this.sure--; } else if (this.luckBar >= 100) { jk = 'full'; this.luckBar = 0; } else if (this.rLuck() < p) jk = 'luck'; }
      if (jk) jk = this._jackpot(x, y, nt);
      if (jk === 'up') nt = Math.min(11, nt + 1);
      const c = this._body(nt, clamp(x, R[nt] * .62, W - R[nt] * .62), y, 0, .16); const m2 = ma + mb;
      c.vx = (a.vx * ma + b.vx * mb) / m2 * .5; c.vy = (a.vy * ma + b.vy * mb) / m2 * .3 + 1.6; c.a = (a.a + b.a) / 2; c.touch = 1; c.age = Math.max(.4, Math.min(a.age, b.age));
      for (const o of this.bodies) {                                    // 옆 떡을 톡 밀고, 굳은 떡은 금이 간다
        if (o === c) continue; const dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1, reach = R[nt] + o.rr + .5;
        if (d < reach) { const f = (1 - d / reach) * (3 + nt * .5); o.vx += dx / d * f; o.vy += dy / d * f; if (o.hard) this._crack(o); }
      }
      this.tierMade[nt]++; const first = nt > this.maxTier; if (first) this.maxTier = nt;
      const cm = 1 + (this.combo - 1) * .5, pts = Math.round(nt * (nt + 1) * 2 * cm * (jk ? 2 : 1)); this._pts(pts);
      this._xp(1 + nt * .35); this.charge = Math.min(HEROES[this.hero].need, this.charge + 1 + (nt >= 6 ? 1 : 0));
      if (nt >= 5) this._coin(nt - 3, x, y);
      this.ev.push({ k: 'merge', x, y, t: nt, id: c.id, combo: this.combo, jk, first, pts, ax: a.x, ay: a.y, bx: b.x, by: b.y, from: t, wild });
      this._attack(nt, x, y, this.combo); if (this.s.twin) this._attack(nt, x, y, this.combo, .18);
      if (this.mode === 'duel' && this.combo >= 2) { const q = this.combo === 2 ? 1 : this.combo - 1; this.sent += q; this.ev.push({ k: 'send', n: q, x, y }); }
    }
    M.length = 0;
  }
  _ipo(x, y) {
    this._pts(6000); this._coin(120, x, y); this.ev.push({ k: 'ipo', x, y, fast: this.s.skip });
    for (const f of this.foes) this._hurt(f, f.boss ? f.max * .5 : 1e9, 0, 'ipo'); const keep = [];
    for (const b of this.bodies) { if (b.t <= 4 || b.kind === 1) { this.ev.push({ k: 'pop', x: b.x, y: b.y, t: b.t, id: b.id }); } else keep.push(b); } this.bodies = keep;
  }
  _jackpot(x, y, nt) {
    this.jack++; const q = this.rLuck(); let kind = 'up';
    if (this.merges > 14) { if (q > .95) kind = 'thaw'; else if (q > .85) kind = 'scout'; else if (q > .72) kind = 'reorg'; }
    if (kind === 'reorg' && this.bodies.filter(b => b.kind === 0 && b.t <= 3).length < 3) kind = 'up';
    if (kind === 'thaw' && !this.bodies.some(b => b.hard)) kind = 'up';
    this.ev.push({ k: 'jackpot', kind, x, y, t: nt }); this._pts(120);
    if (kind === 'reorg') this.promoteAll(3); if (kind === 'scout') { this.queue[0] = 7; this.ev.push({ k: 'queue' }); }
    if (kind === 'thaw') { for (const b of this.bodies) if (b.hard) { b.hard = 1; this._crack(b); } this._coin(20, x, y); }
    { const near = []; for (const b of this.bodies) if (!b.dead && !b.grow && (b.kind === 1 || b.kind === 3 || (b.kind === 0 && b.t <= Math.max(TUNE.absLo, Math.min(TUNE.absHi, nt - TUNE.absD))))) { const d = sq(b.x - x) + sq(b.y - y); if (d < sq(R[nt] + TUNE.absR)) near.push([d, b.id, b]); } near.sort((p, q) => p[0] - q[0] || p[1] - q[1]); for (const [, , b] of near.slice(0, TUNE.absN + (this.luckT > 0 ? 2 : 0))) { b.dead = true; this.ev.push({ k: 'absorb', x: b.x, y: b.y, t: b.kind === 1 ? 12 : b.t, id: b.id, tx: x, ty: y }); } this.bodies = this.bodies.filter(b => !b.dead); }
    if (this.s.rain) { for (const f of this.foes) this._hit(f, 60 + 14 * nt, .35, 'gold', x, y); this._coin(8, x, y); }
    return kind;
  }
  promoteAll(max) { let n = 0; for (const b of this.bodies) if (b.kind === 0 && !b.dead && b.t <= max) { this._up(b); n++; } this.ev.push({ k: 'reorg', n }); }
  _up(b) { b.t++; b.r = R[b.t]; b.im = 1 / MASS[b.t]; b.grow = .16; b.rr = Math.max(b.rr, b.r * .7); if (b.t > this.maxTier) this.maxTier = b.t; this.tierMade[b.t]++; this.ev.push({ k: 'up', id: b.id, x: b.x, y: b.y, t: b.t }); }
  _crack(o) {
    o.hard--; this.ev.push({ k: 'crack', x: o.x, y: o.y, id: o.id, left: o.hard, stone: o.kind === 1 });
    if (o.hard <= 0) { if (o.kind === 1) { o.dead = true; this._coin(2, o.x, o.y); this._pts(15); } else o.kind = 0; }
  }
  // ── 공격 ──
  _dmg(t) { let d = [0, 3, 6, 11, 18, 30, 46, 70, 108, 170, 270, 500][t]; if (t >= 7) d *= 1 + this.s.big; if (t <= 4) d *= 1 + this.s.small; return d * this.s.dmg; }
  _front(x) { let m = null, bs = 1e9; for (const f of this.foes) { if (f.hp <= f.inc) continue; const s = f.row * 2.2 + Math.abs(f.x - x) * .55 + (f.boss ? 3 : 0); if (s < bs) { bs = s; m = f; } } return m || this.foes[0]; }
  _attack(t, x, y, combo, late = 0) {
    const F = this.foes; const d = this._dmg(t) * (1 + (combo - 1) * this.s.comboDmg) * (combo >= 4 ? 1.25 : 1), T = .20 + late; let n = 0;
    const kind = ['', '', 'bean', 'powder', 'needle', 'sticky', 'redbean', 'shout', 'stamp', 'rainbow', 'snow', 'gold'][t];
    this.ev.push({ k: 'cast', kind, t, x, y, combo });
    if (!F.length) return;
    const near = (f, w) => Math.abs(f.x - x) < w + f.w;
    if (t <= 2) { const f = this._front(x); if (f) this._hit(f, d, T, kind, x, y); }
    else if (t === 3) { const f = this._front(x); for (const o of F) { const q = o === f ? 1 : (sq(o.x - f.x) + sq(o.row - f.row) < 5 ? .55 : 0); if (q) this._hit(o, d * q, T, kind, x, y); } }
    else if (t === 4) { for (const f of F) if (near(f, 1.1)) { this._hit(f, d * 1.25, T, kind, x, y); n++; } if (!n) { const f = this._front(x); if (f) this._hit(f, d, T, kind, x, y); } }
    else if (t === 5) { const f = this._front(x); if (f) { this._hit(f, d, T, kind, x, y); f.stun = Math.max(f.stun, f.boss ? 1 : 2); } }
    else if (t === 6) { for (let i = 0; i < 5; i++) { const f = F[(this.rLuck() * F.length) | 0]; this._hit(f, d * .42, T + i * .06, kind, x, y); } }
    else if (t === 7) { for (const f of F) { this._hit(f, d * .55, T, kind, x, y); if (!f.boss) f.row = Math.min(ROWS, f.row + 1); } }
    else if (t === 8) { const f = F.reduce((a, b) => b.hp > a.hp ? b : a); this._hit(f, d * 1.5, T + .15, kind, x, y); for (const o of F) if (o !== f && sq(o.x - f.x) + sq(o.row - f.row) < 7) this._hit(o, d * .7, T + .18, kind, x, y); }
    else if (t === 9) { for (const f of F) this._hit(f, d * (near(f, 2.2) ? 1.3 : .6), T + .1, kind, x, y); }
    else if (t === 10) { for (const f of F) { this._hit(f, d * .8, T + .12, kind, x, y); f.stun = Math.max(f.stun, f.boss ? 2 : 3); } }
    else { for (const f of F) this._hit(f, f.boss ? f.max * .35 + d : 1e6, T + .2, kind, x, y); }
    if (this.s.splash) { const f = this._front(x); if (f) for (const o of F) if (o !== f && sq(o.x - f.x) + sq(o.row - f.row) < 6) this._hit(o, d * this.s.splash, T + .08, 'powder', x, y); }
  }
  _hit(f, d, delay, kind, x, y) { if (!f || f.dead) return; const cr = this.rLuck() < this.s.crit; if (cr) d *= 3; if (f.guarded) d *= .5; f.inc += d; this.hits.push({ f, d, t: this.now + delay, cr, kind }); this.ev.push({ k: 'shot', kind, x, y, f: f.id, dur: delay, cr }); }
  _hurt(f, d, cr, kind) {
    if (f.dead) return; f.hp -= d; f.hitT = .16; this.ev.push({ k: 'hit', f: f.id, x: f.x, row: f.row, d: Math.round(d), cr, kind });
    if (this.s.burn && kind !== 'burn') { f.burn = Math.max(f.burn, d * this.s.burn / 3); f.burnT = 3; }
    if (this.s.sticky && kind !== 'burn' && this.rLuck() < this.s.sticky) f.stun = Math.max(f.stun, 1);
    if (f.hp <= 0) this._kill(f);
  }
  _kill(f) {
    if (f.dead) return; f.dead = true; this.kills++; const D = f.def; this._pts(D.pts); this._coin(D.coin, f.x, H + 2 + f.row); this._xp(f.boss ? 14 : 1.2 + D.hp / 40);
    this.ev.push({ k: 'die', f: f.id, x: f.x, row: f.row, type: f.type, boss: f.boss });
    if (D.split) for (const s of [-1, 1]) this._foe(D.split, clamp(f.x + s * .95, .8, W - .8), Math.max(1, f.row));
    if (f.boss) { this.bossKill = (this.bossKill || 0) + 1; this.boss = this.foes.find(o => o.boss && !o.dead) || null; if (this.mode !== 'duel') this.pendingBoss = true; }
  }
  _foe(type, x, row = ROWS, boss = false) {
    const def = boss ? BOSSES[type] : FOES[type], hr = this.t / HOUR; let k = TUNE.hp * (1 + hr * TUNE.grow + Math.max(0, hr - 4) * TUNE.late + (this.overtime ? (hr - 9) * .55 + (hr - 9) * (hr - 9) * TUNE.otHp : 0));
    if (this.tut && this.t < 30) k *= .6; if (boss) k = TUNE.bossHp * (this.s.bossHp || 1) * (this.overtime ? 1 + (hr - 9) * .55 + (hr - 9) * (hr - 9) * TUNE.otHp * .5 : 1);
    const hp = def.hp * k * (this.s.foeHp || 1); const f = { id: this.id++, type, def, x, row, w: def.w, hp, max: hp, inc: 0, stun: 0, burn: 0, burnT: 0, hitT: 0, boss, n: 0, dead: false, guarded: false, born: this.now };
    this.foes.push(f); this.ev.push({ k: 'spawn', f: f.id, type, boss }); return f;
  }
  // ── 업무 파도: 박자에 맞춰 한 칸씩 내려온다 ──
  _beat() {
    this.beatN++; this.ev.push({ k: 'beat', n: this.beatN });
    for (const f of this.foes) {
      f.n++; if (f.stun > 0) { f.stun--; continue; }
      if (f.boss) { f.x = clamp(f.x + ((f.n % 4) < 2 ? 1.1 : -1.1), 2, W - 2); if (f.n % f.def.throwEvery === 0) { this.ev.push({ k: 'throw', f: f.id, x: f.x }); this.hits.push({ stone: 1, x: clamp(f.x + (this.rWave() - .5) * 5, 1, W - 1), t: this.now + .55, from: f.id }); } if (this.now - f.born > 45) { this._bossRage(f); } continue; }
      if (f.n % f.def.every) continue; f.row -= f.def.hop && f.n % 2 === 0 ? 2 : 1;
      if (f.row <= 0) { f.dead = true; this.leaks++; this.ev.push({ k: 'leak', f: f.id, x: f.x, type: f.type }); this.stone(f.x, H + 1.6, f.def.stones); }
    }
    for (const f of this.foes) f.guarded = false;
    for (const m of this.foes) if (m.def.aura && !m.dead) for (const f of this.foes) if (f !== m && !f.boss && sq(f.x - m.x) + sq(f.row - m.row) < 6.5) f.guarded = true;
  }
  _bossRage(f) { f.born = this.now; this.ev.push({ k: 'rage', f: f.id }); this.stone(3, H + 1.8, 1); this.stone(7, H + 1.8, 1); }
  _waves() {
    const hr = this.t / HOUR; if (this.now < this.nextWave) return; this.waveN++;
    const bossOn = !!this.boss; let budget = TUNE.budget + hr * TUNE.budGrow + (this.waveN % 4 === 0 ? 1.2 : 0) + (this.overtime ? (hr - 9) * .5 : 0); if (bossOn) budget *= .5; if (this.tut && this.waveN < 4) budget = 1;
    const pool = [['mail', 1, 10], ['bubble', .7, hr > .6 ? 8 : 0], ['sheet', 1.7, hr > 1.2 ? 8 : 0], ['ppt', 2, hr > 1.8 ? 7 : 0], ['phone', 1.6, hr > 2.8 ? 6 : 0], ['meet', 2.2, hr > 3.8 ? 5 : 0], ['reject', 2.8, hr > 4.8 ? 6 : 0], ['alarm', 1.8, hr > 6 ? 6 : 0]];
    const xs = []; let guard = 0;
    while (budget > .4 && guard++ < 9 && this.foes.length < 11) {
      const p = pool.filter(q => q[2] && q[1] <= budget + .55); if (!p.length) break; let tot = 0; for (const q of p) tot += q[2]; let k = this.rWave() * tot, c = p[0]; for (const q of p) { if (k < q[2]) { c = q; break; } k -= q[2]; }
      let x = 0; for (let i = 0; i < 6; i++) { x = 1 + this.rWave() * (W - 2); if (xs.every(q => Math.abs(q - x) > 1.7)) break; } xs.push(x); budget -= c[1];
      const type = this.tut && this.waveN === 2 ? 'mail' : this.tut && this.waveN === 4 && guard === 1 ? 'ppt' : c[0]; this._foe(type, x, ROWS + (guard - 1) * .0);
    }
    this.nextWave = this.now + (this.overtime ? 4.4 : TUNE.gap - hr * TUNE.gapDn) * (bossOn ? 1.5 : 1) * this.s.beat;
  }
  // ── 점수·콩·경험치 ──
  _pts(p) { this.score += Math.round(p * this.mult * this.s.score); }
  _coin(n, x, y) { n = n * this.s.coin; this.coinF = (this.coinF || 0) + n; const k = Math.floor(this.coinF); if (k > 0) { this.coinF -= k; this.coins += k; this.ev.push({ k: 'coin', n: k, x, y }); } }
  _xp(v) { if (this.mode === 'sos' || this.mode === 'duel') return; this.xp += v; }
  _levelup(boss) {
    const own = this.perks, have = PERK_IDS.filter(p => (own[p] || 0) < PERKS[p].max && !(p === 'boost' && this.bodies.length < 4)); const out = [], n = 3; let g = 0;
    while (out.length < n && g++ < 60) {
      const q = this.rPerk(), want = boss ? (q > .55 ? 2 : 1) : (q > .945 ? 2 : q > .62 ? 1 : 0); const c = have.filter(p => PERKS[p].r === want && !out.includes(p)); if (c.length) out.push(c[(this.rPerk() * c.length) | 0]); else if (g > 30) { const d = have.filter(p => !out.includes(p)); if (!d.length) break; out.push(d[(this.rPerk() * d.length) | 0]); }
    }
    if (!out.length) return; this.pending = out; this.pendBoss = boss; this.ev.push({ k: 'perk', list: out, boss });
  }
  reroll() { const b = this.pendBoss; this.pending = null; this._levelup(b); }
  choose(id) { if (!this.pending) return; this.pending = null; this.perks[id] = (this.perks[id] || 0) + 1; PERKS[id].add(this.s, this); this.ev.push({ k: 'chose', id, n: this.perks[id] }); }
  // ── 손님(플레이어) 기술 ──
  useHero() {
    if (this.over || this.charge < HEROES[this.hero].need) return false; this.charge = 0; const F = this.foes; this.ev.push({ k: 'hero', id: this.hero });
    switch (this.hero) {
      case 'garu': { let n = 0; const keep = []; for (const b of this.bodies) { if (b.kind === 0 && b.t <= 2) { n++; this.ev.push({ k: 'pop', x: b.x, y: b.y, t: b.t, id: b.id }); } else keep.push(b); } this.bodies = keep; for (const f of F) this._hit(f, 40 + n * 22 + this.t * .5, .25, 'powder', W / 2, H * .6); break; }
      case 'chal': this.magT = 6.5; for (const f of F) f.stun = Math.max(f.stun, 1); break;
      case 'gae': for (const b of this.bodies) if (b.hard) this._crack(b); this.bodies = this.bodies.filter(b => !b.dead); for (const b of this.bodies) { b.vx += ((b.id * 7919 % 100) / 50 - 1) * 9; b.vy += 9 + (b.id * 104729 % 100) / 14; } for (const f of F) { this._hit(f, 30 + this.t * .4, .2, 'shout', W / 2, H); if (!f.boss) f.row = Math.min(ROWS, f.row + 2); } break;
      case 'song': this.freeze = 4; for (const f of F) f.stun = Math.max(f.stun, 4); break;
      case 'heuk': { const L = this.bodies.filter(b => b.kind === 0 && b.t >= 3 && b.t <= 8).filter(b => !this.bodies.some(o => o !== b && o.y > b.y && Math.abs(o.x - b.x) < (o.rr + b.rr) * .55)).sort((a, b) => b.t - a.t || a.id - b.id), T = []; for (const b of L) if (!T.includes(b.t) && T.length < 3) T.push(b.t); while (T.length < 3) T.push(T.length ? T[0] : 5); for (let i = 0; i < 3; i++) this.queue[i] = T[i]; this.ev.push({ k: 'queue' }); for (const f of F) this._hit(f, 45 + this.t * .6, .3, 'stamp', W / 2, H); const Q = this.bodies.filter(b => b.kind === 1 || b.kind === 3 || b.t <= 5).sort((a, b) => b.y - a.y || a.id - b.id).slice(0, 6); for (const b of Q) { b.dead = true; this.ev.push({ k: 'pop', x: b.x, y: b.y, t: b.kind === 1 ? 12 : b.t, id: b.id }); } this.bodies = this.bodies.filter(b => !b.dead); break; }
      case 'muji': this.luckT = 10; break;
      case 'baek': for (const b of this.bodies) if (b.hard) { b.hard = 1; this._crack(b); } for (const f of F) { f.stun = Math.max(f.stun, 3); this._hit(f, 50 + this.t * .6, .25, 'snow', W / 2, H); } break;
      case 'gold': this.sure = 3; for (const f of F) this._hit(f, 70 + this.t * .9, .3, 'gold', W / 2, H); break;
    }
    return true;
  }
  stampAt(x, y) {
    if (this.stamps < 1 || this.over) return null; let m = null, bd = 1e9; for (const b of this.bodies) { const d = sq(b.x - x) + sq(b.y - y); if (d < b.rr * b.rr * 1.25 && d < bd) { bd = d; m = b; } }
    if (!m || (m.kind === 0 && m.t >= 11)) return null; this.stamps--; this.ev.push({ k: 'stampuse', x: m.x, y: m.y, id: m.id });
    if (m.hard) { m.hard = 1; this._crack(m); } else { m.kind = 0; this._up(m); this._attack(m.t, m.x, m.y, 1); } return m;
  }
  exit(b) { return b.kind === 1 ? 0 : b.kind === 2 ? 5 : [0, 1, 1, 2, 2, 3, 4, 5, 7, 10, 15, 30][b.t]; }                   // 퇴근 보너스: 큰 떡일수록 콩을 더 두고 간다
  goHome() { if (this.over) return; this.over = true; this.win = true; this.state = 'end'; this.ev.push({ k: 'home', mult: this.mult }); }
  startOvertime() { this.overtime = true; this.state = 'play'; this.mult = 1; this.nextWave = this.now + 1.5; this.ev.push({ k: 'overtime' }); }
  revive() { this.revived++; this.over = false; this.win = false; this.state = 'play'; this.danger = 0; this._clearTop(8); for (const f of this.foes) if (!f.boss) f.row = ROWS; this.ev.push({ k: 'revive' }); }
  _clearTop(n) { const c = this.bodies.filter(b => b.t <= 7 || b.kind === 1).sort((a, b) => b.y - a.y).slice(0, n); for (const b of c) { b.dead = true; this.ev.push({ k: 'pop', x: b.x, y: b.y, t: b.t, id: b.id }); } this.bodies = this.bodies.filter(b => !b.dead); }
  receive(n) { this.recv += n; for (let i = 0; i < n; i++) this.hits.push({ stone: 1, x: 1.2 + this.rWave() * (W - 2.4), t: this.now + .6 + i * .22 }); }
  get line() { return H + this.s.line; }
  clockMin() { return 540 + this.t / HOUR * 60; }
  // ── 한 틱(1/60초) ──
  step() {
    if (this.over || this.pending || this.state !== 'play') return; const t0 = this.t; this.tick++;
    const hold = !this.overtime && this.boss && !this.boss.dead && this.boss.type === 'clock' && this.t >= DAY_END - 2.1;  // '5분만 대왕'이 살아 있으면 시계가 17:55에서 멈춘다
    this.holding = !!hold; this.now += DT; if (!hold) this.t += DT;
    if (this.cool > 0) this.cool -= DT; if (this.comboT > 0) { this.comboT -= DT; if (this.comboT <= 0) { if (this.combo >= 3) this.ev.push({ k: 'comboend', n: this.combo }); this.combo = 0; } }
    if (this.magT > 0) this.magT -= DT; if (this.luckT > 0) this.luckT -= DT;
    this._merge = this._merge || []; this._phys(); this._doMerges(); if (this.bodies.some(b => b.dead)) this.bodies = this.bodies.filter(b => !b.dead);
    const LINE = this.line; let dang = 0;
    for (const b of this.bodies) {
      b.age += DT; if (b.grow > 0) { b.grow = Math.max(0, b.grow - DT); const q = 1 - b.grow / .16; b.rr = b.r * (.62 + .38 * q * (2 - q)); if (!b.grow) b.rr = b.r; }
      if (b.touch && b.y + b.r * .4 > LINE && b.age > .9) { b.top += DT; if (b.top > .35) dang = Math.max(dang, b.top); } else b.top = Math.max(0, b.top - DT * 2.5);
      if (b.kind === 0 && b.touch && this.foes.length && b.t >= 1) {    // 평소 근무: 직급이 높을수록 세게, 천천히
        b.act -= DT * this.s.rate; if (b.act <= 0) { b.act = 2.1 + b.t * .12; const f = this._front(b.x); if (f) this._hit(f, this._dmg(b.t) * TUNE.auto + .8, .26, 'work' + b.t, b.x, b.y + b.r * .7); }
      }
    }
    if (dang > .35) { const p = this.danger; this.danger = dang; if (Math.floor(p) !== Math.floor(dang)) this.ev.push({ k: 'danger', left: Math.max(0, this.s.grace - dang) }); if (dang >= this.s.grace) this._full(); } else this.danger = 0;
    if (this.hits.length) { const keep = []; for (const q of this.hits) { if (q.t > this.now) { keep.push(q); continue; } if (q.stone) { this.stone(q.x, H + 2.2, 1); continue; } q.f.inc -= q.d; if (!q.f.dead) this._hurt(q.f, q.d, q.cr, q.kind); } this.hits = keep; }
    for (const f of this.foes) { if (f.hitT > 0) f.hitT -= DT; if (f.burnT > 0 && !f.dead) { f.burnT -= DT; f.bt = (f.bt || 0) + DT; if (f.bt > .5) { f.bt = 0; this._hurt(f, f.burn * .5, false, 'burn'); } } }
    // 박자
    this.beatT += DT; const beat = TUNE.beat * this.s.beat * (this.overtime ? Math.max(.62, 1 - (this.t - DAY_END) / 420) : 1);
    if (this.mode !== 'sos' && this.beatT >= beat) { this.beatT -= beat; if (this.freeze > 0) { this.freeze--; this.ev.push({ k: 'beat', n: ++this.beatN }); } else this._beat(); }
    if (this.foes.some(f => f.dead)) this.foes = this.foes.filter(f => !f.dead);
    if (this.mode !== 'sos') this._waves();
    if (this.s.shout) { this.shoutT += DT; if (this.shoutT > 10 / this.s.shout && this.foes.length) { this.shoutT = 0; const b = this.bodies.reduce((a, c) => c.kind === 0 && (!a || c.t > a.t) ? c : a, null); if (b) { this.ev.push({ k: 'cast', kind: 'shout', t: 7, x: b.x, y: b.y, id: b.id }); for (const f of this.foes) { this._hit(f, this._dmg(Math.max(5, b.t)) * .4, .2, 'shout', b.x, b.y); if (!f.boss) f.row = Math.min(ROWS, f.row + 1); } } } }
    if (this.s.micro) { this.microT += DT; if (this.microT > 12 / this.s.micro) { const b = this.bodies.find(o => o.hard); if (b) { this.microT = 0; b.hard = 1; this._crack(b); this.bodies = this.bodies.filter(o => !o.dead); } } }
    // 보스와 시계
    if (this.mode === 'day' || this.mode === 'daily') {
      if (!this.overtime && this.bossI < BOSS_AT.length && this.t >= BOSS_AT[this.bossI][0]) { const ty = BOSS_AT[this.bossI++][1]; this.boss = this._foe(ty, W / 2, ROWS - .6, true); if (this.s.bossX > 1) this._foe(ty, 3, ROWS - .6, true); this.ev.push({ k: 'boss', type: ty, id: this.boss.id }); }
      if (this.overtime) { const oh = (this.t - DAY_END) / HOUR; this.stoneCap = 5 + Math.floor(oh / TUNE.otCap); if (this.now >= (this.tired || 0)) { if (this.tired) this.stone(1 + this.rWave() * (W - 2), H + 2.2, 1); this.tired = this.now + Math.max(TUNE.otMin, TUNE.otGap - oh * TUNE.otDn); } this.mult = 1 + (this.t - DAY_END) / HOUR * .5; const q = Math.floor((this.t - DAY_END) / (3 * HOUR)); if (q > (this.otBoss || 0)) { this.otBoss = q; const ty = q % 2 ? 'moon' : 'clock'; this.boss = this._foe(ty, W / 2, ROWS - .6, true); this.ev.push({ k: 'boss', type: ty, id: this.boss.id }); } }
      const h0 = Math.floor(t0 / HOUR), h1 = Math.floor(this.t / HOUR); if (h1 !== h0) this.ev.push({ k: 'hour', h: 9 + h1 });
      if (!this.overtime && this.t >= DAY_END) { this.state = 'choice'; this.ev.push({ k: 'sixpm' }); return; }
    } else if (this.mode === 'duel') { const h0 = Math.floor(t0 / HOUR), h1 = Math.floor(this.t / HOUR); if (h1 !== h0) this.ev.push({ k: 'hour', h: 9 + h1 }); if (this.t >= DAY_END) { this.over = true; this.win = true; this.ev.push({ k: 'timeup' }); return; } }
    // 복지 카드
    if (this.pendingBoss) { this.pendingBoss = false; this._levelup(true); }
    else if (this.xp >= this.need && !this.pending) { this.xp -= this.need; this.lvl++; this.need = TUNE.xp0 + this.lvl * TUNE.xp1; this._levelup(false); }
  }
  _full() {
    if (this.s.insure > 0) { this.s.insure--; this.danger = 0; this._clearTop(7); this.ev.push({ k: 'insure' }); return; }
    this.over = true; this.win = false; this.state = 'end'; this.ev.push({ k: 'full' });
  }
  // ── 구조 요청·도전장에 담을 찜기 상태 ──
  board() { return this.bodies.map(b => ({ t: b.kind === 1 ? 12 : b.t, x: b.x, y: b.y, k: b.kind })); }
  dump() {                                                              // 전화가 오거나 창이 닫혀도 이어서 할 수 있게 판 전체를 담는다
    const v = {}, skip = { bodies: 1, foes: 1, hits: 1, ev: 1, boss: 1, s: 1, _merge: 1 }; for (const k in this) if (!skip[k] && typeof this[k] !== 'function' && k !== 'clockMin') v[k] = this[k];
    const q = n => Math.round(n * 1e4) / 1e4, B = this.bodies.map(b => { const o = {}; for (const k in b) o[k] = typeof b[k] === 'number' ? q(b[k]) : b[k]; return o; }), F = this.foes.filter(f => !f.dead).map(f => { const o = Object.assign({}, f, { inc: 0 }); delete o.def; return o; });
    return { v, s: this.s, B, F, r: [this.rDrop.state(), this.rWave.state(), this.rLuck.state(), this.rPerk.state()] };
  }
  static restore(d) {
    const g = new Sim({ seed: d.v.seed, mode: d.v.mode, rule: 'none', hero: d.v.hero }); Object.assign(g, d.v); g.s = Object.assign({}, d.s); g.bodies = d.B.map(b => Object.assign({}, b, { im: 1 / MASS[b.t], r: R[b.t] })); g.foes = d.F.map(f => Object.assign({}, f, { def: f.boss ? BOSSES[f.type] : FOES[f.type] })).filter(f => f.def); g.boss = g.foes.find(f => f.boss) || null; g.hits = []; g.ev = g.foes.map(f => ({ k: 'spawn', f: f.id, type: f.type, boss: f.boss }));
    [g.rDrop, g.rWave, g.rLuck, g.rPerk].forEach((r, i) => r.set(d.r[i])); if (g.pending) g.ev.push({ k: 'perk', list: g.pending, boss: g.pendBoss }); else if (g.state === 'choice') g.ev.push({ k: 'sixpm' }); return g;
  }
  load(list) { this.bodies = []; for (const p of list) { const b = this._body(p.t, p.x, p.y, p.t === STONE ? 1 : 0); b.age = 2; b.touch = 1; } }
}
const api = { Sim, W, H, R, ROWS, TPS, DT, HOUR, DAY_END, DROP_Y, NAMES, TTEOK, STONE, FOES, BOSSES, PERKS, HEROES, RULES, DAILY, TUNE, rng, clamp };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TS = api;
})(typeof self !== 'undefined' ? self : this);
