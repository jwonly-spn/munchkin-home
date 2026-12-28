// PC와 휴대폰 기록이 이어지나(2026-12-23). 서버 /web/me 답의 두 칸이고, 없으면 모르는 것으로 봐요.
/** PC와 기록 나눠 쓰기가 열려 있어요 → ‘다른 기기 기록 가져오기’ 창(web-import.js) */
export const syncOn = (me) => me?.syncOn === true;
/** 새 이어지기가 켜졌어요 → 신기능 팝업의 ‘기록이 저절로 이어져요’(m/news.js) */
export const carryOn = (me) => me?.carryOn === true;
