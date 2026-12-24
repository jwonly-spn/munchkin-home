// 러시안 룰렛: 탄창을 가운데 두고 참가자 이름이 둘러서요. 밝은 이름이 지금 차례예요.
import {pane,stepper,word,empty,button,paint,wire,num,esc,ico} from './kit.js';
import {once,spark} from './once.js';
import {motion} from '../../ui/motion.js';

const past=row=>{const m=/^(\d+)명 {2}(?:(.*)님 우승 {2}(\d+)포인트)?/.exec(row)||[];return {count:Number(m[1])||0,winner:m[2]||'',total:Number(m[3])||0};};
const hole=(i,r)=>{const a=(i*60-90)*Math.PI/180;return [150+r*Math.cos(a),150+r*Math.sin(a)];};
// 이미 당긴 칸(step)만 비어 보여요. 총알이 든 칸은 끝까지 알려 주지 않아요.
const drum=step=>`<svg viewBox="0 0 300 300" aria-hidden="true"><defs><linearGradient id="ruRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11161d"/><stop offset=".2" stop-color="#aab5c0"/><stop offset=".38" stop-color="#1a2029"/><stop offset=".55" stop-color="#8793a0"/><stop offset=".72" stop-color="#161c24"/><stop offset=".88" stop-color="#b5c0ca"/><stop offset="1" stop-color="#1a2029"/></linearGradient><radialGradient id="ruPlate" cx=".4" cy=".34" r=".8"><stop offset="0" stop-color="#5a6778"/><stop offset="1" stop-color="#35404f"/></radialGradient><radialGradient id="ruBrass" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ffe9b4"/><stop offset=".55" stop-color="#d9a855"/><stop offset="1" stop-color="#7d5420"/></radialGradient></defs>
 <circle cx="150" cy="150" r="146" fill="#0c1219" stroke="#8d9cab" stroke-width="2"/><circle cx="150" cy="150" r="133" fill="none" stroke="url(#ruRim)" stroke-width="16"/><circle cx="150" cy="150" r="122" fill="url(#ruPlate)" stroke="#10161e" stroke-width="4"/>
 ${Array.from({length:6},(_,i)=>{const [x,y]=hole(i,84).map(v=>v.toFixed(1)),used=i<step;return `<circle cx="${x}" cy="${y}" r="35" fill="#101720" stroke="#a9b6c2" stroke-width="3"/><circle cx="${x}" cy="${y}" r="28" fill="${used?'#050a11':'url(#ruBrass)'}"${used?' stroke="#24303d" stroke-width="2"':''}/>${used?'':`<circle cx="${x}" cy="${y}" r="10" fill="#8d6028" stroke="#ffd9a0" stroke-width="2"/>`}`;}).join('')}
 <circle cx="150" cy="150" r="29" fill="url(#ruRim)" stroke="#c5ced7" stroke-width="2"/><circle cx="150" cy="150" r="12" fill="#26303c"/></svg>`;
const dial='<svg class="dial" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="190" fill="none" stroke="#8db0c9" stroke-opacity=".5" stroke-width="7" stroke-dasharray="1.6 14.98"/><circle cx="200" cy="200" r="188" fill="none" stroke="#c9dceb" stroke-opacity=".75" stroke-width="13" stroke-dasharray="2 96.44"/><path d="M182 14h36l-18 34z" fill="#ffcf86"/></svg>';

