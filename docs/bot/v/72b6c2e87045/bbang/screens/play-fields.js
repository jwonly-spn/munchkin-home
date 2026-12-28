import {esc} from '../ui/common.js';
import {rewardChoices} from '../../season-kind.js';

const extra={
 chosung:'enabled 미니게임 사용|chosung.packs 단어 묶음|chosung.customLabel 내 단어 이름|chosung.customWords 내 단어 (한 줄에 하나씩)|chosung.reward 정답 보상',
 updown:'enabled 미니게임 사용|updown.cmd 명령어|updown.batchSec 정답 확인 간격(초)|updown.reward 정답 보상',
 rps:'rps.rewardCapPerLive 방송당 보상 횟수|rps.reward 승리 보상',
 auto:'auto.games 자동으로 진행할 놀이',
 ox:'enabled 채팅 명령 사용|pool 문제 순서|packs 기본 문제 묶음|questions 내 문제|reward 생존 보상',
 balance:'enabled 채팅 명령 사용|pool 질문 순서|packs 기본 질문 묶음|questions 내 질문',
 auction:'enabled 채팅 명령 사용|maxBid 입찰 상한|minuteNotice 1분 전 알림|bidCmd 입찰 명령어|statusCmd 현황 명령어|startCmd 시작 명령어|endCmd 종료 명령어|cancelCmd 취소 명령어',
 gauge:'enabled 게이지 사용|cmd 명령어|milestones 중간 알림 (%)|announceCooldownSec 알림 간격(초)|statusCooldownSec 현황 확인 간격(초)|reward 달성 보상',
 teams:'enabled 팀전 사용|minScore 최소 점수|announceEveryMin 점수 알림 간격(분)|settleOnEnd 종료할 때 정산|cmd 팀 명령어|adminCmd 진행 명령어|rewards 이긴 팀 보상',
 lucky:'enabled 채팅 명령 사용|mode 뽑는 방식|winMode 당첨 인원|dropMode 탈락 방식|cmd 시작 명령어|nextCmd 다음 명령어|autoCmd 자동 명령어|stopCmd 멈춤 명령어|reward 당첨 보상',
 pick:'enabled 뽑기 사용|mode 뽑는 방법|nyangPrice 한 장 가격(냥)|album 추억앨범에 남기기|announce 결과 알림|cmd 뽑기 명령어|boardCmd 뽑기판 명령어',
 songs:'listCmd 대기열 명령어|cancelCmd 취소 명령어|boostCmd 앞당기기 명령어|nextCmd 다음 곡 명령어|removeCmd 삭제 명령어|closeCmd 마감 명령어|openCmd 열기 명령어',
 life:'coolSec 쉬는 시간(초)|workCmds 일하기 명령어|nameCmd 이름 명령어|linkCmd 연결 명령어|buyCmd 구매 명령어|playerCmds 플레이어 명령어|bankerCmds 뱅커 명령어|tieCmds 무승부 명령어',
 kiugi:'character.name 키우기 이름|fanpage.main 사이트 첫 화면에 표시|fanpage.bannedWords 아이디 금지어',
 draw:'pickMsg 당첨 안내',
 lotto:'cmdLottoGive 복권 지급 명령어|lotto1st 1등 포인트|lotto2nd 2등 포인트|lotto3rd 3등 포인트|lottoFail 꽝 포인트',
 stock:'mode 거래 방식|newsPct 뉴스 확률(%)|rate 환율|dividend 배당|loan 대출|loanRate 대출 이율(%)|short 공매도|delist 상장 폐지|rebuildGrant 재기 지원금|welcomeGrant 시작 자금|stocks 거래 종목',
 slides:'slides 배경 순서 (사진 번호를 한 줄에 하나씩)',
 reaction:'reactions 리액션 문구',
 funding:'customCmd 명령어|customHeader 제목|customFormat 표시 형식|showPercent 달성률 표시|showDday 남은 날짜 표시|notifyOnDonation 후원 알림|noticeCooldownSec 알림 간격(초)|donationNotice 후원 안내|fundings 펀딩 목록',
 firstboard:'chatMax 채팅에 보낼 칸 수 (0은 모두)|autoFill 자동으로 채우기|announce 채팅에 알리기|autoBg 방송 배경으로 쓰기|album 추억앨범에 남기기',
 fortune:'djBirthDate 생년월일 (비공개)|djBirthCalendar 달력|djRealName 이름 (비공개)|djBirthTime 태어난 시간 (비공개)|djBirthPlace 태어난 곳 (비공개)',
 shield:'directShield 청취자 통장으로 실드 사용',
};
export function specs(g){
 const fields=g.fields.filter(f=>!/^workCmds\.|^reactions\./.test(f));
 return fields.concat(extra[g.id]?.split('|')||[]);
}
const choices={
 pool:{mix:'내 문제 먼저, 그다음 기본 문제',mine:'내 문제만',bank:'기본 문제만'},
 endMode:{count:'정해진 문제 수까지',last:'한 명 남을 때까지'},
 winMode:{count:'정한 인원까지',open:'끝낼 때까지'},dropMode:{batch:'여러 명씩',one:'한 명씩'},
 djBirthCalendar:{solar:'양력',lunar:'음력 평달',leap:'음력 윤달'},
 answer:{O:'O',X:'X'},kind:{none:'없음',lotto:'복권',points:'포인트',roulette:'룰렛권',nyang:'냥',custom:'직접 전달'},
};
const modes={stock:{talk:'방송 중',play:'게임'},lucky:{first:'당첨자 뽑기',last:'마지막까지 남기'},pick:{spoon:'스푼',nyang:'냥',free:'무료'}};
export const get=(obj,path)=>path.split('.').reduce((v,k)=>v?.[k],obj);
export function fields(g,c,draft,state,btn,options){
 const id=g.id;
 function field(path,label,value=get(path.startsWith('@')?draft:c,path),values){
  const attr='data-field="'+esc(path)+'"'+(path==='autoFill'&&state.autoFillLocked?' disabled title="PLUS부터 쓸 수 있어요."':''),key=path.split('.').at(-1);
  const list=values||(key==='kind'?rewardChoices(choices.kind,value==='nyang'):choices[key])||(key==='mode'&&modes[id]);
  let input;
  if(list)input='<select '+attr+'>'+Object.entries(list).map(([k,t])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
  else if(typeof value==='boolean')input='<input type="checkbox" '+attr+(value?' checked':'')+'>';
  else if(Array.isArray(value))input='<textarea rows="3" '+attr+' data-lines="'+(key==='milestones'?'numbers':'text')+'">'+esc(value.join('\n'))+'</textarea>';
  else input='<input '+attr+' type="'+(typeof value==='number'?'number':id==='fortune'?'password':key==='endDate'?'date':'text')+'" value="'+esc(value)+'" autocomplete="off">';
  return '<label class="pField" '+(id==='ox'&&key==='count'?'data-ox-count '+(c.endMode==='last'?'hidden':''):'')+'>'+esc(label)+input+'</label>';
 }
 function reward(path,label){
  const r=get(c,path)||{};
  const wheels=Object.fromEntries([['basic','기본 룰렛'],...(options.roulettes||[]).map(x=>[x.id,x.name])]);
  if(r.rouletteId&&!wheels[r.rouletteId])wheels[r.rouletteId]=r.rouletteId;
  return field(path+'.kind',label,r.kind||'none')+
   (['lotto','points','roulette'].includes(r.kind)?field(path+'.amount','보상 수량',r.amount||1):'')+
   (r.kind==='custom'?field(path+'.text','전달할 보상'):'')+
   (r.kind==='roulette'?field(path+'.rouletteId','룰렛',r.rouletteId||'basic',wheels):'');
 }
 function section(spec){
  const [path,...words]=spec.split(' '),label=words.join(' '),value=get(c,path),key=path.split('.').at(-1);
  if(key==='slides'){
   const pictures=new Map((Array.isArray(state.pictures)?state.pictures:[]).map(x=>[x.id,x]));
   const ordered=[...new Set([...value,...pictures.keys()])];
   return '<fieldset class="pPacks"><legend>배경을 보여 줄 순서로 골라요. 선택을 풀고 다시 고르면 맨 뒤에 놓여요.</legend>'+ordered.map(id=>{
    const p=pictures.get(id),n=value.indexOf(id);
    return '<label><input type="checkbox" data-field="slides" data-choice="'+esc(id)+'" '+(n>=0?'checked':'')+'>'+(p?'<img width="48" height="48" alt="" src="/api/backgrounds/'+encodeURIComponent(id)+'/thumb">':'')+esc((n>=0?(n+1)+' · ':'')+(p?.name||id))+'</label>';
   }).join('')+'</fieldset>';
  }
  if(key==='packs'||key==='games'){
   const rows=key==='games'?[{key:'chosung',name:'초성 퀴즈'},{key:'updown',name:'업다운'},{key:'balance',name:'밸런스 게임'}]:state.packs||[];
   return '<fieldset class="pPacks"><legend>'+label+'</legend>'+rows.map(r=>{
    const k=r.key||r.id;
    return '<label><input type="checkbox" data-field="'+path+'" data-choice="'+esc(k)+'" '+(value?.includes(k)?'checked':'')+'>'+esc(r.name||r.label||k)+'</label>';
   }).join('')+'</fieldset>';
  }
  if(key==='reward')return '<div class="pRow">'+reward(path,label)+'</div>';
  if(['reactions','questions','rewards','fundings'].includes(key)){
   return '<section class="pRows"><h3>'+label+'</h3>'+value.map((row,i)=>{
    const base=path+'.'+i, input=(k,t,v)=>field(base+'.'+k,t,v);
    const controls=key==='reactions'?input('text','문구 '+(i+1))+
      '<label class="pField">효과음<input type="file" accept="audio/*" data-audio="'+base+'"></label>'+
      (row.audioData?btn('muteRow:'+i,'효과음 빼기'):''):
     key==='rewards'?reward(base,'보상 '+(i+1)):
     key==='fundings'?input('enabled','사용',row.enabled!==false)+input('title','이름',row.title??row.name)+input('goal','목표')+input('current','현재',row.current??0)+input('endDate','마감일'):
     id==='ox'?input('text','문제 '+(i+1))+input('answer','정답')+input('explain','해설'):input('q','질문')+input('a','첫 번째')+input('b','두 번째');
    return '<div class="pRow">'+controls+btn('dropRow:'+key+'-'+i,'빼기','','plain')+'</div>';
   }).join('')+btn('addRow:'+key,'추가','Plus')+'</section>';
  }
  return field(path,label);
 }
 return '<div class="pFields">'+specs(g).map(section).join('')+'</div>';
}
export function newRow(key,id){
 if(key==='rouletteDefinitions')return {id:'roulette_'+crypto.randomUUID(),name:'새 룰렛',aliases:[],ticketName:'새 룰렛권',requireTicket:true,presentation:'instant',active:true,allowSingle:true,allowTen:true,maxDrawCount:10,items:[newRow('items')]};
 if(key==='items'||key.endsWith('.items')||key==='surpriseDefinitions')return {id:'item_'+crypto.randomUUID(),name:'새 보상',probability:100,enabled:true,keep:false,keepAmount:1,reward:{type:'none',amount:0},memoryOnUse:false,favoriteAllowed:false};
 if(key==='reactions')return {text:'새 문구'};
 if(key==='rewards')return {kind:'lotto',amount:1};
 if(key==='fundings')return {id:crypto.randomUUID(),enabled:true,title:'새 펀딩',goal:100,current:0};
 return id==='ox'?{text:'',answer:'O',explain:''}:{a:'',b:''};
}
