// 차분한 화면 도구(2026-11-07 사용자 "UI가 너무 지저분해 — 대부분의 모든 곳이 그래"). 모양은 calm.css.
// 모든 화면이 같은 방식으로: 긴 설명은 ⓘ 나 접는 칸으로, 자주 안 바꾸는 설정은 "⚙ 설정" 접는 칸으로, 여러 내용은 작은 탭으로.
// DOM 요소를 돌려준다(innerHTML 문자열이 필요한 화면은 foldHtml·tipHtml + wireCalm(root)).

const store={
 get(k){try{return localStorage.getItem('calm:'+k);}catch{return null;}},
 set(k,v){try{localStorage.setItem('calm:'+k,v);}catch{}},
};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 접는 칸 제목 앞 "⚙ "(그림 문자)는 선 아이콘으로 그린다(2026-11-16 UI 검토 B6 — 톱니 그림 문자·▶ 세모·> 꺾쇠가 섞여 있었다). 제목 글은 예전 그대로 받는다.
const GEAR=/^⚙️?\s*/;
const gearTitle=t=>{const s=String(t??'');return GEAR.test(s)?'<i class="ui-gear" aria-hidden="true"></i>'+esc(s.replace(GEAR,'')):esc(s);};

// 접는 칸. key 가 있으면 열고 닫은 상태를 이 PC 에 기억한다. sub = 제목 오른쪽 작은 글(예: "자동 박제 켜짐").
export function fold(title,{key='',open=false,plain=false,sub='',className='',children=[]}={}){
 const d=el('details','calm-fold'+(plain?' plain':'')+(className?' '+className:''));const s=el('summary');const head=el('span');if(GEAR.test(String(title??''))){const g=el('i','ui-gear');g.setAttribute('aria-hidden','true');head.append(g,String(title).replace(GEAR,''));}else head.textContent=title;s.append(head);
 const subEl=el('span','calm-sub',sub);if(!sub)subEl.hidden=true;s.append(subEl);
 const body=el('div','calm-fold-body');body.append(...children);d.append(s,body);
 const saved=key?store.get('fold:'+key):null;d.open=saved==null?open:saved==='1';
 if(key)d.addEventListener('toggle',()=>store.set('fold:'+key,d.open?'1':'0'));
 d.body=body;d.setSub=t=>{subEl.textContent=t||'';subEl.hidden=!t;};
 return d;
}

// ⓘ 도움말 단추. 누르면 글이 뜨고, 바깥을 누르거나 Esc 면 닫힌다.
export function tip(text,label='도움말'){
 const w=el('span','calm-tip'),b=el('button','', 'i'),pop=el('span','calm-tip-pop',text);
 b.type='button';b.setAttribute('aria-label',label);b.setAttribute('aria-expanded','false');b.title=label;pop.hidden=true;pop.setAttribute('role','tooltip');
 // 화면 고정 자리라서 스크롤하면 닫는다(단추와 떨어져 떠 있지 않게).
 const close=()=>{pop.hidden=true;b.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);document.removeEventListener('scroll',onScroll,true);removeEventListener('resize',close);};
 const onScroll=e=>{if(!pop.contains(e.target))close();};
 const outside=e=>{if(!w.contains(e.target))close();};const key=e=>{if(e.key==='Escape'){e.stopPropagation();close();}};
 // 단추 아래 가운데에 두되 화면 밖으로 나가면 안쪽으로 당긴다. 아래 자리가 모자라면 위로.
 const place=()=>{const r=b.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight,vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  let left=r.left+r.width/2-w/2;left=Math.max(8,Math.min(left,vw-w-8));let top=r.bottom+6;if(top+h>vh-8&&r.top-h-6>8)top=r.top-h-6;
  pop.style.left=`${Math.round(left)}px`;pop.style.top=`${Math.round(top)}px`;};
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(pop.hidden){pop.hidden=false;place();b.setAttribute('aria-expanded','true');document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);document.addEventListener('scroll',onScroll,true);addEventListener('resize',close);}else close();});
 w.append(b,pop);return w;
}

// 짧은 안내. 두 줄 넘으면 잘라 보이고 누르면 다 보인다.
export function note(text){const p=el('p','calm-note',text);p.title='누르면 다 보여요';p.addEventListener('click',()=>p.classList.toggle('open'));return p;}

// 작은 탭. items = [{id,label,pane:Element}]. 고른 탭은 key 로 기억한다. 돌려주는 값: {bar, panes, show(id)}
export function tabs(items,{key='',initial=''}={}){
 const bar=el('div','calm-tabs');bar.setAttribute('role','tablist');const panes=[];
 const show=id=>{for(const it of items){const on=it.id===id;it.btn.setAttribute('aria-selected',String(on));it.pane.hidden=!on;}if(key)store.set('tab:'+key,id);};
 for(const it of items){it.btn=el('button','',it.label);it.btn.type='button';it.btn.setAttribute('role','tab');it.btn.addEventListener('click',()=>show(it.id));bar.append(it.btn);it.pane.classList.add('calm-pane');panes.push(it.pane);}
 const saved=key?store.get('tab:'+key):null;show(items.some(i=>i.id===saved)?saved:(initial||items[0]?.id));
 return {bar,panes,show};
}

