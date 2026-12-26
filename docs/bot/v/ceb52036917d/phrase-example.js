// 문구 칸 미리 보기(2026-11-17 UI 검토 B11 — 문구 칸에 {nickname}·{user} 같은 영어 자리표시가 그대로 보여 개발을 모르는 DJ가 지우거나 잘못 고쳤다):
//  칸 아래에 "예: 밤톨님 어서 오세요!"처럼 자리표시를 실제 예시로 풀어 한 줄로 보여 준다.
//  화면에만 보이는 글이다 — 저장되는 문구와 엔진이 받는 자리표시({nickname} 등)는 그대로. 예시 이름은 지어낸 것(밤톨·달무리).
//  같은 뜻의 자리표시는 화면마다 이름이 달라도({nickname}·{user}) 같은 예시로 풀린다.
export const EXAMPLE_VALUES = Object.freeze({
  nickname: '밤톨', user: '밤톨', tag: 'jl-3', count: '100', amount: '300스푼', title: '단골', planLevel: '2',
  host_nickname: '달무리', host_tag: 'jl-1', message: '방송 잘 보고 있어요', result: '4', min: '3', content: '상담 끝',
  date: '12월 25일', month: '12', index: '1', current: '3,000', goal: '10,000', percent: '30', dday: 'D-5',
  rank: '1위 밤톨 · 2위 사탕요정', choice_rank: '1위 밤톨', like_rank: '1위 사탕요정', time_rank: '1위 달무리', fundings: '1. 새 마이크 30%'
});
const SLOT = /\{([a-zA-Z_]+)\}/g;
// 자리표시를 예시로 푼 글. 모르는 자리표시는 한글 이름표(labels)가 있으면 [이름], 없으면 그대로.
export function exampleText(text, {values = EXAMPLE_VALUES, labels = {}} = {}) {
  return String(text ?? '').replace(SLOT, (m, k) => (Object.hasOwn(values, k) ? values[k] : labels[k] ? `[${labels[k]}]` : m));
}
// 칸 아래 한 줄: 자리표시가 든 글일 때만 "예: …"(두 줄까지, 줄은 " / "로 잇는다). 없으면 빈 글.
export function exampleLine(text, opts) {
  const s = String(text ?? '');
  if (!/\{[a-zA-Z_]+\}/.test(s)) return '';
  const lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
  const shown = lines.slice(0, 2).map((l) => exampleText(l, opts)).join(' / ');
  return '예: ' + shown + (lines.length > 2 ? ' …' : '');
}

// 예전 한글 원문과 별칭({user}, {nickname} 등)을 같은 토큰으로 합치지 않는다.
const slots={
 nickname:'닉네임',user:'사용자',tag:'고유 번호',count:'스푼',amount:'수량',title:'칭호',planLevel:'플랜 단계',
 host_nickname:'DJ 닉네임',host_tag:'DJ 고유닉',rank:'순위',choice_rank:'초이스 순위',like_rank:'좋아요 순위',time_rank:'방송 시간 순위',
 message:'후원자 채팅',fundings:'펀딩 목록',month:'몇 월',index:'번호',current:'모인 스푼',goal:'목표 스푼',percent:'퍼센트',dday:'남은 날',
 result:'나온 숫자',min:'몇 분',content:'내용',date:'날짜',visits:'방문 횟수',streak:'연속 방문',days:'지난 일수',
 song:'신청곡',sticker:'스티커',stickers:'스티커 수',quantity:'개수',combo:'콤보',chat:'채팅',gifts:'후원 횟수',
 level:'레벨',exp:'경험치',lotto:'복권',lp:'복권 게이지',lpMax:'목표 게이지',gained:'받은 복권', nextExp:'다음 레벨 경험치',heart:'좋아요',attend:'오늘 출석',
 'user.nickname':'청취자 닉네임','user.id':'청취자 번호','user.tag':'청취자 고유닉','user.plan':'청취자 플랜','user.manager':'매니저 여부',
 'chat.message':'채팅 글','chat.type':'채팅 종류','gift.name':'스티커 이름','gift.amount':'스티커 개수','gift.combo':'후원 콤보','gift.spoonValue':'후원 스푼',
 'live.title':'방송 제목','live.listenerCount':'청취자 수','live.total':'총 스푼','live.gifts':'총 후원 횟수','dj.nickname':'방송자 닉네임','trigger.type':'시작 조건',
 'time.now':'지금 시각','time.date':'오늘 날짜','time.datetime':'날짜와 시각','time.timestamp':'타임스탬프','random.1-100':'무작위 숫자','loop.index':'반복 순서',response:'응답'
};
const rawSlots=new Map(Object.entries(slots).map(([k,v])=>[v,k]));
export const displayPhrase=text=>String(text??'').replace(/\{([^{}]+)\}/g,(m,k)=>Object.hasOwn(slots,k)?'{'+slots[k]+'}':m);
export function storedPhrase(value,original=''){
 const raw=String(original??''),shown=displayPhrase(raw),next=String(value);
 if(next===shown.replace(/\r\n?/g,'\n'))return raw;
 // 바뀌지 않은 앞뒤는 원문 그대로 둔다. 원래부터 한글이던 중괄호와 줄바꿈도 포함한다.
 let first=0,last=0;
 const before=shown.replace(/\r\n?/g,'\n');
 while(first<before.length&&before[first]===next[first])first++;
 while(last<Math.min(before.length,next.length)-first&&before.at(-1-last)===next.at(-1-last))last++;
 const kept=new Map();
 let pos=0;
 for(const m of raw.matchAll(/\{[^{}\r\n]+\}|\r\n?|\n|[^{}\r\n]+|[{}]/g)){
  const label=displayPhrase(m[0]).replace(/\r\n?/g,'\n');
  if(pos+label.length<=first)kept.set(pos,m[0]);
  else if(pos>=before.length-last)kept.set(pos+next.length-before.length,m[0]);
  pos+=label.length;
 }
 return next.replace(/\{([^{}\r\n]+)\}|\n/g,(m,k,i)=>kept.get(i)??(rawSlots.has(k)?'{'+rawSlots.get(k)+'}':m));
}
