// 두 앱에서 동일한 탐색과 동의 절차를 사용한다. 파일 위치와 원문은 문의에 넣지 않는다.
const groups={activity:'청취자 활동과 애청지수',roulette:'룰렛과 룰렛권·보관함',shield:'실드',settings:'인사·명령어·펀딩 등 설정'};
const formats={edibot:'에디봇',zizi:'구니 (ZIZI)',edinyang:'에디냥'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountRecordFinder(root,preview,host=globalThis.window?.studioWindow){
 if(!root||!host?.recordFinder)return;
 root.classList.add('otherBotFinder');
 if(!document.getElementById('otherBotStyle')){
  const style=document.createElement('style');style.id='otherBotStyle';
  style.textContent=`
  .otherBotFinder{margin-block:18px 6px;padding:16px;border-radius:14px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);text-align:left;min-width:0;overflow-wrap:anywhere}
  .otherBotFinder *{box-sizing:border-box}
  .otherBotFinder p,.otherBotFinder small{display:block;line-height:1.55;margin:5px 0 10px;font-size:13px;white-space:normal}
  .otherBotFinder .rfHead,.otherBotFinder .rfActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .otherBotFinder .rfHead{justify-content:space-between}
  .otherBotFinder .rfHead strong{font-size:15px;line-height:1.4}
  .otherBotFinder button{cursor:pointer;max-width:100%;height:auto;min-height:36px;padding:7px 13px;border-radius:9px;font:inherit;font-size:13px;font-weight:600;white-space:normal}
  .otherBotFinder button:not(.primary){background:transparent;color:inherit;border:1px solid color-mix(in srgb,currentColor 23%,transparent)}
  .otherBotFinder button.primary{background:var(--wg-ink,#202331);color:var(--wg-paper,#fff);border:1px solid transparent}
  .otherBotFinder button:disabled{opacity:.55;cursor:default}
  .otherBotFinder .rfCard{padding-block:14px 4px;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent);margin-top:12px}
  .otherBotFinder .rfCard small{opacity:.8}
  .otherBotFinder input:not([type=checkbox]){width:100%;height:38px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:transparent;color:inherit;border-radius:8px;padding:7px 9px;margin:4px 0 8px}
  .otherBotFinder label{display:block;font-size:13px;line-height:1.6;margin:7px 0}
  .otherBotFinder input[type=checkbox]{appearance:auto!important;opacity:1!important;position:static!important;display:inline-block;width:16px;height:16px;vertical-align:middle;margin:0 7px 2px 0;accent-color:#4746bd}
  .otherBotFinder fieldset{border:0;padding:0;margin:10px 0;min-width:0}
  .otherBotFinder legend{padding:0;font-size:14px;font-weight:600}
  .otherBotFinder [role=status]:empty{display:none}
  .otherBotFinder :focus-visible{outline:2px solid #5684ea;outline-offset:3px}
  @media(max-width:520px){.otherBotFinder{padding:12px}.otherBotFinder .rfActions button{flex:1 1 120px}}
  `;
  document.head.append(style);
 }
 const btn=(op,title,main=false)=>'<button type="button" data-rf="'+op+'" class="'+(main?'primary':'')+'">'+title+'</button>';
 root.innerHTML='<div class="rfHead"><strong>목록에 없는 봇을 쓰셨나요?</strong>'+btn('auto','다른 봇 자동 찾기',true)+'</div>'+
  '<p>이 PC의 봇과 기록 위치를 찾아요. 아래에서 직접 골라도 돼요.</p>'+
  '<div class="rfActions">'+btn('exe','실행 파일 선택')+btn('folder','기록 폴더 선택')+btn('file','백업 파일 선택')+'</div>'+
  '<p role="status" aria-live="polite"></p><div class="rfResult" tabindex="-1"></div>';
 const out=root.querySelector('.rfResult'),status=root.querySelector('[role=status]');
 let rows=[],selected,busy=false;
 function paint(html){out.innerHTML=html;out.focus({preventScroll:true});out.scrollIntoView({block:'nearest'});}
 function list(){
  const intro=rows.length?'기록을 고르면 이 PC에서 형식과 옮길 항목을 확인해요.':'기록을 찾지 못했어요. 원래 봇에서 내보낸 파일이나 기록 폴더를 골라 주세요.';
  paint('<p>'+intro+'</p>'+rows.map((r,i)=>'<div class="rfCard"><div class="rfHead"><b>'+esc(r.name)+' '+esc(r.version)+'</b>'+esc(r.format)+'</div><small>'+esc(r.path||'기록 폴더나 백업 파일을 직접 선택해 주세요.')+'</small>'+(r.id?btn('inspect-'+i,'이 기록 분석하기'):'')+'</div>').join(''));
 }
 function ask(){
  const {row,info}=selected;
  paint('<div class="rfCard"><b>기록 이전 지원 요청</b><p>아래 내용과 현재 앱 종류·버전을 보내요. 접수할 때 기기 등록을 확인해요. 원본 파일, 폴더 경로, 청취자 정보와 수량은 보내지 않아요.</p>'+
   '<label>봇 이름<input data-name maxlength="40" placeholder="예) 별빛봇"></label><label>봇 버전 (선택)<input data-version placeholder="예) 1.2.0" maxlength="22" value="'+esc(row.version)+'"></label>'+
   '<p>'+esc(info.format)+' · '+esc(info.fields.join(' · ')||'항목 미확인')+'</p><label><input type="checkbox" data-agree>위 내용을 개발자에게 보내는 데 동의해요.</label>'+
   '<div class="rfActions">'+btn('send','분석 요청 보내기',true)+btn('back','취소')+'</div></div>');
  const send=out.querySelector('[data-rf=send]'),name=out.querySelector('[data-name]'),agree=out.querySelector('[data-agree]');
  const check=()=>{send.disabled=!name.value.trim()||!agree.checked;};
  for(const el of out.querySelectorAll('input'))el.addEventListener('input',()=>{if(el!==agree)agree.checked=false;check();});
  check();name.focus();
 }
 async function call(q){
  const result=await host.recordFinder(q);
  if(result?.error)throw Error(result.error);
  if(!root.isConnected)throw Error('닫힌 화면이에요.');
  return result;
 }
 async function act(op){
  if(op==='back'){selected=null;list();return;}
  if(op==='ask'){ask();return;}
  if(op==='send'){
   const name=out.querySelector('[data-name]').value.trim(),version=out.querySelector('[data-version]').value.trim();
   if(!name||!out.querySelector('[data-agree]').checked)return;
   const r=await call({op,id:selected.row.id,name,version,agree:true});
   paint('<p>분석 요청을 접수했어요. 접수 번호 '+esc(r.id)+'</p>'+btn('back','목록으로'));return;
  }
  if(op==='preview'){
   const options=out.querySelectorAll('[data-section]');
   const sections=Array.from(options).filter(e=>e.checked).map(e=>e.dataset.section);
   if(options.length&&!sections.length)throw Error('옮길 항목을 하나 이상 골라 주세요.');
   await preview({...selected.info,sections:options.length?sections:undefined},out);
   return;
  }
  if(op.startsWith('inspect-')){
   const row=rows[Number(op.split('-')[1])];
   const info=await call({op:'inspect',id:row.id});
   selected={row,info};
   const compatible=!!info.kind,backup=info.format==='먼치킨 백업';
   const choices=compatible&&info.sections?.length>1?'<fieldset><legend>옮길 항목</legend>'+
    info.sections.map(k=>'<label><input type="checkbox" data-section="'+esc(k)+'" checked>'+esc(groups[k])+'</label>').join('')+
    '<small>일부만 옮겨도 같은 원본은 다시 가져오지 못할 수 있어요.</small></fieldset>':'';
   const title=compatible?(info.format==='CSV'?'청취자 CSV':formats[info.kind])+' 형식 확인':backup?'먼치킨 백업 파일이에요':'아직 지원하지 않는 형식이에요';
   paint('<div class="rfCard"><b>'+esc(title)+'</b><small>'+esc(row.path)+'</small><p>'+esc(info.fields.join(' · ')||'확인된 항목 없음')+'</p><p>'+
    (compatible?'원래 봇을 끄고, 이 DJ의 기록이 맞는지 확인해 주세요. 이미 다른 봇에서 옮긴 자료는 겹칠 수 있어요.':backup?'백업과 복구 메뉴에서 열어 주세요.':'항목 이름만 확인했어요. 수량과 주인이 확인되기 전에는 옮기지 않아요.')+
    '</p>'+choices+'<div class="rfActions">'+(compatible?btn('preview','가져올 내용 확인',true):backup?'':btn('ask','자동 분석 요청하기',true))+btn('back','다시 고르기')+'</div></div>');
   return;
  }
  const reply=await call({op});
  if(!reply.cancelled){rows=reply.rows;selected=null;list();}
 }
 root.addEventListener('click',async e=>{
  const op=e.target.closest('[data-rf]')?.dataset.rf;
  if(!op||busy)return;
  busy=true;root.inert=true;status.textContent=op==='send'?'접수하고 있어요…':'기록을 확인하고 있어요…';
  try{await act(op);status.textContent='';}
  catch(err){status.textContent=err.message||'기록을 확인하지 못했어요.';}
  finally{
   busy=false;root.inert=false;
   if(root.isConnected&&op==='ask')out.querySelector('[data-name]')?.focus();
   else if(root.isConnected&&out.innerHTML)out.focus({preventScroll:true});
  }
 });
}