// 넘치는 단추를 "더보기 ▾" 메뉴로. box 안의 단추들 중 자리가 모자라면 뒤에서부터 메뉴로 옮긴다.
export function overflow(box,{label='더보기 ▾'}={}){
 box.classList.add('calm-overflow');const more=el('button','calm-more',label);more.type='button';more.setAttribute('aria-haspopup','true');more.setAttribute('aria-expanded','false');
 const menu=el('div','calm-more-menu');menu.hidden=true;document.body.append(menu);
 const place=()=>{const r=more.getBoundingClientRect();menu.style.position='fixed';menu.style.top=`${Math.round(r.bottom+6)}px`;menu.style.right=`${Math.max(8,Math.round(innerWidth-r.right))}px`;menu.style.left='auto';};
 const close=()=>{menu.hidden=true;more.setAttribute('aria-expanded','false');};
 more.addEventListener('click',e=>{e.stopPropagation();if(menu.hidden){place();menu.hidden=false;more.setAttribute('aria-expanded','true');}else close();});
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==more)close();},true);
 menu.addEventListener('click',()=>close());
 const fit=()=>{
  const items=[...box.children].filter(c=>c!==more).concat([...menu.children]);box.replaceChildren(...items);
  const avail=box.clientWidth;if(!avail)return;let used=0,moved=[];const gap=6;
  box.append(more);const moreW=more.offsetWidth+gap;more.remove();
  const kids=[...box.children];const widths=kids.map(k=>k.offsetWidth+gap);const total=widths.reduce((a,b)=>a+b,0);
  if(total<=avail){menu.replaceChildren();return;}
  for(let i=0;i<kids.length;i++){if(used+widths[i]+moreW>avail){moved=kids.slice(i);break;}used+=widths[i];}
  menu.replaceChildren(...moved);box.append(more);
 };
 const ro=new ResizeObserver(()=>fit());ro.observe(box);
 return {refit:fit,menu,more};
}

// 묻는 창(봇·송출 둘 다 — dialogs.js 는 송출 전용이라 봇 화면은 이것을 쓴다, 2026-11-07).
// okLabel 이 있으면 그 글자의 빨간 단추(되돌릴 수 없는 일). 돌려주는 값: 누르면 true, 취소·Esc 면 false.
export function confirmBox(message,okLabel=''){
 return new Promise(resolve=>{
  const prev=document.activeElement,d=el('dialog','calm-confirm'),p=el('p','',message),row=el('div','calm-actions');
  const no=el('button','', '취소'),yes=el('button',okLabel?'danger':'primary',okLabel||'확인');no.type=yes.type='button';
  row.append(el('span','calm-spacer'),no,yes);d.append(p,row);document.body.append(d);
  let done=false;const end=v=>{if(done)return;done=true;d.close();d.remove();if(prev?.isConnected)prev.focus?.({preventScroll:true});resolve(v);};
  no.addEventListener('click',()=>end(false));d.addEventListener('cancel',e=>{e.preventDefault();end(false);});
  // 빨간 단추(되돌릴 수 없는 일)는 길게 눌러 확인(2026-12-12 대격변 묶음 1 — 원칙 6 "실수해도 괜찮다"): 마우스·손가락·Space·Enter 를 0.8초 누르고 있으면 실행.
  //  짧게 누르면 "꾹 눌러 주세요" 한 줄만. 화면 코드가 부르는 click()(사람이 누른 것이 아님 — 시험·자동 처리)은 바로 실행.
  // 안내 글은 처음부터 보인다(누르는 법을 미리 알고 · 글이 늦게 생겨 단추가 밀리지 않게). 짧게 누르면 글이 한 번 강조된다.
  if(okLabel){const hint=el('p','mk-hold-hint',HOLD_HINT);d.append(hint);holdToConfirm(yes,()=>end(true),{onShort:()=>holdNudge(hint)});}
  else yes.addEventListener('click',()=>end(true));
  d.showModal();no.focus();
 });
}

