// 먼치킨 설정에만 있는 줄(2026-12-23): 봇 계정 닉네임 · 자동 백업 보관 규칙 · 화면 크기와 글자 크기. bbang/screens/settings.js 가 칸을 그린 뒤 불러요.
//  저장하는 곳은 옛 봇 화면과 같아서, 전에 정해 둔 값이 그대로 보여요.
import {$,esc,notify} from '/bot/v/476f00c527e3/bbang/ui/common.js';
import {api} from '/bot/v/476f00c527e3/bbang/api.js';
import {quickKeys,quickLabel} from './keys.js';
import {voiceSettings} from './voice.js';
import {node,put} from './parts.js';

// 한 번에 한 가지만 저장하고, 안 되면 까닭을 말해요.
const saving=async(b,task)=>{if(b.disabled)return;b.disabled=true;try{await task();}catch(e){notify(e.message);}finally{b.disabled=false;}};
const block=(title,html)=>node(`<section class="sBlock mkMore"><h3>${title}</h3>${html}</section>`);

async function names(body){
  const box=block('봇 계정 닉네임',`<p>스푼에서 봇 계정의 이름을 바꿨다면 여기도 같이 바꿔 주세요. 봇이 자기 자신을 청취자로 세지 않아요.</p>
    <div class="mkMoreLine"><input class="field" id="mkBotNames" maxlength="520" autocomplete="off" aria-label="봇 계정 닉네임" placeholder="예) 먼치킨" disabled><button class="soft" id="mkBotNamesSave" disabled>저장</button><button class="plain" id="mkBotNamesReset" disabled>기본 이름으로</button></div><small role="status">불러오는 중이에요…</small>`);
  body.append(box);
  const input=$('input',box),note=$('small',box);
  const show=r=>{
    input.value=(r.botNames||[]).join(', ');
    put(note,r.botNamesIgnored?.length?r.botNamesIgnored.join(', ')+'은(는) DJ 닉네임과 같아서 봇 이름으로 쓰지 않아요.':'여러 개면 쉼표로 나눠 적어요. 5개까지 돼요.');
    for(const e of box.querySelectorAll('input,button'))e.disabled=false;
  };
  const send=async list=>{show(await api('/api/open-room/bot-names',{names:list}));notify('저장했어요. 바로 써요.');};
  $('#mkBotNamesSave',box).onclick=e=>void saving(e.currentTarget,()=>{
    const list=[...new Set(input.value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean))];
    if(!list.length)throw Error('봇 계정 닉네임을 적어 주세요.');
    if(list.length>5)throw Error('봇 계정 닉네임은 5개까지 적을 수 있어요.');
    if(list.some(x=>x.length>100))throw Error('닉네임은 한 개에 100자까지 적을 수 있어요.');
    return send(list);
  });
  $('#mkBotNamesReset',box).onclick=e=>void saving(e.currentTarget,()=>send([]));
  try{show(await api('/api/open-room'));}catch(e){put(note,e.message);}
}

async function keep(body){
  const box=block('자동 백업 보관',`<p>방송이 끝날 때 만든 백업을 얼마나 둘지 정해요.<br>둘 다 넘은 것만 지우고, 직접 만든 백업은 지우지 않아요.</p>
    <div class="mkMoreLine"><label>최근<input class="field" type="number" id="mkKeep" min="3" max="100" step="1" disabled>개</label><label>그리고<input class="field" type="number" id="mkDays" min="1" max="365" step="1" disabled>일 안의 것</label><button class="soft" id="mkKeepSave" disabled>저장</button></div><small role="status">불러오는 중이에요…</small>`);
  body.append(box);
  const count=$('#mkKeep',box),days=$('#mkDays',box),note=$('small',box);
  const show=p=>{count.value=p.keep;days.value=p.days;put(note,`최근 ${p.keep}개와 ${p.days}일 안의 자동 백업은 꼭 남아 있어요.`);};
  $('#mkKeepSave',box).onclick=e=>void saving(e.currentTarget,async()=>{
    const k=Number(count.value),d=Number(days.value);
    if(!Number.isInteger(k)||k<3||k>100)throw Error('개수는 3개부터 100개까지 적을 수 있어요.');
    if(!Number.isInteger(d)||d<1||d>365)throw Error('기간은 1일부터 365일까지 적을 수 있어요.');
    show(await api('/api/bot/backups/policy',{keep:k,days:d}));notify('자동 백업 보관을 저장했어요.');
  });
  try{show((await api('/api/bot/backups')).policy);for(const e of box.querySelectorAll('input,button'))e.disabled=false;}catch(e){put(note,e.message);}
}

function size(body){
  const at=window.munchkinSize;if(!at)return;
  const pick=(id,name,text,rows)=>`<div class="sRow between"><div><b>${name}</b><small>${text}</small></div><div class="sSegment mkPick" role="group" aria-label="${name}" id="${id}">${rows.map(([v,t])=>`<button type="button" value="${v}">${esc(t)}</button>`).join('')}</div></div>`;
  const box=node('<div class="mkMore mkSize">'+(at.canZoom?pick('mkZoom','화면 크기','글자와 단추를 모두 크게 보여요.',at.zooms):'')+pick('mkChatSize','채팅 글자 크기','방송 중 화면의 채팅만 크게 보여요.',at.chats)+'</div>');
  $('h2',body).after(box);
  const paint=()=>{for(const [id,v] of [['#mkZoom',at.zoom()],['#mkChatSize',at.chat()]])for(const b of box.querySelectorAll(id+' button'))b.setAttribute('aria-pressed',String(b.value===v));};
  box.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(!(b.parentElement.id==='mkZoom'?at.setZoom(b.value):at.setChat(b.value)))notify('화면 크기를 저장하지 못했어요. 다시 골라 주세요.');
    paint();
  };
  paint();
}

// 고정 단축키 줄에 적힌 F1~F8 대신 지금 키와 바꾸는 단추
function keyboard(body){
  const line=[...body.querySelectorAll('.sRow')].find(x=>$('b',x)?.textContent==='바로 버튼 판');if(!line)return;
  const b=node('<button type="button" class="plain" id="mkQuickKeys">바꾸기</button>'),small=node('<small></small>');
  const paint=()=>put(small,Array.from({length:8},(_,i)=>quickLabel(i)).join(' · '));
  $('kbd',line).replaceWith(b);$('b',line).after(small);b.onclick=()=>quickKeys(paint);paint();
}

/** 설정 칸을 그린 바로 뒤에. index 는 bbang/screens/find.js sections 의 차례예요. */
export function more(index,body){
  const draw={0:names,2:b=>{keyboard(b);void voiceSettings(b);},4:keep,6:size}[index];
  if(draw)void draw(body);
}
