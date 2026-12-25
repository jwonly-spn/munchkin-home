// 출석 규칙 날짜 갈래(attend-mode.js): 정한 날 전에는 옛 글
import {attendOld} from './attend-mode.js';
import {mountRecordFinder} from './record-finder.js';
// Dashboard panel: import 애청지수 and roulette records from EdiBot or ZIZI (found on this PC),
// or from 에디냥 (a web bot — the DJ picks its settings export file, which also carries greetings, commands and settings).
// compact: records already exist, so the panel folds into one line at the bottom.
export const EDINYANG_MAX_BYTES=20*1024*1024;
// 2026-11-30 문의(DJ 가 다른 PC 백업 파일을 이 칸에 넣어 "20MB까지"에 막힘): 먼치킨 백업 파일(.munchkin · 예전 판 .json)이면
//  크기보다 먼저 알아보고 백업 창으로 안내한다. 파일 첫머리만 읽는다(새 파일 "JUNBAK2" · 예전 파일 {"format": "jun-backup-v1").
export const BACKUP_HINT='<p class="error">이 파일은 먼치킨 백업 파일이에요.<br>왼쪽 [설정] › 백업·설정 이사 › [백업] › "PC를 바꿀 때 (백업 파일 가져오기)"에서 넣어 주세요.</p>';
export async function isMunchkinBackup(file){
 if(/\.munchkin$/i.test(String(file?.name||'')))return true;
 try{const head=await file.slice(0,80).text();return head.startsWith('JUNBAK2\n')||/^﻿?\s*\{\s*"format"\s*:\s*"jun-backup-v\d+"/.test(head);}catch{return false;}
}
// 두 번 눌러 확인한다(가져온 기록은 먼치킨 기록에 더해져 되돌리려면 백업 복원이 필요하다). 5초 안에 다시 누르지 않으면 처음으로 돌아간다. 실패하면 알리고 단추를 되돌린다.
// 여러 번 가져올 수 있다(2026-10-09). 이미 가져온 것과 똑같은 기록만 엔진이 막는다(미리 보기의 blocked).
function twoStep(button,label,run,toast){
 if(!button)return;
 let armed=0,timer=null;
 button.onclick=async()=>{
  if(Date.now()-armed>5000){armed=Date.now();button.textContent='먼치킨 기록에 더해져요 · 한 번 더 누르면 가져와요';clearTimeout(timer);timer=setTimeout(()=>{armed=0;if(!button.disabled)button.textContent=label;},5000);return;}
  clearTimeout(timer);button.disabled=true;button.textContent='가져오는 중…';
  try{await run();}catch(e){toast(e.message);armed=0;button.disabled=false;button.textContent=label;}
 };
}
// 애청지수·룰렛 수(에디봇·ZIZI·에디냥 같은 모양)
export function countsHtml(p,{escape,num}){
 const l=p.listeners||{},r=p.roulettes||{};
 return `${(p.warnings||[]).map(w=>`<p><b>⚠ ${escape(w)}</b></p>`).join('')}
    ${p.blocked?`<p><b>${escape(p.blocked)}</b></p>`:''}
    <p><b>애청지수 ${num(l.total)}명</b> · 새로 추가 ${num(l.added)}명 · 이미 있는 청취자와 합치기 ${num(l.matched)}명${l.unresolved?` · 고유닉을 알 수 없어 제외 ${num(l.unresolved)}명`:''}</p>
    <p>경험치 합계 ${num(l.exp)} · 복권 ${num(l.lotto)}장</p>
    <p><b>룰렛</b> 새로 추가 ${(r.added||[]).map(x=>escape(x.name)+(x.command?` (${escape(x.command)})`:'')).join(', ')||'없음'}${r.merged?.length?` · 같은 이름 룰렛에 합치기 ${r.merged.map(escape).join(', ')}`:''}</p>
    <p>룰렛 기록 ${num(r.users)}명 · 룰렛권 ${num(r.tickets)}장 · 보관함 ${num(r.keeps)}개${p.shield!=null?` · 실드 ${num(p.shield)}개`:''}</p>`;
}
const AUTO_NAMES={join:'입장 인사',leave:'퇴장 인사',like:'좋아요 감사 인사',gift:'후원 감사 인사',repeat:'반복 메시지'};
// 에디냥 미리 보기: 봇 설정(인사·명령어·애청지수 설정·펀딩)과 옮기지 않는 것. 청취자 이름은 없다(수만).
export function edinyangHtml(p,{escape,num}){
 const s=p.settings||{},n=p.notes||{},lines=[];
 for(const [type,v]of Object.entries(s.auto||{}))lines.push(v.exists?`${AUTO_NAMES[type]||type}: 먼치킨에 이미 적어 둔 인사가 있어 그대로 둬요(에디냥 ${num(v.rows)}줄은 옮기지 않아요)`:`${AUTO_NAMES[type]||type} ${num(v.add)}줄${type==='repeat'?' — 간격을 확인하고 켜 주세요(꺼 둔 채로 옮겨요)':''}`);
 if(s.greetings?.rows)lines.push(`지정 인사 ${num(s.greetings.add)}개 추가${s.greetings.exists?` · 이미 지정 인사가 있는 고유닉 ${num(s.greetings.exists)}개는 그대로`:''}`);
 if(s.hotkeys?.rows)lines.push(`단축 명령어 ${num(s.hotkeys.add)}개 추가${s.hotkeys.exists?` · 같은 이름이 이미 있는 ${num(s.hotkeys.exists)}개는 그대로`:''}`);
 // 먼치킨 기능과 이름이 겹쳐 빠진 명령어: 어느 기능의 이름인지와 옮기는 길(2026-12-23)
 if(s.hotkeys?.taken?.length){
  const by={};for(const name of s.hotkeys.taken)(by[s.hotkeys.takenBy?.[name]||'먼치킨']??=[]).push(name);
  lines.push(`못 옮기는 명령어 ${num(s.hotkeys.taken.length)}개: ${Object.entries(by).map(([who,names])=>`${names.map(escape).join(', ')}(${escape(who)})`).join(' · ')}<br>괄호 안 기능이 이미 쓰는 이름이에요. 가져온 뒤 [내 명령어]에서 다른 이름으로 만들면 쓸 수 있어요.`);
 }
 if(s.act?.rows)lines.push(`애청지수 설정 ${num(s.act.set)}칸을 에디냥 값으로${s.act.kept?` · 먼치킨에서 바꾼 ${num(s.act.kept)}칸은 그대로`:''}${s.act.taken?.length?` · 다른 기능과 이름이 겹친 명령어는 먼치킨 이름 그대로: ${s.act.taken.map(escape).join(', ')}`:''}`);
 if(s.fundings?.rows)lines.push(`펀딩 ${num(s.fundings.add)}개 추가${s.fundings.exists?` · 같은 제목 ${num(s.fundings.exists)}개는 그대로`:''}`);
 if(s.fundingOptions?.set||s.fundingOptions?.taken?.length)lines.push(`펀딩 안내 ${num(s.fundingOptions.set)}칸${s.fundingOptions.taken?.length?` · 겹친 명령어 이름은 그대로: ${s.fundingOptions.taken.map(escape).join(', ')}`:''}`);
 const notes=[];
 if(n.soundLost)notes.push(`소리 ${num(n.soundLost)}개는 파일 이름·주소만 있어 옮기지 못해요. 먼치킨에서 소리 파일을 다시 넣어 주세요.`);
 if(n.unknownWords)notes.push(`문구 ${num(n.unknownWords)}줄에 먼치킨이 채우지 않는 {…} 글자가 있어요. 그대로 옮기니 한 번 확인해 주세요.`);
 if(n.prefixMatch)notes.push(`앞부분만 맞아도 답하던 명령어 ${num(n.prefixMatch)}개는 먼치킨에서 이름이 같을 때만 답해요.`);
 if(n.scopeGuess)notes.push(`권한을 알 수 없는 명령어 ${num(n.scopeGuess)}개는 DJ만 쓰게 옮겨요.`);
 if(n.badRows||n.duplicates)notes.push(`형식이 맞지 않거나 겹친 줄 ${num((n.badRows||0)+(n.duplicates||0))}개는 뺐어요.`);
 const skipped=p.skipped||[];
 return `${s&&lines.length?`<p><b>봇 설정</b> <span class="muted">· 지금 쓰는 콘텐츠에 들어가요</span></p><ul>${lines.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}
    ${notes.map(t=>`<p class="muted">${t}</p>`).join('')}
    ${skipped.length?`<details><summary>옮기지 않는 것 ${num(skipped.length)}가지</summary><ul>${skipped.map(x=>`<li>${escape(x.label)}${x.count!=null?` ${num(x.count)}`:''} — ${escape(x.reason)}</li>`).join('')}</ul></details>`:''}
    <p class="muted">가져온 청취자 기록은 에디냥의 고유닉으로 저장돼요. 스푼 연결로 받은 청취자는 채팅에 "!기록연결 내고유닉"으로 신청하고, 청취자 › 기록 잇기에서 DJ가 이어 주면 그 기록과 지정 인사를 그대로 써요. 빠르게 잇는 도우미는 닉네임이 같은 기록을 후보로만 보여 줘요(저절로 잇지 않아요).</p>`;
}
// lazy(송출 한 창 12 고치기 1 — 2026-12-06 조정자): 송출 창 안 먼치킨 화면(?embed=1)은 가져오기 길(migrate — 다른 봇 기록을 읽어 먼치킨 기록에 더함)이
//  먼치킨 창 전용(막힌 길)이라, 홈을 열 때 저절로 묻지 않는다(묻으면 DJ 가 아무것도 안 했는데 "먼치킨 창에서 할 수 있어요" 줄이 떴다).
//  접힌 줄만 두고 DJ 가 펼칠 때 한 번 묻는다 — 막히면 그때 그 줄([먼치킨 창 열기])이 뜨고, 열리면(앞으로 길을 열면) 지금처럼 그린다.
const LAZY_SUMMARY='<summary><b>다른 봇 기록 가져오기</b> <span class="muted">에디봇·ZIZI·에디냥 · 예전 기록을 옮길 때만 열어 주세요</span></summary>';
export async function installMigration({root,compact=false,lazy=false,api,escape,num,toast,onDone}){
 if(!root)return;
 if(lazy){
  root.innerHTML=`<details class="panel migration-compact">${LAZY_SUMMARY}<p class="muted">다른 봇 기록 가져오기는 먼치킨 창에서 할 수 있어요.</p></details>`;
  const fold=root.querySelector?.('details');
  fold?.addEventListener('toggle',()=>{
   if(!fold.open||fold.dataset.asked)return;
   fold.dataset.asked='1';
   void installMigration({root,compact:true,api,escape,num,toast,onDone}).then(()=>{const again=root.querySelector?.('details');if(again&&again!==fold)again.open=true;}).catch(()=>{});
  });
  return;
 }
 let sources;try{sources=await api('migrate/sources');}catch{return;}
 const rows=sources.rows||[],usable=rows.filter(r=>!r.error),$=s=>root.querySelector?.(s);
 const local=rows.length?`${rows.length>1?'<p class="notice">두 프로그램 기록이 모두 있어요. 하나씩 골라서 가져와 주세요. ZIZI가 에디봇 기록을 옮겨 받았다면 둘 다 가져올 때 그 몫이 두 번 더해지니, 보통은 <b>나중에 쓴 프로그램 하나만</b> 가져오면 돼요.</p>':''}
  <div class="toolbar" role="radiogroup" aria-label="가져올 프로그램">${rows.map(r=>`<label><input type="radio" name="migrate-source" value="${escape(r.kind)}" ${r.error?'disabled':''} ${usable[0]===r?'checked':''}> <b>${escape(r.label)}</b> ${r.error?`<span class="muted">· ${escape(r.error)}</span>`:`<span class="muted">· 청취자 ${num(r.listeners)}명 · 룰렛 ${num(r.roulettes)}개</span>`}</label>`).join('')}</div>
  <button id="migrate-preview" class="primary" ${usable.length?'':'disabled'}>가져올 내용 확인</button><div id="migrate-body" aria-live="polite"></div>`
  :(compact?'':'<p class="muted migration-none">에디봇·ZIZI 기록이 이 PC에 없어요.</p>');
 // 에디냥은 이 PC 에 기록 폴더가 없다: 에디냥에서 내려받은 설정 파일을 고른다(파일은 이 PC 안에서만 읽는다).
 const upload=`<div class="migration-file"><p><b>에디냥</b> <span class="muted">에디냥에서 내려받은 설정 파일(에디냥_설정_….json)을 골라 주세요. 애청지수·룰렛·실드와 인사·단축 명령어·애청지수 설정·펀딩을 옮겨요.</span></p>
  <div class="toolbar"><input type="file" id="edinyang-file" accept=".json,application/json" aria-label="에디냥 설정 파일"><button id="edinyang-preview" type="button" disabled>가져올 내용 확인</button></div><div id="edinyang-body" aria-live="polite"></div></div>`;
 root.innerHTML=(compact?`<details class="panel migration-compact">${LAZY_SUMMARY}`:`<section class="panel"><h2>다른 봇 기록 가져오기</h2>`)+`
  <p class="calm-note" title="누르면 다 보여요">에디봇·ZIZI·에디냥에서 쓰던 애청지수(경험치·복권${attendOld()?'·출석':''}·채팅·하트)와 룰렛(룰렛·룰렛권·보관함)을 먼치킨으로 옮겨요. 원래 프로그램의 기록은 바뀌지 않아요. 이미 있는 청취자는 기록을 더하고, 레벨은 먼치킨 방식으로 다시 계산해요. 한 번 가져온 뒤에도 다른 봇이나 새로 받은 파일의 기록을 또 가져올 수 있어요. 이미 가져온 것과 똑같은 기록만 두 번 더해지지 않게 막아요.</p>
  ${local}${upload}<div data-record-finder></div>`+(compact?'</details>':'</section>');
 // 긴 안내(2026-11-07 화면 정리): 두 줄만 보이고 누르면 다 보인다(calm.css .calm-note)
 root.querySelectorAll?.('.calm-note').forEach(p=>p.addEventListener('click',()=>p.classList.toggle('open')));
 const done=async(d)=>{toast(`${d.label}에서 청취자 ${num(d.listeners)}명, 룰렛 기록 ${num(d.rouletteUsers)}명${d.settings?', 인사·명령어·설정':''}을 가져왔어요.`);await onDone?.();};
 mountRecordFinder($('[data-record-finder]'),async(info,out)=>{
  const viaFile=info.kind!=='edinyang',route=viaFile?'migrate/files':'migrate/edinyang';
  const payload=viaFile?{kind:info.kind,files:info.files}:{text:info.text};
  payload.sections=info.sections;
  const p=await api(route+'/preview',payload);
  if(!out.isConnected)return;
  out.innerHTML='<div class="rfCard">'+countsHtml(p,{escape,num})+(viaFile?'':edinyangHtml(p,{escape,num}))+
   '<p>가져오기 직전에 현재 기록을 백업해요. 기존 청취자의 수량에는 더해져요.</p><div class="rfActions">'+
   '<button type="button" class="primary" data-import-picked '+(p.blocked?'disabled':'')+'>기록 가져오기</button>'+
   '<button type="button" data-rf="back">다시 고르기</button></div></div>';
  const commit=out.querySelector('[data-import-picked]');
  twoStep(commit,'기록 가져오기',async()=>{
   const container=out.closest('[data-record-finder]');container.inert=true;
   try{
    const result=await api(route,{...payload,fingerprint:p.fingerprint});
    if(info.format==='CSV')result.label='청취자 CSV';
    await done(result);
   }
   finally{container.inert=false;}
  },toast);
  out.scrollIntoView({block:'nearest'});
 });
 // ── 이 PC 의 에디봇·ZIZI ──
 const body=$('#migrate-body'),kind=()=>$('input[name="migrate-source"]:checked')?.value,preview=$('#migrate-preview');
 if(preview)preview.onclick=async()=>{
  body.innerHTML='<p class="muted">기록을 읽고 있어요.</p>';
  try{
   const p=await api('migrate/preview?kind='+encodeURIComponent(kind()));
   body.innerHTML=`<div class="notice">${countsHtml(p,{escape,num})}
    <p class="muted">가져오기 전에 ${escape(p.label)}를 꺼 주세요. 가져오기 직전에 먼치킨 기록을 저절로 백업하고, 문제가 생기면 그 백업으로 되돌려요. 가져온 룰렛은 룰렛 화면에서 보고 고칠 수 있어요.</p>
    <button id="migrate-commit" class="primary" ${p.blocked?'disabled':''}>${escape(p.label)} 기록 가져오기</button></div>`;
   const button=body.querySelector('#migrate-commit');
   twoStep(button,`${p.label} 기록 가져오기`,async()=>done(await api('migrate',{kind:p.kind,fingerprint:p.fingerprint})),toast);
  }catch(e){body.innerHTML=`<p class="error">${escape(e.message)}</p>`;}
 };
 // ── 에디냥 설정 파일 ──
 const file=$('#edinyang-file'),filePreview=$('#edinyang-preview'),fileBody=$('#edinyang-body');
 if(!file||!filePreview)return;
 let text=null;
 file.onchange=()=>{text=null;fileBody.innerHTML='';filePreview.disabled=!file.files?.length;};
 filePreview.onclick=async()=>{
  const picked=file.files?.[0];if(!picked)return;
  if(await isMunchkinBackup(picked)){fileBody.innerHTML=BACKUP_HINT;return;}
  if(picked.size>EDINYANG_MAX_BYTES){fileBody.innerHTML='<p class="error">파일이 너무 커요. 에디냥 설정 파일은 20MB까지 받을 수 있어요.</p>';return;}
  fileBody.innerHTML='<p class="muted">파일을 읽고 있어요.</p>';
  try{
   text=await picked.text();
   const p=await api('migrate/edinyang/preview',{text});
   fileBody.innerHTML=`<div class="notice">${countsHtml(p,{escape,num})}${edinyangHtml(p,{escape,num})}
    <p class="muted">가져오기 직전에 먼치킨 기록을 저절로 백업하고, 문제가 생기면 그 백업으로 되돌려요. 먼치킨에 이미 있는 인사·명령어·설정은 그대로 두고 없는 것만 더해요.</p>
    <button id="edinyang-commit" class="primary" ${p.blocked?'disabled':''}>에디냥 기록 가져오기</button></div>`;
   twoStep(fileBody.querySelector('#edinyang-commit'),'에디냥 기록 가져오기',async()=>done(await api('migrate/edinyang',{text,fingerprint:p.fingerprint})),toast);
  }catch(e){fileBody.innerHTML=`<p class="error">${escape(e.message)}</p>`;}
 };
}
