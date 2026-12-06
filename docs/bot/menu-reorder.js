export function bindMenuReorder(root,{collect,move}){
 let source=null;
 const clear=()=>{root.querySelectorAll('.drag-before,.drag-after,.dragging').forEach(e=>e.classList.remove('drag-before','drag-after','dragging'));};
 root.querySelectorAll('[data-menu-drag]').forEach(handle=>{
  handle.ondragstart=event=>{collect();source=Number(handle.dataset.menuDrag);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(source));handle.closest('tr').classList.add('dragging');};
  handle.ondragend=()=>{source=null;clear();};
  handle.onkeydown=event=>{if(!event.altKey||!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const from=Number(handle.dataset.menuDrag),to=from+(event.key==='ArrowUp'?-1:1);if(to<0||to>=root.querySelectorAll('[data-menu-row]').length)return;collect();move(from,to);root.querySelector(`[data-menu-drag="${to}"]`)?.focus();};
 });
 root.ondragover=event=>{const row=event.target.closest('[data-menu-row]');if(source===null||!row)return;event.preventDefault();event.dataTransfer.dropEffect='move';root.querySelectorAll('.drag-before,.drag-after').forEach(e=>e.classList.remove('drag-before','drag-after'));const rect=row.getBoundingClientRect();row.classList.add(event.clientY<rect.top+rect.height/2?'drag-before':'drag-after');const wrap=root.querySelector('.table-wrap'),box=wrap.getBoundingClientRect();if(event.clientY<box.top+45)wrap.scrollTop-=18;else if(event.clientY>box.bottom-45)wrap.scrollTop+=18;};
 root.ondrop=event=>{const row=event.target.closest('[data-menu-row]');if(source===null||!row)return;event.preventDefault();const rect=row.getBoundingClientRect();let to=Number(row.dataset.menuRow)+(event.clientY>=rect.top+rect.height/2?1:0);const from=source;if(to>from)to--;source=null;clear();if(to!==from){collect();move(from,to);}};
}
