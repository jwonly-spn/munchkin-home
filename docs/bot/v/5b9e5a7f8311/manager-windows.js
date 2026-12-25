// 따로 여는 방송 관리 창. 'chat' 은 봇 프로그램의 채팅 창(방송 관리 화면 오른쪽 채팅 칸을 크게 띄운 것)이다.
// 사용 승인 띠(기록만 보기·유예 알림, 2026-10-20): 방송 관리 창·송출 창 모두 이 파일을 불러오므로 여기서 함께 불러온다.
import './access-mode-ui.js';
// 먼치킨 계정 로그인 마감 띠(2026-11-07, 12월 1일부터 로그인하지 않은 PC): 방송 관리 창·송출 창 모두
import './account-band-ui.js';
// 오류 보고(2026-11-07): 처리하지 못한 화면 오류의 이름·코드 자리만 본체에 · 설정 "오류 보고 보내기"(⋯ 메뉴·송출 문제 보고 칸)
import './error-report-ui.js';
export const MANAGER_WINDOWS=['home','bank','board','thanklist','songs','report','people','chat'];
// 프로그램 종류(build-info 의 features.program). 송출 프로그램에서는 방송 관리가 다른 프로그램(봇 프로그램 먼치킨)에 있다.
let programInfo=null;
export function currentProgram(){programInfo??=fetch('/api/build-info').then(r=>r.ok?r.json():{}).then(info=>info?.features?.program||'combined').catch(()=>'combined');return programInfo;}
export async function openManagerWindow(page='home'){
 if(!MANAGER_WINDOWS.includes(page))throw Error('따로 띄울 수 없는 화면이에요.');
 // 송출 프로그램: 봇 프로그램(먼치킨)을 그 화면으로 연다(꺼져 있으면 켠다).
 if(window.studioWindow?.openBot&&await currentProgram()==='studio')return window.studioWindow.openBot(page);
 if(window.studioWindow?.openManager)return window.studioWindow.openManager(page);
 const opened=window.open('/bot/manager.html?page='+page,'jun-manager-'+page,'popup,width='+(page==='chat'?'460,height=820':'1280,height=900'));
 if(!opened)throw Error('새 창을 열지 못했어요. 이 프로그램의 팝업을 허용해 주세요.');
 opened.focus();
}
// 알림: 방송 관리 창이면 그 창의 알림(window.junApp.toast)으로, 아니면 #toast 칸이나 알림 창으로.
function notify(message){
 if(typeof window.junApp?.toast==='function')return window.junApp.toast(message);
 const toast=document.querySelector('#toast');
 if(toast){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),4500);}else alert(message);
}
// 단추의 data-open-manager 는 누를 때 읽는다(방송 관리 창은 지금 화면에 맞춰 이 값을 바꾼다).
if(typeof document!=='undefined')document.querySelectorAll('[data-open-manager]').forEach(button=>button.addEventListener('click',async()=>{
 try{await openManagerWindow(button.dataset.openManager);}catch(e){notify(e.message);}
}));

// 방송 보기(시청 화면)는 송출 쪽 기능이다. 봇 프로그램에는 없어서 단추를 지운다(manager.js 도 판을 알면 지운다).
const viewers=typeof document!=='undefined'?[...document.querySelectorAll('[data-open-viewer]')]:[];
viewers.forEach(button=>button.addEventListener('click',async()=>{try{if(window.studioWindow?.openViewer)await window.studioWindow.openViewer();else window.open('https://www.spooncast.net/kr/live','_blank','noopener');}catch{notify('방송 보기 창을 열지 못했어요. 다시 눌러 주세요.');}}));
if(viewers.length)void currentProgram().then(program=>{if(program==='bot')for(const b of viewers)b.remove();});

// 먼치킨 공식 디스코드 바로가기(2026-10-16): 본체가 고정 주소를 기본 브라우저로 연다(studio:discord). 본체가 없는 화면(브라우저 미리 보기)에서는 단추를 숨긴다.
const discord=typeof document!=='undefined'?document.getElementById('discord-open'):null;
if(discord&&typeof window.studioWindow?.openDiscord==='function'){
 discord.hidden=false;
 discord.addEventListener('click',async()=>{try{await window.studioWindow.openDiscord();notify('디스코드를 브라우저로 열었어요.');}catch{notify('디스코드를 열지 못했어요. 먼치킨.com 아래쪽 "디스코드 바로가기"로 들어가 주세요.');}});
}
