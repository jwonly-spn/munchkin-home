import {errorText,$,dialog,esc,label,toggle,notify} from '../ui/common.js';
import {ico} from '../icons.js';

// 찍은 장면(박제) 창(2026-12-22 지원 님 "이거 너무 불편하니까 존나 편하게 만들어" · "무조건 직관적이고 모든 작업에 필요한 클릭횟수는 적게 만들어"
//  · 한 번에 전부 저장하냐는 물음에 "그리고 이건 고른것만 저장되게해").
//  시안 2(같은 날 "우측하단에 작은걸 자동박제한 사진 종류로 하고 거기서 고르면 왼쪽 큰 화면에 박제된 장면들 보이게 해" → "이대로 만들어"):
//  기획\무무-시안-20261222\박제창-2.html(밝은 흑백).
//  오른쪽(좁게): '자동 박제' 목록 — 줄마다 작은 9:16 그림 · 누가 얼마 · 언제 · '새' · 몇 장(저장했으면 '✓ 저장함') · 꺾쇠. 숨은 목록 칸(select)은 쓰지 않는다.
//  왼쪽(넓게): 고른 박제의 장면 전부를 9:16 으로 크게(6줄 칸) — 누르면 고름/풂(흰 체크 · 진한 테두리, 안 고른 것은 어둡게).
//  창을 열면 가장 최근 박제의 가장 잘 나온 한 장이 골라져 있다 → [고른 사진 1장 저장] 한 번이면 끝. 더 고르면 숫자가 바로 바뀐다.
//  사진 오른쪽 아래 돋보기 = 크게 보기(← →, 거기서도 고르고 뺄 수 있다). 저장이 끝나면 그 자리에 '저장했어요' + [폴더 열기].
//  [영상으로 저장]은 그 박제 전체를 영상 한 편으로. 설정은 위 [자동 찍기 설정].
const SAVE_CHUNK=50; // 본체가 한 번에 받는 장 수(effect-capture.cjs save)
const DOWNLOAD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>';
const VIDEO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>';
const FOLDER_OPEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>';
const amountLabel=e=>`${e?.unit==='heart'?'하트':'스푼'} ${(Number(e?.amount)||0).toLocaleString('ko-KR')}개`;
// 누가 · 얼마(이어서 온 후원은 두 건까지 잇고, 셋부터 "외 n건")
export function sceneWho(s){
  if(s?.kind==='test')return '시험 박제';
  if(s?.kind==='manual'||!(Number(s?.amount)>0))return '직접 찍음';
  return String(s?.nickname||'').trim()||'청취자';
}
export function sceneAmount(s){
  if(!(Number(s?.amount)>0))return '';
  const more=Array.isArray(s?.events)?s.events.slice(1):[];
  return amountLabel(s)+(!more.length?'':more.length<=2?more.map(e=>' + '+amountLabel(e)).join(''):` 외 ${more.length}건`);
}
// 언제: 오늘 21:38 · 어제 22:47 · 12/19 22:05(시안과 같게 24시간)
export function sceneWhen(at,now=new Date()){
  const d=new Date(at);if(Number.isNaN(d.getTime()))return '';
  const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),gap=Math.round((day(now)-day(d))/864e5);
  const clock=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
  return `${gap===0?'오늘':gap===1?'어제':`${d.getMonth()+1}/${d.getDate()}`} ${clock}`;
}
const hasBest=s=>Number.isInteger(s?.best)&&s.best>=0&&s.best<s.frames;
const coverIndex=s=>hasBest(s)?s.best:Math.max(0,Math.floor((s.frames-1)/3));

