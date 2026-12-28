import {has,look} from '../look-name.js';
import {offered} from '../look-parts.js';
import {features,specificTopic} from './ease-features.js';
import {personalize} from './usage-values.js';
import {intent} from './usage-intent.js';
import {general,tools,games} from './usage-topics.js';
import {extra} from './usage-more.js';
import {recent,recentIntent} from './usage-recent.js';
import {nyangOpen} from '../../season-kind.js';
const kind={air:has.air===true,mobile:has.mobile===true};
const BROKEN=new RegExp('(송출|방송|라이브|앱|프로그램|'+look.name+').{0,12}(튕|멈|끊|꺼졌|날아|복구|복귀|돌아갈|접속이풀)');

// 1월부터는 시즌 2 놀이를 물으면 끝났다고 하고 시즌 3을 알려 줘요. 이름은 메뉴 찾기가 쓰므로 그대로 둬요.
const S2=new Set(['키우기 시즌 2','영지전','보스전 생중계']);
const now=([name,words,...steps])=>nyangOpen()||!S2.has(name)?steps:['12월에 하던 시즌 2 놀이라 이제 끝났어요.','지금은 시즌 3 드래곤볼 모으기예요. 키우기를 켜 두고 DJ가 채팅에 !시즌3참가를 한 번 입력해요.','청취자는 !세배로 복주머니를 받고 !복주머니로 열어요.'];
// 메뉴 이름은 1월부터 ‘키우기 시즌 3’이에요(screens/find.js). 그 이름으로 물어도 바로 찾게 맞춰요.
const title=n=>!nyangOpen()&&n==='키우기 시즌 3 드래곤볼 모으기'?'키우기 시즌 3':n;
// 먼치킨 모바일에는 ‘문제가 있나요?’ 단추 대신 오른쪽 위에 ‘도움’이 있어요.
const place=s=>kind.mobile?s.replace(/(?:상단|위쪽) ‘문제가 있나요\?’/g,'오른쪽 위 ‘도움’').replace(/‘문제가 있나요\?’/g,'오른쪽 위 ‘도움’'):s;

// 이름을 아는 경우와 동작을 설명한 경우를 나눠요. 질문과 대화는 창을 벗어나지 않아요.
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[^!가-힣a-z0-9ㄱ-ㅎ]/g,'')
 .replace(/메니져|매니져|메니저|매니쟈|매니젼|메니쟈|매니자|매니거|먀니저|manager/g,'매니저').replace(/bot/g,'봇').replace(/루프벡|룹백/g,'루프백').replace(/분간격/g,'분마다');
