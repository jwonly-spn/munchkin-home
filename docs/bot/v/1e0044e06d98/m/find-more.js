// 전체 메뉴 찾기에서 바로 가기(2026-12-24): 화면 안쪽의 칸까지 말로 찾고, 누르면 그 칸이 열린 채로 가요.
//  봇의 찾기(bbang/screens/find.js)는 화면 이름까지만 찾아요. 여기서는 그 창에 줄을 더하고, 옮겨 가는 일은 봇의 줄을 대신 눌러서 해요.
//  그래서 이용권 안내 · 최근에 쓴 기능은 봇과 같아요. 지우기 · 주기 같은 마지막 단추는 대신 누르지 않아요.
import {search} from '../bbang/screens/find.js';

const MAX = 6, WAIT = 6000;
const clean = (s) => String(s || '').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎ!%]/g, '');
const JOSA = /(으로|에서|에게|을|를|이|가|은|는|의|에|로|도|와|과)$/;
const ASK = /(해주세요|하고싶어요|하고싶어|어디있어|어디서|어떻게|찾아줘|보여줘|알려줘|해줘|어디|하는법|하기|좀)$/;
const cut = (w) => { const a = clean(w).replace(ASK, ''), b = a.replace(JOSA, ''); return b.length > 1 ? b : a; };
export const words = (q) => { const all = String(q || '').split(/[\s·,/]+/).map(cut).filter(Boolean); return all.length ? all : [clean(q)].filter(Boolean); };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export const readWays = (rows) => rows.map(([id, place, main, more, to, press, at]) => {
  const list = (s) => (s ? s.split('|') : []);
  const w = {id, place, main: list(main), more: list(more), to, press: list(press), at: list(at)};
  w.placeKey = clean(place); w.keys = [...w.main, ...w.more].map(clean); w.all = w.placeKey + ' ' + w.keys.join(' ');
  return w;
});

// 1월에는 키우기가 시즌 3 이라, 봇의 놀이 이름과 맞추고 시즌 2 에만 있던 줄은 빼요
const S2_ONLY = /^(?:놀이-키우기-0[1-5]|키우기-02|보스-0[12])$/;
const S3_START = Date.parse('2027-01-01T00:00:00+09:00');
export const seasonRows = (rows, now = Date.now()) => (now < S3_START ? rows
  : rows.filter(([id]) => !S2_ONLY.test(id)).map((r) => r.map((s) => s.replace(/키우기 시즌 2/g, '키우기 시즌 3').replace(/^시즌2$/, '시즌3'))));

/** 낱말이 모두 들어 있는 줄만. 말과 똑같은 줄이 앞이에요. */
function score(w, toks, whole) {
  let sum = 0, best = -1, bestAt = 0;
  for (const t of toks) {
    let top = w.placeKey === t ? 24 : w.placeKey.includes(t) ? 16 : 0;
    w.keys.forEach((k, i) => {
      const s = k === t ? 40 : k.startsWith(t) ? 30 - Math.min(12, k.length - t.length) : k.includes(t) ? 20 - Math.min(10, k.length - t.length) : 0;
      const v = s && i < w.main.length ? s + 4 : s;
      if (v > best && v) { best = v; bestAt = i; }
      top = Math.max(top, v);
    });
    if (!top) return null;
    sum += top;
  }
  if (w.keys.includes(whole)) sum += 40;
  if (w.placeKey + w.keys[bestAt] === whole) sum += 40;
  return {sum: sum / toks.length + toks.length * 5, i: best > 0 ? bestAt : 0, hit: best > 0};
}

/** 찾는 말 → 바로 갈 줄. people 은 [번호, 이름], plays 는 [id, 이름] */
export function findWays(ways, q, {people = [], plays = [], max = MAX} = {}) {
  const whole = clean(q);
  if (!whole) return [];
  const toks = words(q), out = [];
  // 이름이 통째로 들었거나(고래밥메모), 낱말이 이름의 앞부분(초성 → 초성 퀴즈)이면 그 사람 · 그 놀이예요
  const named = (list) => {
    const all = list.map(([id, name]) => ({id, name, k: clean(name)})).filter((x) => x.k.length > 1);
    const full = all.filter((x) => whole.includes(x.k)).sort((a, b) => b.k.length - a.k.length)[0];
    if (full) return {...full, sure: true, rest: whole === full.k ? [] : words(String(q).split(/\s+/).map((t) => (full.k.includes(clean(t)) ? '' : clean(t).replace(full.k, ''))).join(' ')).filter((t) => !full.k.includes(t) && t !== whole)};
    const head = toks.find((t) => t.length > 1 && all.some((x) => x.k.startsWith(t)));
    const part = head && all.find((x) => x.k.startsWith(head));
    return part ? {...part, sure: false, rest: toks.filter((t) => t !== head)} : null;
  };
  const who = named(people), play = named(plays), mine = (w, n) => (n.rest.length ? score(w, n.rest, n.rest.join('')) : null);
  for (const w of ways) {
    const isWho = w.to.startsWith('#who'), isMore = w.to === '#more';
    let s = null, on = null;
    if (isWho && who) { s = w.to === '#who:' && !who.rest.length ? {sum: who.sure ? 60 : 0, i: 0} : mine(w, who); if (s) { s.sum += 60; on = who; } }
    if (!s && isMore && play) { s = mine(w, play); if (s) { s.sum += 20; on = play; } }
    s ||= score(w, toks, whole);
    if (!s) continue;
    const label = (s.i < w.main.length && w.main[s.i]) || w.main[0];
    if (w.to === '#stay') s.sum -= 30; // 지금 보는 창 안내는 맨 뒤
    out.push({w, main: !!on || s.i < w.main.length && s.hit || w.placeKey.includes(toks[0]), sum: s.sum, on, name: `${on ? on.name : w.place} · ${label}`, label});
  }
  out.sort((a, b) => b.sum - a.sum);
  const seen = new Set(), rows = [], good = out.filter((r) => r.main).length >= 3; // 이름에 맞은 줄이 넉넉하면 곁말로만 맞은 줄은 빼요
  for (const r of out) {
    if (good && !r.main) continue;
    const key = r.w.to + '|' + r.w.press + '|' + clean(r.label);
    if (seen.has(key)) continue;
    seen.add(key); rows.push(r);
    if (rows.length >= max) break;
  }
  return rows;
}
/** 봇 줄에서 내 줄이 들어갈 자리: 이름이 똑같은 줄(100점 이상) 바로 뒤 */
export const placeOf = (q) => search(q).filter((r) => r.score >= 100).length;

