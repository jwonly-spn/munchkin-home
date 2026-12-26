// 먼치킨 모바일 신기능 팝업의 작은 그림(132×98). munchkin/news/art.js 와 같은 방식으로 새로 그렸어요. AI 그림은 없어요.
const FACE = '<path d="M12 29 14 14 26 22ZM52 29 50 14 38 22Z" fill="#16171a" stroke="#16171a" stroke-width="5" stroke-linejoin="round"/><path d="M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z" fill="#16171a"/><circle cx="23" cy="39" r="3.6" fill="#fff"/><circle cx="41" cy="39" r="3.6" fill="#fff"/>';

// 기록이 저절로 이어짐: PC 와 휴대폰 사이를 오가는 화살표
export const sync = () => `<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#ece8ff"/>
<rect x="12" y="25" width="60" height="42" rx="7" fill="#16171a"/><rect x="17" y="30" width="50" height="32" rx="3" fill="#fff"/><path d="M36 67h12l3 9H33z" fill="#16171a"/><g transform="translate(28 31) scale(.44)">${FACE}</g>
<rect x="90" y="20" width="31" height="58" rx="7" fill="#16171a"/><rect x="94" y="26" width="23" height="44" rx="3" fill="#fff"/><g transform="translate(95.5 37) scale(.31)">${FACE}</g>
<g fill="none" stroke="#7a62e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M70 18C76 11 82 11 88 15M82 9l6 6-8 3"/><path d="M91 85C85 91 78 91 72 86M79 92l-7-6 8-3"/></g></svg>`;

// 방송 상황판: 눕힌 휴대폰에 큰 숫자
export const board = () => `<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#e4f5ec"/>
<rect x="13" y="20" width="108" height="64" rx="11" fill="#1c5a3c" opacity=".16"/><rect x="11" y="16" width="108" height="64" rx="11" fill="#16171a"/><rect x="17" y="22" width="96" height="52" rx="6" fill="#fff"/>
<circle cx="25" cy="30" r="2.6" fill="#ff5d6c"/><rect x="31" y="28" width="22" height="4" rx="2" fill="#d5d5da"/>
<g><rect x="22" y="38" width="26" height="30" rx="6" fill="#ffe0d6"/><circle cx="35" cy="47" r="4" fill="#ef8a6b"/><path d="M27.5 61a7.5 7 0 0 1 15 0z" fill="#ef8a6b"/></g>
<g><rect x="52" y="38" width="26" height="30" rx="6" fill="#ffd3e1"/><path d="M65 61C56 54 56 46 61 46c2 0 3.5 1.5 4 3 .5-1.5 2-3 4-3 5 0 5 8-4 15z" fill="#cc3a6c"/></g>
<g><rect x="82" y="38" width="26" height="30" rx="6" fill="#ffe9a8"/><g transform="rotate(-32 95 53)"><ellipse cx="95" cy="47.5" rx="4.6" ry="6" fill="#a86f00"/><rect x="93.4" y="52" width="3.2" height="12" rx="1.6" fill="#a86f00"/></g></g></svg>`;

// 놀이 작은 창: 화면 아래쪽에 붙은 초성 퀴즈 칸
export const play = () => `<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#e6f0ff"/>
<rect x="38" y="8" width="56" height="100" rx="10" fill="#16171a"/><rect x="42" y="14" width="48" height="90" rx="6" fill="#fff"/><rect x="48" y="21" width="24" height="5" rx="2.5" fill="#c6dafb"/><rect x="48" y="31" width="36" height="4" rx="2" fill="#e8eef8"/><rect x="48" y="39" width="30" height="4" rx="2" fill="#e8eef8"/>
<rect x="21" y="52" width="92" height="36" rx="10" fill="#23447c" opacity=".18"/><rect x="20" y="49" width="92" height="36" rx="10" fill="#4d86ea"/>
<g fill="#fff"><rect x="27" y="55" width="22" height="18" rx="5"/><rect x="55" y="55" width="22" height="18" rx="5"/><rect x="83" y="55" width="22" height="18" rx="5"/></g>
<g fill="none" stroke="#16171a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M34 60h8v8"/><path d="M62 60v8h8"/><path d="M90 60h8v8h-8z"/></g>
<rect x="27" y="77" width="78" height="3.5" rx="1.75" fill="#ffffff66"/><rect x="27" y="77" width="48" height="3.5" rx="1.75" fill="#ffe08a"/></svg>`;

// 말로 찾는 명령어: 찾기 칸과 찾은 줄
export const find = () => `<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#fff2d6"/>
<rect x="15" y="17" width="104" height="28" rx="14" fill="#a86f00" opacity=".16"/><rect x="14" y="14" width="104" height="28" rx="14" fill="#fff"/><circle cx="30" cy="27" r="6" fill="none" stroke="#16171a" stroke-width="3.2"/><path d="m34.5 31.5 5 5" stroke="#16171a" stroke-width="3.2" stroke-linecap="round"/><rect x="46" y="25" width="38" height="5" rx="2.5" fill="#e3c98a"/><rect x="88" y="21" width="2.4" height="13" rx="1.2" fill="#16171a"/>
<rect x="24" y="52" width="84" height="17" rx="6" fill="#16171a"/><g fill="#ffd873"><rect x="32" y="56" width="2.8" height="5.5" rx="1.4"/><circle cx="33.4" cy="64.2" r="1.5"/><rect x="39" y="58" width="34" height="5" rx="2.5"/></g><rect x="93" y="56.5" width="7" height="8" rx="2" fill="none" stroke="#fff" stroke-width="1.6"/>
<rect x="24" y="74" width="84" height="17" rx="6" fill="#fff"/><g fill="#c79a3a"><rect x="32" y="78" width="2.8" height="5.5" rx="1.4"/><circle cx="33.4" cy="86.2" r="1.5"/><rect x="39" y="80" width="26" height="5" rx="2.5"/></g></svg>`;
