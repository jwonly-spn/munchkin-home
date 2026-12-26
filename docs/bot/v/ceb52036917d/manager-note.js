// 매니저·팔로우·스푼 연결 안내 글(화면 공통 — 봇 화면 틀·상황판·입장 설정·매니저 명령·스푼 API 봇 화면. 봇 엔진의 작동 기록·상황판 알림도 이 파일을 불러 쓴다).
// 문서·창 없이 도는 글뿐이라 노드(엔진·시험)에서도 그대로 불러 쓴다. 다른 파일을 불러오지 않는다.
// 2026-10-20 스푼 개발자 센터 v1.1.0(2026-10-14): 봇 계정이 DJ 를 팔로우하는 API(POST /v1/live/follow, 권한 dj.follow)가 생겼다.
//  먼치킨은 방송을 켜면 봇이 저절로 DJ 를 팔로우한다(새 권한에 동의한 DJ) → 방송이 끝난 뒤 스푼 앱에서 봇 계정을 고정 매니저로 둘 수 있다.
//  예전에 "스푼 연결"을 한 DJ 는 "스푼 다시 연결"로 새 권한에만 동의하면 된다(스푼은 새로 요청한 권한만 보여 준다).

// 받침이 있으면 a, 없으면 b(이름 끝 글자 — 한글이 아니면 b)
const pick=(word,a,b)=>{const c=String(word??'').normalize('NFC').trim().slice(-1).charCodeAt(0);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b;};
export const BOT_NAME_DEFAULT='먼치킨';
// 매니저 안내 두 문장(2026-10-20 — 여섯 곳(알림 띠·시작하기·상황판·입장 설정·스푼 API 봇 화면·매니저 명령)에 따로 있던 글을 하나로).
// 스푼 v1.1.0: 이번 방송 매니저로 지정·해제하면 다시 연결하지 않아도 몇 초 안에 반영된다(예전 글의 "방송 중에 지정했다면 다시 연결"은 뺐다).
// 매니저가 아니어도 봇은 청취자 목록으로 2~3초 뒤에 인사한다(목록을 받는 간격은 스푼 하루 한도 — 모든 DJ 합산 — 에 맞춘다).
// name: 봇 계정 닉네임(모르면 먼치킨). 조사는 이름 끝 글자 받침에 맞춘다.
// 2026-11-15(사용자 "매니저를 줘야 정상 작동된다고 제대로 알려줘" — 11/14 새 DJ 첫 방송: 봇이 매니저가 아닌 채 4분 만에 끝): "지정하지 않아도 2~3초 뒤에는 인사해요"
//  처럼 괜찮다고 달래던 말을 뺐다. 매니저가 아니면 스푼이 입장 알림·팔로우 알림을 보내지 않는다 → 입장 인사는 청취자 목록으로만 늦게(잠깐 왔다 간 사람은 빠질 수 있다),
//  팔로우 감사·팔로우 보상은 아예 나가지 않는다. 그래서 "꼭 지정해야 제대로 일해요"로 적는다(MANAGER_WHY — 매니저가 아닐 때 안 되는 것).
export const MANAGER_WHY='매니저가 아니면 입장 인사가 늦거나 빠지고, 팔로우 감사는 나가지 않아요.';
export function managerNote(name){const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT;return`먼치킨이 제대로 일하려면 봇 계정 '${n}'${pick(n,'을','를')} 꼭 매니저로 지정해 주세요. 스푼 앱 청취자 목록에서 이 방송의 매니저로 지정하면 몇 초 안에 반영돼요. ${MANAGER_WHY}`;}
export const MANAGER_NOTE=managerNote();
// 방송 전 빨간 띠(2026-11-15 사용자 "그 문구를 최대한 잘 보이게 볼 수밖에 없게"): 매니저를 아직 지정하지 않았으면 모든 화면 맨 위에 늘(나중에 없음)
export function managerBandText(name){const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT;return`꼭 해 주세요: 봇 계정 '${n}'${pick(n,'을','를')} 매니저로 지정해야 먼치킨이 제대로 일해요. ${MANAGER_WHY}`;}
// "자세히"에 접어 두는 한 줄(글로 그리는 화면 — 스푼 API 봇 화면·매니저 명령): 고정 매니저(방송마다 지정하지 않아도 되는 매니저)
export const MANAGER_FIXED_NOTE='고정 매니저는 봇이 DJ님을 팔로우한 뒤, 방송이 끝났을 때 스푼 앱에서 지정할 수 있어요. 팔로우는 방송을 켜면 봇이 저절로 해요(새 권한에 동의한 뒤).';

