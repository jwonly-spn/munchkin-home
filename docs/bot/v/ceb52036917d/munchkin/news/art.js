// 신기능 팝업의 작은 그림. 시안(기획/봇모바일-20261223/신기능팝업)의 그림 그대로예요.
//  함수마다 고양이 그림 주소를 받아 SVG 글을 돌려줘요. 다른 목록(모바일)도 여기 것을 쓰거나 같은 모양으로 새로 그려요(132×98).

// 화면이 다섯 가지
export const screens=()=>`<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#ffecec"/>
<defs><g id="scr"><rect x="-19" y="-28" width="38" height="56" rx="6"/></g></defs>
<g transform="translate(66 104)">
<g transform="rotate(-38) translate(0 -53)"><use href="#scr" fill="#eff0f2"/><circle cy="-12" r="7" fill="#16171a"/><rect x="-11" y="3" width="22" height="4" rx="2" fill="#c9cbd1"/><rect x="-11" y="11" width="22" height="8" rx="4" fill="#16171a"/></g>
<g transform="rotate(38) translate(0 -53)"><use href="#scr" fill="#1f1950"/><circle cy="-12" r="7" fill="#ffd98a"/><rect x="-11" y="3" width="22" height="4" rx="2" fill="#5a4fa0"/><rect x="-11" y="11" width="22" height="8" rx="4" fill="#ffd98a"/></g>
<g transform="rotate(-19) translate(0 -58)"><use href="#scr" fill="#ffd3e1"/><circle cy="-12" r="7" fill="#fff"/><rect x="-11" y="3" width="22" height="4" rx="2" fill="#f3a5c0"/><rect x="-11" y="11" width="22" height="8" rx="4" fill="#cc3a6c"/></g>
<g transform="rotate(19) translate(0 -58)"><use href="#scr" fill="#0b0b0c"/><circle cy="-12" r="7" fill="#3a3a3e"/><rect x="-11" y="3" width="22" height="4" rx="2" fill="#4a4a50"/><rect x="-11" y="11" width="22" height="8" rx="4" fill="#fff"/></g>
<g transform="translate(0 -61)"><rect x="-20" y="-28" width="42" height="58" rx="7" fill="#7a3b3b" opacity=".16"/><rect x="-21" y="-30" width="42" height="60" rx="7" fill="#fff"/><circle cy="-13" r="8" fill="#e9e9ec"/><rect x="-12" y="3" width="24" height="4" rx="2" fill="#d5d5da"/><rect x="-12" y="12" width="24" height="9" rx="4.5" fill="#111"/></g>
</g></svg>`;

// 늘 떠 있는 작은 창
export const floating=cat=>`<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#e6f0ff"/>
<rect x="14" y="15" width="92" height="62" rx="8" fill="#fff"/><path d="M14 23a8 8 0 0 1 8-8h76a8 8 0 0 1 8 8v4H14z" fill="#c6dafb"/><circle cx="22" cy="21" r="2" fill="#fff"/><circle cx="29" cy="21" r="2" fill="#fff"/><rect x="22" y="35" width="34" height="5" rx="2.5" fill="#d9e4f6"/><rect x="22" y="45" width="24" height="5" rx="2.5" fill="#e8eef8"/><rect x="22" y="55" width="29" height="5" rx="2.5" fill="#e8eef8"/>
<rect x="58" y="42" width="64" height="48" rx="10" fill="#23447c" opacity=".18"/><rect x="57" y="39" width="64" height="48" rx="10" fill="#16171a"/><circle cx="66" cy="47" r="2.6" fill="#ff5d6c"/><rect x="72" y="45" width="18" height="4" rx="2" fill="#ffffff55"/>
<rect x="61" y="54" width="56" height="29" rx="7" fill="#ffe3da"/><image href="${cat}" x="69" y="52" width="42" height="30"/></svg>`;

// 새 방송 화면
export const live=()=>`<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#e4f5ec"/>
<circle cx="24" cy="27" r="9" fill="#8fd3b0"/><rect x="38" y="17" width="62" height="20" rx="10" fill="#fff"/><rect x="47" y="25" width="38" height="4.5" rx="2.2" fill="#bfd9cc"/>
<circle cx="24" cy="52" r="9" fill="#f7b7a3"/><rect x="38" y="42" width="76" height="20" rx="10" fill="#ffd75e"/><g transform="rotate(-38 52 52)"><ellipse cx="52" cy="47" rx="3.6" ry="4.8" fill="#7a5200"/><rect x="50.7" y="50" width="2.6" height="10" rx="1.3" fill="#7a5200"/></g><rect x="62" y="50" width="42" height="4.5" rx="2.2" fill="#a87708"/>
<rect x="30" y="67" width="66" height="20" rx="10" fill="#16171a"/><rect x="40" y="75" width="46" height="4.5" rx="2.2" fill="#ffffffb0"/>
<g transform="translate(100 66) scale(.36)"><path d="M12 29 14 14 26 22ZM52 29 50 14 38 22Z" fill="#16171a" stroke="#16171a" stroke-width="5" stroke-linejoin="round"/><path d="M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z" fill="#16171a"/><circle cx="23" cy="39" r="3.6" fill="#fff"/><circle cx="41" cy="39" r="3.6" fill="#fff"/></g></svg>`;

// 냥스피
export const stock=()=>`<svg viewBox="0 0 132 98" aria-hidden="true"><rect width="132" height="98" fill="#fff2d6"/>
<g stroke="#eed9ab" stroke-width="1.5"><path d="M14 30h104M14 50h104M14 70h104"/></g>
<path d="M14 76 36 62 52 68 74 42 90 50 116 22V84H14z" fill="#ffcf5c" opacity=".38"/><path d="M14 76 36 62 52 68 74 42 90 50 114 24" fill="none" stroke="#16171a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M103 21l13 1-1 13" fill="none" stroke="#16171a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="42" cy="38" r="22" fill="#a86f00" opacity=".2"/><circle cx="41" cy="35" r="22" fill="#ffbf2e"/><circle cx="41" cy="35" r="17.5" fill="#ffd873"/><g fill="#a86400"><ellipse cx="41" cy="40.5" rx="7.4" ry="5.8"/><ellipse cx="31.8" cy="33" rx="2.7" ry="3.6"/><ellipse cx="37.8" cy="28" rx="2.7" ry="3.8"/><ellipse cx="44.6" cy="28" rx="2.7" ry="3.8"/><ellipse cx="50.4" cy="33" rx="2.7" ry="3.6"/></g></svg>`;
