// 먼치킨 모바일 — 화면에 새로 들어온 것을 꾸밀 때 쓰는 자리 고르기(frame.js 의 지켜보기)
/** 새로 들어온 것에서 꾸밀 자리. 찾기 줄은 그 목록 전체. 넣자마자 다시 그려져 빠진 것은 부모가 없어 null 이에요(건너뛰어요) */
export const addedScope = (n) => (n?.nodeType !== 1 ? null : n.matches?.('.findRow') ? n.parentNode : n);
