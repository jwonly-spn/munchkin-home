(() => {
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const apps=all('.preview-apps [data-app]'), tabs=all('#feat-tabs [role="tab"]');
  const panel=t=>document.getElementById(t.getAttribute('aria-controls'));
  const strip=document.getElementById('feat-tabs');
  if(!strip||!apps.length)return;
  function choose(tab){
    const app=tab.dataset.for;
    apps.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.app===app)));
    tabs.forEach(t=>{
      const on=tab===t;
      t.hidden=app!==t.dataset.for;
      t.setAttribute('aria-selected',String(on));
      t.tabIndex=on?0:-1;
      panel(t).hidden=!on;
    });
    document.getElementById('live').hidden=tab.id!=='t-call';
    document.getElementById('pick').hidden=tab.id!=='t-pick';
    document.getElementById('basic').hidden=app==='extra';
    const chat=panel(tab).querySelector('[data-chat]');
    if(chat)chat.scrollTop=0;
  }
  apps.forEach(b=>b.addEventListener('click',()=>choose(tabs.find(t=>t.dataset.for===b.dataset.app))));
  tabs.forEach(t=>t.addEventListener('click',()=>choose(t)));
  strip.addEventListener('keydown',e=>{
    const visible=tabs.filter(t=>!t.hidden),i=visible.indexOf(e.target);
    if(i<0)return;
    const cols=visible.filter(t=>t.offsetTop===visible[0].offsetTop).length;
    const v={ArrowRight:i+1,ArrowDown:i+cols,ArrowLeft:i-1,ArrowUp:i-cols,Home:0,End:visible.length-1}[e.key];
    if(v===undefined)return;
    e.preventDefault();
    const next=visible[(v+visible.length)%visible.length];
    choose(next);next.focus();
  });
  function openHash(id){
    const t=tabs.find(b=>panel(b).id===id) || (id==='live'?document.getElementById('t-call'):id==='pick'?document.getElementById('t-pick'):null);
    if(!t)return false;
    choose(t);return true;
  }
  const choices=all('.cmd-set button');
  choices.forEach(b=>b.addEventListener('click',()=>{
    choices.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));
    const {command,action,cost}=b.dataset;
    for(const [id,value] of Object.entries({command,action,cost:cost+'스푼',left:(100-cost)+'스푼'}))
      document.getElementById('spoon-'+id).textContent=value;
    document.getElementById('spoon-meter').style.width=cost+'%';
  }));
  const byId=id=>document.getElementById(id);
  const queue=[];
  for(const b of all('[data-song]'))b.addEventListener('click',()=>{
    const song=b.dataset.song;
    if(!queue.includes(song))queue.push(song);
    byId('song-result').textContent='신청 순서　'+queue.map((s,i)=>(i+1)+'. '+s).join('　');
  });
  for(const b of all('[data-answer]'))b.addEventListener('click',()=>{
    const right=b.dataset.answer==='고양이';
    byId('quiz-result').textContent=right?'정답이에요! 고양이 맞아요.':'한 번 더! 야옹 하고 울어요.';
    for(const option of all('[data-answer]'))option.classList.toggle('chosen',b===option&&right);
  });
  const tiles=all('[data-tile]');
  for(const b of tiles)b.addEventListener('click',()=>{
    const n=Number(b.dataset.tile);
    const win=[2,7,12].includes(n);
    b.disabled=true;
    b.textContent=win?'당첨':'꽝';
    b.classList.toggle('chosen',win);
    byId('pick-result').textContent='!뽑기 '+n+' · '+(win?'복권 1장 당첨':'아쉬워요!')+' · 남은 칸 '+tiles.filter(t=>!t.disabled).length;
  });
  byId('play-reset').addEventListener('click',()=>{
    for(const t of tiles){t.disabled=false;t.textContent=t.dataset.tile;t.classList.remove('chosen')}
    byId('pick-result').textContent='원하는 번호를 골라 보세요.';
  });
  if(!openHash(location.hash.slice(1)))choose(tabs[0]);
  window.addEventListener('hashchange',()=>openHash(location.hash.slice(1)));
  for(const a of all('a[href^="#"]'))a.addEventListener('click',()=>openHash(a.hash.slice(1)));
})();

(()=>{
const q=s=>document.querySelector(s),picks=[...document.querySelectorAll('.theme-picks button')];
for(const pick of picks)pick.onclick=()=>{
  for(const el of picks)el.setAttribute('aria-pressed',String(el===pick));
  q('#scene-preview').className=pick.className;
};
const invite=q('#call-invite'),mic=q('#call-mic');
let on=false,mute=false;
function refreshGuest(){
  invite.textContent=on?'게스트 내리기':'여울 초대하기';
  mic.disabled=!on;mic.textContent=mute?'마이크 켜기':'마이크 끄기';
  q('#guest-face').classList.toggle('dusk',on);
  q('#guest-name').textContent=on?(mute?'여울 · 음소거':'여울 · 통화 중'):'빈자리';
}
invite.onclick=()=>{on=!on;mute=false;refreshGuest()};
mic.onclick=()=>{mute=!mute;refreshGuest()};
const letter=q('.letter-mock'),apply=q('#letter-apply'),turn=q('#letter-turn');
let mode=0;
function show(){
  letter.dataset.page=String(mode);
  apply.textContent=mode?'원래 배경으로':'배경으로';
  turn.disabled=!mode;turn.textContent=mode===2?'사진 보기':'다음 장';
  q('#letter-status').textContent=['보낸 사진을 방송 배경으로 바꿔 보세요.','방송 배경 미리보기 · 사진 1 / 2','방송 배경 미리보기 · 사연 2 / 2'][mode];
}
apply.onclick=()=>{mode=mode?0:1;show()};
turn.onclick=()=>{mode=mode===1?2:1;show()};
})();
