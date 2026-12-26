import {installTtsTools,watchAudio,audioStateText,ttsCaptureText} from './tts-ui.js';
import {installGreetingPreview} from './greeting-preview.js';
import {badge} from './plan-ui.js';
import {managerNote,FOLLOW_BLOCKED_TEXT} from './manager-note.js';
// 차분한 화면 도구(2026-11-07): ⓘ·접는 칸. 노드 시험(vm)에서는 import 줄을 빼고 돌리므로 쓸 때마다 typeof 로 확인한다.
import {tipHtml,wireCalm} from './calm-ui.js';
export function prepareGreetingDraft(draft){
 const categories=['first','returning','specified','longAbsent','donor','subscriber'];
 draft.ruleGroups=Object.fromEntries(categories.map(category=>[category,(draft.greetingRules||[]).filter(r=>r.category===category)]));
 draft.ruleGroups.specified.push(...(draft.joinMsgs||[]).map(row=>({...row,category:'specified',text:row.text??row.response??''})));
 draft.joinMsgs=[];return draft;
}
import {activitySettings,activitySummary,lotteryGaugeDraft} from './activity-editor.js';
import {miscEditor} from './misc-editor.js';
// 문구 칸 미리 보기(2026-11-17 UI 검토 B11)
import {exampleLine,displayPhrase,storedPhrase} from './phrase-example.js';
const newBotEditor=()=>(globalThis.window?.junApp?.program??'bot')==='bot'&&!globalThis.MUNCHKIN_WEB;
const editorPhrase=value=>newBotEditor()?displayPhrase(value):value;
const editorStoredPhrase=(value,original)=>newBotEditor()?storedPhrase(value,original):value;
// 내 명령어 미리 보기(2026-12-12 대격변 묶음 5 — 단축 명령어 화면 아래 채팅 모양 칸)
import {hotkeyPreviewHtml,mountHotkeyImport,importResult} from './hotkey-preview.js';
// 문구 칸(textarea[data-setting]) 아래 예시 한 줄을 그리고, 고칠 때마다 고친다(같은 줄을 두 번 만들지 않는다)
export function paintExamples(root){
 if(typeof root?.querySelectorAll!=='function'||typeof document==='undefined')return;
 for(const t of root.querySelectorAll('textarea[data-setting]')){if(typeof t?.after!=='function')continue;let ex=t.nextElementSibling;if(!ex?.classList?.contains('st-example')){ex=document.createElement('small');ex.className='st-example';ex.setAttribute('aria-live','off');t.after(ex);}const line=exampleLine(editorStoredPhrase(t.value),{labels:VARIABLES});if(ex.textContent!==line)ex.textContent=line;}
 if(!root._stExample&&typeof root.addEventListener==='function'){root._stExample=true;root.addEventListener('input',e=>{const t=e.target;if(!t?.matches?.('textarea[data-setting]'))return;const ex=t.nextElementSibling;if(ex?.classList?.contains('st-example')){const line=exampleLine(editorStoredPhrase(t.value),{labels:VARIABLES});if(ex.textContent!==line)ex.textContent=line;}});}
}
// 그 칸의 묶음(.panel)에 있는 "넣을 수 있는 말" 칩 줄을 그 칸(과 예시 줄) 바로 아래로 옮긴다
export function chipsUnder(field){
 const vars=field?.closest?.('.panel')?.querySelector?.('.st-vars');if(!vars)return;
 const anchor=field.nextElementSibling?.classList?.contains('st-example')?field.nextElementSibling:field;
 if(anchor.nextElementSibling!==vars)anchor.after(vars);
}
// ── 화면 없이 도는 조각(노드 시험에서 바로 불러 쓴다) ──
// 문구에 넣을 수 있는 말(변수)의 이름표
export const VARIABLES={nickname:'닉네임',tag:'고유 번호',count:'개수',title:'칭호',planLevel:'플랜 단계',host_nickname:'DJ 닉네임',host_tag:'DJ 고유닉',rank:'이번 달 순위 한 줄',choice_rank:'초이스 순위',like_rank:'좋아요 순위',time_rank:'방송 시간 순위',message:'후원자 채팅',fundings:'펀딩 목록',month:'몇 월',index:'번호',current:'모인 스푼',goal:'목표 스푼',percent:'퍼센트',dday:'남은 날',user:'닉네임',result:'나온 숫자',min:'몇 분',content:'내용',date:'날짜'};
// 넣을 수 있는 말 단추의 풍선 글(2026-11-17 B11 — 예전 이름표 '고유닉(jl 번호는 채팅에 안 나가요 — 닉네임으로)'는 24자라 칩이 길었다 → 이름표는 짧게, 설명은 여기)
// 사용성 점검 13(2026-12-12 — "칩 '고유 번호·DJ 고유닉'도 뜻을 몰라요"): 무엇이 들어가는지 예시를 같이
export const VAR_TIPS={tag:'누르면 {tag} 가 들어가요. 채팅에는 jl 번호 대신 닉네임이 나가요. 예: 청취자A',host_tag:'누르면 {host_tag} 가 들어가요. DJ의 스푼 아이디로 바뀌어요. 예: @mukchi',host_nickname:'누르면 {host_nickname} 가 들어가요. DJ의 스푼 닉네임으로 바뀌어요. 예: 먼치'};
// 내 명령어 만들기 화면 칩 아래 예시 한 줄(채팅에 무엇이 나가는지)
export const HOTKEY_VAR_EXAMPLE='예: "{nickname}님 반가워요" → "청취자A님 반가워요" · {host_tag} → DJ 스푼 아이디(@mukchi)';
// 내 명령어 만들기 설명(두세 줄 — 예전엔 우선순위 규칙이 앞에 와서 어려웠다)
// 셋째 줄(소리)은 PC 에서만 — 화면에 data-pc-only 를 달아 먼치킨 모바일에선 그리지 않는다(web.css · 2026-12-12)
export const HOTKEY_HELP=Object.freeze(['청취자가 채팅에 !이름 을 치면 봇이 적어 둔 말로 답해요.','예: !공지 → "오늘은 노래 방송이에요"','소리를 붙이면 답할 때 이 PC에서 같이 틀어요.']);
// 봇 프로그램에서 고유닉을 적는 칸 옆 안내: 스푼 API 는 고유닉을 주지 않는다(이어지지 않은 청취자는 jl-번호).
// 봇은 지정 인사·대상 고유닉을 jl-번호 또는 기록 잇기로 이어진 예전 고유닉과 견준다(greeting-rules.mjs tagMatches).
export const OPEN_TAG_NOTE='봇은 청취자를 jl 번호로 알아봐요. 청취자 카드·방송 상황판·목록의 jl 번호를 누르면 복사돼요. 그대로 붙여 넣어 주세요(기록 잇기로 이어진 예전 고유닉도 알아봐요).';
// 봇 프로그램: jl-번호도, 기록 잇기로 이어진 예전 고유닉도 아닌 고유닉 칸 아래에 붙이는 작은 글(봇이 그 사람을 알아볼 수 없다)
export const OPEN_TAG_UNKNOWN='지금은 이 청취자를 알아볼 수 없어요. jl 번호(청취자 카드·목록에서 눌러 복사)로 적거나, 예전 기록이면 기록 잇기를 해 주세요.';
// linked = 기록 잇기로 이어진 예전 고유닉 Set(GET /api/bot/open-links/tags). 비었거나 jl-번호면 false.
export function openTagUnknown(value,linked){const t=String(value??'').trim().replace(/^@/,'').trim().toLowerCase();if(!t||/^jl-\d+$/.test(t))return false;return!(linked instanceof Set&&linked.has(t));}
// 봇 프로그램: 인사 소리가 나오는 곳(입장 설정·지정 인사의 소리 칸 위)
// 퇴장 인사 켜기·끄기(2026-12-12 지원 님 "퇴장인사 끄고 켜고 할 수 있게 · 끄면 봇 사용량 안 잡아 먹게 · 안내 표시 · 하루 5시간 이상 방송하는 사람은 꺼야 한다고 자세히"):
// 저장 칸 autoSettings.leaveOn(없으면 켜짐 — 예전 그대로). 끄면 적어 둔 퇴장 문구·지정 퇴장 인사는 그대로 두고 보내지만 않는다(automation.mjs leaveSwitchOn).
export const LEAVE_QUOTA_HINT='켜 두면 스푼 호출을 많이 써요. 하루 5시간 넘게 방송한다면 꺼 주세요.';
export const LEAVE_QUOTA_DETAIL=Object.freeze([
 '스푼에서 정한 봇 사용 한도는 DJ 한 명당 하루 2만 회예요.',
 '퇴장 인사를 켜면 나간 사람을 찾으려고 청취자 목록을 4초마다 받아요. 방송 1시간에 약 900회예요.',
 '그래서 하루 5시간 넘게 방송하면 이 한도에 닿을 수 있어요.',
 '한도에 닿으면 그날 밤 12시까지 봇이 채팅을 보내지 못해요.',
 '오늘 사용량이 75%를 넘으면 절약 모드가 저절로 켜져요. 퇴장 인사가 조금 늦어지고 봇 채팅을 묶어서 보내요. 방송 채팅에도 한 번 안내해요.',
 '절약 모드는 DJ님이 채팅에 !절약해제 를 입력하면 그 방송 동안 꺼져요. 다음 날이 되면 저절로 원래대로 돌아가요.',
 '꺼도 퇴장 인사만 쉬어요. 입장 인사와 다른 기능은 그대로예요. 적어 둔 퇴장 문구도 지워지지 않아요.',
 '켜 두면 청취자가 나간 뒤 5초 안쪽으로 인사해요.'
]);
export const GREETING_SOUND_NOTE='인사 소리는 이 PC 스피커로 나와요. 휴대폰 방송이면 PC 스피커 소리가 휴대폰 마이크로 들어가야 청취자에게 들려요. PC 방송이면 MUMU Studio에서 PC 소리를 켜 주세요.';
// 단축 명령어와 기능 명령이 같은 이름일 때 누가 먼저 답하는지(명령어 찾기 창 operations-ui.js 의 안내와 같은 두 문장). tools = 단축 명령어보다 먼저 답하는 방송 도구 이름
export const HOTKEY_ORDER_NOTE=tools=>`통장·룰렛 같은 기능 명령과 ${tools}는 단축 명령어보다 먼저 답해요. 신청곡·게임 같은 봇 기능 명령은 같은 이름의 단축 명령어가 먼저 답해요.`;
// 빈 목록에 넣어 줄 예시(고쳐 쓰라고 넣는 것)
export const EXAMPLES={
 'autoSettings.join':[{text:'{nickname}님 어서 오세요!'}],
 'autoSettings.leave':[{text:'{nickname}님 다음에 또 만나요!'}],
 'autoSettings.repeat':[{text:'방송이 마음에 들면 팔로우와 좋아요 부탁해요!',delay:600}],
 'thankSettings.like':[{text:'{nickname}님 좋아요 고마워요!'}],
 'thankSettings.gift':[{text:'{nickname}님 {count}스푼 후원 고마워요!'}],
 'thankSettings.heart':[{text:'{nickname}님 하트 {count}개 고마워요!'}],
 'ruleGroups.donor':[{text:'{nickname}님 {count}스푼 고마워요!'}],
 hotkeys:[{trigger:'!공지',response:'오늘 방송 공지를 여기에 적어 주세요.'},{trigger:'!방송시간',response:'방송은 매주 ○요일 ○시에 해요.'}]
};
// 새 줄의 기본값
export function rowDefaults(path){if(path.startsWith('ruleGroups.'))return{category:path.split('.')[1],text:'',tag:'',delay:0,enabled:true,volume:100,minSpoons:1,maxSpoons:100000000,planLevel:0};if(path.endsWith('.memos'))return{content:''};if(path.endsWith('.ddays'))return{date:'',content:''};if(path.endsWith('extraMsgs'))return{text:'',delay:1};if(path==='hotkeys')return{trigger:'',response:'',perm:'all',cooldown:0,enabled:true,extraMsgs:[]};if(path==='fundings')return{id:crypto.randomUUID(),title:'',current:0,goal:1000,endDate:'',enabled:true};if(path==='stickerSoundSettings')return{spoonAmount:10,matchMode:'gte',enabled:true,volume:100,audioData:'',fileName:''};if(['joinMsgs','leaveMsgs'].includes(path))return{tag:'',response:'',enabled:true,volume:100};return{text:'',tag:'',delay:path.endsWith('repeat')?600:0,enabled:true,volume:100};}
// 단축 명령어 이름: 띄어쓰기를 빼고 맨 앞에 ! 를 붙인다(봇은 !이름으로 찾는다).
export function hotkeyName(value){const s=String(value??'').replace(/\s+/g,'').replace(/(?!^)!/g,'');return s&&!s.startsWith('!')?'!'+s:s;}
// 받침에 맞는 조사: josa('먼치킨','을','를') → '먼치킨을'
export const josa=(word,a,b)=>{const s=String(word??''),c=s.charCodeAt(s.length-1);return s+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28===0?b:a);};
// 입장 알림을 받고 있는지 한 줄(봇 프로그램의 입장 설정·지정 인사). room = /api/open-room. 값이 없으면(예전 엔진) 안내만 한다.
// 매니저 안내는 manager-note.js 의 두 문장(2026-10-20 — 여섯 곳을 하나로, 스푼 v1.1.0: 방송 중에 지정해도 몇 초 안에 반영 — "다시 연결"을 말하지 않는다).
// 봇이 DJ 를 팔로우하지 못했으면(room.follow.state 'blocked' — 스푼 0211, DJ 가 봇을 차단했을 수 있다) 한 줄 더.
export function joinStatusText(room){
 if(!room||typeof room!=='object'||room.enabled===false)return null;
 if(room.joinSeen===true)return{tone:'ok',text:'입장 알림을 받고 있어요 ✓'};
 const note=managerNote(typeof room.botName==='string'?room.botName:'')+(room.follow?.state==='blocked'?' '+FOLLOW_BLOCKED_TEXT:'');
 if(room.joinSeenEver===true)return room.state==='live'&&room.joinSeen===false?{tone:'todo',text:'이번 방송에서는 아직 입장 알림이 오지 않았어요. '+note}:{tone:'ok',text:'지난 방송에서 입장 알림을 받았어요 ✓'};
 return{tone:room.joinSeenEver===false?'todo':'info',text:note};
}
const blank=v=>typeof v!=='string'||!v.trim();
const tagOk=v=>{const t=String(v??'').replace(/^@/,'').trim();return Boolean(t)&&t.length<=150&&!/[\s\x00-\x1f]/.test(t);};
const commandOk=(v,phrase=false)=>typeof v==='string'&&v.length<=100&&(phrase?/^!?[^\s!]+(?:\s+[^\s!]+)*$/:/^!?[^\s!]+$/).test(v);
const numberOr=(row,key,fallback)=>{if(row&&(row[key]===null||row[key]===''||typeof row[key]==='number'&&!Number.isFinite(row[key])))row[key]=fallback;};
const within=(row,key,min,max)=>row[key]===undefined||Number.isSafeInteger(row[key])&&row[key]>=min&&row[key]<=max;
// 저장하기 전에 화면에서 먼저 본다(서버의 검사와 같은 기준):
//  · 새로 더하고 아무것도 적지 않은 줄은 버린다(fresh(row) 가 true 인 줄만. 전부터 있던 줄은 건드리지 않는다)
//  · 비워 둔 숫자 칸은 기본값으로 채운다
//  · 처음 만나는 잘못된 줄·칸을 알려 준다 → {dropped, error: null | {path, tab, message}}
export function reviewDraft(key,draft,{fresh=()=>false,base={}}={}){
 let dropped=0,filled=0;const num=(row,key,fallback)=>{const before=row?.[key];numberOr(row,key,fallback);if(row&&row[key]!==before)filled++;},at=path=>path.split('.').reduce((a,b)=>a?.[b],draft);
 const prune=(path,empty)=>{const rows=at(path);if(!Array.isArray(rows))return[];for(let i=rows.length-1;i>=0;i--)if(fresh(rows[i])&&empty(rows[i])){rows.splice(i,1);dropped++;}return rows;};
 const fill=(path,rows)=>{const d=rowDefaults(path);for(const row of rows)for(const [k,v]of Object.entries(d))if(typeof v==='number'&&!(k==='maxSpoons'&&row[k]===null))num(row,k,v);};
 const fail=(path,message,tab=null)=>({dropped,filled,error:{path,message,tab}});
 const messageEmpty=r=>blank(r.text)&&blank(r.response)&&!r.audioData&&blank(r.tag)&&!(r.extraMsgs||[]).some(x=>!blank(x?.text));
 const messages=(path,label,tab,{repeat=false,needTag=false,body='text'}={})=>{
  const rows=prune(path,messageEmpty);fill(path,rows);const seen=new Map();
  for(const [i,row]of rows.entries()){const n=i+1;
   if(needTag&&blank(row.tag))return fail(`${path}.${i}.tag`,`${n}번째 ${label}의 대상(jl 번호)이 비어 있어요`,tab);
   if(!blank(row.tag)&&!tagOk(row.tag))return fail(`${path}.${i}.tag`,`${n}번째 ${label}의 대상(jl 번호)에는 띄어쓰기를 넣을 수 없어요`,tab);
   if(needTag==='unique'){const t=String(row.tag).replace(/^@/,'').trim().toLowerCase();if(seen.has(t))return fail(`${path}.${i}.tag`,`${seen.get(t)}번째와 ${n}번째 ${label}의 대상이 같아요: ${t}`,tab);seen.set(t,n);}
   if(!within(row,'delay',repeat?5:0,86400))return fail(`${path}.${i}.delay`,repeat?`${n}번째 ${label}의 간격은 5초에서 86400초 사이로 적어 주세요`:`${n}번째 ${label}의 지연은 0초에서 86400초 사이로 적어 주세요`,tab);
   if(!within(row,'volume',0,100))return fail(`${path}.${i}.volume`,`${n}번째 ${label}의 음량은 1에서 100 사이로 적어 주세요`,tab);
   if(typeof row[body]==='string'&&row[body].length>10000)return fail(`${path}.${i}.${body}`,`${n}번째 ${label}이 너무 길어요`,tab);
   // 반복 문구 나눠 올리기(2026-11-12): 이어서 올릴 채팅 — 새로 더하고 비워 둔 줄은 버리고, 첫 채팅이 비어 있으면 알려 준다(봇은 첫 채팅이 빈 문구를 보내지 않는다)
   if(repeat&&Array.isArray(row.extraMsgs)){const extras=prune(`${path}.${i}.extraMsgs`,r=>blank(r.text));fill(`${path}.${i}.extraMsgs`,extras);
    if(extras.some(x=>!blank(x.text))&&blank(row.text))return fail(`${path}.${i}.text`,`${n}번째 ${label}의 첫 채팅이 비어 있어요`,tab);
    for(const [j,x]of extras.entries())if(!within(x,'delay',0,86400))return fail(`${path}.${i}.extraMsgs.${j}.delay`,`${n}번째 ${label}의 이어서 올릴 채팅 ${j+1}번 기다리는 시간은 0초에서 86400초 사이로 적어 주세요`,tab);}
  }
  return null;
 };
 const commands=(group,keys,phrase,label)=>{
  const seen=new Map(),cfg=draft[group]||{};
  for(const k of keys){const v=cfg[k];if(v===undefined||v==='')continue;
   if(!commandOk(v,phrase))return fail(`${group}.${k}`,phrase?'명령어를 확인해 주세요: '+v:'명령어에는 띄어쓰기를 넣을 수 없어요: '+v,label(k));
   if(seen.has(v))return fail(`${group}.${k}`,`같은 명령어가 두 번 있어요: ${v}`,label(k));seen.set(v,k);}
  return null;
 };
 if(key==='entry'){
  for(const [k,label]of [['join','입장 인사'],['leave','퇴장 인사'],['repeat','반복 문구']]){const bad=messages('autoSettings.'+k,label,k,{repeat:k==='repeat'});if(bad)return bad;}
  num(draft.autoSettings,'joinSoundCooldownSec',0);
 }
 if(key==='thanks')for(const [k,label]of [['like','좋아요 인사'],['gift','후원 인사'],['heart','하트 인사'],['plan','플랜 인사'],['follow','팔로우 인사']]){
  const bad=messages('thankSettings.'+k,label,k);if(bad)return bad;
  for(const [i,row]of (at('thankSettings.'+k)||[]).entries()){num(row,'planLevel',0);if(!within(row,'planLevel',0,3))return fail(`thankSettings.${k}.${i}.planLevel`,`${i+1}번째 ${label}의 플랜 단계를 다시 골라 주세요`,k);}
 }
 if(key==='greetings'){
  for(const [k,label]of [['specified','지정 인사'],['donor','후원 인사'],['subscriber','플랜 인사']]){
   const path='ruleGroups.'+k,bad=messages(path,label,k,{needTag:k==='specified'});if(bad)return bad;
   for(const [i,row]of (at(path)||[]).entries()){
    if(!within(row,'minSpoons',1,100000000))return fail(`${path}.${i}.minSpoons`,`${i+1}번째 ${label}의 최소 스푼은 1 이상으로 적어 주세요`,k);
    if(row.maxSpoons!=null&&!within(row,'maxSpoons',1,100000000))return fail(`${path}.${i}.maxSpoons`,`${i+1}번째 ${label}의 최대 스푼은 1 이상으로 적어 주세요`,k);
    if(row.maxSpoons!=null&&row.maxSpoons<(row.minSpoons??1))return fail(`${path}.${i}.maxSpoons`,`${i+1}번째 ${label}의 최대 스푼이 최소 스푼보다 작아요`,k);
    if(!within(row,'planLevel',0,3))return fail(`${path}.${i}.planLevel`,`${i+1}번째 ${label}의 플랜 단계를 다시 골라 주세요`,k);
   }
  }
  const bad=messages('leaveMsgs','지정 퇴장 인사','leaveMsgs',{needTag:'unique',body:'response'});if(bad)return bad;
  num(draft.autoSettings,'greetingSoundCooldownSec',0);num(draft.autoSettings,'reentryCooldownSec',60);
 }
 if(key==='hotkeys'){
  const rows=prune('hotkeys',r=>blank(r.trigger)&&blank(r.response)&&!(r.extraMsgs||[]).some(x=>!blank(x?.text)));fill('hotkeys',rows);const seen=new Map();
  for(const [i,row]of rows.entries()){const n=i+1,path='hotkeys.'+i;
   if(blank(row.trigger))return fail(path+'.trigger',`${n}번째 명령어 이름이 비어 있어요`);
   if(!commandOk(row.trigger))return fail(path+'.trigger',row.trigger.length>100?`${n}번째 명령어 이름이 너무 길어요`:`${n}번째 명령어 이름에는 띄어쓰기나 !를 넣을 수 없어요`);
   const name=row.trigger.replace(/^!/,'');if(seen.has(name))return fail(path+'.trigger',`${seen.get(name)}번째와 ${n}번째 명령어 이름이 같아요: !${name}`);seen.set(name,n);
   if(!within(row,'cooldown',0,86400))return fail(path+'.cooldown',`${n}번째 명령어의 쉬는 시간은 0초에서 86400초 사이로 적어 주세요`);
   if(Array.isArray(row.extraMsgs)){const extras=prune(path+'.extraMsgs',r=>blank(r.text));fill(path+'.extraMsgs',extras);for(const [j,x]of extras.entries())if(!within(x,'delay',0,86400))return fail(`${path}.extraMsgs.${j}.delay`,`${n}번째 명령어의 추가 문구 ${j+1}번 지연은 0초에서 86400초 사이로 적어 주세요`);}
  }
 }
 if(key==='funding'){
  const rows=prune('fundings',r=>blank(r.title)&&blank(r.name)&&!Number(r.current));
  for(const [i,row]of rows.entries()){const n=i+1;num(row,'goal',1000);num(row,'current',0);
   if(blank(row.title)&&blank(row.name))return fail(`fundings.${i}.title`,`${n}번째 펀딩 제목이 비어 있어요`);
   if(!within(row,'goal',1,1e9))return fail(`fundings.${i}.goal`,`${n}번째 펀딩의 목표 스푼은 1 이상으로 적어 주세요`);
   if(!within(row,'current',0,1e9))return fail(`fundings.${i}.current`,`${n}번째 펀딩의 지금 스푼은 0 이상으로 적어 주세요`);}
  const o=draft.fundingOptions||{};num(o,'noticeCooldownSec',30);if(o.customCmd==='')o.customCmd='!펀딩';
  if(o.customCmd!==undefined&&!commandOk(o.customCmd))return fail('fundingOptions.customCmd','펀딩 명령어에는 띄어쓰기를 넣을 수 없어요');
 }
 if(key==='sound'){
  const rows=prune('stickerSoundSettings',r=>!r.audioData);fill('stickerSoundSettings',rows);
  for(const [i,row]of rows.entries()){
   if(!within(row,'spoonAmount',1,1e9))return fail(`stickerSoundSettings.${i}.spoonAmount`,`${i+1}번째 효과음의 기준 스푼은 1 이상으로 적어 주세요`,'fx');
   if(!within(row,'volume',0,100))return fail(`stickerSoundSettings.${i}.volume`,`${i+1}번째 효과음의 음량은 1에서 100 사이로 적어 주세요`,'fx');}
  const t=draft.donationTtsSettings||{};for(const [k,v]of [['minSpoons',10],['volume',80],['rate',0],['chatWaitSec',30]])num(t,k,v);
 }
 if(key==='activitySettings'){
  const a=draft.actSettings||{};for(const [k,v]of Object.entries(base.actSettings||{}))if(typeof v==='number')num(a,k,v);
  const bad=commands('actSettings',Object.keys(a).filter(k=>k.startsWith('cmd')),true,()=>null);if(bad)return bad;
 }
 if(key==='misc'){
  const m=draft.miscSettings||{};for(const [k,v]of Object.entries(base.miscSettings||{}))if(typeof v==='number')num(m,k,v);
  if(draft.timerSound)num(draft.timerSound,'volume',base.miscSettings?.timerAlarmVolume??10);
  const tabOf=k=>k.startsWith('memo')?'memo':k.replace(/Cmd$/,''),bad=commands('miscSettings',Object.keys(m).filter(k=>k.endsWith('Cmd')),false,tabOf);if(bad)return bad;
  const days=prune('miscSettings.ddays',r=>blank(r.date)&&blank(r.content));for(const [i,row]of days.entries())if(blank(row.date))return fail(`miscSettings.ddays.${i}.date`,`${i+1}번째 디데이의 날짜가 비어 있어요`,'dday');
  prune('miscSettings.memos',r=>blank(r.content));
 }
 return{dropped,filled,error:null};
}
const ensureCss=()=>{if(typeof document==='undefined'||!document.head||document.querySelector?.('link[data-st-css]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/e31317783c19/settings.css';link.dataset.stCss='1';document.head.append(link);};
const botProgram=()=>globalThis.junApp?.program==='bot'||typeof document!=='undefined'&&document.body?.dataset?.program==='bot';
const GROUP_NAMES={autoSettings:'입장·퇴장·반복 문구',thankSettings:'감사 인사',hotkeys:'단축 명령어',joinMsgs:'지정 인사',leaveMsgs:'지정 퇴장 인사',greetingRules:'조건별 인사',fundings:'펀딩',fundingOptions:'펀딩 안내',stickerSoundSettings:'후원 효과음',donationTtsSettings:'후원 읽어 주기',actSettings:'애청지수',miscSettings:'기타 기능'};
// Compact editors operate on a private draft. Extra legacy fields and sound
// data remain in that draft when only a visible column is changed.
// hostRanks:false(심사용) — 스푼 웹 순위 변수({rank} 등)와 그 안내를 보여 주지 않는다.
// openOnly:true(봇이 스푼 API 봇으로만 일하는 판) — 알림이 없어 작동하지 않는 플랜 가입·팔로우 감사 탭, 플랜 단계별 인사 탭을 보여 주지 않는다(저장된 문구는 그대로 둔다).
export async function readReactionSettings(api){
 const response=await api('settings');
 return {response,draft:structuredClone(response.settings)};
}
export function saveReactionSettings(api,{revision,groupRevisions},draft,groups){
 return api('settings',{revision,groupRevisions,changes:Object.fromEntries(groups.map(g=>[g,draft[g]]))});
}

export async function renderCoreEditor({key,records,plan=()=>null,preview,root,api,escape,head,saveBar,changed,toast,onSaved,isCurrent=()=>true,onBack,hostRanks=true,openOnly=false}){
 const imported=new Set();
 let skipped={limited:0,invalid:0,other:0};
 function savedMessage(){
  if(!imported.size)return '';
  const n=draft.hotkeys.filter(row=>imported.has(row)).length;
  const text=importResult(n,skipped.limited,skipped.invalid,skipped.other);
  imported.clear();skipped={limited:0,invalid:0,other:0};
  return n?text+'\n권한·소리는 다시 확인해 주세요.':'';
 }
 const {response,draft}=await readReactionSettings(api);let edited=false;const touch=()=>{edited=true;changed();};let groupRevisions=response.groupRevisions,revision=response.revision,tab=key==='thanks'?'gift':key==='entry'?'join':key==='misc'?'dice':key==='greetings'?'specified':key==='sound'?'fx':'joinMsgs',saving=false;
 if(!isCurrent())return;
 ensureCss();
 const bot=openOnly||botProgram(),idWord=bot?'jl 번호':'고유닉',idHolder=bot?'jl-3':'고유닉',idObj=bot?'jl 번호를':'고유닉을';
 const groups={activitySettings:['actSettings'],misc:['miscSettings'],entry:['autoSettings'],thanks:['thankSettings'],hotkeys:['hotkeys'],greetings:['joinMsgs','leaveMsgs','autoSettings','greetingRules'],funding:['fundings','fundingOptions'],sound:['stickerSoundSettings','donationTtsSettings']};
 const titles={activitySettings:'애청지수 설정',misc:'기타 기능',entry:'입장 설정',thanks:'감사인사',hotkeys:'내 명령어 만들기',greetings:'지정 인사',funding:'펀딩 관리',sound:'효과음·TTS'};
 const listGroup=['hotkeys','joinMsgs','leaveMsgs','fundings','stickerSoundSettings','greetingRules'];for(const group of groups[key])draft[group]??=listGroup.includes(group)?[]:{};
 if(key==='activitySettings'){draft.actSettings=lotteryGaugeDraft({...response.defaults.actSettings,...draft.actSettings,lpRules:draft.actSettings.lpRules});draft.activityGrantTags=(draft.actSettings.grantTags||[]).join('\n');}
 if(key==='misc'){draft.miscSettings={...response.defaults.miscSettings,...draft.miscSettings};const c=draft.miscSettings;draft.timerSound={audioData:c.timerAlarmAudioData||'',fileName:c.timerAlarmFileName||'',volume:c.timerAlarmVolume};c.memos=(c.memos||[]).map(r=>typeof r==='string'?{content:r}:{...r,content:r.content??r.text??''});}
 if(key==='entry'||key==='greetings'){draft.autoSettings.joinSoundCooldownSec??=0;draft.autoSettings.greetingSoundCooldownSec??=0;draft.autoSettings.reentryCooldownSec??=60;}
 // 처음·재방문·오랜만 인사(방문 기록으로 고르던 것)는 2026-10-08 뺐다(스푼 다섯 번째 답변). 저장된 줄은 그대로 두지만 화면에 보이지 않고 나가지도 않는다.
 const categories={specified:idWord+' 지정',donor:'후원 수량별',subscriber:'플랜 단계별'},VISIT_RULES=['first','returning','longAbsent'];
 if(key==='greetings')prepareGreetingDraft(draft);
 if(key==='thanks')draft.thankSettings={like:draft.autoSettings?.like||[],gift:draft.autoSettings?.gift||[],heart:draft.autoSettings?.like||[],plan:[],follow:[],...draft.thankSettings};
 // 팔로우 감사(2026-10-22): 스푼 API 봇도 방송 중 새 팔로우를 받는다(권한 events.follow — 방송마다 사람마다 첫 팔로우, 먼치킨이 매니저일 때) → openOnly 에서도 보인다. 플랜 가입은 여전히 없다.
 const thankTabs={like:'좋아요',gift:'스푼 후원',heart:'하트지원',...(openOnly?{follow:'팔로우'}:{plan:'플랜 가입',follow:'팔로우'})};
 if(key==='sound')draft.donationTtsSettings={enabled:false,minSpoons:10,volume:80,rate:0,text:'{nickname}님, {count}스푼 후원 감사합니다.',readChat:true,chatWaitSec:30,chatText:'{message}',provider:'windows',voice:'ko-KR-SunHiNeural',stVoice:'F2',...draft.donationTtsSettings};
 const get=path=>path.split('.').reduce((a,b)=>a?.[b],draft);
 const set=(path,value)=>{const parts=path.split('.'),last=parts.pop();let target=draft;for(const part of parts)target=target[part]??={};target[last]=value;};
 // 줄마다 붙는 이름표(줄을 옮기거나 지워도 그 줄을 다시 찾는다) · 이번에 새로 더한 줄 · 펼쳐 둔 칸
 const ids=new WeakMap(),fresh=new WeakSet(),openFolds=new Set();let serial=0,flash=null,lastAudio=null,tools=null,audioWatch=null,roomAsk=null;
 const uid=row=>{if(!row||typeof row!=='object')return'';if(!ids.has(row))ids.set(row,'r'+(++serial));return ids.get(row);};
 // 효과음·TTS › 목소리: 지금 고른 목소리의 접는 칸(고급 목소리·Azure)만 처음에 펼쳐 둔다
 if(key==='sound'){const pv=draft.donationTtsSettings?.provider;if(pv==='supertonic')openFolds.add('tts-st');if(pv==='azure')openFolds.add('tts-az');}
 const fold=name=>`data-fold="${escape(name)}"${openFolds.has(name)?' open':''}`;
 const count=n=>`<span class="st-count">${Number(n)||0}</span>`;
 const ranks=hostRanks?['rank','choice_rank','like_rank','time_rank']:[];
 const attrs=(path,label)=>`data-setting="${escape(path)}" aria-label="${escape(label)}"`;
 function input(path,label,{type='text',min=0,max,placeholder=''}={}){const value=get(path);return `<input ${attrs(path,label)} type="${type}" ${type==='checkbox'?(value!==false?'checked':''):`value="${escape(value??'')}"`} ${type==='number'?`min="${min}" ${max!==undefined?`max="${max}"`:''} step="1"`:''} placeholder="${escape(placeholder)}" autocomplete="off">`;}
 function text(path,label,placeholder='',rows=2){return `<textarea ${attrs(path,label)} rows="${rows}" placeholder="${escape(editorPhrase(placeholder))}">${escape(editorPhrase(get(path)))}</textarea>`;}
 function select(path,label,options,fallback){return `<select ${attrs(path,label)}>${options.map(([v,l])=>`<option value="${v}" ${String(get(path)??fallback)===String(v)?'selected':''}>${l}</option>`).join('')}</select>`;}
 // className 'st-wide': 채팅에 나가는 문구 칸처럼 한 줄 전체를 쓰는 칸(settings.css)
 function field(label,body,className=''){return `<label class="field${className?' '+className:''}"><span>${label}</span>${body}</label>`;}
 // 채팅에 나가는 문구 칸: 한 줄 전체 · 3줄 높이
 const wide=(label,path,aria)=>field(label,text(path,aria||label,'',3),'st-wide');
 let lastMessage=null,soundRetried=false,hkPick=0;
 // 단축 명령어 미리 보기 칸 다시 그리기(고칠 때마다 · 고른 줄이 바뀔 때)
 const paintHotkeyPreview=()=>{const box=root.querySelector?.('#hk-preview');if(box&&typeof hotkeyPreviewHtml==='function')box.innerHTML=hotkeyPreviewHtml(draft.hotkeys,hkPick);};
 // 문구에 넣을 말 단추: 넣을 칸을 누른 뒤 단추를 누르면 그 자리에 들어간다.
 function chips(keys,names={}){return `<div class="st-vars" role="group" aria-label="넣을 수 있는 말"><span>넣을 수 있는 말</span>${keys.map(k=>`<button type="button" data-insert-var="${k}" title="${escape(editorPhrase(VAR_TIPS[k]||'누르면 {'+k+'} 가 들어가요'))}">${escape(names[k]||VARIABLES[k]||k)}</button>`).join('')}</div>`;}
 // 소리 파일 칸: 파일명 · ▶ 듣기 · 바꾸기 · 빼기 · 음량(접지 않는다 — 파일을 고른 뒤에도 그대로 보인다)
 function audio(path,label,{always=false}={}){const row=get(path);row.volume??=100;const has=Boolean(row.audioData),name=row.fileName||'소리 파일';return `<div class="st-audio">${has?`<span class="st-audio-name" title="${escape(name)}">♪ ${escape(name)}</span><button type="button" data-preview="${escape(path)}">▶ 듣기</button>`:''}<label class="st-file"><input data-audio="${escape(path)}" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac" aria-label="${escape(label)} 소리 파일 ${has?'바꾸기':'넣기'}"><span>${has?'바꾸기':'+ 소리 넣기'}</span></label>${has?`<button type="button" data-clear-audio="${escape(path)}">빼기</button>`:''}${has||always?`<label class="st-vol"><span>음량</span>${input(path+'.volume',label+' 음량',{type:'number',min:row.volume===0?0:1,max:100})}</label>`:''}<audio data-player="${escape(path)}" preload="none"></audio></div>`;}
 // 목록: 넓은 창에서는 표, 좁은 창에서는 줄마다 두 줄 카드(settings.css 의 컨테이너 쿼리). headers 는 '이름' 또는 ['이름','key'|'main'|'use'|'chip'].
 function table(path,headers,cells,make,{extra=''}={}){
  const rows=get(path)||[],cols=headers.map(h=>Array.isArray(h)?h:[h,h==='사용'?'use':'chip']),example=!rows.length&&Object.hasOwn(EXAMPLES,path);
  return `${rows.length?`<div class="st-list"><div class="table-wrap core-table"><table><thead><tr><th>#</th>${cols.map(([h])=>`<th>${h}</th>`).join('')}<th>관리</th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-row="${uid(r)}" class="${r===flash?'st-new':''}${r?.enabled===false?' st-off':''}"><td class="ct-num">${i+1}</td>${cells(path+'.'+i,i).map((x,j)=>`<td class="ct-${cols[j]?.[1]||'chip'}" data-label="${escape(cols[j]?.[0]||'')}">${x}</td>`).join('')}<td class="row-actions"><button type="button" data-up="${path}" data-index="${i}" ${i===0?'disabled':''} aria-label="${i+1}번 위로" title="위로">↑</button><button type="button" data-down="${path}" data-index="${i}" ${i===rows.length-1?'disabled':''} aria-label="${i+1}번 아래로" title="아래로">↓</button><button type="button" data-delete="${path}" data-index="${i}" aria-label="${i+1}번 지우기">지우기</button></td></tr>`).join('')}</tbody></table></div></div>`:`<p class="empty st-empty">아직 없어요.${example?' 예시를 넣고 고쳐 써도 돼요.':''}</p>`}<div class="st-add"><button type="button" data-add="${path}" class="add-row">+ ${make}</button>${example?`<button type="button" data-example="${path}">예시 넣기</button>`:''}${extra}</div>`;
 }
 function giftFields(path,i){
  const n=(k,name)=>field(name,input(path+'.'+k,name+' '+(i+1),{type:'number',min:0,max:100000000,placeholder:'모두'}));
  return '<div class="gift-conditions">'+field('스티커',input(path+'.giftSticker','스티커 '+(i+1),{placeholder:'전체 또는 이름·코드'}).replace('<input ','<input list="gift-stickers" '))+n('giftQuantity','최소 수량')+n('giftCombo','최소 콤보')+n('giftSpoons','최소 스푼')+'</div>';
 }
 let giftBook;
 function messageSound(p,i){
  const label=`메시지 ${i+1}`;
  if(tab!=='join'||!newBotEditor())return audio(p,label);
  if(plan()?.plus===false)return '<button type="button" data-entry-sound aria-label="입장 효과음 잠김">🔒 '+badge()+'</button>';
  return badge()+audio(p,label);
 }
 const messageCells=(p,i)=>[text(p+'.text',`메시지 ${i+1}`,'봇이 채팅에 올릴 말'),input(p+'.tag',`이 사람에게만 ${i+1} (${idWord})`,{placeholder:'모든 청취자'}),input(p+'.delay',`몇 초 뒤에 ${i+1}`,{type:'number',min:tab==='repeat'?5:0,max:86400}),input(p+'.enabled',`사용 ${i+1}`,{type:'checkbox'}),messageSound(p,i)];
 // 2026-11-17 UI 검토 B11: '대상 jl 번호 (선택)'·'지연 (초)' 같은 낯선 말 대신 하는 일을 그대로(저장 칸은 그대로 tag·delay)
const messageHeads=[['메시지','main'],['이 사람에게만 (비우면 모두)','chip'],['몇 초 뒤에','chip'],'사용',['소리','chip']];
 function extras(p,i){return `<details ${fold('extra:'+uid(get(p)))}><summary>추가 문구 ${(get(p+'.extraMsgs')||[]).length}개</summary>${table(p+'.extraMsgs',[['문구','main'],['몇 초 뒤에','chip']],(q,j)=>[text(q+'.text',`명령어 ${i+1} 추가 문구 ${j+1}`,'이어서 올릴 말'),input(q+'.delay',`명령어 ${i+1} 추가 문구 ${j+1} 몇 초 뒤에`,{type:'number',max:86400})],'추가 문구')}</details>`;}
 // 반복 문구 나눠 올리기(2026-11-12 사용자 "채팅 두 번으로 나눠서 올라가게"): 메시지 칸 바로 아래 — 첫 채팅 뒤에 이어서 올릴 채팅(단축 명령어 추가 문구와 같은 extraMsgs)
 function repeatExtras(p,i){const n=(get(p+'.extraMsgs')||[]).length;return `<details class="st-split" ${fold('extra:'+uid(get(p)))}><summary>채팅 나눠 올리기${n?` · 이어서 ${n}개`:''}</summary>${table(p+'.extraMsgs',[['이어서 올릴 채팅','main'],['앞 채팅 뒤 (초)','chip']],(q,j)=>[text(q+'.text',`반복 문구 ${i+1} 이어서 올릴 채팅 ${j+1}`,`${j+2}번째 채팅으로 올릴 말`),input(q+'.delay',`반복 문구 ${i+1} 이어서 올릴 채팅 ${j+1} 기다리는 시간`,{type:'number',max:86400})],'다음 채팅')}</details>`;}
 // 봇 프로그램: 입장 알림을 받고 있는지 한 줄(입장 설정·지정 인사). 글은 그린 뒤에 채운다.
 const joinLine=()=>bot?'<p id="st-join" class="st-status" role="status" hidden></p>':'';
 // 인사 소리가 나오는 곳(입장 설정·지정 인사, 봇 프로그램): 2026-11-07 화면 정리 — 긴 글은 ⓘ 안에. 노드 시험(vm)에는 ⓘ 도구가 없어 예전처럼 글 그대로.
 const soundNote=()=>typeof tipHtml==='function'?'<p class="st-hint st-sound-hint">인사 소리가 나오는 곳 '+tipHtml(GREETING_SOUND_NOTE)+'</p>':'<p class="st-hint">'+escape(GREETING_SOUND_NOTE)+'</p>';
 // 퇴장 인사 켜기·끄기 칸(입장 설정 › 퇴장 · 지정 인사 › 지정 퇴장 — 같은 칸 autoSettings.leaveOn)
 const leaveSwitch=()=>{const on=get('autoSettings.leaveOn')!==false;return '<div class="st-leave-switch" data-on="'+(on?'1':'0')+'"><label class="st-leave-toggle">'+input('autoSettings.leaveOn','퇴장 인사 쓰기',{type:'checkbox'})+'<b>퇴장 인사 쓰기</b><span class="st-leave-state">'+(on?'켜짐':'꺼짐')+'</span></label><p class="st-leave-hint">'+(on?escape(LEAVE_QUOTA_HINT):'퇴장 인사를 쉬고 있어요. 나간 사람을 찾지 않아 스푼 호출을 아껴요.')+'</p><details class="st-leave-more" '+fold('leaveQuota')+'><summary>자세히</summary><ul>'+LEAVE_QUOTA_DETAIL.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul></details></div>';};
 function body(){
  if(key==='activitySettings')return activitySettings({input,text,field,fold});
  if(key==='misc')return miscEditor({draft,tab,input,text,select,field,table,audio,chips,bot});
  if(key==='entry'){
   draft.autoSettings[tab]??=[];
   return `<div class="tabs">${Object.entries({join:'입장',leave:'퇴장',repeat:'반복 문구'}).map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${v} ${count((draft.autoSettings[k]||[]).length)}</button>`).join('')}</div><section class="panel">${tab==='repeat'?'':joinLine()}${tab==='leave'?leaveSwitch():''}${tab==='repeat'?chips(['host_nickname','host_tag',...ranks]):chips(['nickname','tag','title'])}<p class="st-hint">${tab==='repeat'?'정한 간격마다 채팅에 올려요. 연결이 끊겼다 이어져도 밀린 문구를 한꺼번에 보내지 않아요. 채팅 두 개로 나눠 올리려면 메시지 아래 "채팅 나눠 올리기"를 눌러 다음 채팅을 적어요.':tab==='leave'?'청취자 목록에서 연달아 빠진 것이 확인되면 나가는 인사를 보내요. '+(bot?'봇은 5초 안쪽으로 보내요.':'스푼 API 봇은 5초 안쪽으로 보내요.'):'위에서부터 차례로 보내요. 지연은 앞 문구를 보낸 뒤 기다리는 시간(초)이에요.'} ${tab==='repeat'?(hostRanks?'DJ 이름과 월간 순위는 위의 변수 단추로 넣을 수 있어요.':'DJ 이름은 위의 변수 단추로 넣을 수 있어요.'):'칭호는 예전에 상점에서 산 칭호예요(없으면 빈칸).'}${bot&&tab!=='repeat'?' '+escape(OPEN_TAG_NOTE):''}</p>${bot&&tab!=='repeat'?soundNote():''}${(tab==='repeat'?table('autoSettings.'+tab,[['메시지','main'],['반복 간격 (초)','chip'],'사용'],(p,i)=>[text(p+'.text',`메시지 ${i+1}`,'봇이 채팅에 올릴 말')+repeatExtras(p,i),input(p+'.delay',`시간 ${i+1}`,{type:'number',min:5,max:86400}),input(p+'.enabled',`사용 ${i+1}`,{type:'checkbox'})],'메시지'):table('autoSettings.'+tab,messageHeads,messageCells,'메시지'))}${tab==='join'?`<details class="st-fold" ${fold('detail')}><summary>세부 설정</summary><div class="form-grid">${field('같은 청취자에게 입장 소리를 다시 트는 간격 (초 · 0이면 매번)',input('autoSettings.joinSoundCooldownSec','입장 소리 간격',{type:'number',max:86400}))}</div></details>`:''}</section>`;
  }
  if(key==='thanks')return '<div class="tabs">'+Object.entries(thankTabs).map(([k,v])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'">'+v+' '+count((draft.thankSettings[k]||[]).length)+'</button>').join('')+'</div><section class="panel">'+chips(['nickname','tag','count','title',...(tab==='plan'?['planLevel']:[])],{count:tab==='gift'?'스푼 수':tab==='like'?'좋아요 수':tab==='heart'?'하트 수':'개수'})+'<p class="st-hint">'+((globalThis.window?.junApp?.program??'bot')==='bot'&&!globalThis.MUNCHKIN_WEB?'좋아요와 하트지원(유료 하트)은 따로 설정해요.':'좋아요 = 무료 하트 · 하트지원 = 유료 하트.')+' 문구와 소리는 위에서부터 차례로 나가요. 칭호는 예전에 상점에서 산 칭호예요.</p>'+(openOnly&&tab==='follow'?'<p class="st-hint">방송 중에 청취자가 처음 팔로우하면 인사해요(방송마다 한 사람에 한 번). 먼치킨이 이 방송의 매니저일 때만 스푼이 알려 줘요. 방송 밖(프로필 화면)에서 한 팔로우는 오지 않아요.</p>':'')+(tab==='follow'?'<div class="st-follow-reward"><b>팔로우 보상</b> <span class="st-hint">팔로우 인사와 함께 줄 보상이에요(방송마다 한 사람에 한 번).</span><div id="follow-reward"></div></div>':'')+(tab==='gift'?'<datalist id="gift-stickers"></datalist><p class="st-hint">한 줄에 적은 조건이 모두 맞을 때만 문구와 소리가 나가요. 빈칸은 전체예요. 수량은 스티커 가격으로 확인해요.</p><div class="st-follow-reward st-rush" data-rush><b>후원이 몰릴 때</b> <span class="st-hint">1분 안에 후원이 5번 넘게 오면 “후원 폭주 모드”가 켜져요(3번 아래로 줄면 꺼져요).</span><div class="st-rush-row">'+field('상황판 카드 차례',select('thankSettings.rush.order','상황판 카드 차례',[['rush','몰릴 때만 큰 후원부터'],['big','늘 큰 후원부터'],['recent','늘 온 차례대로']],'rush'))+field('카드로 띄울 최소 스푼',input('thankSettings.rush.cardMin','카드로 띄울 최소 스푼',{type:'number',min:0,max:100000000,placeholder:'0 = 모두'}))+field('후원 글 모으기',select('thankSettings.rush.oneChat','후원 글 모으기',[['rush','몰릴 때만 한 채팅으로'],['always','늘 한 채팅으로'],['off','따로따로 보내기']],'rush'))+'</div><p class="st-hint">최소 스푼보다 작은 후원은 카드 없이 감사 목록에만 남아요. 한 채팅으로 모으면 한 후원에서 나온 감사·통장·복권 글이 한 번에 나가요(길면 이어서 나눠 보내요).</p></div>':'')+(!openOnly&&(tab==='plan'||tab==='follow')?'<p class="st-hint">이 설정을 켠 뒤에 온 새 알림을 방송 중에 약 15초마다 확인해요. 플랜은 새로 가입하거나 다시 가입할 때 인사하고, 정기 갱신과 이미 가입한 청취자의 입장에는 인사하지 않아요.</p><p id="subscription-watch-status" class="muted">알림 연결을 확인하고 있어요.</p>':'')+table('thankSettings.'+tab,messageHeads,(p,i)=>{const cells=messageCells(p,i);if(tab==='gift')cells[0]+=giftFields(p,i);if(tab==='plan')cells[1]+=field('플랜 단계',select(p+'.planLevel','플랜 단계',[[0,'모든 단계'],[1,'1단계'],[2,'2단계'],[3,'3단계']],0));return cells;},'감사인사')+'</section>';
  if(key==='greetings'){
   if(openOnly&&tab==='subscriber'||VISIT_RULES.includes(tab))tab='specified';
   const oldVisit=VISIT_RULES.reduce((n,k)=>n+(draft.ruleGroups[k]||[]).length,0);
   const shown=Object.entries({...categories,leaveMsgs:'지정 퇴장'}).filter(([k])=>!(openOnly&&k==='subscriber')),leave=tab==='leaveMsgs',size=k=>k==='leaveMsgs'?draft.leaveMsgs.length:(draft.ruleGroups[k]||[]).length;
   // 봇 프로그램: 스푼 API 는 고유닉을 주지 않는다 → 이어진 청취자만 고유닉으로, 새 청취자는 jl-번호로 알아본다.
   const tagNote=bot?' '+OPEN_TAG_NOTE:'';
   const hint={specified:idObj+' 적어 둔 청취자가 들어오면 그 사람에게만 하는 인사를 보내요.'+tagNote,donor:'후원을 받으면 그 후원의 스푼 수에 맞는 인사를 보내요.',subscriber:'플랜에 가입한 청취자가 들어오면 보내요.',leaveMsgs:idObj+' 적어 둔 청취자가 나가면 보내요.'+tagNote}[tab];
   const first=tab==='specified'?[[[idWord,'key']],p=>[input(p+'.tag','대상 '+idWord,{placeholder:idHolder})]]:tab==='donor'?[[['후원 스푼','chip']],p=>[field('최소',input(p+'.minSpoons','최소 스푼',{type:'number',min:1}))+field('최대',input(p+'.maxSpoons','최대 스푼',{type:'number',min:1}))]]:tab==='subscriber'?[[['플랜 단계','chip']],p=>[select(p+'.planLevel','플랜 단계',[[0,'모든 구독자'],[1,'1단계'],[2,'2단계'],[3,'3단계']],0)]]:[[],()=>[]];
   const list=leave?table('leaveMsgs',[[idWord,'key'],['인사 문구','main'],'사용',['소리','chip']],(p,i)=>[input(p+'.tag',`${idWord} ${i+1}`,{placeholder:idHolder}),text(p+'.response',`인사 ${i+1}`,'나갈 때 할 말'),input(p+'.enabled',`사용 ${i+1}`,{type:'checkbox'}),audio(p,`인사 ${i+1}`)],'지정 퇴장 인사'):table('ruleGroups.'+tab,[...first[0],['인사 문구','main'],['지연 (초)','chip'],'사용',['소리','chip']],p=>[...first[1](p),text(p+'.text','인사 문구','들어올 때 할 말'),input(p+'.delay','지연',{type:'number',max:86400}),input(p+'.enabled','사용',{type:'checkbox'}),audio(p,'인사')],'인사');
   return '<div class="tabs">'+shown.map(([k,v])=>'<button data-tab="'+k+'" class="'+(tab===k?'active':'')+'">'+v+' '+count(size(k))+'</button>').join('')+'</div><section class="panel">'+joinLine()+(leave?leaveSwitch():'')+chips(leave?['nickname']:['nickname','tag',...(openOnly?[]:['planLevel']),...(tab==='donor'?['count']:[])],{count:'스푼 수'})+'<p class="st-hint">'+hint+'</p>'+(oldVisit?'<p class="st-hint">처음 온 사람·다시 온 사람·오랜만에 온 사람 인사는 스푼 운영 정책에 따라 더 보내지 않아요(방문 기록을 남기지 않아요). 예전에 적어 둔 문구 '+oldVisit+'개는 지우지 않고 그대로 있어요.</p>':'')+(bot?soundNote():'')+list+(leave?'':'<details class="st-fold" '+fold('detail')+'><summary>세부 설정</summary><div class="form-grid">'+field('여러 조건이 한꺼번에 맞을 때',select('autoSettings.greetingMode','인사 우선순위',[['all','맞는 인사를 모두 보내기'],['priority',openOnly?'jl 번호 지정 인사 하나만':'고유닉 → 플랜 가운데 하나만']],'all'))+field('나갔다 다시 들어오면 인사를 쉬는 시간 (초)',input('autoSettings.reentryCooldownSec','다시 들어왔을 때 인사 쉬는 시간',{type:'number',max:86400}))+field('같은 청취자에게 지정 인사 소리를 다시 트는 간격 (초)',input('autoSettings.greetingSoundCooldownSec','지정 인사 소리 간격',{type:'number',max:86400}))+'</div></details>')+'</section>';
  }
  if(key==='hotkeys')return `<section class="panel"><details class="hk-import"></details><div class="st-hint hk-help">${HOTKEY_HELP.map((l,i)=>`<p${i===2?' data-pc-only':''}>${escape(l)}</p>`).join('')}</div>${chips(['nickname','tag','title','host_nickname','host_tag',...ranks])}<p class="st-hint hk-var-ex">${escape(editorPhrase(HOTKEY_VAR_EXAMPLE))}</p><details class="st-fold"><summary>같은 이름이 겹칠 때·추가 문구</summary><p class="st-hint">${HOTKEY_ORDER_NOTE(bot&&globalThis.junApp?.build?.features?.studioLink!==true?'기록 잇기':'캐치마인드·기록 잇기')} 추가 문구는 정한 시간만큼 기다린 뒤 차례로 보내요.</p></details>${table('hotkeys',[['명령어','key'],['응답 문구','main'],['쓸 수 있는 사람','chip'],['쉬는 시간 (초)','chip'],'사용',['소리','chip'],['추가 문구','chip']],(p,i)=>[input(p+'.trigger',`명령어 ${i+1}`,{placeholder:'!명령어'}),text(p+'.response',`응답 ${i+1}`,'봇이 답할 말'),select(p+'.perm',`권한 ${i+1}`,[['all','모두'],['manager','DJ·매니저'],['dj','DJ만']],'all'),input(p+'.cooldown',`쉬는 시간 ${i+1}`,{type:'number',max:86400}),input(p+'.enabled',`사용 ${i+1}`,{type:'checkbox'}),audio(p,`명령어 ${i+1}`),extras(p,i)],'단축 명령어')}</section>${typeof hotkeyPreviewHtml==='function'?`<section class="panel hk-preview"><h2>미리 보기</h2><p class="st-hint">청취자가 명령어를 치면 이렇게 보여요. 여기서는 채팅이 나가지 않아요.</p><div id="hk-preview">${hotkeyPreviewHtml(draft.hotkeys,hkPick)}</div></section>`:''}`;
  if(key==='sound'){
   const tts=draft.donationTtsSettings,capture=`<p class="st-hint" data-capture>${bot&&typeof ttsCaptureText==='function'?escape(ttsCaptureText(null,{bot:true})):''}</p>`;
   const tabs=`<div class="tabs">${[['fx','후원 효과음 '+count((draft.stickerSoundSettings||[]).length)],['tts','후원 읽어 주기(TTS) <span class="st-count">'+(tts.enabled?'켜짐':'꺼짐')+'</span>'],['voice','목소리']].map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${v}</button>`).join('')}</div>`;
   if(tab==='tts')return tabs+`<section class="panel"><h2>후원 읽어 주기(TTS)</h2><p class="st-hint">한 번에 정한 스푼 이상을 후원한 청취자가 그 뒤에 친 채팅을 이 PC에서 목소리로 읽어 줘요. 여러 번 모은 금액이 아니라 한 번의 후원을 봐요.</p><div class="form-grid">${field('읽어 주기 쓰기',input('donationTtsSettings.enabled','후원 읽어 주기 쓰기',{type:'checkbox'}))}${field('기준 스푼 (이 숫자 이상)',input('donationTtsSettings.minSpoons','읽어 주기 기준 스푼',{type:'number',min:1,max:1000000000}))}${field('음량 (1~100)',input('donationTtsSettings.volume','읽어 주기 음량',{type:'number',min:1,max:100}))}${field('빠르기 (-5~5, 보통 0)',input('donationTtsSettings.rate','읽어 주기 빠르기',{type:'number',min:-5,max:5}))}${field('채팅을 기다리는 시간 (5~120초)',input('donationTtsSettings.chatWaitSec','채팅 기다리는 시간',{type:'number',min:5,max:120}))}</div><p class="st-hint">후원한 청취자가 정한 시간 안에 처음 친 채팅(명령어는 빼고)만 그대로 읽어요. 닉네임이나 감사 글은 붙이지 않고, 채팅이 없으면 읽지 않아요. 300자까지 읽어요.</p>${capture}<div id="tts-tools" class="st-tts-tools"></div></section>`;
   // 2026-11-07 화면 정리: 목소리 종류 한 칸 → Windows 목소리 확인 한 줄 → 고급 목소리·Azure 목소리는 접는 칸(고른 목소리의 칸만 처음에 펼친다). 긴 설명은 ⓘ.
   if(tab==='voice')return tabs+`<section class="panel"><h2>목소리 ${typeof tipHtml==='function'?tipHtml('기본은 Windows 한국어 목소리예요. 고급 목소리는 한 번 받아 두면 이 PC 안에서 자연스러운 목소리로 읽어요(인터넷·키 필요 없음). Azure 키를 넣으면 Azure 목소리도 쓸 수 있어요.'):''}</h2><div class="form-grid">${field('목소리 종류',select('donationTtsSettings.provider','목소리 종류',[['windows','Windows 기본 목소리'],['supertonic','고급 목소리 (한 번 받기 필요)'],['azure','Azure 목소리 (키가 있어야 해요)']],'windows'))}</div><p class="st-hint">고른 목소리를 쓸 수 없으면 Windows 목소리로 읽어요.</p><div id="tts-voice-tools"></div><details class="calm-fold st-voice-fold" ${fold('tts-st')}><summary><span>고급 목소리</span><span class="calm-sub">${tts.provider==='supertonic'?'지금 쓰는 목소리':'Supertonic 3'}</span></summary><div class="calm-fold-body"><div id="tts-supertonic" class="panel-inset"></div></div></details><details class="calm-fold st-voice-fold" ${fold('tts-az')}><summary><span>Azure 목소리</span><span class="calm-sub">${tts.provider==='azure'?'지금 쓰는 목소리':'키가 있어야 해요'}</span></summary><div class="calm-fold-body"><div id="tts-azure" class="panel-inset"></div></div></details></section>`;
   return tabs+`<section class="panel"><div class="panel-head"><div><h2>후원 효과음</h2><p id="audio-state" class="muted st-state" role="status">소리 상태를 확인하고 있어요.</p></div><button id="stop-sounds" type="button" title="지금 나오는 TTS·효과음을 모두 멈춰요">소리 정지</button></div><p class="st-hint">후원 한 번의 스푼 수에 맞는 소리를 이 PC에서 틀어요. 여러 줄이 맞으면 기준 스푼이 가장 큰 줄의 소리가 나요.</p>${table('stickerSoundSettings',[['기준 스푼','key'],['조건','key'],'사용',['소리','chip']],(p,i)=>{const mode=get(p+'.matchMode');return[input(p+'.spoonAmount',`기준 스푼 ${i+1}`,{type:'number',min:1}),select(p+'.matchMode',`조건 ${i+1}`,[['gte','이상'],['exact','정확히'],...(mode==='eq'?[['eq','정확히 (예전 값)']]:['min','above'].includes(mode)?[[mode,'이상 (예전 값)']]:[])],'gte'),input(p+'.enabled',`사용 ${i+1}`,{type:'checkbox'}),audio(p,`후원 ${i+1}`)];},'효과음',{extra:'<button type="button" id="default-sounds">기본 효과음 넣기 (10·100스푼)</button>'})}${capture}<details class="st-fold" ${fold('fxmore')}><summary>소리가 나는 방식</summary><p class="st-hint">소리는 들어온 차례대로 하나씩 나요. 1분 넘게 기다린 소리는 건너뛰고, 한 소리는 길어도 10분까지만 틀어요. “기본 효과음 넣기”는 10스푼 이상 “짜잔”, 100스푼 이상 “환호” 소리를 넣어요(이미 있는 줄은 그대로 둬요).</p></details></section>`;
  }
  if(key==='funding'){
   const p='fundingOptions';return `<section class="panel"><p class="st-hint">!펀딩은 펀딩과 내 잔액을 보여 줘요. !펀딩 +100 / -100은 통장 100스푼을 써요(DJ는 ${newBotEditor()?'차감 없음':'무료'} · 청취자가 바로 쓰는 것과 마이너스 허용은 통장 · 메뉴판 → 통장 설정에서 켜고 꺼요). 펀딩이 여러 개면 !펀딩 번호로 골라요. 목표를 채운 뒤에도 뺄 수 있고, 끝났거나 멈춘 펀딩은 빠져요.</p>${table('fundings',[['펀딩 제목','main'],['지금 스푼','chip'],['목표 스푼','chip'],['끝나는 날','chip']],(p,i)=>[input(p+'.title',`펀딩 제목 ${i+1}`,{placeholder:'펀딩 제목'}),input(p+'.current',`현재 금액 ${i+1}`,{type:'number'}),input(p+'.goal',`목표 금액 ${i+1}`,{type:'number',min:1}),input(p+'.endDate',`종료일 ${i+1}`,{type:'date'})],'펀딩')}</section><section class="panel"><div class="st-headline"><h2>후원이 오면 펀딩 알리기</h2><label class="st-inline-check">${input(p+'.notifyOnDonation','후원이 오면 펀딩 알리기',{type:'checkbox'})}<span>알리기</span></label></div><div class="form-grid">${field('다시 알리기까지 쉬는 시간 (초)',input(p+'.noticeCooldownSec','알림 간격',{type:'number',max:86400}))}</div>${chips(['fundings','nickname','count'],{count:'스푼 수'})}<div class="form-grid">${wide('알리는 글',p+'.donationNotice','안내 문구')}</div><details class="st-fold" ${fold('fundout')}><summary>!펀딩 답의 모양 고치기</summary><div class="form-grid">${field('부르는 명령어',input(p+'.customCmd','펀딩 명령어'))}${field('맨 위 제목',input(p+'.customHeader','펀딩 상단 제목'))}${field('퍼센트 보이기',input(p+'.showPercent','퍼센트 표시',{type:'checkbox'}))}${field('남은 날 보이기',input(p+'.showDday','디데이 표시',{type:'checkbox'}))}</div>${chips(['month','index','title','current','goal','percent','dday'],{title:'펀딩 제목'})}<div class="form-grid">${wide('목록 한 줄의 모양',p+'.customFormat','펀딩 목록 양식')}</div></details></section>`;
  }
 }
 if(key==='funding'){draft.fundingOptions={notifyOnDonation:false,noticeCooldownSec:30,donationNotice:'진행 중인 펀딩이 있어요: {fundings} · !펀딩으로 확인해 주세요.',customCmd:'!펀딩',customHeader:'{month}월 펀딩',customFormat:'{index}. {title} · {current}/{goal} {percent} {dday}',showPercent:true,showDday:true,...draft.fundingOptions};for(const row of draft.fundings){row.title??=row.name??'';row.current??=0;}}
 async function loadTimers(){const target=root.querySelector('#misc-timers');if(!target)return;try{const data=await api('timers');if(!target.isConnected)return;target.innerHTML=data.rows.length?'<div class="table-wrap"><table><thead><tr><th>내용</th><th>울리는 때</th><th>상태</th><th>관리</th></tr></thead><tbody>'+data.rows.map(r=>'<tr><td>'+escape(r.content)+'</td><td>'+escape(new Date(r.dueAt).toLocaleString('ko-KR'))+'</td><td>'+({scheduled:'기다리는 중',announced:'알렸어요',cancelled:'취소'}[r.status]||escape(r.status))+'</td><td>'+(r.status==='scheduled'?'<button data-cancel-timer="'+escape(r.id)+'">취소</button>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="empty">돌아가는 타이머가 없어요.</p>';target.querySelectorAll('[data-cancel-timer]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('timers/cancel',{id:b.dataset.cancelTimer,revision:data.revision});await loadTimers();}catch(e){toast(e.message);b.disabled=false;}});}catch(e){if(target.isConnected)target.textContent=e.message;}}
 // 효과음·TTS 화면: 소리 상태는 watchAudio 하나가 3초마다 묻고(창이 가려지면 쉰다), 여기서 보이는 칸에 나눠 그린다.
 function paintAudio(state){
  if(!state)return;const {data,error}=state,target=root.querySelector('#audio-state');
  if(target){
   const info=error?{tone:'bad',text:error.message}:typeof audioStateText==='function'?audioStateText(data):{tone:'info',text:''};target.dataset.tone=info.tone;
   // 소리 창이 끊겼으면 머리줄 알림 띠와 같은 말·같은 [다시 연결] 단추. 단추가 없는 판이거나 눌러도 그대로면 그때 "다시 켜 주세요".
   const restart=info.action==='restart'&&typeof window!=='undefined'&&typeof window.studioWindow?.restartEffects==='function';
   const text=info.action==='restart'&&(!restart||soundRetried)?info.text+' 그래도 안 되면 먼치킨을 다시 켜 주세요.':info.text;
   if(info.action!=='restart')soundRetried=false;
   if(target.__shown!==text+'|'+restart){
    target.__shown=text+'|'+restart;target.textContent=text;
    if(restart){const b=document.createElement('button');b.type='button';b.className='st-inline-btn';b.textContent='다시 연결';b.onclick=async()=>{b.disabled=true;soundRetried=true;try{await window.studioWindow.restartEffects();toast('효과음·TTS를 다시 연결하고 있어요.');}catch(e){toast(e.message);}setTimeout(()=>audioWatch?.now?.(),1500);};target.append(' ',b);}
   }
  }
  if(!bot&&data&&typeof ttsCaptureText==='function')root.querySelectorAll('[data-capture]').forEach(el=>{el.textContent=ttsCaptureText(data.input,{bot:false});});
  tools?.paint?.(data,error);
 }
 async function notificationState(target){
  if(!target?.isConnected)return;
  if(typeof document!=='undefined'&&document.hidden){setTimeout(()=>notificationState(target),5000);return;}
  try{const result=await api('status'),status=result.subscriptionNotifications||{};if(target.isConnected)target.textContent=!result.running?'방송이 시작되면 알림을 확인해요.':({watching:'플랜·팔로우 알림을 확인하고 있어요',disabled:'쓸 감사인사 문구나 소리를 저장해 주세요.',error:'알림을 받지 못했어요 · 다시 해 보고 있어요',idle:'알림 연결을 기다리고 있어요'}[status.state]||'알림 연결을 기다리고 있어요')+(status.lastCheckedAt?' · 마지막 확인 '+new Date(status.lastCheckedAt).toLocaleTimeString('ko-KR'):'');}catch{if(target.isConnected)target.textContent='알림 상태를 확인하지 못했어요.';}
  if(target.isConnected)setTimeout(()=>notificationState(target),5000);
 }
 // 봇 프로그램: 고유닉 칸(지정 인사·지정 퇴장 인사·입장/퇴장의 대상 고유닉)이 jl-번호도, 기록 잇기로 이어진 예전 고유닉도 아니면 칸 아래에 작게 알린다.
 // 이어진 고유닉 목록은 화면을 열 때 한 번만 묻는다. 못 받으면 아무것도 표시하지 않는다(잘못 알리지 않게).
 let linkedAsk=null;
 const tagFields=()=>bot&&(key==='greetings'||key==='entry')?[...root.querySelectorAll('input[data-setting$=".tag"]')]:[];
 function markTag(el,linked){
  const cell=el?.parentElement;if(!cell||!linked)return;
  let note=cell.querySelector('[data-tag-warn]');
  if(!openTagUnknown(el.value,linked)){note?.remove();return;}
  if(!note){note=document.createElement('small');note.className='st-tag-warn';note.dataset.tagWarn='1';el.after(note);}
  if(note.textContent!==OPEN_TAG_UNKNOWN)note.textContent=OPEN_TAG_UNKNOWN;
 }
 async function markTags(){
  if(!tagFields().length)return;
  linkedAsk??=Promise.resolve(api('open-links/tags')).then(d=>Array.isArray(d?.tags)?new Set(d.tags.map(t=>String(t).replace(/^@/,'').trim().toLowerCase())):null).catch(()=>null);
  const linked=await linkedAsk;if(!linked)return;
  for(const el of tagFields())markTag(el,linked);
 }
 async function joinStatus(){
  const target=root.querySelector('#st-join');if(!target||typeof fetch!=='function')return;
  roomAsk??=fetch('/api/open-room').then(r=>r.ok?r.json():null).catch(()=>null);
  const info=joinStatusText(await roomAsk);if(!info||!target.isConnected)return;
  target.dataset.tone=info.tone;target.textContent=info.text;target.hidden=false;
 }
 // 저장 줄의 글(C4): 바꾼 내용이 없어요 · 저장하지 않은 변경이 있어요 · 저장했어요 · 저장하지 못했어요: 이유
 function bar(message,dirty=edited){const status=root.querySelector('#save-status');if(status)status.textContent=message;const box=root.querySelector('.save-bar');if(box?.dataset)box.dataset.dirty=String(Boolean(dirty));}
 // 다시 그려도 보던 자리·펼쳐 둔 칸·글 쓰던 칸이 그대로 있게 한다.
 function keepView(){
  for(const d of root.querySelectorAll('details[data-fold]'))d.open?openFolds.add(d.dataset.fold):openFolds.delete(d.dataset.fold);
  const active=typeof document==='undefined'?null:document.activeElement,inside=Boolean(active&&active!==root&&root.contains?.(active)),scroll=[];
  for(let el=root;el;el=el.parentElement)if(el.scrollTop>0)scroll.push([el,el.scrollTop]);
  return{setting:inside?active.dataset?.setting||null:null,range:inside&&typeof active.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null,scroll,lists:[...root.querySelectorAll('.core-table')].map(e=>e.scrollTop)};
 }
 function restoreView(view,focus){
  const scroll=()=>{root.querySelectorAll('.core-table').forEach((e,i)=>{if(view.lists[i])e.scrollTop=view.lists[i];});for(const [el,top]of view.scroll)el.scrollTop=top;};
  scroll();
  let target=null,row=null;
  if(focus?.row){row=[...root.querySelectorAll('tr[data-row]')].find(e=>e.dataset.row===uid(focus.row))||null;target=row?.querySelector(focus.pick||'input:not([type=checkbox]):not([type=file]),textarea,select')||null;}
  if(!target&&focus?.selector)target=root.querySelector(focus.selector);
  if(!target&&!focus&&view.setting)target=[...root.querySelectorAll('[data-setting]')].find(e=>e.dataset.setting===view.setting)||null;
  if(focus?.reveal)(row||target)?.scrollIntoView?.({block:'nearest'});
  if(target){target.focus?.({preventScroll:true});if(!focus&&view.range)try{target.setSelectionRange(view.range[0],view.range[1]);}catch{}}
  // 화면 맨 아래의 명령어 안내 칸은 조금 뒤에 다시 붙는다 → 그 뒤에 한 번 더 자리를 맞춘다.
  if(!focus?.reveal&&view.scroll.length)Promise.resolve().then(scroll);
 }
 // 저장 전에 고칠 칸으로 데려간다: 그 칸이 있는 탭을 열고, 보이게 하고, 테두리를 두른다. 이유는 저장 줄에 남긴다.
 function point(error){
  if(error.tab&&error.tab!==tab){tab=error.tab;render();}
  const target=error.path?[...root.querySelectorAll('[data-setting]')].find(e=>e.dataset.setting===error.path):null;
  if(target){for(let el=target.parentElement;el&&el!==root;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;target.scrollIntoView?.({block:'center'});target.focus?.({preventScroll:true});target.classList?.add('st-bad');}
  bar(error.message,true);root.querySelector('#save-status')?.setAttribute?.('role','alert');
 }
 function render(focus=null){
  const view=keepView();
  root.innerHTML=head(titles[key])+body()+saveBar();flash=null;
  if(plan()?.plus===false&&(key==='entry'||key==='thanks')){
   for(const button of root.querySelectorAll('[data-entry-sound]'))button.onclick=()=>preview('entrySound');
   const group=key==='entry'?'autoSettings.join':'thankSettings.gift';
   const rows=get(group)||[];
   const bar=root.querySelector('.st-add');
   if(bar&&(tab==='join'||tab==='gift')){
    const note=document.createElement('button');note.type='button';
    note.textContent='지정 인사와 후원 조건'+' · 잠김';
    note.onclick=()=>preview('greetings');bar.before(note);

    for(const [i,tr] of [...root.querySelectorAll('tr[data-row]')].entries()){
     const r=rows[i];
     const tier=r?.giftTier==='small'&&r.giftSpoons===1&&r.giftMax===100;
     if(r&&(r.tag||r.planLevel||r.giftSticker||r.giftQuantity||r.giftCombo||!tier&&(r.giftTier||r.giftSpoons||r.giftMax))){tr.inert=true;tr.style.opacity='.5';tr.querySelector('td').textContent='잠김';}
     else for(const item of tr.querySelectorAll('.gift-conditions,input[data-setting$=".tag"],.row-actions [data-up],.row-actions [data-down]'))item.hidden=true;
    }
    for(const item of root.querySelectorAll('[data-rush]'))item.hidden=true;
   }
  }
  if(typeof wireCalm==='function')wireCalm(root);
  const choices=root.querySelector('#gift-stickers');
  if(choices){
   giftBook??=api('f/sticker/book').catch(()=>null);
   void giftBook.then(data=>{
    if(!choices.isConnected)return;
    for(const c of data?.catalog?.categories||[])for(const s of c.stickers){
     if(s.state!=='selling')continue;
     const opt=document.createElement('option');opt.value=s.code;opt.label=s.label+'  '+s.price+'스푼';choices.append(opt);
    }
   });
  }
  if(key==='greetings')installGreetingPreview({root,draft,api,escape,toast,plan:!openOnly,open:openFolds.has('preview')});
  if(edited)bar('저장하지 않은 변경이 있어요',true);
  restoreView(view,focus);
  void notificationState(root.querySelector('#subscription-watch-status'));
  // 팔로우 보상 고르기(2026-10-22): 미니게임과 같은 보상 고르기 칸(reward-picker.js) · 고르면 draft.thankSettings.followReward
  const followBox=key==='thanks'&&tab==='follow'?root.querySelector('#follow-reward'):null;
  if(followBox)void import('./reward-picker.js').then(({rewardPicker})=>{if(!followBox.isConnected)return;const picker=rewardPicker({storageKey:'jun-reward-follow',initial:draft.thankSettings.followReward||{kind:'none'}});followBox.replaceChildren(picker.el);picker.el.addEventListener('input',()=>{draft.thankSettings.followReward=picker.value();touch();});}).catch(()=>{});
  void joinStatus();
  void markTags();
  if(key==='activitySettings'&&typeof activitySummary==='function'){const line=root.querySelector('#act-summary');if(line)line.textContent='지금 설정 · '+activitySummary(draft.actSettings);}
  // 문구 칸 아래 "예: 밤톨님 어서 오세요!"(2026-11-17 UI 검토 B11 — phrase-example.js) · 그 칸을 누르면 "넣을 수 있는 말" 칩이 그 칸 바로 아래로 온다(누르면 그 칸에 {nickname} 같은 자리표시가 들어간다)
  paintExamples(root);
  // 마지막으로 누른 문구 칸 기억 + 그 칸 아래로 "넣을 수 있는 말" 칩 줄 옮기기.
  //  (2026-11-17 B11: 예전 root.onfocusin 은 크롬(Electron)에 그런 속성이 없어 불리지 않았다 — 칩은 늘 첫 칸에 들어갔다. focusin 은 addEventListener 로, 화면마다 하나만.)
  const focusIn=e=>{if(e.target.matches?.('textarea[data-setting],input[data-setting]:not([type=checkbox]):not([type=number]):not([type=date]):not([type=file])'))lastMessage=e.target;if(e.target.matches?.('textarea[data-setting]'))chipsUnder(e.target);};
  if(typeof root.addEventListener==='function'){if(root._stFocusIn)root.removeEventListener('focusin',root._stFocusIn);root._stFocusIn=focusIn;root.addEventListener('focusin',focusIn);}
  // 단축 명령어 이름: 칸을 떠날 때 띄어쓰기를 빼고 ! 를 붙인다(고친 칸만).
  //  (2026-11-17 최종 검토: 예전 root.onfocusout 은 크롬(Electron)에 그런 속성이 없어 불리지 않았다 — focusin 과 같이 addEventListener 로, 화면마다 하나만.)
  const focusOut=e=>{const el=e.target,path=el?.dataset?.setting;if(!path||!/^hotkeys\.\d+\.trigger$/.test(path)||el.dataset.typed!=='1')return;delete el.dataset.typed;const next=hotkeyName(el.value);if(next!==el.value){el.value=next;set(path,next);touch();}};
  if(typeof root.addEventListener==='function'){if(root._stFocusOut)root.removeEventListener('focusout',root._stFocusOut);root._stFocusOut=focusOut;root.addEventListener('focusout',focusOut);}
  root.querySelectorAll('[data-insert-var]').forEach(button=>button.onclick=()=>{const target=lastMessage?.isConnected?lastMessage:root.querySelector('textarea[data-setting]');if(!target){toast('문구를 먼저 더해 주세요.');return;}const value=editorPhrase('{'+button.dataset.insertVar+'}'),start=target.selectionStart??target.value.length,end=target.selectionEnd??start;target.value=target.value.slice(0,start)+value+target.value.slice(end);target.dispatchEvent(new Event('input',{bubbles:true}));target.focus();target.setSelectionRange(start+value.length,start+value.length);});
  root.oninput=e=>{const path=e.target.dataset.setting;if(path){set(path,e.target.type==='checkbox'?e.target.checked:e.target.type==='number'||path.endsWith('.planLevel')?(e.target.value===''?null:Number(e.target.value)):e.target.matches?.('textarea[data-setting]')?editorStoredPhrase(e.target.value,get(path)):e.target.value);e.target.dataset.typed='1';e.target.classList?.remove('st-bad');touch();if(linkedAsk&&/\.tag$/.test(path)){const field=e.target;void linkedAsk.then(l=>markTag(field,l));}if(key==='activitySettings'&&typeof activitySummary==='function'){const line=root.querySelector('#act-summary');if(line)line.textContent='지금 설정 · '+activitySummary(draft.actSettings);}if(e.target.type==='checkbox'&&path.endsWith('.enabled'))e.target.closest?.('tr')?.classList.toggle('st-off',!e.target.checked);if(path==='autoSettings.leaveOn'){const box=e.target.closest?.('.st-leave-switch');if(box){const on=e.target.checked;box.dataset.on=on?'1':'0';const st=box.querySelector('.st-leave-state');if(st)st.textContent=on?'켜짐':'꺼짐';const h=box.querySelector('.st-leave-hint');if(h)h.textContent=on?LEAVE_QUOTA_HINT:'퇴장 인사를 쉬고 있어요. 나간 사람을 찾지 않아 스푼 호출을 아껴요.';}}if(key==='hotkeys'){const m=/^hotkeys\.(\d+)\./.exec(path);if(m)hkPick=Number(m[1]);paintHotkeyPreview();}}};
  // 미리 보기 칸: 줄 고르기 · ▶ 듣기(그 줄 소리 칸의 듣기 단추를 대신 누른다 — 소리는 누를 때만)
  const importer=key==='hotkeys'&&root.querySelector?.('.hk-import');
  if(importer)mountHotkeyImport(importer,{draft,plan,api,records,apply:(values,excluded)=>{
   if(!isCurrent()||saving)return;
   const rows=values.map(v=>({...rowDefaults('hotkeys'),...v}));
   for(const row of rows)imported.add(row);
   for(const key of Object.keys(skipped))skipped[key]+=excluded[key];
   hkPick=draft.hotkeys.length;
   draft.hotkeys.push(...rows);touch();flash=rows[0];render({row:rows[0],reveal:true});
   toast(rows.length+'개를 넣었어요. 확인한 뒤 저장해 주세요.');
  }});
  if(importer&&globalThis.location?.hash==='#import-commands'){
   history.replaceState(null,'',location.pathname+location.search);
   importer.open=true;importer.querySelector('textarea').focus();
  }
  const hkBox=root.querySelector?.('#hk-preview');
  if(hkBox){hkBox.onchange=e=>{if(e.target?.matches?.('[data-hk-pick]')){hkPick=Number(e.target.value)||0;paintHotkeyPreview();}};hkBox.onclick=e=>{const b=e.target?.closest?.('[data-hk-listen]');if(!b)return;const real=[...root.querySelectorAll('[data-preview]')].find(x=>x.dataset.preview===b.dataset.hkListen);if(real)real.click();else toast('소리 파일을 먼저 넣어 주세요.');};}
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render({selector:'[data-tab].active'});});
  root.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const path=b.dataset.add;if(!get(path))set(path,[]);const row=rowDefaults(path);fresh.add(row);get(path).push(row);touch();flash=row;render({row,reveal:true});});
  root.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{const path=b.dataset.example;if(!get(path))set(path,[]);const rows=(EXAMPLES[path]||[]).map(x=>({...rowDefaults(path),...structuredClone(x)}));get(path).push(...rows);touch();flash=rows[0];render({row:rows[0],reveal:true});toast('예시를 넣었어요. 고친 뒤 저장을 눌러 주세요.');});
  // 지우기는 바로 지우고, 알림의 "되돌리기"로 되살린다(저장하기 전까지는 서버에 닿지 않는다).
  root.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{const list=get(b.dataset.delete),i=+b.dataset.index,[row]=list.splice(i,1);touch();render({row:list[i]||list[i-1],pick:'[data-delete]',selector:'[data-add]'});toast(`${i+1}번째 줄을 지웠어요.`,{label:'되돌리기',run:()=>{if(!isCurrent()||list.includes(row))return;list.splice(Math.min(i,list.length),0,row);touch();flash=row;render({row,reveal:true});}});});
  root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const a=get(b.dataset.up),i=+b.dataset.index;if(i<1)return;[a[i-1],a[i]]=[a[i],a[i-1]];touch();render({row:a[i-1],pick:i===1?'[data-delete]':'[data-up]'});});
  // 아래로(2026-11-05 — 목록 한 줄을 짧게 하며 ↑ 옆에): 위로와 같은 바꾸기, 맨 아래 줄은 막는다
  root.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>{const a=get(b.dataset.down),i=+b.dataset.index;if(i>=a.length-1)return;[a[i+1],a[i]]=[a[i],a[i+1]];touch();render({row:a[i+1],pick:i+1===a.length-1?'[data-up]':'[data-down]'});});
  root.querySelectorAll('[data-audio]').forEach(el=>el.onchange=async()=>{const file=el.files[0];if(!file)return;const path=el.dataset.audio,target=get(path);try{if(file.size>18*1024*1024)throw Error('소리 파일은 18MB까지 넣을 수 있어요.');const mime=file.type?.startsWith('audio/')?file.type:({mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4',aac:'audio/aac',flac:'audio/flac'})[file.name.split('.').pop().toLowerCase()];if(!mime)throw Error('MP3·WAV 같은 소리 파일을 골라 주세요.');el.disabled=true;const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('소리 파일을 읽지 못했어요.'));reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(file);});if(!el.isConnected||get(path)!==target)return;target.audioData=source.replace(/^data:[^;]*;/,'data:'+mime+';');target.fileName=file.name;delete target.audioClip;target.volume??=100;touch();render({row:target,pick:'[data-preview]',selector:`[data-preview="${path}"]`});}catch(e){toast(e.message);}finally{el.disabled=false;}});
  root.querySelectorAll('[data-preview]').forEach(b=>b.onclick=async()=>{const path=b.dataset.preview,row=get(path),player=[...root.querySelectorAll('[data-player]')].find(p=>p.dataset.player===path);if(!row?.audioData||!player){toast('소리 파일을 먼저 넣어 주세요.');return;}const playing=!player.paused&&!player.ended;root.querySelectorAll('audio').forEach(a=>a.pause());root.querySelectorAll('[data-preview]').forEach(x=>{x.textContent='▶ 듣기';});if(playing)return;player.src=row.audioData;player.volume=Math.max(0,Math.min(1,Number(row.volume??100)/100));player.onended=()=>{b.textContent='▶ 듣기';};try{await player.play();b.textContent='■ 멈춤';}catch{toast('이 소리 파일을 틀지 못했어요.');}});
  root.querySelectorAll('[data-clear-audio]').forEach(b=>b.onclick=()=>{const path=b.dataset.clearAudio,row=get(path),old={audioData:row.audioData,fileName:row.fileName};Object.assign(row,{audioData:'',fileName:''});touch();render({row,pick:'input[type=file]',selector:`[data-audio="${path}"]`});toast('소리 파일을 뺐어요.',{label:'되돌리기',run:()=>{if(!isCurrent()||row.audioData)return;Object.assign(row,old);touch();render();}});});
  if(key==='misc'&&tab==='timer'){void loadTimers();const reload=root.querySelector('#reload-timers');if(reload)reload.onclick=()=>loadTimers();}
  if(key==='sound'){
   tools=installTtsTools({root,api,getSettings:()=>structuredClone(draft.donationTtsSettings),bot,refresh:()=>audioWatch?.now()})||null;paintAudio(lastAudio);
   // 목소리 종류를 바꾸면 그 목소리의 접는 칸을 펼친다(고급 목소리·Azure)
   const provider=[...root.querySelectorAll('[data-setting]')].find(e=>e.dataset.setting==='donationTtsSettings.provider');
   if(provider)provider.addEventListener('change',()=>{const want={supertonic:'tts-st',azure:'tts-az'}[provider.value];for(const d of root.querySelectorAll('details.st-voice-fold'))if(d.dataset.fold===want)d.open=true;});
   if(!audioWatch&&typeof watchAudio==='function')audioWatch=watchAudio({api,alive:()=>isCurrent(),wanted:()=>Boolean(root.querySelector('#audio-state,#tts-ready')),every:()=>tools?.busy?.()?1000:3000,paint:(data,error)=>{lastAudio={data,error};paintAudio(lastAudio);}});
   const stop=root.querySelector('#stop-sounds');if(stop)stop.onclick=async()=>{try{await api('sounds/stop',{});toast('TTS와 효과음, 기다리던 소리를 모두 멈췄어요.');audioWatch?.now();}catch(e){toast(e.message);}};
   // 기본 효과음(10·100스푼): 같은 기준 스푼·같은 음원 이름의 줄이 이미 있으면 다시 넣지 않는다.
   const basic=root.querySelector('#default-sounds');if(basic)basic.onclick=async()=>{try{const {rows}=await api('sounds/defaults');const list=draft.stickerSoundSettings??=[];const added=rows.filter(row=>!list.some(x=>Number(x.spoonAmount)===row.spoonAmount&&x.fileName===row.fileName));if(!added.length){toast('기본 효과음이 이미 들어 있어요.');return;}list.push(...added);touch();flash=added[0];render({row:added[0],reveal:true});toast(`기본 효과음 ${added.length}개를 넣었어요. 저장을 눌러야 적용돼요.`);}catch(e){toast(e.message);}};
  }
  root.querySelector('#back-activity')?.addEventListener('click',onBack);
  root.querySelector('#save').onclick=async()=>{
   if(saving)return;
   const invalid=[...root.querySelectorAll('input[type=number]')].find(e=>!e.checkValidity());if(invalid){point({path:invalid.dataset.setting,message:`${invalid.getAttribute('aria-label')||'숫자'}: ${invalid.min!==''&&invalid.max!==''?`${invalid.min}에서 ${invalid.max} 사이의 숫자로`:invalid.min!==''?`${invalid.min} 이상의 숫자로`:'숫자로'} 적어 주세요`});return;}
   // 빈 새 줄은 버리고, 빈 숫자 칸은 기본값으로 채우고, 잘못된 줄이 있으면 그 줄로 데려간다(서버에 보내기 전에).
   const review=reviewDraft(key,draft,{fresh:row=>fresh.has(row),base:response.defaults});
   if(review.error){if(review.dropped)render();point(review.error);return;}
   if(review.dropped||review.filled)render();
   saving=true;const controls=[...root.querySelectorAll('button,input,select,textarea')],prior=controls.map(e=>e.disabled),ownsView=()=>isCurrent()&&root.querySelector('#save')===controls.find(e=>e.id==='save');controls.forEach(e=>e.disabled=true);
   try{if(key==='greetings')draft.greetingRules=Object.values(draft.ruleGroups).flat();if(key==='activitySettings')draft.actSettings.grantTags=draft.activityGrantTags.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean);if(key==='misc')Object.assign(draft.miscSettings,{timerAlarmAudioData:draft.timerSound.audioData,timerAlarmFileName:draft.timerSound.fileName,timerAlarmVolume:draft.timerSound.volume});const r=await saveReactionSettings(api,{revision,groupRevisions},draft,groups[key]);revision=r.revision;groupRevisions=r.groupRevisions;if(ownsView()){edited=false;onSaved();const message=savedMessage();bar(message||'저장했어요',false);toast(message||'저장했어요.');}}
   catch(e){if(!ownsView())return;bar('저장하지 못했어요: '+e.message,true);toast(e.message);if(/다른 곳에서 (변경|바뀌|고쳤)/.test(e.message)){try{const latest=await api('settings');if(!ownsView())return;root.querySelector('#settings-conflict')?.remove();const box=document.createElement('section');box.className='panel notice';box.id='settings-conflict';const printable=value=>JSON.stringify(value,(k,v)=>/secret|apiKey|audioData/i.test(k)?'[비공개]':typeof v==='string'&&v.length>300?v.slice(0,300)+'…':v,2);box.innerHTML='<h3>적어 둔 내용은 그대로 있어요</h3><p>같은 설정을 다른 창에서 먼저 저장했어요. 아래에서 지금 저장된 것과 내가 적은 것을 견주어 보세요. 단추를 누른 뒤 다시 저장하면 내가 적은 내용으로 저장돼요.</p>'+groups[key].filter(g=>latest.groupRevisions[g]!==groupRevisions[g]).map(g=>'<details><summary>'+escape(GROUP_NAMES[g]||g)+' 견주어 보기</summary><h4>지금 저장된 것</h4><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(printable(latest.settings[g]))+'</pre><h4>내가 적은 것</h4><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(printable(draft[g]))+'</pre></details>').join('')+'<button id="keep-draft">확인했어요 · 내가 적은 내용으로 저장할게요</button>';root.append(box);box.querySelector('button').onclick=()=>{revision=latest.revision;groupRevisions=latest.groupRevisions;box.remove();toast('이제 저장을 누르면 내가 적은 내용으로 저장돼요.');};}catch(err){if(ownsView())toast(err.message);}}}finally{controls.forEach((e,i)=>e.disabled=prior[i]);saving=false;}
  };
 }
 render();
}