const text = (el) => String(el.textContent || '').replace(/\s+/g, ' ').trim();
const seen = (el) => el.getClientRects().length > 0;
/** 글이 있는 칸: 똑같은 글 → 그 글로 시작 → 그 글이 든 짧은 줄 */
export function spot(box, list) {
  const all = [...box.querySelectorAll('h1,h2,h3,h4,summary,label,legend,button,b,strong')].filter(seen).map((el) => [el, clean(text(el))]);
  for (const say of list.map(clean).filter(Boolean)) {
    const hit = all.find(([, t]) => t === say) || all.find(([, t]) => t.startsWith(say) && t.length < say.length + 14) || all.find(([, t]) => t.includes(say) && t.length < say.length + 24);
    if (hit) return hit[0];
  }
  return null;
}

let turn = 0;
export function mountFindMore({doc = document, hooks, load = () => import('./find-ways.js')}) {
  let ways = null, was, read = () => {}; // 켜 둔 채 1월 1일 0시를 넘기면 다시 읽어요
  const boxOf = () => doc.querySelector('dialog[open]:has(.menuGroups)');
  const top = () => [...doc.querySelectorAll('dialog[open]')].pop() || null;
  const need = () => load().then((m) => { read = () => { const s3 = Date.now() >= S3_START; if (!ways || s3 !== was) { was = s3; ways = readWays(seasonRows(m.default)); } }; read(); }, () => { load = () => Promise.resolve({default: []}); });

  function paint(box) {
    const input = box.querySelector('.row input'), list = box.querySelector('section');
    if (!input || !list || !input.value.trim() || list.querySelector('[data-m-go]')) return;
    if (!ways) { hooks.loadPeople?.(); void need().then(() => { const b = boxOf(); if (b) paint(b); }); return; }
    read();
    const q = input.value, rows = findWays(ways, q, {people: hooks.people(), plays: hooks.plays()});
    const cmd = hooks.command(q);
    if (!rows.length && !cmd) return;
    if (!list.querySelector('.findRow')) list.innerHTML = '';
    // data-index 는 봇 찾기의 Enter 가 첫 줄에서 찾는 표시예요. 봇 줄 번호와 겹치지 않는 값이에요.
    const row = (attr, name) => `<div class="findRow" ${attr}><button class="plain" data-index="m"><span class="grow">${esc(name)} </span>${hooks.icon}</button></div>`;
    const html = rows.map((r, i) => row(`data-m-go="${i}"`, r.name)).join('') + (cmd ? row('data-m-go="cmd"', `채팅 명령어 · ${cmd}`) : '');
    const at = [...list.children].filter((el) => el.matches('.findRow'))[placeOf(q) - 1];
    if (at) at.insertAdjacentHTML('afterend', html); else list.insertAdjacentHTML('afterbegin', html);
    list.mGo = rows;
    list.querySelectorAll('.sCurrent').forEach((b) => b.classList.remove('sCurrent'));
    list.querySelector('[data-index]')?.classList.add('sCurrent');
  }

  // 봇의 찾기 줄을 대신 눌러요: 이름을 넣으면 봇이 바로 다시 그려요
  function viaBot(box, name) {
    const input = box.querySelector('.row input');
    input.value = name; input.dispatchEvent(new Event('input', {bubbles: true}));
    const b = [...box.querySelectorAll('.findRow:not([data-m-go]) button[data-index]')].find((x) => clean(x.querySelector('.grow')?.firstChild?.textContent) === clean(name));
    b?.click();
    return !!b && !box.open;
  }
  async function until(read, mine) {
    for (const end = Date.now() + WAIT; Date.now() < end && mine === turn;) { const v = read(); if (v) return v; await new Promise((r) => setTimeout(r, 90)); }
    return null;
  }
  const scope = () => top() || (hooks.own() ? doc.querySelector('#mView') : null) || doc.querySelector('#app') || doc.body;
  function pick(step) {
    if (step.startsWith('sel:')) return doc.querySelector(step.slice(4));
    const say = clean(step), all = [...scope().querySelectorAll('button,summary')].filter(seen);
    return all.find((b) => clean(text(b)) === say) || all.find((b) => clean(text(b)).startsWith(say)) || null;
  }
  async function person(id, op, mine) {
    const all = await until(() => doc.querySelector('#audience .pRail [data-do="filter:1"]'), mine);
    if (!all) return;
    if (all.getAttribute('aria-pressed') !== 'true') all.click();
    const find = doc.querySelector('#audience .pRail input[type=search]');
    // 줄 번호는 새 목록마다 밀려요. 안 바뀌는 id 로 새 목록에서 다시 찾고, 화면 줄의 번호 · 이름 · 고유닉이 모두 그 사람일 때만 눌러요
    const p = await hooks.personNow(id);
    if (!p || mine !== turn) return;
    const row = () => hooks.rowOf(doc.querySelectorAll('#audience .pRail [data-do^="person:"]'), p);
    let b = row();
    if (!b && find) { find.value = p.nickname; find.dispatchEvent(new Event('input', {bubbles: true})); }
    b = b || await until(row, mine);
    if (!b) return;
    b.click();
    await new Promise((r) => setTimeout(r, 60)); // 청취자 화면은 앞 일이 끝나기 전에 누른 것을 듣지 않아요(people.js run)
    if (op) (await until(() => doc.querySelector(`#audience .pDetail [data-do="${op}"]`), mine))?.click();
  }
  // 이름 없이 고르면 목록을 보여 주고, 바로 다음에 누른 사람에게 그 일을 이어요
  function nextPerson(op, mine) {
    const on = (e) => {
      doc.removeEventListener('click', on, true);
      const b = e.target.closest?.('#audience .pRail [data-do^="person:"]');
      if (!b || turn !== mine + 1) return; // 방금 누른 것이 바로 다음 것일 때만(누를 때마다 turn 이 하나 올라요)
      const now = turn;
      setTimeout(async () => { (await until(() => doc.querySelector(`#audience .pDetail [data-do="${op}"]`), now))?.click(); }, 60);
    };
    doc.addEventListener('click', on, true);
  }
  async function go(box, r) {
    const mine = ++turn, {w, on} = r, to = w.to;
    if (to === '#stay') { box.querySelector('.row input').value = ''; box.querySelector('.row input').dispatchEvent(new Event('input', {bubbles: true})); return; }
    if (to.startsWith('#who')) {
      if (!viaBot(box, '청취자')) return;
      const op = to.slice(5);
      if (on) return person(on.id, op, mine);
      return op ? nextPerson(op, mine) : undefined;
    }
    if (to[0] === '#') { box.close(); hooks.open(to === '#more' ? '#tab:play' : to); } else if (!viaBot(box, to)) return;
    if (to === '#more') { if (on) (await until(() => doc.querySelector(`#app [data-act="more:${on.id}"]`), mine))?.click(); return; }
    for (const step of w.press) { const b = await until(() => pick(step), mine); if (!b) return; if (b.getAttribute('aria-expanded') !== 'true') b.click(); }
    const el = await until(() => spot(scope(), [r.label, ...w.at]), mine);
    if (!el || mine !== turn) return;
    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    el.scrollIntoView({block: 'center'});
    el.animate?.([{outline: '3px solid var(--accent, currentColor)', outlineOffset: '4px'}, {outline: '3px solid transparent', outlineOffset: '4px'}], {duration: 1600, easing: 'ease-in'});
  }

  doc.addEventListener('click', (e) => {
    const row = e.target.closest?.('[data-m-go]');
    if (!row) { if (e.isTrusted) turn++; return; } // 다른 곳을 누르면 이어서 눌러 주던 일을 멈춰요
    e.preventDefault(); e.stopImmediatePropagation();
    const box = boxOf(), list = row.parentElement;
    if (!box) return;
    if (row.dataset.mGo === 'cmd') { const q = box.querySelector('.row input').value; box.close(); return hooks.showCommand(q); }
    void go(box, list.mGo[Number(row.dataset.mGo)]);
  }, true);
  // 봇 줄이 하나도 없으면 봇 찾기는 Enter 를 듣지 않아요. 그때는 내 첫 줄을 눌러요.
  doc.addEventListener('keydown', (e) => {
    const box = e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && boxOf();
    if (!box || e.target !== box.querySelector('.row input')) return;
    const first = box.querySelector('section .findRow');
    if (!first?.matches('[data-m-go]')) return;
    e.preventDefault(); e.stopImmediatePropagation(); first.querySelector('button').click();
  }, true);
  new MutationObserver(() => { const box = boxOf(); if (box) paint(box); }).observe(doc.body, {childList: true, subtree: true});
}
