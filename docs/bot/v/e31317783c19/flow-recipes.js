// 생성한 초안은 저장을 누르기 전에는 방송에 영향을 주지 않는다.
export const starts={like:'좋아요를 받으면',timer:'시간을 정해 두면',manual:'직접 실행하면'};
export const actions={voice:'목소리로 읽기',branch:'조건 나누기',otherwise:'아니면',end:'끝',loop:'횟수 반복',wait:'기다리기',set:'임시 변수',store:'PC에 저장',calc:'계산하기',code:'코드 쓰기',format:'목록을 글로',hook:'외부 호출',spoon:'스푼 연결',memo:'메모'};
export const actionDefaults={
 voice:{text:'{nickname}님, 고마워요!'},branch:{left:'{{gift.spoonValue}}',op:'gte',right:'10'},loop:{times:2},wait:{ms:1000},
 set:{key:'점수',value:'1',op:'set'},store:{key:'점수',parent:'{{user.id}}',value:'1',op:'increment'},
 code:{text:'const a = Math.floor(Math.random() * 6)\ncontext.variables.결과 = a + 1\nconsole.log(context.variables.결과)'},
 calc:{key:'결과',value:'{{random.1-6}} + {{random.1-6}}'},format:{key:'목록',source:'response',template:'{{item.nickname}}',separator:', ',max:10},
 hook:{url:'',method:'GET',key:'결과',timeout:5000,retry:0},spoon:{action:'live',key:'정보'},memo:{text:''}
};
const chat=text=>({type:'chat',text}),board=text=>({type:'board',text}),gift=(minSpoons=1)=>({type:'gift',minSpoons});
const recipe=(title,when,...steps)=>({title,when,do:steps,on:true});
// 짧은 두 음을 WAV로 만든다. 브라우저는 음원을 재생하지 않는다.
function chime(){
 const rate=16000,n=rate/2,bytes=new Uint8Array(44+n*2),v=new DataView(bytes.buffer);
 const put=(i,s)=>bytes.set([...s].map(c=>c.charCodeAt(0)),i);
 put(0,'RIFF');put(8,'WAVEfmt ');put(36,'data');
 for(const [i,x] of [[4,36+n*2],[16,16],[24,rate],[28,rate*2],[40,n*2]])v.setUint32(i,x,true);
 for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true);
 for(let i=0;i<n;i++){
  const t=i/rate,u=t<.19?t:t-.19;
  v.setInt16(44+i*2,12000*Math.sin(Math.PI*2*(t<.19?659:988)*u)*Math.min(1,u*120)*Math.exp(-16*u),true);
 }
 return {type:'sound',audioData:'data:audio/wav;base64,'+btoa(String.fromCharCode(...bytes)),fileName:'맑은 종.wav',volume:65};
}
export function recipes(){
 return [
  recipe('첫 후원자 축하',{...gift(),first:true},chat('오늘 첫 후원은 {nickname}님이에요!\n함께해 주셔서 고마워요.'),chime()),
  recipe('목표 달성 공지',{...gift(),goal:1000},chat('오늘의 목표 달성!\n지금까지 {{live.total}}스푼이 모였어요.')),
  recipe('단골 입장 연출',{type:'join',visit:'regular'},chime(),chat('{nickname}님, 다시 오셨네요!')),
  recipe('시간 예약 공지',{type:'timer',at:'21:30'},chat('잠시 뒤 신청곡을 받을게요!')),
  recipe('첫 입장 환영',{type:'join',visit:'first'},chat('{nickname}님, 어서 오세요!')),
  recipe('좋아요 감사',{type:'like'},chat('{nickname}님, 좋아요 고마워요!')),
  recipe('후원 금액별 인사',gift(),{type:'branch',...actionDefaults.branch},chat('{nickname}님, {count}스푼이라니! 정말 고마워요.'),{type:'otherwise'},chat('{nickname}님, 응원 고마워요!'),{type:'end'}),
  recipe('매니저 공지',{type:'message',text:'!공지',match:'starts',role:'manager'},chat('오늘의 공지\n{{chat.message}}')),
  recipe('신청곡 안내',{type:'timer',interval:600,delay:60},chat('듣고 싶은 곡을 알려 주세요.\n!신청곡 가수 제목')),
  recipe('직접 카운트다운',{type:'manual'},chat('곧 시작할게요!'),{type:'wait',ms:3000},chat('지금 시작합니다!')),
  recipe('첫 팔로우 알림',{type:'follow'},board('{nickname}님이 팔로우했어요.')),
  recipe('주사위 두 개',{type:'message',text:'!주사위'},{type:'calc',...actionDefaults.calc},chat('{nickname}님, 두 주사위의 합은 {{variable.결과}}입니다!')),
  recipe('내 채팅 횟수',{type:'message',match:'all',text:''},{type:'store',...actionDefaults.store,key:'채팅'},{type:'branch',left:'{{chat.message}}',op:'eq',right:'!채팅수'},chat('{nickname}님의 채팅은 {{storage.채팅.{{user.id}}}}줄이에요.'),{type:'end'}),
  recipe('응원 두 번',{type:'message',text:'!응원'},{type:'loop',times:2},chat('{{loop.index}}번째 응원!'),{type:'wait',ms:1500},{type:'end'}),
  recipe('후원자 이름 읽기',gift(10),{type:'voice',text:'{nickname}님, {count}스푼 고마워요!'},chime())
 ];
}
export function fromLine(raw){
 const t=raw.trim(),quote=t.match(/["“‘']([^"”’']+)["”’']/)?.[1],cmd=t.match(/![^\s"'“”]+/)?.[0];
 const spoons=t.match(/(\d+)\s*스푼/),clock=t.match(/(\d{1,2}):([0-5]\d)/),period=t.match(/(\d+)\s*(분|초)마다/);
 let w;
 if(period)w={type:'timer',interval:+period[1]*(period[2]==='분'?60:1)};
 else if(clock)w={type:'timer',at:clock[1].padStart(2,'0')+':'+clock[2]};
 else if(/입장|들어오/.test(t))w={type:'join',visit:/단골|재입장|다시/.test(t)?'regular':/처음|첫/.test(t)?'first':''};
 else if(/팔로우|팬 등록/.test(t))w={type:'follow'};
 else if(/좋아요/.test(t))w={type:'like'};
 else if(spoons||/후원|선물/.test(t)){
  w=gift(+(spoons?.[1]||1));
  if(/첫|처음/.test(t))w.first=true;
  if(/목표|누적/.test(t)){w.goal=w.minSpoons;w.minSpoons=1;}
 }else if(cmd)w={type:'message',text:cmd,match:/시작/.test(t)?'starts':'eq'};
 else if(/수동|직접 실행/.test(t))w={type:'manual'};
 else throw Error('후원, 입장, 좋아요, !명령어, 21:30 또는 5분마다처럼 시작 조건을 적어 주세요.');
 if(/미만|이하|초과|제외|말고|하지 마/.test(t))throw Error('이 조건은 조건 나누기 블록에서 직접 골라 주세요.');
 if(t.includes('매니저'))w.role='manager';
 const line=quote||(w.type==='timer'||w.type==='manual'?'잠시 뒤에 시작할게요!':w.type==='join'?'{nickname}님, 어서 오세요!':'{nickname}님, 고마워요!');
 const steps=[],wait=t.match(/(\d+)\s*초\s*(?:후|뒤|기다)/);
 if(wait)steps.push({type:'wait',ms:+wait[1]*1000});
 if(/읽어|불러|목소리/.test(t))steps.push({type:'voice',text:line});
 if(/알림/.test(t))steps.push(board(line));
 if(!steps.some(a=>a.type!=='wait')||/채팅|공지/.test(t))steps.push(chat(line));
 if(/종소리|효과음|소리 틀/.test(t))steps.push(chime());
 return recipe(t.slice(0,40),w,...steps);
}
