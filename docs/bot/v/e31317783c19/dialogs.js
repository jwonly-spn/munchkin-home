// HTML dialogs avoid blocking Chromium's native input/focus loop on Windows.
// 빨간 단추(되돌릴 수 없는 일 — 방송 끝내기·지우기)는 길게 눌러 확인(2026-12-12 대격변 묶음 1 — 원칙 6, calm-ui.js holdToConfirm)
import {HOLD_HINT, holdNudge, holdToConfirm} from './calm-ui.js';
let pending = Promise.resolve();
// okLabel(2026-11-06): 되돌릴 수 없는 일은 "확인" 대신 하는 일을 적는다(예: "방송 끝내기") — 이때 단추를 빨간 글자로(.danger)
// options(2026-11-20 송출 화이트 갤러리): cancelLabel = 취소 단추 글(기본 '취소' — 예: "계속 방송하기") · stats = 글 아래 숫자 줄 [[값, 이름], …](빈 목록이면 줄 없음) · lead = 글의 첫 줄을 큰 제목으로(방송 종료 묻는 창만 — 다른 묻는 창은 보통 글 그대로)
// single(2026-11-28 라콜 베타 안내): 묻지 않고 알려 주기만 하는 창 — 취소 단추 없이 [확인] 하나
function ask(message, initial, okLabel = '', {cancelLabel = '', stats = [], lead = false} = {}, single = false) {
  const task = pending.then(() => new Promise(resolve => {
    const previous = document.activeElement;
    const dialog = document.createElement('dialog'); dialog.className = 'studio-dialog';
    const text = document.createElement('p'); text.textContent = message; text.style.whiteSpace = 'pre-wrap';
    const form = document.createElement('form'); form.method = 'dialog';
    const input = document.createElement('input'); input.value = initial ?? ''; input.maxLength = 200;
    input.setAttribute('aria-label', message);
    const cancel = document.createElement('button'); cancel.textContent = cancelLabel || '취소'; cancel.value = 'cancel'; cancel.className = 'secondary';
    const ok = document.createElement('button'); ok.textContent = okLabel || '확인'; ok.value = 'ok'; if (okLabel) ok.className = 'danger';
    form.append(text); if (initial !== undefined) form.append(input);
    if (Array.isArray(stats) && stats.length) {
      const sum = document.createElement('div'); sum.className = 'dialog-sum';
      for (const [value, label] of stats) { const cell = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = String(value); s.textContent = String(label); cell.append(b, s); sum.append(cell); }
      form.append(sum);
    }
    if (initial === undefined) dialog.classList.add('confirm-dialog');
    if (lead === true) dialog.classList.add('dialog-lead');
    if (single) form.append(ok); else form.append(cancel, ok);
    if (okLabel && !single) {
      // 바로 보내지 않고(type=button) 0.8초 누르고 있으면 'ok' 로 닫는다. 짧게 누르면 안내 한 줄.
      ok.type = 'button';
      const hint = document.createElement('p'); hint.className = 'mk-hold-hint'; hint.textContent = HOLD_HINT; form.append(hint);
      holdToConfirm(ok, () => { dialog.returnValue = 'ok'; dialog.close(); }, {onShort: () => holdNudge(hint)});
    }
    dialog.append(form); document.body.append(dialog);
    form.addEventListener('submit', event => { if (event.submitter === ok) dialog.returnValue = 'ok'; });
    dialog.addEventListener('close', () => {
      const result = dialog.returnValue === 'ok'; dialog.remove();
      if (previous?.isConnected) previous.focus({preventScroll:true});
      resolve(initial === undefined ? result : result ? input.value : null);
    }, {once:true});
    dialog.showModal(); (initial === undefined ? cancel : input).focus();
    if (single) ok.focus();
  }));
  pending = task.catch(() => {}); return task;
}
export const confirmAction = (message, okLabel = '', options = {}) => ask(message, undefined, okLabel, options);
export const askName = (message, initial) => ask(message, initial);
// 알림 창: 글(줄바꿈 그대로) + [확인] 하나. 닫히면 끝난다
export const tell = (message) => ask(message, undefined, '', {}, true);
