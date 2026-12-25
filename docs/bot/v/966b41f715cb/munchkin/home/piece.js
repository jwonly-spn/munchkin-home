// 따로 띄운 창(2026-12-23): 화면 하나만 작은 창에 보여요. 여는 곳은 desktop/card-window.cjs, 부르는 단추는 windows.js 예요.
//  화면은 먼치킨 창과 같은 파일로 그려요. 방송이 켜질 때 저절로 하는 일 · 알림 · 소리는 먼치킨 창에서만 해요(여기서 또 하면 두 번이 돼요).
//  주소의 of=/bbang/ 는 엔진이 '새 화면이 부른 것'으로 알아보게 하는 표시예요(engine/bot-face.mjs fromFace).
import {pieces} from './pieces.js';

const page=new URLSearchParams(location.search).get('page'),bridge=window.studioWindow;
// 화면 모양은 먼치킨 창의 첫 화면이 읽는 것을 그대로 읽어요
const face=new DOMParser().parseFromString(await(await fetch('/bot/bbang/index.html')).text(),'text/html');
await Promise.all([...face.querySelectorAll('head link[rel=stylesheet]')].map(l=>new Promise(done=>{
  const css=document.createElement('link');css.rel='stylesheet';if(l.id)css.id=l.id;css.href=new URL(l.getAttribute('href'),location.origin+'/bot/bbang/').href;
  css.onload=css.onerror=done;document.head.append(css);
})));
const [{api,request,connected,readState,READ_TIMEOUT},{$,notify},{dress},{preferences},{node,put},{ico}]=await Promise.all(
  ['/bot/v/966b41f715cb/bbang/api.js','/bot/v/966b41f715cb/bbang/ui/common.js','/bot/v/966b41f715cb/bbang/look-parts.js','/bot/v/966b41f715cb/bbang/screens/settings.js','./parts.js','/bot/v/966b41f715cb/bbang/icons.js'].map(f=>import(f)));
dress();
const FILES={live:'live',bot:'bot',play:'play',bank:'pages',menu:'pages',people:'people',records:'records',album:'album'};
document.documentElement.classList.add('mkPiece');
document.title='먼치킨 · '+pieces[page];

// 위쪽 줄: 이름 · 늘 위 · 진하기 · 먼치킨 창에서 열기
const bar=node(`<header class="mkPieceBar"><b>${pieces[page]}</b><label title="낮출수록 뒤가 비쳐요"><span>진하기</span><input type="range" min="30" max="100" step="5" value="100" aria-label="창 진하기"></label>
  <button type="button" class="soft" data-top aria-pressed="true">늘 위</button><button type="button" class="soft" data-home aria-label="먼치킨 창에서 열기" title="먼치킨 창에서 열기">${ico('ExternalLink')}</button></header>`);
document.body.prepend(bar);
const band=node('<div class="mkPiecePass" role="status" hidden></div>');document.body.append(band);
const top=$('[data-top]',bar),alpha=$('input',bar);
const change=async v=>{try{const s=await bridge.cardWindow(v);top.setAttribute('aria-pressed',String(s.top===true));alpha.value=String(Math.round((s.alpha??1)*100));}catch(e){notify('창을 바꾸지 못했어요. 다시 눌러 주세요.');}};
let later=0;
alpha.oninput=()=>{clearTimeout(later);later=setTimeout(()=>void change({alpha:Number(alpha.value)/100}),80);};
top.onclick=()=>void change(top.getAttribute('aria-pressed')!=='true');
if(bridge?.cardWindow)void change('status');else{top.remove();alpha.closest('label').remove();}
const {keyOf,keyLabel}=await import('/bot/v/966b41f715cb/keymap.js');
bridge?.onPip?.(s=>{const k=keyOf('bot.passThrough');band.hidden=!s.pass;put(band,s.pass?'마우스가 지나가는 중이에요. '+(k?keyLabel(k)+' 키로 꺼요.':'먼치킨 창에서 꺼요.'):'');});

// 다른 화면으로 가는 단추는 먼치킨 창이 열어요
const channel=new BroadcastChannel('munchkin-piece');
const toMain=(name,target='')=>{channel.postMessage({go:String(name),target:typeof target==='string'?target:''});void bridge?.openManager?.('home')?.catch?.(()=>{});};
$('[data-home]',bar).onclick=()=>toMain(page);

let route='',mounted=null,stamp=0,busy=false;
const quiet={attach:()=>({open(){},dispose(){}})};
const ctx={bot:{},mainAlerts:new Map(),games:quiet,notices:{place(){}},bossNotice:{sync(){}},refresh,navigate:(name,target)=>name===page&&!target?undefined:toMain(name,target)};
function wait(text){
  route='';mounted?.dispose?.();mounted=null;
  const main=$('#app>main');if(main.dataset.wait===text)return;
  const next=document.createElement('main');next.className='mkPieceWait';next.dataset.wait=text;next.innerHTML='<p role="status"></p>';put($('p',next),text);main.replaceWith(next);
}
async function paint(){
  const b=ctx.state.broadcast,name=page==='studio'?'live':page;
  if(!ctx.connected)return wait('스푼 계정을 연결하면 보여요.');
  if(name==='live'&&b.state==='idle')return wait('방송이 켜지면 여기에 채팅이 보여요.');
  if(name==='records'&&b.state!=='idle')return wait('방송을 마치면 기록이 보여요.');
  const key=[name,ctx.state.bridge.account?.id,b.liveId].join('/');
  if(route!==key){
    const screen=(await import('/bot/v/966b41f715cb/bbang/screens/'+FILES[name]+'.js'))[name];
    route=key;for(const d of document.querySelectorAll('dialog[open]'))d.close();
    mounted?.dispose?.();
    for(const [id,on] of [['liveStyle',name!=='people'],['playStyle',name==='play'],['peopleStyle',name==='people']]){const css=document.getElementById(id);if(css)css.disabled=!on;}
    ctx.root=document.createElement('main');$('#app>main').replaceWith(ctx.root);const root=ctx.root;
    ctx.helpScreen=name;ctx.target='';
    mounted=screen({...ctx,current:()=>ctx,active:()=>route===key&&ctx.root===root});
    preferences(ctx);
  }
  mounted?.update?.(ctx.state,ctx.bot);
}
async function refresh(){
  const mine=++stamp,stateAt=Date.now();
  const [state,bot]=await Promise.all([readState(ctx.state),request('/api/live-bot',{signal:AbortSignal.timeout(READ_TIMEOUT)})]);
  if(mine!==stamp)return;
  Object.assign(ctx,{state,bot,stateAt,connected:connected(state,bot),statusFailed:false});
  await paint();
}
async function poll(){
  if(busy||document.hidden)return;busy=true;
  try{await refresh();}catch(e){if(!ctx.state)wait('먼치킨이 아직 답하지 않아요. 저절로 다시 연결하고 있어요.');else console.warn(e.message);}finally{busy=false;}
}
wait('여는 중이에요…');
void poll();setInterval(()=>void poll(),1000);
document.addEventListener('visibilitychange',()=>void poll());
