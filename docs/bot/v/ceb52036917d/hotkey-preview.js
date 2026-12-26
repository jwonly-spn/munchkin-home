// 내 명령어 미리 보기(2026-12-12 대격변 묶음 5 "명령어 만들기" — 기획서 "내 !명령어(답 채팅, 효과음)를 만들고 바로 미리 봐요").
// 인사·소리 › 단축 명령어 화면 아래 칸: 청취자A 가 명령어를 치면 봇이 무엇을 답하고 어떤 소리가 나는지 채팅 모양으로 보여 준다.
//  화면에만 보이는 글 — 채팅으로 보내지도, 소리를 저절로 틀지도 않는다(▶ 듣기는 DJ 가 누를 때만, 같은 화면의 미리 듣기 단추와 같은 길).
//  예시 이름은 지어낸 것(청취자A · DJ 먼치). 문서 없이 도는 함수 — 시험에서 그대로 부른다.
import {exampleText,EXAMPLE_VALUES} from './phrase-example.js';

export const PREVIEW_VALUES=Object.freeze({...EXAMPLE_VALUES,nickname:'청취자A',user:'청취자A',유저:'청취자A',host_nickname:'먼치'});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PERM={all:'',manager:'DJ·매니저만 쓸 수 있어요',dj:'DJ만 쓸 수 있어요'};
const trig=t=>{const s=String(t??'').trim();return s?(s.startsWith('!')?s:'!'+s):'';};

// 미리 볼 줄 고르기 칸 + 채팅 모양. rows = draft.hotkeys, pick = 고른 줄 번호(없으면 첫 줄)
export function hotkeyPreviewHtml(rows,pick=0){
 const list=(Array.isArray(rows)?rows:[]).map((r,i)=>({r,i})).filter(({r})=>trig(r?.trigger));
 if(!list.length)return '<p class="hk-empty">명령어를 하나 만들면 여기서 어떻게 답하는지 바로 볼 수 있어요.</p>';
 const cur=list.find(x=>x.i===pick)||list[0],r=cur.r,name=trig(r.trigger);
 const options=list.map(({r:x,i})=>`<option value="${i}"${i===cur.i?' selected':''}>${esc(trig(x.trigger))}</option>`).join('');
 const reply=String(r.response??'').trim(),extras=(Array.isArray(r.extraMsgs)?r.extraMsgs:[]).filter(x=>x&&x.enabled!==false&&String(x.text??'').trim());
 const lines=[];
 lines.push(`<div class="hk-line hk-them"><b>청취자A</b><span>${esc(name)}</span></div>`);
 if(reply)lines.push(`<div class="hk-line hk-bot"><b>봇</b><span>${esc(exampleText(reply,{values:PREVIEW_VALUES}))}</span></div>`);
 for(const x of extras){const d=Math.max(0,Number(x.delay)||0);lines.push(`<div class="hk-line hk-bot"><b>봇</b><span>${esc(exampleText(x.text,{values:PREVIEW_VALUES}))}</span><i>${d?d+'초 뒤':'바로 이어서'}</i></div>`);}
 if(r.audioData)lines.push(`<div class="hk-line hk-sound"><span>♪ ${esc(String(r.fileName||'소리').replace(/\.[A-Za-z0-9]{2,5}$/,''))} 소리가 나요</span><button type="button" data-hk-listen="hotkeys.${cur.i}">▶ 듣기</button></div>`);
 if(!reply&&!extras.length&&!r.audioData)lines.push('<div class="hk-line hk-note">답할 말이나 소리를 넣으면 여기 보여요.</div>');
 const notes=[r.enabled===false?'지금은 꺼져 있어요.':'',PERM[r.perm||'all']||'',Number(r.cooldown)>0?`한 사람이 ${Number(r.cooldown)}초에 한 번 쓸 수 있어요.`:''].filter(Boolean);
 return `<label class="hk-pick"><span>미리 볼 명령어</span><select data-hk-pick aria-label="미리 볼 명령어">${options}</select></label><div class="hk-chat" role="group" aria-label="${esc(name)} 미리 보기">${lines.join('')}</div>${notes.length?`<p class="hk-notes">${notes.map(esc).join('<br>')}</p>`:''}`;
}