export const topics=[...general,...tools,...games,...extra,...recent(kind),...features.map(f=>[f.name,f.keywords.split(' ').filter(w=>w.length>=4).join(' '),...f.steps])].map(t=>({
 name:title(t[0]),terms:[...new Set([clean(title(t[0])),clean(t[0]),...t[1].split(' ').map(clean)])],steps:now(t).map(place)
})).filter(t=>offered(t.name));
const names=new Set(topics.map(t=>t.name));
const exact=new Map(topics.map(t=>[clean(t.name),t.name]));
const generic=new Set(['설정','봇','기록','청취자','놀이','소리','스튜디오','순위','추첨','스티커','효과음','룰렛','운세','주사위','펀딩','실드','자동화','신청곡','좋아요']);
function choose(q,prior){
 const simple=q.replace(/(?:은|는|을|를)?(?:어디서해요|어디에있어요|어딨어요|사용법|하는법|설정법|알려줘|어디서|어떻게|어디|하기|이요|요)$/,'');
 const direct=exact.get(q)||exact.get(simple);
 if(direct&&!(prior==='매니저 선택'||prior==='해제 선택')&&!(direct==='봇'&&q!=='봇'&&prior.includes('매니저')))return direct;
 const fresh=recentIntent(q,kind);
 if(fresh&&names.has(fresh))return fresh;
 const specific=specificTopic(q);
 if(specific)return specific;
 const task=intent(q,prior);
 if(task)return task;
 if(/다크모드|화면색상|어두운화면|테마변경|배경색|라이트모드/.test(q))return '알림과 화면';
 if(/(입장|환영|들어올).{0,6}(인사|멘트|문구).{0,6}(끄|꺼|막|안하게|중지|멈|비활성)/.test(q))return '입장 인사 끄기';
 if(/라콜|라이브콜|게스트초대/.test(q)&&!/안들|안나|끊|끊겨|종료|음소거/.test(q))return '라콜 방송';
 if(/(콘텐츠|컨텐츠)방송|단계별방송/.test(q)&&!/종료/.test(q))return '콘텐츠 방송';
 if(/에코|변조|싱크/.test(q))return '목소리 효과';
 if(/시청계정|시청화면|청취자화면|시청소리/.test(q))return '시청 계정';
 if(/다른아이디|부계정|부캐|답장계정/.test(q))return has.air?'계정과 부계정':'스푼 계정';
 if(/(마이크|소리)설정/.test(q)&&!/안|끊/.test(q))return '소리';
 if(/스푼.{0,9}누가|누가.{0,6}스푼|후원내역/.test(q))return '후원 기록';
 if(/투표/.test(q)&&!/밸런스|ox/.test(q))return '스푼투표함';
 if(/녹화|녹방|방송.{0,3}저장/.test(q)&&!/설정|세팅|프리셋/.test(q))return `${look.name}녹방`;
 if(/채팅|목소리|인사/.test(q)&&/닉네임.*넣|이름.*넣/.test(q))return '문구에 이름 넣기';
 if(/마이크소리.{0,4}안/.test(q))return '마이크가 안 들려요';
 if(/궁합/.test(q))return '궁합 보기';
 if(/운세/.test(q))return '운세';
 if(/모금|펀딩/.test(q))return '펀딩';
 if(/(입장|인사|문구).{0,10}미리보/.test(q))return '문구 미리 보기';
 if(/통장은|통장을/.test(q)&&/만들|켜|쓰려/.test(q))return '통장설정';
 if(/매니저.*(목록|리스트)/.test(q)&&!/안|없|비어/.test(q))return '매니저 목록';
 const mgr=/매니저|봇매(?!일)|봇관리자|관리자등록/.test(q);
 const managerBefore=prior.includes('매니저')||prior==='해제 선택';
 const follow=managerBefore&&/^(그럼|그러면|근데|그사람|이제)?(봇|스푼|고정|해제|제거|삭제|빼는|없애|지정|권한|아무도|왜아무도|안보|검색|목록|이름|안떠|포인트지급권한)(은|는|이요|이|요|어떻게|목록|도안|을|를|으로|안|하|할|하고|줘|빼|매니저|여|죠|$)/.test(q);
 const rights=/권한|한도|제한|까지만|맡기|지급|줄수|주게/.test(q);
 if((mgr&&rights)||/지급권한|지급한도|포인트한도/.test(q))return '매니저권한';
 if(/말투|존댓|반말|봇이대답|봇이답|봇이반응/.test(q))return /말투|존댓|반말/.test(q)?'봇말투':'봇이 답하지 않아요';
 if(mgr||follow){
  if(/차이|다른가|달라|구분/.test(q))return '매니저 차이';
  if(rights)return '매니저권한';
  const spoon=/스푼|고정|방송|방관리/.test(q)||(!mgr&&!q.includes('봇')&&prior.startsWith('스푼'));
  const bot=/봇|관리자|ㅂㅁ/.test(q)||(!mgr&&managerBefore&&!prior.endsWith('선택'));
  const off=/해제|삭제|빼|빼려|취소|없애|제거|내리/.test(q)||prior==='해제 선택'&&follow;
  if(spoon)return off?'스푼 매니저 해제':'스푼매니저';
  if(/안보|안떠|없어|이없|비어|검색|안나와|안나/.test(q))return '매니저 검색';
  if(bot)return off?'봇 매니저 해제':'봇 매니저';
  return off?'해제 선택':'매니저 선택';
 }
 if(/오류.{0,7}(보내|알리|접수|문의)|제보|신고|오류를전달/.test(q))return '오류 보내기';
 if(/업뎃|업데이트|업댓/.test(q)&&!/소식|버전/.test(q))return '업데이트 실패';
 if(/(소리|음성|오디오|마이크|목소리|음악).{0,7}(끊|지직|튀|버벅|뚝)/.test(q))return '소리가 끊겨요';
 if(/(소리|목소리|마이크).{0,6}(두번|울려|메아리|겹쳐)/.test(q))return '소리가 두 번 들려요';
 if(/(음악|브금|노래|반주|bgm|컴퓨터소리|pc소리).{0,7}(안들|안나|안돼|없어|작아|만안|안됨)/.test(q))return 'PC 음악이 안 들려요';
 if(/음소거|마이크.{0,3}(끄|꺼|뮤트)|마이크잠깐/.test(q)&&!/안들|안나|끊/.test(q))return '방송 중 음소거';
 if(/(목소리|마이크|마잌|마익|내말).{0,7}(안들|안나|안돼|안됨|작아|먹통|무음|안되)/.test(q))return '마이크가 안 들려요';
 if(/(마이크|마잌|목소리).{0,8}(테스트|시험|확인|제대로|점검)/.test(q))return '마이크 테스트';
 if(BROKEN.test(q))return '방송 중 튕겼어요';
 if(/(방송|송출|시작).{0,8}(안돼|안되|안눌|못켜|비활성|실패|안켜)/.test(q))return '방송 시작이 안 돼요';
 if(/(방송|송출|라이브|생방).{0,6}(끝|종료|마치|끄|꺼야|꺼요|그만|닫)|창.{0,3}닫|방종/.test(q))return '방송 종료';
 if(/^(그럼|이제)?(봇|스푼)(이|은|는)?요?$/.test(q)&&managerBefore)return q.includes('스푼')?'스푼매니저':'봇 매니저';
 if(/(기록|통장|데이터|봇|자료).{0,15}(가져|옮|이전|이관|불러|이어쓰|받아오|넘기|합치)/.test(q)&&!/다른컴퓨터|옮긴컴퓨터|pc를바/.test(q))return '기록 가져오기';
 if(/로그인|로긴|스푼연결|스푼계정/.test(q))return '스푼 로그인';
 if(/처음(?!온|오는|들어|방문|후원|인사).{0,6}(왔|쓰|써|이야|인데|켜|방송)|뭐부터해야|첫방송|시작순서/.test(q))return '처음 시작하기';
 if(/(방송|라이브|송출|생방).{0,5}(시작|켜|키고|키는|열려)|방송어떻게해/.test(q)&&!/방송시작시|게임|공지|멘트|예약|방송제목/.test(q))return '방송 시작';
 if(/(어떻게|어디서|설정|켜|써|사용|위치)/.test(q)&&/마이크/.test(q)&&!/안|끊|테스트|소리확인|업데이트|울림/.test(q))return '소리';
 if(/(지급|보냈|했|줬|보낸).{0,8}(취소|실수|잘못)|잘못.{0,5}(줬|지급|보냈|준)/.test(q))return '지급을 잘못했어요';
 if(/(포인트|복권|룰렛권|스푼).{0,10}(누구|보냈|내역|줬는지|지급기록)|누구.{0,12}(줬는지|보냈|지급)/.test(q))return '지급기록';
 if(/(룰렛|돌릴).{0,10}(티켓|이용권|쿠폰)|룰렛권/.test(q))return '룰렛권 주기';
 if(/(통장|스푼).{0,8}(넣어|입금|지급|충전)|통장스푼/.test(q)&&!/모아|모으|펀딩|실드/.test(q))return '통장 스푼 주기';
 if(/포인트/.test(q)&&/주고|주는|주려|지급|보내|선물|넣|줘|나눠/.test(q)&&!/리액션|효과음|룰렛|경매|스티커|구매|소리를사/.test(q))return '포인트 주기';
 if(/복권/.test(q))return /지급|주고|주려|나눠|배포|선물|보내|수여/.test(q)?'복권 주기':'복권';
 if(/통장/.test(q)&&/메뉴|설정|만들|어디|켜|사용법/.test(q))return '통장설정';
 if(/돌아가|돌아오/.test(q)&&/준비|탭|메인|스튜디오/.test(q))return '스튜디오';
 if(/스티커/.test(q)&&/보상|모으|모은|주려|선물|지급/.test(q))return '스티커 보상';
 if(/(입장|들어오|들어올).{0,12}(소리|효과음|띵동)/.test(q))return '입장 효과음';
 if(/(효과음|소리).{0,9}(상점|사서|판매|구매)|포인트로소리/.test(q))return '효과음 상점';
 if(/목소리|azure|애저|슈퍼톤|supertone|supertonic/.test(q))return '글 읽기 목소리';
 if(/(후원|스푼|글|메시지).{0,18}읽/.test(q))return '후원 글 읽기';
 if(/(효과음|효과소리)/.test(q))return '효과음';
 if(/(처음|첫|최초)후원|박제판/.test(q))return '최초 박제판';
 if(/경매|입찰/.test(q))return /후원|스푼/.test(q)?'후원 경매':'포인트 경매';
 if(/(팬|구독자).{0,4}(만들어|만보|만오|전용|공개)|초대할팬/.test(q))return '공개범위';
 if(/구독|플랜/.test(q)&&/감사|인사|멘트|메시지|고맙|가입/.test(q))return '플랜감사';
 if(/구독|플랜/.test(q)&&/혜택|보상/.test(q))return '구독자 혜택';
 if(/수량별|개수별|금액별|스푼별|개랑|개마다|스푼.{0,10}다르게/.test(q))return '수량별감사';
 if(/후원|스푼/.test(q)&&/조건|콤보/.test(q))return '세부조건';
 if(/인사|멘트|반겨|반갑/.test(q)){
  if(/나갈|퇴장|나가면/.test(q))return '퇴장인사';
  if(/처음온|처음오|첫방문|신규|첫입장/.test(q))return '첫방문인사';
  if(/단골|자주오/.test(q))return '단골인사';
  if(/개인|특정|지정|별명|한명|한사람/.test(q))return '지정인사';
  if(/다음방송|재방문|다시온분/.test(q))return '재방문인사';
  if(/재입장|다시들어|같은분|같은사람|간격|중복/.test(q))return '재입장 인사 간격';
  if(/입장|들어오|인사/.test(q)&&/안나|안해|안돼/.test(q))return '입장 인사가 안 나와요';
  if(/여러|몇개|추가|돌아가|번갈/.test(q))return '인사 문구 추가';
 }
 if(/(분|초)마다|반복메|반복공|주기적|공지자동|공지.{0,4}매번/.test(q))return '반복메시지';
 if(/시정각|시각예약|예약(메|공|채)|\d+시.{0,9}(공지|한번|채팅)/.test(q))return '예약메시지';
 if(/방송공지|고정공지|보이는공지|방공지|공지사항/.test(q))return '방송공지';
 if(/입장|들어올때|들어오면/.test(q)&&/인사|말|멘트|반가|문구/.test(q))return '입장인사';
 if(/!.*치면|명령어.{0,4}(만들|추가|등록)/.test(q))return '내명령어';
 if(/공지.{0,4}자동/.test(q))return '반복메시지';
 if(/(다음곡|다음노래|노래넘|넘기려|스킵)/.test(q))return '다음 곡으로 넘기기';

 if(/신청곡|노래신청|노래.{0,6}신청받/.test(q))return '신청곡';
 if(/(시간대|같은시간|어제랑오늘).{0,9}비교/.test(q))return '같은 시간 비교';
 if(/선물만|후원만|선물다시|후원다시/.test(q))return '선물 다시보기';
 if(/(순위|랭킹).{0,6}(채팅|알려|알림)|월간순위/.test(q))return '순위 알림';
 if(/리액션|리엑션/.test(q))return '리액션 뽑기';
 if(/몇분|[0-9]+(분|초|시간)|간격/.test(q)&&['재입장 인사 간격','반복메시지'].includes(prior))return prior;
 if(/^(그럼|이제|그다음|다음은|근데)?(끝낼|종료|끝나|마칠)/.test(q)&&['방송 시작','처음 시작하기','스푼 로그인','방송 시작이 안 돼요'].includes(prior))return '방송 종료';
 if(/^(그럼|이제|그다음|다음은)?시작/.test(q)&&['스푼 로그인','처음 시작하기','마이크 테스트'].includes(prior))return '방송 시작';
 return '';
}
export function suggest(text){
 const q=clean(text);if(!q)return [];
 return topics.map(t=>{
  const strength=Math.max(0,...t.terms.map(word=>{
   if(!word||word.length<2)return 0;
   if(word===q)return 100;
   if(q.includes(word))return word.length*3-(generic.has(word)?4:0);
   return q.length>=2&&word.startsWith(q)?1:0;
  }));
  return {name:t.name,strength};
 }).filter(r=>r.strength>0).sort((a,b)=>b.strength-a.strength);
}
// 이 제품에 없는 기능은 모르는 말로 답해요.
export function match(text,prior=''){const name=guess(text,prior);return offered(name)?name:'';}
function guess(text,prior=''){
 if(text.trim()==='ㅂㅁㄴㅈ')return '봇 매니저';
 const q=clean(text);
 if(!q)return '';
 const hit=choose(q,prior);
 if(hit)return hit;
 const list=suggest(q),best=list[0];
 if(!best)return '';
 if(best.strength<5){
  if(best.strength>=2&&/어디|어떻|사용법|방법|켜|설정|바꾸|변경|해요/.test(q))return best.name;
  return '';
 }
 if(list[1]?.strength===best.strength)return '';
 return best.name;
}
export function explain(name,question){
 const steps=topics.find(t=>t.name===name)?.steps;
 if(!steps)return [];
 return personalize(name,question,steps);
}
