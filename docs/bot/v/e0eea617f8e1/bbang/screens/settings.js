import {has,look,named} from '../look-name.js';
import {listed} from '../look-parts.js';
import {voiceOptions,listen} from '../ui/voice-care.js';
import {easeOptions} from '../ui/ease-options.js';
import {askInstall,barReady,canInstall} from '../ui/after-update.js';
import {chatSettings} from '../ui/chat-settings.js';
import {openPerformance,currentLabel} from '../ui/pc-performance.js';
import {saved,locate,accepted} from '../ui/motion.js';
import {api} from '../api.js';
import {enterKey} from '../../calm-ui.js';
export {vault as showRecord} from './record-vault.js';

import {errorText,$,esc,ask,avatar,dialog,notify,toggle,label} from '../ui/common.js';
import {ico} from '../icons.js';
import {mutedCount,unmuteAll} from '../ui/muted-alerts.js';
import {audio,micPanel,audioPanel} from './audio.js';
import {draftFor,saveDraft} from './draft.js';
import {login} from './account.js';
import {sections,search,settingField} from './find.js';
import {setup} from './setup.js';
import {allowed} from './play-catalog.js';
import {keyOf,onKeyAction,setKey} from '../../keymap.js';
import {button,row} from './settings-row.js';
import {actions,changeKey,keyboard} from './settings-keys.js';

// 이용권이 없어 막힐 때 다음에 볼 곳까지 알려 준다.
const needPass=tier=>tier+' 이용권이 있으면 쓸 수 있어요. 설정 → 이용권에서 볼 수 있어요.';
const host=window.studioWindow;
const key=id=>'jun.bbang.preferences.'+id;
const read=id=>JSON.parse(localStorage.getItem(key(id))||'{}');
const section=(name,body)=>'<h3>'+name+'</h3><div class="sBlock">'+body+'</div>';
const icons=['Users','Mic','Square','Smartphone','Folder','Star','Lightbulb','MessageCircle','CircleCheck'];
const grade=bot=>bot.plus===false?'':bot.plan?.pro?'PRO':'PLUS';
let registered=false,current,clickSound;
export function preferences(ctx){
 current=read(ctx.bot.accountId);
 document.body.classList.toggle('sStill',!!current.softMotion);
 if(registered)return;
 registered=true;
 document.body.dataset.program='studio';
 onKeyAction('studio.memo',async()=>{
  if(own){ // 봇의 메모는 방송 중 화면 안에서 열려요(munchkin/home/live.js memo)
   const open=$('dialog[open] .mkMemo')?.closest('dialog');if(open)return open.close();
   if(!ctx.openMemo&&ctx.state.broadcast.state==='streaming')await ctx.navigate('studio');
   return ctx.openMemo?ctx.openMemo():notify('메모는 방송 중에 열 수 있어요.');
  }
  const request=window.studioWindow?.memo?.('toggle');
  if(request)accepted($('#quick14 [data-job=note]'));
  return request?.catch(e=>notify(e.message));
 });
 onKeyAction('studio.listenerView',async()=>{
  if($('dialog[open]'))return false;
  if($('#detach')){accepted($('#detach'));return $('#detach').click();}
  if(!$('#preview .phone'))await ctx.navigate('studio');
  if($('#detach'))return $('#detach').click();
  const phone=$('#preview .phone');
  if(!phone||$('dialog[open]'))return;
  const copy=phone.cloneNode(true);
  for(const el of copy.querySelectorAll('[id]'))el.removeAttribute('id');
  dialog('청취자 미리보기','','copyPhone sViewer').append(copy);
 });
 host?.onUpdate?.(async()=>{
  if(current.notify===false)return;
  // 받아 둠·숫자 세기는 화면 아래 고정 줄(ui/after-update.js)이 늘 보여 줘서 여기서는 띄우지 않는다
  try{const s=await host.update('status');if(s.message&&!barReady(s))notify(s.message);}catch(e){notify(e.message);}
 });
 document.addEventListener('click',event=>{
  if(!current.click||!event.isTrusted||!event.target.closest('button')||ctx.state.broadcast.state!=='idle')return;
  clickSound??=new AudioContext();
  const osc=clickSound.createOscillator(),gain=clickSound.createGain();
  gain.gain.value=.025;gain.gain.exponentialRampToValueAtTime(.0001,clickSound.currentTime+.05);
  osc.connect(gain).connect(clickSound.destination);osc.start();osc.stop(clickSound.currentTime+.05);
 });
}

