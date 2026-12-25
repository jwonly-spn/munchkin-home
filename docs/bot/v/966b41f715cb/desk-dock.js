// 칸 나누기 판(2026-12-12 대격변 묶음 2 — 기획서 "칸 나누기 판: 화면을 칸으로 나누고 조각을 끌어다 붙여요").
// 먼치킨 창 위에 판을 펼치고, 조각(방송 채팅·상황판 칸·화면)을 탭으로 넣어 끌어다 좌우·위아래로 나눈다 — dockview-core(MIT, 앱 안 파일 public/desk/vendor).
// 조각 하나 = 틀(iframe) 하나: 상황판 칸은 card.html?key= · 화면은 manager.html?page=…&pip=1(틀 안이면 위쪽 줄 없이 — desk-ui.js).
// 가벼움: 판을 닫으면 틀을 모두 지운다(그 안의 새로 받기도 멈춤) · 조각은 6개까지 · 배치는 바뀔 때 0.4초 뒤 한 번 저장.
import {ALL_CELLS} from './board-scenes.js';
import {DOCK_MAX,readDock,writeDock} from './desk-dock-store.js';

// 넣을 수 있는 화면 조각(본체 desktop/bot-side.cjs PIECE_TITLES 와 같은 이름)
export const DOCK_PAGES=Object.freeze([['chat','방송 채팅'],['songs','신청곡'],['thanklist','후원 감사'],['people','청취자'],['report','방송 기록'],['sound','효과음·TTS'],['games','미니게임'],['roulette','룰렛'],['kiugi','키우기'],['shield','실드 관리'],['funding','펀딩 관리'],['home','홈']]);
const CELL_NAMES=new Map(ALL_CELLS);
const PAGE_NAMES=new Map(DOCK_PAGES);
export const dockName=k=>k.startsWith('p:')?PAGE_NAMES.get(k.slice(2))||k.slice(2):CELL_NAMES.get(k)||k;
export const dockSrc=k=>k.startsWith('p:')?`/bot/manager.html?page=${encodeURIComponent(k.slice(2))}&pip=1`:`/card.html?key=${encodeURIComponent(k)}&dock=1`;
export const dockKnown=k=>k.startsWith('p:')?PAGE_NAMES.has(k.slice(2)):CELL_NAMES.has(k);
// 처음 배치: 채팅 | 숫자 칸
export const DOCK_DEFAULT=Object.freeze(['p:chat','nums']);

let lib=null;
function loadLib(){
 if(globalThis['dockview-core'])return Promise.resolve(globalThis['dockview-core']);
 return lib||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/bot/v/966b41f715cb/desk/vendor/dockview-core.js';s.onload=()=>globalThis['dockview-core']?ok(globalThis['dockview-core']):no(Error('칸 나누기 부품을 읽지 못했어요.'));s.onerror=()=>{lib=null;no(Error('칸 나누기 부품을 불러오지 못했어요.'));};document.head.append(s);});
}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';if(fn)b.addEventListener('click',fn);return b;};

