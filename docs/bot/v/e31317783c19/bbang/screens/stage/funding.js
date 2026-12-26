// 고른 펀딩의 실제 비율을 보여 주고 목표를 채우면 금고를 열어요.
import {look} from '../../look-name.js';
import {esc,num,pane,words,toggle,stepper,field,fold,button,more,empty,paint,wire} from './kit.js';
import {sets,ago} from './fund-art.js';
import {vault,vaultKey} from './funding-art.js';
import {motion} from '../../ui/motion.js';

const on=v=>v!==false&&v!==0&&v!=='0'&&v!=='false'; // 통장 설정은 값이 없으면 켜짐(bank-direct.mjs)
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const left=end=>end?Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(day()+'T00:00:00Z'))/86400000):null;

export function mount(box,kit){
 let at0='',editing=false,making=false,bank=null,rows=[],gifts={},ready=false,add={title:'',goal:1000},amount=null,flying=null,bad=false,busy=false,chain=Promise.resolve();
 const opened=new Set(),key=vaultKey(); // 금고가 열린 걸 한 번만 움직이게(다시 그려도 또 안 돌게)
 box.innerHTML='<section class="stgPane pigs"></section><div class="stgGrid"><div class="who"></div><div class="talk"></div><div class="bank"></div></div><div class="more"></div>';
 const at=c=>box.querySelector(c),now=()=>Math.max(0,rows.findIndex(f=>f.id===at0));
 const cmd=()=>kit.config.customCmd||'!펀딩';
 function status(f){
  const d=left(f.endDate),full=Number(f.current)>=Number(f.goal);
  return full?['목표 달성','full']:f.enabled===false?['멈춤','rest']:d!=null&&d<0?['끝난 펀딩','rest']:[d==null?'':d===0?'오늘까지':d+'일 남음',''];
 }
 function update(){
  const f=rows[now()],open=rows.filter(r=>!status(r)[1]);
  const direct=on(bank?.config.directFunding),minus=direct&&on(bank?.config.fundingMinus);
  const share=f?Number(f.current)/Math.max(1,Number(f.goal)):0;
  paint(at('.pigs'),!ready?'<div class="first"></div>':rows.length?`<div class="safe${share>=1?' full':''}">${vault(share,key)}<div class="readout">
    <b>${esc(f.title||f.name||'이름 없는 펀딩')}</b><strong>${Math.floor(share*100)}%</strong>
    <span class="meter"><i style="width:${Math.min(100,Math.max(0,share*100))}%"></i></span>
    <span>${num(f.current)} / ${num(f.goal)}스푼</span><b>${esc(status(f)[0])}</b></div></div><div class="herd n${Math.min(4,rows.length+1)}">${rows.map((r,i)=>{
    const [text,tone]=status(r),share=Number(r.current)/Math.max(1,Number(r.goal));
    return `<button type="button" class="one ${tone}" data-do="pick:${esc(r.id)}" aria-pressed="${i===now()&&!making}"><b class="name">${esc(r.title||r.name||'이름 없는 펀딩')}</b><span class="sum"><strong>${num(r.current)}</strong> / ${num(r.goal)}스푼</span><span class="tail"><em>${Math.floor(share*100)}%</em>${text?`<i>${esc(text)}</i>`:''}</span></button>`;}).join('')}
    <button type="button" class="one new" data-do="add"><span class="plus">+</span><b class="name">새 펀딩</b></button></div>`
   :`<div class="first">${vault(0,key)}<div class="ask"><h2>무엇을 모을까요?</h2><label class="stgField"><input data-set="title" aria-label="펀딩 이름" placeholder="새 마이크" maxlength="40" value="${esc(add.title)}"></label>${stepper('','목표',add.goal,{min:1,max:1e9,step:100,unit:'스푼',run:'goal'})}${button('펀딩 만들기',{run:'make',kind:'primary'})}</div></div>`);
  for(const r of rows){ // 처음으로 목표를 채운 순간에만 금고 문을 열어요
   const full=Number(r.current)>=Number(r.goal);
   if(full&&r===f&&!opened.has(r.id)){
    const door=at('.safe.full .door');
    if(door){opened.add(r.id);motion(door,{transform:['scaleX(1)','scaleX(.13)']},680);motion(at('.wheel'),{opacity:[1,0]},350);}
   }else if(!full)opened.delete(r.id);
  }
  const mine=gifts[f?.id]||[];
  paint(at('.who'),making?pane('새 펀딩',`<label class="stgField"><b>이름</b><input data-set="title" placeholder="새 마이크" maxlength="40" value="${esc(add.title)}"></label>`+stepper('','목표',add.goal,{min:1,max:1e9,step:100,unit:'스푼',run:'goal'})+button('펀딩 만들기',{run:'make',kind:'primary'}),button('그만두기',{run:'back',kind:'plain'})):!f?pane('보탠 사람',empty('아직 없어요')):editing?pane('펀딩 고치기',
    field('','이름',f.title||f.name||'',{max:40,run:'edit:title:'+f.id})+stepper('','지금',typing(f)?.value??(f.current||0),{min:0,max:1e9,step:10,unit:'스푼',run:'amount:'+f.id+':'+(amount?.id===f.id?amount.expected:typing(f)?.value??(f.current||0))})+stepper('','목표',f.goal,{min:1,max:1e9,step:100,unit:'스푼',run:'edit:goal:'+f.id})+field('','끝나는 날',f.endDate||'',{type:'date',run:'edit:endDate:'+f.id})+toggle('','받는 중',f.enabled!==false,{run:'edit:enabled:'+f.id}),button('지우기',{run:'drop',kind:'plain'})+button('다 고쳤어요',{run:'edit',kind:'primary'}))
   :pane((f.title||f.name)+'에 보탠 사람',mine.length?`<ol class="gifts">${mine.map(g=>`<li><b>${esc(g.nickname)}</b><small>${esc(ago(g.at))}</small><strong class="${g.delta<0?'down':''}">${g.delta>0?'+':'−'}${num(Math.abs(g.delta))}스푼</strong></li>`).join('')}</ol>`:empty('아직 없어요'),more('고치기','edit')));
  const sample=open[0]||f,name=sample?.title||sample?.name||'새 마이크',cur=Number(sample?.current)||0;
  paint(at('.talk'),pane('채팅에 이렇게 쳐요',direct?words([cmd(),cmd()+' +100',minus&&cmd()+' -100'])+`<div class="chat"><p class="bot"><b>${look.mascot}</b><span>✅ ${esc(name)} +100 적용\n💸 통장 100스푼 차감\n🎯 현재 ${esc(name)}: ${cur+100}\n🏦 보유 잔액: 240스푼</span></p></div>${open.length>1?`<small>여러 개면 봇이 물어봐요. ${esc(cmd())} 1처럼 번호로 골라요.</small>`:''}`
   :words([cmd()])+'<div class="stgEmpty"><p>지금은 DJ만 금액을 바꿔요</p></div>'));
  paint(at('.bank'),pane('통장',toggle('','통장 스푼으로 보태기',direct,{run:'bank:directFunding',line:'청취자 통장에서 그만큼 빠져요',disabled:!bank})
   +toggle('','마이너스 펀딩',minus,{run:'bank:fundingMinus',line:'통장 스푼을 내고 모인 금액을 깎아요',disabled:!bank||!direct})
   +toggle('notifyOnDonation','후원이 오면 펀딩 알리기',kit.config.notifyOnDonation),more('통장 보기','wallet')));
  const c=kit.config;
  paint(at('.more'),fold('채팅에 나가는 글',`<div class="stgGrid two">${field('customCmd','명령어',cmd(),{max:30})}${field('customHeader','맨 위 제목',c.customHeader??'{month}월 펀딩')}${toggle('showPercent','퍼센트 보이기',c.showPercent!==false)}${toggle('showDday','남은 날 보이기',c.showDday!==false)}${field('customFormat','펀딩 한 줄',c.customFormat||'{index}. {title}\\n📊 {current}/{goal} {percent} {dday}')}${field('donationNotice','후원이 왔을 때 알리는 글',c.donationNotice||'',{placeholder:'💰 진행 중인 펀딩이 있어요'})}${stepper('noticeCooldownSec','다시 알리기까지',c.noticeCooldownSec??30,{max:86400,step:10,unit:'초'})}</div>`));
 }
 // 아직 저장이 안 끝난 금액(그 펀딩 것만)
 const typing=f=>amount?.id===f.id?amount:flying?.id===f.id?flying:null;
 const show=r=>{if(!kit.alive()||!r?.fundings)return;rows=r.fundings;gifts=r.gifts||{};ready=true;if(editing&&!rows.some(f=>f.id===at0))editing=false;update();};
 let sent=0;
 // 고치기는 한 번에 하나씩 차례로 보내요. 고치는 사이에 읽은 옛 목록은 버려요.
 const send=body=>{const job=chain.then(async()=>{sent++;const r=await kit.call('funding/edit',body);if(bad&&kit.alive()){bad=false;kit.problem();}show(r);});chain=job.catch(()=>{});return job;};
 const load=async()=>{const n=sent;await chain;const r=await kit.call('funding/state');if(n===sent)show(r);};
 // −·+ 를 여러 번 눌러도 한 번에 보내요. 보고 있던 금액이 그대로일 때만 바뀌어요(그 사이 들어온 스푼을 지우지 않게).
 async function flush(){
  if(!amount)return;
  const a=amount;clearTimeout(a.timer);amount=null;flying=a;
  try{await send({op:'amount',id:a.id,value:a.value,expected:a.expected});if(flying===a){flying=null;for(const i of box.querySelectorAll('[data-set^="amount:"]'))if(i.dataset.set.startsWith('amount:'+a.id+':'))i.dataset.set='amount:'+a.id+':'+a.value;update();}}
  catch(e){if(flying===a)flying=null;amount=null;await load();box.contains(document.activeElement)&&document.activeElement.blur();update();throw e;}
 }
 const oops=e=>{if(kit.alive()){bad=true;kit.problem(e.message);}};
 wire(box,kit,{
  async pick(id){await flush();at0=id;editing=making=false;update();},
  async add(){await flush();making=true;editing=false;add={title:'',goal:1000};update();at('.who [data-set=title]')?.focus();},
  back(){making=false;update();},
  async make(){if(busy)return;const title=(at('[data-set=title]')?.value||add.title).trim();if(!title)throw Error('무엇을 모을지 적어 주세요.');const id=crypto.randomUUID();busy=true;try{await send({op:'add',id,title,goal:add.goal});}finally{busy=false;}at0=id;making=false;add={title:'',goal:1000};document.activeElement?.blur();update();},
  async edit(){document.activeElement?.blur();await flush();at0=rows[now()]?.id||'';editing=!editing;update();},
  async drop(){const f=rows[now()];if(!await kit.ask(`‘${f.title||f.name}’ 펀딩을 지울까요?`,'','지우기'))return;await flush();await send({op:'remove',id:f.id});at0='';editing=false;update();},
  wallet(){kit.go('bank');}
 });
 sets(box,kit,{
  title(v){add.title=v;},goal(v){add.goal=v;},
  edit(v,rest){const [key,id]=rest.split(':');return send({op:'edit',id,patch:{[key]:key==='title'?v.trim():v}});},
  // 칸에는 그 칸을 그릴 때의 금액이 같이 적혀 있어요. 커서가 있어 다시 그리지 못한 사이 스푼이 들어왔으면 서버가 거절해요.
  amount(v,rest){
   const [id,drawn]=rest.split(':');clearTimeout(amount?.timer);
   amount={id,value:v,expected:amount?.id===id?amount.expected:flying?.id===id?flying.value:Number(drawn),timer:setTimeout(()=>void flush().catch(oops),500)};
  },
  async bank(v,key){
   // 방금 누른 스위치에 초점이 남아 있으면 paint 가 칸을 다시 그리지 않아요. 잠깐 떼었다가 돌려놔요
   const mine=document.activeElement,held=at('.bank').contains(mine);if(held)mine.blur();
   bank.config[key]=v;update();
   if(held)at(`[data-set="bank:${key}"]`)?.focus({preventScroll:true});
   try{bank.revision=(await kit.call('modules/bank',{revision:bank.revision,config:bank.config})).revision;}
   catch(e){bank.config[key]=!v;update();throw e;}
  }
 });
 const start=()=>{
  void kit.call('modules/bank').then(r=>{if(kit.alive()&&r?.config){bank=r;update();}}).catch(e=>kit.problem(e.message));
  void load().catch(oops);
 };
 start();
 const timer=setInterval(()=>{if(!kit.alive())clearInterval(timer);else if(!document.hidden)void load().catch(oops);},3000);
 return {update,dispose(){clearInterval(timer);void flush().catch(e=>kit.notify('펀딩 금액을 바꾸지 못했어요. '+e.message));}};
}
