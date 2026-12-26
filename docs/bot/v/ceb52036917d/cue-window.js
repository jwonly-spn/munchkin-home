// 콘텐츠 미리설정 큰 창(cue.html, 2026-10-14): 화면은 cue-ui.js 가 그대로 그린다(#cueSection).
// 송출 창에서는 app.js 가 1초마다 송출 상태(/api/status)를 jun-input-status 로 알리는데, 이 창에는 app.js 가 없으므로 여기서 같은 일을 한다.
import './cue-ui.js';
// PC 모드(2026-11-21 PC 모드 10c): 최고가 아니면 흐림·반짝을 끈다(pc-mode.css). 이 창은 화면 요청을 못 해서(본체가 모르는 창) 본체가 보내 주는 알림(pc:mode)으로만 받는다.
import {startPcMode} from './pc-mode.js';
void startPcMode({ask:false});

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const r = await fetch('/api/status', {cache: 'no-store'});
    if (r.ok) {
      const state = await r.json();
      dispatchEvent(new CustomEvent('jun-input-status', {detail: state}));
      const live = state?.broadcast?.state === 'streaming';
      document.title = `${live ? '● 방송 중 · ' : ''}먼치킨 LIVE · 콘텐츠 미리설정`;
    }
  } catch {}
  finally { busy = false; }
}
void tick();
setInterval(() => void tick(), 1000);
