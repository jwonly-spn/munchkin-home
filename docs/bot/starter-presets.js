// 시작 고르기 묶음(2026-12-12 대격변 묶음 4 "3분 첫 설정" — first-setup.js 가 쓴다).
// 묶음 5 "시작 세트(처음 DJ·노래 DJ·토크 DJ)"가 이 파일에 더해 쓴다(같은 고르기를 두 곳에서 따로 만들지 않게).
// 바꾸는 것은 모두 이미 있는 설정 칸뿐: 상황판 장면(board-scenes.js 처음 장면 id) · 신청곡 켜기(songSettings.enabled) ·
//  통장 켜기(modules/bank config.enabled) · 입장 인사 글(autoSettings.join). 청취자 정보는 없다.

import {josa} from './josa.js';

// 1. 어떤 방송을 주로 하나요 — scene = 상황판 처음 장면 id(board-scenes.js SCENE_PRESETS) · songs = 신청곡을 켤까
export const STARTER_KINDS=Object.freeze([
 {key:'talk',label:'토크',sub:'수다·일상·고민 상담',scene:'talk',sceneName:'토크',screenName:'토크 방송용',songs:false,recommended:true},
 {key:'song',label:'노래·플리',sub:'노래 부르기·신청곡 틀기',scene:'playlist',sceneName:'플리방',screenName:'노래 방송용(플리방)',songs:true},
 {key:'game',label:'게임·이벤트',sub:'퀴즈·룰렛·뽑기',scene:'game',sceneName:'게임 방송',screenName:'게임 방송용',songs:false},
]);
// 2. 통장 — 청취자가 후원한 스푼을 통장에 모아 룰렛·메뉴판에 써요(새로 설치하면 처음부터 켜져 있다 — setup.mjs)
export const STARTER_BANK=Object.freeze([
 {key:'on',label:'쓸래요',sub:'후원한 만큼 청취자 통장 잔액이 쌓여 룰렛·메뉴판에 써요',recommended:true},
 {key:'off',label:'안 쓸래요',sub:'나중에 통장 화면에서 켤 수 있어요'},
]);
// 3. 들어온 사람 인사 — text 는 입장 인사 한 줄({nickname} = 들어온 사람 닉네임). keep = 지금 인사 그대로(이미 인사가 있을 때 맨 앞)
export const STARTER_GREET=Object.freeze([
 {key:'short',label:'짧게',text:'{nickname}님 어서 오세요!',recommended:true},
 {key:'warm',label:'다정하게',text:'{nickname}님 어서 오세요! 편하게 듣다 가세요 😊'},
 {key:'none',label:'안 할래요',text:''},
]);
export const GREET_KEEP=Object.freeze({key:'keep',label:'지금 인사 그대로',text:null});
// 미리 보기 이름(지어낸 이름만)
export const PREVIEW_NAME='청취자A';
export const greetPreview=text=>String(text||'').replaceAll('{nickname}',PREVIEW_NAME);

// 고른 것 → 바꿀 일 목록(문서 없이 — 시험에서 그대로).
//  now = {scene:지금 상황판 장면 id, scenes:[있는 장면 id…], songsOn, bankOn, join:[지금 입장 인사 줄…]}
//  pick = {kind, bank, greet} → [{key, label, short, from, to}] (바뀌는 것만 · short = 끝 알림에 붙이는 짧은 이름 — 사용성 점검 12번)
export function plannedChanges(pick={},now={}){
 const out=[],kind=STARTER_KINDS.find(k=>k.key===pick.kind),scenes=Array.isArray(now.scenes)?now.scenes:[];
 // 장면 글(사용성 점검 19번 — '상황판 장면을 "플리방"(으)로' 대신 쉬운 말)
 if(kind&&scenes.includes(kind.scene)&&now.scene!==kind.scene)out.push({key:'scene',label:`방송 화면을 ${kind.screenName}${josa(kind.screenName,'으로','로')} 바꿔요`,short:`${kind.sceneName} 장면`,to:kind.scene,from:now.scene??null});
 if(kind?.songs&&now.songsOn!==true)out.push({key:'songs',label:'신청곡 켜기 (!신청곡 제목)',short:'신청곡 켜기',to:true,from:Boolean(now.songsOn)});
 if(pick.bank==='on'&&now.bankOn!==true)out.push({key:'bank',label:'통장 켜기',short:'통장 켜기',to:true,from:Boolean(now.bankOn)});
 if(pick.bank==='off'&&now.bankOn===true)out.push({key:'bank',label:'통장 끄기',short:'통장 끄기',to:false,from:true});
 const g=STARTER_GREET.find(x=>x.key===pick.greet);
 if(g){
  // 지금 인사 줄은 지우지 않고 꺼 두기만 한다(조건·효과음이 붙은 줄을 잃지 않게 — 묶음 4 검토). 입장 설정 화면에서 다시 켤 수 있다.
  const join=Array.isArray(now.join)?now.join:[],on=join.filter(r=>r&&r.enabled!==false),off=join.map(r=>({...r,enabled:false}));
  const keepNote=on.length?` (지금 인사 ${on.length}개는 지우지 않고 꺼 둬요)`:'';
  if(g.key==='none'){if(on.length)out.push({key:'greet',label:`입장 인사 끄기 (지금 인사 ${on.length}개는 지우지 않고 꺼 둬요)`,short:'입장 인사 끄기',to:off,from:join});}
  else if(!(on.length===1&&on[0]?.text===g.text))out.push({key:'greet',label:`입장 인사: "${greetPreview(g.text)}"${keepNote}`,short:'입장 인사',to:[{text:g.text},...off.filter(r=>r.text!==g.text)],from:join});
 }
 return out;
}

