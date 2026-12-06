// 시청 화면 위 투명 알림 창의 페이지(2026-11-17 A6, popup-overlay.html). 본체가 보낸 알림 하나를 그리고(popup-card.js),
// 단추·마우스 올림·Esc 를 본체에 알린다(window.popupOverlay — popup-overlay-preload.cjs). 카드 높이를 알려 본체가 창을 카드만큼으로 맞춘다.
import {createPopupCard, paintPopupCard, markStudioPage} from './popup-card.js';

const bridge = globalThis.window?.popupOverlay || null;
let card = null, current = null, sentHeight = 0;
// 멈춰 보기(사진용 — popup-overlay.html?t=0.7): 등장 장면의 모든 조각을 그 초에 세운다(wg-popup-card.css [data-freeze]). 본체는 이 길을 쓰지 않는다.
const FREEZE = (() => { try { const t = new URLSearchParams(location.search).get('t'); return t === null ? null : Math.max(0, parseFloat(t) || 0); } catch { return null; } })();
// 누른 카드의 id 를 함께 보낸다(그사이 카드가 바뀌었으면 본체·송출 창이 하지 않는다)
const act = (id) => { if (current) bridge?.action?.(id, current.item?.id); };
function measure() {
  if (!card || !card.isConnected) return;
  // 높이는 배치 값으로(등장 장면 · 한 줄로 바뀔 때의 크기 변형 scale 이 낀 값을 보내면 창이 카드보다 작아져 아래가 잘린다)
  const r = card.getBoundingClientRect(), h = Math.ceil(parseFloat(getComputedStyle(card).height) || r.height);
  if (h > 0 && h !== sentHeight) { sentHeight = h; bridge?.size?.({width: Math.round(r.width), height: h}); }
}
// 카드 너비가 바뀌거나(창 크기 · 배율) 글꼴이 늦게 오면 다시 칠해 모양(넓음 · 보통 · 좁음) · 이름 줄이기 · 금액 줄을 다시 맞춘다(같은 카드라 등장 장면은 다시 하지 않는다)
function refit() { if (card && card.isConnected && current) paintPopupCard(card, current); measure(); }
// 알림 하나를 그린다(없으면 지운다). 미리 보기 사진 도구도 이 함수를 그대로 부른다.
export function render(payload) {
  const root = document.getElementById('popupRoot');
  if (!payload?.item) { root.replaceChildren(); card = null; current = null; sentHeight = 0; return null; }
  // 본체가 실어 준 송출 표시(payload.wg)로 몸통 표시를 붙인다 — 저장소를 못 쓰는 PC 에서도 송출이면 새 카드
  markStudioPage(document, payload, window);
  if (!card) {
    card = createPopupCard(document, act);
    card.addEventListener('pointerenter', () => bridge?.hover?.(true));
    card.addEventListener('pointerleave', () => bridge?.hover?.(false));
    if (FREEZE !== null) { card.dataset.freeze = ''; card.style.setProperty('--t', FREEZE + 's'); }
    root.replaceChildren(card);
    new ResizeObserver(refit).observe(card);
  }
  // 새 카드(다른 id·크기)면 높이를 다시 알린다 — 본체는 새 카드에서 높이를 지우고 처음 높이(112px)로 창을 잡는다. 같은 높이라고 안 알리면
  //  카드 아래 빈 투명 칸이 시청 화면을 덮는다(2026-11-17 진짜 Electron 확인에서 찾음)
  if (current?.item?.id !== payload.item.id || current?.item?.size !== payload.item.size) sentHeight = 0;
  current = payload;
  paintPopupCard(card, payload);
  measure();
  return card;
}
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && current?.close && !event.isComposing) { event.preventDefault(); act('close'); } });
document.fonts?.ready?.then(refit);
bridge?.onShow?.((payload) => render(payload));
