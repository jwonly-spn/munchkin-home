// 먼치킨 모바일 — 놀이 탭(시안 17)과 통장 · 주기 창(시안 18).
// 놀이: 줄의 차례 · 켜짐 · [시작] 가능 여부는 무무 놀이 목록(screens/play-list.js)이 그린 것을 그대로 읽어요.
//   그래서 무무와 같은 규칙(방송 중만 · 다른 놀이 중 · 꺼짐 · 이용권)이 그대로 따라와요. 누르는 것도 무무 단추를 대신 눌러요(quick: · open: · flip:).
// 통장: 무무 통장 · 청취자 화면과 같은 엔진 길(/api/live-records action=directory · editPerson kind:'grant')로 보내요.
//   돈 계산은 하지 않아요. 잔액은 엔진이 돌려준 새 값으로만 바꿔요.
import * as C from './commands.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// 확인을 열 때 화면에 있던 판만 끝내요. 확인 뒤 새 판 번호를 다시 가져오지 않아요.
export const sameGame = (request, current, room) =>
  !!request?.round && request.room === room && request.key === current?.key && request.round === current.round;

// ── 놀이 ──
// ‘내가 시작하는’ 놀이의 시작 명령어. 엔진 명령어 목록(command-help)에 있을 때만 보여요(DJ가 바꾼 이름 그대로).
const START = {chosung: ['!초성퀴즈', '시작'], updown: ['!업다운', '시작'], ox: ['!OX', '시작'], balance: ['!밸런스', '시작'], teams: ['!팀전', '시작'], draw: ['!추첨', ''], russian: ['!시작', '']};
export function startCmd(list, id) {
  const s = START[id];
  if (!s) return '';
  const r = C.pick(list, s[0], s[1]);
  return r ? r[0] : '';
}

/** 무무 놀이 목록(.plist)에서 줄을 읽어요. names: {id: 이름}(play-catalog.js). */
export function readPlay(box, names = {}) {
  if (!box) return null;
  const groups = [];
  let cur = null;
  const main = box.querySelector(':scope > main') || box;
  for (const el of main.children) {
    if (el.tagName === 'H2') { cur = {title: el.textContent.trim(), rows: []}; groups.push(cur); continue; }
    if (!el.classList.contains('plGrid')) continue;
    if (!cur) { cur = {title: '', rows: []}; groups.push(cur); }
    for (const a of el.querySelectorAll(':scope > .plGame')) {
      const open = a.querySelector('.plOpen');
      const id = (open?.dataset.act || '').replace(/^open:/, '');
      if (!id) continue;
      const sw = a.querySelector('.plSwitch');
      const small = a.querySelector('.plAmbient .plOpen small, .plOpen > span > small');
      cur.rows.push({
        id,
        name: names[id] || a.querySelector('b')?.textContent.trim() || id,
        host: a.classList.contains('plHost'),
        off: a.classList.contains('off'),
        live: a.classList.contains('live'),
        fav: a.querySelector('.plStar')?.getAttribute('aria-pressed') ?? null,
        start: !!a.querySelector(`[data-act="quick:${CSS.escape(id)}"]`),
        cmd: small ? small.textContent.trim() : '',
        tier: a.querySelector('.plusLabel')?.textContent.trim() || '',
        sw: sw ? {on: sw.getAttribute('aria-checked') === 'true', off: sw.disabled} : null
      });
    }
  }
  // 목록 위쪽: 찾는 말 · 모두/내 놀이 · 지금 하는 놀이 · 전해 줄 선물(무무 목록 그대로)
  const gift = box.querySelector('.giftCall');
  groups.top = {
    q: box.querySelector('.plFind input')?.value || '',
    tabs: [...box.querySelectorAll('.plTabs [data-pl]')].map((b) => ({act: b.dataset.pl, text: b.textContent.trim(), on: b.getAttribute('aria-pressed') === 'true'})),
    now: [...box.querySelectorAll('.plNow > article')].map((a) => ({
      id: (a.querySelector('[data-act^="open:"]')?.dataset.act || '').slice(5), end: a.querySelector('[data-act^="finish:"]')?.dataset.act || '',
      name: a.querySelector('b')?.textContent.trim() || '', text: a.querySelector('span')?.textContent.trim() || ''})),
    gifts: gift && !gift.hidden ? gift.querySelector('b')?.textContent.trim() || '' : '',
    empty: main.querySelector('.plEmpty p')?.textContent.trim() || ''
  };
  return groups;
}

