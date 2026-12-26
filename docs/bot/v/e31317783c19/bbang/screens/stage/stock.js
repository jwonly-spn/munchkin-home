// 냥스피: 고른 종목의 그래프가 화면의 주인공이에요. 옆은 종목 줄(누르면 그래프가 바뀜), 아래는 주식왕·뉴스·오늘 장.
// 막대 하나 = 시세 한 번. 오르면 빨강, 내리면 파랑이라 마지막 막대 색과 ▲▼ 색이 늘 같아요.
import {pane,more,facts,empty,word,choose,toggle,stepper,fold,button,paint,wire,num,esc,ico} from './kit.js';

const PLAY={tickMin:2,boardMin:5,newsPct:15}; // 엔진 PLAY_PACE 와 같은 값
const dirOf=n=>n>0?'up':n<0?'down':'flat';
const mark=n=>n>0?'▲':n<0?'▼':'─';
const signed=n=>(n>0?'+':n<0?'−':'')+num(Math.abs(n));
const until=ms=>ms==null?'—':ms<60000?'곧':Math.ceil(ms/60000)+'분 뒤';
const ago=at=>{const m=Math.floor((Date.now()-at)/60000);return !(m>0)?'방금':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':Math.floor(m/1440)+'일 전';};
const eul=t=>{const c=t.charCodeAt(t.length-1);return t+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28?'을':'를');};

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

