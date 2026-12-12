// 테마 만들기 · 배치 공유 코드 창(2026-12-12 대격변 묶음 2 — desk-ui.js 창 메뉴가 처음 누를 때 불러온다).
import {savedText} from './where-saved.js';
import {ACCENTS,SEASONS,TEXT_SIZES,ROUNDS,readTheme,saveTheme,cleanTheme,DEFAULT_ACCENT} from './desk-theme.js';
import {makeShareCode,readShareCode} from './desk-share.js';
import {newSceneId,SCENE_MAX} from './board-scenes.js';
import {DOCK_KEY,readDock,writeDock} from './desk-dock-store.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';if(fn)b.addEventListener('click',fn);return b;};
function line(title,sub,control){
 const r=el('div','mk-feel-row');const words=el('div');words.append(el('b',null,title));
 for(const s of [].concat(sub))if(s)for(const one of String(s).match(/[^.?!]+[.?!]*/g).map(x=>x.trim()).filter(Boolean))words.append(el('span',null,one));
 r.append(words,control||el('span'));return r;
}
function seg(options,current,pick,label){
 const box=el('span','mk-feel-seg');box.setAttribute('role','group');box.setAttribute('aria-label',label);
 for(const [value,text] of options){const b=btn(text,'small',()=>pick(value));b.setAttribute('aria-pressed',String(value===current));box.append(b);}
 return box;
}
function dialogShell(id,title){
 const d=el('dialog','ask-dialog mk-feel wd-dialog');d.setAttribute('aria-labelledby',id);
 const h=el('h2',null,title);h.id=id;
 const body=el('div','mk-feel-body');const foot=el('div','ask-actions mk-keys-foot');
 d.append(h,body,foot);
 d.addEventListener('close',()=>d.remove());
 document.body.append(d);
 return{d,body,foot,show(){try{d.showModal();}catch{d.setAttribute('open','');}}};
}

// ── 테마 만들기 ────────────────────────────────────────────────
export function openThemeDialog({toast=()=>{}}={}){
 const {d,body,foot,show}=dialogShell('wd-theme-title','테마 만들기');
 const lead=el('p','mk-keys-lead',savedText('강조색·글자 크기·둥글기를 고르면 바로 바뀌어요. 이 PC의 먼치킨 창·따로 띄운 창·미니 바에 함께 써요.','device'));
 body.before(lead);
 function paint(){
  const t=readTheme();body.textContent='';
  const seasons=el('span','wd-swatches');seasons.setAttribute('role','group');seasons.setAttribute('aria-label','계절 테마');
  for(const s of SEASONS){const b=btn('','wd-season',()=>{saveTheme({...t,season:t.season===s.id?null:s.id,accent:t.season===s.id?DEFAULT_ACCENT:s.accent});paint();});b.style.setProperty('--sw',s.accent);b.innerHTML=`<i aria-hidden="true"></i><span>${s.name}</span>`;b.title=s.note;b.setAttribute('aria-pressed',String(t.season===s.id));seasons.append(b);}
  body.append(line('계절 테마','봄·여름·가을·겨울 색으로 한 번에 바꿔요.',seasons));
  const colors=el('span','wd-swatches');colors.setAttribute('role','group');colors.setAttribute('aria-label','강조색');
  for(const [hex,name] of ACCENTS){const b=btn('','wd-swatch',()=>{saveTheme({...t,accent:hex,season:null});paint();});b.style.setProperty('--sw',hex);b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(t.accent===hex&&!t.season));colors.append(b);}
  const pick=el('label','wd-swatch wd-pick');pick.title='직접 고르기';const input=el('input');input.type='color';input.value=t.accent.toLowerCase();input.setAttribute('aria-label','강조색 직접 고르기');
  input.addEventListener('change',()=>{saveTheme({...readTheme(),accent:input.value,season:null});paint();});pick.append(input);colors.append(pick);
  body.append(line('강조색','단추·켜진 스위치·고른 것에 쓰는 색이에요. 글자가 잘 안 읽히는 색은 저절로 진하게 맞춰요.',colors));
  body.append(line('글자 크기','',seg(TEXT_SIZES.map(x=>[x[0],x[1]]),t.text,v=>{saveTheme({...t,text:v});paint();},'글자 크기')));
  body.append(line('둥글기','칸·단추 모서리예요.',seg(ROUNDS.map(x=>[x[0],x[1]]),t.round,v=>{saveTheme({...t,round:v});paint();},'둥글기')));
  const pv=el('div','wd-preview');pv.setAttribute('aria-hidden','true');
  pv.innerHTML='<div class="wd-pv-card"><b>미리 보기</b><span>오늘 방송도 먼치킨과 함께해요.</span><div class="wd-pv-row"><span class="wd-pv-btn">저장</span><span class="wd-pv-sw"><i></i></span><span class="wd-pv-chip">고른 것</span></div></div>';
  body.append(pv);
 }
 foot.append(btn('처음대로','',()=>{saveTheme(cleanTheme(null));paint();toast('처음 테마로 돌렸어요.');}),btn('닫기','primary',()=>d.close()));
 paint();show();
 return d;
}