export async function openCapture(ctx){
  const capture=window.studioWindow?.capture;
  if(!capture)return notify('시청 화면을 확인해 주세요.');
  const box=dialog('찍은 장면',`<div class="shelf">
      <section class="shelfMain" aria-live="polite"><p class="shelfEmpty" data-late>불러오는 중</p></section>
      <aside class="shelfList" aria-label="자동 박제"><p class="shelfCount"><b>자동 박제 ${label('PLUS')}</b><span></span></p><div class="shelfCards" role="listbox" aria-label="자동 박제"></div></aside></div>`,'sceneShelf');
  // 위 띠: 제목 · 설명 · [자동 찍기 설정] · [닫기](시안 그대로 — 동그란 X 대신 글자 단추)
  const bar=$('.between',box),close=$('button',bar);
  bar.classList.add('shelfBar');
  $('h2',bar).insertAdjacentHTML('afterend','<p>후원이 오면 저절로 찍어 둔 장면이에요.</p>');
  close.insertAdjacentHTML('beforebegin',`<button id="captureSettingsOpen" class="line">${ico('Settings')} 자동 찍기 설정</button>`);
  close.className='line';close.innerHTML=`${ico('X')} 닫기`;
  const cards=$('.shelfCards',box),count=$('.shelfCount span',box),main=$('.shelfMain',box),valid=()=>ctx.active()&&box.open;
  let sessions=[],chosen=null,sig=null,job=0,saving=false,viewer=null;
  const covers=new Map(),thumbs=new Map(),picks=new Map(),saved=new Set(); // 창이 열린 동안만: 목록 그림 · 장면 그림 · 고른 장 · 저장한 박제
  $('#captureSettingsOpen',box).onclick=()=>openCaptureSettings(ctx);
  const picked=s=>{if(!picks.has(s.id))picks.set(s.id,new Set([coverIndex(s)]));return picks.get(s.id);};
  // 오른쪽 목록 한 줄: 작은 9:16 그림 · 누가 얼마 · 언제 · '새' · 몇 장(저장했으면 ✓ 저장함) · 꺾쇠
  function card(s){
    const b=document.createElement('button');
    b.type='button';b.className='sceneCard';b.dataset.id=s.id;b.setAttribute('role','option');
    const amount=sceneAmount(s);
    b.innerHTML=`<span class="sceneCover">${covers.get(s.id)?`<img alt="" src="${esc(covers.get(s.id))}">`:''}</span>
      <span class="sceneText"><b>${esc(sceneWho(s))}${amount?`<em>${esc(amount)}</em>`:''}</b><small>${esc(sceneWhen(s.at))}</small></span>
      <span class="sceneSide">${s.seen===false?'<em class="sceneNew">새</em>':''}${saved.has(s.id)?`<span class="sceneSaved">${ico('Check')}저장함</span>`:`<span class="sceneFrames">${ico('Images')}${s.frames}장</span>`}</span>
      <span class="sceneChev">${ico('ChevronRight')}</span>`;
    b.onclick=()=>pick(s.id);
    return b;
  }
  function paintList(){
    const fresh=sessions.filter(s=>s.seen===false).length;
    count.textContent=sessions.length?`모두 ${sessions.length}개${fresh?` · 새로 ${fresh}개`:''}`:'';
    cards.replaceChildren(...sessions.map(card));
    if(!sessions.length){main.innerHTML='<p class="shelfEmpty">아직 찍은 장면이 없어요.<br>후원이 오면 저절로 찍어요.</p>';return;}
    mark();void loadCovers();
  }
  function mark(){for(const b of cards.children){const on=b.dataset.id===chosen;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));}}
  // 목록 그림: 가장 잘 나온 장면(best), 없으면 1/3 지점. 한 번에 하나씩 불러 본체를 바쁘게 하지 않는다.
  async function loadCovers(){
    for(const s of sessions){
      if(!valid())return;if(covers.has(s.id))continue;
      try{const r=await capture('frames',{id:s.id,offset:coverIndex(s),limit:1,preview:true});const thumb=r.frames?.[0]?.thumb;if(!thumb)continue;covers.set(s.id,thumb);
        const slot=cards.querySelector(`[data-id="${CSS.escape(s.id)}"] .sceneCover`);if(slot&&!slot.querySelector('img'))slot.insertAdjacentHTML('afterbegin',`<img alt="" src="${esc(thumb)}">`);
      }catch{}
    }
  }
  // 왼쪽: 고른 박제 — 누가 얼마 · 언제 · 몇 장 / 고른 수 · [전부 고르기] / 장면 전부 / 큰 단추
  async function pick(id){
    const s=sessions.find(x=>x.id===id);if(!s)return;
    chosen=id;mark();closeViewer();const mine=++job;
    const amount=sceneAmount(s);
    delete main.dataset.savedKey;
    main.innerHTML=`<div class="shelfHead"><div class="shelfInfo"${s.title?` title="${esc(s.title)}"`:''}><h3>${esc(sceneWho(s))}${amount?`<em>${esc(amount)}</em>`:''}</h3>
          <p>${esc(sceneWhen(s.at))} · 사진 ${s.frames}장 · 저장할 사진을 눌러 골라요</p></div>
        <div class="pickHead"><span class="pickCount"></span><button type="button" class="line pickAll"></button></div></div>
      <div class="frameGrid" role="group" aria-label="저장할 사진"></div>
      <div class="shelfActions">
        <button type="button" class="primary savePhoto">${DOWNLOAD}<span></span></button>
        <div class="shelfDone" hidden><span class="doneMark">${ico('Check')}</span><div><b>저장했어요</b><small></small></div><button type="button" class="openFolder">${FOLDER_OPEN} 폴더 열기</button></div>
        <button type="button" class="line saveVideo">${VIDEO} 영상으로 저장</button></div>`;
    $('.savePhoto',main).onclick=()=>savePhotos(s);
    $('.saveVideo',main).onclick=()=>saveVideo(s);
    $('.openFolder',main).onclick=openFolder;
    $('.pickAll',main).onclick=()=>{const set=picked(s);if(set.size>=s.frames)set.clear();else for(let i=0;i<s.frames;i++)set.add(i);paintPicks(s);};
    paintPicks(s);
    const grid=$('.frameGrid',main);
    let offset=0;
    while(offset!=null&&valid()&&mine===job){
      try{
        const d=await capture('frames',{id,offset});
        if(mine!==job||!valid())return;
        for(const f of d.frames){
          if(f.thumb)thumbs.set(s.id+':'+f.index,f.thumb);
          grid.append(tile(s,f));
        }
        paintPicks(s);
        offset=d.next;
      }catch(e){if(mine===job)grid.insertAdjacentHTML('beforeend',`<p class="shelfEmpty">${esc(errorText(e.message))}</p>`);return;}
    }
  }
  // 장면 한 칸: 누르면 고름/풂 · 오른쪽 아래 돋보기는 크게 보기(고르기와 따로)
  function tile(s,f){
    const t=document.createElement('div');
    t.className='frameTile';t.dataset.index=f.index;t.tabIndex=0;t.setAttribute('role','button');
    t.innerHTML=(f.thumb?`<img alt="" loading="lazy" src="${esc(f.thumb)}">`:'')+`<span class="tick">${ico('Check')}</span>`
      +(hasBest(s)&&f.index===s.best?'<span class="tileBest">가장 잘 나온 장면</span>':'')
      +`<button type="button" class="tileZoom" aria-label="${f.index+1}번째 사진 크게 보기" title="크게 보기">${ico('Search')}</button>`;
    t.onclick=e=>{if(e.target.closest('.tileZoom'))return;toggle1(s,f.index);};
    t.onkeydown=e=>{if(e.isComposing||e.target!==t||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();toggle1(s,f.index);};
    $('.tileZoom',t).onclick=e=>{e.stopPropagation();openViewer(s,f.index);};
    return t;
  }
  function toggle1(s,index){const set=picked(s);if(set.has(index))set.delete(index);else set.add(index);paintPicks(s);}
  // 고른 수 · 단추 글자 · 사진 표시를 한 번에 맞춘다. 고른 것이 바뀌면 '저장했어요'를 거두고 저장 단추를 다시 보인다.
  function paintPicks(s){
    if(chosen!==s.id)return;
    const set=picked(s),n=set.size,btn=$('.savePhoto',main);if(!btn)return;
    $('.pickCount',main).textContent=`${n}장 골랐어요`;
    $('.pickAll',main).textContent=n>=s.frames?'다 빼기':'전부 고르기';
    for(const t of main.querySelectorAll('.frameTile')){const on=set.has(Number(t.dataset.index));t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));t.setAttribute('aria-label',`${Number(t.dataset.index)+1}번째 사진 ${on?'빼기':'고르기'}`);}
    const key=[...set].sort((a,b)=>a-b).join(',');
    if(main.dataset.savedKey!==key){$('.shelfDone',main).hidden=true;btn.hidden=false;}
    if(!saving){btn.disabled=!n;$('span',btn).textContent=n?`고른 사진 ${n}장 저장`:'저장할 사진을 골라 주세요';}
    viewer?.paint?.();
  }
  function busy(on,text=''){
    saving=on;
    for(const b of main.querySelectorAll('.savePhoto,.saveVideo,.pickAll'))b.disabled=on;
    const btn=$('.savePhoto',main);if(btn&&on&&text)$('span',btn).textContent=text;
    if(!on){const s=sessions.find(x=>x.id===chosen);if(s)paintPicks(s);}
  }
  function done(title,text,key){
    const slot=$('.shelfDone',main);if(!slot)return;
    $('b',slot).textContent=title;$('small',slot).textContent=text;slot.hidden=false;
    if(key!=null){main.dataset.savedKey=key;$('.savePhoto',main).hidden=true;}
  }
  // 목록 그 줄을 다시 그린다(✓ 저장함)
  function repaintCard(s){const old=cards.querySelector(`[data-id="${CSS.escape(s.id)}"]`);if(old){old.replaceWith(card(s));mark();}}
  // [고른 사진 N장 저장] — 고른 장만(50장씩 나눠 보낸다)
  async function savePhotos(s){
    if(saving||!valid())return;
    const all=[...picked(s)].sort((a,b)=>a-b);if(!all.length)return;
    let n=0;
    try{
      for(let i=0;i<all.length;i+=SAVE_CHUNK){
        busy(true,all.length>SAVE_CHUNK?`저장 중 ${i}/${all.length}`:'저장 중');
        const part=all.slice(i,i+SAVE_CHUNK),r=await capture('save',{id:s.id,frames:part,video:false});
        n+=Array.isArray(r.saved)?r.saved.length:part.length;
      }
      if(!valid())return;
      saved.add(s.id);repaintCard(s);
      if(chosen===s.id)done('저장했어요',`고른 사진 ${n}장을 폴더에 넣었어요`,all.join(','));
    }catch(e){notify(errorText(e.message));}
    finally{if(valid())busy(false);}
  }
  // [영상으로 저장] — 이 박제 전체를 영상 한 편으로
  async function saveVideo(s){
    if(saving||!valid())return;
    try{
      busy(true);notify('영상을 만드는 중이에요. 조금 걸려요.');
      const r=await capture('save',{id:s.id,frames:[],video:true});
      if(!valid())return;
      if(chosen===s.id)done(r.videoLater?'방송이 한가해지면 저장해요':'영상을 저장했어요',r.videoLater?'다 만들면 폴더에 넣어요':'이 장면을 영상 한 편으로 폴더에 넣었어요',null);
    }catch(e){notify(errorText(e.message));}
    finally{if(valid())busy(false);}
  }
  async function openFolder(){
    try{await capture('folder');}catch(e){notify(errorText(e.message));}
  }
  // 크게 보기: 작은 그림을 바로 → 잠깐 뒤 원본. ← → 로 넘기고 Esc 로 닫는다(창은 그대로). 여기서도 고르고 뺀다.
  function openViewer(s,index){
    closeViewer();
    viewer=document.createElement('div');viewer.className='sceneViewer';
    viewer.innerHTML=`<img alt=""><button type="button" class="viewNav prev" aria-label="이전 사진">‹</button><button type="button" class="viewNav next" aria-label="다음 사진">›</button>
      <div class="viewBar"><span class="viewCount"></span><button type="button" class="primary viewPick"></button><button type="button" class="line viewClose">${ico('X')} 닫기</button></div>`;
    box.append(viewer);
    const img=$('img',viewer),counter=$('.viewCount',viewer);let at=index,timer=0;
    viewer.paint=()=>{const on=picked(s).has(at),b=$('.viewPick',viewer);b.innerHTML=on?`${ico('Check')} 고른 사진이에요 · 빼기`:'이 사진 고르기';b.classList.toggle('primary',!on);b.classList.toggle('line',on);};
    const show=i=>{
      at=Math.max(0,Math.min(s.frames-1,i));
      img.src=thumbs.get(s.id+':'+at)||'';
      counter.textContent=`${at+1} / ${s.frames}`;
      $('.prev',viewer).disabled=at===0;$('.next',viewer).disabled=at===s.frames-1;
      viewer.paint();
      clearTimeout(timer);const want=at;
      timer=setTimeout(async()=>{try{const r=await capture('frame',{id:s.id,index:want});if(viewer&&at===want&&r?.dataUrl)img.src=r.dataUrl;}catch{}},200);
    };
    $('.prev',viewer).onclick=()=>show(at-1);$('.next',viewer).onclick=()=>show(at+1);
    $('.viewClose',viewer).onclick=closeViewer;
    $('.viewPick',viewer).onclick=()=>toggle1(s,at);
    viewer.step=d=>show(at+d);show(index);$('.viewPick',viewer).focus();
  }
  function closeViewer(){viewer?.remove();viewer=null;}
  box.addEventListener('keydown',e=>{
    if(!viewer)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();viewer.step(e.key==='ArrowRight'?1:-1);}
  });
  box.addEventListener('cancel',e=>{if(viewer){e.preventDefault();closeViewer();}});
  // 목록을 다시 읽는다(창이 열린 동안 5초마다 — 새로 찍힌 박제가 저절로 맨 위에)
  async function refresh(){
    const data=await capture('status');
    if(!valid())return;
    const next=data.sessions||[],now=next.map(x=>x.id+':'+x.frames).join('|');
    if(now===sig)return;
    sig=now;sessions=next; // sig 처음 값 null: 박제가 하나도 없을 때도 첫 읽기에서 빈 안내를 그린다(예전에는 '' 와 같아 '불러오는 중'에 멈춤)
    if(!sessions.some(x=>x.id===chosen))chosen=null;
    paintList();
    if(!chosen&&sessions.length)await pick(sessions[0].id);
  }
  try{await refresh();if(valid())void capture('seen').catch(()=>{});}
  catch(e){main.innerHTML=`<p class="shelfEmpty">${esc(errorText(e.message))}</p>`;}
  const tick=setInterval(()=>{if(!box.open)return clearInterval(tick);if(!saving)void refresh().catch(()=>{});},5000);
  box.addEventListener('close',()=>clearInterval(tick),{once:true});
}

