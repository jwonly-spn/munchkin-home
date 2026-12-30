// 먼치킨 봇이 입는 옷. 봇 엔진이 /bbang/look.js 를 이 파일로 내줘요(모양은 bbang/look.js 와 같아야 해요 — tests/split/look-words.test.mjs).
//  색 · 글꼴 · 모양은 화면 다섯 가지(looks/*.css, 고르는 부품은 appearance.js)에 있어요.
// 로고 얼굴은 글자색을 따라가요(옷마다 색이 달라도 보여요). 모양은 옷 파일과 looks/base.css 에 있어요.
const face='<svg class="mkFace" viewBox="0 0 64 60" aria-hidden="true"><path class="mkHead" d="M12 29 L14 14 L26 22Z M52 29 L50 14 L38 22Z M6 40C6 27 18 21 32 21S58 27 58 40C58 50 49 54 32 54S6 50 6 40Z"/><ellipse class="mkEye" cx="23" cy="39" rx="2.9" ry="2.9"/><ellipse class="mkEye" cx="41" cy="39" rx="2.9" ry="2.9"/></svg>';
const brand='<div class="mkBrand" role="img" aria-label="먼치킨">'+face+'<span class="mkWord"><b>먼치킨</b><small>BOT</small></span></div>';
export const look={
  id:'munchkin',
  name:'먼치킨',
  mascot:'먼치킨',
  title:'먼치킨',
  caps:'먼치킨',
  full:'먼치킨',
  chatbot:'먼치킨 챗봇',
  file:'먼치킨',
  settingsFile:'먼치킨-설정',
  home:'홈',           // 첫 메뉴 이름
  icon:'/bot/munchkin/mark.svg',
  art:{
    face:'/bot/munchkin/mark.svg',
    card:'/bot/munchkin/mark.svg',
    mini:'/bot/munchkin/mark.svg',
    themes:null,               // 무무 화면 사진이라 쓰지 않아요. 새 사진은 옷을 고른 뒤에 넣어요
    steps:null,
    scenes:null
  },
  marks:{rail:brand,login:brand,setup:brand},
  theme:{key:'munchkin.theme'},
  has:{
    air:false,edit:false,viewer:false,mixer:false,capture:false,backgrounds:false,recording:false,call:false,spoon:false,
    moderate:false,profile:false,guard:false,voice:false,bossCast:false,greetKinds:false,mumuNews:false,
    // 송출이 있어야 되는 콘텐츠 방송(큐시트)과 캐치마인드는 빼요(2026-12-23 지원 님).
    content:false,catchmind:false,
    // 봇 화면이라 ‘먼치킨 봇 기록 가져오기’는 없어요(무무 기록 가져오기는 따로 있어요).
    botImport:false,reimport:false
  }
};

// 먼치킨 모바일(tools/build-web-screen.mjs 가 덧붙임): 송출이 없어 뺀 칸
look.mobile=true;look.has.mobile=true;look.has.content=false;look.has.catchmind=false;
