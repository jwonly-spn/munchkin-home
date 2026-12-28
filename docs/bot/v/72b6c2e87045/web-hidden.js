// 먼치킨 모바일(휴대폰 웹봇 — 먼치킨.com/bot, html[data-web])에서 아예 그리지 않는 것 한 곳(2026-12-12 지원 님
//  "핸드폰 스푼으로 방송을 하며, 봇만 먼치킨 모바일을 사용하는 사용자 라고 가정하고 이건 어차피 못쓰는데 왜 있지 싶은건 전부 없애").
// 화면 숨기기는 manager.js WEB_HIDDEN_PAGES(메뉴·주소에서 지움)와 web.css(칸·단추 — 다시 그려져도 붙게)가 하고,
//  여기서는 글로 된 안내(물어보기 도우미 답·질문 예시·찾기 결과·사용 안내 칸)가 그 숨긴 것을 가리키지 않게 거른다.
// PC(먼치킨 BOT)·송출 안 먼치킨에서는 아무것도 거르지 않는다(onPhone() 이 false).
import {onPhone} from './where-saved.js';

// manager.js WEB_HIDDEN_PAGES 와 같은 목록(시험 tests/split/web-mobile-trim.test.mjs 가 두 곳이 같은지 본다)
export const WEB_HIDDEN_PAGES = Object.freeze(['phonebot', 'phoneremote', 'quickdeck', 'toolbox', 'album', 'access', 'sync', 'walk', 'board', 'sound', 'soundshop']);
// 휴대폰에서 못 여는 ⋯ 메뉴 도구(web.css 가 단추를 숨김): 백업·설정 이사 파일(PC 파일) · 단축키(키보드) · PC 모드
export const WEB_HIDDEN_TOOLS = Object.freeze(['backups', 'move', 'keys', 'pcmode']);
// 물어보기 도우미에서 빼는 답(화면이 숨겨진 답은 page 로 저절로 빠진다 — 여기는 화면은 있지만 PC 에서만 되는 이야기)
//  다른 봇 기록 가져오기(PC 폴더 — 서버 pc-only) · 송출(PC 방송 프로그램) 다섯 · PC 저장 공간 · 프로그램 업데이트(휴대폰은 열 때마다 새 화면)
//  부계정으로 시험 방송하기(PC 에 시험용 먼치킨을 하나 더 켜는 일 — 2026-12-12 지원 님 결정)
export const WEB_HIDDEN_HELP = Object.freeze(['import-other-bot', 'studio-open', 'studio-tags', 'studio-preset', 'studio-livecall', 'studio-echo', 'disk-full', 'update', 'test-profile']);
// 반쯤 되는 답은 휴대폰에 맞는 말로 바꾼다(2026-12-12 지원 님 결정 — 못 하는 안내는 빼고, 되는 것만 휴대폰 말로)
//  · other-pc: 휴대폰은 "PC 먼치킨이 맡음" 띠(web-band.js)와 같은 말 · report-file: 문제 보고 파일(PC 바탕화면 zip)은 빼고 봇이 한 일만
//  · screen-size: 화면 크게 보기(PC 창 확대)는 빼고 빠른 설정([전체] 안 — web-dock.js)·달 단추·촘촘하게·새로고침
export const WEB_HELP_PHONE = Object.freeze({
  'other-pc': {title: '먼치킨 BOT이 이 방송을 맡고 있다고 나와요', lines: [
    '먼치킨 BOT이 켜져 있으면 먼치킨 모바일은 그 방송에 들어가지 않아요. 위쪽 띠에 "먼치킨 BOT이 이 방송을 맡고 있어요"가 보여요.',
    '먼치킨 모바일로 방송하려면 먼치킨 BOT을 꺼 주세요.',
    '먼치킨 BOT이 기록을 맡고 있는 동안은 휴대폰에서 볼 수만 있어요. 설정은 PC 에서 바꿔 주세요.'
  ]},
  'report-file': {title: '봇이 한 일', lines: [
    '⋯ 메뉴 › [봇이 한 일]에서 봇이 받은 것·처리한 것·채팅에 답한 것을 봐요. 맨 위에 "놓친 것이 없어요"나 "확인할 것이 n건 있어요"가 보여요.',
    '목록은 처음엔 확인할 것만 보이고, [모두 보기]로 최근에 한 일을 다 봐요. 숫자는 이번에 봇을 켠 뒤부터 센 수예요.',
    '조용해서 받은 것이 없는 것은 고장이 아니에요.',
    '이상한 것이 계속되면 ⋯ 메뉴 › [도움]의 카카오톡·디스코드 문의로 먼치킨 상담원에게 알려 주세요.'
  ]},
  'screen-size': {title: '글자 크기 · 어두운 화면', lines: [
    '채팅 글자 크기는 아래 [전체] › [빠른 설정] › 채팅 글자 크기에서 바꿔요. 채팅 칸의 글자 단추로도 돼요.',
    '화면을 어둡게 하려면 위쪽 달 단추나 빠른 설정의 [어둡게]를 눌러요.',
    '⋯ 메뉴 › 화면·소리 › [촘촘하게]로 칸 사이를 좁게 바꿔요.',
    '화면이 이상하게 보이면 ⋯ 메뉴 › [새로고침]을 눌러 보세요.'
  ]}
});
// 도우미 첫 질문 예시에서 빼는 것
export const WEB_HIDDEN_STARTERS = Object.freeze(['업데이트']);

// 이 도움말·찾기 항목을 휴대폰에서 빼는가({id, page, tool})
export function webHiddenEntry(entry, phone = onPhone()) {
  if (!phone || !entry) return false;
  if (entry.page && WEB_HIDDEN_PAGES.includes(entry.page)) return true;
  if (entry.tool && WEB_HIDDEN_TOOLS.includes(entry.tool)) return true;
  return Boolean(entry.id && WEB_HIDDEN_HELP.includes(entry.id));
}
// 목록 거르기(PC 면 그대로 같은 배열)
// 휴대폰 말로 바꾼 답: 그 항목에 원래 있는 칸(title·lines)만 바꾼다(찾기 목록 항목엔 lines 가 없으면 넣지 않는다)
export function webEntry(entry, phone = onPhone()) {
  const o = phone && entry?.id ? WEB_HELP_PHONE[entry.id] : null;
  if (!o) return entry;
  const out = {...entry};
  for (const k of Object.keys(o)) if (k in entry) out[k] = o[k];
  return out;
}
export function webList(list, phone = onPhone()) {
  return phone && Array.isArray(list) ? list.filter((e) => !webHiddenEntry(e, true)).map((e) => webEntry(e, true)) : list;
}
export function webStarters(list, phone = onPhone()) {
  return phone && Array.isArray(list) ? list.filter((s) => !WEB_HIDDEN_STARTERS.includes(s)) : list;
}
