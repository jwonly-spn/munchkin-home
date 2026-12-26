// PC 와 휴대폰 기록 저절로 잇기를 새 화면에서도 보여요(2026-12-23). 엔진에 묻는 법 · 띠 · 고르기 창 · 글은 옛 봇 화면과 같은 /sync-ui.js 하나를 써요.
import {SYNC_EVENT,installSyncUi,syncBandEl,syncBands,syncLine} from '/bot/v/476f00c527e3/sync-ui.js';
import {esc,notify} from '/bot/v/476f00c527e3/bbang/ui/common.js';
import {startRemind} from './remind.js';
import {startEnding} from './ending.js';
import {startWindows} from './windows.js';
import {startVoice} from './voice.js';
export {more} from './more.js'; // 설정에 더하는 먼치킨만 있는 줄

const sync=installSyncUi();
let backups=()=>notify('설정 → 데이터와 백업에서 백업을 볼 수 있어요.');
export const startSync=ctx=>{backups=()=>ctx.navigate('settings','4');startRemind(ctx);startEnding(ctx);startWindows(ctx);void startVoice();};
const bandsNow=()=>syncBands(sync.status(),{hidden:sync.hidden});

// 화면이 살아 있는 동안만 상태가 바뀔 때마다 그려요.
//  돌려주는 함수로 화면을 떠날 때 바로 풀어요. 다음 소식까지 기다리면 떠난 화면이 메모리에 쌓여요(2026-12-24)
function follow(box,paint){
  paint();
  const off=()=>window.removeEventListener(SYNC_EVENT,again),again=()=>{if(box.isConnected)paint();else off();};
  window.addEventListener(SYNC_EVENT,again);
  return off;
}
/** 알림 띠(휴대폰이 맡음 · 고르기 · 맞추지 못함 …). 홈 · 방송 · 설정의 자리에 하나씩 둬요. */
export function syncNotices(host){
  const box=document.createElement('div');box.className='bot-notices mkSync';host.prepend(box);
  let shown;
  const paint=()=>{
    const bands=bandsNow(),key=JSON.stringify(bands);
    if(key===shown)return; // 같은 띠를 다시 그리면 두 번 눌러 확인하던 것이 풀려요
    shown=key;box.hidden=!bands.length;
    box.replaceChildren(...bands.map(b=>syncBandEl(b,{client:sync,toast:notify,after:paint,showTool:()=>backups()})));
  };
  return follow(box,paint);
}
/** 설정 › 휴대폰 연결의 기록 잇기 칸 */
let left=[]; // 지난번에 연 설정 칸
export function syncSettings(host,owner){
  for(const off of left)off();
  host.innerHTML='<div class="sRow between"><div><b>PC와 휴대폰 기록 잇기</b><small id="sSyncAt" role="status"></small></div></div>';
  left=[syncNotices(host)];
  const line=host.querySelector('#sSyncAt');
  left.push(follow(line,()=>{
    const s=sync.status(),l=syncLine(s,{shown:bandsNow().map(b=>b.text).join('\n')});
    line.innerHTML=esc([l?.lead,l?.text].filter(Boolean).join(' ')||'먼치킨 모바일에서 같은 먼치킨 계정과 스푼 계정으로 연결하면 저절로 이어져요.');
    owner.textContent=(s?.state==='web-live'?'먼치킨 모바일':s?.state==='other-pc'?'다른 PC':'이 PC')+'에서 방송을 맡고 있어요.';
  }));
  void sync.refresh();
}
