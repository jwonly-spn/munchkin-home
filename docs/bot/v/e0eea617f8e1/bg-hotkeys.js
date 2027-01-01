// 방송 중 숫자 키 1~9 로 배경 바꾸기(2026-11-17 A5-7). 키 판단만 하는 순수 함수 — 화면은 app.js 가 이어 준다.
// Shift+숫자는 콘텐츠 미리설정 진행의 사진 단축키라 비켜 준다.
export function bgHotkeyIndex(event, {live = false, typing = false, dialogOpen = false, cueRunning = false} = {}) {
  if (!event || !live || typing || dialogOpen || cueRunning) return null;
  if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing || event.repeat) return null;
  return /^[1-9]$/.test(String(event.key ?? '')) ? Number(event.key) - 1 : null;
}
// 글 쓰는 칸(입력·글상자·고르기·글 편집)에 손이 가 있는지
export function isTypingElement(el) {
  if (!el) return false;
  const tag = String(el.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
