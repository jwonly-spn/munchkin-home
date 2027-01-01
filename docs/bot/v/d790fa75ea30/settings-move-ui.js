// 설정 이사·내보내기(2026-12-12 대격변 묶음 4 — 기획서 "설정 이사: 새 PC로 설정과 배치를 그대로 옮겨요" · "내 설정 내보내기: 설정을 파일로 받아 두어 안심하게 해요").
// 한 창에 두 칸. 여는 곳: ⋯ 메뉴 [설정 이사·내보내기] · 찾기 "이사"·"내 설정 파일" · 백업 창.
//  1. 새 PC로 이사 = 이미 있는 "PC 옮기기" 길(백업 '옮기기' 이름표 → .munchkin 파일 → 새 PC 처음 화면에서 고르기)을 한 단추로. 묶음 4 에서 화면 배치(칸 나누기 판·장면)·테마·예약 알림 등도
//     함께 들어가게 했다(ui-preferences 목록 · 덧붙이는 파일 desk-scenes.json — backups.mjs).
//  2. 내 설정 파일 = 설정만 담은 글 파일(.json, format 'munchkin-settings-v1'): 봇 설정 묶음(GET /api/bot/settings) · 통장·룰렛·산책·운세 설정(modules/<키> config) ·
//     상황판 장면(f/board/layout) · 이 PC 화면 설정 일부(테마·단축키·칸 나누기 판 등). **청취자 기록(통장 잔액·애청지수·방문·키우기)은 넣지 않는다.**
//     잠가 둔 값(음성 서비스 키·동기화 비밀키 — secrets.mjs SECRET_FIELDS)·DJ 본인 정보(운세의 실명·생일 — setup.mjs 와 같은 규칙)는 빼고 넣을 때는 지금 값을 그대로 둔다.
//     넣기 = 무엇이 바뀌는지 보여 주고 → 안전 백업 하나(POST backups/create — 방송 중이면 live:true, 봇만 잠깐 쉬고 백업한다 2026-12-23) → 저장(엔진이 묶음마다 다시 검사한다).
// 화면 설정 저장은 창을 쓸 때만 부른다(ui-preferences.js 는 불러오자마자 localStorage 를 읽어 시험에서 못 부름)
const flushPreferences=()=>import('./ui-preferences.js').then(m=>m.flushPreferences());

import {saveMove,saveBlob} from './move-file.js';