// 원본 파일이나 클립보드를 자동으로 읽지 않는다. 사용자가 붙인 이름과 답장만 초안으로 넘긴다.
export function reviewHotkeys(source,existing=[],catalog=[]){
 const nameOf=s=>'!'+String(s||'').trim().replace(/^!/,'');
 const used=new Set(existing.map(row=>nameOf(row.trigger)));
 const other=new Set(catalog.filter(r=>r.page!=='hotkeys'&&(r.enabled||r.reserved)).map(r=>r.name));
 const seen=new Set(),rows=[];
 for(const [index,line] of source.split(/\r\n?|\n/).entries()){
  if(!line.trim())continue;
  const cells=line.split('\t');
  const pair=cells.length>1?[line,cells[0].trim(),cells[1]]:line.trimStart().match(/^(![^\s!=:]+)(?: *(?:→|=|:) *| +)(.*)$/u);
  const trigger=pair?nameOf(pair[1]):'';
  const response=(pair?.[2]||'').trim().replaceAll('{{user.nickname}}','{nickname}')
   .replaceAll('{{dj.nickname}}','{host_nickname}').replaceAll('{이름}','{nickname}');
  let reason='';
  if(cells.length>2)reason='이름과 답장 두 칸만 붙여 주세요.';
  else if(!pair||!/^!?[^\s!]+$/.test(pair[1]))reason='!명령어 다음에 답장을 적어 주세요.';
  else if(!response)reason='답장이 비었어요.';
  else if(trigger.length>100||response.length>10000)reason='명령어는 100자, 답장은 10,000자까지예요.';
  else if(/\{\{|\}\}/.test(response))reason='옮길 수 없는 변수를 직접 바꿔 주세요.';
  else if(used.has(trigger))reason='내 명령어에 이미 있어요.';
  else if(seen.has(trigger))reason='위에서 같은 이름을 썼어요.';
  if(!reason)seen.add(trigger);
  const conflict=other.has(trigger);
  rows.push({line:index+1,trigger,response,reason,conflict,
   sample:exampleText(response,{values:PREVIEW_VALUES})});
 }
 return rows;
}

export function importCapacity(draft){
 return {room:Math.max(0,1000-draft.hotkeys.length),note:''};
}

export function importResult(count,limited,invalid,other){
 const reasons=[];
 if(limited)reasons.push('입력 한도 초과 '+limited+'개 제외');
 if(invalid)reasons.push('중복·입력 오류 '+invalid+'개 제외');
 if(other)reasons.push('선택하지 않은 '+other+'개 제외');
 return [count+'개 옮김',...reasons].join(' · ');
}

export const importSources=[
 ['guni','구니',''],
 ['edibot','에디봇','애청지수·룰렛·실드'],
 ['zizi','ZIZI','애청지수·룰렛·실드'],
 ['edinyang','에디냥','명령어·인사·애청지수·룰렛·실드·펀딩'],
 ['other','그 밖의 봇','']
];

function chooseImport(box,records,paste){
 const dialog=document.createElement('dialog');
 dialog.className='hk-source';dialog.ariaLabel='다른 봇에서 데이터 가져오기';
 dialog.innerHTML='<h2>다른 봇에서 데이터 가져오기</h2><p>어느 봇을 사용하셨나요?</p>';
 for(const [kind,name,data] of importSources){
  const button=document.createElement('button');
  button.type='button';
  button.innerHTML='<b>'+name+'</b><span>'+(records&&data?data+(kind==='edinyang'?' · 설정 파일':' · 이 PC'):'명령어 · 붙여넣기')+'</span>';
  button.onclick=()=>{dialog.close();if(records&&data)void records(kind);else paste(name);};
  dialog.append(button);
 }
 const hint=document.createElement('p');
 hint.textContent=records?'에디봇 통장은 처음 설정할 때 전체 기록을 옮긴 경우에만 가져올 수 있어요.':'명령어 이름과 답장만 붙여 넣을 수 있어요.';
 const close=document.createElement('button');close.type='button';close.textContent='닫기';close.onclick=()=>dialog.close();
 dialog.append(hint,close);dialog.onclose=()=>dialog.remove();
 box.after(dialog);dialog.showModal();
}

