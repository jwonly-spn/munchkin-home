// 상품과 시계 아래에 망치와 실제 입찰 값을 나란히 보여요.
import {esc,num,pane,word,toggle,stepper,field,fold,button,empty,paint,wire} from './kit.js';
import {confetti,clock,countdown,ticking,sets,ago} from './fund-art.js';
import {hammer} from './auction-art.js';
import {motion} from '../../ui/motion.js';

const tell={high:'지금 1등',won:'낙찰',refunding:'돌려주는 중',queued:'돌려주는 중',refunded:'돌려줬어요',problem:'확인이 필요해요'};

export function mount(box,kit){
 const raised=hammer(false),struck=hammer(true);
 let fresh=false,custom=[],seen='',drift=0,hit='';
 box.innerHTML='<div class="stgTop"><section class="stgHero"></section><div class="side"></div></div><div class="stgGrid two"><div class="give"></div><div class="past"></div></div><div class="more"></div>';
 const at=c=>box.querySelector(c);
 const load=()=>void kit.call('rewards/custom').then(r=>{if(kit.alive()){custom=(r?.rows||[]).filter(x=>String(x.id||'').startsWith('reward:auction:')&&!x.done);update();}}).catch(()=>{});
 function update(){
  const s=kit.state,c=kit.config,g=s.current,live=!!g,h=s.history||[],last=h[0],ended=!live&&!fresh&&last?.status==='ended'&&(s.now||Date.now())-last.endedAt<36e5;
  const skew=s.now?s.now-Date.now():0;if(Math.abs(skew-drift)>1500)drift=skew;
  const cmds=s.commands||{bid:c.bidCmd||'!입찰',status:c.statusCmd||'!경매'},high=g?.high;
  const why=!kit.live||s.ready?.running===false?'방송을 켜면 시작할 수 있어요':s.ready?.bank===false?'통장을 켜면 시작할 수 있어요':'';
  const sold=ended&&last.winner,offer=live?high:sold,amount=num(offer?.amount??g?.startPrice);
  const time=live?`<div class="time"><small>${g.status==='interrupted'?'멈춤':'남은 시간'}</small>${g.status==='interrupted'?`<b>${clock(g.leftMs)}</b>`:countdown(g.endAt,drift)}</div>`:'';
  const now=live||sold?`<small>${sold?'낙찰!':'지금 부른 값'}</small><h2 class="amount" style="--digits:${amount.length}">${amount}<em>포인트</em></h2><p>${offer?esc(offer.nickname):'아직 아무도 안 불렀어요'}</p>`
   :ended?'<small>끝났어요</small><h2>부른 사람이 없어요</h2>'
   :`<h2>무엇을 걸까요?</h2><input data-set="item" aria-label="경매 물건" maxlength="40" placeholder="신청곡 먼저 불러 주기" value="${esc(kit.draft['@item']||'')}">`;
  const heroPainted=paint(at('.stgHero'),`${sold?`<svg class="party" viewBox="0 0 700 200" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${confetti(700,200,26)}</svg>`:''}
   ${live||ended?`<header><span class="tag">${esc(live?g.item:last.item)}</span>${time}</header>`:''}
   <div class="lot">${sold?struck:raised}<div class="lead">${now}</div></div>
   <div class="stgGo row">${live?button('여기서 낙찰',{act:'stop',kind:'primary'})+button('취소',{run:'cancel'}):ended?button('새 경매',{run:'again',kind:'primary'}):button('경매 시작',{act:'start',kind:'primary',disabled:!!why,title:why||null})+(why?`<small>${esc(why)}</small>`:'')}</div>`);
  // 낙찰 때 망치 한 번(설계: 15 포인트 경매). 같은 경매를 또 치지 않게 id로 한 번만.
  if(heroPainted&&ended&&last.winner&&last.id&&last.id!==hit){
   hit=last.id;
   const swing=at('.stgHero .hammer .swing');
   if(swing)motion(swing,[{transform:'translateY(-48px)'},{transform:'translateY(-72px)',offset:.28},{transform:'translateY(0)',offset:.76},{transform:'translateY(-5px)',offset:.86},{transform:'translateY(0)'}],410);
  }
  if(!ended)hit='';
  paint(at('.side'),live?pane('채팅에 이렇게 불러요',`<div class="call">${word(cmds.bid+' '+(g.next??g.startPrice))}<small>${num(g.next??g.startPrice)}포인트부터 부를 수 있어요</small></div>${(g.bids||[]).length?`<ol class="calls">${g.bids.slice(0,8).map(b=>`<li class="${b.state}"><b>${esc(b.nickname)}</b><small>${esc(tell[b.state]||'')}</small><strong>${num(b.amount)}</strong></li>`).join('')}</ol>`:empty('아직 없어요')}`)
   :pane('값과 시간',stepper('startPrice','시작 값',c.startPrice??100,{min:1,max:1e8,step:10,unit:'포인트'})+stepper('minStep','한 번에 올릴 값',c.minStep??10,{min:1,max:1e8,step:10,unit:'포인트'})+stepper('durationMin','시간',c.durationMin??5,{min:1,max:30,unit:'분'})+stepper('extendSec','끝나기 직전에 부르면',c.extendSec??30,{max:120,step:5,unit:'초 남게'})+`<div class="call">${word(cmds.bid+' '+(c.startPrice??100))}<small>더 높게 부르면 앞사람 포인트는 돌려줘요</small></div>`));
  const w=s.waiting||{},stuck=(w.refunds||0)+(w.problems||0)+(w.commits||0);
  paint(at('.give'),pane('전해 줄 물건',custom.length?`<ol class="calls">${custom.map(r=>`<li><b>${esc(r.nickname)}</b><small>${esc(r.text)}</small>${button('전했어요',{run:'done:'+r.id})}</li>`).join('')}</ol>`:empty('없어요'))+(stuck?pane('',`<p>돌려주지 못한 포인트가 ${num(stuck)}건 있어요</p>${button('다시 하기',{run:'retry'})}`):''));
  paint(at('.past'),pane('지난 경매',h.length?`<ol class="calls">${h.slice(0,6).map(x=>`<li><b>${esc(x.item)}</b><small>${esc(ago(x.endedAt))}</small><strong>${x.status!=='ended'?'취소':x.winner?`${esc(x.winner.nickname||'이름 지움')} · ${num(x.winner.amount)}포인트`:'부른 사람 없음'}</strong></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(at('.more'),fold('더 바꾸기',`<div class="stgGrid two">${toggle('enabled','경매 명령 받기',c.enabled!==false)}${toggle('minuteNotice','1분 남으면 알리기',c.minuteNotice!==false)}${stepper('maxBid','가장 높게 부를 수 있는 값',c.maxBid??1e6,{min:1,max:1e8,step:1000,unit:'포인트'})}${[['bidCmd','값 부르기','!입찰'],['statusCmd','지금 값 보기','!경매'],['startCmd','시작','!경매시작'],['endCmd','끝내기','!경매종료'],['cancelCmd','취소','!경매취소']].map(([k,t,d])=>field(k,t+' 명령어',c[k]||d,{max:30})).join('')}</div>`));
  const key=last?.id||'';if(key!==seen){seen=key;load();}
 }
 wire(box,kit,{
  again(){fresh=true;update();},
  async cancel(){if(!await kit.ask('경매를 취소할까요?','건 포인트는 모두 돌려줘요.','경매 취소','계속하기'))return;await kit.call('f/auction/cancel',{});await kit.refresh();},
  async done(id){await kit.call('rewards/custom',{id,done:true});load();},
  async retry(){await kit.call('f/auction/retry',{});await kit.refresh();}
 });
 sets(box,kit,{item(v){kit.change('@item',v);}});
 load();
 return {update(){if(kit.state.current)fresh=false;update();},dispose:ticking(box,kit)};
}