export const MOVE_TEXT=Object.freeze({
 title:'설정 이사·내보내기',
 moveH:'이사 파일 (전부)',moveSub:'새 PC로 바꿀 때 써요. 지금 PC의 기록과 설정, 화면 배치를 파일 하나로 옮겨요.',
 moveSteps:['이 PC에서 [이사 파일 만들기]를 눌러 파일을 저장해요.','USB 같은 것으로 새 PC에 옮겨요.','새 PC에 먼치킨을 설치하고 처음 화면의 "다른 PC에서 쓰던 먼치킨 기록이 있나요?"에서 그 파일을 골라요.'],
 moves:'옮겨지는 것: 통장·애청지수·키우기 기록, 봇 설정·효과음, 칸 나누기 판·장면, 단축키, 테마, 예약 알림',
 notMoves:'새 PC에서 다시 할 것: 스푼 연결, 따로 넣은 열쇠(음성 읽기 등), 송출 설정',
 moveGo:'이사 파일 만들기',moveBusy:'방송 중에는 만들 수 없어요. 방송이 끝나면 눌러 주세요.',moveFresh:'아직 기록이 없어요. 기록을 시작하면 만들 수 있어요.',
 moveDone:'이사 파일을 저장했어요. 새 PC 처음 화면에서 이 파일을 골라 주세요.',
 // 큰 이사 파일(2026-12-22): 저장할 곳을 먼저 고르고 흘려 써요. 다 쓴(닫은) 뒤에만 moveDone 을 보여요.
 moveMaking:'이사 파일을 만들고 있어요.\n다 될 때까지 앱을 끄지 마세요.',
 moveSaving:p=>`이사 파일을 저장하고 있어요(${p}%).\n다 될 때까지 앱을 끄지 마세요.`,
 moveCut:'이사 파일을 다 저장하지 못했어요.\n저장할 곳의 빈 공간을 보고 다시 눌러 주세요.',
 movePick:'저장할 곳을 고르지 못했어요.\n다시 눌러 주세요.',
 moveWarn:'청취자 기록이 들어 있어요. 인터넷에 올리거나 남에게 주지 마세요.',
 fileH:'설정 파일 (설정만)',fileSub:'청취자 기록 없이 설정만 받아 둬요. 언제든 되돌릴 수 있어 안심이에요.',
 fileHas:'들어가는 것: 인사·명령어·룰렛·게임 같은 봇 설정, 효과음, 상황판 장면, 테마·단축키·화면 배치',
 fileNot:'안 들어가는 것: 통장 잔액·애청지수·방문 같은 청취자 기록, !메모 글, 예약 알림, 따로 넣은 열쇠, 내 실명·생일',
 fileNote:'지정 인사처럼 설정에 직접 적은 고유닉은 그대로 들어가요.',
 fileGet:'설정 파일로 받기',filePut:'설정 파일 넣기',
 fileSaved:'설정 파일을 저장했어요.',
 previewH:'이 파일을 넣으면 이렇게 바뀌어요',previewGo:'넣기',previewCancel:'그만두기',
 previewBackup:'넣기 전에 지금 기록을 안전 백업해 둬요. 마음에 안 들면 백업 창에서 되돌릴 수 있어요.',
 putDone:'설정 파일을 넣었어요.',putHalf:'일부만 들어갔을 수 있어요. 넣기 전에 만든 백업이 있어서 [설정] › 백업·설정 이사 › [백업]에서 되돌릴 수 있어요.',
 notFile:'먼치킨 "설정 파일"이 아니에요. 먼치킨에서 받은 .json 파일을 골라 주세요.',
 close:'닫기',
});
export const SETTINGS_FORMAT='munchkin-settings-v1';
export const FILE_MAX=80*1024*1024;
// 함께 넣는 설정 화면(엔진 모듈) — 없는 판(404)은 건너뛴다
export const MODULE_KEYS=Object.freeze(['bank','roulette','walk','fortune']);
// 잠가 둔 값(src/bot/secrets.mjs SECRET_FIELDS 와 같은 이름) · DJ 본인 정보(src/bot/setup.mjs 새 기록 규칙과 같은 모양)
// memos = 채팅 !메모로 쌓인 글(청취자 이름이 들어갈 수 있다 — 묶음 4 검토) — 잠근 값처럼 빼고, 넣을 때 지금 값을 지킨다
export const SECRET_KEYS=Object.freeze(['syncSecret','aiApiKey','memos']);
const PRIVATE_KEY=/secret|token|djRealName|djBirth|djTags/i;
// 함께 넣는 이 PC 화면 설정(ui-preferences.js 목록 가운데 — 봤음 표시·지정 채팅(청취자 이름이 든다)·방송 설정 묶음은 뺀다)
export const PREF_KEYS=Object.freeze(['jun-theme','jun-density','jun-pinned','jun-zoom','jun-bot-chat-size','jun-keys','jun-feel','jun-feel-greet','jun-topic-favs','jun-simple','jun-desk-dock','jun-desk-theme','jun-routine','jun-chat-paint','jun-thank-sound','jun-labs','jun-decor']);
const JSON_PREFS=['jun-pinned','jun-keys','jun-topic-favs','jun-desk-dock','jun-routine','jun-chat-paint','jun-labs','jun-decor'];
const jsonOk=t=>{try{const v=JSON.parse(t);return v!==null&&typeof v==='object';}catch{return false;}};
export const GROUP_NAMES=Object.freeze({flowSettings:'자동화',decorSettings:'룰렛·퀴즈 꾸미기',autoSettings:'인사·반복 메시지',hotkeys:'내 명령어 만들기',joinMsgs:'입장 메시지',leaveMsgs:'퇴장 메시지',actSettings:'애청지수 점수',fundings:'펀딩',fundingOptions:'펀딩 설정',miscSettings:'기타 설정',stickerSoundSettings:'스티커 효과음',donationTtsSettings:'후원 읽어 주기',thankSettings:'감사 인사',greetingRules:'지정 인사',boardSettings:'상황판',stickerSettings:'스티커 보상',subscriberSettings:'구독자',guardSettings:'청취자 보호',toneSettings:'말투',songSettings:'신청곡',managerSettings:'매니저',gameSettings:'미니게임',oxSettings:'OX 서바이벌',pinballSettings:'핀볼 룰렛',luckySettings:'럭키 드로우',pickSettings:'뽑기판',balanceSettings:'밸런스 게임',gaugeSettings:'하트 게이지',teamSettings:'팀대항전',auctionSettings:'경매',moodSettings:'방송 분위기',soundShopSettings:'효과음 상점',pointShopSettings:'포인트 상점',stockSettings:'냥스피',lifeSettings:'인생게임',kiugiSettings:'키우기'});
const MODULE_NAMES=Object.freeze({bank:'통장',roulette:'룰렛',walk:'산책',fortune:'운세'});