let current=null;
export async function openDock({toast=()=>{}}={}){
 if(current){current.focus();return current;}
 const dv=await loadLib();
 const shell=el('section','dk-board');shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');shell.setAttribute('aria-label','칸 나누기 판');
 const bar=el('div','dk-bar');
 const title=el('b','dk-title','칸 나누기 판');
 const hint=el('span','dk-hint','탭을 끌어 칸 가장자리에 놓으면 나뉘어요.');
 const pick=el('select','dk-add');pick.setAttribute('aria-label','조각 더하기');
 const host=el('div','dk-host');
 const empty=el('p','dk-empty','[조각 더하기]로 채팅·상황판 칸·화면을 넣어 보세요.');
 const reset=btn('처음 배치로','dk-btn',()=>{api.clear();for(const k of DOCK_DEFAULT)add(k);save();});
 const close=btn('닫기','dk-btn dk-primary',()=>shut());
 bar.append(title,hint,el('span','dk-gap'),pick,reset,close);
 shell.append(bar,host,empty);
 document.body.append(shell);
 document.body.classList.add('dk-open');
 const dark=()=>document.body.dataset.theme==='on';
 const api=new dv.DockviewComponent(host,{
  theme:dark()?dv.themeDark:dv.themeLight,
  disableFloatingGroups:true,
  defaultRenderer:'always',
  createComponent:()=>{const frame=el('iframe','dk-frame');frame.setAttribute('loading','lazy');const root=el('div','dk-panel');root.append(frame);return{element:root,init(p){frame.title=p.title||'조각';frame.src=dockSrc(String(p.params?.key||''));}};},
 });
 const keys=()=>api.panels.map(p=>p.id);
 function paintPick(){
  const have=new Set(keys());pick.textContent='';
  pick.append(new Option(have.size>=DOCK_MAX?`조각은 ${DOCK_MAX}개까지예요`:'＋ 조각 더하기',''));
  const g1=el('optgroup');g1.label='화면';for(const [k,n] of DOCK_PAGES){const o=new Option(n,'p:'+k);o.disabled=have.has('p:'+k);g1.append(o);}
  const g2=el('optgroup');g2.label='상황판 칸';for(const [k,n] of ALL_CELLS){const o=new Option(n,k);o.disabled=have.has(k);g2.append(o);}
  pick.append(g1,g2);pick.disabled=have.size>=DOCK_MAX;
  empty.hidden=have.size>0;
 }
 function add(k,{position}={}){
  if(!dockKnown(k)||api.getPanel(k)||api.panels.length>=DOCK_MAX)return null;
  const ref=api.activePanel;
  return api.addPanel({id:k,component:'frame',title:dockName(k),params:{key:k},...(position?{position}:ref?{position:{referencePanel:ref.id,direction:'right'}}:{})});
 }
 let saveTimer=0;
 function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{writeDock({panels:keys(),layout:api.toJSON()});paintPick();},400);paintPick();}
 pick.addEventListener('change',()=>{const k=pick.value;pick.value='';if(k){add(k);save();}});
 api.onDidLayoutChange(save);
 // 지난 배치 — 읽지 못하면 조각만 차례로
 const saved=readDock();
 let restored=false;
 // 받은 코드로 온 배치도 믿지 않는다(검토 2): 조각 수 DOCK_MAX 까지 · 조각 이름(id)과 주소 열쇠(params.key)가 같고 아는 조각일 때만
const preOk=l=>{const ps=l&&typeof l.panels==='object'?Object.values(l.panels):[];return ps.length>0&&ps.length<=DOCK_MAX&&ps.every(p=>dockKnown(p?.id)&&p?.params?.key===p.id);};
if(saved?.layout&&preOk(saved.layout)){try{api.fromJSON(saved.layout);restored=api.panels.length>0&&api.panels.length<=DOCK_MAX&&api.panels.every(p=>dockKnown(p.id)&&p.params?.key===p.id);if(!restored)api.clear();}catch{api.clear();}}
 if(!restored)for(const k of saved?.panels||DOCK_DEFAULT)add(k);
 paintPick();
 const fit=()=>{const r=host.getBoundingClientRect();api.layout(r.width,r.height);};
 const ro=new ResizeObserver(fit);ro.observe(host);fit();
 const mo=new MutationObserver(()=>{api.updateOptions?.({theme:dark()?dv.themeDark:dv.themeLight});});mo.observe(document.body,{attributes:true,attributeFilter:['data-theme']});
 const onKey=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();shut();}};
 document.addEventListener('keydown',onKey);
 function shut(){
  clearTimeout(saveTimer);writeDock({panels:keys(),layout:api.toJSON()});
  ro.disconnect();mo.disconnect();document.removeEventListener('keydown',onKey);
  try{api.dispose();}catch{}
  shell.remove();document.body.classList.remove('dk-open');current=null;
  document.getElementById('wd-open')?.focus();
 }
 current={focus:()=>close.focus(),close:shut};
 close.focus();
 toast('칸 나누기 판을 펼쳤어요. 닫아도 배치는 그대로 남아요.');
 return current;
}