// 봇이 아직 이 방송의 매니저가 아닐 때(2026-11-07 완전형 2번 — 방송하는 중에 처음 연결한 DJ 6명이 모두 떠났다. 입장 알림을 한 번도 못 받음):
//  알림 띠·상황판·작동 기록이 같은 한 글을 쓴다(예전에는 "이 방송의 매니저로 지정하면…" 띠와 "팔로우했어요… 방송이 끝난 뒤 고정 매니저로" 기록 두 가지가 따로 떴다).
//  고정 매니저는 봇 계정이 DJ 를 팔로우해야 지정할 수 있다(스푼 규칙). 팔로우(POST /v1/live/follow)는 방송 중에만 되므로 봇은 방송에 들어간 뒤 저절로 한다.
// 2026-11-15: 방송 중 띠도 "지금" 할 일을 먼저(이 방송의 매니저로 지정 — 몇 초 안에 반영) · 안 되는 것 · 방송이 끝나면 고정 매니저.
export function notManagerNote(name){const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT,obj=pick(n,'을','를');return`봇 계정 '${n}'${pick(n,'이','가')} 아직 매니저가 아니라 제대로 일하지 못하고 있어요. ${MANAGER_WHY} 지금 스푼 앱 청취자 목록에서 '${n}'${obj} 매니저로 지정해 주세요(몇 초 안에 반영돼요). 방송이 끝나면 고정 매니저로 두세요.`;}
export const NOT_MANAGER_NOTE=notManagerNote();
// "하는 법"(알림 띠·방송 전에 해 둘 것): 지금 바로 · 방송이 끝나면 · 팔로우 상태 한 줄. follow = 방 상태의 follow({state}) — 모르면 null.
export function managerHow(name,follow=null){
 const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT,obj=pick(n,'을','를'),subj=pick(n,'이','가');
 const state=follow&&typeof follow==='object'?follow.state:null;
 const followLine=state==='ok'?`'${n}'${subj} DJ님을 팔로우해 두었어요 ✓ 이제 고정 매니저로 지정할 수 있어요.`
  :state==='blocked'?FOLLOW_BLOCKED_TEXT
  :state==='noScope'?FOLLOW_SCOPE_TEXT
  :`고정 매니저는 '${n}'${subj} DJ님을 팔로우해야 지정할 수 있어요(스푼 규칙). 팔로우는 봇이 방송에 들어오면 저절로 해요.`;
 return[`지금 바로: 스푼 앱 청취자 목록에서 '${n}'${obj} 이 방송의 매니저로 지정하면 몇 초 안에 바로 인사해요.`,
  `방송이 끝나면: 스푼 앱에서 '${n}'${obj} 고정 매니저로 지정해 두세요. 다음 방송부터는 따로 지정하지 않아도 돼요.`,followLine];
}

// 새 권한(dj.follow — 2026-10-22 부터 donations.read·events.follow·me.read 도)에 아직 동의하지 않은 DJ 에게(알림 띠·스푼 API 봇 화면)
export const FOLLOW_SCOPE_TEXT='새 기능(자동 팔로우·놓친 후원 찾기·팔로우 감사)을 쓰려면 "스푼 다시 연결"을 눌러 새 권한에 한 번 동의해 주세요.';
// 스푼이 팔로우를 거절했다(403 OAPI_MNGR_0211 — DJ 가 봇 계정을 차단했을 수 있다). 다시 해도 같아서 봇은 다시 부르지 않는다("스푼 다시 연결"을 하면 다시 해 본다).
export const FOLLOW_BLOCKED_TEXT='봇 계정이 차단된 것 같아요. 봇이 DJ님을 팔로우하지 못했어요. 차단을 풀었다면 "스푼 다시 연결"을 눌러 주세요.';