// ── 배치 공유 코드 ────────────────────────────────────────────
// 만들기: 장면 하나 + (고르면) 상황판 장면·칸 나누기 판·테마 → 'MK1-…' 한 줄. 받기: 붙여 넣기 → 들어 있는 것 보여 주기 → 고른 것만 넣기.
async function copyText(text,area){
 try{await navigator.clipboard.writeText(text);return true;}catch{}
 try{area.select();return document.execCommand('copy');}catch{return false;}
}
export function openShareDialog({toast=()=>{},desk,api,scenes=[]}={}){
 const {d,body,foot,show}=dialogShell('wd-share-title','배치 공유 코드');
 const lead=el('p','mk-keys-lead','내 창 배치를 코드 한 줄로 만들어 다른 DJ와 나눠요. 창 자리·화면 이름·모양만 들어 있고, 청취자 정보는 들어가지 않아요.');
 body.before(lead);
 const tabs=el('div','mk-feel-seg wd-tabs');tabs.setAttribute('role','tablist');
 let mode='make';
 const filled=scenes.filter(s=>!s.empty);
 function paint(){
  body.textContent='';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  body.append(tabs);
  if(mode==='make')paintMake();else paintTake();
 }
 for(const [m,label] of [['make','내 배치 나누기'],['take','받은 코드 넣기']]){const b=btn(label,'small',()=>{mode=m;paint();});b.dataset.mode=m;tabs.append(b);}
 function paintMake(){
  const sel=el('select');sel.setAttribute('aria-label','나눌 장면');
  sel.append(new Option('장면 없이',''));
  for(const s of filled)sel.append(new Option(`${s.slot}. ${s.name}`,String(s.slot)));
  if(filled.length)sel.value=String(filled[0].slot);
  body.append(line('장면','저장해 둔 장면 하나를 넣어요.',sel));
  const checks={};
  const box=el('div','wd-checks');
  for(const [k,label,on] of [['board','상황판 칸 배치',true],['dock','칸 나누기 판',Boolean(readDock())],['theme','테마',true]]){const l=el('label','wd-checkline');const c=el('input');c.type='checkbox';c.checked=on;checks[k]=c;l.append(c,el('span',null,label));box.append(l);}
  body.append(line('같이 넣기','',box));
  const out=el('textarea','wd-code');out.readOnly=true;out.rows=3;out.placeholder='[코드 만들기]를 누르면 여기에 나와요.';out.setAttribute('aria-label','만든 코드');
  const make=btn('코드 만들기','primary',async()=>{
   try{
    const scene=sel.value?(await desk('export',{slot:Number(sel.value)}))?.scene:null;
    let board=null;if(checks.board.checked){try{board=(await api('f/board/layout'))?.layout||null;}catch{}}
    const code=makeShareCode({scene,board,dock:checks.dock.checked?readDock():null,theme:checks.theme.checked?readTheme():null});
    out.value=code;const ok=await copyText(code,out);toast(ok?'코드를 복사했어요. 디스코드 등에 붙여 넣어 나눠요.':'코드를 만들었어요. 글을 골라 복사해 주세요.');
   }catch(e){toast(e?.message||'코드를 만들지 못했어요.');}
  });
  // 만든 뒤 다시 복사할 수 있게 [복사하기](디자인 검토)
  const copy=btn('복사하기','',async()=>{if(!out.value)return;const ok=await copyText(out.value,out);toast(ok?'복사했어요.':'글을 골라 복사해 주세요.');});
  body.append(out);foot.replaceChildren(btn('닫기','',()=>d.close()),copy,make);
 }
 function paintTake(){
  const input=el('textarea','wd-code');input.rows=3;input.placeholder="받은 코드(MK1-로 시작)를 붙여 넣어 주세요.";input.setAttribute('aria-label','받은 코드');
  const found=el('div','wd-found');
  body.append(input,found);
  let got=null;
  const read=()=>{found.textContent='';got=null;if(!input.value.trim())return;try{got=readShareCode(input.value);}catch(e){found.append(el('p','wd-bad',e.message));return;}paintFound();};
  input.addEventListener('input',read);
  const take=btn('넣기','primary',async()=>{
   if(!got){toast('먼저 코드를 붙여 넣어 주세요.');return;}
   const done=[];
   try{
    if(got.scene&&found.querySelector('[data-take=scene]')?.checked){const slot=Number(found.querySelector('select')?.value||5);await desk('import',{slot,scene:got.scene});done.push(`장면 ${slot}`);}
    if(got.board&&found.querySelector('[data-take=board]')?.checked){const r=await api('f/board/layout');const layout=r?.layout;if(layout){const room=SCENE_MAX-layout.scenes.length;if(room<=0)throw Error('상황판 장면이 가득 찼어요(12개). 하나를 지운 뒤 다시 넣어 주세요.');for(const s of got.board.scenes.slice(0,room)){const id=newSceneId(layout.scenes);layout.scenes.push({id,name:(s.name+' (받음)').slice(0,20),cards:s.cards});}await api('f/board/layout',{layout});done.push('상황판 장면');}}
    if(got.dock&&found.querySelector('[data-take=dock]')?.checked){writeDock(got.dock);done.push('칸 나누기 판');}
    if(got.theme&&found.querySelector('[data-take=theme]')?.checked){saveTheme({...readTheme(),...got.theme});done.push('테마');}
    toast(done.length?`${done.join('·')}을 넣었어요.`:'넣을 것을 골라 주세요.');
    if(done.length)d.close();
   }catch(e){toast(String(e?.message||'넣지 못했어요.').replace(/^Error invoking remote method '[^']+': (Error: )?/,''));}
  });
  function paintFound(){
   const box=el('div','wd-checks');
   const add=(k,label,extra)=>{const l=el('label','wd-checkline');const c=el('input');c.type='checkbox';c.checked=true;c.dataset.take=k;l.append(c,el('span',null,label));box.append(l);if(extra)box.append(extra);};
   if(got.scene){const sel=el('select');sel.setAttribute('aria-label','넣을 장면 자리');for(const s of scenes)sel.append(new Option(`${s.slot}. ${s.empty?'빈 자리':s.name+'(덮어씀)'}`,String(s.slot)));const empty=scenes.find(s=>s.empty);sel.value=String(empty?.slot||5);const w=el('div','wd-slotpick');w.append(el('span',null,'넣을 자리'),sel);add('scene',`장면 '${got.scene.name}' — 따로 띄운 창 ${got.scene.pieces.length}개`,w);}
   if(got.board)add('board',`상황판 장면 ${got.board.scenes.length}개(내 장면 뒤에 더해요)`);
   if(got.dock)add('dock',`칸 나누기 판 — 조각 ${got.dock.panels.length}개`);
   if(got.theme)add('theme','테마');
   found.append(line('들어 있는 것','넣을 것만 골라요.',box));
  }
  foot.replaceChildren(take,btn('닫기','',()=>d.close()));
  setTimeout(()=>input.focus());
 }
 paint();show();
 return d;
}
export {DOCK_KEY};
