// 덜 누르기(2026-12-24): 봇 화면에서 한 번 더 눌러야 열리던 칸을 휴대폰에서는 처음부터 열어 둬요.
//  놀이 설정의 접힌 칸 · 봇 문구의 [더 보기] · 애청지수의 접힌 칸이에요. 모양과 차례는 봇 화면 그대로예요.
//  청취자의 [더 보기]는 people.js 가 look.has.mobile 을 보고 열어 둬요.
//  직접 접은 칸은 접힌 채로 둬요(앱을 다시 켤 때까지).
const title = (el) => String(el.querySelector(':scope > summary')?.textContent || '').trim();

// 도움말의 ‘기능별로 찾아보기’는 펼치면 목록이 길어서 그대로 접어 둬요
const FOLDED = 'details:not([open]):not([data-m-way]):not(.ugCatalog):not(.ugCatalog details)';
/** 새로 그려진 접힌 칸 열기. 접어 둔 이름(closed)은 그대로 둬요 */
export function openFolds(scope, closed) {
  let n = 0;
  for (const el of scope.querySelectorAll(FOLDED)) {
    el.dataset.mWay = '';
    if (closed.has(title(el))) continue;
    el.open = true; n++;
  }
  return n;
}

export function startShortWay(doc = document) {
  const app = doc.getElementById('app') || doc.body, closed = new Set();
  const look = () => openFolds(app, closed);
  doc.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const sum = e.target.closest?.('summary'), box = sum?.parentElement;
    if (box && app.contains(box)) { if (box.open) closed.add(title(box)); else closed.delete(title(box)); }
  }, true);
  new MutationObserver(look).observe(app, {childList: true, subtree: true});
  look();
}