/** 휴대폰 목록에서 누른 것과 같은 무무 단추. ‘pl:’은 보기 · 찾기 지우기, ‘gifts’는 전해 줄 선물이에요. */
export function target(box, act) {
  if (!box) return null;
  if (act === 'gifts') return box.querySelector('.giftCall');
  if (act.startsWith('pl:')) return box.querySelector(`[data-pl="${CSS.escape(act.slice(3))}"]`);
  return box.querySelector(`[data-act="${CSS.escape(act)}"]`);
}

/** 놀이 화면의 [작은 창]을 꺼 둔 놀이인지(무무 작은 창과 같은 기억). */
export function pipOn(id) {
  try { const off = JSON.parse(localStorage.getItem('jun.mumu.game-pip.off')); return !(Array.isArray(off) && off.includes(id)); } catch { return true; }
}

/** 놀이 찾기: 휴대폰 칸에 적은 말을 무무 찾기 칸에 그대로 넣어요(찾는 규칙이 하나예요). */
export function findPlay(box, q) {
  const i = box?.querySelector('.plFind input');
  if (!i || i.value === q) return;
  i.value = q; i.dispatchEvent(new Event('input', {bubbles: true}));
}

/** 놀이 탭 그리기. 찾는 말을 적는 동안에는 적는 칸을 다시 만들지 않아요(한글이 끊기지 않게). */
export function paintPlay(view, html, top) {
  if (html === view.mLast) return;
  view.mLast = html;
  const y = view.scrollTop, typing = view.querySelector('[data-in=game]');
  if (typing && typing === typing.ownerDocument.activeElement) {
    const tmp = view.ownerDocument.createElement('div'); tmp.innerHTML = html;
    const old = view.querySelector('#mPlays'), now = tmp.querySelector('#mPlays');
    if (old && now) { old.replaceWith(now); view.scrollTop = y; return; }
  }
  view.innerHTML = html; view.scrollTop = top ? 0 : y;
}