// 자동 박제 설정(찍은 장면 창의 [자동 찍기 설정]으로 연다)
export async function openCaptureSettings(ctx){
  const capture=window.studioWindow?.capture;
  if(!capture)return notify('시청 화면을 확인해 주세요.');
  const box=dialog('자동 박제 설정','<div class="s3stack"></div>','captureSettings');
  $('h2',box).insertAdjacentHTML('beforeend',' '+label('PLUS'));
  const host=$('.s3stack',box),valid=()=>ctx.active()&&box.open;
  let busy=false;
  async function run(fn){
    if(!valid()||busy)return;
    busy=true;host.inert=true;
    try{await fn();}
    catch(e){if(valid())$('[role=status]',box).textContent=errorText(e.message);}
    finally{busy=false;host.inert=false;}
  }
  host.innerHTML='<small role="status" data-late>불러오는 중</small>';
  await run(async()=>{
    const {settings:s,locked,light}=await capture('status');
    if(!valid())return;
    host.innerHTML=`<fieldset class="s3stack" ${locked?'disabled':''}>
      ${toggle('enabled','후원이 오면 자동으로 찍기',s.enabled)}
      <label class="pref">최소 후원 스푼<input type="number" min="0" id="minAmount" value="${s.minAmount}"></label>
      ${toggle('heartEnabled','하트 지원도 찍기',s.heartEnabled)}
      <label class="pref" ${s.heartEnabled?'':'hidden'}>최소 하트<input type="number" min="1" id="minHearts" value="${s.minHearts}"></label>
      ${toggle('cardEnabled','후원 카드도 따로 저장',s.cardEnabled)}
      ${toggle('autoAdd','한 장을 배경에 저절로 넣기',s.autoAdd!==false)}
      <small>후원 카드는 포함하지 않아요.</small></fieldset>
      <small role="status">${locked?'자동 박제 설정은 잠겨 있어요.':light?'가벼운 모드에서 자동 박제가 꺼져 있어요.':''}</small>`;
    host.onchange=e=>run(async()=>{
      const input=e.target,key=input.id,check=input.type==='checkbox';
      try{
        if(!check&&(!input.value||!input.checkValidity()))throw Error('수량을 확인해 주세요.');
        const next=await capture('settings',{[key]:check?input.checked:+input.value});
        Object.assign(s,next);
      }finally{
        if(check)input.checked=s[key]??true;else input.value=s[key];
        $('#minHearts',box).parentElement.hidden=!s.heartEnabled;
      }
    });
  });
}
