import {btn,esc,icon,paint} from './ui.js';
import {manualSections,groupText,renderManual} from '../command-manual.js';
import {badge} from '../plan-ui.js';

function phone($,shell){
 const grid=$('.sectionGrid');
 grid.insertAdjacentHTML('beforeend','<section class="preview col"><div class="between phoneTitle"><h2>채팅 미리보기</h2></div>'+
  '<div class="phone col"><div class="between bar small">'+new Date().toTimeString().slice(0,5)+'<span class="flex">'+icon('ChartNoAxesColumn')+icon('Wifi')+icon('BatteryFull')+'</span></div><h3>'+esc(shell.room?.title||'방송 전')+'</h3><div class="chat grow" id="phonechat"></div><div class="field small between">채팅을 입력해 주세요'+icon('SendHorizontal')+'</div></div></section>');
 return (messages,empty)=>paint($('#phonechat'),messages.map(([name,text])=>'<div class="msg">'+(name?'<span class="avatar">'+esc(Array.from(name)[0])+'</span>':icon('Bot'))+'<div><b>'+esc(name||'먼치킨')+'</b><p>'+esc(text)+'</p></div></div>').join('')||'<small>'+esc(empty)+'</small>');
}

const search='<label class="row field">'+icon('Search')+'<input class="grow" type="search" placeholder="명령어나 기능 찾기" aria-label="명령어 찾기"></label>';
const actions=custom=>'<div class="row wrap">'+btn(custom?'manual':'hotkeys',custom?'기본 명령어':'내 명령어','Terminal','plain')+
 '<details class="links"><summary>다른 작업 '+icon('ChevronDown')+'</summary><div class="col">'+btn('managers','매니저 명령')+btn('importKeys','명령어 옮기기')+btn('@commands','전체 명령어 찾기')+'</div></details></div>';
