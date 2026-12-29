// 처음 안내를 새 봇 화면(bbang)에 잇는 부품(2026-12-23). bbang/shell.js 가 봇일 때만 불러요.
//  [도움]의 첫 단추(bbang/ui/support.js)는 여기서 만든 window.junGuide 로 같은 안내를 다시 열어요.
import {installGuide} from './launch.js';
import {takeMove,reopen} from '../move-pc.js';
import {airDue,firstAir,openAir} from './air.js';
import {bigWindowOpen} from '../../startup-gate.js';
import {managerSeen,noteManager} from '../home/parts.js';

export const LOOK_MS=3000,AIR_MS=5000;
const AIR_KEY='munchkin.manager.air';   // [나중에 하기]를 누른 방송 번호

/** 봇이 방송에 들어오면 매니저 지정 안내를 한 번 띄워요. 확인했거나 새 DJ가 아니면 그만 봐요 */
export function watchAir({api,win,dark,bot,guide}){
 const doc=win.document,keep={get(k){try{return win.localStorage.getItem(k)||'';}catch{return '';}},set(k,v){try{win.localStorage.setItem(k,v);}catch{}}};
 let open=null,busy=false,known=false;
 const writing=()=>!!doc.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
 const timer=win.setInterval(async()=>{
  if(busy||open)return;
  busy=true;
  try{
   // 새 기록이 아니면 방송 상태를 묻지 않아요
   if(!known){const v=await api('/api/bot/guide');if(v.record!=='open')return;known=true;if(v.state===null||v.records)return win.clearInterval(timer);}
   const room=await api('/api/open-room'),id=bot()?.accountId,air=room?.state==='live'&&room.liveId!=null?String(room.liveId):'';
   if(!air||id==null)return;
   noteManager(id,room);
   const closed=keep.get(AIR_KEY),ok=managerSeen(id);
   if(ok||closed===air)return;
   const view=await api('/api/bot/guide');
   if(!firstAir(view,air,closed))return win.clearInterval(timer);
   if(!airDue({air,first:true,closed,busy:guide.opened||doc.hidden||writing()||bigWindowOpen(doc)}))return;
   open=openAir({botName:room.ids?.botName||view.botName,dark,
    onOk(){open=null;keep.set(AIR_KEY,air);try{win.localStorage.setItem('munchkin.manager.'+id,'1');}catch{}},
    onLater(){open=null;keep.set(AIR_KEY,air);}});
  }catch{/* 못 읽었으면 다음에 다시 봐요 */}finally{busy=false;}
 },AIR_MS);
}
export function startGuide({api,notify,refresh,account=()=>null,win=globalThis.window}){
 const bot=(route,body)=>api('/api/bot/'+route,body);
 const dark=()=>win.document.documentElement.dataset.appearance==='dark';
 let old=null;
 const guide=win.junGuide=installGuide({
  api:bot,toast:notify,take:{get:say=>takeMove({first:true,say}),reopen},
  dark,
  onApplied:()=>void Promise.resolve(refresh()).catch(()=>{}),
  // 기록이 하나도 없는 새 PC만 새 기록을 만들어요. 옮겨 올 예전 기록이 있거나 모르면 만들지 않아요(bot-shell.js autoFreshOk 와 같은 뜻)
  async fresh(){
   old??=await bot('import-preview').catch(()=>null);
   if(old?.available===false)await bot('setup',{mode:'fresh'});
  }
 });
 // 기록이 늦게 열리면(잠깐 막힘 · 옮겨 온 뒤) 그때 다시 봐요. 정해지면 멈춰요
 let none=0;
 const timer=win.setInterval(()=>{
  const now=win.junApp?.guide;
  if(now==='shown'||now==='none'&&++none>4)return win.clearInterval(timer);
  win.dispatchEvent(new win.Event('jun-status'));
 },LOOK_MS);
 // 휴대폰에는 휴대폰 것(web/screen/m/guide.js)이 따로 있어요. 둘 다 돌면 창이 두 번 뜨거나 휴대폰 표시가 안 남아요
 if(!win.MUNCHKIN_WEB)watchAir({api,win,dark,bot:account,guide});
 return guide;
}
