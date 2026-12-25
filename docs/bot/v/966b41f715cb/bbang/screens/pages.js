// 왼쪽 메뉴에서 바로 여는 화면: 통장 · 메뉴판(12/22). 그리는 것은 stage/bank.js · stage/menu.js, 읽고 저장하는 것은 stage/money.js 가 맡아요.
import {api} from '../api.js';
import {ask,dialog,notify,esc,label} from '../ui/common.js';
import {saved} from '../ui/motion.js';
import {stageOf,stageHead,powerSwitch} from './stage/index.js';
import {money} from './stage/money.js';

const names={bank:'통장',menu:'메뉴판'};
const EVERY=4000;
const page=id=>ctx=>{
 const root=ctx.root,account=ctx.state.bridge.account.id,target=ctx.target;
 let view,stage,timer,gone=false,opening=false;
 root.className='playPage';
 const look=document.getElementById('playStyle');if(look)look.disabled=false; // 놀이 화면과 같은 바탕(다른 화면으로 가면 shell 이 다시 꺼요)
 const alive=()=>!gone&&ctx.active(),pick=s=>root.querySelector(s);
 const live=()=>ctx.current().state?.broadcast.state==='streaming'&&ctx.current().connected;
 const problem=(text='')=>{const box=pick('.pProblem');if(box){box.hidden=!text;box.textContent=text;}};
 // 오른쪽 위 저장 표시. 빈 글이면 다 저장된 것이에요.
 const note=(text,bad=false)=>{const el=pick('.saved');if(!alive()||!el)return;delete el.dataset.bad;if(text){el.textContent=text;if(bad)el.dataset.bad='';}else saved(el);};
 const data=money({id,account,api,last:ctx.last,bot:()=>ctx.current().bot,alive,problem,note,changed:force=>{power();view?.update?.(force);}});
 function power(){const slot=pick('.stgPowerSlot');if(slot&&stage.power!==false)slot.innerHTML=powerSwitch('power',names[id],data.config.enabled!==false);}
 async function open(){
  if(opening)return;opening=true;
  try{
   [stage]=await Promise.all([stageOf(id),data.load()]);
   if(!alive())return;
   root.innerHTML=stageHead({id,name:names[id]},{home:false,tier:stage.tier?label(stage.tier):''})+'<div class="pProblem" role="alert" hidden></div><div class="pBody"><div class="stg stg-'+id+'"></div></div>';
   view=stage.mount(pick('.stg'),{id,get live(){return live();},get bot(){return ctx.current().bot;},get app(){return ctx.current().state;},
    get config(){return data.config;},options:data.options,call:data.call,change:data.change,grant:data.grant,channel:data.channel,
    alive,target,problem,go:(name,target)=>ctx.navigate(name,target),ask,dialog,notify,esc})||{};
   power();view.update?.();
   timer=setInterval(()=>{if(live()&&!document.hidden)void data.poll();},EVERY);
  }catch(e){
   if(alive())root.innerHTML='<div class="stgEmpty"><p role="alert">'+esc(e.message)+'</p><button type="button" class="soft" data-act="again">다시 불러오기</button></div>';
  }finally{opening=false;}
 }
 root.innerHTML='<div class="stgEmpty" role="status"><p data-late>불러오고 있어요</p></div>';
 root.onclick=e=>{
  const act=e.target.closest('[data-act]')?.dataset.act;
  if(act==='again')void open();
  else if(act==='save')void data.flush();
  else if(act==='power'){data.change('enabled',data.config.enabled===false);power();view?.update?.();}
 };
 void open();
 return {update(){view?.update?.();},dispose(){gone=true;clearInterval(timer);root.onclick=null;view?.dispose?.();data.dispose();}};
};
export const bank=page('bank');
export const menu=page('menu');
