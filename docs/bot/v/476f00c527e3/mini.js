// 미니 바(2026-12-12 대격변 묶음 2 — 기획서 "미니 바: 창을 줄이면 한 줄 바(방송 상태·시청자 수·소리 정지·봇 멈추기)로 바뀌어요").
// desktop/mini-bar.cjs 가 여는 작은 창(늘 위 · 틀 없음 · 끌어서 옮김). 상황판 숫자(f/board)를 3초마다 읽는다 — 창이 가려지거나 내려가면 쉰다.
// 보여 주는 것은 숫자뿐(청취자 닉네임·채팅 없음). 봇 멈추기는 상황판·방송 관리 창처럼 두 번 눌러야 멈춘다(실수 막기).
import {watchTheme} from './desk-theme.js';
// 예약 알림(2026-12-12 대격변 묶음 3 — remind-store.js): 먼치킨 본 창이 울린 알림을 이 줄에도 보여 준다(같은 PC 저장값 · [확인]하면 본 창 카드도 닫힘)
import {readFired,ackFired} from './remind-store.js';
watchTheme();
// 밝게·어둡게: 먼치킨 창이 이 PC 에 저장한 값(jun-theme '1' = 어둡게)을 따른다 — 봇 설치본엔 theme.js 가 없어 여기서 직접 맞춘다
const paintMode=()=>{let on=false;try{on=localStorage.getItem('jun-theme')==='1';}catch{}if(on)document.body.dataset.theme='on';else delete document.body.dataset.theme;};
paintMode();addEventListener('storage',e=>{if(e.key==='jun-theme')paintMode();});
const $=s=>document.querySelector(s);
const num=v=>Number.isFinite(v)?Number(v).toLocaleString('ko-KR'):'–';
let toastTimer=0;
const toast=t=>{const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);};
async function api(route,body){
 const r=await fetch('/api/bot/'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 let data={};try{data=await r.json();}catch{}
 if(!r.ok)throw Error(data.error||'요청을 처리하지 못했어요.');
 return data;
}
export const MINI_POLL_MS=3000;
// 상태 한 줄: 방송 중(봇 일함) · 봇 멈춤(방송은 이어짐) · 쉬는 중 · 연결 끊김
export function miniState(b){
 if(!b)return{state:'down',text:'연결 끊김'};
 if(b.onAir)return{state:'live',text:'방송 중'};
 if(b.liveNow&&!b.running)return{state:'paused',text:'봇 멈춤'};
 if(!b.running)return{state:'off',text:'봇 꺼짐'};
 return{state:'idle',text:'방송 기다리는 중'};
}
let running=null,armed=0,armTimer=0,busy=false,timer=0;
function paint(b){
 const s=miniState(b),st=$('#mb-state');st.dataset.state=s.state;st.querySelector('b').textContent=s.text;
 $('#mb-listeners').textContent=b?.onAir?num(b.listeners?.now):'–';
 $('#mb-hearts').textContent=b?.onAir?num(b.totals?.hearts):'–';
 running=b?b.running===true:null;
 const run=$('#mb-run');run.disabled=running===null||busy;
 if(!armed)run.textContent=running===false?'봇 켜기':'봇 멈추기';
}
async function tick(){
 clearTimeout(timer);timer=0;
 if(document.hidden)return;
 try{paint(await api('f/board'));}catch{paint(null);}
 timer=setTimeout(tick,MINI_POLL_MS);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();else{clearTimeout(timer);timer=0;}});
$('#mb-stop').onclick=async()=>{try{await api('sounds/stop',{});toast('TTS·효과음을 멈췄어요.');}catch(e){toast(e.message);}};
$('#mb-run').onclick=async()=>{
 const run=$('#mb-run');
 if(running===true&&!armed){armed=1;run.textContent='한 번 더 누르면 멈춰요';run.classList.add('armed');clearTimeout(armTimer);armTimer=setTimeout(()=>{armed=0;run.classList.remove('armed');tick();},3000);return;}
 clearTimeout(armTimer);armed=0;run.classList.remove('armed');busy=true;run.disabled=true;
 try{await api(running?'stop':'start',{});toast(running?'봇을 멈췄어요. 방송은 그대로예요.':'봇을 다시 켰어요.');}catch(e){toast(e.message);}finally{busy=false;tick();}
};
// ✕: 미니 바만 닫기 — 먼치킨 창은 내려 둔 그대로(지원 님 12/12 "닫기로 끌 수 있게")
$('#mb-close').onclick=()=>{window.studioWindow?.desk?.('mini',{on:false,raise:false})?.catch?.(()=>{});};
$('#mb-open').onclick=()=>{window.studioWindow?.desk?.('mini',{on:false})?.catch?.(()=>{});};
// 울린 알림: 가장 최근 것 하나 + 더 있으면 "외 n개"
function paintRemind(){
 const box=$('#mb-remind');if(!box)return;
 const fired=readFired(localStorage);box.hidden=!fired.length;if(!fired.length)return;
 const top=fired[0];$('#mb-remind-text').textContent=top.text+(fired.length>1?` 외 ${fired.length-1}개`:'');box.dataset.id=top.id;box.title=top.text;
}
addEventListener('storage',e=>{if(e.key==='jun-reminders-fired'||e.key===null)paintRemind();});
$('#mb-remind-ok')?.addEventListener('click',()=>{const id=$('#mb-remind')?.dataset.id;if(id)ackFired(localStorage,id);paintRemind();});
paintRemind();
tick();