// 길게 눌러 확인(위 confirmBox 와 나중 묶음의 지우기 단추가 같이 쓴다). ms 동안 누르고 있으면 run — 단추 안이 왼쪽부터 차오른다(mk-feel.css .mk-hold).
export const HOLD_HINT='실수를 막으려고 단추를 꾹 누르고 있어야 실행돼요.';
export function holdNudge(hint){hint.classList.remove('is-nudge');void hint.offsetWidth;hint.classList.add('is-nudge');}
export function holdToConfirm(button,run,{ms=800,onShort=()=>{}}={}){
 button.classList.add('mk-hold');button.style.setProperty('--mk-hold-ms',ms+'ms');
 if(!button.title)button.title='꾹 눌러서 확인';
 let timer=0,started=0,done=false;
 // 누르는 동안 창을 떠나면(Alt+Tab·알림 창 — keyup 이 안 온다) 그 자리에서 멈춘다: 손을 뗀 것으로 본다(저절로 실행 안 됨)
 const view=button.ownerDocument?.defaultView,away=()=>stop();
 const watch=on=>{const f=on?'addEventListener':'removeEventListener';view?.[f]?.('blur',away);button.ownerDocument?.[f]?.('visibilitychange',away);};
 const start=()=>{if(done||timer||button.disabled)return;started=Date.now();watch(true);button.classList.add('is-holding');button.style.setProperty('--mk-hold','1');timer=setTimeout(()=>{timer=0;done=true;watch(false);button.classList.remove('is-holding');import('./mk-sound.js').then(m=>m.playSound('tap')).catch(()=>{});run();},ms);};
 const stop=()=>{if(!timer)return;clearTimeout(timer);timer=0;watch(false);button.classList.remove('is-holding');button.style.setProperty('--mk-hold','0');if(Date.now()-started<ms)onShort();};
 // 휴대폰 길게 누르기: 글 고르기·메뉴가 끼어들어 누르기가 끊기지 않게
 button.addEventListener('contextmenu',e=>e.preventDefault());
 button.addEventListener('pointerdown',e=>{if(e.button===0)start();});
 for(const t of ['pointerup','pointerleave','pointercancel','blur'])button.addEventListener(t,stop);
 // 키보드: Space·Enter 를 누르고 있기(한글 조합 중 Enter 는 넘김 — enterKey)
 button.addEventListener('keydown',e=>{if((e.key===' '||enterKey(e))&&!e.repeat){e.preventDefault();start();}});
 button.addEventListener('keyup',e=>{if(e.key===' '||enterKey(e)){e.preventDefault();stop();}});
 // 사람이 누른 click 은 위에서 처리했다. 코드가 부른 click()(isTrusted false)만 바로 실행한다.
 button.addEventListener('click',e=>{if(!e.isTrusted&&!done){done=true;run();}});
 return button;
}

// 글 칸의 Enter 로 바로 실행할 때(봇·송출 둘 다, 2026-11-23 모던 웹 검사 ①): if(enterKey(e)){e.preventDefault();…}
// 한글 입력기는 마지막 글자를 Enter 로 마무리한다 — 그 Enter(조합 중)는 넘겨야 덜 친 글로 실행되거나 두 번 실행되지 않는다. 조합이 끝난 Enter 에서 한 번만.
// 키 번호 229 도 본다: 크롬은 입력기가 받은 키를 229 로 알리는데, isComposing 이 먼저 풀린 채 그 Enter 가 오는 때가 있다(송출 채팅 칸 chat-ui.js 와 같은 검사).
export const enterKey=e=>e?.key==='Enter'&&!e.isComposing&&e.keyCode!==229;

// 문자열로 그리는 화면용: foldHtml·tipHtml 로 만든 뒤 wireCalm(root) 한 번이면 기억·열고 닫기가 붙는다.
export const foldHtml=(title,inner,{key='',open=false,plain=false,sub=''}={})=>`<details class="calm-fold${plain?' plain':''}"${key?` data-calm-key="${esc(key)}"`:''}${open?' open':''}><summary><span>${gearTitle(title)}</span>${sub?`<span class="calm-sub">${esc(sub)}</span>`:''}</summary><div class="calm-fold-body">${inner}</div></details>`;
export const tipHtml=(text,label='도움말')=>`<span class="calm-tip" data-calm-tip="${esc(text)}" data-calm-label="${esc(label)}"></span>`;
// 시험용 가짜 DOM 도 읽을 수 있게 :not() 없이 고른 뒤 걸렀는지 따로 본다(2026-11-07).
export function wireCalm(root){
 for(const d of root.querySelectorAll('details.calm-fold[data-calm-key]')){if(d.dataset.calmWired)continue;d.dataset.calmWired='1';const k=d.dataset.calmKey,saved=store.get('fold:'+k);if(saved!=null)d.open=saved==='1';d.addEventListener('toggle',()=>store.set('fold:'+k,d.open?'1':'0'));}
 for(const s of root.querySelectorAll('[data-calm-tip]')){if(s.dataset.calmWired)continue;s.dataset.calmWired='1';const t=tip(s.dataset.calmTip,s.dataset.calmLabel||'도움말');s.replaceWith(t);}
}