// 값에서 잠근 칸·본인 칸을 뺀다(모든 깊이 — 배열 안도). private = 본인 칸 규칙도 쓸까(모듈 설정)
export function stripSecrets(value,{private:priv=false}={}){
 if(Array.isArray(value))return value.map(v=>stripSecrets(v,{private:priv}));
 if(!value||typeof value!=='object')return value;
 const out={};for(const [k,v]of Object.entries(value)){if(SECRET_KEYS.includes(k)||priv&&PRIVATE_KEY.test(k))continue;out[k]=stripSecrets(v,{private:priv});}
 return out;
}
// 넣을 값에 빠진 잠근 칸·본인 칸을 지금 값(cur)에서 그대로 옮겨 둔다(같은 자리의 사전끼리만 — 배열은 줄이 바뀔 수 있어 건드리지 않는다)
export function keepSecrets(next,cur,{private:priv=false}={}){
 if(!next||typeof next!=='object'||Array.isArray(next)||!cur||typeof cur!=='object'||Array.isArray(cur))return next;
 const out={...next};
 for(const [k,v]of Object.entries(cur)){
  if((SECRET_KEYS.includes(k)||priv&&PRIVATE_KEY.test(k))&&!Object.hasOwn(next,k))out[k]=v;
  else if(Object.hasOwn(next,k)&&v&&typeof v==='object'&&!Array.isArray(v))out[k]=keepSecrets(next[k],v,{private:priv});
 }
 return out;
}
// 파일 만들기(문서 없이 — 시험에서 그대로). settings = GET settings 의 settings · modules = {키: config} · layout = 상황판 장면 · prefs = {열쇠: 글}
// 옛 판에서 만든 파일은 후원·좋아요 글이 autoSettings 에만 있다. 지금 감사 칸(thankSettings — 추천 설정이 만든 것 포함)이 있으면
// 그 칸이 이겨 파일의 글이 안 나가므로 그 칸에도 옮긴다. 엔진의 같은 함수: src/bot/greeting-rules.mjs carriedThanks (둘이 같은지는 시험이 본다)
export function carriedThanks(from,now){
 const auto=from?.autoSettings,mine=from?.thankSettings,base=mine||now?.thankSettings;
 if(!auto||!base)return null;
 const add=Object.fromEntries([['gift','gift'],['like','like'],['heart','like']]
  .filter(([key,old])=>!Object.hasOwn(mine||{},key)&&Object.hasOwn(base,key)&&Array.isArray(auto[old])).map(([key,old])=>[key,structuredClone(auto[old])]));
 return Object.keys(add).length?{...base,...add}:null;
}
export function buildSettingsFile({settings={},modules={},layout=null,prefs={},padAssignments,version='',now=new Date()}={}){
 const groups={};for(const [g,v]of Object.entries(settings||{}))if(Object.hasOwn(GROUP_NAMES,g))groups[g]=stripSecrets(v);
 const mods={};for(const k of MODULE_KEYS)if(modules?.[k]&&typeof modules[k]==='object')mods[k]=stripSecrets(modules[k],{private:true});
 const p={};for(const k of PREF_KEYS)if(typeof prefs?.[k]==='string')p[k]=prefs[k];
 return{format:SETTINGS_FORMAT,note:'먼치킨 설정 파일 — 청취자 기록은 들어 있지 않아요.',createdAt:now.toISOString(),version:String(version||''),settings:groups,modules:mods,board:layout&&typeof layout==='object'?layout:null,prefs:p,...(padAssignments?{padAssignments}:{})};
}
function readAssignments(value){
 const percent=n=>Number.isFinite(n)&&n>=0&&n<=100;
 if(!percent(value?.master)||!Array.isArray(value.pads)||value.pads.length!==8)throw Error(MOVE_TEXT.notFile);
 const pads=value.pads.map(row=>{
  if(row===null)return null;
  const clip=row?.audioClip;
  if(typeof row?.hash!=='string'||!(/^[a-f0-9]{64}$/).test(row.hash)||!percent(row.volume)||
     !Number.isFinite(clip?.start)||clip.start<0||clip.end!=null&&(!Number.isFinite(clip.end)||clip.end<=clip.start))throw Error(MOVE_TEXT.notFile);
  const audioClip={start:clip.start};
  if('end' in clip)audioClip.end=clip.end;
  for(const key of ['fade','recording'])if(typeof clip[key]==='boolean')audioClip[key]=clip[key];
  return {hash:row.hash,volume:row.volume,audioClip};
 });
 return {master:value.master,pads};
}
// 파일 읽기 → 고른 값(모르는 칸은 버린다) · 아니면 오류
export function parseSettingsFile(text){
 let v;try{v=JSON.parse(String(text||''));}catch{throw Error(MOVE_TEXT.notFile);}
 if(!v||typeof v!=='object'||v.format!==SETTINGS_FORMAT)throw Error(MOVE_TEXT.notFile);
 const settings={};for(const [g,x]of Object.entries(v.settings&&typeof v.settings==='object'?v.settings:{}))if(Object.hasOwn(GROUP_NAMES,g)&&x!==undefined)settings[g]=x;
 const modules={};for(const k of MODULE_KEYS)if(v.modules?.[k]&&typeof v.modules[k]==='object'&&!Array.isArray(v.modules[k]))modules[k]=v.modules[k];
 // 화면 설정: 목록 열쇠만 · 10만 자까지 · JSON 으로 적는 열쇠는 읽히는 것만(이상한 파일로 화면이 깨지지 않게)
 const prefs={};for(const k of PREF_KEYS)if(typeof v.prefs?.[k]==='string'&&v.prefs[k].length<=100000&&(!JSON_PREFS.includes(k)||jsonOk(v.prefs[k])))prefs[k]=v.prefs[k];
 const board=v.board&&typeof v.board==='object'&&!Array.isArray(v.board)?v.board:null;
 return{settings,modules,board,prefs,...(Object.hasOwn(v,'padAssignments')?{padAssignments:readAssignments(v.padAssignments)}:{}),createdAt:typeof v.createdAt==='string'?v.createdAt:'',version:typeof v.version==='string'?v.version:''};
}
// 바뀌는 것 목록(사람이 읽는 이름). cur = 지금 값(같은 모양) — 같은 묶음은 빼고 바뀌는 것만
export function settingsDiff(file,cur={}){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),out=[];
 for(const [g,v]of Object.entries(file.settings||{}))if(!same(stripSecrets(v),stripSecrets(cur.settings?.[g])))out.push(GROUP_NAMES[g]||g);
 for(const [k,v]of Object.entries(file.modules||{}))if(!same(stripSecrets(v,{private:true}),stripSecrets(cur.modules?.[k],{private:true})))out.push(MODULE_NAMES[k]+' 설정');
 if(file.board&&!same(file.board,cur.board))out.push('상황판 장면');
 if(file.padAssignments&&!same(file.padAssignments,cur.padAssignments))out.push('효과음판 F1~F8');
 const prefChanged=Object.entries(file.prefs||{}).filter(([k,v])=>cur.prefs?.[k]!==v).length;
 if(prefChanged)out.push(`화면 설정 ${prefChanged}가지`);
 return out;
}

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const readPrefs=()=>{const o={};for(const k of PREF_KEYS){try{const v=localStorage.getItem(k);if(v!==null)o[k]=v;}catch{}}return o;};
// 지금 값 모으기(파일 만들기·바뀌는 것 견주기에 같이 쓴다)
const botPads=()=>document.body.classList.contains('bot-new');
async function gatherNow(api,withPads=false){
 const [doc,lay,...mods]=await Promise.all([api('settings'),api('f/board/layout').catch(()=>null),...MODULE_KEYS.map(k=>api('modules/'+k).catch(()=>null))]);
 const modules={},revs={};MODULE_KEYS.forEach((k,i)=>{if(mods[i]?.config){modules[k]=mods[i].config;revs[k]=mods[i].revision;}});
 const now={doc,settings:doc?.settings||{},modules,revs,board:lay?.layout||null,prefs:readPrefs()};
 if(withPads&&botPads()){
  const {readPads,exportPads}=await import('./bot-new/pads.js');
  now.localPads=await readPads(api);
  now.padAssignments=await exportPads(now.localPads.deck);
 }
 return now;
}
async function matchPads(api,file,now){
 if(!file.padAssignments||!now.localPads)return null;
 const [{resolvePads},{savedSounds},defaults]=await Promise.all([import('./bot-new/pads.js'),import('./bot-new/audio.js'),api('sounds/defaults')]);
 const saved=[...savedSounds(now.settings),...savedSounds(file.settings)].map(x=>x.row);
 return resolvePads(file.padAssignments,[...now.localPads.deck.pads,...saved,...defaults.rows]);
}
const missingNote=keys=>keys?.length?keys.join(', ')+'에 쓸 소리가 이 PC에 없어 해당 칸만 비워요.':'';

