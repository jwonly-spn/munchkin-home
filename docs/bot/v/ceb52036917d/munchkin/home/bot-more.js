// 봇 화면에만 있는 창(2026-12-23): 명령어 여러 줄 붙여넣기. 읽는 규칙은 옛 봇 화면과 같은 /hotkey-preview.js 예요.
import {$,dialog,esc,notify} from '/bot/v/ceb52036917d/bbang/ui/common.js';
import {api} from '/bot/v/ceb52036917d/bbang/api.js';
import {importCapacity,reviewHotkeys} from '/bot/v/ceb52036917d/hotkey-preview.js';
export {quickKeys} from './keys.js';

/** kit: bbang/screens/bot.js 의 그리기 도구. 넣은 줄은 [되돌리기]로 한 번에 뺄 수 있어요. */
// 창을 열어 둔 사이 화면이 다시 그려져도 되게, 설정은 그때그때 지금 것(now)을 써요
export function pasteCommands({ui,change,now}){
  const box=dialog('명령어 여러 줄 붙여넣기',`<p>명령어와 답장을 한 줄에 하나씩 붙여 넣어 주세요.<br>엑셀에서 두 칸을 복사해도 돼요.</p>
    <textarea class="mkPaste" rows="7" aria-label="명령어와 답장" placeholder="!인사 안녕하세요&#10;!공지 = 오늘은 신청곡 하는 날이에요" disabled></textarea><p role="status">불러오는 중이에요…</p><ul class="mkPasteList"></ul>
    <div class="buttons row"><button class="soft" data-cancel>취소</button><button class="primary" data-put disabled>넣기</button></div>`,'mkDialog mkPasteBox');
  const text=$('textarea',box),note=$('[role=status]',box),list=$('ul',box),put=$('[data-put]',box);
  let catalog=null,fresh=[];
  $('[data-cancel]',box).onclick=()=>box.close();
  function read(){
    const cfg=now();if(!cfg)return box.close();
    const rows=reviewHotkeys(text.value,cfg.hotkeys,catalog),{room}=importCapacity(cfg);
    const why=r=>r.reason||(r.conflict?'봇이 이미 쓰는 이름이에요.':'');
    const good=rows.filter(r=>!why(r));fresh=good.slice(0,room);
    list.innerHTML=rows.slice(0,200).map(r=>{const bad=why(r)||(fresh.includes(r)?'':'내 명령어는 1,000개까지예요.');return `<li${bad?' class="mkBad"':''}><b>${esc(r.trigger||r.line+'번째 줄')}</b><span>${esc(bad||r.sample)}</span></li>`;}).join('');
    note.textContent=!rows.length?'붙여 넣으면 여기에서 먼저 보여 줘요.':`${fresh.length}개를 넣어요.`+(rows.length>fresh.length?` ${rows.length-fresh.length}개는 빼요.`:'');
    put.textContent=fresh.length?fresh.length+'개 넣기':'넣기';put.disabled=!fresh.length;
  }
  text.oninput=read;
  put.onclick=()=>{
    read();const cfg=now();if(!cfg||!fresh.length)return;
    const count=fresh.length,old=cfg.hotkeys.length,writing=ui.draft&&ui.index===old;
    change('hotkeys',()=>{cfg.hotkeys.push(...fresh.map(({trigger,response})=>({trigger,response,enabled:true,perm:'all',cooldown:0})));if(writing)ui.index=cfg.hotkeys.length;else if(!ui.draft)ui.index=old;});
    box.close();notify(`명령어 ${count}개를 넣었어요.`);
  };
  api('/api/bot/command-help').then(r=>{if(!box.open)return;catalog=r.rows;text.disabled=false;text.focus();read();}).catch(e=>{note.textContent=e.message;});
}
