import {HELP_BOT,botWords} from '../help-bot-data.js';
import {helpPlan} from '../help-bot.js';
import {MunchkinFinder as finder} from './finder.js';

const rows=new Map(finder.entries.map(r=>[r[0],r]));
export const topics=new Map(HELP_BOT.filter(e=>!e.id.startsWith('studio-')).map(e=>[e.id,{...e,row:rows.get(e.id)}]));
function guide(id,target,title,lines,see=[]){
 const original=topics.get(id);
 topics.set(id,{...original,id,title,lines,see,row:rows.get(target),tips:[]});
}
guide('setup-checklist','setup-checklist','첫 방송 준비',[
 '기록을 준비하고 방송할 DJ의 스푼 계정을 연결해요.',
 '스푼에서 방송을 시작하면 봇이 들어와요. PC와 먼치킨 봇을 켜 두세요.',
 '방송에서 봇을 고정 매니저로 지정하면 입장 알림을 받는 데 도움이 돼요.'
],['start-records','spoon-link','bot-not-joining']);
guide('start-records','start-records','처음 기록 준비하기',[
 '처음이라면 새 기록으로 시작해요. 기존 기록이 있으면 새로 만들기 전에 먼저 확인해 주세요.',
 '다른 봇은 설정 → 백업과 옮기기에서 가져와요. 다른 PC에서 쓰던 먼치킨 기록은 옮기기 파일을 이용해요.',
 '기록이 준비되면 방송할 계정을 연결해요.'
],['import-other-bot','pc-move','spoon-link']);
guide('spoon-link','spoon-link','스푼 연결하기',[
 '설정 → 스푼 연결에서 연결 안내를 열어요.',
 '인터넷 창에서 실제로 방송할 DJ 계정으로 로그인하고 권한을 확인한 뒤 허용해요.',
 '먼치킨으로 돌아와 계정과 봇 상태를 확인해요. 방송 전에는 대기 중이어도 괜찮아요.'
],['wrong-account','spoon-relink','bot-not-joining']);
guide('broadcast','home','방송 시작과 송출',[
 '먼치킨 봇은 방송에 들어가 채팅과 기록을 도와줘요. 방송은 스푼에서 시작하고 종료해요.',
 '마이크, 방송 음악, 송출 설정은 방송을 켠 기기에서 확인해요. MUMU Studio로 방송한다면 그 앱의 사용법을 열어 주세요.',
 '먼치킨 봇의 효과음과 신청곡은 아래에서 따로 확인할 수 있어요.'
],['donation-sound','songs','bot-not-joining']);
guide('bot-manager-appoint','bot-manager-appoint','봇 매니저 지정',[
 '봇 매니저 지정은 PRO에서 쓸 수 있어요.',
 '청취자 → 매니저에서 ‘매니저 지정’을 눌러요.',
 '닉네임이나 청취자 번호로 찾거나 최근 채팅한 사람 중에서 골라요.',
 '청취자 번호가 맞는지 보고 그 사람 옆 ‘명령 맡기기’를 눌러요.',
 '‘맡긴 사람 목록’에 이름이 생기면 끝이에요.',
 '스푼 앱의 매니저 권한은 바뀌지 않아요.'
],['manager-commands','manager-remove','fixed-manager','manager-invite']);
guide('manager-remove','manager-commands','봇 매니저 해제',[
 '매니저 목록에서 해제할 사람을 고르고 이름과 청취자 번호를 확인해요.',
 '‘목록에서 빼기’를 누르고 목록에서 빠졌는지 확인해요. 스푼 매니저는 스푼에서 따로 해제해요.'
],['bot-manager-appoint','manager-commands']);
guide('manager-commands','manager-commands','매니저 권한과 지급 한도',[
 '청취자 → 매니저에서 ‘맡긴 사람이 명령 쓰기’를 확인해요.',
 '‘맡길 명령’에서 허용할 일을 골라요. 모든 봇 매니저에게 같은 설정이 적용돼요.',
 '‘지급 한도’에서 한 방송에 매니저 한 명이 줄 수 있는 양을 확인해요. 변경한 내용을 저장해요.'
],['bot-manager-appoint','manager-remove','manager-log']);
guide('manager-log','u:tab:log','매니저가 준 기록',['청취자 → 매니저 → 매니저가 지급한 기록을 열어요.','준 사람과 받은 사람, 종류와 수량을 먼저 대조해요.'],['grant-mistake','manager-commands']);
guide('manager-invite','manager-invite','매니저 함께 보기',['매니저 함께 보기는 PRO에서 쓸 수 있어요.','청취자 → 매니저에서 ‘초대 링크 열기’를 눌러요.','공유되는 범위를 확인하고 믿을 수 있는 매니저에게만 링크를 전달해요.'],['manager-commands']);
guide('fixed-manager','fixed-manager','스푼 고정 매니저 지정',[
 '스푼에서 방송을 시작하고 먼치킨 봇이 들어왔는지 확인해요.',
 '스푼 앱 청취자 목록에서 먼치킨 봇(@junlive)을 찾아 매니저로 지정해요.',
 '스푼 매니저 해제도 스푼에서 해요. 청취자에게 봇 명령을 맡기려면 ‘봇 매니저 지정’을 이용해요.'
],['bot-manager-appoint','join-alert']);
guide('entry-greeting','entry-greeting','입장 인사',[
 '봇 → 반응에서 입장 인사를 골라요.',
 '‘봇이 할 말’을 켜고 문구를 적어요. 이름이 들어갈 자리에 커서를 두고 ‘닉네임’을 눌러요.',
 '문구를 늘리려면 ‘문구 추가’를 누르고, 변경한 뒤에는 ‘저장’을 눌러요.'
],['entry-off','greeting-cooldown','greeting-late','leave-greeting']);
guide('entry-off','entry-greeting','입장 인사 끄기',['입장 인사에서 ‘봇이 할 말’을 꺼요. 문구가 여러 개면 다른 문구도 확인해요.','효과음도 멈추려면 입장 효과음 설정을 따로 확인한 뒤 저장해요.'],['entry-greeting','greeting-cooldown']);
guide('greeting-cooldown','entry-greeting','재입장 인사 간격',['입장 인사에서 ‘자세히’를 열어요.','‘재입장 인사 간격 (초)’을 바꾸고 저장해요. 입장 소리 쉬는 시간과 다른 칸이에요.'],['entry-greeting','greeting-late']);
guide('repeat-message','repeat-message','반복 안내',[
 '봇 → 반응 → 반복 안내에서 보낼 문구를 고르거나 추가해요.',
 '반복 간격의 분과 초를 맞춘 뒤 문구와 켜짐 상태를 확인하고 저장해요.'
],['repeat-split','schedule']);
guide('schedule','kind10','시각 정해 보내기',['봇 → 반응에서 ‘시각 정해 보내기’를 골라요.','보낼 시각과 문구를 설정하고 켜짐 상태를 확인해 저장해요.'],['repeat-message']);
guide('give-quick','give-quick','포인트·복권·룰렛권 지급',[
 '청취자에서 받을 사람을 찾아 닉네임과 청취자 번호를 확인해요.',
 '‘스푼 지급·잔액 수정’에서 ‘포인트·복권·룰렛권 지급’을 열어요.',
 '종류와 수량, 지급 대상을 다시 확인한 뒤 직접 진행해요. 통장 스푼은 별도로 관리해요.'
],['grant-mistake','bank-balance-edit','bulk','points']);
guide('bulk','listener-bulk','여러 명에게 지급',['청취자에서 ‘여러 명에게 지급’을 눌러요.','선택한 명단과 인원, 한 사람에게 줄 수량과 종류를 확인한 후 진행해요.'],['give-quick','grant-mistake']);
guide('grant-mistake','people-card','지급을 잘못했어요',[
 '추가 지급을 멈춰 주세요. 방금 한 작업에 ‘되돌리기’가 보이면 바로 눌러요.',
 '이미 처리됐다면 받은 사람, 종류, 수량과 기록을 확인해요. 매니저가 준 내역은 ‘준 기록’에서 볼 수 있어요.',
 '기록이 맞지 않거나 회수 방법이 불확실하면 임의로 다시 지급하거나 차감하지 말고 문의해 주세요.'
],['manager-log','support']);
guide('report-file','support','오류 확인과 문제 보고',[
 '설정 → 도움과 업데이트에서 ‘문제 찾기’ 또는 ‘봇이 한 일’을 열어 봐요.',
 '필요할 때만 ‘문제 보고 파일’을 직접 만들어요. 문의할 때 오류가 난 시각과 누른 단추를 알려 주세요.',
 '진단 파일은 자동으로 첨부되지 않아요. 보내기 전에 내용을 확인해 주세요.'
],['bot-not-joining','update','support']);
guide('support','support','문의하기',['사용법은 여기서 물어보세요. 맞춤 설정이나 문구 제안은 아래 AI 챗봇을 선택해 주세요.','프로그램 오류는 ‘오류 확인과 문제 보고’에서 확인해요.'],['report-file']);
guide('import-other-bot','import-other-bot','다른 봇 기록 가져오기',[
 '원래 봇을 완전히 닫고 기존 기록을 백업해요.',
 '설정 → 백업과 옮기기 → 다른 봇 기록 가져오기에서 원본을 선택해요.',
 '가져올 항목과 수량을 먼저 확인해요. 같은 기록이 여러 봇에 있다면 한쪽에서만 가져와요.'
],['backup-restore','record-link','pc-move']);

