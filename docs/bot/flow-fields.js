import {displayPhrase} from './phrase-example.js';
// 카드의 단계와 시작 조건에 공통으로 쓰는 입력 칸.
export function fields(e,obj,attr){
 const field=(key,title,type='text',hint='')=>{
  const phrase=(key==='text'&&['voice','memo'].includes(obj.type))||key==='template'||key==='separator';
  const v=e(phrase?displayPhrase(obj[key]):obj[key]??''),data=attr+' data-key="'+key+'"'+(phrase?' data-phrase':'');
  let input;
  if(typeof type==='object')input='<select '+data+'>'+Object.entries(type).map(([id,label])=>'<option value="'+e(id)+'" '+(id===String(obj[key]??'')?'selected':'')+'>'+e(label)+'</option>').join('')+'</select>';
  else if(type==='textarea')input='<textarea '+data+' placeholder="'+e(hint)+'">'+v+'</textarea>';
  else if(type==='checkbox')input='<input type="checkbox" '+data+(obj[key]?' checked':'')+'>';
  else input='<input autocomplete="off" type="'+type+'" '+data+' value="'+v+'" placeholder="'+e(hint)+'">';
  return '<label class="'+(type==='checkbox'?'fl-inline':'fl-field')+'">'+title+input+'</label>';
 };
 return field;
}
// 스푼 공식 연결(봇)로는 방송 정보와 지금 청취자만 알 수 있어요. 나머지는 스푼에 로그인한 무무에서만 돼요
export const spoonRests=a=>a.type==='spoon'&&a.action!=='live'&&(a.action!=='user'||!!a.query);
const spoonOnly={member:'멤버 프로필',search:'방송 청취자 검색',followers:'내 팔로워',block:'방송 차단',addManager:'방송 매니저 지정',removeManager:'방송 매니저 해제'};
export function stepFields(a,i,e,live){
 const f=fields(e,a,'data-step="'+i+'"');
 switch(a.type){
  case 'voice':return f('text','Windows 한국어 음성으로 읽을 글','textarea');
  case 'branch':return f('left','비교할 값')+f('op','조건',{eq:'같다',ne:'다르다',contains:'포함한다',excludes:'포함하지 않는다',starts:'시작한다',gt:'크다',gte:'이상이다',lt:'작다',lte:'이하이다',regex:'정규식'})+f('right','기준값');
  case 'loop':return f('times','반복 횟수','number');
  case 'wait':return f('ms','기다릴 시간 (1초 = 1000ms)','number');
  case 'store':case 'set':return f('key','변수 이름')+f('op','저장 방식',{set:'바꾸기',increment:'더하기',decrement:'빼기',append:'이어 붙이기'})+f('value','값')+f('parent','사람별로 나누려면 {{user.id}}')+'<p class="fl-help">'+e('{{'+(a.type==='store'?'storage':'variable')+'.'+(a.key||'이름')+(a.parent?'.'+a.parent:'')+'}}')+'</p>';
  case 'code':return f('text','간단한 JavaScript 문장','textarea')+'<p class="fl-help">숫자 계산, 큰따옴표 글, const·let, Math.random(), Math.floor(), context.variables.이름 대입과 console.log를 한 줄씩 써요. 외부 요청은 별도 블록을 쓰세요.</p>';
  case 'calc':return f('value','계산식 (+ − * / % 괄호)')+f('key','결과 변수');
  case 'format':return f('source','목록 이름')+f('template','항목마다 쓸 글')+f('separator','사이에 넣을 글')+f('max','최대 항목 수','number')+f('key','결과 변수');
  case 'memo':return f('text','방송에 나가지 않는 메모','textarea');
  case 'spoon':return f('action','동작',{live:'방송 정보',user:'청취자 정보',...(live?spoonOnly:spoonOnly[a.action]?{[a.action]:spoonOnly[a.action]+' · 봇에서는 쉬어요'}:{})})+
   (live?f('query','검색어 또는 멤버 번호 (비우면 현재 청취자)')+'<p class="fl-help">차단·매니저는 시작 조건에서 지정한 고유닉의 본인에게만 적용돼요.</p>':'')+f('key','결과 변수');
  case 'hook':return f('method','요청',{GET:'GET',POST:'POST',PUT:'PUT',DELETE:'DELETE'})+f('url','공개 HTTPS 주소','text','https://example.com/')+
   '<p class="fl-help">시각·난수만 바꿔 넣어요. 주소와 본문은 설정에 남으니 비밀값은 넣지 마세요.</p>'+
   f('format','본문 형식',{json:'JSON',form:'폼'})+f('body','본문','textarea')+f('key','결과 변수')+
   '<details><summary>헤더와 인증, 시간 제한</summary>'+f('headers','한 줄에 헤더 하나','textarea','Accept: application/json')+f('scheme','인증',{Bearer:'Bearer',Basic:'Basic'})+f('auth','PC 인증 이름 (영문 대문자·숫자·밑줄)')+
   '<p class="fl-help">환경 변수 MUNCHKIN_HOOK_이름과 MUNCHKIN_HOOK_이름_ORIGIN에 인증값과 사이트를 따로 설정해요.</p>'+f('timeout','시간 제한 (ms)','number')+f('retry','실패할 때 재시도 횟수','number')+'</details>';
  default:return '';
 }
}
export function startFields(w,i,e,fans=true){
 const f=fields(e,w,'data-start="'+i+'"');
 let s='';
 if(w.type==='timer')return f('at','매일 이 시각에 (PC 기준)','time')+'<p class="fl-help">시각을 비우면 아래 간격으로 반복해요.</p>'+f('interval','반복 간격 (초)','number')+f('delay','처음 기다릴 시간 (초)','number');
 if(w.type==='manual')return '<p class="fl-help">저장한 뒤 방송 중에 직접 실행해요.</p>';
 if(w.type==='message')s+=f('match','채팅 조건',{eq:'정확히 일치',starts:'이 말로 시작',contains:'이 말 포함',regex:'정규식',all:'모든 채팅'})+(w.match==='all'?'':f('text','찾을 말'));
 if(w.type==='gift')s+=f('minSpoons','몇 스푼 이상','number');
 if(w.type==='sticker'||w.type==='gift')s+=f('first','이번 방송 첫 후원만','checkbox')+f('goal','누적 목표를 넘을 때 (스푼)','number')+f('quantity','최소 수량','number')+f('combo','최소 콤보','number');
 if(w.type==='join')s+=f('visit','입장',{ '':'모든 입장',first:'이번 방송 첫 입장',regular:'단골 · 이번 방송 재입장'});
 return s+'<details '+(w.role||w.tag?'open':'')+'><summary>대상 고르기</summary>'+f('role','권한',{'':'모두',manager:'DJ와 매니저',dj:'DJ',...(fans?{fan:'확인된 팬'}:w.role==='fan'?{fan:'팬 · 이번 방송에 팔로우한 분만'}:{})})+f('tag','고유닉 (선택)')+'</details>';
}
export const variableGuide='<details class="fl-guide"><summary>변수 사용법</summary><p>보낼 글이나 조건에 아래 표시를 넣어 보세요.</p>'+
 ['user.nickname','user.id','user.tag','user.plan','chat.message','chat.type','gift.name','gift.amount','gift.combo','gift.spoonValue','live.title','live.listenerCount','live.total','dj.nickname','trigger.type','time.now','time.date','time.datetime','time.timestamp','random.1-100','loop.index','variable.결과','storage.점수.{{user.id}}','response'].map(k=>'<code>'+displayPhrase('{{'+k+'}}')+'</code>').join(' ')+'</details>';

