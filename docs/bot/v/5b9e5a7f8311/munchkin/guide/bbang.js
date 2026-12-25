// 처음 안내를 새 봇 화면(bbang)에 잇는 부품(2026-12-23). bbang/shell.js 가 봇일 때만 불러요.
//  [도움]의 첫 단추(bbang/ui/support.js)는 여기서 만든 window.junGuide 로 같은 안내를 다시 열어요.
import {installGuide} from './launch.js';
import {takeMove,reopen} from '../move-pc.js';

export const LOOK_MS=3000;
export function startGuide({api,notify,refresh,win=globalThis.window}){
 const bot=(route,body)=>api('/api/bot/'+route,body);
 let old=null;
 const guide=win.junGuide=installGuide({
  api:bot,toast:notify,take:{get:say=>takeMove({first:true,say}),reopen},
  dark:()=>win.document.documentElement.dataset.appearance==='dark',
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
 return guide;
}