/** 시안 17: 줄마다 그림 · 이름 · 명령어 복사 · 오른쪽 단추. */
// 못 누르는 [시작]의 까닭. 무무 목록이 [시작]을 안 그린 까닭(방송 전 · 하는 중 · 꺼짐)을 말하고, 그 밖(이용권 등)은 설정을 보게 해요.
export function whyNot(g, onAir) {
  if (!onAir) return '방송 중에만 시작할 수 있어요.';
  if (g.live) return '지금 하는 중이에요.';
  if (g.off) return '꺼져 있어요. 그림을 눌러 켜 주세요.';
  return '지금은 시작할 수 없어요. 그림을 눌러 이용권과 설정을 확인해 주세요.';
}
export function playHtml(groups, {list = [], pic, I, onAir = false}) {
  const cp = (c) => `<button class="cp" data-copy="${esc(c)}" aria-label="${esc(c)} 명령어 복사"><span>${esc(c)}</span>${I.Copy}</button>`;
  const row = (g) => {
    const cmd = g.host ? startCmd(list, g.id) : g.cmd.split('\n')[0];
    const right = g.host
      ? `<button class="go" data-play="quick:${esc(g.id)}" aria-label="${esc(g.name)} 시작"${g.start ? '' : ` aria-disabled="true" data-why="${esc(whyNot(g, onAir))}"`}>시작</button>`
      : g.sw ? `<button class="sw" role="switch" data-play="flip:${esc(g.id)}" aria-checked="${g.sw.on}" aria-label="${esc(g.name)} 켜기"${g.sw.off ? ' disabled' : ''}><i></i></button>` : '';
    const tag = g.live ? '<em class="on">하는 중</em>' : g.off && g.host && !g.start ? '<em>꺼짐</em>' : '';
    const more = `<button class="more" data-play="more:${esc(g.id)}" aria-label="${esc(g.name)} 더 보기">${I.Ellipsis}</button>`;
    // 무무처럼 그림 모서리의 별을 한 번 눌러 [내 놀이]에 넣고 빼요.
    const star = g.fav == null ? '' : `<button class="star" data-play="fav:${esc(g.id)}" aria-pressed="${g.fav}" aria-label="${esc(g.name)} 내 놀이"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z"/></svg></button>`;
    return `<li${g.off ? ' class="off"' : ''}><button class="pic" data-play="open:${esc(g.id)}" aria-label="${esc(g.name)} 설정 열기">${pic(g.id)}</button>${star}<div><div class="nm"><b>${esc(g.name)}</b>${tag}</div>${cmd ? cp(cmd) : ''}</div><div class="side">${right}${more}</div></li>`;
  };
  const t = groups.top || {q: '', tabs: [], now: [], gifts: '', empty: ''};
  const now = t.now.map((n) => `<li><button class="pic" data-play="open:${esc(n.id)}" aria-label="${esc(n.name)} 화면 열기">${pic(n.id)}</button><div><b>${esc(n.name)}</b>${n.text ? `<small>${esc(n.text)}</small>` : ''}</div><button class="go" data-play="${esc(n.end)}">끝내기</button></li>`).join('');
  const tabs = t.tabs.length ? `<div class="seg" role="group" aria-label="보기">${t.tabs.map((b) => `<button data-play="pl:${esc(b.act)}" aria-pressed="${b.on}">${esc(b.text)}</button>`).join('')}</div>` : '';
  const none = t.empty ? `<div class="none"><p>${esc(t.empty)}</p><button class="btn out" data-play="pl:${t.q ? 'clear' : 'tab:all'}">전체 놀이 보기</button></div>` : '';
  return `<main><div class="head"><h1>놀이</h1><div class="side">${t.gifts ? `<button class="link" data-play="gifts">${I.Gift}전해 줄 선물 ${esc(t.gifts)}</button>` : ''}<button class="more" data-play="options" aria-label="방송 종류별 설정">${I.Ellipsis}</button></div></div>
  <label class="field">${I.Search}<input type="search" enterkeyhint="search" placeholder="놀이 찾기 (퀴즈, 추첨…)" aria-label="놀이 찾기" data-in="game" value="${esc(t.q)}" autocomplete="off"></label><div id="mPlays">${now ? `<ul class="games now" aria-label="지금 하는 놀이">${now}</ul>` : ''}${tabs}${none}${groups.map((s) => s.rows.length ? `${s.title ? `<h2 class="gTitle">${esc(s.title)}</h2>` : ''}<ul class="games">${s.rows.map(row).join('')}</ul>` : '').join('')}</div></main>`;
}