guide('bot-not-joining','bot-not-joining','봇이 방송에 안 들어와요',[
 '설정 → 스푼 연결에서 방송 중인 DJ 계정과 연결된 계정이 같은지 확인해요.',
 '홈에서 봇이 꺼졌거나 멈췄는지 확인해요. 방송 전에는 대기 중으로 표시돼요.',
 '연결이 끊겼다면 다시 연결하고, 계속 안 되면 설정 → 스푼 연결 → 연결 문제 찾기를 열어요.'
],['spoon-relink','wrong-account','bot-blocked','report-file']);
guide('recommended-setup','recommended-setup','기본 설정 다시 고르기',['설정 → 스푼 연결 → 기본 설정 다시 고르기를 열어요.','현재 설정이 바뀔 수 있어요. 적용할 항목을 확인하고 직접 선택해 주세요.'],['setup-checklist']);
guide('tutorial-help','tutorial-help','처음 쓰는 분 안내',['설정 → 도움과 업데이트 → 처음 쓰는 분 안내를 열어요.','처음이라면 사용법 물어보기에서 ‘첫 방송 준비 순서 보기’를 눌러요.'],['setup-checklist']);
guide('update','update','업데이트 확인',['설정 → 도움과 업데이트에서 버전과 업데이트 상태를 확인해요.','방송을 마친 뒤 업데이트를 진행해요. 계속 실패하면 오류 문구와 현재 버전을 확인해 문의해 주세요.'],['report-file','support']);
guide('bank-balance-edit','bank-balance-edit','통장 스푼 지급과 잔액 수정',['청취자에서 받을 사람을 검색하고 청취자 번호를 확인해요.','‘스푼 지급·잔액 수정’을 열고 현재 잔액을 확인해요.','지급과 차감, 수량과 변경 후 잔액을 확인한 뒤 직접 저장해요.'],['grant-mistake','bank-missing-donation','bank-my-balance']);
guide('people-card','people-card','청취자 카드',['청취자에서 닉네임이나 청취자 번호로 찾아요.','같은 이름이 있다면 청취자 번호를 확인하고 원하는 사람을 선택해요.'],['give-quick','bank-balance-edit','record-link']);
guide('repeat-split','repeat-split','반복 안내 나눠 보내기',['봇 → 반응 → 반복 안내에서 문구를 고르고 ‘자세히’를 열어요.','‘이어서 올릴 채팅’을 눌러 다음 문구와 기다릴 시간(초)을 적고 저장해요.'],['repeat-message','schedule']);
guide('leave-greeting','leave-greeting','퇴장 인사',['봇 → 반응 → 인사에서 ‘나갈 때’를 선택해요.','‘봇이 할 말’에서 문구를 고쳐요. ‘자세히’에서 퇴장 인사 전체의 켜짐 상태와 안내를 확인하고 저장해요.'],['entry-greeting','quota']);
guide('thanks-greeting','thanks-greeting','후원 감사 인사',['봇 → 반응에서 후원 감사를 선택해요. 좋아요나 하트는 ‘좋아요와 팔로우’에 있어요.','해당하는 후원 구간에서 봇이 할 말을 적어요. 닉네임과 스푼 수를 넣을 수 있어요.','적용할 구간과 문구를 확인하고 저장해요.'],['donation-sound','donation-tts','follow-thanks']);
guide('greeting-late','greeting-late','입장 인사가 늦거나 안 나와요',['홈에서 봇이 방송에 들어왔는지 확인해요.','봇 → 반응 → 인사에서 문구와 켜짐 상태, 재입장 인사 간격을 확인해요.','스푼에서 먼치킨 봇을 고정 매니저로 지정했는지 확인해요.'],['entry-greeting','greeting-cooldown','fixed-manager']);
guide('room-battle','room-battle','키우기에서 방 대항전 열기',[
 '키우기 → 방 대항전을 열어요.',
 '직접 대결은 방송에 봇이 들어오면 [직접 대결 참가하기]를 눌러요. 다른 방에 DJ 닉네임이 보여요.',
 '직접 대결에서 방식을 고르고 [아무 방이나 찾기]나 방 옆 [신청]을 눌러요. 지면 상대와 맞춘 만큼 잃어요.',
 '받은 신청은 [받기] 또는 [거절]을 눌러요. DJ가 채팅에 !수락 또는 !거절을 입력해도 돼요.',
 '화면만 나갈 때는 뒤로 가세요. [참가 취소]는 직접 대결 참가를 그만둘 때 눌러요.'
],['room-battle-chat']);
guide('songs','songs','신청곡 받기',['놀이 → 신청곡에서 ‘신청곡 쓰기’를 켜고 접수 상태를 확인해요. 유튜브 자동 재생은 따로 선택해요.','화면에 표시된 신청 명령어 뒤에 가수와 제목을 적도록 안내해요.','유튜브 링크도 받으려면 자동 재생 설정과 안내를 확인해요. 대기열에서 곡 순서를 확인할 수 있어요.'],['song-close','track5','broadcast']);
guide('song-close','song-close','신청곡 마감',['놀이 → 신청곡에서 현재 접수 상태를 확인해요.','접수 중이라면 마감하고 새 신청을 받지 않는 상태인지 확인해요.'],['songs','track5']);
guide('track5','track5','다음 곡으로 넘기기',['신청곡 대기열에서 지금 곡과 다음 곡을 확인해요.','넘기려면 재생 영역에서 다음 곡 버튼을 직접 눌러요.'],['songs','song-close']);
guide('roulette-setup','roulette-setup','룰렛 설정',['놀이에서 룰렛을 찾아 열어요.','‘룰렛 설정’에서 바꿀 룰렛과 항목을 선택해요.','항목별 보상과 확률, 참여 조건을 확인하고 저장해요.'],['roulette-items','roulette-chat','roulette-tickets','roulette-bank-spin']);
topics.get('quota').row=rows.get('spoon-link');
topics.get('menu-requests').row=rows.get('menu-orders');

