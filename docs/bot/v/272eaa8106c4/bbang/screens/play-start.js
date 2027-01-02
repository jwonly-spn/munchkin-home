import {api} from '../api.js';
import {notify} from '../ui/common.js';
import {games,allowed} from './play-catalog.js';
import {actionOf} from './play-progress.js';

// 한 판만 진행하는 퀴즈와 독립적으로 실행할 수 있는 도구를 구분해요.
// 팀전·게이지는 기존 엔진의 방송별 자동 시작 기록을 그대로 써요.
const round=['chosung','updown','ox','lucky','balance','typing'];
export const nativeStart=g=>['gauge','teams'].includes(g.id);
export const canSchedule=g=>nativeStart(g)||round.includes(g.id)||g.id==='reaction';
const key=id=>'jun.bbang.play.start.'+id;
const load=id=>{
 try{return JSON.parse(localStorage.getItem(key(id)))||{};}catch{return {};}
};
export function scheduled(id){const data=load(id);return games.filter(g=>canSchedule(g)&&!nativeStart(g)&&data[g.id]);}
export function setStart(account,g,on,liveId){
 const data=load(account);
 if(on&&round.includes(g.id))for(const id of round)delete data[id];
 if(on)data[g.id]={last:liveId||null};
 else delete data[g.id];
 localStorage.setItem(key(account),JSON.stringify(data));
}
const busy=new Set();
export async function startForBroadcast(ctx){
 const {bot,state,connected}=ctx,account=bot.accountId,room=bot.liveId;
 if(!account||!connected||!bot.connected||!room||state.broadcast.state!=='streaming'||state.broadcast.liveId!==room||busy.has(account))return;
 const pending=scheduled(account).filter(g=>load(account)[g.id]?.last!==room);
 if(!pending.length)return;
 busy.add(account);
 const call=(path,data)=>api('/api/bot/'+path+'?dj='+account+'&room='+room,data);
 const current=()=>ctx.connected&&ctx.bot.accountId===account&&ctx.bot.liveId===room&&ctx.state.broadcast.state==='streaming';
 try{
  for(const g of pending){
   try{
    await call('settings');
    if(!current())return;
    const {ids}=await call('play-active');
    if(!current())return;
    const data=load(account);
    if(!data[g.id]||data[g.id].last===room)continue;
    if(!allowed(g,ctx.bot))throw Error(g.tier+' 이용권이 필요해요.');
    // 같은 방송으로 재접속할 때 이미 끝난 판도 다시 시작하지 않아요.
    data[g.id].last=room;
    localStorage.setItem(key(account),JSON.stringify(data));
    if(ids.includes(g.id))continue;
    const draft=JSON.parse(localStorage.getItem('jun.bbang.play.'+account)||'{}').draft?.[g.id]||{};
    await call(...actionOf(g,'start',{},draft,{}));
    if(current())notify(g.name+' 자동 실행을 시작했어요.');
   }catch(e){
    if(!current())return;
    const data=load(account);
    if(data[g.id]){data[g.id].last=room;localStorage.setItem(key(account),JSON.stringify(data));}
    notify(g.name+' 자동 실행 실패 · '+e.message+' 놀이에서 바로 시작할 수 있어요.');
   }
  }
 }finally{busy.delete(account);}
}