export function mount(box,kit){
 box.innerHTML='<div class="stgTop"><section class="table"><div class="round"></div><div class="bar"></div></section><div class="side"></div></div><div class="old"></div>';
 const [round,bar,side,old]=['.round','.bar','.side','.old'].map(s=>box.querySelector(s));
 const on=()=>kit.config.on?.russian===true;
 function update(){
  const g=kit.state.russian||{count:0,total:0,rows:[],history:[]},people=g.seats||[],limit=g.limit??kit.config.limit??10,stake=g.stake??kit.config.stake??0;
  const history=(g.history||[]).map(past);
  // 방금 끝난 판은 다음 참가자가 앉을 때까지 우승자를 보여 줘요.
  const done=g.done;
  const seats=[...people,...Array.from({length:Math.max(0,Math.min(limit,Math.max(8,people.length))-people.length)},()=>null)].slice(0,14),n=seats.length;
  const turn=people.find(p=>p.turn),alive=people.filter(p=>!p.out).length;
  const ring=seats.map((p,i)=>{
   const a=(i/n*360-90)*Math.PI/180,style=`left:${(50+40.5*Math.cos(a)).toFixed(2)}%;top:${(50+38*Math.sin(a)).toFixed(2)}%`;
   if(!p)return `<li class="free" style="${style}"><span>빈자리</span></li>`;
   return `<li class="${p.out?'out':p.turn?'turn':''}" style="${style}"><span>${esc(p.name)}</span>${p.turn?'<em>!탕</em>':''}</li>`;
  }).join('');
  const middle=`<div class="gun">${dial}<div class="drum" style="--at:${done?0:-(g.step||0)*60}deg">${drum(g.started?g.step||0:0)}</div>${done?`<div class="cup"><b><span>${esc(done.winner)}</span> 우승</b></div>`:''}</div>`;
  const words=g.started?`<div class="now"><b><span>${esc(turn?.name||'')}</span>님 차례</b>${g.secondsLeft!=null?`<span class="left"><i style="width:${Math.min(100,g.secondsLeft/30*100)}%"></i></span><small>${g.secondsLeft}초</small>`:''}${people.length>14?`<small>외 ${people.length-14}명</small>`:''}</div>`
   :`<div class="now"><b>${done?'마지막 생존자 · <span>'+esc(done.winner)+'</span>'+(done.total?' +'+num(done.total)+'포인트':''):g.count?num(g.count)+'명 앉았어요':on()?'빈자리에 앉을 사람을 불러요':'참가를 받으면 자리가 열려요'}</b></div>`;
  const go=g.started?button('끝내기',{act:'stop'})
   :(!on()?button('참가 받기',{act:'toggle',kind:'go'}):button('시작하기',{act:'start',kind:'go',disabled:!kit.live||g.count<2,title:!kit.live?'방송 중에 시작할 수 있어요':g.count<2?'두 명부터 시작해요':null}))+(g.count?button('끝내기',{act:'stop'}):'');
  paint(round,`${middle}<ol class="seats">${ring}</ol>`);
  paint(bar,`${words}<div class="row">${on()&&!g.started&&!g.count?word('!참가'):''}${go}</div>`);
  const line=(cmd,text,who,lit)=>`<li${lit?' data-lit':''}>${word(cmd)}<span><b>${text}</b><small>${who}</small></span></li>`;
  paint(side,`<section class="stgPane steps"><ol>${line('!참가','자리에 앉기','청취자',on()&&!g.started)}${line('!시작','판 시작하기','DJ만 · 두 명부터',!g.started&&g.count>1)}${line('!탕','방아쇠 당기기','차례인 사람',g.started)}</ol></section>
   <section class="stgPane pot"><div class="coins">${ico('Coins')}<span><small>모인 포인트</small><b>${num(g.total)}</b></span>${g.started?`<strong>${alive}명 남음</strong>`:''}</div>${stepper('stake','참가할 때 걸기',kit.config.stake??0,{min:0,max:100000000,step:100,unit:'포인트'})}${stepper('limit','자리',kit.config.limit??10,{min:2,max:1000,unit:'명'})}${g.count&&(g.stake!==kit.config.stake||g.limit!==kit.config.limit)?'<small>바꾼 값은 다음 판부터예요.</small>':''}</section>`);
  paint(old,pane('지난 판',history.length?`<ol class="games">${history.map(h=>`<li>${h.winner?`<i>${ico('Trophy')}</i><b>${esc(h.winner)}</b><small>${num(h.count)}명${h.total?' · '+num(h.total)+'포인트':''}</small>`:`<i class="stop">${ico('X')}</i><b>중단</b><small>${num(h.count)}명 · 돌려줬어요</small>`}</li>`).join('')}</ol>`:empty('첫 판이 끝나면 이긴 사람이 여기에 남아요.')));
  // 차례가 넘어가면 탄창이 돌아 멈추고, 끝나면 우승자가 한 번 떠올라요.
  if(once('russian',done?'done:'+done.winner+(done.at||''):g.started?(turn?.name||'')+alive+':'+(g.step||0):'wait')){
   if(done)spark(round.querySelector('.gun'),120);
   if(done)motion(round.querySelector('.cup'),{opacity:['0','1'],transform:['scale(.6)','scale(1.06)','none']},320);
   else if(g.started){motion(round.querySelector('.drum svg'),{transform:['rotate(400deg)','rotate(-8deg)','none']},720);motion(round.querySelector('.turn'),{transform:['scale(.86)','none']},220,480);}
  }
 }
 wire(box,kit);
 update();
 return {update};
}