const query=$=>$('.field input').value.trim().toLowerCase();
export async function commands({key,kind,frame,form,render,watch,$,navigate,toast,shell,api,isCurrent}){
 const custom=key==='hotkeys';
 frame((custom?'<div class="between"><h2>내 명령어</h2>'+btn('addKey','만들기','Plus','plain')+'</div>':'')+search+actions(custom)+'<div class="col" id="cmdRows"></div>',
  custom?'<h2>명령어 고치기</h2><slot></slot>':'<div id="cmdInfo"></div><details class="cmdMore"><summary>전체 목록 · 복사 · 인쇄</summary><slot></slot></details>',custom?'keyGrid':'manualGrid');
 if(custom&&!await render())return;
 let selected,rows=[],adding=false;
 const find=s=>form.querySelector(s);
 function choose(idx){
  selected=rows[idx]?.id;
  if(custom){
   const pick=find('[data-hk-pick]');
   if(pick&&[...pick.options].some(o=>Number(o.value)===idx)){
    pick.value=String(idx);pick.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }
  draw();
 }
 function draw(){
  const q=query($),filtered=rows.filter(x=>(x.name+' '+x.text).toLowerCase().includes(q));
  const current=filtered.find(x=>x.id===selected)||filtered[0];
  selected=current?.id;
  paint($('#cmdRows'),filtered.map(x=>btn('cmd:'+x.idx,'<span><b>'+esc(x.name)+'</b><small>'+esc(x.text)+'</small></span>','Terminal','row '+(x===current?'soft accent':''))).join('')||'<small>'+(q?'일치하는 명령어가 없어요.':'아직 명령어가 없어요.')+'</small>');
  const empty=!!q&&!current;
  if(empty&&!$('#cmdRows').querySelector('[data-a=clearSearch]'))$('#cmdRows').insertAdjacentHTML('beforeend',btn('clearSearch','검색 지우기','X','plain'));
  form.inert=empty;
  if(custom){
   for(const row of rows)row.el.hidden=row!==current;
   return;
  }
  $('.cmdMore').hidden=empty;
  const x=current;
  paint($('#cmdInfo'),x?'<h2>기본 명령어</h2><h1>'+esc(x.name)+'</h1><p>'+esc(x.text)+'</p><h3>채팅에 이렇게 입력해요</h3><div class="field">'+esc(x.name)+'</div><h3>'+esc(x.group)+'</h3><p>'+esc(x.role)+'</p><div class="row">'+btn('copy','복사','Copy','plain')+btn('group','묶음 복사','Copy','plain')+'</div>':empty?'<p role="status">검색어를 바꾸거나 지워 주세요.</p>':'<p>켜 둔 기능의 명령어가 여기에 보여요.</p>');
 }
 if(!custom){
  const data=await api('command-help');if(!isCurrent())return;
  const sections=manualSections(data.rows,{program:'bot'});
  for(const key of ['listener','staff'])for(const g of sections[key])for(const row of g.rows){
   const idx=rows.length;
   rows.push({idx,id:idx,name:row.name,text:(row.tier?row.tier+' ':'')+({'!내통장':'내 잔액과 등급을 함께 봐요.','!통장':'통장 정보를 확인해요.','!잔액':'잔액만 빠르게 봐요.'}[row.name]||row.text),group:g.source,role:key==='staff'?'DJ·매니저 명령':'청취자 명령',source:g});
  }
  const more=$('.cmdMore');let loaded=false;
  more.ontoggle=async()=>{
   if(!more.open||loaded||!isCurrent())return;
   loaded=true;
   try{await renderManual({root:form,api:async()=>data,head:()=>'',isCurrent,toast});}
   catch(e){loaded=false;toast(e.message);}
  };
  draw();
 }else{
  const chat=phone($,shell);
  const showPreview=()=>chat([...form.querySelectorAll('.hk-line')].map(line=>[
   line.classList.contains('hk-them')?'청취자':'',line.querySelector('span')?.textContent||line.textContent
  ]),'명령어에 답할 말을 넣으면 여기에 보여요.');
  watch(form,showPreview,{subtree:true,childList:true});
  const read=(repaint=false)=>{
   // 추가 문구 표도 data-row를 쓰므로 명령어 입력칸이 있는 행만 센다.
   rows=[...form.querySelectorAll('tr[data-row]')].filter(el=>el.querySelector('[data-setting$=".trigger"]')).map((el,idx)=>({
    el,idx,id:el.dataset.row,name:el.querySelector('[data-setting$=".trigger"]').value||'새 명령어',
    text:el.querySelector('[data-setting$=".response"]').value||'답할 말'
   }));
   if(adding){selected=rows.at(-1)?.id;adding=false;}
   else if(repaint){
    const added=find('tr.st-new');
    if(rows.some(x=>x.el===added))selected=added.dataset.row;
   }
   draw();
  };
  watch(form,()=>read(true));
  form.addEventListener('input',e=>{if(e.target.closest('tr[data-row]'))read();});
  form.addEventListener('click',e=>{if(e.target.closest('[data-add=hotkeys]'))adding=true;},true);
  form.addEventListener('change',e=>{if(e.target.matches('[data-hk-pick]')){selected=rows[+e.target.value]?.id;draw();}});
  if(kind==='import')find('.hk-import').open=true;
 }
 $('.field input').oninput=()=>{selected=null;draw();if(custom&&selected)choose(rows.find(x=>x.id===selected).idx);};
 return async a=>{
  $('.links').open=false;
  if(a==='clearSearch'){const input=$('.field input');input.value='';draw();input.focus();}
  else if(a==='addKey'){$('.field input').value='';find('[data-add=hotkeys]')?.click();}
  else if(a==='importKeys'){
   if(!custom)await navigate('hotkeys',{kind:'import'});
   else{const d=find('.hk-import');d.open=true;d.scrollIntoView({block:'nearest'});}
  }else if(a.startsWith('cmd:'))choose(+a.slice(4));
  else if(a==='copy'){
   const row=rows.find(x=>x.id===selected);if(!row)return true;
   await navigator.clipboard.writeText(row.name+' '+row.text);toast('명령어를 복사했어요.');
  }else if(a==='group'){
   const row=rows.find(x=>x.id===selected);if(!row)return true;
   await navigator.clipboard.writeText(groupText(row.source));toast('묶음을 복사했어요.');
  }
  else return false;
  return true;
 };
}

export async function flows({frame,form,render,kind,$,watch,shell}){
 frame(btn('diagnosis','실행 기록','History','plain')+btn('list','내 자동화','List','plain')+'<div class="flowIntro"><b>자동화 시작하기</b><p>어떤 일이 생기면 봇이 무엇을 할지 정해요.</p></div>'+
  btn('recipe','틀 고르기','LayoutGrid','primary')+btn('create','빈 카드 만들기','Plus','plain')+
  '<details class="flowMore"><summary>다른 편집 방법</summary>'+btn('draft','말로 만들기','MessageCircle','plain')+btn('blocks','블록 고치기','PencilLine','plain')+'</details>',
  '<slot></slot>','flowGrid');
 const chat=phone($,shell);
 const preview=p=>chat(p?[['시작',p.trigger],...p.lines.map(line=>['',line.text])]:[],'자동화 카드를 고르면 시작 조건과 응답이 여기에 보여요.');
 if(!await render('flows',form,preview))return;
 const box=form.querySelector('#fl-box');
 if(!box)return;
 let mode=kind||'list';
 const show=()=>{
  form.dataset.mode=mode;
  if(['draft','blocks'].includes(mode))$('.flowMore').open=true;
  for(const b of $('.uRail').querySelectorAll('button'))b.classList.toggle('soft',b.dataset.a===mode);
 };
 watch(box,show);
 box.addEventListener('click',e=>{
  if(!e.target.closest('[data-recipe],[data-act=draft],[data-act=new],[data-act=try],[data-act=run]'))return;
  const count=box.querySelectorAll('[data-rule]').length;
  queueMicrotask(()=>{
   if(box.querySelectorAll('[data-rule]').length>count||box.querySelector('.fl-try')){mode='blocks';show();}
  });
 },true);
 return a=>{
  if(a==='diagnosis')return false;
  mode=a==='create'?'blocks':a;show();$('.uBody').scrollTop=0;
  if(a==='create')box.querySelector('[data-act=new]')?.click();
  if(a==='draft')box.querySelector('[data-prompt]')?.focus();
  if(a==='recipe'&&box.querySelectorAll('[data-recipe]').length<=4)box.querySelector('[data-act=more]')?.click();
  return true;
 };
}
