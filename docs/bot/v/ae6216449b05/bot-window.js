// 따로 띄운 봇 칸 창(2026-10-25 사용자 "봇칸 창도 따로 분리할 수 있게"): 송출 창 봇 칸(studio-layout.js)과 같은 화면 — 진행·신청곡·알림·방송판.
// 본체가 연다(studio-side.cjs studio:bot-window). 이 창을 닫으면 송출 창의 봇 칸이 제자리로 돌아온다.
// F1~F8 받는 범위는 송출 창 칸이 본체에 알린다(ownHotkeys:false) — 이 창이 앞에 있을 때 누른 키만 받는다.
import {setupBotPanel,setupBotAlert} from './studio-bot-panel.js';
import {setupStudioGames} from './studio-games.js';
import {programOf,openBotFromUi,tellBotOffline,showToast} from './studio-program.js';
// PC 모드(2026-11-21 PC 모드 10c): 최고가 아니면 흐림·반짝을 끈다(pc-mode.css). 이 창에는 모드 단추(studio-mode.js)가 없어 pc-mode.js 로 받는다.
import {startPcMode} from './pc-mode.js';
void startPcMode();

const info=await fetch('/api/build-info',{cache:'no-store'}).then(r=>r.json()).catch(()=>({}));
const separate=programOf(info)==='studio';
// 봇 창 열기: 송출 프로그램은 봇 프로그램(꺼져 있으면 켠다), 통합판은 방송 관리 창 — 송출 창 봇 칸과 같은 길
const openBotPage=page=>separate?openBotFromUi(page):String(page).startsWith('card:')?Promise.resolve(window.studioWindow?.openCard?.(String(page).slice(5))).then(()=>true,()=>false):Promise.resolve(window.studioWindow?.openManager?.(page)).then(()=>true,()=>false);
const games=setupStudioGames({poll:false});
const alert=setupBotAlert({onFix:kind=>panel.fix(kind),onWindow:()=>openBotPage('home')});
const panel=setupBotPanel({games,alert,openBot:openBotPage,ownHotkeys:false});
const content=document.getElementById('botWindowContent'),tools=document.getElementById('botWindowTools');
content.append(alert.el,panel.el);
const button=(text,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b;};
const stop=button('TTS·효과음 정지',async()=>{try{const r=await fetch('/api/bot/sounds/stop',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const d=r.ok?null:await r.json().catch(()=>({}));if(r.ok)showToast('TTS와 효과음을 멈췄어요.');else if(!tellBotOffline({code:d.code,message:d.error}))showToast(typeof d.error==='string'&&d.error?d.error:'멈추지 못했어요. 다시 눌러 주세요.');}catch{showToast('멈추지 못했어요. 다시 눌러 주세요.');}},'secondary small dock-stop');
stop.title='지금 나오는 TTS·효과음을 모두 멈춰요';
const dockBack=button('송출 창에 붙이기',()=>window.close(),'secondary small');dockBack.title='이 창을 닫고 봇 칸을 송출 창의 제자리로 돌려요';
tools.append(stop,dockBack);
document.title=`${separate?'먼치킨 LIVE':'먼치킨'} · 봇`;
