// 송출 배경판(2026-11-17 A5-3, 사용자 "방송 중 가장 많이 만지는 곳이 배경 사진 · 한 번에 많이 보이게 · 한 줄에 3장").
// app.js(renderBackgrounds)가 이 조각으로 사진 칸을 그린다. 바꾸기·이름 변경·교체·지우기는 app.js 가 넘긴 처리기(지금 길 backgroundAction 그대로)를 부른다.
//  · 사진은 3:4, 아래 줄에 [번호] 이름 — 번호는 지금 보이는 묶음(폴더)의 앞 아홉 장만 1~9. data-bg-index 는 그린 차례(0부터)라 숫자 키(A7)가 n 번째 칸을 찾는다.
//  · 지금 방송에 나가는 사진은 쿠키색 테두리 + 사진 위 "방송 중" 표(글로도 — 색을 못 봐도). 다음 방송으로 고른 사진도 쿠키색 테두리.
//  · 직접 등록한 사진의 이름 변경·이미지 교체·지우기는 사진 오른쪽 위 ⋯ 단추(키보드로도 닿는다)·오른쪽 클릭으로 여는 작은 메뉴에. 폴더 사진은 예전처럼 고치기 없음.
// 아이콘은 1.5px 선 SVG(이모지 없음).
export const BG_KEYS=9;
const svg=(paths)=>`<svg class="dock-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const MORE_ICON=svg('<circle cx="3.5" cy="8" r=".8"/><circle cx="8" cy="8" r=".8"/><circle cx="12.5" cy="8" r=".8"/>');
const PLUS_ICON=svg('<path d="M8 3.5v9M3.5 8h9"/>');
// 사진 칸 번호: 0~8 → '1'~'9', 그 밖은 ''(번호 없음)
export function bgKey(index){return Number.isInteger(index)&&index>=0&&index<BG_KEYS?String(index+1):'';}
// 지금 방송에 나가고 있는 사진인가(방송 중 · 고른 사진 · 송출이 쓰는 배경과 같은 판)
export function backgroundOnAir(background,current,active){
 return Boolean(active&&background?.selected&&current?.id===background.id&&current.updatedAt===background.updatedAt);
}
// 사진 아래 작은 줄(2026-11-17 UI 검토 S5 → A5-3): 묶음 이름("전체"를 볼 때만 — 폴더를 고르면 위 고르기 칸이 말해 준다)과 지금 상태.
// "방송 중"은 사진 위 표가 말하므로 여기에는 쓰지 않는다. 이모지 아이콘은 쓰지 않는다.
export function backgroundDetail(background,current,active,{showGroup=true}={}){
 const state=background.selected?active?backgroundOnAir(background,current,active)?'':'눌러서 적용':'다음 방송':'';
 return [showGroup&&background.source==='folder'&&background.group?background.group:'',state].filter(Boolean).join(' · ');
}
// 열린 ⋯ 메뉴는 하나만(바깥을 누르거나 Esc 면 닫힌다)
let openMenu=null;
const closeOpen=(focus=false)=>{const m=openMenu;openMenu=null;m?.close(focus);};
const watched=new WeakSet();
function watch(doc){
 if(!doc||watched.has(doc))return;watched.add(doc);
 doc.addEventListener?.('click',e=>{if(openMenu&&!openMenu.card.contains?.(e.target))closeOpen();},true);
 doc.addEventListener?.('keydown',e=>{if(openMenu&&e.key==='Escape'){e.preventDefault?.();closeOpen(true);}});
}
// 사진 칸 하나. → {background, card, detail, tag, paint(current, active)}
export function backgroundTile(background,index,{doc=document,current=null,active=false,showGroup=true,disabled=false,onSelect=()=>{},onRename,onReplace,onRemove}={}){
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const key=bgKey(index);
 const card=el('article','background-card'+(background.selected?' selected':''));
 card.tabIndex=0;card.setAttribute('role','button');card.dataset.bgIndex=String(index);
 card.setAttribute('aria-label',`${background.name} 배경 선택${key?`, ${key}번`:''}`);
 const thumb=el('span','background-thumb'),image=el('img');
 image.loading='lazy';image.decoding='async';image.src=`${background.thumbnailUrl}?v=${encodeURIComponent(background.updatedAt)}`;image.alt='';
 const tag=el('span','background-onair','방송 중');tag.hidden=true;
 thumb.append(image,tag);
 const name=el('span','background-name');
 if(key){const k=el('span','background-key',key);k.setAttribute('aria-hidden','true');name.append(k);}
 const title=el('strong','',background.name);title.title=background.name;name.append(title);
 const detail=el('small','background-detail');
 card.append(thumb,name,detail);
 if(background.source!=='folder'){
  const more=el('button','background-more-button');more.type='button';more.innerHTML=MORE_ICON;more.disabled=disabled;
  more.setAttribute('aria-label',`${background.name} 사진 고치기`);more.title='이름 변경 · 이미지 교체 · 지우기';
  more.setAttribute('aria-haspopup','true');more.setAttribute('aria-expanded','false');
  const menu=el('div','background-actions');menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label',`${background.name} 사진 고치기`);
  const self={card,close(focus){menu.hidden=true;more.setAttribute('aria-expanded','false');if(focus)more.focus?.();}};
  const open=()=>{if(disabled)return;if(openMenu&&openMenu!==self)closeOpen();menu.hidden=false;more.setAttribute('aria-expanded','true');openMenu=self;watch(doc);menu.querySelector('button')?.focus?.();};
  for(const [label,run,cls] of [['이름 변경',onRename,'small secondary'],['이미지 교체',onReplace,'small secondary'],['지우기',onRemove,'small danger']]){
   const b=el('button',cls,label);b.type='button';b.disabled=disabled;
   b.addEventListener('click',e=>{e.stopPropagation?.();if(openMenu===self)openMenu=null;self.close(false);run?.(background);});menu.append(b);
  }
  more.addEventListener('click',e=>{e.stopPropagation?.();if(menu.hidden)open();else{if(openMenu===self)openMenu=null;self.close(true);}});
  card.addEventListener('contextmenu',e=>{e.preventDefault?.();open();});
  menu.addEventListener('click',e=>e.stopPropagation?.());
  menu.addEventListener('keydown',e=>e.stopPropagation?.());
  thumb.append(more);card.append(menu);
 }
 card.addEventListener('click',()=>onSelect(background));
 card.addEventListener('keydown',e=>{if(e.target!==card)return;if(e.key==='Enter'||e.key===' '){e.preventDefault?.();onSelect(background);}});
 // 상태만 바뀔 때(방송 시작·끝, 배경 바꿈): 칸을 다시 만들지 않고 이 자리에서 고친다
 const paint=(cur,act)=>{
  const text=backgroundDetail(background,cur,act,{showGroup});if(detail.textContent!==text)detail.textContent=text;
  const on=backgroundOnAir(background,cur,act);
  if(card.classList.contains('on-air')!==on)card.classList.toggle('on-air',on);
  if(tag.hidden===on)tag.hidden=!on;
  if(on){if(card.getAttribute('aria-current')!=='true')card.setAttribute('aria-current','true');}else if(card.getAttribute('aria-current')!==null)card.removeAttribute('aria-current');
 };
 paint(current,active);
 return{background,card,detail,tag,paint};
}
// 배경판 맨 끝 "사진 넣기" 칸(누르면 사진 더하기 · 폴더 연결 칸을 연다 — 등록은 지금 길 그대로)
export function backgroundAddTile({doc=document,onClick=()=>{}}={}){
 const b=doc.createElement('button');b.type='button';b.className='background-add-tile';
 b.innerHTML=PLUS_ICON+'<span>사진 넣기</span>';b.title='사진 파일을 골라 등록하거나 사진 폴더를 연결해요';
 b.addEventListener('click',()=>onClick());
 return b;
}
// 배경판 맨 위 폴더 고르기: [[값, 이름]…] 가운데 하나(예전 묶음 단추 줄과 같은 값 — "" 전체 · "내 사진" 직접 등록 · 폴더 이름)
export function backgroundGroupPick(options,value,{doc=document,onChange=()=>{}}={}){
 const label=doc.createElement('label');label.className='background-group-pick';
 const text=doc.createElement('span');text.textContent='폴더';
 const select=doc.createElement('select');select.setAttribute('aria-label','배경 폴더');
 for(const [v,name] of options){const o=doc.createElement('option');o.value=v;o.textContent=name;select.append(o);}
 select.value=value;
 select.addEventListener('change',()=>onChange(select.value));
 label.append(text,select);
 return label;
}