// ── 시작 세트(2026-12-12 대격변 묶음 5 — 기획서 "'처음 DJ', '노래 DJ', '토크 DJ' 기본 세트를 골라요") ──
// 3분 첫 설정의 고르기(pick: kind·bank·greet)를 그대로 쓰고, 세트마다 단축 명령어 예시와 반복 문구 하나를 더한다.
//  더하기만 한다: 같은 이름의 단축 명령어·같은 글의 반복 문구가 이미 있으면 건너뛴다(지금 설정을 지우거나 덮지 않는다).
//  단축 명령어 이름은 봇 기능 명령과 겹치지 않는 것만(시험이 명령어 목록과 견준다). 청취자 정보는 없다.
export const STARTER_SETS=Object.freeze([
 {key:'first',label:'처음 DJ',sub:'꼭 필요한 것만 켜고 가볍게 시작해요',recommended:true,
  pick:{kind:'talk',bank:'on',greet:'short'},
  hotkeys:[{trigger:'!공지',response:'오늘 방송 공지를 여기에 적어 주세요.',draft:true},{trigger:'!방송시간',response:'방송은 매주 ○요일 ○시에 해요.',draft:true}],
  repeat:[{text:'처음 오신 분은 편하게 인사 남겨 주세요 😊',delay:1200}]},
 {key:'song',label:'노래 DJ',sub:'신청곡을 켜고 노래방에 맞춰요',
  pick:{kind:'song',bank:'on',greet:'short'},
  hotkeys:[{trigger:'!신청방법',response:'노래 신청은 !신청곡 노래 제목 으로 해 주세요 🎵'},{trigger:'!플리',response:'오늘 플리는 여러분 신청곡으로 채워요.'}],
  repeat:[{text:'노래 신청은 !신청곡 노래 제목 으로 해 주세요 🎵',delay:900}]},
 {key:'talk',label:'토크 DJ',sub:'사연·수다 방송에 맞춰요',
  pick:{kind:'talk',bank:'on',greet:'warm'},
  hotkeys:[{trigger:'!사연',response:'사연은 채팅으로 편하게 남겨 주세요. 하나씩 읽어 드릴게요.'},{trigger:'!주제',response:'오늘의 주제를 여기에 적어 주세요.',draft:true}],
  repeat:[{text:'오늘 이야기에 대한 생각도 편하게 남겨 주세요 💬',delay:1200}]},
]);
const hkName=t=>String(t??'').trim().replace(/^!/,'');
// 세트 → 바뀌는 것 목록(3분 첫 설정의 목록 + 단축 명령어·반복 문구 더하기). now 는 readNow 값에 hotkeys·repeat 를 더한 것.
export function starterSetChanges(setKey,now={}){
 const set=STARTER_SETS.find(s=>s.key===setKey);if(!set)return[];
 const out=plannedChanges(set.pick,now);
 const have=new Set((Array.isArray(now.hotkeys)?now.hotkeys:[]).map(r=>hkName(r?.trigger)));
 const addHk=set.hotkeys.filter(h=>!have.has(hkName(h.trigger)));
 // 검토(2026-12-12): 고쳐 쓸 자리 글(draft — "여기에 적어 주세요"·○요일)은 꺼진 채로 넣는다(안 고친 안내문이 방송에 나가지 않게)
 const drafts=addHk.filter(h=>h.draft).map(h=>h.trigger);
 if(addHk.length)out.push({key:'hotkeys',short:'단축 명령어 더하기',label:`단축 명령어 ${addHk.map(h=>h.trigger).join(' · ')} 더하기`+(drafts.length?` (${drafts.join(' · ')}는 꺼진 채로 — 글을 고친 뒤 켜요)`:''),to:addHk.map(({draft,...h})=>({...h,perm:'all',cooldown:0,enabled:!draft,extraMsgs:[]}))});
 const texts=new Set((Array.isArray(now.repeat)?now.repeat:[]).map(r=>String(r?.text??'').trim()));
 const addRep=set.repeat.filter(r=>!texts.has(r.text));
 if(addRep.length)out.push({key:'repeat',short:'반복 문구 더하기',label:`반복 문구 "${addRep[0].text}" (${Math.round(addRep[0].delay/60)}분마다) 더하기`,to:addRep.map(r=>({...r,enabled:true,extraMsgs:[]}))});
 return out;
}
