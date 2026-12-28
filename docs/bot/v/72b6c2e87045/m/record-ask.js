// 방송 중 기록 연결 신청 알림(bbang/ui/record-ask-live.js)의 자리(기능표 청취자-잇기-01, 2026-12-23).
//  셸이 휴대폰에서도 그대로 띄우는데, PC 자리(아래에서 22px)는 휴대폰의 아래 단추 줄을 가려요. 머리줄 바로 아래로 옮기고 단추를 손가락 크기로 키워요.
export const ASK_CSS = '#recordAskFloat{top:calc(var(--m-top,56px) + 6px)!important;bottom:auto!important;width:calc(100vw - 32px);max-width:560px!important;min-height:48px!important}' +
  '#recordAskFloat span{flex:1}.recordAskBox .askRecord button,.recordAskBox .askSearch,.recordAskBox .askOther{min-height:44px!important}' +
  'html.mkM.mOffOn #recordAskFloat{display:none!important}';
if (typeof document !== 'undefined') document.head.append(Object.assign(document.createElement('style'), {id: 'mRecordAsk', textContent: ASK_CSS}));