// 설정과 시작 소식 공용. 제목 순서는 tests/split/bbang-window.cjs와 맞춰요.
export function openNews(global,active=()=>true){
 if($('dialog[open]'))return null;
 const box=dialog('업데이트 소식',row('MUMU Studio 0.1.25','무무 녹방과 자동 리방, 놀이 작은 창을 그림으로 소개해요. 업데이트 후 방송을 쉬는 동안 한 번 보여 드려요.')+
  row('MUMU Studio 0.1.24','방송이 끝나도 10분 뒤에 저절로 다시 켜는 자동 리방이 생겼어요(PLUS). 콘텐츠 방송에서 시간과 틀 것을 골라요.<br>룰렛 설정 하나 때문에 봇이 인사만 하고 !내정보와 놀이가 멈추던 문제를 고쳤어요. 이제 룰렛 확률이 비어 있어도 돌아요.<br>방송 중에도 먼치킨 봇 기록을 어느 단추로든 옮겨 올 수 있어요.<br>봇이 쉬고 있으면 방송 화면에서 알려 드리고, 거기서 바로 켤 수 있어요.<br>스푼이 방송을 끝냈는데 무무가 계속 방송 중으로 알던 문제를 고쳤어요.<br>신청곡이 없을 때는 넣어 둔 유튜브 노래가 섞여서 계속 나와요.<br>방송 중에는 놀이 작은 창이 늘 떠 있어요. 청취자가 !가위를 치면 그 창에서 바로 움직여요.<br>놀이 그림과 움직임을 새로 그리고, 놀이 목록을 보기 쉽게 나눴어요.<br>처음 온 분은 몇 가지만 고르면 방송 준비가 끝나요.<br>라콜에서 마이크를 끄면 노래까지 끊기고, 이어폰을 꽂으면 목소리가 작아지던 문제를 고쳤어요.<br>램이 적은 노트북에서 메모리를 덜 써요.<br>메뉴판에 따로 넣지 않아도 되는 메뉴를 알려 줘요.<br>좁은 창에서 글자와 단추가 잘리던 곳을 고쳤어요.<br>봇 기록을 이을 때 드물게 포인트가 두 번 더해지거나 지운 청취자가 되살아나는 일을 막았어요.')+row('MUMU Studio 0.1.23','먼치킨 봇에 있던 키우기 · 인생게임 · 애청지수가 무무에 저절로 이어져요.<br>방송 중에 들어온 청취자도 저절로 이어지고, !기록찾기 신청은 방송 화면에서 바로 이어 줘요.<br>놀이 화면을 모두 새로 만들었어요.<br>최초 박제판에 스티커와 배경 사진을 넣을 수 있어요.<br>타자 대결은 문제가 저절로 나오고, 가위바위보는 !가위 !바위 !보로 해요.<br>자동 미니게임은 방송 화면에서 고르고 시작해요.<br>메뉴판에서 목소리 변조를 팔 수 있어요.<br>뽑기판과 최초 박제판을 추억앨범에 올리고, 먼치킨 가게에도 올릴 수 있어요.<br>방 대항전에서 다른 DJ와 대결할 수 있어요.<br>직접 전해 줄 선물을 놀이 목록과 방송 화면에서 볼 수 있어요.<br>봇에서 켜 둔 놀이가 채팅에 답하지 않던 문제를 고쳤어요.<br>PC 저장 공간이 꽉 차도 그동안 받은 후원을 잃지 않아요.')+row('MUMU Studio 0.1.21','업데이트한 뒤 메뉴를 누를 때마다 업데이트 소식 창이 다시 뜨고 메뉴가 안 바뀌던 문제를 고쳤어요.')+row('MUMU Studio 0.1.20','방송 유지 업데이트 뒤에 채팅·후원·명령이 안 들어오던 문제를 고쳤어요. 이제 스푼 채팅방에 다시 들어가요.<br>방송 중에도 청취자 연결을 할 수 있어요. 먼치킨 봇 쪽이 비어 있는 설정은 다시 가져와도 무무 값을 지켜요.')+row('MUMU Studio 0.1.19','방송을 끄지 않고도 먼치킨 봇에서 전부 다시 가져오기를 할 수 있어요. 가져오는 동안 들어온 채팅과 후원도 빠지지 않아요.<br>포인트·룰렛권·키우기 같은 청취자 기록은 무무에서 쌓인 몫과 먼치킨 봇 기록을 더하고, 지정 인사 같은 DJ 설정은 먼치킨 봇 값으로 채워요.')+row('MUMU Studio 0.1.18','먼치킨 봇에서 옮겨 온 지정 인사가 지금 청취자와 맞게 이어져요. 입장 문구와 소리가 다시 나와요.<br>인생게임 캐릭터와 청취자가 산 입장 효과음도 같이 옮겨 와요.<br>주식 시세, 키우기 시즌·보스·지도, 최초 박제판, 직접 줄 보상, 뽑기판도 옮겨 와요. 무무에서 이미 쓰던 값은 덮지 않아요.<br>설정 → 데이터와 백업의 ‘먼치킨 봇에서 전부 다시 가져오기’로 설정과 청취자 기록을 다시 한 번에 채울 수 있어요.')+row('MUMU Studio 0.1.17','보스전이 시작되면 어떤 메뉴에서든 작은 창으로 보여요.<br>청취자도 볼 수 있게 방송 공지를 생중계 링크로 바꾸고, 보스전이 끝나면 원래 공지로 돌려요.<br>키우기와 추억앨범은 왼쪽 메뉴에서 바로 열어요.<br>설치가 끝나면 무무가 켜져요.')+row('MUMU Studio 0.1.16','PC가 바쁘거나 파일이 잠깐 막혀도 통장과 룰렛 기록이 옛 내용으로 덮이지 않아요.<br>녹방에 투표함도 처음부터 담고, 남은 용량 안내를 알아보기 쉽게 고쳤어요.<br>안내 창은 직접 닫기 전까지 다시 보여 드려요.')+row('MUMU Studio 0.1.15','방송 화면의 ‘스푼 기능’에서 럭키박스·퀴즈·아이템을 바로 처리해요.<br>채팅에 애청온도·순위·아이템 알림이 뜨고, 후원 목표 막대를 띄울 수 있어요.<br>청취자 화면에서 스푼 후원 순위를 보고, 기록 삭제 요청을 확인해 기록을 지울 수 있어요.<br>목소리 변조·꾸미기 소리·질문/명령 색칠을 설정에서 정해요.<br>업데이트하면 소식이 저절로 열리고, 받아 둔 새 판은 화면 아래 줄로 알려 드려요.<br>후원이 오면 저절로 적립하고, 스티커별로 정한 보상도 바로 줘요.<br>여러 개를 이어 보낸 콤보 후원은 바로 적립하지 않고, ‘선물 적립 확인’에서 DJ가 확인하면 적립해요.<br>답이 없던 채팅 명령이 이제 답해요.<br>통장(!통장·!포인트·!메뉴판), 내 기록(!내정보·!출석·!랭킹), 키우기, !명령어, !기록삭제요청이에요.<br>봇 답장을 하나라도 켠 방송에서 채팅에 답이 나가요.<br>답을 원하지 않는 기능은 그 기능의 설정에서 꺼 주세요.<br>기능 하나를 켜면 다른 명령이 멈추던 것도 고쳤어요.<br>봇 답장을 켜지 않아도 상황판 숫자가 올라가고, 방 대항전도 신청할 수 있어요.')+
  row('MUMU Studio 0.1.14','스푼 럭키박스나 퀴즈가 들어오면 화면 위쪽 가운데에 크게 알려 드려요.<br>[열기]를 누르면 바로 열고, 퀴즈는 그 자리에서 답을 고를 수 있어요.')+
  row('MUMU Studio 0.1.13','채팅이 많은 방송에서 다시보기 기록을 저장하느라 방송이 잠깐 멈추던 일을 줄였어요. 저장 장치가 느린 PC에서 특히 나아져요.')+
   row('MUMU Studio 0.1.12','자리 비움을 누른 직후 음악 음량을 조절해도 마이크가 꺼진 상태를 유지해요. 돌아오기를 누르면 마이크를 이전 설정으로 돌리고 현재 상태를 알려 드려요.<br>마이크 끄기 단축키나 버튼을 누른 채 다른 창으로 옮기면 음소거가 유지돼요. 다시 말하려면 믹서에서 ‘잠깐 끄기 해제’를 눌러 주세요.<br>마이크 + 앱 모드에서 일부 앱을 닫은 뒤 소리 연결이 끊기면, 처음 고른 앱 중 계속 실행 중인 앱만 다시 연결해요.<br>자동 업데이트가 중간에 멈추는 일을 줄였어요. 업데이트를 마치지 못하면 다시 설치하는 방법을 단계별로 알려 드려요.')+
   row('MUMU Studio 0.1.11','방송 준비 → 방송모드에서 보낼 소리를 골라요. 윈도우 11에서는 앱을 여러 개 고를 수 있어요. 브라우저는 모든 탭 소리가 나가요.<br>마이크 설정에서 자리 비움과 음소거 알림을 정하고, 통합 프리셋으로 다음 방송을 준비해요.<br>전체 메뉴에서 자주 쓰는 기능에 별을 눌러요. 무무 챗봇에 “음악 앱만 보내고 싶어”처럼 물어보세요.<br>방송 엔진이 다시 켜지는 동안에도 분리 입력의 마이크와 PC 소리를 별도로 보내요.<br>방송 중 채팅 위에서 추억앨범 편지함을 열고 공지에 링크를 올릴 수 있어요. 공지는 한 번에 되돌릴 수 있어요.<br>기록 잇기 안내창은 이 PC에서 방송 계정마다 한 번만 떠요.<br>왼쪽 아래 설정 옆에서 현재 PC 사양 단계를 확인하고 방송 중에도 바꿀 수 있어요.<br>메모리 2GB 이하에서는 직접 고른 단계가 없으면 처음부터 저사양으로 켜져요.<br>저사양에서도 청취자 사진이 보여요. 채팅에서 사진이나 이름을 누르고 자세히 보기를 누르면 스푼 프로필이 열려요. 시청 화면과 박제는 저사양에서 쉬어요.<br>방송 전 확인 창에서 PC를 점검하고 방송 중 송출 상태를 눌러 소리와 연결을 확인하세요. 자동 설정에서는 PC가 바쁘면 부담을 줄이고 안정되면 원래 단계로 돌아와요.<br>입력에서 소리가 확인되는데도 최종 송출이 계속 무음이면 같은 방송에서 소리를 다시 연결해요.<br>룰렛 설정 오류가 있을 때 방송 중 메모리 사용량이 계속 늘던 문제를 고쳤어요.')+
   row('MUMU Studio 0.1.10','하나로 받기에서 송출이 멎으면 더 빨리 알아채요. 방송 엔진이 다시 켜진 뒤 연결이 불안정하면 2분 동안 같은 방송에 다시 연결해요.<br>놀이 카드에서 설정 열기와 바로 시작을 따로 쓸 수 있어요. 초성 퀴즈는 설정을 먼저 보여 주고 채팅 미리보기는 아래에서 펼쳐요.<br>방송 시작 때 자동 실행을 카드에서 바로 켜고 꺼요. 무무를 다시 켜도 선택이 남아요.<br>오른쪽 아래 무무 챗봇을 눌러 사용법을 물어보세요. 접었다 열어도 작성하던 질문이 남아요.<br>전체 메뉴에서 익숙한 도구 이름을 검색해 보세요. 상황판에서 장면과 칸 배치도 바꿀 수 있어요.<br>먼치킨 봇 기록을 무무로 옮길 때 ‘설정 자세히 고르기’가 아래쪽 확인 버튼에 가리지 않게 했어요.')+
  row('MUMU Studio 0.1.9','왼쪽 아래에서 [주요공지]를 바로 볼 수 있고, 이름을 누르면 내 계정이 열려요.<br>청취자 → 통장 설정 → 출석에서 출석 알림과 자동 출석을 끄고 켤 수 있어요.<br>후원 글 읽기 목소리와 봇에만 있던 설정을 무무에서도 바꿀 수 있어요.<br>먼치킨 모바일에서 쓰던 기록은 청취자가 채팅에 !기록연결 을 쓰면 쉽게 이어져요.')+
  row('MUMU Studio 0.1.8','방송 중 후원·추억앨범 새 편지·못 보낸 보상을 오른쪽 아래 고양이가 알려 줘요.<br>채팅창에서 청취자 이름을 누르면 답하기·주기·매니저 지정을 바로 할 수 있어요.<br>내 PC 사양에 맞는 단계를 처음에 저절로 맞춰 줘요.<br>방송 소리를 더 안정되게 보내요.')+
  row('MUMU Studio 0.1.7','알림 옆 [다시 보지 않기]를 누르면 같은 알림이 다시 뜨지 않아요.<br>설정 → 알림과 화면의 [숨긴 알림]에서 되돌릴 수 있어요.<br>왼쪽 아래 [주요공지] 글에 사진이 함께 나와요.<br>사진이 있는 글은 목록 제목 옆에 사진 표시가 붙어요.')+
  row('MUMU Studio 0.1.6','방송 중 소리가 잠깐 끊기던 것을 더 줄였어요.<br>왼쪽 아래 [주요공지]에서 중요한 공지를 볼 수 있어요.<br>청취자 기록 확인에서 확실한 짝을 한 번에 이어요.<br>룰렛 확률 합이 100%가 아니어도 비율대로 돌아요.<br>사라진 키우기 기록을 저절로 되살려요.<br>설치 창을 새로 꾸몄어요.')+
  row('MUMU Studio 0.1.5','버튼과 안내 글을 쉬운 말로 바꿨어요.<br>소리가 실제로 다시 나갈 때 ‘다시 연결됐어요’를 알려 줘요.<br>무무 녹방 목록에 지워지는 날짜가 보여요.<br>PC와 휴대폰에서 따로 바뀐 기록이 있으면 어느 기록을 쓸지 먼저 물어봐요.<br>설치가 안 되면 까닭을 알려 줘요.')+
  row('MUMU Studio 0.1.4','12월 체험 기간에도 기록 잇기를 쓸 수 있어요.<br>입금 전 PRO와 엠베서더도 똑같이 써요.<br>휴대폰 리모컨은 처음 연결한 휴대폰 하나만 이어져요.<br>[끊기]를 누르면 그 휴대폰 연결을 끊을 수 있어요.<br>보관 기간이 지난 녹방은 저절로 지워져요.')+
  row('MUMU Studio 0.1.3','먼치킨 봇에서 옮겨 온 방송도 기록의 요약·채팅 되짚기·같은 시간 비교에서 볼 수 있어요.<br>아직 주인을 못 찾은 통장은 설정 → 데이터와 백업 → 대기 기록 보기에 있어요.<br>소리가 다시 연결되면 알려 줘요.<br>스푼 연결 화면을 알아보기 쉽게 다듬었어요.<br>방송을 쉬는 동안 운영자 메시지와 이벤트를 보여 줘요.')+
  row('MUMU Studio 0.1.2','상단 ‘문제가 있나요?’에서 ‘어떻게 하는지 모르겠어요’를 누르세요. 첫 방송 순서와 메뉴 위치를 바로 확인할 수 있어요. 맞춤 상담은 카카오톡이나 디스코드를 선택해 주세요.')+
  row('MUMU Studio 0.1.1','설정 → 데이터와 백업 → 다른 봇에서 데이터 가져오기에서 다른 봇 자동 찾기를 눌러 보세요. 구니(ZIZI) 등에서 가져올 항목을 고르고 수량을 확인할 수 있어요.')+
  row('MUMU Studio 0.1.0','같은 방송 계정으로 로그인하면 이 PC의 먼치킨 BOT 기록을 자동으로 확인해요. 원본은 그대로 남고, 주인이 불분명한 기록은 직접 확인할 수 있어요.')+
  row('먼치킨 LIVE가 MUMU Studio로 바뀌었어요','검정 바탕에 흰 고양이 아이콘이 MUMU Studio예요. 기존 설정과 기록을 이어서 써요.',
  '<img src="/bot/bbang/news-account.png" alt="MUMU Studio 계정 연결 화면">')+
  row('화면 색상과 앱 전환','처음 설정에서 세 가지 화면 색상을 미리 보고 고를 수 있어요. 먼치킨 BOT을 쓰려면 MUMU Studio를 먼저 닫아 주세요.')+
  row('방송 기록 다시 보기','기록에서 방송을 고르면 그날의 채팅과 후원을 시간순으로 볼 수 있어요.')+
  '<p role="status">업데이트 확인 중…</p><button data-install hidden>지금 설치</button><button class="primary">'+ico('Check')+'확인</button>','sNews');
 const status=$('[role=status]',box),install=$('[data-install]',box),next=$('.primary',box);
 next.onclick=()=>box.close();
 if(!has.mumuNews){
  for(const r of box.querySelectorAll('.sRow'))r.remove();
  box.classList.add('botSlides');
  status.hidden=true;
  status.insertAdjacentHTML('beforebegin','<div class="edition"></div><section aria-live="polite"><h3>소식을 불러오고 있어요.</h3><canvas role="img" hidden></canvas><img hidden alt=""><p class="newsText"></p></section>');
  next.textContent='확인';
  next.insertAdjacentHTML('beforebegin','<div class="newsFoot"><div class="newsDots" aria-hidden="true"></div></div>');
  $('.newsFoot',box).append(next);
  void import('../../munchkin/news/slides.js').then(({slides,showSlides})=>{
   if(!box.open)return;
   if(!slides.length){$('h3',box).textContent='아직 새 소식이 없어요.';return;}
   showSlides(box,slides,global.state.appVersion);
  }).catch(()=>{if(box.open)$('h3',box).textContent='소식을 불러오지 못했어요.';});
  if(has.mobile)return {box,poll:()=>{}};
 }
 const idle=()=>global.state.broadcast.state==='idle'&&!global.state.startInProgress&&!global.starting;
 let request=0,polling=false,installing=false,available=false;
 async function refresh(action){
  const id=++request;
  const current=()=>id===request&&active()&&box.open;
  try{
   let s=await window.studioWindow.update(action);
   if(!current())return;
   // check는 설치 가능 여부를 담지 않는다. 본체에서 방송·저장 상태를 다시 확인한다.
   if(action!=='status'&&barReady(s))s=await window.studioWindow.update('status');
   if(!current())return;
   available=barReady(s)&&s;
   install.hidden=!canInstall(s,idle());
   if(!has.mumuNews)status.hidden=s?.phase==='current'&&!s.version&&s.message==='지금이 최신 버전이에요.';
   status.textContent=s?.message||s?.phase||'업데이트 정보를 확인하지 못했어요.';
  }catch(e){if(current()){install.hidden=true;status.hidden=false;status.textContent=errorText(e.message);}}
 }
 install.onclick=async()=>{
  if(install.hidden||installing||!canInstall(available,idle()))return;
  installing=install.disabled=true;
  try{if(await askInstall(available))await refresh('install');}finally{installing=install.disabled=false;}
 };
 const poll=async()=>{
  if(!available||!box.open||polling||installing)return;
  if(!canInstall(available,idle())){install.hidden=true;return;}
  polling=true;
  try{await refresh('status');}finally{polling=false;}
 };
 const off=window.studioWindow.onUpdate?.(()=>refresh('status'));
 box.addEventListener('close',()=>off?.(),{once:true});
 void refresh('check');
 return {box,poll};
}

