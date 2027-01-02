// 다른 봇 기록 옮겨 오기(먼치킨 봇, 2026-12-23): 구니는 명령어 붙여 넣기, 에디봇 · ZIZI는 이 PC의 기록이나 고른 파일, 에디냥은 내보낸 파일.
//  읽기 · 셈 · 백업은 이미 있는 길(/api/bot/migrate/*)이 해요. 무무의 같은 창과 순서가 같아요: 봇 고르기 → 가져올 내용 확인 → 옮겨 오기.
import {api} from '../bbang/api.js';
import {ico} from '../bbang/icons.js';
import {$,dialog,errorText,esc,notify} from '../bbang/ui/common.js';
import {reviewHotkeys} from '../hotkey-preview.js';
import {mountRecordFinder} from '../record-finder.js';
import {BACKUP_HINT,EDINYANG_MAX_BYTES,countsHtml,edinyangHtml,isMunchkinBackup} from '../migration-ui.js';
import {button,num} from './mumu-import.js';

const BOTS={guni:'구니',edibot:'에디봇',edinyang:'에디냥',zizi:'ZIZI'},put={escape:esc,num};
const KEPT='내 명령어에 이미 있어요.';

export function openOther({ctx,active,changed}){
 const box=dialog('다른 봇 기록 옮겨 오기','<section tabindex="-1"></section><p role="status"></p>','moveDialog mumuMove'),body=$('section',box),status=$('[role=status]',box);
 const valid=()=>active()&&box.open;
 let kind='guni',busy=false,sources=null,job=null;

 function draw(){
  job=null;status.textContent='';
  const found=sources?.find(r=>r.kind===kind);
  body.innerHTML=`<div class="moveTabs">${Object.entries(BOTS).map(([k,name])=>button('bot:'+k,name,'',`aria-pressed="${k===kind}"`)).join('')}</div>`+
   (kind==='guni'?'<label>명령어와 답장을 한 줄에 하나씩 붙여 넣어 주세요.<textarea rows="6" placeholder="!인사 안녕하세요" aria-label="명령어와 답장"></textarea></label>':
    kind==='edinyang'?'<label>에디냥에서 내보낸 설정 파일을 골라 주세요.<input type="file" accept=".json,application/json" aria-label="에디냥 설정 파일"></label>':
    `<p>${!sources?'이 PC에서 찾고 있어요.':!found?`이 PC에서 ${BOTS[kind]} 기록을 찾지 못했어요.${window.studioWindow?.recordFinder?' 아래에서 직접 골라 주세요.':''}`:found.error?esc(found.error):`이 PC에서 ${BOTS[kind]} 기록을 찾았어요.<br>청취자 ${num(found.listeners)}명 · 룰렛 ${num(found.roulettes)}개`}</p>`)+
   (['guni','edinyang'].includes(kind)||found&&!found.error?button('check','가져올 내용 확인','primary'):'')+'<div data-record-finder></div>';
  mountRecordFinder($('[data-record-finder]',body),async info=>{
   const files=info.kind!=='edinyang',path='migrate/'+(files?'files':'edinyang');
   const data={...(files?{kind:info.kind,files:info.files}:{text:info.text}),sections:info.sections};
   await check(path,data,await api('/api/bot/'+path+'/preview',data),info.format==='CSV'?'청취자 CSV':null);
  });
 }
 // 가져올 내용을 보여 주고, 누르면 그 내용 그대로(지문이 같을 때만) 가져온다
 function check(path,data,p,label){
  if(!valid())return;
  job=async()=>{
   const d=await api('/api/bot/'+path,{...data,fingerprint:p.fingerprint});
   return `${label||d.label} · 청취자 ${num(d.listeners)}명 · 룰렛 기록 ${num(d.rouletteUsers)}명${d.settings?' · 인사와 명령어':''}`;
  };
  confirm(countsHtml(p,put)+(path.endsWith('edinyang')?edinyangHtml(p,put):'')+'<p class="mmText">지금 있는 청취자에게는 더해져요. 가져오기 전에 봇 기록을 저절로 백업해요. 원래 봇의 기록은 바뀌지 않아요.</p>',!!p.blocked);
 }
 function confirm(html,blocked=false){
  status.textContent='';
  body.innerHTML=`<div class="mmReport">${html}</div><div class="buttons row">${button('back','다시 고르기')+button('bring','옮겨 오기','primary',blocked?'disabled':'')}</div>`;
  body.focus();
 }
 async function guni(){
  const id=ctx.bot.accountId,text=$('textarea',body).value;
  const [doc,catalog]=await Promise.all([api('/api/bot/settings?dj='+id),api('/api/bot/command-help?dj='+id)]);
  if(!valid())return;
  if(doc.accountId!==id)throw Error('방송 계정이 바뀌었어요. 창을 닫고 다시 열어 주세요.');
  const old=doc.settings.hotkeys||[],rows=reviewHotkeys(text,old,catalog.rows);
  if(!rows.length)throw Error('명령어와 답장을 붙여 넣어 주세요.');
  const bad=rows.find(r=>r.reason&&r.reason!==KEPT);
  if(bad)throw Error(`${bad.line}번째 줄을 확인해 주세요. ${bad.reason}`);
  const kept=rows.filter(r=>r.reason||r.conflict),fresh=rows.filter(r=>!r.reason&&!r.conflict);
  job=async()=>{
   await api('/api/bot/settings',{accountId:id,changes:{hotkeys:old.concat(fresh.map(({trigger,response})=>({trigger,response})))},groupRevisions:doc.groupRevisions});
   return `명령어 ${num(fresh.length)}개`;
  };
  confirm(`<p><b>새 명령어 ${num(fresh.length)}개</b></p><div class="mmList mmScroll">${fresh.map(r=>`<div class="mmLine"><span><b>${esc(r.trigger)}</b><small>${esc(r.response)}</small></span></div>`).join('')}</div>`+
   (kept.length?`<p class="mmText">이미 있거나 봇 기능과 이름이 같은 ${num(kept.length)}개는 지금 것을 그대로 둬요. ${esc(kept.slice(0,5).map(r=>r.trigger).join(' · '))}${kept.length>5?' …':''}</p>`:''),!fresh.length);
 }
 async function edinyang(){
  const file=$('input[type=file]',body).files[0];
  if(!file)throw Error('가져올 파일을 골라 주세요.');
  if(await isMunchkinBackup(file)){confirm(BACKUP_HINT,true);return;}
  if(file.size>EDINYANG_MAX_BYTES)throw Error('파일이 너무 커요. 20MB까지 받을 수 있어요.');
  const data={text:await file.text()};
  check('migrate/edinyang',data,await api('/api/bot/migrate/edinyang/preview',data));
 }
 async function pc(){check('migrate',{kind},await api('/api/bot/migrate/preview?kind='+kind));}
 async function run(work,text){
  busy=true;body.inert=true;status.textContent=text;
  try{await work();}
  catch(e){if(valid())status.textContent=errorText(e.message);else notify(e.message);}
  finally{busy=false;body.inert=false;}
 }
 box.onclick=event=>{
  const b=event.target.closest('[data-mm]');if(!b||busy)return;
  const [op,k]=b.dataset.mm.split(':');
  if(op==='bot'){kind=k;return draw();}
  if(op==='back')return draw();
  if(op==='close')return box.close();
  if(op==='check')return void run(async()=>{await ({guni,edinyang}[kind]||pc)();if(valid()&&job)status.textContent='';},'가져올 내용을 읽고 있어요.');
  if(op==='bring'&&job)return void run(async()=>{
   const text=await job();job=null;changed();
   if(!valid())return notify('기록을 옮겨 왔어요.');
   status.textContent='';
   body.innerHTML=`<p class="mmDone">${ico('CircleCheck')}<b>옮겨 왔어요.</b></p><p>${esc(text)}</p>${button('close','확인','primary')}`;body.focus();
  },'봇 기록을 백업하고 옮겨 오고 있어요.');
 };
 draw();
 api('/api/bot/migrate/sources').then(r=>{sources=r.rows||[];if(valid()&&!busy&&!job&&['edibot','zizi'].includes(kind))draw();}).catch(()=>{sources=[];});
}
