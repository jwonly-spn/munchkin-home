// 공용 시세를 누르면 그래프만 바뀐다.
// 막대 하나 = 시세 한 번. 오르면 빨강, 내리면 파랑이라 마지막 막대 색과 ▲▼ 색이 늘 같아요.
import {pane,empty,toggle,button,paint,wire,num,esc,ico} from './kit.js';

const dirOf=n=>n>0?'up':n<0?'down':'flat';
const mark=n=>n>0?'▲':n<0?'▼':'─';
const signed=n=>(n>0?'+':n<0?'−':'')+num(Math.abs(n));
function ticks(lo,hi){
 const raw=(hi-lo)/6,ten=10**Math.floor(Math.log10(raw)),step=Math.max(1,[1,2,2.5,5,10].map(x=>x*ten).find(x=>x>=raw));
 const out=[];for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)out.push(v);
 return out;
}
function chart(s,still){
 const h=s.hist,one=h.length<2;
 let lo=Math.min(...h),hi=Math.max(...h);
 const gap=one||lo===hi?Math.max(2,hi*.1):(hi-lo)*.12;lo=Math.max(0,lo-gap);hi+=gap;
 const y=v=>(hi-v)/(hi-lo)*100,n=Math.max(1,h.length-1),w=100/n,now=h.at(-1),dir=still?'flat':dirOf(s.pct);
 // 첫 시세 앞에는 색 없는 자리만 보여요(진짜 값이 아니라 회색 자리예요).
 const ghost=[8,-5,12,7,-9,-4,10,13,-6,9,-11,-7,6,14,8,-5,9,11];let g=0;
 const bars=one?`<div class="ghost">${ghost.map((d,i)=>{const a=g;g+=d;return `<i style="left:${(i/18*100).toFixed(2)}%;width:${(100/18).toFixed(2)}%;bottom:${12+Math.min(a,g)}%;height:${Math.abs(d)}%"></i>`;}).join('')}</div>`:h.slice(1).map((v,i)=>{const a=h[i],top=y(Math.max(a,v));return `<i class="${dirOf(v-a)}" style="left:${(i*w).toFixed(2)}%;width:${w.toFixed(2)}%;top:${top.toFixed(2)}%;height:${(y(Math.min(a,v))-top).toFixed(2)}%"></i>`;}).join('');
 // 지금 값 이름표와 겹치는 눈금 글은 빼요.
 const grid=ticks(lo,hi).filter(v=>Math.abs(y(v)-y(now))>7&&y(v)<97).map(v=>`<span class="grid" style="top:${y(v).toFixed(2)}%"><em>${num(v)}</em></span>`).join('');
 return `<div class="chart${still?' still':''}" role="img" aria-label="${esc(s.name)} 시세 그래프, 지금 ${num(now)}원"><div class="plot">${grid}<div class="bars">${bars}</div><span class="now ${dir}" style="top:${y(now).toFixed(2)}%"><em>${num(now)}</em></span>${one?`<p class="wait">시세가 바뀔 때마다 막대가 하나씩 생겨요</p>`:''}${still?'<p class="asleep">지금은 쉬는 중</p>':''}<div class="tip" hidden></div></div><div class="when"><span>${one?'':`시세 ${n}번 전`}</span><span>지금</span></div></div>`;
}
// 종목 줄의 작은 그래프: 큰 그래프의 마지막 열두 막대
function spark(s){
 const h=s.hist.slice(-13);if(h.length<2)return '<svg class="spark" viewBox="0 0 72 28" aria-hidden="true"><path d="M2 14H70"/></svg>';
 const lo=Math.min(...h),span=Math.max(...h)-lo||1,y=v=>25-(v-lo)/span*22,n=h.length-1;
 return `<svg class="spark${s.halt||s.ipo?' off':''}" viewBox="0 0 72 28" aria-hidden="true">${h.slice(1).map((v,i)=>{const a=h[i],top=y(Math.max(a,v));return `<rect class="${dirOf(v-a)}" x="${72-(n-i)*6+1}" y="${top.toFixed(1)}" width="4" height="${Math.max(2,y(Math.min(a,v))-top).toFixed(1)}" rx="1"/>`;}).join('')}</svg>`;
}

