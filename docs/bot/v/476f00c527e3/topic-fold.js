// 라이브 토픽 접기·즐겨찾기(2026-12-12 지원 님 "첫줄 넘어가면 전부 더보기로 · 즐겨찾기 한게 앞에 뜨게").
//  차례: 즐겨찾기(누른 차례) → 자주 쓰는 일곱(그냥 수다 · 일상 · 방송같이하기 · 목소리연기 · 신입DJ · 플리 · 썸·연애) → 나머지(스푼 차례).
//  접힘: 첫 줄에 들어가는 만큼만 + [더 보기] — 개수가 아니라 실제 줄로 잰다(칸 너비가 바뀌면 다시 잰다).
//        고른 토픽이 첫 줄 밖이면 즐겨찾기 바로 뒤로 당겨 늘 보이게 한다(접을 때만 — 펼친 채 고르는 동안은 자리가 움직이지 않는다).
//  펼침: 모두 + 토픽마다 별 단추(즐겨찾기 넣기·빼기) + [접기]. 즐겨찾기는 이 PC 에 저장(jun-topic-favs — 설정 백업에도 들어간다).
//  토픽 단추(라디오 input[name=liveTopic])는 그대로라 app.js 의 고르기·프리셋·확인 목록은 바뀌지 않는다.
export const TOPIC_FIRST = Object.freeze(['chat', 'daily', 'together', 'voiceacting', 'newdj', 'playlist', 'love']);
export const TOPIC_TEXT = Object.freeze({
  more: '더 보기',
  moreLabel: (n) => `라이브 토픽 ${n}개 더 보기`,
  less: '접기',
  star: (name, on) => (on ? `${name} 즐겨찾기 빼기` : `${name} 즐겨찾기`),
  hint: '★ 를 누른 토픽은 맨 앞에 보여요.',
});
const STORE = 'jun-topic-favs';

export function readFavs(storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage?.getItem(STORE) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 40) : []; } catch { return []; }
}
function writeFavs(list, storage = globalThis.localStorage) {
  try { if (list.length) storage?.setItem(STORE, JSON.stringify(list)); else storage?.removeItem(STORE); } catch {}
}

// 보일 차례(id 목록). pull = 즐겨찾기 바로 뒤로 당길 토픽(접힌 첫 줄에 안 들어간 고른 토픽).
export function topicOrder(ids, {favs = [], pull = ''} = {}) {
  const has = new Set(ids), out = [], put = (id) => { if (has.has(id) && !out.includes(id)) out.push(id); };
  favs.forEach(put); if (pull) put(pull); TOPIC_FIRST.forEach(put); ids.forEach(put);
  return out;
}

export function installTopicFold(grid, topics, {doc = grid.ownerDocument, storage = globalThis.localStorage} = {}) {
  const win = doc.defaultView;
  let favs = readFavs(storage).filter((id) => topics.some((t) => t.id === id)), open = false, pull = '';
  const items = new Map();
  for (const topic of topics) {
    const item = doc.createElement('div'); item.className = 'topic-item'; item.dataset.topic = topic.id;
    const label = doc.createElement('label');
    const input = doc.createElement('input'); input.type = 'radio'; input.name = 'liveTopic'; input.value = topic.id;
    const text = doc.createElement('span'); text.textContent = topic.label;
    label.append(input, text);
    const star = doc.createElement('button'); star.type = 'button'; star.className = 'topic-star';
    star.addEventListener('click', () => toggleFav(topic.id));
    item.append(label, star);
    items.set(topic.id, {item, input, star, name: topic.label});
  }
  const more = doc.createElement('button'); more.type = 'button'; more.className = 'topic-more';
  more.addEventListener('click', () => { open = !open; if (!open) pull = ''; layout(); more.focus(); });
  const hint = doc.createElement('p'); hint.className = 'topic-hint'; hint.textContent = TOPIC_TEXT.hint; hint.hidden = true;
  grid.after(hint);

  const checked = () => [...items.entries()].find(([, v]) => v.input.checked)?.[0] || '';
  function paintStars() {
    for (const [id, v] of items) {
      const on = favs.includes(id);
      v.item.classList.toggle('is-fav', on);
      v.star.textContent = on ? '★' : '☆';
      v.star.setAttribute('aria-pressed', String(on));
      v.star.setAttribute('aria-label', TOPIC_TEXT.star(v.name, on));
      v.star.title = TOPIC_TEXT.star(v.name, on);
    }
  }
  function toggleFav(id) {
    favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    writeFavs(favs, storage); paintStars(); layout();
    items.get(id)?.star.focus(); // 다시 끼우면서 빠진 초점을 그 별에 돌려준다(키보드로 여러 개 누를 때)
  }
  function place() {
    const order = topicOrder([...items.keys()], {favs, pull});
    for (const id of order) grid.append(items.get(id).item);
    grid.append(more);
  }
  let busy = false;
  function layout() {
    if (busy) return; busy = true;
    try {
      grid.classList.toggle('is-open', open); hint.hidden = !open;
      place();
      const list = [...grid.querySelectorAll(':scope > .topic-item')];
      for (const el of list) el.hidden = false;
      more.hidden = false; more.textContent = open ? TOPIC_TEXT.less : TOPIC_TEXT.more; more.setAttribute('aria-expanded', String(open));
      if (open) { more.removeAttribute('aria-label'); return; }
      more.hidden = true;
      if (!list.length || !grid.offsetParent) return; // 숨은 칸(접힌 패널)은 보일 때 다시 잰다
      const top = list[0].offsetTop, out = (el) => el.offsetTop > top + 2;
      if (!list.some(out)) return; // 한 줄에 다 들어간다 — [더 보기] 없음
      // 고른 토픽이 첫 줄 밖이면 앞으로 당겨 다시 잰다(한 번만)
      const pick = checked(), pickEl = pick && items.get(pick)?.item;
      if (pickEl && out(pickEl) && pull !== pick) { pull = pick; busy = false; layout(); return; }
      more.hidden = false;
      for (const el of list) if (el !== pickEl && out(el)) el.hidden = true;
      // [더 보기]와 고른 토픽이 첫 줄에 들어갈 때까지 뒤에서부터 하나씩 더 접는다(고른 토픽은 남긴다 — 즐겨찾기가 한 줄을 넘어도)
      const shown = () => list.filter((el) => !el.hidden);
      for (let guard = list.length; (out(more) || (pickEl && out(pickEl))) && guard > 0; guard--) {
        const last = shown().reverse().find((el) => el !== pickEl); if (!last) break; last.hidden = true;
      }
      const hiddenCount = list.filter((el) => el.hidden).length;
      more.setAttribute('aria-label', TOPIC_TEXT.moreLabel(hiddenCount));
    } finally { busy = false; }
  }
  paintStars(); layout();
  // 칸 너비가 바뀌면(패널 크기 · 크게 보기 · 창 크기) 다시 잰다 — 너비가 같으면 그대로
  let width = 0;
  if (win?.ResizeObserver) new win.ResizeObserver(() => { const w = Math.round(grid.clientWidth); if (w && w !== width) { width = w; layout(); } }).observe(grid);
  try { doc.fonts?.ready?.then?.(() => layout()); } catch {}
  return {
    refresh() { if (!open) pull = ''; layout(); },
    favorites: () => [...favs],
  };
}