// 옛 화면의 경로만 현재 메뉴 표에 맞추고 명령어와 상세 조건은 원래 도움말에서 가져온다.
const paths=[
 ['자동화, 봇 매니저, 구독자','자동화, 매니저 권한 설정, 구독자'],['휴대폰 먼치킨을 더해요','휴대폰 먼치킨, 봇 매니저 지정과 매니저 함께 보기를 더해요'],
 ['콘텐츠 › 게임·이벤트 › 미니게임 탭','놀이 → 전체 놀이'],
 ['콘텐츠 › 게임·이벤트 › ','놀이 → 전체 놀이 → '],['콘텐츠 › ','놀이 → 전체 놀이 → '],
 ['인사·소리 › 감사·지정 인사 › 감사인사 탭','봇 → 반응'],['인사·소리 › 감사·지정 인사 › 지정 인사 탭','봇 → 반응 → 지정 인사'],
 ['인사·소리 › 효과음·TTS › ','봇 → 소리 → '],['인사·소리 › 단축 명령어','봇 → 명령어'],
 ['인사·소리 › 구독자 혜택','청취자 → 통장 → 구독자 혜택'],
 ['통장 · 메뉴판 › 메뉴판 편집 탭','통장 → 메뉴판'],['통장 · 메뉴판 › 통장 설정 탭','통장 → 통장 설정'],
 ['방송 중 › 방송 상황판 › 메뉴판 신청 탭','청취자 → 통장 → 메뉴판 → 기다리는 신청'],
 ['방송 상황판 › 위쪽 [후원 감사] 탭','청취자 → 통장 → 후원 감사'],
 ['방송 중 › 바로 버튼 판','봇 → 소리 → 바로 버튼 판'],
 ['[찾기] › 방송 중 › 방송 요약 리포트','기록 → 방송'],['[찾기] › 방송 중 › 방송 분위기','설정 → 봇 말투와 분위기 → 방송 분위기'],
 ['[찾기] › 방송 중 › 명령어 모음','봇 → 명령어'],['[찾기] › 설정 › 봇 말투','설정 → 봇 말투와 분위기 → 말투와 낱말'],
 ['[백업·설정 이사]','[백업과 옮기기]'],['[화면·밝기·움직임]','[화면과 소리]'],
 
 ['왼쪽 줄 [상황판]','왼쪽 줄 [홈]'],['오른쪽 위 ⋯ 메뉴 맨 위 [내 계정]','설정 → 내 계정과 이용권'],
 ['⋯ 메뉴 › 내 계정','설정 → 내 계정과 이용권'],['왼쪽 아래 [봇 연결]','설정의 [스푼 연결]'],
 // 화면에 없는 단추 이름을 실제 단추 이름으로(12/18 봇-화면 3 — tests/split/bot-guide.test.mjs 가 늘 확인)
 ['[키우기.com 복사]','[주소 복사]'],['[구니 등 다른 봇에서 명령어 옮기기]','[명령어 옮기기]'],
 ['[먼치킨 BOT·먼치킨 모바일 기록 하나로 잇기]','[PC와 휴대폰 기록 잇기]'],['[옮기기 파일 고르기]','[이사 파일 고르기]'],['[🗑 박제판 지우기]','[박제판 지우기]'],
 ['사용법 챗봇','사용법 물어보기'],['청취자 jl 번호','청취자 번호'],['청취자 jl-번호','청취자 번호'],['jl 번호','청취자 번호'],['jl-번호','청취자 번호'],['고유번호','청취자 번호'],['청취자 청취자 번호','청취자 번호']
];
guide('diagnosis','diagnosis','봇 반응 점검',['기록 → 방송 → 봇 반응 점검에서 동작하지 않은 시간과 이유를 확인해요.'],['bot-not-joining','greeting-late']);
guide('replay','replay','채팅·선물 다시보기',['기록 → 방송에서 방송 날짜를 고르고 채팅·선물 다시보기를 누르세요.','저장된 채팅과 선물 기록이 있는 방송에서 PLUS로 이용할 수 있어요.'],['report','moments']);
guide('compare','compare','같은 시간 비교',['기록 → 방송에서 기준 방송을 고른 뒤 같은 시간 비교를 누르세요.','PLUS에서 이전 방송과 같은 시간대의 기록을 비교해요.'],['report','replay']);
guide('moments','c:jump:history:3','후원 순간 저장',['기록 → 방송에서 저장할 후원 순간을 찾아요. 다시보기에서 장면을 고를 수 있어요.','첫 후원자의 이름을 남기려면 최초 박제판을 열어요.'],['replay','firstboard']);
guide('presets','c:jump:prefs:6','방송 설정 묶음',['설정 → 봇 말투와 분위기 → 방송 설정 묶음에서 자주 쓰는 설정을 한 번에 불러와요.','적용하기 전에 바뀔 항목을 확인하세요.'],['bot-tone','contents']);
guide('reactions-menu','edit','봇 반응 설정',['봇 → 반응에서 인사나 후원 감사처럼 바꿀 항목을 골라요.','문구를 적고 반응을 켜야 방송에서 동작해요.'],['entry-greeting','thanks-greeting']);
guide('people-menu','people-card','청취자 찾기',['청취자에서 닉네임이나 번호로 검색하고 이름을 눌러 카드를 열어요.','이름이 같으면 번호를 확인하세요.'],['record-link','people-card']);
guide('settings-phone','menu-phone','휴대폰과 단축키',['설정 → 휴대폰과 단축키에서 휴대폰 리모컨이나 PC 단축키를 골라요.'],['phone-remote','quick-deck']);
guide('settings-help','menu-help','도움과 업데이트',['설정 → 도움과 업데이트에서 첫 사용 안내와 업데이트 상태를 확인해요.'],['tutorial-help','update','report-file']);
guide('command-search','command-search','명령어 찾기',['봇 → 명령어에서 명령어나 기능 이름을 검색해요.','목록에서 명령어를 눌러 입력할 말과 사용 방법을 확인해요. 직접 만든 명령은 ‘내 명령어’에서 봐요.','메뉴를 찾을 때는 Ctrl+K를 눌러요.'],['hotkeys']);
guide('games-start','games-start','놀이 찾고 시작하기',['놀이 → 내 놀이에서 ‘전체 놀이에서 추가하기’를 누르고 이름으로 찾아요.','별은 즐겨찾기예요. 켜기 스위치와 구분해 주세요.','이름을 누르면 준비 방법이 나와요. 설정을 마친 뒤 시작 버튼이 있는 놀이는 방송 중에 시작해요.'],['roulette-setup','room-battle']);
guide('quick-deck','quick-deck','효과음판과 단축키',['봇 → 소리에서 F1~F8 칸을 선택하면 소리를 편집해요. 칸을 고르기만 하면 소리가 나지 않아요.','미리 듣기로 확인한 뒤 저장해요. 방송 중에는 해당 F키로 이 PC에서 재생해요.','소리를 지정한 키는 바로 버튼 대신 효과음을 재생해요.'],['settings-phone']);
guide('album','album','추억앨범',['왼쪽 메뉴의 추억앨범에서 내 앨범을 확인해요. 이용권과 남은 이용 기간을 확인해 주세요.','편지 주소에서 ‘편지 쓰기 주소 복사’를 눌러 공유해요. 방송 중에는 청취자가 !편지로 주소를 받을 수 있어요.','받은 편지는 무무스튜디오에서 확인해요. 방송이 끝나면 편지가 지워져요.'],['report']);
guide('backup-restore','backup-restore','백업과 복원',['설정 → 백업과 옮기기에서 연결 계정과 최근 백업 시각을 확인해요.','백업 · 복원을 눌러 현재 기록을 보관하거나 복원할 날짜를 골라요. 복원하기 전에 지금 기록도 따로 보관해 주세요.','다른 PC로 설정을 옮길 때는 내보내기 · 받기를 열어요.'],['import-other-bot','record-link']);
const menuNames={
 홈:'setup-checklist',첫방송준비:'setup-checklist',반응:'reactions-menu',봇반응:'reactions-menu',소리:'quick-deck',
 놀이:'games-start',청취자:'people-menu',방송:'report',기록:'report',박제:'moments',후원순간저장:'moments',
 봇반응점검:'diagnosis',봇반응진단:'diagnosis',채팅선물다시보기:'replay',다시보기:'replay',방송설정묶음:'presets',
 화면과소리:'screen-size',백업과옮기기:'backup-restore',휴대폰과단축키:'settings-phone',
 도움과업데이트:'settings-help',옛기록합치기:'record-link',사용법물어보기:'tutorial-help'
};
const normalize=s=>s.toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
const exact=new Map();
for(const [id,e] of topics){
 for(const text of [e.title,e.row?.[1],...e.ask||[]])if(text&&!exact.has(normalize(text)))exact.set(normalize(text),id);
}
export function match(text,prior=''){
 const q=normalize(text);
 if(!q)return {};
 const menu=q.replace(/(?:은|는|을|를)?(?:어디서|어디에|어디|어떻게|하는법|사용법|여는법)(?:하나요|해요|봐요|있어요|인가요|예요|이야)?$/,'');
 if(Object.hasOwn(menuNames,menu))return {id:menuNames[menu]};
 if(/^(영지전|방대항전|몬스터영토전)$/.test(q))return {id:'room-battle'};
 if(/오류.*(보고|접수|보내|문의|제보|신고)|버그|제보|진단파일|문제보고/.test(q))return {id:'report-file'};
 if(/(?:^|[^a-z])(?:(?:디스코드|디코|카카오톡|카톡|ai|외부).{0,6}(?:상담|챗봇|문의|물어|연결|질문)|ai에게|ai한테)|^(?:카톡|디코|카카오톡|디스코드|상담|챗봇)$/.test(q))return {id:'ai'};
 const grant=/지급|포인트|복권|룰렛권|통장스푼/.test(q)||['give-quick','bulk','grant-mistake','bank-balance-edit','manager-log'].includes(prior)&&/줬|실수|취소|잘못|회수|되돌/.test(q);
 if(grant&&/실수|잘못|엉뚱|중복|두번|다른사람한테줬|되돌|취소/.test(q))return {id:'grant-mistake'};
 if(/(멘트|문구|인사|공지|대본|방제|제목|환영사).*(써줘|써주|지어|작성해|추천|예시|만들어줘|다듬어)|아이디어(?!떻)|맞춤형|내상황에맞|컨설팅|추천해|추천좀|어울리|골라줘|쉽게풀어서|이해가안/.test(q))return {id:'ai'};
 if(exact.has(q))return {id:exact.get(q)};
 if(/^(처음|첫방송|시작하기|뭐부터|준비순서)|처음.*(쓰|깔|시작)|뭐부터/.test(q))return {id:'setup-checklist'};
 if(/(봇|먼치킨).*(안들어|안와|못들어|작동안|작동하지않|답이없|답을안|반응이없|대답을안|안들와)/.test(q))return {id:'bot-not-joining'};
 if(/마이크|송출|방송(을|은)?(어디서|어떻게)?(시작|켜|종료|끄)|방종|라콜/.test(q)&&!/인사|공지|예고|메시지|봇이/.test(q))return {id:'broadcast'};
 if(/매니저|봇매(?!일)|매니져/.test(q)||/manager/.test(prior)&&/^(그럼|그러면|그건|그|다시)?(빼|해제|삭제|권한|지정|한도|목록|스푼|봇|고정|누가|어떻게풀)/.test(q)){
  if(/차이|다른|뭐가달|비교/.test(q))return {id:'managers'};
  if(/고정|스푼|봇을매니|봇계정/.test(q)||prior==='fixed-manager'&&!/봇매니저/.test(q))return {id:'fixed-manager'};
  if(/빼|해제|제거|삭제|그만|내리|취소|풀어/.test(q))return {id:'manager-remove'};
  if(/초대|링크|함께/.test(q))return {id:'manager-invite'};
  if(/기록|내역|누가줬/.test(q))return {id:'manager-log'};
  if(/명령|권한|한도|목록|맡길|못주/.test(q))return {id:'manager-commands'};
  return {id:/봇|지정|추가|등록|설정|사람/.test(q)?'bot-manager-appoint':'managers'};
 }
 if(grant&&/지급|주고|주려|주는|선물|줄래|줘/.test(q)&&!/보상|자동|출석|스티커|명령어/.test(q))return {id:/여러|여럿|한꺼번/.test(q)?'bulk':/통장/.test(q)?'bank-balance-edit':'give-quick'};
 if(/명령어/.test(q)&&/추가|만들|등록|새로/.test(q))return {id:'hotkeys'};
 if(/(?:^|[^스])킵|(룰렛|당첨).{0,10}(보관|나중에)|보관.{0,4}룰렛|^(청취자)?보관함/.test(q)&&!/배경|사진|채팅|러시안|핀볼|앨범|편지/.test(q))return {id:/수정|고치|빼|삭제|지우|지워|회수|추가|넣어|지급/.test(q)?'roulette-box-admin':'roulette-keep'};
 if(/룰렛/.test(q)&&/만들|만드/.test(q)&&!/러시안|핀볼|명령/.test(q))return {id:'roulette-setup'};
 if(/신청곡|다음곡/.test(q)&&!/보상|포인트|명령어변경/.test(q))return {id:/다음곡|넘기/.test(q)?'track5':/마감|접수중지/.test(q)?'song-close':'songs'};
 if(/예약메시지|시각정해|종료예고|정해진시간에/.test(q))return {id:'schedule'};
 if(/반복|분마다|초마다|분간격|초간격/.test(q)||prior==='repeat-message'&&/^(그럼|그걸|다시)?\d+(분|초)/.test(q))return {id:/나눠|두개|분리/.test(q)?'repeat-split':'repeat-message'};
 if(/입장인사|들어올때|재입장|환영인사/.test(q)||['entry-greeting','entry-off','greeting-cooldown'].includes(prior)&&/^(그럼|그걸|다시)?(끄|꺼|안나|이름|닉네임|문구|간격|켜|\d+초)/.test(q)){
  if(/간격|재입장|쉬는시간|\d+초/.test(q))return {id:'greeting-cooldown'};
  if(/끄|꺼|안나오게|중지/.test(q))return {id:'entry-off'};
  return {id:/안나|늦|안해/.test(q)?'greeting-late':'entry-greeting'};
 }
 // 배경 보관함·보관한 채팅은 룰렛 보관함이 아니다. '보관' 낱말만 보고 룰렛 안내를 내지 않는다.
 const notRoulette=/배경|사진|채팅/.test(q)&&/보관/.test(q)&&!/룰렛|당첨|(?:^|[^스])킵/.test(q);
 const fits=id=>!notRoulette||!/^roulette-(keep|box)/.test(id);
 const plan=helpPlan(text,[...topics.values()].filter(e=>fits(e.id)),[]);
 if(plan.kind==='answer')return {id:plan.top.entry.id};
 const candidates=plan.hits?.map(h=>h.entry.id)||[];
 if(!candidates.length&&q.length>=2){
  const {rows}=finder.lookup(text,finder.entries);
  for(const [id] of rows)if(topics.has(id)&&fits(id)&&candidates.length<3)candidates.push(id);
 }
 return {candidates};
}

export function steps(entry,text){
 const lines=entry.lines.map(l=>paths.reduce((line,[before,after])=>line.replaceAll(before,after),botWords(l,true)));
 const duration=text.match(/(?:(\d+)\s*분)?\s*(\d+)\s*초/)||text.match(/(\d+)\s*분/);
 if(duration&&['repeat-message','greeting-cooldown'].includes(entry.id)){
  const min=Number(duration[1]||0),sec=Number(duration[2]||0);
  if(min*60+sec<=86400&&sec<60&&min+sec>0)lines.push(entry.id==='repeat-message'?'반복 간격에 '+min+'분 '+sec+'초를 입력해요.':'재입장 인사 간격에 '+(min*60+sec)+'초를 입력해요.');
 }
 return lines;
}
