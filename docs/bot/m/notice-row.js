// 휴대폰 주요공지 자리(2026-12-23): 봇처럼 [전체]를 누르면 바로 보이고, 한 번 더 누르면 게시판이 열려요. 안 읽은 수는 봇 단추의 수를 그대로 써요.
const $ = (s) => document.querySelector(s);
export const noticeRow = (count = '', icon = '') => `<div class="findRow" data-m-notices><button class="plain">${icon}<span class="grow">주요공지 ${count ? `<b class="mNew" aria-label="안 읽은 글 ${count}개">${count}</b>` : ''}</span></button></div>`;

/** [전체]를 막 열었을 때(자주 쓰는 기능) 맨 위. 찾는 말이 있으면 봇의 찾기 줄이 나와서 더하지 않아요 */
export function addNoticeRow(box, list, icon) {
  const button = $('#majorNotices'), group = box.querySelector('.menuGroups [aria-pressed="true"]')?.dataset.group || '';
  if (!button || button.hidden || group !== 'common' || box.querySelector('input')?.value.trim() || list.querySelector('[data-m-notices]')) return;
  const badge = button.querySelector('.railBadge');
  list.insertAdjacentHTML('afterbegin', noticeRow(badge && !badge.hidden ? badge.textContent : '', icon));
}

/** 봇의 공지 화면이 저절로 열리거나 닫힐 때 휴대폰 화면도 같이 바꿔요. busy: 처음 안내 · 글 입력 · 열린 창이 있으면 기다려요.
 *  DJ가 설정 같은 다른 화면을 막 골랐는데 공지가 그 위로 저절로 열리면, 고른 화면으로 돌려보내고(leave) 홈에 돌아왔을 때 다시 열어요(again) */
export function noticeWatch({busy, own, open, home, asked = () => true, leave = () => {}, again = () => {}}) {
  let was = false, waiting = false, later = false;
  return function tick() {
    const on = Boolean($('#mumuNotices'));
    if (on && !was && own()) waiting = true;
    if (on && !was && !own() && !asked()) { was = on; later = true; leave(); return; }
    if (on) later = false;
    if (later && own() && !busy()) { later = false; again(); return; }
    if (!on) { if (was && !own() && $('#studio')?.getAttribute('aria-current') === 'page') home(); waiting = false; }
    was = on;
    if (waiting && !own()) waiting = false;
    if (waiting && !busy()) { waiting = false; open(); }
  };
}
