// 화면 맨 아래의 "이 화면의 채팅 명령어": 접어 두고, 펼쳐 둔 것은 화면을 다시 그려도 그대로 둔다.
// !선택1~4(예전 선택 방식이 끝났다는 안내만 하는 명령)는 목록에 넣지 않는다.
export const helpRows=(rows,key)=>(Array.isArray(rows)?rows:[]).filter(r=>r&&r.page===(key==='activitySettings'?'activity':key)&&!/^!선택[1-4]$/.test(String(r.name||'')));
export function installCommandHelp({root,api,page}){
 let rows=[],serial=0,openOn=null;const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(typeof document!=='undefined'&&document.head&&!document.querySelector('link[data-st-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/966b41f715cb/settings.css';link.dataset.stCss='1';document.head.append(link);}
 // 화면이 자기 명령어 칸을 이미 보여 주면(data-own-commands) 같은 목록을 한 번 더 붙이지 않는다(2026-11-07).
 function render(){if(root.querySelector('#command-help-footer')||root.querySelector('[data-own-commands]'))return;const key=page(),selected=helpRows(rows,key);if(!selected.length)return;const footer=document.createElement('details');footer.className='panel st-pfold command-help';footer.id='command-help-footer';footer.open=openOn===key;footer.innerHTML='<summary>이 화면의 채팅 명령어 ('+selected.length+'개)</summary><p class="muted">저장된 설정대로예요. 방송 채팅에 치면 돼요.</p><div class="table-wrap"><table><thead><tr><th>명령어</th><th>하는 일 · 쓰는 방법</th></tr></thead><tbody>'+selected.map(r=>'<tr><td><code>'+escape(r.name)+'</code>'+(r.enabled?'':' (꺼짐)')+'</td><td>'+escape(r.preview)+'</td></tr>').join('')+'</tbody></table></div>';footer.addEventListener('toggle',()=>{if(footer.open)openOn=key;else if(openOn===key)openOn=null;});root.append(footer);}
 async function refresh(){const n=++serial;try{const data=await api('command-help');if(n!==serial)return;rows=data.rows;root.querySelector('#command-help-footer')?.remove();render();}catch{}}
 new MutationObserver(()=>render()).observe(root,{childList:true});window.addEventListener('jun-settings-saved',refresh);void refresh();return refresh;
}
