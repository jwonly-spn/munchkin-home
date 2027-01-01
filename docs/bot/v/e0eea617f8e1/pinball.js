// 핀볼 룰렛의 구슬 판(2026-12-28 지원 님). 바깥 코드 없이 새로 썼어요.
//  엔진(봇)은 create·step 으로 결과와 걸리는 시간을 재고, DJ 화면과 청취자 페이지는 mount 로 똑같이 그려요.
//  같은 씨앗(seed)과 같은 이름이면 어디서 열어도 똑같이 굴러가요. 그래서 굴리는 계산에는 기기마다 끝자리가 다를 수 있는
//  Math.sin · Math.cos · Math.hypot 을 쓰지 않아요(그리기에만 써요). 이 파일을 고치면 앱과 청취자 페이지를 같이 내보내야 해요.
const root = globalThis;
const W = 360, R = 8, DT = 1 / 120, PI = Math.PI;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const len = (x, y) => Math.sqrt(x * x + y * y);
function sin(x) { x -= Math.floor(x / (2 * PI)) * 2 * PI; if (x > PI) return -sin(x - PI); if (x > PI / 2) x = PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); }
const cos = (x) => sin(x + PI / 2);
// 켜졌다 꺼졌다 하는 것: every초마다 on초 동안 켜짐
const phase = (g, t) => { const p = (t + (g.at || 0)) / g.every; return (p - Math.floor(p)) * g.every; };
const isOn = (g, t) => !g.every || t >= (g.from || 0) && phase(g, t) < g.on;
const slide = (p, t) => p.mv ? sin(t * p.mv[1] + (p.mv[2] || 0)) * p.mv[0] : 0;
const COLORS = ['#6B46E5', '#E0563F', '#188A56', '#00649A', '#D98A00', '#C2417C', '#4B5160', '#0E8C8C', '#8E5BD0', '#A85A16'];
const blank = (o) => ({ g: 520, drag: .9994, seg: [], peg: [], bump: [], spin: [], roof: [], gate: [], vent: [], ice: [], worm: [], box: [], cannon: [], start: 118, ...o });
const rows = (b, y, n, gap, mv) => { for (let r = 0; r < n; r++) for (let i = 0; i < (r % 2 ? 7 : 6); i++) b.peg.push({ x: (r % 2 ? 26 : 52) + i * 51, y: y + r * gap, r: 4, mv }); };
const funnel = (b, y1, y2, half, to) => { b.seg.push({ p: [0, y1, 180 - half, y2] }, { p: [360, y1, 180 + half, y2] }); if (to) b.seg.push({ p: [180 - half, y2, 180 - half, to] }, { p: [180 + half, y2, 180 + half, to] }); };

const BOARDS = {
  // 1. 지붕을 타고 풍차 사이로
  roof() {
    const b = blank({ H: 2300, goal: 2280, slowY: 2120 }), ramp = (...p) => { b.seg.push({ p }); b.roof.push(p); };
    ramp(0, 150, 262, 222); ramp(360, 300, 98, 372); ramp(0, 450, 262, 522); rows(b, 620, 6, 38);
    b.spin.push([95, 900, 58, 1.8], [265, 900, 58, -1.8], [180, 1010, 62, 2.2]);
    ramp(360, 1100, 98, 1172); ramp(0, 1250, 262, 1322);
    b.bump.push({ x: 90, y: 1430, r: 26 }, { x: 270, y: 1430, r: 26 }, { x: 180, y: 1510, r: 30 }, { x: 70, y: 1600, r: 24 }, { x: 290, y: 1600, r: 24 });
    ramp(0, 1690, 130, 1740); ramp(360, 1690, 230, 1740); b.spin.push([180, 1830, 80, 1.6]); rows(b, 1930, 4, 38);
    b.box.push([200, 326], [310, 480], [180, 580], [220, 1120], [150, 1273], [180, 1660], [180, 1900]); b.big = 'paw';
    ramp(0, 2110, 158, 2190); ramp(360, 2110, 202, 2190); b.seg.push({ p: [158, 2190, 158, 2300] }, { p: [202, 2190, 202, 2300] });
    return b;
  },
  // 2. 과자 공장: 벨트에 실려 가다 문 앞에 모두 모였다가 한꺼번에 쏟아짐
  factory() {
    const b = blank({ H: 2480, goal: 2460, slowY: 2345 }), belt = (x1, y1, x2, y2, v, flip) => b.seg.push({ p: [x1, y1, x2, y2], belt: v, flip });
    belt(0, 170, 270, 190, 170); belt(360, 270, 90, 290, -170); belt(0, 370, 270, 390, 170);
    funnel(b, 480, 570, 52); b.gate.push({ x1: 128, x2: 232, y: 572, every: 4, on: 1.3, at: 1, from: 7 });
    rows(b, 670, 4, 44); b.bump.push({ x: 90, y: 890, r: 24 }, { x: 270, y: 890, r: 24 }); b.cannon.push({ x: 180, y: 955, r: 30, v: 2.1 }, { x: 180, y: 1690, r: 30, v: -2.4 });
    belt(70, 1060, 290, 1060, 130, 3.2); belt(0, 1160, 130, 1172, 90); belt(360, 1160, 230, 1172, -90);
    b.spin.push([180, 1270, 74, 2]);
    funnel(b, 1390, 1470, 46); b.gate.push({ x1: 134, x2: 226, y: 1472, every: 3.5, on: .8, at: 2 });
    belt(60, 1590, 300, 1590, 130, 2.6); b.bump.push({ x: 40, y: 1700, r: 20 }, { x: 320, y: 1700, r: 20 });
    b.box.push([315, 230], [45, 330], [180, 640], [180, 1130], [60, 1560], [300, 1840], [180, 2150]);
    belt(0, 1770, 240, 1784, 140); belt(360, 1870, 120, 1884, -140); rows(b, 1970, 4, 42);
    funnel(b, 2210, 2310, 30, 2480);
    return b;
  },
  // 3. 깊은 바다: 물거품이 다시 밀어 올림
  sea() {
    const b = blank({ H: 2150, goal: 2130, slowY: 2010, g: 260, drag: .997 }), reef = (...p) => { b.seg.push({ p }); b.roof.push(p); };
    reef(0, 180, 150, 235); reef(360, 180, 210, 235);
    b.bump.push({ x: 180, y: 330, r: 26, mv: [90, 1.1] }, { x: 90, y: 440, r: 22, mv: [50, 1.4, 1] }, { x: 270, y: 440, r: 22, mv: [50, 1.4, 4] });
    b.vent.push({ x: 20, w: 90, y1: 480, y2: 800, f: 620, every: 5, on: 2 }, { x: 250, w: 90, y1: 480, y2: 800, f: 620, every: 5, on: 2, at: 2.5 });
    rows(b, 590, 4, 46); reef(0, 830, 230, 900); reef(360, 980, 130, 1050);
    b.bump.push({ x: 180, y: 1160, r: 28, mv: [110, .9] }, { x: 180, y: 1270, r: 24, mv: [120, 1.3, 2] });
    b.vent.push({ x: 125, w: 110, y1: 1130, y2: 1480, f: 700, every: 4.5, on: 1.6 }); rows(b, 1370, 3, 46);
    reef(0, 1540, 120, 1590); reef(360, 1540, 240, 1590); b.bump.push({ x: 180, y: 1680, r: 30, mv: [60, 1.6] });
    reef(0, 1760, 90, 1800); reef(360, 1760, 270, 1800);
    b.box.push([180, 280], [60, 560], [300, 560], [300, 930], [180, 1500], [180, 1840]); b.big = 'whale';
    funnel(b, 1900, 1985, 24, 2150);
    return b;
  },
  // 4. 얼음 골짜기: 앞선 구슬이 막힌 얼음을 깨면 뒤 구슬이 따라잡음
  ice() {
    const b = blank({ H: 2700, goal: 2680, slowY: 2560, g: 540, drag: .9998 }), slope = (...p) => { b.seg.push({ p, e: .15 }); b.roof.push(p); };
    const floor = (y, n, hp) => { for (let i = 0; i < n; i++) b.ice.push({ x1: i * W / n, x2: (i + 1) * W / n, y, hp }); };
    slope(0, 150, 285, 250); slope(360, 330, 75, 430); floor(560, 4, 9);
    rows(b, 650, 3, 44); slope(0, 810, 140, 880); slope(360, 810, 220, 880); b.bump.push({ x: 180, y: 960, r: 28 });
    slope(360, 1040, 70, 1150); slope(0, 1230, 290, 1340); floor(1460, 5, 9);
    b.bump.push({ x: 85, y: 1560, r: 24 }, { x: 275, y: 1560, r: 24 }, { x: 180, y: 1640, r: 26 }); b.spin.push([85, 1740, 50, 2.2], [275, 1740, 50, -2.2]);
    slope(0, 1840, 285, 1950); slope(360, 2030, 75, 2140); rows(b, 2220, 3, 42);
    b.box.push([330, 270], [35, 460], [180, 780], [180, 1180], [330, 1370], [180, 1900], [180, 2350]); b.big = 'snow';
    floor(2400, 3, 16); funnel(b, 2470, 2560, 24, 2700);
    return b;
  },
  // 5. 우주: 웜홀에 빠지면 앞으로도 뒤로도 튐
  space() {
    const b = blank({ H: 2500, goal: 2480, slowY: 2375, g: 190, drag: .999 });
    b.bump.push({ x: 95, y: 260, r: 36, planet: 0 }, { x: 275, y: 340, r: 44, planet: 1 }, { x: 110, y: 470, r: 30, planet: 2 });
    b.worm.push({ x: 300, y: 520, r: 17, out: [[70, 800], [290, 160]] });
    rows(b, 600, 4, 48, [22, 1.2]);
    b.vent.push({ x: 145, w: 70, y1: 800, y2: 1060, f: 620, mv: [115, .9], ufo: true });
    b.worm.push({ x: 60, y: 1130, r: 17, out: [[300, 1430], [180, 640]] }, { x: 300, y: 1130, r: 17, out: [[60, 1430], [180, 640]] });
    b.bump.push({ x: 180, y: 1210, r: 52, planet: 3 }, { x: 60, y: 1350, r: 28, planet: 0 }, { x: 300, y: 1350, r: 28, planet: 2 });
    b.spin.push([110, 1480, 62, 1.7], [250, 1580, 62, -1.7]); rows(b, 1690, 4, 48, [22, -1.4]);
    b.bump.push({ x: 90, y: 1960, r: 34, planet: 1 }, { x: 270, y: 1960, r: 34, planet: 3 });
    b.worm.push({ x: 180, y: 2170, r: 24, mv: [110, 1.5], big: true, out: [[70, 1640], [290, 1640], [180, 1880]] });
    b.box.push([180, 400], [180, 760], [60, 1240], [300, 1240], [180, 1640], [180, 1930]); b.big = 'bang';
    funnel(b, 2240, 2340, 24, 2500);
    return b;
  }
};
// 끝부분: 장애물과 상자를 지나 판마다 다른 결말로
const CUT = { roof: 2075, factory: 2125, sea: 1835, ice: 2340, space: 2050 };
function finale(b, kind) {
  const cut = CUT[kind], y = cut - 60; b.cut = cut; b.arena = cut + 270; b.fin = b.goal = b.arena + 350; b.H = b.fin + 40;
  b.seg = b.seg.filter((g) => Math.max(g.p[1], g.p[3]) < cut + 20); b.roof = b.roof.filter((p) => p[3] < cut + 20);
  for (const k of ['ice', 'peg', 'bump', 'worm']) b[k] = b[k].filter((o) => o.y < cut); b.box = b.box.filter((p) => p[1] < cut);
  const put = {roof: () => b.spin.push([100, y + 140, 62, 2.4], [260, y + 140, 62, -2.4]),
    factory: () => { b.seg.push({ p: [110, y + 130, 250, y + 130], belt: 200, flip: 1.3 }); b.spin.push([70, y + 220, 44, 3], [290, y + 220, 44, -3]); },
    sea: () => b.bump.push({ x: 100, y: y + 130, r: 26, mv: [60, 2] }, { x: 260, y: y + 130, r: 26, mv: [60, 2] }, { x: 180, y: y + 225, r: 28, mv: [120, 1.7, 1] }),
    ice: () => { b.bump.push({ x: 90, y: y + 130, r: 24 }, { x: 270, y: y + 130, r: 24 }); b.spin.push([180, y + 205, 66, 3]); },
    space: () => b.bump.push({ x: 90, y: y + 135, r: 30, planet: 0, mv: [50, 1.6] }, { x: 270, y: y + 135, r: 30, planet: 1, mv: [50, 1.6] }, { x: 180, y: y + 230, r: 26, planet: 2, mv: [120, 1.9] }) };
  put[kind](); b.box.push([60, y + 285], [180, y + 295], [300, y + 285]);
  return b;
}
const KINDS = [['roof', '지붕 타기', '지붕'], ['factory', '과자 공장', '과자'], ['sea', '깊은 바다', '바다'], ['ice', '얼음 골짜기', '얼음'], ['space', '우주 웜홀', '우주']];

