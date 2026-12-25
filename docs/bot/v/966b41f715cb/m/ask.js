// 먼치킨 모바일의 [먼치킨이 이상해요](2026-12-23): PC 봇은 본체가 진단 자료를 만들어 보내지만 휴대폰 웹에는 본체가 없어요.
//  그대로 두면 "진단 자료를 준비하지 못했어요"에서 막혀서, 문의 고르기 창(디스코드 · 카카오톡)을 대신 열어요.
import {chooseSupport} from '../support-choice.js';

/** 이 누르기를 문의 고르기 창이 맡아야 하나 */
export const takesAsk = (target, host) => typeof host?.djReport !== 'function' && !!target?.closest?.('#muIssue');

export function startAsk({win = globalThis.window, doc = win.document, open = chooseSupport} = {}) {
  doc.addEventListener('click', (e) => {
    if (!takesAsk(e.target, win.studioWindow)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    e.target.closest('dialog')?.close();
    void open();
  }, true);
}
if (globalThis.window?.document?.addEventListener && globalThis.window.MUNCHKIN_WEB) startAsk();