// 봇 계정이 이 방송에 들어가지 못함(2026-11-07 — 스푼 403 OAPI_MNGR_0209. 스푼 문서: "방송에 입장할 수 없어요. DJ 가 봇을 차단했을 수 있어요" ·
//  "다시 동의·다시 연결로는 풀리지 않고 DJ 가 직접 풀어줘야 해요"). 봇은 5분마다 다시 들어가 본다(open-room #stopped). 작동 기록에는 막힌 동안 한 번만 남긴다.
//  강퇴(이번 방송에서 내보내기)도 같은 답이 오는지는 스푼 문서에 없다 — 그래서 두 경우를 함께 알린다.
export const BLOCKED_RETRY_MIN=5;
export function blockedNote(name){const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT;return`봇 계정 '${n}'${pick(n,'이','가')} 이 방송에 들어가지 못하고 있어요. "스푼 다시 연결"로는 풀리지 않아요.`;}
export function blockedHow(name){
 const n=String(name??'').trim().slice(0,40)||BOT_NAME_DEFAULT,obj=pick(n,'을','를');
 return[`스푼에서 '${n}'${obj} 차단했다면: 스푼 앱의 차단 목록에서 '${n}' 차단을 풀어 주세요. 풀면 ${BLOCKED_RETRY_MIN}분 안에 봇이 다시 들어와요. 바로 들어오게 하려면 [다시 들어가기]를 눌러요.`,
  `이번 방송에서 '${n}'${obj} 내보냈다면(강퇴): 이번 방송에는 다시 들어오지 못할 수 있어요. 다음 방송부터는 들어와요.`];
}
export const BLOCKED_LOG='스푼 API 봇: 봇 계정이 이 방송에 들어가지 못하고 있어요. 스푼 앱에서 봇 계정 차단을 풀거나, 이번 방송에서 내보냈다면 다음 방송부터 들어와요. 막혀 있는 동안 5분마다 조용히 다시 들어가 봐요.';

// 키우기 사이트 올리기가 캐릭터 이름 겹침(서버 409 — 같은 캐릭터 이름을 다른 DJ 가 먼저 씀)으로 막혔을 때(2026-11-07 — 한 기기가 하루 종일 1시간에 2번씩
//  실패했는데 DJ 는 모르고 있었다). 키우기 화면 맨 위 띠와 봇 화면 알림 띠가 같은 글을 쓴다. name = DJ 캐릭터 이름(모르면 빈 글).
//  기본 이름 "DJ"(정하지 않음 — 엔진 CHARACTER_DEFAULT, 2026-11-18): 본체가 올리지 않고 같은 띠를 띄운다. 겹침 띠와 같은 문장 모양·[이름 바꾸기] 단추와 같은 말(ux-writing 점검).
export function kiugiNameText(name){const n=String(name??'').trim().slice(0,20);if(n.toLowerCase()==='dj')return "키우기 이름이 기본 'DJ'라 키우기.com 에 올라가지 않아요 — 나만의 이름으로 바꿔 주세요.";return n?`키우기 이름 '${n}'${pick(n,'이','가')} 다른 DJ와 겹쳐 키우기.com 에 올라가지 않아요 — 이름을 바꿔 주세요.`:'키우기 이름이 다른 DJ와 겹쳐 키우기.com 에 올라가지 않아요 — 이름을 바꿔 주세요.';}

// 같은 스푼 계정의 먼치킨 두 곳(2026-10-14 스푼 v1.1.0): 같은 앱은 DJ 마다 연결 하나 — 다른 곳(다른 PC 의 먼치킨)이 새로 연결하면 이쪽 연결이
// end DUPLICATE_CONNECTION 으로 닫힌다. 스푼: "다시 연결하지 마세요"(다시 붙으면 두 연결이 서로 번갈아 끊는다) → 봇은 멈추고 DJ 가 고른다.
// "그래도 이 PC에서 쓰기"를 누르면 이 PC 가 다시 연결하고, 그 PC 의 먼치킨이 같은 안내를 받고 멈춘다. 엔진(open-room)·알림 띠·스푼 API 봇 화면이 같은 글을 쓴다.
export const DUPLICATE_TEXT='다른 PC의 먼치킨이 이 스푼 계정으로 이미 연결돼 있어요. 이 PC에서 쓰려면 "그래도 이 PC에서 쓰기"를 눌러 주세요. 그대로 두면 이번 방송은 쉬고, 다음 방송에 다른 먼치킨이 없으면 저절로 들어가요.';
// 스푼이 까닭(번호) 없이 연결을 거절하는 동안(2026-12-24): 권한 문제가 아니라 다시 연결을 부탁하지 않는다. 엔진(open-room)과 스푼 API 봇 화면이 같은 글을 쓴다.
//  다시 해 보는 간격(client.mjs REFUSED_MS)이 방송 중이면 2분까지, 방송을 기다리는 중이면 5분까지라 글이 둘이다(2026-12-25).
export const SPOON_REFUSED_TEXT='스푼이 봇의 연결을 잠시 받지 않고 있어요. 1~2분마다 저절로 다시 해 보고 있어요.';
export const SPOON_REFUSED_WAIT_TEXT='스푼이 봇의 연결을 잠시 받지 않고 있어요. 1~5분마다 저절로 다시 해 보고 있어요.';
export const isRefusedText=text=>text===SPOON_REFUSED_TEXT||text===SPOON_REFUSED_WAIT_TEXT;
export const TAKE_OVER_LABEL='그래도 이 PC에서 쓰기',TAKE_OVER_TWICE='한 번 더 누르면 이 PC에서 써요';
