// 방송 배경 슬라이드: 위에는 지금 방송 화면, 아래에는 차례대로 놓인 사진 줄이에요. 사진과 사진 사이에 몇 초인지 보여요.
import {pane,word,paint,wire,button,toggle,stepper,ico,esc} from './kit.js';
import {hand,noPhoto,dial} from './slides-art.js';
import {addBackground} from '../../api.js';

const thumb=p=>p.thumbnailUrl||'/api/backgrounds/'+encodeURIComponent(p.id)+'/thumb';
const large=p=>thumb(p).replace(/\/thumb$/,'/image');

export function mount(box,kit){
 let extra=[],dragging=null,sheetBox=null,kept=30;
 box.innerHTML='<div class="top"><div class="show"></div><div class="speed"></div></div><div class="strip"></div>';
 const [show,speed,strip]=['.show','.speed','.strip'].map(s=>box.querySelector(s));
 const library=()=>{const rows=kit.app?.backgrounds||[];return [...rows,...extra.filter(p=>!rows.some(r=>r.id===p.id))];};
 const ids=()=>kit.config.slides||[];
 const photo=id=>library().find(p=>p.id===id);
 const seconds=()=>Number(kit.config.seconds)||0;
 const nowId=()=>kit.live?kit.app?.broadcast?.currentBackground?.id:null;
 const put=next=>{kit.change('slides',next);update(true);};
 function phone(p){
  return `<div class="phone">${p?`<img alt="" src="${esc(large(p))}">`:noPhoto}<div class="bar"><i>${esc([...(kit.bot?.nickname||'DJ')][0])}</i><b>${esc(kit.bot?.nickname||'DJ')}</b>${kit.live?'<em>LIVE</em>':''}</div><div class="talk" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
 }
 function update(force=false){
  const list=ids(),n=list.length,on=kit.config.on?.slides===true,found=list.indexOf(nowId()),other=kit.live&&n>0&&found<0,at=Math.max(0,found),here=photo(other?nowId():list[at]),auto=seconds()>0;
  if(auto)kept=seconds();
  const after=other&&Number.isInteger(kit.state.nextSlide)?kit.state.nextSlide:other?0:at+1,next=n>1&&photo(list[after%n]),before=!other&&n>2&&photo(list[(at-1+n)%n]);
  paint(show,`<section class="room${here?'':' none'}">${here?`<img class="blur" alt="" src="${esc(thumb(here))}">`:''}
   <div class="say"><b>${kit.live?'지금 방송 화면':'방송 전'}</b><h2>${other?'다른 배경':n?`${at+1}번 사진`:'사진을 골라요'}</h2></div>
   <div class="row3">${before?`<img class="side" alt="" src="${esc(thumb(before))}">`:'<span></span>'}${phone(here)}${next?`<img class="side" alt="다음 사진" src="${esc(thumb(next))}">`:'<span></span>'}</div>
   <div class="go">${n?button('다음 사진으로',{act:'start',icon:'SkipForward',kind:'primary',disabled:!kit.live||!on||n<2,title:!kit.live?'방송 중에 넘길 수 있어요.':!on?'위의 스위치를 켜 주세요.':n<2?'사진을 두 장 넘게 골라 주세요.':null}):button('사진 고르기',{run:'pick',icon:'Images',kind:'primary'})}</div></section>`);
  paint(speed,pane('넘기는 방법',`${toggle('','저절로 넘기기',auto,{run:'auto'})}
   <div class="how ${auto?'auto':'byHand'}">${auto?`<div class="dial">${dial}<b>${seconds()}<i>초</i></b></div>`:`<div class="press" aria-hidden="true">${hand}</div>`}${auto?'':'<p>손으로 넘길 때만 바뀌어요</p>'}</div>
   ${auto?stepper('seconds','몇 초마다',seconds(),{min:1,max:86400,step:5}):''}
   <div class="cmds"><div>${word('!배경넘김')}<small>다음 사진</small></div><div>${word('!배경넘김 '+Math.min(3,Math.max(1,n)))}<small>${Math.min(3,Math.max(1,n))}번 사진</small></div><small class="who">DJ · 매니저</small></div>`),force);
  if(dragging)return;
  const link=last=>`<li class="gap" aria-hidden="true">${auto?`<b>${seconds()}초</b>`:hand}<svg viewBox="0 0 40 12"><path d="${last?'M36 1v5a4 4 0 0 1-4 4H4m5-5L4 10':'M2 6h34m-6-5 6 5-6 5'}"/></svg></li>`;
  paint(strip,pane(n?`사진 ${n}장`:'사진 줄',`<ol class="films">${n?list.map((id,i)=>{const p=photo(id);return `<li class="film${kit.live&&id===nowId()?' now':''}" draggable="true" tabindex="0" data-film="${i}" aria-label="${i+1}번 사진 ${esc(p?.name||'')}. 왼쪽 오른쪽 화살표로 차례를 바꿔요.">${p?`<img alt="" draggable="false" src="${esc(thumb(p))}">`:'<span class="gone">지운 사진</span>'}<i>${i+1}</i><button type="button" data-do="drop:${i}" aria-label="${i+1}번 사진 빼기">×</button></li>${n>1?link(i===n-1):''}`;}).join(''):`<li class="film ghost">${noPhoto}</li>`.repeat(4)}
   <li><button type="button" class="more" data-do="pick">${ico('Images')}<b>사진 고르기</b></button></li></ol>`,n>1?'<small>끌어서 차례를 바꿔요</small>':''),force);
 }
 // 사진 고르기 창: 누른 차례대로 번호가 붙어요. 새 사진은 배경 보관함에 바로 들어가요.
 function pick(){
  const d=sheetBox=kit.dialog('사진 고르기','<div class="grid"></div><button type="button" class="primary done">다 골랐어요</button>','stg-slides-pick');
  const grid=d.querySelector('.grid');
  const draw=()=>{const list=ids();grid.innerHTML=`<label class="add"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple>${ico('Images')}<b>내 컴퓨터에서</b></label>`+library().map(p=>{const i=list.indexOf(p.id);return `<button type="button" data-id="${esc(p.id)}" aria-pressed="${i>=0}" aria-label="${esc(p.name)}"><img alt="" loading="lazy" src="${esc(thumb(p))}">${i>=0?`<i>${i+1}</i>`:''}</button>`;}).join('');};
  draw();
  grid.onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id,list=ids();put(list.includes(id)?list.filter(x=>x!==id):[...list,id]);draw();};
  grid.onchange=async e=>{
   const files=[...e.target.files];e.target.disabled=true;
   for(const file of files)try{const r=await addBackground(file);extra=r.backgrounds;if(r.addedId)put([...ids(),r.addedId]);}catch(err){kit.notify(err.message);}
   if(kit.alive())draw();
  };
  d.querySelector('.done').onclick=()=>d.close();
 }
 const move=(from,to)=>{const list=[...ids()];if(to<0||to>=list.length||from===to)return;list.splice(to,0,...list.splice(from,1));put(list);strip.querySelector('[data-film="'+to+'"]')?.focus();};
 strip.addEventListener('dragstart',e=>{const f=e.target.closest('[data-film]');if(!f)return;dragging=f;f.classList.add('drag');e.dataTransfer.effectAllowed='move';});
 strip.addEventListener('dragover',e=>{if(!dragging)return;e.preventDefault();strip.querySelector('.over')?.classList.remove('over');e.target.closest('[data-film]')?.classList.add('over');});
 strip.addEventListener('drop',e=>{const to=e.target.closest('[data-film]'),from=dragging;e.preventDefault();dragging=null;if(from&&to)move(Number(from.dataset.film),Number(to.dataset.film));});
 strip.addEventListener('dragend',()=>{dragging=null;for(const f of strip.querySelectorAll('.drag,.over'))f.classList.remove('drag','over');});
 strip.addEventListener('keydown',e=>{const f=e.target.closest('[data-film]');if(!f||e.target!==f||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();const i=Number(f.dataset.film);move(i,i+(e.key==='ArrowLeft'?-1:1));});
 speed.addEventListener('change',e=>{if(e.target.dataset.set==='auto'){kit.change('seconds',e.target.checked?kept:0);update(true);}else update();});
 wire(box,kit,{pick,drop(i){put(ids().filter((_,n)=>n!==Number(i)));}});
 return {update:()=>update(),dispose(){sheetBox?.close?.();}};
}
