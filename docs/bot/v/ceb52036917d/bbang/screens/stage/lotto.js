// 복권: 애청지수에서 복권이 생기고 → 채팅으로 긁고 → 경험치가 돼요. 번호는 봇이 뽑아요(lottery.mjs).
import {esc,num,pane,people,words,toggle,stepper,field,fold,more,empty,paint,wire,ico} from './kit.js';
import {sets,ago} from './fund-art.js';
import {balls,ticket} from './lotto-art.js';
import {motion} from '../../ui/motion.js';

export function mount(box,kit){
 let today=null,top=[],total=0,seen=null;
 box.innerHTML='<section class="road"></section><div class="stgTop"><section class="stgHero"></section><div class="hold"></div></div><div class="stgGrid"><div class="done"></div><div class="say"></div><div class="fill"></div></div><div class="more"></div>';
 const at=c=>box.querySelector(c);
 const load=()=>{
  void kit.call('activity/lotto').then(r=>{if(kit.alive()&&r?.rows){top=r.rows;total=r.lottoTotal;today=r.today;update();}}).catch(e=>{if(kit.alive())kit.problem('복권 기록을 불러오지 못했어요. '+e.message);});
 };
 function update(){
  const c=kit.config,on=c.enabled!==false,cmd=c.cmdLotto||'!복권',every=c.lvUpLottoInterval??10,count=c.lvUpLottoAmount??1,last=today?.[0],s=last?.samples?.[0];
  box.classList.toggle('sleep',!on);
  paint(at('.road'),(on?`<div class="from"><span class="lv">Lv.${num(every)}</span><b>애청지수</b><small>${c.lvUpLottoEnabled?`${num(every)}레벨 오를 때마다`:'점수 100점마다'}</small></div><i>${ico('ArrowRight')}</i>
   <div class="from"><span class="tk">${ticket}</span><b>복권 ${num(c.lvUpLottoEnabled?count:1)}장</b><small>${total?`지금 모두 ${num(total)}장`:'저절로 생겨요'}</small></div><i>${ico('ArrowRight')}</i>
   <div class="from"><span class="cmd">${esc(cmd)}</span><b>긁으면</b><small>번호 세 개를 뽑아요</small></div><i>${ico('ArrowRight')}</i>
   <div class="from"><span class="lv up">+${num(c.lotto1st??2000)}</span><b>경험치</b><small>애청지수가 올라요</small></div>
   `:`<span class="tk">${ticket}</span><b class="wake">애청지수를 켜면 복권이 생겨요</b>`)+`<label class="stgSwitch main"><span><b>애청지수 ${on?'켜짐':'꺼짐'}</b></span><input type="checkbox" data-field="enabled"${on?' checked':''}><i></i></label>`);
  const row=(n,key,def)=>`<li class="r${n}">${balls('●'.repeat(n)+'○'.repeat(3-n))}<b>${n?n+'개 맞음':'꽝'}</b>${stepper(key,n?`${4-n}등 경험치`:'꽝 경험치',c[key]??def,{max:1e6,step:10,unit:'경험치'})}</li>`;
  paint(at('.stgHero'),`<div class="paper"><header${s?.matches===3?' class="party"':''}><b>${last?esc(last.nickname)+'님이 긁은 복권':'복권'}</b>${last?`<small>${esc(ago(last.at))}</small>`:''}</header>
    <div class="nums"><p><small>당첨 번호</small>${balls(s?.winning||'???',s?.mine||'')}</p><p><small>내 번호</small>${balls(s?.mine||'???',s?.winning||'')}</p></div>
    <ol class="prize">${row(3,'lotto1st',2000)}${row(2,'lotto2nd',500)}${row(1,'lotto3rd',100)}${row(0,'lottoFail',10)}</ol></div>`);
  const tag=last?last.at+':'+(s?.winning||'')+':'+(s?.mine||''):null; // 새로 긁은 복권일 때만 한 번 움직여요
  if(tag&&tag!==seen){
   seen=tag;
   // 번호를 다시 뽑지 않고 기록에 있는 공만 차례대로 보여 줘요.
   const ends=[300,530,800,1220,1660,2830];
   box.querySelectorAll('.nums .balls i').forEach((ball,i)=>{
    if(!/^\d$/.test(ball.textContent))return;
    const duration=i===5?700:300;
    motion(ball,{transform:['translateY(0) scale(.8)','translateY(-20%) scale(1.04)','translateY(0) scale(1)'],opacity:[0,1,1]},duration,ends[i]-duration);
   });
   if(s?.matches===3)motion(at('.paper .party'),{scale:['1','1.045','1']},410,2830);
  }
  paint(at('.hold'),pane('복권을 많이 가진 사람',top.length?people(top.slice(0,20).map(x=>({name:x.nickname,line:'Lv.'+num(x.level),value:num(x.lotto)+'장'})),{rank:true}):empty('아직 없어요'),more('청취자','people')));
  paint(at('.done'),pane('오늘 긁은 복권',today?.length?`<ol class="cuts">${today.slice(0,20).map(r=>`<li><b>${esc(r.nickname)}</b><strong>+${num(r.totalExp)} 경험치</strong><small>${num(r.count)}장</small><span>${['꽝','3등','2등','1등'].map((n,i)=>[n,r.tiers[i],i]).reverse().filter(x=>x[1]).map(([n,k,i])=>`<i class="t${i}">${n} ${num(k)}</i>`).join('')}</span></li>`).join('')}</ol>`:empty('아직 없어요')));
  paint(at('.say'),pane('채팅에 이렇게 쳐요',`<div class="says">${[[cmd,'가진 복권을 모두 긁어요'],[cmd+' 5','다섯 장만 긁어요'],[(c.cmdLottoGive||'!복권지급')+' 별사탕 3','DJ가 선물해요']].map(([w,t])=>`<div>${words([w])}<small>${esc(t)}</small></div>`).join('')}</div>`));
  paint(at('.fill'),pane('복권이 생기는 때',toggle('lvUpLottoEnabled','레벨이 오르면',!!c.lvUpLottoEnabled)+(c.lvUpLottoEnabled?stepper('lvUpLottoInterval','몇 레벨마다',every,{min:1,max:1000,unit:'레벨'})+stepper('lvUpLottoAmount','한 번에',count,{max:1000,unit:'장'}):'')
   +`<div class="pts"><b>100점이 차면 한 장</b><span>채팅 <strong>${num(c.lpChatAmount??1)}점</strong></span><span>좋아요 <strong>${num(c.lpLikeAmount??1)}점</strong></span><span>하트지원 <strong>${num(c.lpPaidHeartAmount??1)}점</strong></span><span>1스푼 <strong>${num(c.lpSpoonAmount??5)}점</strong></span></div>`));
  paint(at('.more'),fold('더 바꾸기',`<div class="stgGrid two">${field('cmdLotto','긁는 명령어',cmd,{max:30})}${field('cmdLottoGive','선물하는 명령어',c.cmdLottoGive||'!복권지급',{max:30})}${stepper('lpChatAmount','채팅 한 번',c.lpChatAmount??1,{max:100,unit:'점'})}${stepper('lpLikeAmount','좋아요 한 번',c.lpLikeAmount??1,{max:100,unit:'점'})}${stepper('lpPaidHeartAmount','하트지원 한 번',c.lpPaidHeartAmount??1,{max:100,unit:'점'})}${stepper('lpSpoonAmount','1스푼',c.lpSpoonAmount??5,{max:100,unit:'점'})}</div>`));
 }
 wire(box,kit,{people(){kit.go('people');}});
 sets(box,kit,{});
 load();
 const timer=setInterval(()=>{if(!kit.alive())clearInterval(timer);else if(!document.hidden)load();},4000);
 return {update,dispose:()=>clearInterval(timer)};
}