export function mountHotkeyImport(box,{draft,plan,api,apply,records}){
 box.innerHTML='<summary>다른 봇에서 데이터 가져오기</summary>'+
  '<p>한 줄에 하나씩 <b>!명령어 답장</b>을 붙여 넣으세요. 표에서 두 칸을 복사해도 돼요.</p>'+
  '<p class="hk-room"></p>'+
  '<textarea rows="3" spellcheck="false" aria-label="옮길 명령어와 답장" placeholder="!선곡 오늘은 잔잔한 곡을 들어요.&#10;!반가워 {{user.nickname}}님, 반가워요!"></textarea>'+
  '<p>이름과 답장만 옮겨요. 모두가 쓸 수 있으니 권한과 소리는 저장 전에 따로 맞춰 주세요.</p>'+
  '<div class="hk-checks"></div><div class="hk-apply"><span role="status"></span><button type="button" class="primary" disabled>목록에 넣기</button></div>';
 const field=box.querySelector('textarea'),list=box.querySelector('.hk-checks');
 const summary=box.querySelector('summary');
 summary.onclick=event=>{
  if(box.open)return;
  event.preventDefault();
  chooseImport(box,records,name=>{
   box.open=true;field.ariaLabel=name+' 명령어와 답장';field.focus();
  });
 };
 const button=box.querySelector('button'),status=box.querySelector('[role=status]');
 let catalog=[],loaded=false,failed=false,picks=[];
 const current=()=>[...draft.hotkeys,...(draft.commands||[])];
 const choices=new Map();
 const capacity=()=>importCapacity(draft,plan());
 const room=()=>capacity().room;
 const available=box.querySelector('.hk-room');
 const selected=()=>picks.filter(p=>p.check.checked);
 function limitSkips(){
  if(selected().length!==room())return 0;
  return picks.filter(({row,check})=>!check.checked&&!row.reason&&!row.conflict&&choices.get(row.trigger)!==false).length;
 }
 function count(){
  const n=selected().length;
  const {note}=capacity();
  available.textContent=note;available.hidden=!note;
  const limited=limitSkips();
  status.textContent=(failed?'다른 기능과의 겹침은 저장할 때 확인해요. ':'')+
   (n>room()?'넣을 줄을 '+room()+'개까지 골라 주세요. ':n+'개 선택 · 저장 전 미리 보기')+
   (limited?' · 입력 한도 초과 '+limited+'개 제외':'');
  button.disabled=!n||n>room()||!loaded;
 }
 function draw(){
  list.replaceChildren();picks=[];
  const rows=reviewHotkeys(field.value,current(),catalog);
  if(!rows.length)choices.clear();
  let left=room()-rows.filter(row=>!row.reason&&choices.get(row.trigger)).length;
  for(const row of rows){
   const label=document.createElement('label'),check=document.createElement('input');
   const name=document.createElement('b'),message=document.createElement('span');
   check.type='checkbox';check.disabled=!!row.reason;
   const manual=choices.get(row.trigger);
   check.checked=!row.reason&&(manual??(!row.conflict&&left>0));
   if(check.checked&&manual===undefined)left--;
   check.onchange=()=>{choices.set(row.trigger,check.checked);count();};
   name.textContent=row.line+'행 '+row.trigger;
   message.textContent=row.reason||(row.conflict?'다른 기능과 이름이 같아요. ':'')+row.sample;
   label.className=row.reason?'skip':row.conflict?'overlap':'';
   label.append(check,name,message);list.append(label);picks.push({row,check});
  }
  count();
 }
 box.ontoggle=async()=>{
  if(!box.open||loaded)return;
  try{catalog=(await api('command-help')).rows||[];}catch{failed=true;}
  loaded=true;draw();
 };
 field.oninput=draw;
 // 아래 편집기에서 이름을 고친 경우에도 이미 있는 명령어를 새로 넣지 않는다.
 field.onfocus=draw;
 button.onclick=()=>{
  count();if(button.disabled)return;
  const latest=reviewHotkeys(field.value,current(),catalog);
  if(picks.some((p,i)=>p.check.checked&&latest[i]?.reason)){draw();return;}
  const values=selected().map(({row:{trigger,response}})=>({trigger,response}));
  const limited=limitSkips(),invalid=picks.filter(p=>p.row.reason).length;
  apply(values,{limited,invalid,other:picks.length-values.length-limited-invalid});
 };
 count();
}
