export function setupWindowTools() {
  const bridge = window.studioWindow;
  if (new URLSearchParams(location.search).get('chatOnly') === '1') document.body.classList.add('chat-only');
  if (!bridge) return;
  const bar = document.createElement('div'); bar.className = 'window-tools';
  const detach = document.createElement('button'); detach.textContent = '↗ 채팅창 분리'; detach.className = 'small secondary';
  detach.hidden = document.body.classList.contains('chat-only'); detach.onclick = () => bridge.openChat();
  const pinIcon = value => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l-1 6 3 3H6l3-3-1-6Z"/><path d="M12 12v8"/>${value?'<circle cx="12" cy="12" r="10"/>':''}</svg>`;
  const pin = document.createElement('button'); pin.innerHTML = pinIcon(false); pin.title='항상 위'; pin.setAttribute('aria-label','항상 위'); pin.className = 'small secondary'; pin.setAttribute('aria-pressed','false');
  pin.onclick = async () => { pin.disabled=true; try { const value=await bridge.setPinned(pin.getAttribute('aria-pressed')!=='true'); pin.setAttribute('aria-pressed',String(value)); pin.innerHTML=pinIcon(value); } catch(error) { document.getElementById("chatFeedback").textContent=error.message; } finally {pin.disabled=false;} };
  bar.append(pin); document.getElementById('chatWindowActions').append(bar); document.getElementById('chatMenu').append(detach);
  // Repair only an intentional click in this window; never steal focus from another app.
  document.addEventListener('pointerdown', event => {
    if(event.target.closest('input,textarea,[contenteditable="true"]'))bridge.repairFocus();
  },true);
}

// 채팅 입력 칸 높이는 CSS(field-sizing:content — 글만큼 늘고 보내면 줄어든다)가 맡는다(2026-12-06 1.0.0 다듬기 모던2 — 예전엔 글을 칠 때마다 여기서 scrollHeight 를 쟀다).
//  최소·최대는 예전에 화면에 보이던 값 그대로: 송출 창 36~92px(wg-studio-frame.css · control-desk.css) · 예전 통합판 38~104px(styles.css).
export function setupCompactChat() {
  document.addEventListener('pointerdown',event=>{for(const menu of document.querySelectorAll('.chat-more[open],.quick-messages[open]'))if(!menu.contains(event.target))menu.open=false;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){for(const menu of document.querySelectorAll('.chat-more[open],.quick-messages[open]'))menu.open=false;}});
}
