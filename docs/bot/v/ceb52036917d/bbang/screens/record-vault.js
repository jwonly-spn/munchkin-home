import {api} from '../api.js';
import {dialog,ask,notify,esc} from '../ui/common.js';

export function vault(ctx){
 if(!ctx.bot.plus)return notify('PLUS 이용권이 필요해요.');
 const account=ctx.bot.accountId;
 const box=dialog('기록 서버 보관','<div class="pStack"><p>같은 계정으로 다른 PC에서 이어 볼 수 있어요. 최근 방송 통계와 다시보기 건수, 설정 묶음의 이름·제목·공지·사용 기능을 보관해요. 채팅 원문, 사진과 세부 명령어는 이 PC에 남아요.</p>'+
  '<div class="row"><button class="soft" data-upload>서버에 올리기</button><button class="primary" data-download>내려받기</button></div>'+
  '<p role="status"></p><section data-history></section></div>','pDialog pEditor muVault');
 const status=box.querySelector('[role=status]');
 const valid=()=>box.open&&account===ctx.bot.accountId;
 const call=(action,data)=>api('/api/bot/f/report/plus',{action,data});
 async function send(action,data){
  if(!valid())throw Error('계정을 다시 확인해 주세요.');
  const reply=await window.studioWindow?.account?.('records',{action,data});
  if(!reply?.ok)throw Error(reply?.error||'서버 보관을 열지 못했어요.');
  return reply;
 }
 async function draw(){
  const {stats=[],replays=[]}=await call('received');
  const day=t=>esc(new Date(t).toLocaleDateString('ko-KR'));
  box.querySelector('[data-history]').innerHTML='<h3>내려받은 기록</h3>'+
   (stats.map(x=>'<p>'+day(x.start)+' · 채팅 '+Number(x.total[0])+'개 · 좋아요 '+Number(x.total[1])+'개 · 후원 '+Number(x.total[2])+'스푼</p>').join('')+
    replays.map(x=>'<p>'+day(x.last)+' · 다시보기 · 채팅 '+Number(x.chats)+'개 · 선물 '+Number(x.gifts)+'건</p>').join('')||'아직 내려받은 기록이 없어요.');
 }
 async function run(fn){
  if(box.busy||!valid())return;
  box.busy=true;status.textContent='확인하고 있어요.';
  try{status.textContent=await fn()||'';}catch(e){status.textContent=e.message;}
  finally{box.busy=false;}
 }
 box.querySelector('[data-upload]').onclick=()=>run(async()=>{
  const {data,broadcasts,sets,replays}=await call('export');
  if(!broadcasts&&!sets&&!replays)throw Error('지금은 올릴 기록이 없어요.');
  if(!valid()||!await ask('이전 서버 기록을 교체할까요?','방송 '+broadcasts+'회 · 설정 묶음 '+sets+'개 · 다시보기 요약 '+replays+'개','교체하기'))return;
  const r=await send('upload',data);return '보관했어요. 오늘 '+r.left+'번 더 올릴 수 있어요.';
 });
 box.querySelector('[data-download]').onclick=()=>run(async()=>{
  const {data}=await send('download');
  if(!data)throw Error('이 계정에 보관한 기록이 없어요.');
  if(!valid()||!await ask('이 PC에 기록을 추가할까요?','같은 이름의 설정 묶음은 그대로 둬요.','추가하기'))return;
  if(!valid())return;
  const {added}=await call('import',data);await draw();return '기록을 내려받고 새 묶음 '+added+'개를 추가했어요.';
 });
 void run(draw);
}