let openDialog=null;
// 창 열기. api · fileApi{save(route,body)→Blob} · toast · status()(엔진 상태 — 기록·방송 관리)
export function openSettingsMove({api,fileApi=null,toast=()=>{},status=()=>globalThis.window?.junApp?.status?.()||null}={}){
 if(openDialog?.isConnected){openDialog.querySelector('button')?.focus();return openDialog;}
 const d=document.createElement('dialog');d.className='ask-dialog mk-feel wd-dialog sm-dialog';d.setAttribute('aria-labelledby','sm-title');
 const busy=()=>{const s=status();return Boolean(s&&(s.running||s.starting||s.stopping));};
 const fresh=()=>status()?.imported===false;
 d.innerHTML=`<h2 id="sm-title">${esc(MOVE_TEXT.title)}</h2>
 <section class="sm-part" aria-labelledby="sm-move-h"><h3 id="sm-move-h">${esc(MOVE_TEXT.moveH)}</h3><p class="muted">${esc(MOVE_TEXT.moveSub)}</p>
  <ol class="sm-steps">${MOVE_TEXT.moveSteps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
  <p class="sm-line">${esc(MOVE_TEXT.moves)}</p><p class="sm-line muted">${esc(MOVE_TEXT.notMoves)}</p>
  <div class="sm-acts"><button type="button" class="primary" data-sm="move">${esc(MOVE_TEXT.moveGo)}</button><span class="muted sm-note" data-sm-note="move" role="status"></span></div>
  <p class="sm-warn">${esc(MOVE_TEXT.moveWarn)}</p></section>
 <section class="sm-part" aria-labelledby="sm-file-h"><h3 id="sm-file-h">${esc(MOVE_TEXT.fileH)}</h3><p class="muted">${esc(MOVE_TEXT.fileSub)}</p>
  <p class="sm-line">${esc(MOVE_TEXT.fileHas)}</p><p class="sm-line muted">${esc(MOVE_TEXT.fileNot)}</p><p class="sm-line muted">${esc(MOVE_TEXT.fileNote)}</p>
  <div class="sm-acts"><button type="button" data-sm="get">${esc(MOVE_TEXT.fileGet)}</button><label class="sm-file"><input type="file" accept=".json,application/json" data-sm="put"><span>${esc(MOVE_TEXT.filePut)}</span></label></div>
  <div class="sm-preview" hidden></div></section>
 <div class="ask-actions"><button type="button" class="primary" data-sm="close">${esc(MOVE_TEXT.close)}</button></div>`;
 d.addEventListener('close',()=>{d.remove();if(openDialog===d)openDialog=null;});
 document.body.append(d);openDialog=d;
 const moveBtn=d.querySelector('[data-sm="move"]'),moveNote=d.querySelector('[data-sm-note="move"]'),preview=d.querySelector('.sm-preview');
 let saving=false;
 const paintMove=()=>{if(saving)return;const no=busy()?MOVE_TEXT.moveBusy:fresh()?MOVE_TEXT.moveFresh:'';moveBtn.disabled=Boolean(no);moveNote.textContent=no;};
 paintMove();
 const onStatus=()=>{if(!d.isConnected)return removeEventListener('jun-status',onStatus);paintMove();};
 addEventListener('jun-status',onStatus);
 const day=()=>new Date().toLocaleDateString('sv-SE');
 // 저장할 곳을 고르고 흘려 쓰는 일은 move-file.js 가 해요(새 봇 화면과 같이 써요).
 async function move(){
  if(saving)return;
  saving=true;moveBtn.disabled=true;
  try{
   const done=await saveMove({text:{making:MOVE_TEXT.moveMaking,saving:MOVE_TEXT.moveSaving,cut:MOVE_TEXT.moveCut},note:t=>{moveNote.textContent=t;},
    create:async()=>{await flushPreferences();return api('backups/create',{move:true,...(busy()?{live:true}:{})});},
    open:fileApi?.open&&(id=>fileApi.open('backups/export-file',{id})),save:fileApi?.save&&(id=>fileApi.save('backups/export-file',{id}))});
   if(done){moveNote.textContent='';toast(MOVE_TEXT.moveDone);}
  }catch(e){toast(e.message);}
  finally{saving=false;if(d.isConnected)paintMove();}
 }
 async function getFile(){
  try{
   await flushPreferences().catch(()=>{});
   const now=await gatherNow(api,true),version=globalThis.window?.junApp?.version||'';
   const file=buildSettingsFile({settings:now.settings,modules:now.modules,layout:now.board,prefs:now.prefs,padAssignments:now.padAssignments,version});
   saveBlob(new Blob([JSON.stringify(file,null,1)],{type:'application/json'}),`먼치킨 내 설정 ${day()}.json`);toast(MOVE_TEXT.fileSaved);
  }catch(e){toast(e?.message||'설정 파일을 만들지 못했어요.');}
 }
 async function putFile(f){
  preview.hidden=true;preview.innerHTML='';
  try{
   if(!f)return;if(f.size>FILE_MAX)throw Error('파일이 너무 커요(80MB까지).');
   const file=parseSettingsFile(await f.text());
   if(!botPads())delete file.padAssignments;
   const now=await gatherNow(api,!!file.padAssignments),list=settingsDiff(file,now);
   if(!list.length){toast('지금 설정과 같아요. 바뀌는 것이 없어요.');return;}
   const matched=await matchPads(api,file,now);
   if(matched?.missing.length)list.push(missingNote(matched.missing));
   preview._profile=now.localPads?.profile;
   preview.innerHTML=`<p><b>${esc(MOVE_TEXT.previewH)}</b>${file.createdAt?` <span class="muted">(${esc(new Date(file.createdAt).toLocaleDateString('ko-KR'))}에 받은 파일)</span>`:''}</p><ul>${list.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p class="muted">${esc(MOVE_TEXT.previewBackup)}</p>`
    +`<div class="sm-acts"><button type="button" data-sm="cancel">${esc(MOVE_TEXT.previewCancel)}</button><button type="button" class="primary" data-sm="apply">${esc(MOVE_TEXT.previewGo)}</button></div>`;
   preview.hidden=false;preview._file=file;preview.querySelector('[data-sm="apply"]').focus();
  }catch(e){toast(e?.message||MOVE_TEXT.notFile);}
 }
 async function apply(){
  const file=preview._file;if(!file)return;
  preview.querySelectorAll('button').forEach(b=>b.disabled=true);
  let started=false;
  try{
   await flushPreferences();
   await api('backups/create',busy()?{live:true}:{});
   const now=await gatherNow(api,!!file.padAssignments);
   if(preview._profile!==now.localPads?.profile)throw Error('연결한 기록이 바뀌었어요. 파일을 다시 골라 주세요.');
   const matched=await matchPads(api,file,now);
   started=true;
   const changes={};for(const [g,v]of Object.entries(file.settings))if(Object.hasOwn(now.settings,g)||GROUP_NAMES[g])changes[g]=keepSecrets(v,now.settings[g]);
   const thanks=carriedThanks(file.settings,now.settings);if(thanks)changes.thankSettings=thanks;
   if(Object.keys(changes).length)await api('settings',{changes,revision:now.doc.revision,groupRevisions:now.doc.groupRevisions});
   for(const [k,cfg]of Object.entries(file.modules))if(now.modules[k])await api('modules/'+k,{config:keepSecrets(cfg,now.modules[k],{private:true}),revision:now.revs[k]});
   if(file.board)await api('f/board/layout',{layout:file.board});
   if(matched){
    const {savePads}=await import('./bot-new/pads.js');
    await savePads(now.localPads.profile,matched.deck);
   }
   for(const [k,v]of Object.entries(file.prefs)){try{localStorage.setItem(k,v);}catch{}}
   await flushPreferences().catch(()=>{});
   toast([MOVE_TEXT.putDone,missingNote(matched?.missing)].filter(Boolean).join(' '));preview.hidden=true;preview._file=null;
   if(Object.keys(file.prefs).length)setTimeout(()=>{try{location.reload();}catch{}},900);
  }catch(e){toast(`${e?.message||'넣지 못했어요.'} ${started?MOVE_TEXT.putHalf:''}`.trim());preview.querySelectorAll('button').forEach(b=>b.disabled=false);}
 }
 d.addEventListener('click',e=>{
  const b=e.target?.closest?.('button');if(!b||!d.contains(b))return;
  const a=b.dataset.sm;
  if(a==='close')d.close();else if(a==='move')void move();else if(a==='get')void getFile();
  else if(a==='cancel'){preview.hidden=true;preview._file=null;}else if(a==='apply')void apply();
 });
 d.querySelector('[data-sm="put"]').addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';void putFile(f);});
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}
