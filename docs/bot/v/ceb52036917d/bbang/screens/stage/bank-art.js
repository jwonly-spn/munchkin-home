// 통장(bank.js)과 메뉴판(menu.js)이 같이 쓰는 작은 그림. 선 굵기와 크기를 하나로 맞춰요.
const line=body=>`<svg class="ba" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const art={
 spoon:line('<g transform="rotate(42 12 12)"><path d="M12 1.6c3 0 4.6 2.6 4.6 5.4S15 12 12 12 7.4 9.8 7.4 7 9 1.6 12 1.6Z" fill="currentColor" fill-opacity=".22"/><path d="M12 12v10.4" stroke-width="2.4"/></g>'),
 wheel:line('<circle cx="12" cy="13" r="8.5"/><path d="M12 13V4.5M12 13l7.4 4.2M12 13l-7.4 4.2"/><path d="m10.4 1.6 1.6 2.9 1.6-2.9Z" fill="currentColor"/>'),
 shield:line('<path d="M12 21.5c5-2 8-5.2 8-10.5V5.2L12 2.5 4 5.2V11c0 5.3 3 8.5 8 10.5Z"/><path d="M12 8v7M8.5 11.5h7"/>'),
 crack:line('<path d="M12 21.5c5-2 8-5.2 8-10.5V5.2L12 2.5 4 5.2V11c0 5.3 3 8.5 8 10.5Z"/><path d="M8.5 11.5h7"/>'),
 target:line('<path d="M5 21V3.5M5 4.5h13l-2.8 4 2.8 4H5"/>'),
 pick:line('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/><path d="M9.2 9.2h5.6v5.6H9.2Z" fill="currentColor"/>'),
 menu:line('<path d="M7 3v7a2.5 2.5 0 0 1-5 0V3M4.5 3v18M20 21V3c-3 1-4.5 4-4.5 7.5V14H20"/>'),
 mic:line('<rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3M8.5 21.5h7"/>'),
 percent:line('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.7"/><circle cx="17" cy="17" r="2.7"/>'),
 back:line('<path d="M4 9h11a5 5 0 0 1 0 10H8M8 4.5 3.5 9 8 13.5"/>'),
 hand:line('<path d="M12 21s-8-4.7-8-10.7A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.3C20 16.3 12 21 12 21Z"/>'),
 targetPlus:line('<path d="M5 21V3.5M5 4.5h13l-2.8 4 2.8 4H5"/><path d="M14 18.5h7M17.5 15v7"/>'),
 targetMinus:line('<path d="M5 21V3.5M5 4.5h13l-2.8 4 2.8 4H5"/><path d="M14 18.5h7"/>'),
 lotto:line('<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.8" stroke-width="1.2"/><path d="M10 9.8h4L11.5 14.5"/>'),
 ticket:line('<path d="M3 8a2 2 0 0 0 0 0V6.5h18V10a2 2 0 0 0 0 4v3.5H3V14a2 2 0 0 0 0-4Z"/><path d="M14.5 7v10" stroke-dasharray="1.5 3"/>'),
 star:line('<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8Z"/>'),
 broom:line('<path d="M5 7h14M10 7V4h4v3M7 7l1 13.5h8L17 7"/>')
};
// 통장 줄이 무엇인지: 거래 종류(type)와 이유 글로 정해요. 모르는 종류는 DJ 가 손으로 고친 것으로 봐요.
export function kindOf(r){
 const t=String(r.type||''),why=String(r.reason||'');
 if(/refund/.test(t))return'back';
 if(/^donation|^sticker/.test(t))return'spoon';
 if(/^roulette/.test(t))return'wheel';
 if(/^pick/.test(t))return'pick';
 if(/^voice/.test(t))return'mic';
 if(/^menu/.test(t))return'menu';
 if(t==='interest')return'percent';
 if(t==='daily-wipe')return'broom';
 if(/실드/.test(why))return'shield';
 if(/펀딩/.test(why))return'target';
 return'hand';
}