const CAP = 1000, ZONE = 100;
function zones(b) { // 100칸마다 거기서 닿을 수 있는 장애물만 모아 둠
  return Array.from({ length: Math.ceil(b.H / ZONE) + 1 }, (_, i) => { const y1 = i ? i * ZONE - 24 : -1e9, y2 = (i + 1) * ZONE + 24, hit = (a, z) => z > y1 && a < y2;
    return { seg: b.seg.filter((g) => hit(Math.min(g.p[1], g.p[3]), Math.max(g.p[1], g.p[3]))), peg: b.peg.filter((p) => hit(p.y - 10, p.y + 10)), bump: b.bump.filter((p) => hit(p.y - p.r, p.y + p.r)), spin: b.spin.filter((p) => hit(p[1] - p[2], p[1] + p[2])), ice: b.ice.filter((f) => hit(f.y, f.y)) }; });
}
function pour(s, x, y) { // 남은 구슬 가운데 하나를 고르게 뽑아 판에 올림
  let k = Math.floor((s.rnd() + s.rnd() / 4294967296) * s.rest), g = s.pool[0]; for (const p of s.pool) { g = p.n ? p : g; if (k < p.n) break; k -= p.n; }
  g.n--; s.rest--; const o = { name: g.name, color: g.color, x, y, vx: 0, vy: 0, rank: 0, slow: 0, safe: 0, r: R, hold: '', big: 0, rocket: 0, ice: 0, tr: [], n: 0 }; s.balls.push(o); return o;
}
// names: 이름 목록, 또는 parse가 돌려주는 [{ name, n }]
// places: 당첨 등수 목록([1, 3]). 비어 있으면 첫 골인(또는 last 면 꼴찌) 한 명. 등수는 사람 차례라서 구슬이 여럿이면 먼저 들어온 하나만 쳐요.
function create(names, seed, kind, last, places) {
  const groups = typeof names[0] === 'string' ? [...names.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map())].map(([name, n]) => ({ name, n })) : names, total = groups.reduce((n, g) => n + g.n, 0);
  const b = finale((BOARDS[kind] || BOARDS.roof)(), BOARDS[kind] ? kind : 'roof'), rnd = rng(seed); b.kind = BOARDS[kind] ? kind : 'roof';
  for (const f of b.ice) f.hp = Math.max(2, Math.round(f.hp * Math.min(1, total / 10))); // 사람이 적으면 얼음도 얇게
  b.seg.push({ p: [0, -1e5, 0, b.H], wall: 1 }, { p: [360, -1e5, 360, b.H], wall: 1 });
  // 구슬은 몇 개든 됨. CAP개보다 많으면 모든 구슬에서 고르게 CAP개를 뽑아 굴림. 그래서 당첨될 가능성은 넣은 개수 그대로
  const pool = groups.map((g, i) => ({ name: g.name, n: g.n, color: COLORS[i % COLORS.length] })), balls = [], few = total <= 12, many = total > 200, per = few ? 5 : many ? 18 : 9, gap = few ? 54 : many ? 19 : 28, up = few ? 30 : 18, first = Math.min(CAP, total);
  const s0 = { rnd, pool, rest: total, balls };
  // 열두 개까지는 이름이 겹치지 않게 다섯씩, 많으면 촘촘하게
  for (let k = 0; k < first; k++) { const c = k % per, r = Math.floor(k / per), n = Math.min(per, first - r * per); pour(s0, 180 + (c - (n - 1) / 2) * gap + (few ? (r % 2 ? 10 : -10) : 0) + (rnd() - .5) * 4, b.start - r * up + (rnd() - .5) * 4); }
  const s = { b, rnd, balls, zone: zones(b), rest: s0.rest, total, rows: [...balls], t: 0, out: [], hit: new Map(), hp: b.ice.map((f) => f.hp), broke: b.ice.map(() => 0), jump: [], took: b.box.map(() => -99), news: [], fx: [], quake: -9, act: null, end: FIN[b.kind].make(b, balls.length), last: !!last && total > 1, left: balls.length, open: 0, win: null, wins: [], places: null, came: null, land: 0, near: -9, miss: 0, next: { paw: 3.5, whale: 5, snow: 9, bang: 7 }[b.big] || Infinity, load: b.cannon.map(() => []) };
  if (places?.length) { const most = new Set(balls.map((o) => o.name)).size; s.places = new Set(places.filter((n) => n <= most)); s.came = new Set(); s.goal = Math.max(0, ...s.places); if (s.goal) s.last = false; else s.places = null; }
  return s;
}
// 부딪힌 세기를 돌려줌
function lineHit(o, x1, y1, x2, y2, e, w, cx, cy, half) {
  const dx = x2 - x1, dy = y2 - y1, k = Math.max(0, Math.min(1, ((o.x - x1) * dx + (o.y - y1) * dy) / (dx * dx + dy * dy)));
  const px = x1 + dx * k, py = y1 + dy * k; let nx = o.x - px, ny = o.y - py; const d = len(nx, ny), min = o.r + (half || 0);
  if (d >= min || d === 0) return -1; nx /= d; ny /= d; o.x = px + nx * min; o.y = py + ny * min;
  const vn = (o.vx - (w ? -w * (py - cy) : 0)) * nx + (o.vy - (w ? w * (px - cx) : 0)) * ny;
  if (vn < 0) { o.vx -= (1 + e) * vn * nx; o.vy -= (1 + e) * vn * ny; }
  return Math.max(0, -vn);
}
// ── 기믹 ──
const say = (s, text, goal) => { if (goal || s.t - s.near > 1.2) s.news.push({ t: s.t, text }); }; // 골문에서 벌어지는 일을 먼저 알림
const boom = (s, x, y, color, n, kind) => { s.fx.push({ t: s.t, x, y, color, n: n || 10, kind }); if (s.fx.length > 40) s.fx.shift(); };
const alive = (s) => s.rows.filter((o) => !o.rank);
const most = (list, k) => list.reduce((a, o) => (o.y - a.y) * k > 0 ? o : a);
const mid = (list) => list.map((o) => o.y).sort((a, z) => a - z)[Math.floor(list.length / 2)];
const loose = (s, o, vx, vy) => { o.hold = ''; o.vx = vx; o.vy = vy; o.safe = s.t + .8; o.tr = []; o.x = Math.max(o.r, Math.min(W - o.r, o.x)); };
// 물음표 상자: 커지기, 로켓, 얼리기, 자리 바꾸기 가운데 하나
function item(s, o, i) {
  const t = s.t, [x, y] = s.b.box[i], rest = alive(s).filter((q) => q !== o && !q.hold); s.took[i] = t; boom(s, x, y, '#FFD23F', 12);
  const kind = Math.floor(s.rnd() * (rest.length && t < 45 ? 4 : 2));
  if (kind === 0) { o.big = t + 4.5; say(s, o.name + ' 커졌다!'); }
  else if (kind === 1) { o.rocket = t + 1.3; say(s, o.name + ' 로켓 출발!'); }
  else if (kind === 2) { for (const q of rest) q.ice = t + 1.3; say(s, o.name + ' 빼고 모두 얼음!'); s.quake = t; }
  else { const top = most(rest, 1), q = top.y > o.y ? top : most(rest, -1); boom(s, o.x, o.y, q.color, 14); boom(s, q.x, q.y, o.color, 14); for (const k of ['x', 'y', 'vx', 'vy']) [o[k], q[k]] = [q[k], o[k]]; for (const p of [o, q]) { p.safe = t + .5; p.tr = []; p.x = Math.max(p.r, Math.min(W - p.r, p.x)); } say(s, o.name === q.name ? o.name + '끼리 자리 바꾸기!' : o.name + ', ' + q.name + ' 자리 바꾸기!'); }
}
// ── 결말: 판마다 다름. 어디로 튈지는 부딪힌 자리와 속도로만 정해지고, 오래 걸리면 조금씩 쉬워지고, 당첨이 나오면 활짝 열림 ──
const near = (s, o, text) => { s.miss++; if (s.won || s.t - s.near < 1.3) return; s.near = s.t; say(s, text, 1); };
const late = (s, from) => s.land ? Math.max(0, s.t - s.land - from) : 0; // 결말에 처음 닿은 뒤 from초를 넘긴 만큼
// 꼴찌 당첨에서 셋부터: 아직 안 온 구슬이 있으면 닫고 기다리고, 하나 빠질 때마다 다시 좁아졌다가 서서히 쉬워짐
function duel(s, e, t) { e.few = s.last && s.left <= 3; if (!e.few) return; const wait = s.rows.some((o) => !o.rank && !o.came); if (e.left !== s.left || wait) { e.left = s.left; e.st = t; } e.wait = wait || t - e.st < 1.6; }
const tired = (s, e, from) => e.few ? Math.max(0, s.t - e.st - from) : late(s, from + 3);
const until = (s) => { if (!s.places) return 0; for (let n = s.came.size + 1; n <= s.goal; n++) if (s.places.has(n)) return n - s.came.size - 1; return 0; }; // 다음 당첨 등수까지 먼저 들어와야 하는 사람 수
const crowd = (s) => s.places ? until(s) : s.last && s.left > 3 ? s.left - 3 : 0; // 당첨까지 많이 남았을수록 넓음
const hop = (b, h) => -Math.sqrt(2 * b.g * h);
const SLOPE = 104, ARM = 64;
const FIN = {
  // 지붕: 고양이 앞발 둘이 진짜 핀볼처럼 쳐 올림. 발 사이로 빠지면 골인
  roof: {
    make: (b) => ({ y: b.fin - 74, paw: [{ t: -9 }, { t: -9 }], w: 0 }),
    angle(f, t) { const a = t - f.t; return a < 0 || a > .45 ? .42 : a < .1 ? .42 - 9.2 * a : a < .2 ? -.5 : -.5 + (a - .2) * 3.68; },
    tick(s, e, t) { duel(s, e, t); const to = s.open ? 60 : e.few && e.wait ? -7 : Math.min(26, Math.min(20, crowd(s) * 1.5) + tired(s, e, 9) * 1.6); e.w += Math.max(-1, Math.min(1, to - e.w)) * Math.min(1, Math.abs(to - e.w)) * (s.open ? 200 : 40) * DT; for (const f of e.paw) if (f.go && t >= f.go) { f.t = t; f.go = 0; } },
    ball(s, e, o, t) {
      for (const d of [-1, 1]) { const f = e.paw[d < 0 ? 0 : 1], px = 180 + d * (180 - SLOPE), wide = e.w, x0 = px + d * wide, a = this.angle(f, t), up = t - f.t < .1;
        lineHit(o, d < 0 ? 0 : 360, e.y - 62, x0, e.y, .3, 0, 0, 0, 3);
        if (lineHit(o, x0, e.y, x0 - d * cos(a) * ARM, e.y + sin(a) * ARM, .25, up ? d * 9.2 : 0, x0, e.y, 6) >= 0 && !s.open) { if (!f.go && t - f.t > .5 + Math.min(crowd(s), 12) * .03 + tired(s, e, 6) * .05) f.go = t + .07; if (up) near(s, o, o.name + ' 고양이가 쳐 올렸다!'); } }
    },
    hot: (s, e, o) => o.y > e.y && Math.abs(o.x - 180) < 30 && o.vy > 0,
    draw(c, s, e, L) {
      c.fillStyle = '#F2C94C'; c.font = '900 17px Pretendard, sans-serif'; c.textAlign = 'center'; c.fillText('골인', 180, e.y + 84); poly(c, 172, e.y + 54, 188, e.y + 54, 180, e.y + 64);
      const t = s.t; for (const d of [-1, 1]) { const f = e.paw[d < 0 ? 0 : 1], wide = e.w, px = 180 + d * (180 - SLOPE + wide), w = d < 0 ? -60 : 420, a = this.angle(f, t), hit = t - f.t < .3;
        c.fillStyle = L.fill; poly(c, w, e.y - 62, d < 0 ? 0 : 360, e.y - 62, px, e.y, px, e.y + 160, w, e.y + 160); c.strokeStyle = L.line; c.lineWidth = 6; stroke(c, d < 0 ? 0 : 360, e.y - 62, px, e.y, px, e.y + 160);
        const tx = px - d * cos(a) * ARM, ty = e.y + sin(a) * ARM; c.strokeStyle = '#F4A259'; c.lineWidth = 17; stroke(c, px, e.y, tx, ty); c.fillStyle = '#FFF4E6'; dot(c, tx, ty, 9.5); c.fillStyle = '#F08FA6'; dot(c, tx, ty - 1, 4);
        cat(c, px + d * 34, e.y + 36, 25, '#F4A259', '#15171C'); if (hit) { c.fillStyle = '#15171C'; c.beginPath(); c.arc(px + d * 34, e.y + 48, 5, 0, 7); c.fill(); } }
    }
  },
  // 과자: 과자 통이 좌우로 움직임. 통에 쏙 들어가야 골인이고 바닥 젤리는 다시 튕겨 올림
  factory: {
    make: (b) => ({ y: b.fin - 30, pads: [], x: 180, h: 24, hit: -9, drop: 0 }),
    tick(s, e, t) { const old = e.x; e.x = 180 + sin(t * 1.25) * 122; e.v = (e.x - old) / DT; duel(s, e, t); e.h = 24 + Math.min(34, tired(s, e, 6) * 1.7 + crowd(s) * 3); e.shut = e.few && e.wait; const down = s.open || crowd(s) > 30; e.drop = Math.max(0, Math.min(140, e.drop + (down ? 260 : -260) * DT)); }, // 꼴찌 당첨에서 아주 많이 남았으면 바닥을 내려 먼저 쏟아 냄,
    ball(s, e, o, t) {
      const b = s.b, rim = e.y - 58, dx = o.x - e.x, d = dx < 0 ? -1 : 1, off = Math.abs(dx);
      if (e.drop > 20) return;
      if (o.in) { const m = Math.max(0, e.h - o.r); if (off > m) { o.x = e.x + d * m; o.vx = e.v; } if (o.y > e.y - 14) o.goal = 1; return; }
      if (e.shut && off < e.h && o.y + o.r > rim && o.y < rim + 12) { o.y = rim - o.r; o.vy = hop(b, 170); o.vx += dx * 5; e.hit = t; near(s, o, o.name + ' 뚜껑 맞고 튕김!'); return; }
      if (o.y > rim && off < e.h - 2) { o.in = 1; o.vx = e.v; return; }
      const nx = o.x - e.x - d * e.h, ny = o.y - rim, q = len(nx, ny);
      if (q > 0 && q < o.r + 5 && ny < 2) { o.x += nx / q * (o.r + 5 - q); o.y += ny / q * (o.r + 5 - q); const vn = (o.vx * nx + o.vy * ny) / q; if (vn < 0) { const v = Math.max(-vn, 300); o.vx += (v - vn) * nx / q; o.vy += (v - vn) * ny / q - 80; e.hit = t; near(s, o, o.name + ' 과자 통 맞고 튕김!'); } }
      else if (o.y > rim && off < e.h + 5 + o.r) { o.x = e.x + d * (e.h + 5 + o.r); o.vx = e.v + d * 60; }
      if (o.y + o.r > e.y) { const i = Math.max(0, Math.min(6, Math.floor(o.x / 51.5))); o.y = e.y - o.r; o.vy = hop(b, [215, 160, 250][i % 3]); o.vx = o.vx * .6 + (o.x - (i + .5) * 51.5) * 6; e.pads[i] = t; s.miss++; if (off < e.h + 32) near(s, o, o.name + ' 간발의 차이로 빗나감!'); }
    },
    hot: (s, e, o) => o.in || o.vy > 0 && o.y > e.y - 130 && o.y < e.y - 50 && Math.abs(o.x - e.x) < e.h + 8,
    draw(c, s, e, L) {
      const t = s.t, drop = e.drop; c.fillStyle = L.fill; if (!drop) c.fillRect(-60, e.y + 14, 480, 160);
      for (let i = 0; i < 7; i++) { const a = t - (e.pads[i] ?? -9), q = a < .4 && a >= 0 ? Math.sin(a / .4 * PI) : 0; c.save(); c.translate((i + .5) * 51.5, e.y + 33 + drop); c.scale(1 + q * .14, 1 - q * .4); jelly(c, ['#FF8FA6', '#FFC46B', '#8FD6B4'][i % 3], q > .1); c.restore(); }
      const y = e.y - 58 + drop, h = e.h, x = e.x, hit = t - e.hit < .25; c.fillStyle = '#5A3220'; c.beginPath(); c.roundRect(x - h, y, h * 2, 26, 4); c.fill();
    },
    over(c, s, e) { // 통은 구슬 앞에
      const drop = e.drop, y = e.y - 58 + drop, h = e.h, x = e.x, hit = s.t - e.hit < .25;
      c.fillStyle = '#E4576B'; c.beginPath(); c.roundRect(x - h - 5, y + 16, h * 2 + 10, 60, 14); c.fill(); c.fillStyle = hit ? '#FFFFFF' : '#FFD23F'; for (const d of [-1, 1]) { c.beginPath(); c.roundRect(x + d * h - 5, y - 5, 10, 26, 5); c.fill(); } c.fillStyle = '#15171C'; dot(c, x - 9, y + 38, 3); dot(c, x + 9, y + 38, 3); c.font = '900 13px Pretendard, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.fillText('골인', x, y + 60); if (e.shut) { c.fillStyle = '#FFD9A0'; c.strokeStyle = '#5A3220'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - h - 8, y - 8, h * 2 + 16, 11, 5); c.fill(); c.stroke(); dot(c, x, y - 11, 5); }
    }
  },
  // 바다: 소용돌이에 빨려 들어감. 가운데 구멍에 빠지면 골인인데 물기둥이 솟으면 밀려남
  sea: { ring: true, // 가운데에 닿아야만 골인
    make: (b) => ({ x: 180, y: b.fin - 170, r: 176, hole: 15, next: 0, blow: -9 }),
    tick(s, e, t) { duel(s, e, t); const to = s.open ? 70 : e.few && e.wait ? 6 : 15 + Math.min(45, crowd(s) * 5) + Math.min(14, tired(s, e, e.few ? 6 : 10)); e.hole += (to - e.hole) * Math.min(1, DT * 4); if (!s.land || s.open) return; if (!e.next) e.next = t + 2.6;
      if (t >= e.next) { e.blow = t; e.next = t + (e.few ? e.wait ? 1.4 : 2.1 + tired(s, e, 6) * .3 : 2.5 + late(s, 12) * .25); let n = 0, who; for (const o of s.rows) { if (o.rank || o.hold) continue; const dx = o.x - e.x, dy = o.y - e.y, d = len(dx, dy); if (d > 100 || d === 0) continue; const v = 430 - d * 1.9; o.vx = dx / d * v; o.vy = dy / d * v - 90; o.spin = t; n++; who = o; } if (n) { boom(s, e.x, e.y, '#BDEBE6', 28); near(s, who, n > 1 ? n + '명 물기둥에 밀려남!' : who.name + ' 물기둥에 밀려남!'); } } },
    ball(s, e, o, t) {
      const dx = o.x - e.x, dy = o.y - e.y, d = len(dx, dy) || 1; if (o.y > s.b.H - o.r) { o.y = s.b.H - o.r; o.vy = -Math.abs(o.vy) * .4; } if (d > e.r) { if (dy > 0) { o.vy -= (s.b.g + 260) * DT; o.vx -= dx / d * 260 * DT; } return; } // 구석에 떨어지면 다시 물살로
      if (d < e.hole && !(e.few && e.wait) && (s.open || len(o.vx, o.vy) < 215 + tired(s, e, e.few ? 5 : 9) * 14)) { o.goal = 1; return; } // 너무 빠르면 구멍 위로 지나침
       if (!o.spin) o.spin = t; o.vy -= s.b.g * DT;
      const ux = dx / d, uy = dy / d, slow = Math.max(.2, 1 - (t - o.spin) / 5.4), vt = s.open ? 60 : 235 * slow, now = -o.vx * uy + o.vy * ux, k = (vt - now) * (d > 60 ? 7 : 2) * DT, pull = (150 + d * 2.1) * DT; o.vx += -uy * k - ux * pull; o.vy += ux * k - uy * pull;
    },
    hot: (s, e, o) => len(o.x - e.x, o.y - e.y) < 36,
    draw(c, s, e) {
      const t = s.t; for (let i = 6; i > 0; i--) { c.fillStyle = i % 2 ? '#0E6C82' : '#12839A'; c.globalAlpha = .75; dot(c, e.x, e.y, e.r * i / 6); } c.globalAlpha = 1; c.strokeStyle = 'rgba(220,250,250,.6)'; c.lineWidth = 3; for (let j = 0; j < 4; j++) { c.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26, a = t * 2.2 + j * PI / 2 - q * 4.4, r = e.hole + (e.r - 8 - e.hole) * q; i ? c.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r) : c.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); } c.stroke(); }
      c.fillStyle = '#031A24'; dot(c, e.x, e.y, e.hole + 3); c.strokeStyle = '#FFD98A'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, e.hole + 3, 0, 7); c.stroke();
      const left = e.next - t; if (!s.open && s.land && left < .8) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i * .7 + t * 3, r = 10 + (.8 - left) * 40; c.beginPath(); c.arc(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 3 + i % 3, 0, 7); c.stroke(); } }
    },
    over(c, s, e) { const a = s.t - e.blow; if (a > .6 || a < 0) return; c.globalAlpha = 1 - a / .6; c.strokeStyle = '#E9FFFC'; c.lineWidth = 9 * (1 - a); for (const q of [0, .12]) { c.beginPath(); c.arc(e.x, e.y, Math.max(1, (a - q) * 190), 0, 7); c.stroke(); } c.globalAlpha = 1; }
  },
  // 얼음: 두 겹 얼음 바닥을 구슬들이 두드려 깸. 깨진 자리로 빠지면 골인
  ice: {
    make(b, n) { const list = [], hp = (v) => Math.max(1, Math.round(v * Math.max(.6, Math.min(5, n / 10)))); for (let i = 0; i < 8; i++) list.push({ x: i * 45, w: 45, y: b.fin - 116, hp: hp(2) }); for (let i = 0; i < 9; i++) list.push({ x: i ? i * 45 - 22.5 : 0, w: i % 8 ? 45 : 22.5, y: b.fin - 80, hp: hp(3), low: 1 }); for (const q of list) q.max = q.hp; return { list, y: b.fin - 116 }; },
    tick(s, e, t) { const was = e.left; duel(s, e, t);
      if (e.few && e.left !== was) { for (const q of e.list) { q.hp = q.max = q.low ? 2 : 0; q.t = t; } for (const o of s.rows) if (!o.rank && o.y > e.y + 20) { o.y = e.y + 28; o.vy = hop(s.b, 170); } say(s, '바닥이 다시 얼었다! 이제 ' + s.left + '개!', 1); boom(s, 180, e.y + 40, '#9BD6EE', 26); } // 하나 빠질 때마다 다시 얼어서 처음부터
      if (s.open && !e.gone) { e.gone = 1; for (const q of e.list) if (q.hp > 0) { q.hp = 0; q.t = t; boom(s, q.x + q.w / 2, q.y + 18, '#9BD6EE', 6); } } },
    ball(s, e, o, t) {
      for (const q of e.list) { if (q.hp <= 0) continue; const cx = Math.max(q.x, Math.min(q.x + q.w, o.x)), cy = Math.max(q.y, Math.min(q.y + 34, o.y)), nx = o.x - cx, ny = o.y - cy, d = len(nx, ny); if (d >= o.r) continue;
        if (d === 0) { o.y = q.y - o.r; o.vy = -Math.abs(o.vy); continue; } o.x = cx + nx / d * o.r; o.y = cy + ny / d * o.r; const vn = (o.vx * nx + o.vy * ny) / d;
        if (ny / d < -.6) { if (vn > -30) continue; if (!(e.few && e.wait)) q.hp -= o.r > 11 ? 2 : 1; q.t = t; const mid = q.x + q.w / 2; o.vy = hop(s.b, q.low ? 150 + (q.x % 4) * 20 : 190); o.vx = o.vx * .6 + (o.x - mid) * 4;
          if (q.hp <= 0) { boom(s, mid, q.y + 16, '#9BD6EE', 20, 'ice'); s.quake = t; if (!s.open) say(s, q.low ? o.name + ' 바닥 얼음을 깼다! 빠지면 골인!' : o.name + ' 얼음 한 겹 깼다!', q.low); } else if (q.low) near(s, o, o.name + ' 딱 한 겹 남기고 튕김!'); else s.miss++;
        } else if (vn < 0) { o.vx -= 1.4 * vn * nx / d; o.vy -= 1.4 * vn * ny / d; } }
    },
    hot: (s, e, o) => o.y > s.b.fin - 84,
    draw(c, s, e, L) {
      const b = s.b, t = s.t; c.fillStyle = '#1F5F88'; c.fillRect(-60, b.fin - 46, 480, 140); c.fillStyle = '#FFFFFF'; c.font = '900 20px Pretendard, sans-serif'; c.textAlign = 'center'; for (const x of [70, 180, 290]) c.fillText('골인', x, b.fin - 10);
      for (const q of e.list) { if (q.hp <= 0) continue; const k = q.hp / q.max, sh = t - (q.t ?? -9) < .15 ? 2 : 0; c.fillStyle = q.low ? '#7CC4E6' : '#B5E1F4'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); c.roundRect(q.x + 1, q.y + sh, q.w - 2, 33, 5); c.fill(); c.stroke(); if (k < 1) { c.strokeStyle = '#1F5F88'; c.lineWidth = 1.8; const m = q.x + q.w / 2; stroke(c, m, q.y + sh, m - 5, q.y + 12, m + 4, q.y + 20, m - 2, q.y + 32); if (k < .67) stroke(c, m - 5, q.y + 12, q.x + 4, q.y + 18); if (k < .4) stroke(c, m + 4, q.y + 20, q.x + q.w - 4, q.y + 10); } }
    }
  },
  // 우주: 별이 구슬을 끌어당기고 고리가 빙글빙글 돎. 고리 틈으로 들어가 가운데 닿으면 골인, 안쪽 위성에 맞으면 밀려남
  space: { ring: true,
    make: (b) => ({ x: 180, y: b.fin - 170, r: 76, a: 0, gap: .4, moon: 0 }),
    tick(s, e, t) { e.a = t * 1.15; e.m = -t * 2.3; e.gap = s.open ? 3.2 : .4 + Math.min(.9, late(s, 10) * .07); },
    ball(s, e, o, t) {
      const dx = o.x - e.x, dy = o.y - e.y, d = len(dx, dy) || 1, ux = dx / d, uy = dy / d, inside = d < e.r; if (o.y > s.b.H - o.r) { o.y = s.b.H - o.r; o.vy = -Math.abs(o.vy) * .6; }
      if (d < 15) { o.goal = 1; return; } o.vy -= s.b.g * DT; const pull = s.open ? 420 : inside ? 210 : 300; o.vx -= ux * pull * DT; o.vy -= uy * pull * DT; if (s.open) return;
      if (ux * cos(e.a) + uy * sin(e.a) < cos(e.gap)) { const out = o.was === undefined ? d > e.r : o.was, m = e.r + (out ? o.r + 4 : -o.r - 4);
        if (out ? d < m : d > m) { o.x = e.x + ux * m; o.y = e.y + uy * m; const vn = o.vx * ux + o.vy * uy; if (out ? vn < 0 : vn > 0) { const v = out ? Math.max(-vn * .8, 215) : -vn * .8; o.vx += (v - vn) * ux - uy * 40; o.vy += (v - vn) * uy + ux * 40; e.hit = t; s.miss++; } } }
      else o.was = d > e.r;
      const mx = e.x + cos(e.m) * 40, my = e.y + sin(e.m) * 40, qx = o.x - mx, qy = o.y - my, q = len(qx, qy); if (q < o.r + 10 && q > 0) { o.x = mx + qx / q * (o.r + 10); o.y = my + qy / q * (o.r + 10); o.vx = qx / q * 90 + ux * 330; o.vy = qy / q * 90 + uy * 330; e.bump = t; near(s, o, o.name + ' 위성에 맞고 밀려남!'); }
    },
    hot: (s, e, o) => len(o.x - e.x, o.y - e.y) < e.r - 6,
    draw(c, s, e) {
      const t = s.t; c.strokeStyle = 'rgba(164,139,255,.25)'; c.lineWidth = 1.5; for (const r of [112, 150]) { c.beginPath(); c.arc(e.x, e.y, r, 0, 7); c.stroke(); } c.fillStyle = '#2A2150'; dot(c, e.x, e.y, e.r);
      c.fillStyle = '#FFD23F'; dot(c, e.x, e.y, 15 + Math.sin(t * 6)); c.fillStyle = '#4A2F00'; c.font = '900 12px Pretendard, sans-serif'; c.textAlign = 'center'; c.fillText('골인', e.x, e.y + 4);
      if (!s.open) { c.strokeStyle = t - (e.hit ?? -9) < .12 ? '#FFFFFF' : '#5CE1C6'; c.lineWidth = 8; c.lineCap = 'butt'; c.beginPath(); c.arc(e.x, e.y, e.r, e.a + e.gap, e.a + 2 * PI - e.gap); c.stroke(); c.lineCap = 'round'; c.fillStyle = '#FFD23F'; for (const d of [-1, 1]) dot(c, e.x + Math.cos(e.a + d * e.gap) * e.r, e.y + Math.sin(e.a + d * e.gap) * e.r, 5.5);
        const mx = e.x + Math.cos(e.m) * 40, my = e.y + Math.sin(e.m) * 40; c.fillStyle = t - (e.bump ?? -9) < .2 ? '#FFFFFF' : '#E8735A'; dot(c, mx, my, 10); c.fillStyle = '#15171C'; dot(c, mx - 3, my - 1, 1.6); dot(c, mx + 3, my - 1, 1.6); }
    }
  }
};
function jelly(c, col, ouch) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-25, 14); c.lineTo(-25, -8); c.quadraticCurveTo(-24, -33, 0, -33); c.quadraticCurveTo(24, -33, 25, -8); c.lineTo(25, 14); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-11, -24, 7, 3.4, -.5, 0, 7); c.fill();
  c.fillStyle = c.strokeStyle = '#15171C'; c.lineWidth = 2; for (const d of [-1, 1]) ouch ? stroke(c, d * 13, -20, d * 7, -16.5, d * 13, -13) : dot(c, d * 10, -16, 2.8); c.beginPath(); c.arc(0, ouch ? -7 : -12, 4, ouch ? 0 : .3, ouch ? 7 : PI - .3); c.stroke();
}
function gimmick(s) {
  const { b, rnd, t } = s, live = alive(s);
  s.load.forEach((q, i) => { if (!q.length || t < q.at) return; const h = b.cannon[i], a = t * h.v; for (const o of q) { const w = a + (rnd() - .5) * .3; loose(s, o, cos(w) * 600, sin(w) * 600); o.x = h.x + cos(w) * 42; o.y = h.y + sin(w) * 42; } boom(s, h.x + cos(a) * 44, h.y + sin(a) * 44, '#FFFFFF', 16); s.quake = t; say(s, q.length > 1 ? '대포에서 ' + q.length + '명 발사!' : q[0].name + ' 대포 발사!'); q.length = 0; });
  if (!s.act && t >= s.next && live.length && most(live, 1).y < b.cut) {
    const top = most(live, 1), side = rnd() < .5 ? 1 : -1;
    if (b.big === 'paw') { const near = live.filter((q) => top.y - q.y < 260), o = near[Math.floor(rnd() * near.length)]; s.act = { t, y: Math.min(b.cut - 60, o.y + 70), side }; s.next = t + 5.5; }
    else if (b.big === 'whale') { s.act = { t, y: Math.min(b.cut - 60, mid(live) + 120), side, in: [] }; s.next = t + 7.5; say(s, '고래가 나타났다!'); }
    else if (b.big === 'snow') { if (t > 40) { s.next = Infinity; return; } s.act = { t, x: 180, y: mid(live) - 170, vx: side * 60, vy: 0, r: 27, in: [], spin: 0 }; s.next = t + 13; say(s, '눈덩이가 굴러온다!'); }
    else if (b.big === 'bang') { if (s.out.length || t > 30) { s.next = Infinity; return; } s.act = { t, x: 180, y: Math.min(b.cut - 170, top.y - 40) }; s.next = t + 8; say(s, '블랙홀이 모두 빨아들인다!'); s.quake = t; }
  }
  const g = s.act; if (!g) return; const age = t - g.t;
  if (b.big === 'paw') { // 1초 동안 노려보다가 휙
    g.reach = age < 1 ? 14 : age < 1.22 ? 14 + (age - 1) / .22 * 250 : Math.max(-60, 264 - (age - 1.22) * 420); g.x = g.side > 0 ? g.reach : W - g.reach;
    if (age > 1 && age < 1.3) for (const o of live) if (!o.hit && !o.hold && Math.abs(o.y - g.y) < 32 + o.r && (g.side > 0 ? o.x < g.x + 32 : o.x > g.x - 32)) { o.vx = g.side * (380 + rnd() * 160); o.vy = -330 - rnd() * 160; o.hit = 1; o.ice = 0; boom(s, o.x, o.y, '#FFFFFF', 8); s.quake = t; g.n = (g.n || 0) + 1; g.who = o.name; }
    if (age >= 1.3 && !g.said) { g.said = 1; if (g.n) say(s, g.n > 1 ? '냥 펀치에 ' + g.n + '명 날아감!' : g.who + ' 냥 펀치 맞음!'); for (const o of live) o.hit = 0; }
    if (age > 2.1) s.act = null;
  } else if (b.big === 'whale') {
    g.x = g.side > 0 ? -110 + age * 130 : W + 110 - age * 130; const at = g.side > 0 ? g.x : W - g.x; if (!g.blown) g.y += Math.max(-1.1, Math.min(1.1, (Math.min(b.cut - 60, mid(live)) - g.y) * .03)); // 구슬이 많은 쪽으로 헤엄침
    if (!g.blown) for (const o of live) { const ux = (o.x - g.x) / (74 + o.r), uy = (o.y - g.y) / (34 + o.r); if (!o.hold && ux * ux + uy * uy < 1) { o.hold = 'whale'; g.in.push(o); say(s, o.name + ' 꿀꺽!'); } }
    for (const o of g.in) if (o.hold) { o.x = g.x; o.y = g.y; }
    if (!g.blown && at > 255) { g.blown = t; if (g.in.length) { say(s, '푸우! ' + g.in.length + '명 뿜어냄!'); s.quake = t; boom(s, g.x, g.y - 44, '#BDEBE6', 26); for (const o of g.in) { o.y = g.y - 46; loose(s, o, (rnd() - .5) * 420, -330 - rnd() * 260); } } }
    if (at > W + 120) s.act = null;
  } else if (b.big === 'snow') {
    g.vy += b.g * DT; const sp = len(g.vx, g.vy); if (sp > 520) { g.vx *= 520 / sp; g.vy *= 520 / sp; } g.x += g.vx * DT; g.y += g.vy * DT; g.spin += g.vx * DT / g.r;
    for (const q of b.seg) { const p = q.p; if (g.y > Math.min(p[1], p[3]) - 40 && g.y < Math.max(p[1], p[3]) + 40) lineHit(g, p[0], p[1], p[2], p[3], .1); }
    g.x = Math.max(g.r, Math.min(W - g.r, g.x));
    for (const o of live) if (!o.hold && t > o.safe && len(o.x - g.x, o.y - g.y) < g.r + o.r) { o.hold = 'snow'; o.a = g.in.length * 2.4 - g.spin; g.in.push(o); say(s, o.name + ' 눈덩이에 붙음!'); }
    for (const o of g.in) { o.x = g.x + cos(o.a + g.spin) * g.r * .8; o.y = g.y + sin(o.a + g.spin) * g.r * .8; }
    let hit = 0; b.ice.forEach((f, i) => { if (s.hp[i] > 0 && Math.abs(f.y - g.y) < g.r + 6) { s.hp[i] = 0; s.broke[i] = t; hit = f.y; } }); if (hit) { s.quake = t; say(s, '와장창! 얼음이 다 깨짐!'); boom(s, g.x, hit, '#9BD6EE', 24); }
    if (age > 7 || g.y > b.cut - 10) { boom(s, g.x, g.y, '#FFFFFF', 26); s.quake = t; for (const o of g.in) loose(s, o, (rnd() - .5) * 460, -200 - rnd() * 160); s.act = null; }
  } else if (b.big === 'bang') { // 모두 한 점으로 모였다가 터짐
    if (age < 2.4) { for (const o of live) { o.hold = 'bang'; const k = 1 - Math.max(0, 1 - age / 2.4), dx = g.x - o.x, dy = g.y - o.y, d = len(dx, dy) || 1, v = (1.2 + k * 5) * DT; o.x += dx * v - dy / d * 90 * DT * Math.min(1, d / 40); o.y += dy * v + dx / d * 90 * DT * Math.min(1, d / 40); o.tr = []; } }
    else { say(s, '빅뱅!'); s.quake = t; boom(s, g.x, g.y, '#FFD23F', 34); boom(s, g.x, g.y, '#5CE1C6', 24); for (const o of live) { const a = rnd() * 2 * PI, v = 260 + rnd() * 330; o.x = g.x; o.y = g.y; loose(s, o, cos(a) * v, sin(a) * v); o.x += cos(a) * 30; o.y += sin(a) * 30; } s.act = null; }
  }
}
// 첫 골인이 당첨이거나, 꼴찌 당첨이면 끝까지 남은 구슬이 당첨(남은 구슬이 모두 같은 사람이면 바로 정해짐)
  function judge(s, o) {
  const t = s.t;
  if (s.places) {
    if (s.came.has(o.name)) return;
    s.came.add(o.name); const n = s.came.size; if (!s.places.has(n)) return;
    s.wins.push({ name: o.name, place: n, color: o.color }); s.quake = t;
    if (n >= s.goal) { s.won = s.open = t; s.win = o; } else say(s, n + '등 ' + o.name + '!', 1);
    return;
  }
  const rest = alive(s); if (!s.last) { s.won = s.open = t; s.win = o; s.quake = t; return; }
  if (rest.every((p) => p.name === rest[0].name)) { s.won = t; s.open = t; s.win = most(rest, 1); s.quake = t; return; }
  if (s.left <= 3) { s.quake = t; s.near = t; say(s, s.left === 2 ? '이제 둘! ' + rest[0].name + ' 대 ' + rest[1].name : o.name + ' 탈락! 이제 ' + s.left + '개!', 1); }
}
const beltNow = (g, t) => g.flip && t < 60 && Math.floor(t / g.flip) % 2 ? -g.belt : g.belt;
function step(s) {
  const { b, balls, rnd } = s; s.t += DT; const t = s.t;
  const f = FIN[b.kind]; f.tick(s, s.end, t);
  const ease = Math.max(0, Math.min(1, (40 - t) / 18)); // 물거품은 뒤로 갈수록 약해져서, 같은 자리를 끝없이 오르내리지 않음
  const arms = b.spin.map((p) => [cos(t * p[3]) * p[2], sin(t * p[3]) * p[2]]);
  for (const o of [...s.rows]) {
    if (o.rank || o.hold) continue;
    o.r += ((t < o.big ? 15 : R) - o.r) * .08; if (++o.n % 5 === 0) { o.tr.push(o.x, o.y); if (o.tr.length > 14) o.tr.splice(0, 2); }
    if (t < o.ice) { o.vx = o.vy = 0; continue; }
    if (t < o.rocket) o.vy += 1100 * DT;
    o.vy += b.g * DT; o.vx *= b.drag; o.vy *= b.drag;
    for (const v of b.vent) { const x = v.x + slide(v, t); if (o.y > v.y1 && o.y < v.y2 && o.x > x && o.x < x + v.w && isOn(v, t)) o.vy -= v.f * ease * DT; }
    const sp = len(o.vx, o.vy); if (sp > 620) { o.vx *= 620 / sp; o.vy *= 620 / sp; }
    o.x += o.vx * DT; o.y += o.vy * DT;
    const near = s.zone[Math.max(0, Math.min(s.zone.length - 1, Math.floor(o.y / ZONE)))];
    for (const g of near.seg) { const p = g.p; if (o.y < Math.min(p[1], p[3]) - 12 || o.y > Math.max(p[1], p[3]) + 12) continue;
      if (lineHit(o, p[0], p[1], p[2], p[3], g.e ?? .35) >= 0 && g.belt) o.vx += (beltNow(g, t) - o.vx) * .06; }
    for (const g of b.gate) if (!isOn(g, t) && Math.abs(o.y - g.y) < 14) lineHit(o, g.x1, g.y, g.x2, g.y, .3, 0, 0, 0, 2);
    near.ice.forEach((f) => { const i = b.ice.indexOf(f); if (s.hp[i] <= 0 || Math.abs(o.y - f.y) > 16) return; if (lineHit(o, f.x1, f.y, f.x2, f.y, .55, 0, 0, 0, 4) > 40) { s.hp[i]--; o.vx += (rnd() - .5) * 90; if (s.hp[i] <= 0) s.broke[i] = t; } });
    for (const p of near.peg) { if (Math.abs(o.y - p.y) > 14) continue; const x = p.x + slide(p, t), nx = o.x - x, ny = o.y - p.y, d = len(nx, ny), m = o.r + p.r; if (d < m && d > 0) { o.x = x + nx / d * m; o.y = p.y + ny / d * m; const vn = (o.vx * nx + o.vy * ny) / d; if (vn < 0) { o.vx -= 1.55 * vn * nx / d; o.vy -= 1.55 * vn * ny / d; } o.vx += (rnd() - .5) * 30; } }
    near.bump.forEach((p) => { const i = b.bump.indexOf(p), x = p.x + slide(p, t), nx = o.x - x, ny = o.y - p.y, d = len(nx, ny), m = o.r + p.r; if (d < m && d > 0) { o.x = x + nx / d * m; o.y = p.y + ny / d * m; const vn = (o.vx * nx + o.vy * ny) / d; if (vn < 0) { o.vx -= 1.6 * vn * nx / d; o.vy -= 1.6 * vn * ny / d; } o.vx += nx / d * 150; o.vy += ny / d * 150; s.hit.set(i, t); } });
    near.spin.forEach((p) => { const i = b.spin.indexOf(p); if (Math.abs(o.y - p[1]) < p[2] + 14) lineHit(o, p[0] - arms[i][0], p[1] - arms[i][1], p[0] + arms[i][0], p[1] + arms[i][1], .3, p[3], p[0], p[1], 3); });
    if (t > o.safe) for (const h of b.worm) { if (len(o.x - h.x - slide(h, t), o.y - h.y) < h.r) { const to = h.out[Math.floor(rnd() * h.out.length)]; s.jump.push({ t, color: o.color, x1: o.x, y1: o.y, x2: to[0], y2: to[1] }); o.x = to[0] + (rnd() - .5) * 20; o.y = to[1]; o.vx = (rnd() - .5) * 160; o.vy = -60; o.safe = t + .8; break; } }
    if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx) * .4; } if (o.x > W - o.r) { o.x = W - o.r; o.vx = -Math.abs(o.vx) * .4; }
    for (let i = 0; i < b.box.length; i++) if (t - s.took[i] > 5 && len(o.x - b.box[i][0], o.y - b.box[i][1]) < o.r + 13) item(s, o, i);
    if (t > o.safe) b.cannon.forEach((h, i) => { if (!o.hold && len(o.x - h.x, o.y - h.y) < h.r + o.r) { o.hold = 'cannon'; o.x = h.x; o.y = h.y; o.tr = []; const q = s.load[i]; if (!q.length) q.at = t + 1.1; q.push(o); } });
    if (o.hold) continue;
    o.slow = len(o.vx, o.vy) < 14 ? o.slow + DT : 0;
    if (o.slow > .7) { o.vx += (rnd() - .5) * 260; o.vy -= 120; o.slow = 0; }
    if (o.y > b.arena) { if (o.y > b.arena + 90) o.came = 1; if (!s.land && o.y > b.arena + 90) s.land = t; f.ball(s, s.end, o, t); }
    if (o.goal || o.y > b.fin && !f.ring) { s.out.push(o); o.rank = s.out.length; s.left--; if (!s.win) judge(s, o); }
  }
  gimmick(s);
  let w = 0; for (const o of s.rows) if (!o.rank) s.rows[w++] = o; s.rows.length = w; const list = s.rows;
  for (let i = 1; i < w; i++) { const o = list[i]; let j = i - 1; while (j >= 0 && list[j].y > o.y) { list[j + 1] = list[j]; j--; } list[j + 1] = o; }
  for (let i = 0; i < w; i++) for (let j = i + 1; j < w; j++) {
    const p = list[i], q = list[j]; if (q.y - p.y > 34) break; if (p.hold || q.hold) continue;
    let nx = q.x - p.x, ny = q.y - p.y; const both = p.r + q.r; if (ny > both || ny < -both) continue; const d = len(nx, ny); if (d >= both || d === 0) continue;
    nx /= d; ny /= d; const m = both - d, a = q.r * q.r / (p.r * p.r + q.r * q.r), z = 1 - a; p.x -= nx * m * a; p.y -= ny * m * a; q.x += nx * m * z; q.y += ny * m * z;
    const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (v < 0) { const k = -1.5 * v; p.vx -= k * nx * a; p.vy -= k * ny * a; q.vx += k * nx * z; q.vy += k * ny * z; }
  }
}

