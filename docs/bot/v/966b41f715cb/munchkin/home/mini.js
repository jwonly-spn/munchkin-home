// 미니 바(2026-12-23): 먼치킨 창을 내렸을 때 뜨는 한 줄. 여는 일과 자리는 본체(desktop/mini-bar.cjs)가 해요.
//  보여 주는 것은 숫자뿐이에요(청취자 이름 · 채팅 없음). 창이 가려지면 쉬어요.
import {ackFired,readFired} from '/bot/v/966b41f715cb/remind-store.js';

const $=s=>document.querySelector(s),bridge=window.studioWindow,desk=(action,p)=>bridge?.desk?.(action,p);
const num=v=>Number.isFinite(v)?v.toLocaleString('ko-KR'):'–';
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
let sayTimer=0,timer=0,running=null,armed=0,busy=false;
function say(text){const e=$('.say');put(e,text);e.title=text;e.hidden=false;clearTimeout(sayTimer);sayTimer=setTimeout(()=>{e.hidden=true;},2600);}
async function api(path,body){
  const r=await fetch('/api/bot/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(data.error||'하지 못했어요. 다시 눌러 주세요.');
  return data;
}
const stateOf=b=>!b?['down','연결 끊김']:b.onAir?['live','방송 중']:b.liveNow&&!b.running?['off','봇 멈춤']:!b.running?['off','봇 꺼짐']:['idle','방송 기다리는 중'];
function paint(b){
  const [state,text]=stateOf(b);
  $('.state').dataset.state=state;put($('.state b'),text);
  put($('[data-listeners]'),b?.onAir?num(b.listeners?.now):'–');put($('[data-hearts]'),b?.onAir?num(b.totals?.hearts):'–');
  running=b?b.running===true:null;
  const run=$('[data-run]');run.disabled=running===null||busy;
  if(!armed)put(run,running===false?'봇 켜기':'봇 멈추기');
}
async function tick(){
  clearTimeout(timer);if(document.hidden)return;
  try{paint(await api('f/board'));}catch{paint(null);}
  clearTimeout(timer);timer=setTimeout(tick,3000);
}
document.addEventListener('visibilitychange',tick);
$('[data-sound]').onclick=async()=>{try{await api('sounds/stop',{});say('효과음과 읽어 주는 소리를 멈췄어요.');}catch(e){say(e.message);}};
// 봇 멈추기는 실수로 눌리지 않게 두 번 눌러요
const disarm=()=>{clearTimeout(armed);armed=0;$('[data-run]').classList.remove('armed');};
$('[data-run]').onclick=async e=>{
  const b=e.currentTarget;
  if(running&&!armed){put(b,'한 번 더 누르면 멈춰요');b.classList.add('armed');armed=setTimeout(()=>{disarm();void tick();},3000);return;}
  disarm();busy=true;b.disabled=true;
  try{const stop=running;await api(stop?'stop':'start',{});say(stop?'봇을 멈췄어요. 방송은 그대로예요.':'봇을 켰어요.');}catch(x){say(x.message);}finally{busy=false;void tick();}
};
$('[data-open]').onclick=()=>void desk('mini',{on:false});
$('[data-close]').onclick=()=>void desk('mini',{on:false,raise:false});
// 마우스가 지나가게 해 둔 작은 창은 여기서도 되돌려요
const pass=s=>{$('[data-pass]').hidden=s?.pass!==true;};
$('[data-pass]').onclick=()=>void desk('pass',{on:false})?.then(pass);
bridge?.onDesk?.(pass);void desk('state')?.then(pass).catch(()=>{});
function bell(){
  const rows=readFired(localStorage),box=$('.bell');box.hidden=!rows.length;if(!rows.length)return;
  const text=rows[0].text+(rows.length>1?` 외 ${rows.length-1}개`:'');
  put($('.bell>span'),text);box.title=text;box.dataset.id=rows[0].id;
}
$('[data-ack]').onclick=()=>{ackFired(localStorage,$('.bell').dataset.id);bell();};
addEventListener('storage',bell);bell();
void tick();