import {preferences as easePrefs} from '../ui/ease-store.js';
// 봇의 휴대폰 연결(지금 봇이 쓰던 기록 잇기). 무무 설치본에는 이 폴더가 없어 봇일 때만 읽어요.
const own=has.air?null:await import('/bot/v/e0eea617f8e1/munchkin/home/sync.js');
export function settings(ctx){
 const {root,active}=ctx,id=ctx.bot.accountId,global=ctx.current();
 const q=s=>$(s,root),pref=read(id),bot=()=>global.bot;
 const [sectionId,focusId]=String(ctx.target||'').split(':');
 let index=Number(sectionId)||0,expanded=false,rev=0,busy=false,undo,mixer,mood,versions,updateNews;
 root.id='sSettings';
 root.innerHTML='<header class="between"><h1>설정</h1><div class="row"><label class="row field">'+ico('Search')+'<input type="search" aria-label="설정 검색" placeholder="설정 검색"></label><button class="icon" data-op="more" aria-label="더 보기">'+ico('Ellipsis')+'</button></div></header>'+
  '<div class="between sBar"><div class="row sAppearance"><b>화면</b><mumu-theme></mumu-theme></div><div class="row"><small role="status">자동 저장됨</small>'+button('undo','↶　되돌리기','plain')+'</div></div>'+
  '<div class="sColumns"><div class="pane sRail"></div><section class="pane sContent"></section></div>';
 const body=q('.sContent'),status=q('[role=status]');
  let undoField;
  function remember(fn,field){undo=fn;undoField=field;q('[data-op=undo]').disabled=!fn;}
 const query=q('input[type=search]');
 const hints=['로그인 · 처음 설정',has.mixer?'마이크 · 에코 · 효과음':'효과음','방송 조작 키','리모컨 · 동기화','가져오기 · 복구','구독 · 결제','PC 사양 · 움직임 · 금지어','도움말 · 오류 신고','버전 · 업데이트 소식'];
 function menu(){
  const text=query.value.trim();
  const hits=text?search(text):[];
  const features=hits.filter(r=>r.target?.startsWith('ease-'));
  const ids=text?hits.filter(r=>r.page==='settings'&&/^\d+$/.test(r.target)).map(r=>+r.target):[0,1,2,6,3,4,5,7,8];
  const headings={0:'방송 준비',3:'기기와 기록',5:'이용 안내'};
  const rows=[...new Set(ids)].map(i=>
   (!text&&headings[i]?'<h3>'+headings[i]+'</h3>':'')+
   '<button data-op="section:'+i+'" aria-current="'+(index===i)+'">'+ico(icons[i])+'<span>'+sections[i]+
   (text||expanded?'<small>'+hints[i]+'</small>':'')+'</span></button>').join('');
  q('.sRail').innerHTML=(features.map(f=>button('ease:'+f.target,esc(f.name))).join('')+rows||'<p role="status">찾는 설정이 없어요.</p>')+
   (text?button('resetSearch','전체 설정 보기'):'<button data-op="expand" aria-expanded="'+expanded+'">'+ico(expanded?'ChevronUp':'ChevronDown')+(expanded?'설명 접기':'항목 설명 보기')+'</button>');
 }
 function focusSetting(fieldId){
  if(!fieldId)return;
  if(fieldId==='mode'&&has.mixer){
   q('#sound').scrollIntoView({block:'start'});
   q('#mode [aria-pressed=true]')?.focus({preventScroll:true});return;
  }
  const field=['palette','theme'].includes(fieldId)?q('mumu-theme [aria-pressed=true]'):q('#'+fieldId)||q('[data-op="'+fieldId+'"]');
  field?.scrollIntoView({block:'center'});
    locate(field?.closest('label,.sRow')||field);
  if(field?.disabled){
   q('#mode [aria-pressed=true]')?.focus();
   notify(fieldId==='sSyncOn'?'휴대폰 연결과 이용권을 확인해 주세요.':'소리를 따로 받도록 설정한 뒤 사용할 수 있어요.');
  }else field?.focus();
 }
 function selectSection(i,fieldId){
  index=i;
  const pending=draw(),ticket=rev;
  if(!fieldId)return;
  // 검색 창이 닫히며 되돌아오는 포커스는 허용하고, 새 입력이 있으면 이동을 취소한다.
  const intent=new AbortController(),cancel=()=>intent.abort();
  for(const type of ['pointerdown','keydown'])document.addEventListener(type,cancel,{capture:true,signal:intent.signal});
  void pending.finally(()=>{
   const stopped=intent.signal.aborted;cancel();
   if(!active()||ticket!==rev||stopped)return;
   focusSetting(fieldId);
  });
 }
 function account(){
  const reply=bot().settings?.reply==='off'?2:bot().settings?.reply==='secondary'?1:0;
  // 봇은 스푼을 연결하기 전에도 이 화면이 열린다: 연결 안 했거나 끊긴 DJ 에게 ‘연결됨’이라고 하지 않는다
  const unlinked=!has.mixer&&(!(bot().linked??global.state.bridge.account.nickname)||bot().trouble?.fix==='link');
  return '<div class="sAccount row">'+avatar()+'<div class="grow"><b>'+esc(global.state.bridge.account.nickname)+'</b> '+label(grade(bot()))+'<small>'+(unlinked?'스푼 계정을 아직 연결하지 않았어요':'스푼 계정 연결됨')+'</small></div>'+button('login',ico('Enter')+(unlinked?'스푼 계정 연결':'계정 다시 연결'),'plain')+'</div>'+
   (has.viewer?button('viewer',ico('Smartphone')+'시청 계정','soft sWide')+'<p class="quiet">내 방송이 청취자에게 어떻게 보이는지 보려면, 방송하는 계정과 다른 스푼 계정으로 한 번 로그인해 주세요.</p>':'')+'<h3>누가 채팅에 답할까요?</h3><div class="sSegment">'+['내 계정','부계정','답장 끄기'].map((n,i)=>'<button data-op="reply:'+i+'" aria-pressed="'+(reply===i)+'">'+n+'</button>').join('')+'</div>'+
   row(['내 계정','부계정','답장 끄기'][reply],['내 계정으로 봇이 답해요.','부계정으로 봇이 답해요.','봇이 채팅에 답하지 않아요.'][reply],button('info',ico('Users')+'연결 안내'))+
   '<div class="sBlock">'+row((has.moderate?'스푼 매니저와 ':'')+'봇 매니저 '+label('PRO'),(has.moderate?'스푼 매니저 보기는 누구나 쓰고, ':'')+'봇 매니저 지정은 PRO예요.',button('managers','권한 관리'))+
   row('봇 반응','인사, 후원 감사와 명령어를 확인해요.',button('bot','봇 반응 확인'))+'</div>'+
   (global.state.broadcast.state==='idle'?row('처음 설정 다시 하기','고른 내용을 확인한 뒤 적용해요.',button('setup',ico('History')+'처음 설정 다시 하기')):'');
 }
 function data(){
  return section('기록 옮기기',!has.botImport?'<div id="moveHere"></div>':row(`먼치킨 봇 기록 ${named('로')} 옮겨 오기`,'이 PC에 있는 먼치킨 봇의 기록을 확인해요.',button('import',ico('Import')+'옮겨 오기','primary'))+
   (!has.reimport?'':row('먼치킨 봇에서 전부 다시 가져오기','설정과 청취자 기록을 먼치킨 봇 값으로 다시 채워요.',button('reimport','다시 가져오기')))+
   row('다른 봇 기록 옮겨 오기','구니, 에디봇, 에디냥, ZIZI',button('other','옮겨 오기'))+
   row(`${look.name} 설정을 먼치킨 봇으로 보내기`,'로그인 정보는 옮기지 않아요.',button('export','보내기')))+
   section('백업과 복구',row('이 PC에 설정 백업','<span id="backupAt"></span>','<div class="row">'+button('backup','백업 만들기')+button('recover','되돌리기')+'</div>')+
    row('기록 서버 보관 '+label('PLUS'),'최근 통계와 채팅 건수, 설정 묶음 일부를 보관해요.',button('vault','보관 설정'))+
    row('방송 설정 묶음 '+label('PLUS'),has.air?'제목과 공지, 배경을 함께 바꿔요.':'인사와 답, 놀이 설정을 함께 바꿔요.',button('sets','묶음 보기')))+(has.air?'':section('초기화',row('청취자 기록 초기화','통장과 룰렛만 남기거나, 모두 지울 수 있어요.',button('wipe','초기화'))));
 }
 function plan(){
  return row('현재 이용권',grade(bot())||'기본 기능 사용 중',button('pass','다시 확인'))+
   row('기본 기능',listed('PC 송출, 라이브콜, 배경 슬라이드, 목소리 효과, PC 음악 제어, 직접 박제, 기본 인사와 후원 감사, 내 명령어 무제한, 예약·반복 메시지, 후원 효과음과 글 읽기, 팔로우 보상, 퇴장 인사, 말투, 분위기, 신청곡, 통장, 애청지수, 출석, 레벨, 스티커 앨범, 청취자 카드, 메모, 오늘 요약·진단, 가게, 가져오기와 백업'))+
   row('PLUS　월 3,000원',listed(`청취자의 통장 명령, 방문별·지정 인사, 후원 감사 조건, 자동화, 스티커 보상, 구독자 혜택, 자동 미니게임, 최초 박제판 자동 등록, 효과음 상점, 입장 효과음, 청취자 변조, 휴대폰 리모컨, 자동 박제, ${look.name} 녹방, 자동 리방, 설정 묶음, SoundDeck, 지난 통계·진단, 같은 시간 비교, 채팅·선물 다시보기, 기록 서버 보관`))+
   row('PRO　월 5,000원','PLUS의 모든 기능, 추억앨범과 편지함, 먼치킨 모바일, 봇 매니저 지정')+
   row('사용 승인','',button('access','다시 확인'));
 }
 function phone(){
  return '<div class="sAccount row">'+ico('Smartphone')+'<div><span id="sOwner">'+ (bot().owner==='bot'?'봇 프로그램':bot().remote?'다른 기기':'이 PC')+'에서 방송을 맡고 있어요.</span><small>답장과 적립, 놀이는 한 기기에서만 맡아요.</small></div></div>'+
   row('휴대폰 리모컨 '+label('PLUS'),'같은 와이파이에서 방송판을 조작해요. 채팅과 명단은 표시하지 않아요.','<div id="sPair" class="row">'+button('remote','리모컨 설정')+'</div>')+
   (own?row('먼치킨 모바일 '+label('PRO'),'PC를 꺼도 휴대폰에서 봇을 이어 쓸 수 있어요.')+'<div id="sSync"></div>':row('먼치킨 모바일 '+label('PRO'),'PC를 꺼도 휴대폰에서 봇을 이어 쓸 수 있어요.',button('mobile','휴대폰으로 넘기기'))+
   row('기록 잇기','같은 회원과 스푼 계정의 설정, 통장, 룰렛, 키우기를 이어 써요.','<label class="switch"><input id="sSyncOn" type="checkbox" aria-label="기록 잇기" disabled></label>')+
   row('마지막 동기화 시각','<span id="sSyncAt" role="status"></span>',button('sync',ico('History')+'지금 맞추기')));
 }
 function help(){
  return row('사용 안내',has.mobile?'':'기능 찾기 단축키는 Ctrl K예요.',button('find',ico('Search')+'기능 찾기'))+
   row('유용한 도구',has.mobile?'':'효과음판과 단축키를 확인해요.',button('tools','도구 보기'))+
   (has.mobile?'<section class="sContact"><b>문의하기</b>'+
    button('chatbot',ico('MessageCircle')+'챗봇에 물어보기','primary')+button('support','오류 신고하기')+'</section>':
    row('문의하기',`오른쪽 아래 ‘${look.chatbot}’에 사용법을 물어보세요. 오류는 여기서 운영팀에 알릴 수 있어요.`,button('support','문제가 있나요?')))+
   row('업데이트 소식','최근에 바뀐 화면을 확인해요.',button('news','소식 보기'));
 }
 async function sync(action){
  const field=q('#sSyncOn');
  const s=await api('/api/live-sync',{accountId:id,action});
  if(!active()||index!==3||!field||field!==q('#sSyncOn'))return;
  field.checked=!!s.enabled;
  field.disabled=false;
  q('#sSyncAt').textContent=[s.handedAt?'휴대폰으로 넘겼어요.':s.text,s.lastAt?'마지막 동기화 '+new Date(s.lastAt).toLocaleString('ko-KR'):'아직 맞춘 기록이 없어요.'].filter(Boolean).join(' ');
  if(s.choose){
   for(const [op,name] of [['pc','PC'],['phone','휴대폰']]){
    const record=s.choose[op],date=record.savedAt?new Date(record.savedAt).toLocaleString('ko-KR'):'시각 확인 불가';
    q('#sSyncAt').insertAdjacentHTML('beforeend','<br>'+button(op,name+' 기록 사용 · '+Number(record.people)+'명 · '+date));
   }
  }
  if(s.handedAt)q('#sOwner').textContent='PC에서 기록을 보냈어요.';
  else if(s.state==='ok')q('#sOwner').textContent='이 PC에서 방송을 맡고 있어요.';
 }
 async function draw(){
  const token=++rev,valid=()=>active()&&token===rev;
  mixer=null;menu();
  body.innerHTML='<h2>'+sections[index]+'</h2>'+[account,()=>(has.mixer?audioPanel()+micPanel()+row('마이크 설정','자리 비움 · 마이크 보호 · 꾹 눌러 끄기',button('voiceCare','확인·변경')):'')+
   '<label class="sRow between">효과음<input type="range" id="effectsVolume" aria-label="효과음" value="'+(global.state.effectMixer?.volume??100)+'"></label>'+toggle('click','누를 때 나는 소리',pref.click),
   keyboard,phone,data,plan,()=>row('PC 사양 설정',esc(currentLabel()),button('performance','확인·변경'))+
    row('편의 설정',has.air?'집중 모드 · 작성 중 복구 · 미리보기 · 챗봇':'집중 모드 · 최근 사용 기능 · 챗봇',button('easePrefs','확인·변경'))+
    row('채팅 보기','강조 단어 · 입장 메모 · 자주 쓰는 말',button('easeChat','채팅 설정'))+toggle('notify','업데이트 소식 알림',pref.notify!==false)+toggle('softMotion','화면 움직임 줄이기',pref.softMotion)+
    // 같은 알림 다시 보지 않기(2026-12-19)로 숨긴 알림을 되돌린다
    row('숨긴 알림',mutedCount()?'[다시 보지 않기]로 숨긴 알림 '+mutedCount()+'개':'숨긴 알림이 없어요.',mutedCount()?button('unmute','다시 보기'):'')+'<h3>방송 분위기</h3><div id="mood"><span data-late>불러오는 중…</span></div>',
   help,()=>`<div class="sAccount row"><img src="${look.art.card}" alt="" width="92" height="92">${look.title}</div>`+row('업데이트 소식',esc(global.state.studioVersion||global.state.appVersion),button('news','소식 보기'))+
   // 로그인 창(launcher.html live-legal)과 같은 글·주소. 앱 안에서 주소를 여는 통로가 없어 글로 보여 준다.
   row('스푼의 승인을 받지 않은 비공식 프로그램이에요',has.air?'이용약관 먼치킨.com/live-terms.html<br>개인정보 먼치킨.com/live-privacy.html':'이용약관 먼치킨.com/terms.html<br>개인정보 먼치킨.com/privacy.html')][index]();
  body.scrollTop=0;own?.more(index,body);
  try{
   if(index===1&&has.mixer){
    const draft=draftFor(id);
    const persist=()=>{
     sessionStorage.setItem('jun.bbang.return.'+id,JSON.stringify(draft));
     if(!saveDraft(id,draft,'device'))throw Error('저장하지 못했어요.');
    };
    sessionStorage.setItem('jun.bbang.return.'+id,JSON.stringify(draft));
    const expand=()=>{q('#micOptions').hidden=false;q('#mic>button').setAttribute('aria-expanded','true');};
    expand();q('#mic>button').onclick=()=>q('#micOptions').hidden?expand():(q('#micOptions').hidden=true,q('#mic>button').setAttribute('aria-expanded','false'));
    q('#measurement').insertAdjacentHTML('afterend','<button id="sampleVoice" class="soft">미리 듣기</button>');
    q('#sampleVoice').onclick=()=>listen(ctx,draft,on=>{busy=on;global.saving=on;});
    let device=draft.device;
    mixer=audio({...ctx,active:valid},draft,()=>{
     const old=device;device=draft.device;persist();
     remember(()=>{draft.device=old;persist();},'mic');saved(status);
    },()=>{},expand);
    await mixer.discover();
    if(valid()&&!q('#devices').children.length)q('#devices').textContent='마이크를 찾지 못했어요.';
   }
   if(index===3)await (own?own.syncSettings(q('#sSync'),q('#sOwner')):sync('status'));
   if(valid()&&index===3&&window.studioWindow?.phoneRemote&&bot().plus!==false){
    const s=await window.studioWindow.phoneRemote('status');
    if(valid()&&s.available!==false)q('#sPair').innerHTML=(s.enabled?button('remote','연결 정보'):'')+
     '<label class="switch"><input id="sRemoteOn" type="checkbox" aria-label="휴대폰 리모컨" '+(s.enabled?'checked':'')+'></label>';
   }
   if(index===4&&!has.botImport&&!has.mobile)void import('../../munchkin/mumu-import.js').then(m=>valid()&&m.mountMove({root:q('#moveHere'),ctx:global,active:valid}));
   if(index===4&&host?.dataSafety){
    const s=await host.dataSafety('status');
    if(valid())q('#backupAt').textContent=s.rows?.[0]?.createdAt?new Date(s.rows[0].createdAt).toLocaleString('ko-KR'):'아직 만든 백업이 없어요.';
   }
   if(index===6){
    const data=await api('/api/bot/settings?dj='+id);
    if(!valid()||data.accountId!==id)return;
    versions=data.groupRevisions;
    mood={...data.defaults.moodSettings,...data.settings.moodSettings};
    q('#mood').innerHTML=toggle('milestone','숫자 돌파 축하',mood.milestone.enabled)+toggle('time','방송 시간 안내',mood.time.enabled)+toggle('laugh','웃음 카운터',mood.laugh.enabled)+
     '<label class="sRow between">금지어<input class="field" id="banned" value="'+esc(mood.banned.words.join(', '))+'"></label>';
   }
  }catch(e){if(valid())(q('#mood')||q('#backupAt')||status).textContent=errorText(e.message);}
 }
 async function saveMood(value){
  const result=await api('/api/bot/settings',{accountId:id,changes:{moodSettings:value},groupRevisions:versions});
  versions=result.groupRevisions;mood=value;
 }
 function savePref(k,v){
  pref[k]=v;localStorage.setItem(key(id),JSON.stringify(pref));preferences(global);
 }
 async function reply(value,replyId){
  const result=await api('/api/live-bot',{accountId:id,reply:value,replyId});
  if(active())global.bot=result;
 }
 async function takeSettings(){
  const {buildSettingsFile,MODULE_KEYS,FILE_MAX}=await import('../../settings-move-ui.js');
  const get=path=>api('/api/bot/'+path+'?dj='+id);
  const doc=await get('settings');
  if(!active()||doc.accountId!==id)return;
  const modules={};
  for(const key of MODULE_KEYS){
   const {config}=await get('modules/'+key);
   if(!active())return;
   if(config)modules[key]=config;
  }
  const file=buildSettingsFile({settings:doc.settings,modules,version:global.state.appVersion});
  const blob=new Blob([JSON.stringify(file)],{type:'application/json'});
  if(blob.size>FILE_MAX)throw Error('설정 파일이 80MB를 넘어요.');
  const a=document.createElement('a');
  a.download=`${look.settingsFile}.json`;a.href=URL.createObjectURL(blob);
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 async function otherBot(){
  const {reviewHotkeys,importSources}=await import('../../hotkey-preview.js');
  const doc=await api('/api/bot/settings?dj='+id);
  if(!active()||doc.accountId!==id)return;
  const catalog=await api('/api/bot/command-help?dj='+id);
  if(!active())return;
  const box=dialog('다른 봇 기록 옮겨 오기','<div class="row">'+importSources.map(([,name])=>button('from',esc(name))).join('')+'</div>'+
   '<textarea aria-label="명령어와 답장" placeholder="한 줄에 !명령어 답장 하나씩 붙여 넣으세요."></textarea><section></section><p role="alert"></p>'+button('insert','옮겨 오기','primary'),'sOther');
  const field=$('textarea',box),send=$('[data-op=insert]',box),info=$('[role=alert]',box),list=$('section',box);
  const old=doc.settings.hotkeys||[];
  let rows;
  field.oninput=()=>{
   rows=reviewHotkeys(field.value,[...old,...(bot().settings?.commands||[])],catalog.rows);
   const bad=rows.find(r=>r.reason||r.conflict);
   list.textContent=rows.length?rows.length+'개':'';
   info.textContent=bad?bad.line+'번째 줄 · '+(bad.reason||'같은 명령어가 있어요.'):'';
   send.disabled=!rows.length||!!bad;
  };
  for(const b of box.querySelectorAll('[data-op=from]'))b.onclick=()=>{
   field.placeholder=b.textContent+'에서 복사한 명령어와 답장을 붙여 넣으세요.';
   field.focus();
  };
  field.oninput();
  send.onclick=async()=>{
   if(send.disabled||!active())return;
   field.disabled=send.disabled=true;
   const hotkeys=old.concat(rows.map(({trigger,response})=>({trigger,response})));
   try{
    await api('/api/bot/settings',{accountId:id,changes:{hotkeys},groupRevisions:doc.groupRevisions});
    if(active()&&box.open){box.close();notify('명령어를 옮겨 왔어요.');}
   }catch(e){info.textContent=errorText(e.message);field.disabled=send.disabled=false;}
  };
 }
 async function reportIssue(){
  if(typeof window.studioWindow?.djReport==='function'){
   const {openHelp}=await import('../ui/support.js');
   if(active())openHelp(global,'settings',true);
  }else{
   const {chooseSupport}=await import('../../support-choice.js');
   if(active())return chooseSupport();
  }
 }
 async function act(op,k){
  if(['remote','sets','vault'].includes(op)&&bot().plus===false)throw Error(needPass('PLUS'));
  if(['mobile','sync','on','pc','phone'].includes(op)&&bot().plan?.mobileSync!==true)throw Error(needPass('PRO'));
  switch(op){
   case 'section':return selectSection(+k,settingField(k,query.value));
   case 'resetSearch':query.value='';menu();query.focus();return;
   case 'expand':expanded=!expanded;menu();q('[data-op=expand]').focus();return;
   case 'more':q('input[type=search]').value='';expanded=true;menu();q('[data-op="section:8"]').focus();return;
    case 'undo':if(undo){
      const field=undoField;
      await undo();remember(null);
      if(active()){await draw();if(field)locate(q('#'+field)?.closest('label')||q('#'+field));}
    }return;
   case 'login':return login({name:global.state.bridge.account?.nickname,live:global.state.broadcast.state!=='idle'});
   case 'viewer':return host.openViewer();
   case 'info':return dialog('연결 안내','<p>'+(bot().settings?.reply==='secondary'?'부계정으로 답하려면 스푼 매니저 권한이 필요해요.':bot().settings?.reply==='off'?'봇이 채팅에 답하지 않아요.':'내 계정으로 봇이 답해요.')+' 시청 계정은 방송을 볼 때 사용해요.</p>');
   case 'reply':{
    const old=bot().settings?.reply||'self',oldId=bot().settings?.replyId;
    const auth=k==='1'?await window.studioWindow?.replyAccount?.(id):null;
    if(!active())return;
    if(k==='1'&&(!auth?.replyId||auth.replyId===id))throw Error('다른 스푼 계정으로 로그인해 주세요.');
    await reply(['self','secondary','off'][k],auth?.replyId);
    remember(()=>reply(old,oldId));if(active())await draw();return;
   }
   case 'managers':return ctx.navigate('people','managers');
   case 'bot':return ctx.navigate('bot');
   case 'setup':
    if(await ask('처음 설정 다시','선택한 말투와 기본 인사, 후원 감사 문구를 바꿀까요?','계속')&&active())setup(ctx);
    return;
   case 'key':return changeKey(actions.find(a=>a.id===k),fn=>{remember(fn);draw();},easePrefs(global).holdKey);
   case 'reset':{
    const old=actions.map(a=>[a.id,keyOf(a.id)]);
    for(const a of actions)setKey(a.id,a.key);
    remember(()=>old.forEach(([id,key])=>setKey(id,key)));return draw();
   }
   case 'remote':{
    const {renderPhoneRemote}=await import('../../phone-remote-ui.js');
    if(!active())return;
    const box=dialog('휴대폰 리모컨','<section></section>','sRemote');
    box.addEventListener('close',()=>{if(active()&&index===3)void draw();});
    return renderPhoneRemote({root:$('section',box),escape:esc,head:()=>'',toast:notify,isCurrent:()=>box.open&&active()});
   }
   case 'pc':case 'phone':case 'mobile':case 'sync':case 'on':case 'off':return sync(op);
   case 'import':return ctx.navigate('import','find');
   case 'reimport':{
    // 방송 중에 기록을 옮기는 동안 소리가 비니(큰 기록 17초) 미리 알린다.
    const live=global.state.broadcast.state!=='idle';
    if(!await ask('전부 다시 가져오기',`${look.name} 설정을 먼치킨 봇 설정으로 바꾸고 청취자 기록을 다시 가져올까요? 포인트와 잔액은 두 번 더해지지 않아요.`+(live?' 방송은 끊기지 않아요. 기록이 많으면 가져오는 동안 소리가 십몇 초쯤 안 나갈 수 있어요.':''),'다시 가져오기')||!active())return;
    const {reimportBot}=await import('../auto-import.js');
    const r=await reimportBot(ctx.bot.accountId);
    if(!active())return;
    if(r.reopen)return notify(live?'기록을 저장했어요. 다시 열리면 봇이 저절로 답해요.':`기록을 저장했어요. ${named('를')} 다시 열어 주세요.`);
    await ctx.refresh();
    // 가져온 개수와 무무 값을 지킨 칸을 한 줄에 한 가지씩 보여 준다(2026-12-22).
    notify([...(r.lines||['먼치킨 봇에서 다시 가져왔어요.']),...(r.pending?[Number(r.pending).toLocaleString('ko-KR')+'명은 청취자 연결에서 확인해 주세요.']:[])].join('\n'));
    return;
   }
   case 'other':return otherBot();
   case 'export':return takeSettings();
   case 'backup':{
    const r=await host.dataSafety('backup');
    if(active())q('#backupAt').textContent=new Date(r.createdAt).toLocaleString('ko-KR');return;
   }
   case 'recover':if(await ask('되돌리기','복구 화면으로 다시 켤까요?','다시 켜기')&&active())return host.dataSafety('recover');return;
   case 'wipe':return (await import('../ui/record-wipe.js')).openWipe({load:()=>api('/api/bot/records/reset'),send:b=>api('/api/bot/records/reset',b),undo:async id=>api('/api/bot/backups/restore',{id,fingerprint:(await api('/api/bot/backups/preview',{id})).fingerprint})});
   case 'vault':return ctx.navigate('records','vault');
   case 'sets':return ctx.navigate('play','sets');
   case 'pass':{
    const result=await host.account('pass',{refresh:true});
    if(result.error)throw Error(result.error);
    await ctx.refresh();if(active())await draw();return;
   }
   case 'access':{
    const s=await host.access('check');if(active())notify(s.message||(s.approved?'사용 승인됨':'사용 승인을 확인해 주세요.'));return;
   }
   case 'find':return ctx.navigate('find');
   case 'tools':{
    const box=dialog('유용한 도구',button('sound','효과음')+button('keys','단축키'));
    $('[data-op=sound]',box).onclick=()=>{box.close();ctx.navigate('bot','effects');};
    $('[data-op=keys]',box).onclick=()=>{box.close();index=2;draw();};return;
   }
   case 'easePrefs':return easeOptions(global);
   case 'voiceCare':return voiceOptions(global);
   case 'easeChat':return chatSettings(id);
   case 'performance':return openPerformance();
   case 'unmute':unmuteAll();notify('숨긴 알림을 다시 띄워요.');return draw();
   case 'chatbot':{
    const {openUsage}=await import('../ui/usage.js');
    if(active())openUsage(global,reportIssue);
    return;
   }
   case 'support':
    if(has.mobile)return reportIssue();
    return $('#muHelp').click();
   case 'news':{
    const opened=openNews(global,active);
    if(opened){updateNews=opened.poll;opened.box.addEventListener('close',()=>{updateNews=null;},{once:true});}
    return;
   }
  }
 }
 async function run(work){
  if(busy)return;
  busy=true;
  const controls=[...root.querySelectorAll('#mood input,#effectsVolume,#sRemoteOn,#sSyncOn')].filter(el=>!el.disabled);
  for(const el of controls)el.disabled=true;
    const previous=status.textContent,priorUndo=undo;
    status.textContent='확인 중…';
    try{
      await work();
      if(active()){
        if(undo!==priorUndo)saved(status);
        else status.textContent=previous;
      }
    }
  catch(e){if(active()){status.textContent='확인 필요';notify(e.message);await draw();}}
  finally{busy=false;for(const el of controls)el.disabled=false;}
 }
 query.oninput=menu;
 query.onkeydown=e=>{
  if(e.isComposing||busy)return;
  if(e.key==='Escape'&&query.value){e.preventDefault();query.value='';menu();return;}
  const first=q('.sRail [data-op^="section:"],.sRail [data-op^="ease:"]');
  if(e.key==='ArrowDown')first?.focus();
  if(enterKey(e)&&first&&query.value.trim()){
   e.preventDefault();
   if(first.dataset.op.startsWith('ease:')){first.click();return;}
   const i=Number(first.dataset.op.split(':')[1]);
   selectSection(i,settingField(i,query.value));
  }
 };
 root.onclick=e=>{
  const b=e.target.closest('[data-op]');if(!b)return;
  const [op,k]=b.dataset.op.split(':');
  if(!busy&&op==='ease')return global.navigate('settings',k);
  if(!busy&&['managers','bot','vault','sets','find','import'].includes(op))act(op,k).catch(e=>notify(e.message));
  else run(()=>act(op,k));
 };
 root.onchange=e=>{
  const {id:k,checked,value}=e.target;
  if(k==='sSyncOn')return run(()=>act(checked?'on':'off'));
  if(k==='sRemoteOn'){
   e.target.disabled=true;
   run(async()=>{
    await window.studioWindow.phoneRemote(checked?'on':'off');
    if(active()&&index===3){
     await draw();
     if(checked&&active()&&index===3)await act('remote');
    }
   });
  }else if(['click','notify','softMotion'].includes(k)){
      try{const old=pref[k];savePref(k,checked);remember(()=>savePref(k,old),k);saved(status);}
      catch(e){status.textContent='저장 실패';notify(e.message);}
  }else if(k==='effectsVolume'){
   const old=global.state.effectMixer;
   const apply=async m=>{await api('/api/effect-mixer',m);await global.refresh();};
   run(async()=>{await apply({...old,volume:+value});remember(()=>apply(old),k);});
  }else if(e.target.closest('#mood')){
   const old=mood,next=structuredClone(mood);
   if(k==='banned'){
    next.banned.words=value.split(',').map(s=>s.trim()).filter(Boolean);
    next.banned.enabled=!!next.banned.words.length;
   }else next[k].enabled=checked;
   run(async()=>{await saveMood(next);remember(()=>saveMood(old),k);});
  }
 };
 remember(null);
 selectSection(index,focusId);
 return {update(state){mixer?.update(state);void updateNews?.();},leave:()=>!busy};
}