export function mount(box,kit){
 let picked=null,busy=false;
 box.innerHTML='<div class="stgTop"><section class="stgPane board"></section><section class="stgPane list"></section></div><div class="stgGrid"><div class="king"></div><div class="news"></div><div class="today"></div></div>';
 const el=Object.fromEntries('board list king news today'.split(' ').map(k=>[k,box.querySelector('.'+k)]));
 const rows=()=>kit.state.stocks||[];
 const current=()=>rows().find(s=>s.id===picked)||rows()[0];
 const chg=s=>s.ipo?'<span class="chg flat">청약 중</span>':`<span class="chg ${dirOf(s.pct)}">${mark(s.pct)} ${Math.abs(s.pct)}%</span>`;
 function update(){
  const st=kit.state,s=current(),best=st.kings||[],news=st.news||[];
  const site='<a href="https://주식.먼치킨.com" target="_blank" rel="noopener noreferrer">주식.먼치킨.com</a>';
  if(!s)paint(el.board,empty('시세를 기다리고 있어요.'));
  else if(!el.board.querySelector('.tip:not([hidden])'))paint(el.board,`
   <header class="boardHead"><span class="logo">${esc(s.emoji)}</span><div class="who"><h2>${esc(s.name)}</h2><p>${esc(s.sector)}</p></div>
    <div class="state ${st.stale?'':'open'}"><b>${st.stale?'지난 시세':'지금 시세'}</b></div></header>
   <div class="worth"><strong>${num(s.price)}<em>원</em></strong>${chg(s)}</div>
   ${chart(s,false)}<footer><div class="deals">${site}</div><div class="go">${button('시세판 올리기',{run:'post',disabled:busy||!st.open||st.stale})}</div></footer>`);
  paint(el.list,'<h2>종목별 시세</h2><div class="rows">'+rows().map(x=>`<button type="button" class="stock" data-do="pick:${x.id}" aria-pressed="${s===x}"><span class="emo">${esc(x.emoji)}</span><b>${esc(x.name)}</b>${spark(x)}<span class="cost"><strong>${num(x.price)}원</strong>${chg(x)}</span></button>`).join('')+'</div>');
  paint(el.king,pane('이번 방송 주식왕',best.length?`<ol class="rank">${best.map((r,i)=>`<li${i?'':' class="top"'}><i>${i?i+1:ico('Crown')}</i><b>${esc(r.nickname)}</b><strong class="${dirOf(r.profit)}">${signed(r.profit)}원</strong></li>`).join('')}</ol>`:empty('아직 참여한 사람이 없어요.')));
  paint(el.news,pane('최근 뉴스',news.length?`<ul class="paper">${news.map(x=>`<li><p>${esc(x.text)}</p></li>`).join('')}</ul>`:empty('아직 소식이 없어요.')));
  paint(el.today,pane('채팅 알림',toggle('notice','채팅에 시세 알림',kit.config.notice??st.settings?.notice,{line:'15분마다 시세판과 새 소식을 올려요.'})+(s?'':site)));
 }
 wire(box,kit,{
  pick(id){picked=id;update();},
  async post(){
   if(busy)return;busy=true;update();
   try{await kit.call('f/stock/board',{});kit.notify('채팅에 시세판을 올렸어요.');await kit.refresh();}
   finally{busy=false;if(kit.alive())update();}
  }
 });
 box.addEventListener('click',e=>{
  if(e.target.closest('a')&&window.studioWindow?.openStock){e.preventDefault();void window.studioWindow.openStock().catch(err=>kit.problem(err.message));}
 });
 // 막대 위에 올리면 그때 값
 box.addEventListener('pointermove',e=>{
  const plot=e.target.closest('.plot'),tip=box.querySelector('.tip');if(!tip)return;
  if(!plot){if(!tip.hidden){tip.hidden=true;box.querySelector('.bars .hot')?.classList.remove('hot');}return;}
  const h=current()?.hist;if(!h||h.length<2)return;
  const r=plot.getBoundingClientRect(),i=Math.min(h.length-2,Math.max(0,Math.floor((e.clientX-r.left)/r.width*(h.length-1)))),d=h[i+1]-h[i];
  box.querySelector('.bars .hot')?.classList.remove('hot');box.querySelectorAll('.bars i')[i]?.classList.add('hot');
  tip.hidden=false;tip.style.left=Math.min(84,Math.max(16,(i+.5)/(h.length-1)*100))+'%';
  tip.innerHTML=`<b>${num(h[i+1])}원</b><span class="${dirOf(d)}">${mark(d)} ${num(Math.abs(d))}</span>`;
 });
 box.addEventListener('pointerleave',()=>{const t=box.querySelector('.tip');if(t)t.hidden=true;});
 return {update};
}