// ── 통장 ──
// [이름, 단위, 엔진 unit(people.js units: 0 포인트 · 1 통장 스푼 · 2 복권), 명령어, 명령어 뒤(닉네임 · 수량 자리), 한 번에 늘리는 수]
export const KINDS = [
  ['통장 스푼', '스푼', 1, '!통장관리', '지급 닉네임 스푼', 10],
  ['포인트', '포인트', 0, '!포인트지급', '닉네임 수량', 10],
  ['복권', '장', 2, '!복권지급', '닉네임 수량', 1]
];
export function giveCmd(list, k, name, qty) {
  const [, , , base, tail] = KINDS[k];
  const r = C.pick(list, base, tail);
  if (!r) return '';
  return r[0].replace(/수량$|스푼$/, String(qty)).replace('닉네임', name);
}
// 마지막 방문(people.js 와 같은 p.last). 오늘이면 시각, 어제, 그 전은 날짜.
export function lastText(p, now = Date.now()) {
  if (p.present) return '지금 듣는 중';
  const t = Number(p.last) || Date.parse(p.last);
  if (!t) return '';
  const d = new Date(t), n = new Date(now);
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(n) - day(d)) / 864e5);
  if (diff === 0) return `오늘 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (diff === 1) return '어제';
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
export const peopleOf = (book) => (Array.isArray(book?.rows) ? book.rows : []).filter((p) => !p.guest && p.number != null)
  .sort((a, b) => (b.balance || 0) - (a.balance || 0));
/** 고른 사람을 지금 목록에서 다시 찾아요. 줄 번호(number)는 새 목록마다 밀릴 수 있어서 안 바뀌는 id 로 봐요. 없으면 null */
export const personOf = (book, id) => (id == null ? null : peopleOf(book).find((p) => String(p.id) === String(id)) || null);
/** 봇 청취자 줄 가운데 번호 · 이름 · 고유닉이 모두 그 사람(p)인 줄. 하나라도 다르면 null (줄 번호만 같은 다른 사람을 열지 않아요) */
export const rowOf = (buttons, p) => [...buttons].find((b) => b.dataset.do === 'person:' + p.number
  && same(b.querySelector('.grow b')?.firstChild?.textContent, p.nickname)
  && same(b.querySelector('.personTag')?.textContent, p.tag ? '@' + p.tag : '')) || null;
const same = (a, b) => String(a || '').trim() === String(b || '').trim();

/**
 * 주기 한 번. 엔진 길과 몸통은 무무 people.js grant() 그대로예요.
 * - 답이 오기 전 또 누르면 같은 약속을 돌려줘요(한 번만 가요).
 * - 실패하면 같은 요청 번호를 남겨 다음에 눌렀을 때 엔진이 두 번 주지 않아요(무무 pendingGrants 와 같아요).
 * - 답을 못 받은 채 화면을 닫아도 번호를 계정마다 휴대폰에 남겨요. 다시 열고 같은 것을 누르면 같은 번호로 보내요.
 * - 성공하면 엔진이 준 새 통장 자료를 돌려줘요. 화면 잔액은 그 값으로만 바꿔요.
 */
const LEFT = (acc) => 'munchkin.give.' + acc, LEFT_MS = 24 * 3600000, SURE_MS = 10 * 60000, LEFT_MAX = 50;
export function makeGiver(send, uuid = () => crypto.randomUUID(), who = () => null, now = Date.now) {
  const pending = new Map();
  // 앞 화면이 남긴 줄 {열쇠: [보낼 것, 누른 때]}. 읽지 못하거나 저장하지 못하면 이 화면 동안만 기억해요
  const left = () => {
    try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(LEFT(who()))) || {}).filter(([, r]) => Array.isArray(r) && r[0]?.requestId && now() - r[1] < LEFT_MS)); } catch { return {}; }
  };
  const keep = (acc, change) => {
    if (acc == null || acc !== who()) return;
    try {
      const rows = left(); change(rows);
      const list = Object.entries(rows).slice(-LEFT_MAX);
      if (list.length) localStorage.setItem(LEFT(acc), JSON.stringify(Object.fromEntries(list))); else localStorage.removeItem(LEFT(acc));
    } catch { /* 이 화면 동안만 */ }
  };
  let running = null;
  return {
    get busy() { return !!running; },
    /** 새로 받은 목록에 영수증이 있는(이미 들어간) 주기는 끝난 것으로 해요. 그래야 같은 금액을 정말 한 번 더 줄 수 있어요. 끝난 것들을 [{id, unit, amount}] 로 */
    settle(book) {
      const got = new Set((book?.logs || []).map((r) => r?.receipt).filter(Boolean)), done = [], drop = [];
      if (!running) for (const [key, b] of pending) if (got.has('studio:' + b.requestId)) { pending.delete(key); drop.push(key); done.push({id: JSON.parse(key)[0], unit: b.unit, amount: b.amount}); }
      // 앞 화면에서 들어간 주기는 10분 동안 남겨 둬요. DJ가 못 준 줄 알고 바로 다시 눌러도 한 번만 들어가요
      if (!running) for (const [key, [b, at]] of Object.entries(left())) if (!pending.has(key) && now() - at >= SURE_MS && got.has('studio:' + b.requestId)) drop.push(key);
      if (drop.length) keep(who(), (rows) => { for (const key of drop) delete rows[key]; });
      return done;
    },
    give(book, p, k, amount) {
      if (running) return running;
      const unit = KINDS[k][2];
      // 기록 이름(generation)과 줄 번호는 넣지 않아요. 일꾼이 새로 뜨면 바뀌어서, 이미 들어간 주기를 새 번호표로 또 보내게 돼요
      const key = JSON.stringify([p.id, unit, amount]);
      const acc = who(), body = pending.get(key) || left()[key]?.[0] || {unit, amount, mode: 'add', memo: '', requestId: uuid(), expected: p.balance};
      const forget = () => { pending.delete(key); keep(acc, (rows) => { delete rows[key]; }); };
      pending.set(key, body); keep(acc, (rows) => { rows[key] = [body, now()]; });
      running = (async () => {
        try {
          const res = await send('editPerson', {generation: book.generation, liveId: book.liveId, kind: 'grant', ...body, number: p.number, id: p.id});
          forget();
          return res;
        } catch (e) {
          if (e && e.code === 'BALANCE_CHANGED') forget();
          throw e;
        } finally { running = null; }
      })();
      return running;
    }
  };
}

/** 지금 보는 놀이 화면(.stg-놀이)이 도는 놀이의 것인가. 다른 놀이도 돌면 아니라고 해요(그 띠는 보여야 해요) */
export function watching(classes, rows) {
  const at = classes.find((c) => c.startsWith('stg-'))?.slice(4);
  const going = (rows || []).filter((r) => (r?.v ? !r.v.done : r?.on));
  return Boolean(at) && going.length > 0 && going.every((r) => r.id === at);
}

export function bankHtml({book, error, q, I}) {
  const rows = peopleOf(book).filter((p) => !q || String(p.nickname || p.tag || '').toLowerCase().includes(q.toLowerCase()));
  const body = error ? `<div class="none"><p>${esc(error)}</p><button class="btn out" data-act="bankLoad">다시 불러오기</button></div>`
    : !book ? '<p class="rest mLate">통장을 불러오는 중이에요.</p>'
    : !rows.length ? `<p class="rest">${q ? `‘${esc(q)}’ 청취자가 없어요.` : '아직 통장에 청취자가 없어요.'}</p>`
    : `<ul class="people">${rows.slice(0, 200).map((p) => `<li><button data-act="person" data-arg="${esc(p.id)}"><div><b>${esc(p.nickname || p.tag || '청취자')}</b>${lastText(p) ? `<small>${esc(lastText(p))}</small>` : ''}</div><strong class="num">${Number(p.balance || 0).toLocaleString('ko-KR')}스푼</strong>${I.ChevronRight}</button></li>`).join('')}</ul>`;
  return `<main><div class="head"><h1>통장</h1><button class="link" data-act="bankMore">등급과 이자${I.ChevronRight}</button></div>
  <label class="field">${I.Search}<input placeholder="이름 찾기" aria-label="이름 찾기" data-in="name" value="${esc(q)}" autocomplete="off"></label><div id="mPeople">${body}</div></main>`;
}

/** old: 지난 목록이 보이는 중이라 [주기]만 잠깐 잠가요(새 목록이 오면 풀려요) */
export function giveSheet({p, k, qty, list, busy, old = false, error, I}) {
  const [label, unit] = KINDS[k];
  const name = p.nickname || p.tag || '청취자';
  const cmd = giveCmd(list, k, name, qty);
  const cp = cmd ? `<button class="cp" data-copy="${esc(cmd)}" aria-label="${esc(cmd)} 명령어 복사"><span>${esc(cmd)}</span>${I.Copy}</button>` : '';
  return `<h2 style="overflow-wrap:anywhere">${esc(name)}님께 주기</h2><p>통장에 ${Number(p.balance || 0).toLocaleString('ko-KR')}스푼이 있어요.</p>
  <div class="seg" role="group" aria-label="줄 것">${KINDS.map((x, i) => `<button data-act="kind" data-arg="${i}" aria-pressed="${i === k}"${busy ? ' disabled' : ''}>${x[0]}</button>`).join('')}</div>
  <div class="qty"><button data-act="qty" data-arg="-1" aria-label="줄이기"${busy ? ' disabled' : ''}>−</button><b class="num">${qty}${unit}</b><button data-act="qty" data-arg="1" aria-label="늘리기"${busy ? ' disabled' : ''}>+</button></div>
  ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
  <div class="pair"><button data-act="give"${busy ? ' disabled aria-busy="true"' : old ? ' disabled' : ''}>${busy ? '주는 중…' : `${label} 주기`}</button>${cp}</div>
  <div class="acts" style="margin-top:10px"><button class="btn" data-act="close">닫기</button></div>`;
}
