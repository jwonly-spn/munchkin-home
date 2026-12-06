// 화면 틀 지키기(2026-10-26 DJ 제보 "OX 위가 잘렸어요 · 스크롤해도 안 올라가요" — 방송 관리 창 머리줄·탭 줄이 위로 밀려 잘린 채 남음).
// 스스로 스크롤하지 않는 틀(overflow hidden·clip — 방송 관리 창의 .workspace·body, 송출 창의 칸 틀, 글이 넘치면 잘리는 칸)도
// scrollIntoView·포커스·끌어 고르기 같은 브라우저 동작으로는 밀려 움직인다. 사용자는 그걸 되돌릴 길이 없다(바퀴·스크롤 막대가 없다).
// → 그런 틀이 움직이면 그 축만 바로 0 으로 돌린다. 진짜 스크롤 칸(auto·scroll)과 입력 칸(글 옆으로 밀림)은 건드리지 않는다.
const INPUTS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const locked = (value) => value === 'hidden' || value === 'clip';

// 계산된 모양 → 어느 축이 스스로 스크롤하지 않는가
export function lockedAxes(style) {
  return {x: locked(style?.overflowX), y: locked(style?.overflowY)};
}

// 움직인 칸 하나를 살펴 잠긴 축만 0 으로. free: 두 축 모두 스크롤 칸으로 확인된 요소(다시 묻지 않는다 — 채팅 칸은 초마다 움직인다)
export function settleFrame(el, view = globalThis, free = null) {
  if (!el || el.nodeType !== 1 || INPUTS.has(el.tagName) || el.isContentEditable || free?.has(el)) return false;
  if (!el.scrollTop && !el.scrollLeft) return false;
  const {x, y} = lockedAxes(view.getComputedStyle(el));
  if (!x && !y) { free?.add(el); return false; }
  let moved = false;
  if (y && el.scrollTop) { el.scrollTop = 0; moved = true; }
  if (x && el.scrollLeft) { el.scrollLeft = 0; moved = true; }
  return moved;
}

// 문서 전체도: 몸통(body)이 잘리는 모양(방송 관리·송출 창)일 때만 문서가 움직이면 제자리로
export function settleDocument(doc = document, view = window) {
  const root = doc.scrollingElement || doc.documentElement;
  if (!root || (!root.scrollTop && !root.scrollLeft) || !doc.body) return false;
  const {x, y} = lockedAxes(view.getComputedStyle(doc.body));
  let moved = false;
  if (y && root.scrollTop) { root.scrollTop = 0; moved = true; }
  if (x && root.scrollLeft) { root.scrollLeft = 0; moved = true; }
  return moved;
}

// 문서의 모든 스크롤을 잡아 본다(스크롤 이벤트는 위로 올라가지 않으니 capture 로). 한 번만 건다.
export function installFrameGuard(doc = document, view = window) {
  if (!doc || doc.__junFrameGuard) return false;
  doc.__junFrameGuard = true;
  const free = new WeakSet();
  doc.addEventListener('scroll', (e) => {
    const t = e.target;
    if (t === doc || t === doc.documentElement || t === doc.scrollingElement) settleDocument(doc, view);
    else settleFrame(t, view, free);
  }, {capture: true, passive: true});
  return true;
}