// 다시 그려도 펼쳐 둔 칸은 펼친 채로 둬요.
const draw=(el,html)=>{const open=[...el.querySelectorAll('details')].map(d=>d.open);if(paint(el,html))[...el.querySelectorAll('details')].forEach((d,i)=>{if(open[i])d.open=true;});};
export function mount(box,kit){
 let picked=null,show='all',editing=false,busy=false,minutes=30;
 box.innerHTML='<div class="stgTop"><section class="stgPane board"></section><section class="stgPane list"></section></div><div class="stgGrid"><div class="king"></div><div class="news"></div><div class="today"></div></div><div class="mine"></div><div class="stgGrid two"><div class="say"></div><div class="rule"></div></div><div class="deep"></div>';
 const at=k=>box.querySelector('.'+k),el=Object.fromEntries('board list king news today mine say rule deep'.split(' ').map(k=>[k,at(k)]));
 const all=()=>kit.state.stocks||[],used=()=>(kit.config.stocks||all().filter(s=>s.enabled).map(s=>s.id));
 const rows=()=>all().filter(s=>used().includes(s.id));
 const current=()=>{const r=rows();return r.find(s=>s.id===picked)||[...r].sort((a,b)=>Math.abs(b.pct)-Math.abs(a.pct))[0]||all()[0];};
 async function act(path,body,say){
  if(busy)return;busy=true;update();
  try{const r=await kit.call('f/stock/'+path,body);kit.notify(typeof say==='function'?say(r):say);await kit.refresh();}
  finally{busy=false;if(kit.alive())update();}
 }
 function chg(s,big){return s.ipo||s.halt?`<span class="chg flat">${s.ipo?'청약 중':'거래 정지'}</span>`:`<span class="chg ${dirOf(s.pct)}">${mark(s.pct)} ${Math.abs(s.pct)}%</span>`;}
 function board(s){
  const st=kit.state,c=kit.config,rest=st.rest===true,on=c.enabled===true;
  const [title,tone]=rest?['쉬는 중','']:!on?['꺼짐','']:st.open?['장 열림','open']:['장 닫힘',''];
  const line=rest?'PLUS 이용권이 있으면 열려요'
   :!on?'오른쪽 위 스위치를 켜면 시작해요'
   :!st.open?'방송을 켜면 장이 열려요'
   :st.bank===false?'키우기를 켜야 사고팔 수 있어요'
   :st.nextTickIn==null?'':`시세 ${until(st.nextTickIn)} 바뀌어요`;
  const tags=[s.sector,s.fresh&&'새 회사',s.dividend&&'배당',s.split>1&&`${s.split}주로 나눔`,s.earnIn!=null&&`실적 발표 ${until(s.earnIn)}`].filter(Boolean);
  const deal=rest?(st.accountsPreserved?'<p class="stop">청취자의 주식과 계좌는 그대로 있어요.</p>':''):s.halt?'<p class="stop">거래가 멈췄어요. 다음 시세에 살아나거나 사라져요.</p>'
   :s.ipo?`<span class="deal buy"><b>신청</b>${word(`!청약 ${s.name} ${s.ipo.price*10}`)}</span><p class="stop">${until(s.ipo.remaining)} 상장 · ${num(s.ipo.people)}명 신청 · 경쟁률 ${s.ipo.ratio} : 1</p>`
   :`<span class="deal buy"><b>사기</b>${word(`!매수 ${s.name} 10`)}</span><span class="deal sell"><b>팔기</b>${word(`!매도 ${s.name} 10`)}</span>`;
  const go=rest||!on?'':!st.open?button('방송 켜러 가기',{run:'go:studio',kind:'primary'})
   :st.bank===false?button('키우기 열기',{run:'go:kiugi',kind:'primary'})
   :button('시세판 올리기',{run:'post',title:'지금 시세를 채팅에 올려요',disabled:busy})+button('뉴스 내기',{run:'flash',kind:'primary',title:'종목 하나가 크게 움직여요',disabled:busy});
  return `<header class="boardHead"><span class="logo">${esc(s.emoji)}</span><div class="who"><h2>${esc(s.name)}</h2><p>${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</p></div><div class="state ${tone}"><b>${title}</b>${line?`<small>${esc(line)}</small>`:''}</div></header>
   <div class="worth"><strong>${num(s.price)}<em>원</em></strong>${chg(s,true)}</div>
   ${chart(s,rest)}<footer><div class="deals">${deal}</div>${go?`<div class="go">${go}</div>`:''}</footer>`;
 }
 function list(){
  if(editing){
   return `<header class="between"><h2>쓸 종목 고르기</h2>${button('다 골랐어요',{run:'edit',kind:'primary'})}</header><div class="choose">${all().map(s=>toggle('',`${s.emoji} ${s.name}`,used().includes(s.id),{run:'stock:'+s.id})).join('')}</div>`;
  }
  const r=rows(),up=r.filter(s=>!s.ipo&&!s.halt&&s.pct>0),down=r.filter(s=>!s.ipo&&!s.halt&&s.pct<0),now=current();
  const seen=show==='up'?[...up].sort((a,b)=>b.pct-a.pct):show==='down'?[...down].sort((a,b)=>a.pct-b.pct):r;
  return `<header class="between"><h2>종목</h2>${more('종목 고르기','edit')}</header>${choose('show',show,[['all','전체 '+r.length],['up','▲ 오름 '+up.length],['down','▼ 내림 '+down.length]],'종목 보기')}
   <div class="rows">${seen.map(s=>`<button type="button" class="stock" data-do="pick:${s.id}" aria-pressed="${s===now}"><span class="emo">${esc(s.emoji)}</span><b>${esc(s.name)}</b>${spark(s)}<span class="cost"><strong>${num(s.price)}</strong>${chg(s)}</span></button>`).join('')||empty(show==='up'?'오른 종목이 없어요.':'내린 종목이 없어요.')}</div>`;
 }
 function update(){
  const st=kit.state,c=kit.config,s=current();
  box.classList.toggle('rest',st.rest===true);
  if(!s){paint(el.board,empty('시세를 불러오고 있어요.'));return;}
  if(!(el.board.querySelector('.tip:not([hidden])')))paint(el.board,board(s));
  paint(el.list,list());
  const best=(st.ranking||[]).filter(r=>r.profit!==0),broke=st.broke||[];
  paint(el.king,pane('이번 방송 주식왕',(best.length?`<ol class="rank">${best.map((r,i)=>`<li${i?'':' class="top"'}><i>${i?i+1:ico('Crown')}</i><b>${esc(r.nickname)}</b><strong class="${dirOf(r.profit)}">${signed(r.profit)}원</strong></li>`).join('')}</ol>`:empty('아직 번 사람이 없어요.'))
   +(broke.length?`<p class="broke"><b>파산</b>${broke.map(b=>esc(b.nickname)).join(' · ')}</p>`:''),word('!주식왕')));
  const news=st.news||[];
  paint(el.news,pane('뉴스',news.length?`<ul class="paper">${news.map(x=>`<li><span class="hit ${dirOf(x.pct)}">${mark(x.pct)} ${Math.abs(x.pct)}%</span><p>${esc(x.text)}<small>${ago(x.at)}</small></p></li>`).join('')}</ul>`:empty('뉴스가 나오면 시세가 크게 움직여요.')));
  paint(el.today,pane('오늘 장',facts([
   st.mood&&['분위기',st.mood],['사고판 횟수',num(st.trades)+'번'],['주식 가진 사람',num(st.holders)+'명'],
   c.dividend!==false&&['산삼전자 배당',until(st.nextDivIn)],
   st.loans?.people&&['빚',`${num(st.loans.people)}명 · ${num(st.loans.total)}원`],st.shorts&&['공매도',num(st.shorts)+'명'],
   st.owed&&['아직 못 넣은 돈',num(st.owed)+'건']])));
  // 개인용 판에만 엔진이 열어 주는 두 가지(djTrend · djDelist)
  paint(el.mine,(st.djTrend||st.djDelist)&&!st.rest?pane(`${s.name} 움직이기`,`<div class="hand">${st.djTrend?`${button('▲ 올리기',{run:'trend:1',disabled:busy})}${button('▼ 내리기',{run:'trend:-1',disabled:busy})}${button('그대로 두기',{run:'trend:0',disabled:busy||!s.trend})}${choose('minutes',String(minutes),[['15','15분'],['30','30분'],['60','60분']],'흐름 시간')}`:''}${st.djDelist?button('상장폐지',{run:'delist',disabled:busy||!!s.ipo}):''}</div>${all().some(x=>x.trend)?`<p class="flows">${all().filter(x=>x.trend).map(x=>`<span class="${dirOf(x.trend.dir)}">${esc(x.name)} ${mark(x.trend.dir)} ${Math.ceil(x.trend.remaining/60000)}분 남음</span>`).join('')}</p>`:''}`):'');
  const name=s.name,set=(title,words)=>`<div class="set"><b>${title}</b><div>${words.map(word).join('')}</div></div>`;
  paint(el.say,st.rest?'':pane('청취자가 치는 말',`<div class="sets">${[
   set('보기',['!시세','!시세 '+name,'!내주식','!주식왕']),set('사기',['!매수 '+name+' 10','!매수 '+name+' 절반','!매수 '+name+' 전부']),set('팔기',['!매도 '+name+' 10','!매도 '+name+' 절반','!매도 '+name+' 전부']),
   set('새 회사',['!청약 '+(all().find(x=>x.ipo)?.name||'회사이름')+' '+(all().find(x=>x.ipo)?.ipo.price||1000)*10]),
   c.short===true&&set('공매도',['!공매도 '+name+' 10','!청산 '+name+' 전부']),c.loan===true&&set('대출',['!대출 1000','!상환 전부','!파산']),
   Number(c.welcomeGrant)>0&&set('다시 시작',['!파산신청'])].filter(Boolean).join('')}</div>`));
  const play=c.mode==='play';
  paint(el.rule,pane('장 규칙',`<div>${choose('mode',play?'play':'talk',[['talk','소통방'],['play','플리방']],'방송 모양')}<p class="pace">${play?`시세 ${PLAY.tickMin}분 · 시세판 ${PLAY.boardMin}분 · 뉴스 ${PLAY.newsPct}%`:`시세 ${c.tickMin}분 · 시세판 ${c.boardMin?c.boardMin+'분':'끔'} · 뉴스 ${c.newsPct}%`}</p></div><div class="switches">${
   toggle('rumors','소문',c.rumors!==false,{line:'뉴스 전에 귀띔해요. 가끔 틀려요.'})+toggle('dividend','배당',c.dividend!==false,{line:'30분마다 산삼전자 가진 사람에게'})
   +toggle('loan','대출',c.loan===true,{line:'주식 값의 절반까지'})+toggle('short','공매도',c.short===true,{line:'값이 내리면 벌어요'})+toggle('delist','상장폐지',c.delist===true,{line:'폭락한 회사가 사라져요'})}</div>`));
  draw(el.deep,fold('숫자 바꾸기',`<div class="nums">${(play?'':stepper('tickMin','시세 바뀌는 간격',c.tickMin,{min:1,max:10,unit:'분'})+stepper('boardMin','시세판 올리는 간격',c.boardMin,{min:0,max:120,step:5,unit:'분'})+stepper('newsPct','뉴스 나올 확률',c.newsPct,{min:0,max:30,unit:'%'}))
   +stepper('feePct','수수료',c.feePct,{min:0,max:5,unit:'%'})+stepper('welcomeGrant','처음 받는 돈',c.welcomeGrant,{min:0,max:1000000,step:10000,unit:'원'})+(st.cashOnly?'':stepper('rate','1냥은',c.rate,{min:1,max:1000,unit:'원'}))
   +(c.loan===true?stepper('loanRate','30분마다 대출 이자',c.loanRate,{min:0,max:20,unit:'%'})+stepper('rebuildGrant','파산하면 받는 돈',c.rebuildGrant,{min:0,max:100000,step:1000,unit:'원'}):'')}</div><div class="again">${button('장 처음부터 다시',{run:'reset',disabled:busy||st.rest===true})}</div>`));
 }
 wire(box,kit,{
  pick(id){picked=id;update();},
  show(v){show=v;update();},
  edit(){editing=!editing;update();},
  mode(v){kit.change('mode',v);update();},
  minutes(v){minutes=Number(v);update();},
  go:page=>kit.go(page),
  flash:()=>act('news',{},'뉴스를 냈어요.'),
  post:()=>act('board',{},'채팅에 시세판을 올렸어요.'),
  trend:dir=>act('trend',{id:current().id,dir:Number(dir),minutes},dir==='0'?'원래대로 움직여요.':`${minutes}분 동안 천천히 ${dir==='1'?'올라가요':'내려가요'}.`),
  async delist(){const s=current();if(await kit.ask(`${eul(s.name)} 상장폐지할까요?`,'가진 주식은 모두 사라지고 새 회사가 들어와요.','상장폐지','취소',true))await act('delist',{id:s.id},s.name+' 상장폐지했어요.');},
  async reset(){if(await kit.ask('장을 처음부터 다시 열까요?','가진 주식은 지금 값으로 계좌에 돌려줘요.\n모든 종목이 처음 값으로 돌아가요.','다시 열기','취소',true))await act('reset',{},r=>`${num(r.refunded)}명에게 주식 값을 돌려줬어요.`);}
 });
 box.addEventListener('change',e=>{
  const [what,id]=(e.target.dataset.set||'').split(':');if(what!=='stock')return;
  const next=all().map(s=>s.id).filter(x=>x===id?e.target.checked:used().includes(x));
  if(next.length<2){e.target.checked=true;kit.notify('종목은 두 개부터예요.');return;}
  kit.change('stocks',next);el.list.stgLast='';
 });
 // 막대 위에 올리면 그때 값
 box.addEventListener('pointermove',e=>{
  const plot=e.target.closest('.plot'),tip=box.querySelector('.tip');if(!tip)return;
  if(!plot){if(!tip.hidden){tip.hidden=true;box.querySelector('.bars .hot')?.classList.remove('hot');}return;}
  const h=current().hist;if(h.length<2)return;
  const r=plot.getBoundingClientRect(),i=Math.min(h.length-2,Math.max(0,Math.floor((e.clientX-r.left)/r.width*(h.length-1)))),d=h[i+1]-h[i];
  box.querySelector('.bars .hot')?.classList.remove('hot');box.querySelectorAll('.bars i')[i]?.classList.add('hot');
  tip.hidden=false;tip.style.left=Math.min(84,Math.max(16,(i+.5)/(h.length-1)*100))+'%';
  tip.innerHTML=`<b>${num(h[i+1])}원</b><span class="${dirOf(d)}">${mark(d)} ${num(Math.abs(d))}</span>`;
 });
 box.addEventListener('pointerleave',()=>{const t=box.querySelector('.tip');if(t)t.hidden=true;});
 return {update};
}