// ── 그리기 ──
const LOOK = {
  roof: { bg: '#1E2233', line: '#8C9BD6', fill: '#2E3550', peg: '#E9ECF8', spin: '#F2C94C', ink: '#FFFFFF', edge: '#1E2233', goal: '#F2C94C', rail: 'rgba(233,236,248,.18)' },
  factory: { bg: '#FFF3E2', line: '#8A4B2A', fill: '#F6D9B8', peg: '#E4576B', spin: '#E4576B', ink: '#3B2114', edge: '#FFF3E2', goal: '#B23247', rail: 'rgba(59,33,20,.16)' },
  sea: { bg: '#0B4F63', line: '#FF9E80', fill: '#C65D57', peg: '#BDEBE6', spin: '#FFD98A', ink: '#FFFFFF', edge: '#0A4252', goal: '#FFD98A', rail: 'rgba(255,255,255,.2)' },
  ice: { bg: '#E4F2FA', line: '#4C93BD', fill: '#FFFFFF', peg: '#4C93BD', spin: '#1F5F88', ink: '#12384F', edge: '#FFFFFF', goal: '#1F5F88', rail: 'rgba(18,56,79,.16)' },
  space: { bg: '#130F26', line: '#A48BFF', fill: '#2A2150', peg: '#B9B3CF', spin: '#5CE1C6', ink: '#FFFFFF', edge: '#130F26', goal: '#5CE1C6', rail: 'rgba(255,255,255,.18)' }
};
const PLANET = [['#F08A5D', '#C75F3C'], ['#5CA8E8', '#3577B5'], ['#E8C35C', '#B8902F'], ['#C77DDB', '#9350AA']];
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const poly = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const stroke = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
function cat(c, x, y, r, fill, eye) {
  c.fillStyle = fill; poly(c, x - r * .95, y - r * .1, x - r * .82, y - r * 1.18, x - r * .2, y - r * .8, x + r * .2, y - r * .8, x + r * .82, y - r * 1.18, x + r * .95, y - r * .1);
  c.beginPath(); c.ellipse(x, y, r, r * .96, 0, 0, 7); c.fill();
  c.fillStyle = eye; c.beginPath(); c.ellipse(x - r * .38, y + r * .08, r * .11, r * .15, 0, 0, 7); c.ellipse(x + r * .38, y + r * .08, r * .11, r * .15, 0, 0, 7); c.fill();
}
function backdrop(c, b, L, cam, vh, t) {
  if (b.kind === 'roof') {
    c.fillStyle = '#F2C94C'; dot(c, 292, 78 + cam * .82, 26); c.fillStyle = L.bg; dot(c, 281, 72 + cam * .82, 23);
    c.fillStyle = '#515E8F'; for (let i = 0; i < 90; i++) c.fillRect((i * 97) % 360, (i * 61) % b.H, 2, 2);
  } else if (b.kind === 'factory') {
    c.fillStyle = '#FBE6CB'; for (let i = 0; i < b.H / 220; i++) { const y = i * 220 + 40; c.fillRect(i % 2 ? 214 : 30, y, 116, 96); }
    c.fillStyle = '#FFF9EF'; for (let i = 0; i < b.H / 220; i++) { const x = i % 2 ? 214 : 30, y = i * 220 + 40; c.fillRect(x + 8, y + 8, 46, 80); c.fillRect(x + 62, y + 8, 46, 80); }
  } else if (b.kind === 'sea') {
    const g = c.createLinearGradient(0, 0, 0, b.H); g.addColorStop(0, '#1B8C9E'); g.addColorStop(.45, '#0F6076'); g.addColorStop(1, '#0A3448'); c.fillStyle = g; c.fillRect(-60, cam, 480, vh);
    c.fillStyle = 'rgba(255,255,255,.06)'; if (cam < 700) { poly(c, 60, 0, 130, 0, 60, 700, -60, 700); poly(c, 210, 0, 300, 0, 330, 700, 190, 700); }
    c.fillStyle = 'rgba(10,52,72,.55)'; for (let i = 0; i < 9; i++) { const y = 500 + i * 190, x = ((i * 137 + t * (i % 2 ? 14 : -14)) % 460 + 460) % 460 - 50, d = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(x, y, 17, 8, 0, 0, 7); c.fill(); poly(c, x - d * 13, y, x - d * 26, y - 8, x - d * 26, y + 8); }
  } else if (b.kind === 'ice') {
    c.fillStyle = '#D2E7F3'; for (let i = 0; i < b.H / 300; i++) { const y = i * 300 + 300; poly(c, -10, y, 90, y - 190, 190, y); poly(c, 150, y, 270, y - 240, 390, y); }
    c.fillStyle = '#FFFFFF'; for (let i = 0; i < b.H / 300; i++) { const y = i * 300 + 300; poly(c, 90, y - 190, 116, y - 141, 90, y - 150, 64, y - 141); poly(c, 270, y - 240, 297, y - 186, 270, y - 198, 243, y - 186); }
    for (let i = 0; i < 40; i++) { const x = (i * 89 + sin(t + i) * 8) % 360, y = cam + ((i * 53 + t * 40 - cam * .4) % vh + vh) % vh; dot(c, x, y, 1.8); }
  } else {
    c.fillStyle = 'rgba(122,84,214,.16)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(i % 2 ? 300 : 40, i * 340 + 120, 150, 95, .5, 0, 7); c.fill(); }
    c.fillStyle = '#8B82AE'; for (let i = 0; i < 160; i++) { const z = i % 7 ? 1.4 : 2.6; c.fillRect((i * 97) % 360, (i * 61) % b.H, z, z); }
  }
}
// ── 광고판 ── 벽 쪽 빈자리에 고르게. 구슬을 따라가는 동안 하나쯤 보이고 한 화면에 둘을 넘지 않게(2026-12-28 지원 님). 그림일 뿐이라 구슬은 부딪히지 않음
// 앱이 쓰는 로고 파일을 그대로 그려요. [폭, 높이, [파일, 그릴 자리] 또는 [글, 자리, 크기]]
const ADS = [
  [84, 30, ['/bot/brand/lockup-bot-dark.png', 7, 3, 70, 23.8]],
  [96, 28, ['/bot/brand/mark-dark.png', 6, 4, 20, 20], ['먼치킨.com', 30, 14.5, 12]],
  [104, 26, ['/bot/brand/mumu-cat.png', 3, 2, 22, 22], ['/bot/brand/mumu-word.jpg', 27, 7.5, 72, 11.1]],
  [84, 30, ['/bot/brand/lockup-mobile-dark.png', 7, 3, 70, 23.8]]
];
// 틀이 간판 밖으로 나오는 만큼 [위, 아래]
const AD_ROOM = { roof: [3, 12], factory: [7, 7], sea: [13, 7], ice: [11, 11], space: [12, 2] };
const AD_GAP = 312, AD_SIZES = [1.2, 1.1, 1, .9];
const logos = new Map(), redraw = new Set(); // 멈춰 있는 판도 로고를 다 받으면 다시 그린다
function logo(src) { let i = logos.get(src); if (!i) { i = new root.Image(); i.onload = () => redraw.forEach((f) => f()); i.src = src; logos.set(src, i); } return i.complete && i.naturalWidth ? i : null; }
function adsOf(b) {
  const hard = [], add = (x1, y1, x2, y2) => hard.push([Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]);
  const wide = (p, r) => { const m = p.mv ? p.mv[0] : 0; add(p.x - r - m, p.y - r, p.x + r + m, p.y + r); };
  b.peg.forEach((p) => wide(p, 6)); b.bump.forEach((p) => wide(p, p.r * 1.25)); b.worm.forEach((p) => wide(p, p.r + 9)); b.cannon.forEach((p) => wide(p, 44));
  b.spin.forEach((p) => add(p[0] - p[2], p[1] - p[2], p[0] + p[2], p[1] + p[2])); b.box.forEach(([x, y]) => add(x - 14, y - 17, x + 14, y + 17));
  b.ice.forEach((f) => add(f.x1, f.y - 8, f.x2, f.y + 12)); b.gate.forEach((g) => add(g.x1 - 50, g.y - 4, g.x2 + 50, g.y + 24)); b.vent.forEach((v) => v.ufo && add(0, v.y1 - 44, W, v.y1));
  // 비스듬한 벽은 잘게 나눠서 봄
  for (const g of b.seg) { if (g.wall) continue; const p = g.p, n = 24; for (let i = 0; i < n; i++) { const q = i / n, z = (i + 1) / n, x = p[0] + (p[2] - p[0]) * q, x2 = p[0] + (p[2] - p[0]) * z, y = p[1] + (p[3] - p[1]) * q, y2 = p[1] + (p[3] - p[1]) * z; add(x, y - 4, x2, y2 + (g.belt ? 18 : 6)); } }
  for (const r of b.roof) for (let i = 0; i < 12; i++) { const x = r[0] + (r[2] - r[0]) * i / 12, z = r[0] + (r[2] - r[0]) * (i + 1) / 12; add(x, r[1] + (r[3] - r[1]) * i / 12, z, r[3] + 36); }
  add(0, b.arena - 18, W, b.arena + 400);
  const free = (x, y, w, h) => !hard.some((q) => q[2] > x - 3 && q[0] < x + w + 3 && q[3] > y - 3 && q[1] < y + h + 3);
  // 위에서부터 앞 광고판과 AD_GAP 넘게 떨어진 첫 빈자리에. 큰 것이 바로 안 들어가면 조금 작게
  const [up, down] = AD_ROOM[b.kind], out = [], first = KINDS.findIndex(([id]) => id === b.kind);
  for (let from = 136; from < b.arena - 60;) {
    const n = out.length, i = (n + first) % ADS.length; let spot;
    for (let d = 0; !spot && from + d < b.arena - 60; d += 6) for (const z of d < 60 ? AD_SIZES.slice(0, 1) : AD_SIZES) {
      const w = ADS[i][0] * z, h = ADS[i][1] * z, x = (n % 2 ? [W - 26 - w, 15, (W - w) / 2] : [15, W - 26 - w, (W - w) / 2]).find((v) => free(v - 5, from + d - up, w + 10, h + up + down));
      if (x !== undefined) { spot = [x, from + d, i, z]; break; }
    }
    if (!spot) break;
    out.push(spot); from = spot[1] + AD_GAP;
  }
  return out;
}
// 판마다 어울리는 틀(2026-12-28 지원 님): 지붕은 네온 간판, 과자는 초콜릿을 바른 쿠키, 바다는 밧줄에 매달린 나무판, 얼음은 눈 덮인 얼음판, 우주는 인공위성
const box = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const FRAME = {
  roof(c, w, h, t, i) {
    c.fillStyle = '#59669A'; c.fillRect(w * .2, h, 4, 10); c.fillRect(w * .8 - 4, h, 4, 10); c.fillRect(w * .2 - 5, h + 8, 14, 3); c.fillRect(w * .8 - 9, h + 8, 14, 3);
    const lit = Math.floor(t * 1.6 + i) % 5; c.strokeStyle = lit ? 'rgba(242,201,76,.28)' : 'rgba(242,201,76,.12)'; c.lineWidth = 7; c.beginPath(); c.roundRect(0, 0, w, h, 7); c.stroke();
    box(c, 0, 0, w, h, 7, '#141828'); c.strokeStyle = '#F2C94C'; c.lineWidth = 1.8; c.beginPath(); c.roundRect(0, 0, w, h, 7); c.stroke();
  },
  factory(c, w, h) {
    c.fillStyle = '#C9853F'; c.beginPath(); const n = Math.round(w / 9), m = Math.max(3, Math.round(h / 9));
    for (let k = 0; k <= n; k++) for (const y of [0, h]) { c.moveTo(w * k / n + 5.5, y); c.arc(w * k / n, y, 5.5, 0, 7); }
    for (let k = 1; k < m; k++) for (const x of [0, w]) { c.moveTo(x + 5.5, h * k / m); c.arc(x, h * k / m, 5.5, 0, 7); } c.rect(0, 0, w, h); c.fill();
    box(c, 0, 0, w, h, 5, '#4A2717'); c.fillStyle = '#6B3B24'; c.fillRect(4, 1.5, w - 8, 1.6);
    [['#E4576B', .06, -3], ['#3FA796', .34, h + 3], ['#FFFFFF', .62, -3.4], ['#E59A2F', .93, h + 2.6]].forEach(([col, q, y]) => { c.save(); c.translate(w * q, y); c.rotate(q * 7); c.fillStyle = col; c.fillRect(-3, -1, 6, 2); c.restore(); });
  },
  sea(c, w, h, t, i) {
    c.rotate(sin(t * 1.1 + i) * .012); c.strokeStyle = '#E8CF9A'; c.lineWidth = 2; for (const x of [w * .16, w * .84]) stroke(c, x, 2, x + (x < w / 2 ? 5 : -5), -11);
    box(c, -3, 0, w + 6, h, 4, '#7A4A2B'); c.strokeStyle = '#5E361D'; c.lineWidth = 1.2; stroke(c, -1, h * .36, w + 1, h * .36); stroke(c, -1, h * .7, w + 1, h * .7);
    c.fillStyle = '#FFD98A'; dot(c, w * .16, 3.5, 1.8); dot(c, w * .84, 3.5, 1.8);
    c.fillStyle = '#FF8E7A'; c.save(); c.translate(w - 1, h - 1); c.rotate(.3); c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, a = k * PI / 5; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); c.fill(); c.restore();
  },
  ice(c, w, h) {
    c.fillStyle = '#A9D3E8'; for (let k = 0; k < 7; k++) { const x = w * (k + .5) / 7; poly(c, x - 4, h - 1, x + 4, h - 1, x, h + 4 + (k * 5) % 7); }
    box(c, 0, 0, w, h, 5, '#1F5F88'); c.fillStyle = 'rgba(255,255,255,.13)'; poly(c, w * .5, 0, w * .62, 0, w * .5, h, w * .38, h);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-3, 1); c.quadraticCurveTo(-3, -5, 6, -5); c.quadraticCurveTo(w * .3, -9, w * .5, -5.5); c.quadraticCurveTo(w * .75, -9, w - 5, -5); c.quadraticCurveTo(w + 3, -5, w + 3, 1); for (let k = 6; k > 0; k--) c.quadraticCurveTo((w + 6) * (k - .5) / 6 - 3, k % 2 ? 2.5 : 1, (w + 6) * (k - 1) / 6 - 3, -.5); c.closePath(); c.fill();
    c.strokeStyle = '#A9D3E8'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, -5); c.quadraticCurveTo(w * .3, -9, w * .5, -5.5); c.quadraticCurveTo(w * .75, -9, w - 5, -5); c.stroke();
  },
  space(c, w, h, t, i) {
    c.strokeStyle = '#D9D4EA'; c.lineWidth = 1.6; stroke(c, w / 2, 0, w / 2, -7); c.fillStyle = Math.floor(t * 1.5 + i) % 2 ? '#5CE1C6' : '#D9D4EA'; dot(c, w / 2, -8.5, 2.4);
    for (const x of [-9, w + 1]) { box(c, x, 4, 8, h - 8, 1.5, '#3E5BC0'); c.strokeStyle = '#A9B8FF'; c.lineWidth = .8; for (let k = 1; k < 3; k++) stroke(c, x + 1, 4 + (h - 8) * k / 3, x + 7, 4 + (h - 8) * k / 3); }
    box(c, 0, 0, w, h, 6, '#2A2150'); c.strokeStyle = '#5CE1C6'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(0, 0, w, h, 6); c.stroke();
  }
};
function ad(c, x, y, i, z, kind, t) {
  const [w, h, ...art] = ADS[i], pics = art.map((a) => a.length === 4 ? true : logo(a[0])); if (pics.includes(null)) return;
  c.save(); c.translate(x, y); c.scale(z, z); FRAME[kind](c, w, h, t, i); c.imageSmoothingQuality = 'high';
  art.forEach((a, k) => {
    if (pics[k] === true) { c.fillStyle = '#FFFFFF'; c.font = '800 ' + a[3] + 'px Pretendard, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(a[0], a[1], a[2]); return; }
    // 무무 로고는 검은 바탕까지 한 그림이라, 바탕만 틀 색에 섞는다(흰 로고는 그대로)
    c.globalCompositeOperation = a[0].includes('mumu') ? 'screen' : 'source-over'; c.drawImage(pics[k], a[1], a[2], a[3], a[4]); c.globalCompositeOperation = 'source-over';
  });
  c.restore();
}
function banners(c, b, seen, t) { b.ads = b.ads || adsOf(b); for (const [x, y, i, z] of b.ads) if (seen(y, 40)) ad(c, x, y, i, z, b.kind, t); }
function draw(cv, s, view) {
  const c = cv.getContext('2d'); c.roundRect ||= c.rect; // 옛 휴대폰에는 둥근 네모가 없다
  const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return;
  const dpr = Math.min(2.5, (root.devicePixelRatio || 1) * (cv.getBoundingClientRect().width / cw || 1)); // 작은 창을 늘려도(CSS zoom) 또렷하게
  if (cv.width !== Math.round(cw * dpr)) cv.width = Math.round(cw * dpr); if (cv.height !== Math.round(ch * dpr)) cv.height = Math.round(ch * dpr);
  const b = s.b, L = LOOK[b.kind], t = s.t, k = cw / W, vh = ch / k, live = alive(s), lead = live.length ? live.reduce((m, o) => Math.max(m, o.y), -1e9) : b.H;
  const g = s.act, show = g && (s.last || s.places || !s.out.length) && lead < b.cut && (b.big === 'whale' && t - g.t > .5 && (!g.blown || t - g.blown < .8) || b.big === 'snow' && t - g.t < 3), aim = lead > b.arena + 60 ? b.H - vh : !show ? lead - vh * .55 : Math.abs(lead - g.y) < vh * .7 ? (lead + g.y) / 2 - vh * .5 : g.y - vh * .5, to = Math.max(0, Math.min(b.H - vh, aim)); view.cam += (to - view.cam) * (view.jump ? 1 : .08); view.jump = false; const cam = view.cam, seen = (y, m) => y > cam - m && y < cam + vh + m;
  const shake = Math.max(0, .35 - (t - s.quake)) * (t > s.quake - .01 ? 16 : 0), zoom = view.z || 1;
  c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); c.fillStyle = L.bg; c.fillRect(0, 0, W, vh + 1); c.translate(Math.sin(t * 90) * shake, Math.cos(t * 77) * shake); if (zoom > 1.001) { const zy = b.fin - 110 - cam; c.translate(180, zy); c.scale(zoom, zoom); c.translate(-180, -zy); } c.translate(0, -cam);
  backdrop(c, b, L, cam, vh, t); banners(c, b, seen, t);
  // 물거품과 비행접시 빛
  b.vent.forEach((v, n) => { if (v.y2 < cam || v.y1 > cam + vh) return; const x = v.x + slide(v, t), on = isOn(v, t) && t < 38;
    if (v.ufo) { c.fillStyle = 'rgba(92,225,198,.22)'; poly(c, x + v.w * .3, v.y1 - 8, x + v.w * .7, v.y1 - 8, x + v.w + 6, v.y2, x - 6, v.y2); c.fillStyle = '#5CE1C6'; c.beginPath(); c.ellipse(x + v.w / 2, v.y1 - 24, 20, 15, 0, 0, 7); c.fill(); c.fillStyle = '#D9D4EA'; c.beginPath(); c.ellipse(x + v.w / 2, v.y1 - 16, 42, 11, 0, 0, 7); c.fill(); c.fillStyle = '#7A54D6'; for (let i = -1; i < 2; i++) dot(c, x + v.w / 2 + i * 22, v.y1 - 15, 3); return; }
    if (on) { c.fillStyle = 'rgba(189,235,230,.16)'; c.fillRect(x, v.y1, v.w, v.y2 - v.y1); }
    c.strokeStyle = 'rgba(233,255,252,.85)'; c.lineWidth = 1.5; const m = on ? 26 : 5, h = v.y2 - v.y1; for (let i = 0; i < m; i++) { const y = v.y2 - ((i * 47 + t * (on ? 260 : 40)) % h), r = 2 + (i + n) % 4 * 1.5; c.beginPath(); c.arc(x + 8 + (i * 31) % (v.w - 16) + sin(t * 4 + i) * 3, y, r, 0, 7); c.stroke(); } });
  // 비탈 아래 채우기
  for (const r of b.roof) { const left = r[0] === 0, x = left ? 0 : 360, d = left ? 1 : -1; if (!seen(r[3], 160)) continue; c.fillStyle = L.fill;
    if (b.kind === 'roof') { poly(c, r[0], r[1], r[2], r[3], r[2] - 16 * d, r[3] + 20, x, r[3] + 20); c.fillStyle = L.spin; const wx = left ? 26 : 316; c.fillRect(wx, r[3] - 14, 9, 12); c.fillRect(wx + 15 * d, r[3] - 14, 9, 12); }
    else if (b.kind === 'sea') { c.beginPath(); c.moveTo(x, r[1]); c.lineTo(r[2], r[3]); const n = 5, st = (r[2] - x) / n; for (let i = 0; i < n; i++) c.quadraticCurveTo(r[2] - st * (i + .5), r[3] + 34, r[2] - st * (i + 1), r[3] + 12); c.closePath(); c.fill(); }
    else { poly(c, r[0], r[1], r[2], r[3], x, r[3] + 14); c.fillStyle = '#A9D3E8'; for (let i = 1; i < 6; i++) { const q = i / 6, ix = r[0] + (r[2] - r[0]) * q, iy = r[1] + (r[3] - r[1]) * q + 2, h = 12 + (i * 7) % 13; poly(c, ix - 5, iy - 2, ix + 5, iy + 2, ix, iy + h); } } }
  // 깔때기 채우기
  for (const g of b.seg) { const p = g.p; if (b.kind === 'roof' || g.belt || g.wall || p[0] === p[2] || b.roof.includes(p)) continue; const x = p[0], end = b.seg.some((q) => !q.wall && q.p[0] === p[2] && q.p[0] === q.p[2]) ? b.H : p[3] + 26; c.fillStyle = L.fill; poly(c, p[0], p[1], p[2], p[3], p[2], end, x, end); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const g of b.seg) { const p = g.p; if (g.wall || !seen(p[1], 160)) continue;
    if (g.belt) { const v = beltNow(g, t), a = Math.min(p[0], p[2]), z = Math.max(p[0], p[2]), ya = p[0] < p[2] ? p[1] : p[3], yz = p[0] < p[2] ? p[3] : p[1], y = (x) => ya + (yz - ya) * (x - a) / (z - a);
      c.strokeStyle = '#5A3220'; c.lineWidth = 15; stroke(c, a + (a ? 5 : -9), y(a) + 7, z - (z < 360 ? 5 : -9), y(z) + 7); c.strokeStyle = '#FFD9A0'; c.lineWidth = 2.5; const d = v > 0 ? 1 : -1, off = ((t * v) % 26 + 26) % 26; for (let x = a + off; x < z - 6; x += 26) if (x > a + 6) stroke(c, x - 3 * d, y(x) + 3, x + 1.5 * d, y(x) + 7, x - 3 * d, y(x) + 11); }
    else { c.strokeStyle = L.line; c.lineWidth = b.kind === 'ice' ? 5 : 4; stroke(c, ...p); } }
  // 문: 열리기 전에 등이 하나씩 켜짐
  for (const g of b.gate) { if (!seen(g.y, 40)) continue; const on = isOn(g, t), wait = on ? 0 : t < (g.from || 0) ? g.from - t : g.every - phase(g, t), m = (g.x1 + g.x2) / 2, h = (g.x2 - g.x1) / 2; c.strokeStyle = on ? '#2E9E6B' : '#E4576B'; c.lineWidth = 8; if (on) { stroke(c, g.x1 + 2, g.y, g.x1 + 2, g.y + 20); stroke(c, g.x2 - 2, g.y, g.x2 - 2, g.y + 20); } else { stroke(c, g.x1, g.y + 2, m - 1, g.y + 2); stroke(c, m + 1, g.y + 2, g.x2, g.y + 2); }
    for (let i = 0; i < 3; i++) for (const d of [-1, 1]) { c.fillStyle = on || wait < 3 - i ? '#2E9E6B' : '#FFFFFF'; dot(c, m + d * (h + 16 + (2 - i) * 15), g.y + 14, 5); } }
  // 얼음 바닥
  b.ice.forEach((f, i) => { if (!seen(f.y, 80)) return; const w = f.x2 - f.x1, gone = s.hp[i] <= 0, q = 1 - s.hp[i] / f.hp; if (gone) { const a = t - s.broke[i]; if (a < .8) { c.fillStyle = 'rgba(120,196,230,' + (1 - a / .8) + ')'; for (let j = 0; j < 6; j++) { const x = f.x1 + w * (j + .5) / 6 + (j - 2.5) * a * 30, y = f.y + a * a * 420 + j % 2 * 6; poly(c, x - 7, y, x + 6, y - 4, x + 2, y + 9); } } return; }
    c.fillStyle = '#9BD6EE'; c.fillRect(f.x1 + 1.5, f.y - 5, w - 3, 15); c.fillStyle = '#FFFFFF'; c.fillRect(f.x1 + 1.5, f.y - 5, w - 3, 4); c.strokeStyle = '#1F5F88'; c.lineWidth = 1.8; for (let j = 0; j < Math.floor(q * 5 + .3); j++) { const x = f.x1 + w * (.15 + j * .18); stroke(c, x, f.y - 4, x + 6, f.y + 1, x + 1, f.y + 5, x + 8, f.y + 10); } });
  // 웜홀
  for (const h of b.worm) { const x = h.x + slide(h, t); if (!seen(h.y, 60)) continue; for (let i = 0; i < 4; i++) { c.fillStyle = ['#3E2C86', '#7A54D6', '#C9B8FF', '#05030D'][i]; dot(c, x, h.y, (h.r + 7) * [1, .84, .68, .58][i]); } c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, h.y, (h.r + 7) * .78, t * -4 + i * 2.1, t * -4 + i * 2.1 + .9); c.stroke(); } }
  // 못
  for (const p of b.peg) { if (!seen(p.y, 20)) continue; const x = p.x + slide(p, t); c.fillStyle = L.peg; if (b.kind === 'space') { poly(c, x - 5, p.y - 1, x - 1, p.y - 5, x + 5, p.y - 2, x + 4, p.y + 4, x - 3, p.y + 5); } else if (b.kind === 'factory') { c.fillStyle = ['#E4576B', '#3FA796', '#E59A2F'][Math.round(p.x) % 3]; dot(c, x, p.y, 4.5); } else dot(c, x, p.y, p.r); }
  // 튕기는 것
  b.bump.forEach((p, i) => { if (!seen(p.y, 70)) return; const x = p.x + slide(p, t), h = t - (s.hit.get(i) ?? -9) < .14, r = p.r * (h ? 1.08 : 1);
    if (b.kind === 'roof') cat(c, x, p.y, r, h ? '#F2C94C' : '#E9ECF8', L.bg);
    else if (b.kind === 'ice') { cat(c, x, p.y, r, h ? '#1F5F88' : '#12384F', '#FFFFFF'); c.strokeStyle = '#E0563F'; c.lineWidth = 6; c.beginPath(); c.arc(x, p.y, r * .92, .5, PI - .5); c.stroke(); stroke(c, x + r * .45, p.y + r * .8, x + r * .55, p.y + r * 1.25); }
    else if (b.kind === 'factory') { c.fillStyle = '#C9853F'; dot(c, x, p.y, r); c.fillStyle = h ? '#FF8FA0' : '#F5A9B5'; dot(c, x, p.y, r * .84); c.fillStyle = L.bg; dot(c, x, p.y, r * .3); for (let j = 0; j < 9; j++) { c.fillStyle = ['#FFFFFF', '#3FA796', '#E59A2F'][j % 3]; const a = j * .7; c.save(); c.translate(x + cos(a) * r * .58, p.y + sin(a) * r * .58); c.rotate(a * 2.3); c.fillRect(-3.5, -1.2, 7, 2.4); c.restore(); } }
    else if (b.kind === 'sea') { c.strokeStyle = h ? '#FFE1EA' : '#F3A9C4'; c.lineWidth = 3; for (let j = -2; j < 3; j++) { c.beginPath(); c.moveTo(x + j * r * .34, p.y + r * .3); c.quadraticCurveTo(x + j * r * .34 + sin(t * 5 + j) * 6, p.y + r * .9, x + j * r * .34 - sin(t * 5 + j) * 5, p.y + r * 1.4); c.stroke(); } c.fillStyle = h ? '#FFE1EA' : '#F3A9C4'; c.beginPath(); c.arc(x, p.y, r, PI, 0); c.quadraticCurveTo(x + r, p.y + r * .55, x, p.y + r * .5); c.quadraticCurveTo(x - r, p.y + r * .55, x - r, p.y); c.fill(); c.fillStyle = '#7A2F50'; dot(c, x - r * .32, p.y - r * .05, r * .1); dot(c, x + r * .32, p.y - r * .05, r * .1); }
    else { const q = PLANET[p.planet]; c.fillStyle = h ? '#FFFFFF' : q[0]; dot(c, x, p.y, r); c.save(); c.beginPath(); c.arc(x, p.y, r, 0, 7); c.clip(); c.fillStyle = q[1]; if (p.planet % 2) { c.fillRect(x - r, p.y - r * .35, r * 2, r * .22); c.fillRect(x - r, p.y + r * .2, r * 2, r * .3); } else { dot(c, x - r * .35, p.y - r * .3, r * .24); dot(c, x + r * .4, p.y + r * .1, r * .3); dot(c, x - r * .2, p.y + r * .5, r * .16); } c.restore(); if (p.planet === 3) { c.strokeStyle = '#F0D9F7'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, p.y, r * 1.28, r * .3, -.25, -.35, PI + .35); c.stroke(); } } });
  for (const p of b.spin) { if (!seen(p[1], 90)) continue; const a = t * p[3], x = cos(a) * p[2], y = sin(a) * p[2]; c.lineWidth = 7; c.strokeStyle = L.spin; stroke(c, p[0] - x, p[1] - y, p[0] + x, p[1] + y); c.fillStyle = L.bg; dot(c, p[0], p[1], 3); }
  c.lineCap = c.lineJoin = 'round'; if (seen(b.fin - 100, 320)) FIN[b.kind].draw(c, s, s.end, L);
  // 물음표 상자와 대포
  b.box.forEach(([x, y0], i) => { if (!seen(y0, 30) || t - s.took[i] < 5) return; const y = y0 + Math.sin(t * 3 + i) * 3; c.fillStyle = '#B97A00'; c.beginPath(); c.roundRect(x - 12, y - 10, 24, 24, 6); c.fill(); c.fillStyle = '#FFD23F'; c.beginPath(); c.roundRect(x - 12, y - 13, 24, 24, 6); c.fill(); c.fillStyle = '#4A2F00'; c.textAlign = 'center'; c.font = '900 17px Pretendard, sans-serif'; c.fillText('?', x, y + 5); });
  b.cannon.forEach((h, i) => { if (!seen(h.y, 70)) return; const a = t * h.v, q = s.load[i], left = q.length ? Math.max(0, q.at - t) : 1; c.save(); c.translate(h.x, h.y); c.rotate(a); c.fillStyle = q.length ? '#E4576B' : '#5A3220'; c.beginPath(); c.roundRect(-14, -15, 54, 30, 8); c.fill(); c.fillStyle = '#FFD9A0'; c.fillRect(32, -17, 9, 34); c.restore(); c.fillStyle = '#8A4B2A'; dot(c, h.x, h.y, 19); c.fillStyle = '#FFF3E2'; dot(c, h.x, h.y, 12); c.fillStyle = '#3B2114'; c.textAlign = 'center'; c.font = '900 15px Pretendard, sans-serif'; if (q.length) c.fillText(left > .55 ? '2' : '1', h.x, h.y + 5); });
  big(c, s, L, cam, vh);

  // 구슬
  for (const j of s.jump) { const a = (t - j.t) / .5; if (a > 1) continue; c.strokeStyle = j.color; c.lineWidth = 3; c.globalAlpha = 1 - a; for (const [x, y] of [[j.x1, j.y1], [j.x2, j.y2]]) { c.beginPath(); c.arc(x, y, 8 + a * 26, 0, 7); c.stroke(); } c.globalAlpha = 1; }
  if (live.length <= 30) for (const o of live) { if (o.tr.length < 6 || !seen(o.y, 80)) continue; c.strokeStyle = t < o.rocket ? '#FF7A2F' : o.color; for (let i = 0; i + 3 < o.tr.length; i += 2) { c.globalAlpha = .06 + i / 40; c.lineWidth = o.r * (t < o.rocket ? 1.7 : 1.2) * (i + 3) / 16; stroke(c, o.tr[i], o.tr[i + 1], o.tr[i + 2], o.tr[i + 3]); } c.globalAlpha = 1; }
  for (const o of live) { if (!seen(o.y, 30) || o.hold === 'whale' || o.hold === 'cannon') continue; const q = o.r, sp = Math.hypot(o.vx, o.vy) || 1, ex = o.vx / sp * q * .16, ey = o.vy / sp * q * .16;
    if (t < o.rocket) { c.fillStyle = '#FFD23F'; poly(c, o.x - q * .6, o.y - q * .7, o.x + q * .6, o.y - q * .7, o.x + Math.sin(t * 60) * 3, o.y - q * 2.8); }
    for (const [w, f] of [[1.3, '#FFFFFF'], [0, o.color]]) { c.fillStyle = f; const z = q + w; poly(c, o.x - z * .98, o.y, o.x - z * .86, o.y - z * 1.32, o.x - z * .1, o.y - z * .7); poly(c, o.x + z * .98, o.y, o.x + z * .86, o.y - z * 1.32, o.x + z * .1, o.y - z * .7); dot(c, o.x, o.y, z); }
    if (live.length > 300) { c.fillStyle = '#FFFFFF'; c.fillRect(o.x - q * .55, o.y - 2, 4, 4); c.fillRect(o.x + q * .55 - 4, o.y - 2, 4, 4); continue; }
    c.fillStyle = '#FFFFFF'; dot(c, o.x - q * .36, o.y, q * .27); dot(c, o.x + q * .36, o.y, q * .27); c.fillStyle = '#15171C'; dot(c, o.x - q * .36 + ex, o.y + ey, q * .15); dot(c, o.x + q * .36 + ex, o.y + ey, q * .15);
    if (t < o.ice) { c.fillStyle = 'rgba(160,222,250,.62)'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(o.x - q - 4, o.y - q - 5, q * 2 + 8, q * 2 + 9, 4); c.fill(); c.stroke(); } }
  FIN[b.kind].over?.(c, s, s.end);
  for (const f of s.fx) { const a = (t - f.t) / .7; if (a < 0 || a > 1) continue; c.fillStyle = f.color; c.globalAlpha = 1 - a; for (let j = 0; j < f.n; j++) { const w = j * 2.4, d = (14 + (j * 37) % 46) * (1 - (1 - a) * (1 - a)) * (f.n > 20 ? 1.8 : 1); dot(c, f.x + Math.cos(w) * d, f.y + Math.sin(w) * d + a * a * 26, (1 - a) * (2 + j % 3)); } c.globalAlpha = 1; }
  c.font = '700 11px Pretendard, sans-serif'; c.lineWidth = 3; const named = live.length > 30 ? [...live].sort((p, q) => q.y - p.y).slice(0, 10) : live;
  for (const o of named) { if (!seen(o.y, 20) || o.hold && o.hold !== 'keep') continue; const half = c.measureText(o.name).width / 2 + 4, x = Math.max(half, Math.min(W - 14 - half, o.x)); c.strokeStyle = L.edge; c.fillStyle = L.ink; c.strokeText(o.name, x, o.y - o.r * 1.35 - 4); c.fillText(o.name, x, o.y - o.r * 1.35 - 4); }
  // 오른쪽 전체 길
  c.setTransform(dpr, 0, 0, dpr, 0, 0); const mh = ch - 32, mx = cw - 12; c.fillStyle = L.rail; c.fillRect(mx, 16, 4, mh); const skip = Math.ceil(live.length / 120); for (let i = live.length - 1; i >= 0; i -= skip) { const o = live[i]; c.fillStyle = o.color; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(mx + 2, 16 + mh * Math.max(0, Math.min(1, o.y / b.H)), 4, 0, 7); c.fill(); c.stroke(); }
  if (s.rest && t < 8) { c.textAlign = 'left'; c.font = '800 14px Pretendard, sans-serif'; const w = s.total.toLocaleString() + '개에서 고르게 뽑힌 ' + s.balls.length.toLocaleString() + '개가 굴러가요'; const wide = c.measureText(w).width + 20; c.fillStyle = '#15171C'; c.beginPath(); c.roundRect(10, ch - 40, wide, 30, 10); c.fill(); c.fillStyle = '#FFFFFF'; c.fillText(w, 20, ch - 20); }
  // 무슨 일이 일어났는지, 셋 둘 하나, 색종이
  const n = s.news[s.news.length - 1], u = cw / 360; c.textAlign = 'center';
  if (n && t - n.t < 1.5 && !s.won) { const p = Math.min(1, (t - n.t) / .12), z = (1.25 - .25 * p) * u; c.save(); c.translate(cw / 2, 40 * u); c.scale(z, z); c.globalAlpha = p; c.font = '800 17px Pretendard, sans-serif'; const w = c.measureText(n.text).width + 30; c.fillStyle = '#15171C'; c.beginPath(); c.roundRect(-w / 2, -18, w, 36, 18); c.fill(); c.strokeStyle = '#FFD23F'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#FFFFFF'; c.fillText(n.text, 0, 6); c.restore(); }
  if (view.count) { const p = view.count % 1; c.save(); c.translate(cw / 2, ch * .5); c.scale(u * (1 + p * .5), u * (1 + p * .5)); c.globalAlpha = Math.min(1, p * 3); c.font = '900 110px Pretendard, sans-serif'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = L.edge; c.fillStyle = L.goal; const w = String(Math.ceil(view.count)); c.strokeText(w, 0, 38); c.fillText(w, 0, 38); c.restore(); }
  if (s.won) { const a = t - s.won; if (a < 3) for (let i = 0; i < 70; i++) { const y = -20 + a * (150 + (i * 37) % 160) - (i * 53) % 90; c.save(); c.translate((i * 71) % cw + Math.sin(a * 3 + i) * 14, y); c.rotate(a * 4 + i); c.fillStyle = COLORS[i % 10]; c.fillRect(-4, -2.5, 8, 5); c.restore(); } }
  if (s.won && s.places) { // 등수를 정한 판: 등수와 이름을 한 줄씩(여섯 줄까지, 나머지는 몇 명인지만)
    const a = t - s.won, z = u * Math.min(1, a * 6) * (1 + Math.max(0, .25 - a) * 1.2), rows = s.wins.length > 6 ? s.wins.slice(0, 5) : s.wins, more = s.wins.length - rows.length, size = rows.length > 1 ? 20 : 28, gap = size + 8, h = 42 + (rows.length + (more ? 1 : 0)) * gap; c.save(); c.translate(cw / 2, 30 * u); c.scale(z, z); c.font = '900 ' + size + 'px Pretendard, sans-serif';
    const line = rows.map((r) => r.place + '등 ' + r.name), wide = Math.max(...line.map((v) => c.measureText(v).width)), w = Math.max(170, Math.min(316, wide + 48)); c.fillStyle = rows[0].color; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.beginPath(); c.roundRect(-w / 2, 0, w, h, 22); c.fill(); c.stroke(); c.fillStyle = '#FFFFFF'; c.font = '900 18px Pretendard, sans-serif'; c.fillText('WIN', 0, 27);
    c.font = '900 ' + size + 'px Pretendard, sans-serif'; line.forEach((v, i) => c.fillText(v, 0, 32 + (i + 1) * gap - 6, w - 28)); if (more) c.fillText('외 ' + more + '명', 0, 32 + (rows.length + 1) * gap - 6); c.restore(); }
  else if (s.won) { const a = t - s.won, o = s.win, z = u * Math.min(1, a * 6) * (1 + Math.max(0, .25 - a) * 1.2); c.save(); c.translate(cw / 2, 74 * u); c.scale(z, z); c.font = '900 32px Pretendard, sans-serif'; const q = Math.min(1, 220 / c.measureText(o.name).width), w = Math.max(170, c.measureText(o.name).width * q + 64); c.fillStyle = o.color; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.beginPath(); c.roundRect(-w / 2, -44, w, 88, 22); c.fill(); c.stroke(); c.fillStyle = '#FFFFFF'; c.font = '900 20px Pretendard, sans-serif'; c.fillText('WIN', 0, -18); c.scale(q, q); c.font = '900 32px Pretendard, sans-serif'; c.fillText(o.name, 0, 24 / q); c.restore(); }
}
// 판마다 하나씩 있는 큰 기믹
function big(c, s, L, cam, vh) {
  const g = s.act, t = s.t; if (!g) return; const age = t - g.t;
  if (s.b.big === 'paw') { const d = g.side, x = g.x, wob = age < 1 ? Math.sin(age * 40) * 2 : 0; if (age < 1) { c.fillStyle = 'rgba(242,201,76,' + (.1 + .1 * Math.sin(age * 18)) + ')'; c.fillRect(0, g.y - 34, 360, 68); }
    c.strokeStyle = '#F4A259'; c.lineCap = 'butt'; c.lineWidth = 42; stroke(c, d > 0 ? -60 : 420, g.y + wob, x, g.y + wob); c.strokeStyle = '#D97F35'; c.lineWidth = 7; for (let i = 1; i < 6; i++) stroke(c, x - d * (30 + i * 34), g.y - 21 + wob, x - d * (30 + i * 34), g.y - 4 + wob); c.lineCap = 'round';
    c.fillStyle = '#FFF4E6'; dot(c, x, g.y + wob, 31); for (const q of [-20, 0, 20]) dot(c, x + d * (24 - Math.abs(q) * .3), g.y + q + wob, 12); c.fillStyle = '#F08FA6'; dot(c, x - d * 2, g.y + wob, 12); for (const q of [-20, 0, 20]) dot(c, x + d * (26 - Math.abs(q) * .3), g.y + q + wob, 5.5);
  } else if (s.b.big === 'whale') { const d = g.side, x = g.x, y = g.y + Math.sin(age * 4) * 4; c.fillStyle = '#2F6FB5'; c.beginPath(); c.ellipse(x, y, 78, 38, 0, 0, 7); c.fill(); poly(c, x - d * 62, y - 6, x - d * 112, y - 36, x - d * 98, y, x - d * 112, y + 26); c.fillStyle = '#DCEFFA'; c.beginPath(); c.ellipse(x + d * 8, y + 17, 62, 19, 0, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; dot(c, x + d * 46, y - 8, 7); c.fillStyle = '#15171C'; dot(c, x + d * 48, y - 8, 4); c.strokeStyle = '#174A80'; c.lineWidth = 3; c.beginPath(); c.arc(x + d * 56, y + 4, 12, d > 0 ? .3 : 1.4, d > 0 ? 1.7 : 2.8); c.stroke();
    if (!g.blown && g.in.length) { c.font = '800 16px Pretendard, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.fillText(g.in.length + '명', x - d * 8, y - 8); }
    if (g.blown && t - g.blown < .9 && g.in.length) { c.strokeStyle = 'rgba(220,246,255,.9)'; c.lineWidth = 6; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(x, y - 38); c.quadraticCurveTo(x + q * 16, y - 120, x + q * 46, y - 92 - (q ? 0 : 50)); c.stroke(); } }
  } else if (s.b.big === 'snow') { c.fillStyle = '#9CC8DF'; dot(c, g.x, g.y, g.r + 3); c.fillStyle = '#FFFFFF'; dot(c, g.x, g.y, g.r); c.strokeStyle = '#B9DCEC'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(g.x, g.y, g.r * (.35 + i * .2), g.spin + i * 2, g.spin + i * 2 + 1.5); c.stroke(); }
  } else if (s.b.big === 'bang') { const p = Math.min(1, age / 2.4), q = 16 + p * 34 + Math.sin(t * 20) * 2; for (let i = 0; i < 5; i++) { c.strokeStyle = ['#FFD23F', '#FF7A9A', '#A48BFF', '#5CE1C6', '#FFFFFF'][i]; c.lineWidth = 3; c.globalAlpha = .75; c.beginPath(); c.ellipse(g.x, g.y, q * (1.5 + i * .35), q * (.9 + i * .3), t * (1 + i * .3), 0, 5); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#000000'; dot(c, g.x, g.y, q); c.strokeStyle = '#FFD23F'; c.lineWidth = 3; c.beginPath(); c.arc(g.x, g.y, q, 0, 7); c.stroke(); }
}

// "먼치x50, 밤톨" → 먼치 구슬 50개와 밤톨 구슬 하나. 쉼표나 줄 바꿈으로 나눔
function parse(text) {
  const count = new Map();
  for (const part of String(text).split(/[,，\n]/)) { const raw = part.trim(); if (!raw) continue; const m = raw.match(/^(.*\S)\s*[xX*×]\s*(\d+)\s*개?$/), name = m ? m[1] : raw, n = m ? Number(m[2]) : 1; if (n > 0) count.set(name, Math.min(1e15, (count.get(name) || 0) + n)); }
  return [...count].map(([name, n]) => ({ name, n }));
}

// 구슬이 CAP개보다 많으면 그 씨앗으로 뽑힌 CAP개만 남긴 명단. 청취자 페이지에는 이것만 보내요(긴 명단도 짧게).
export function pack(rows, seed) {
  if (rows.reduce((n, g) => n + g.n, 0) <= CAP) return rows;
  const count = new Map(); for (const o of create(rows, seed, 'roof', false).rows) count.set(o.name, (count.get(o.name) || 0) + 1);
  return [...count].map(([name, n]) => ({ name, n }));
}

// 앞의 셋 둘 하나에 걸리는 시간(초)
export const COUNT_SEC = 3 / 1.7;
const CLOSE = (s) => (s.places ? !until(s) : !s.last || s.left < 4) && s.rows.some((o) => !o.rank && !o.hold && o.y > s.b.arena && FIN[s.b.kind].hot(s, s.end, o));
// 보여 주는 빠르기: 마지막 구슬이 골인하기 바로 앞에서는 느리게. 판의 상태만 보고 정해서 모두 같은 때에 끝나요.
export const tempo = (s) => s.won ? (s.t - s.won < .5 ? .35 : .9) : CLOSE(s) ? .45 : .9;
export const STEP_SEC = DT;
// 마지막 사람까지 골인한 판도 당첨 표와 색종이가 다 나온 뒤에 멈춰요
const over = (s) => !!s.won && !alive(s).length && s.t - s.won > 3;

// 당첨된 사람들. 등수를 정하지 않은 판은 place 가 0
export const winners = (s) => s.places ? s.wins.map(({ name, place }) => ({ name, place })) : s.win ? [{ name: s.win.name, place: 0 }] : [];
// '1, 3, 5 ~ 7' → [1, 3, 5, 6, 7]. 같은 등수는 한 번만, 작은 차례로. '1.5' · '3~'처럼 알 수 없는 것이 섞이면 아무것도 더하지 않는다
export function parsePlaces(text) {
  const out = new Set(), line = String(text).replace(/(\d)\s*등/g, '$1 ').replace(/\s*[~\-]\s*/g, '~');
  if (/\d\.\d/.test(line)) return [];
  for (const part of line.split(/[^0-9~]+/)) { if (!/\d/.test(part)) continue; const m = part.match(/^(\d{1,4})(?:~(\d{1,4}))?$/); if (!m) return []; const a = +m[1], z = +(m[2] ?? m[1]); for (let n = Math.min(a, z); n <= Math.max(a, z); n++) if (n > 0 && n <= CAP) out.add(n); }
  return [...out].sort((a, z) => a - z);
}

// 화면 하나에 판 하나. play(지난 초)를 부르면 그만큼 지난 자리부터 시계에 맞춰 굴러가요(늦게 들어온 사람도 같은 장면).
export function mount(cv, opt = {}) {
  let s = null, raf = 0, dead = false, from = null, clock = 0, won = 0, top = '', cheer = false, said = 0, seen = 0;
  const view = { cam: 0, jump: true, z: 1, count: 0 };
  const now = () => performance.now() / 1000;
  const tell = () => {
    if (s.out.length !== seen) { seen = s.out.length; opt.onOut?.(s.out.map((o) => ({ name: o.name, color: o.color, rank: o.rank }))); }
    if (s.win && !cheer) { cheer = true; opt.onWin?.(s.win.name, winners(s), COUNT_SEC + won); }   // 셋째: 굴린 지 몇 초에 골인했는지(엔진의 winMs 와 같은 셈)
  };
  const ahead = () => {
    if (!opt.onLead || s.win || !s.last && !s.places && s.out.length) return;
    const list = s.places ? alive(s).filter((o) => !s.came.has(o.name)) : alive(s); if (!list.length) return;
    const o = most(list, s.last ? -1 : 1); const place = s.places ? s.came.size + 1 : 0, key = place + o.name; if (key !== top) { top = key; opt.onLead(o.name, place); }
  };
  const frame = () => {
    raf = 0; if (dead || !s) return;
    if (from === null) { draw(cv, s, view); return; }
    const at = now() - from;
    if (at < COUNT_SEC) { view.count = Math.min(3, Math.max(.001, (COUNT_SEC - at) * 1.7)); draw(cv, s, view); again(); return; }
    view.count = 0;
    const goal = at - COUNT_SEC, late = goal - clock > 1.5, stop = performance.now() + (late ? 90 : 26);
    while (clock < goal && !over(s)) { const k = tempo(s); step(s); clock += DT / k; if (s.win && !won) won = clock; if (performance.now() > stop) break; }
    if (late) view.jump = true;
    view.z += ((!s.won && tempo(s) < .7 ? 1.12 : 1) - view.z) * .09;
    tell(); if (now() - said > .25) { said = now(); ahead(); }
    draw(cv, s, view); if (!over(s)) again();
  };
  const again = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const reset = (names, seed = 1, kind = 'roof', last = false, places = null) => {
    from = null; clock = won = 0; cheer = false; top = ''; seen = 0; Object.assign(view, { cam: 0, jump: true, z: 1, count: 0 });
    s = create(names, seed, kind, last, places); again();
  };
  const ro = new ResizeObserver(again); ro.observe(cv); redraw.add(again);
  document.fonts?.load('900 20px Pretendard').then(again, () => {});
  return {
    reset, over: () => !!s && over(s),
    play(ago = 0) { from = now() - ago; again(); },
    redraw: again,
    destroy() { dead = true; redraw.delete(again); cancelAnimationFrame(raf); ro.disconnect(); }
  };
}
export { parse, CAP, create, step, draw, COLORS, KINDS, LOOK };
