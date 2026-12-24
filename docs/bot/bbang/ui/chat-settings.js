import {$,dialog,esc,notify} from './common.js';
import {chatPrefs,loadChatPrefs,switches} from './chat-ease.js';

function editor(key,prefs){
 if(key==='highlight')return '<div class="chatEditor"><label>강조할 단어 <input name="words" type="text" placeholder="신청곡, 질문" value="'+esc(prefs.words.join(', '))+'"></label>'+
  '<select name="color" aria-label="강조 색">'+['노랑','민트','분홍','하늘'].map((name,i)=>{
   const color=['yellow','mint','pink','blue'][i];
   return '<option value="'+color+'" '+(prefs.color===color?'selected':'')+'>'+name+'</option>';
  }).join('')+'</select><small>쉼표로 나눠서 20개까지 적어요. 한 단어는 40자까지예요.</small></div>';
 if(key==='shortcuts')return '<div class="chatEditor"><label>자주 보내는 글<textarea name="quick" rows="4" placeholder="어서 오세요!">'+esc(prefs.quick.join('\n'))+'</textarea></label>'+
  '<small>한 줄에 하나씩 20개까지 적어요. 한 줄은 200자까지예요.<br>방송 중에 문구를 누르면 바로 보내요.</small></div>';
 if(key==='notes')return '<small>청취자 화면에 적어 둔 메모가 입장 글 밑에 나만 보여요.</small>';
 return '';
}

// 2026-12-22 시안 B: 채팅 칸의 ‘리액션’ 탭을 뺐어요(지원 님 "리액션 빼고"). 후원 리액션 관리가 켜져 있으면 이 창 맨 위에서 열어요.
//  ‘읽은 위치 표시’는 채팅 줄에서 뺐어요(지원 님 "읽음은 필요 없어") — 스위치도 숨겨요(값은 그대로 둬요).
const HIDDEN=new Set(['position']);
export function chatSettings(account,changed=()=>{},focus='',reactions=null){
 if(!Number.isSafeInteger(account))return notify('스푼 계정을 먼저 연결해 주세요.');
 const old=loadChatPrefs(account);
 const box=dialog('채팅 보기 설정',(reactions?'<button type="button" class="soft chatReactions" data-reactions>후원 리액션 보기 · 대기 '+reactions.count+'</button>':'')+
  '<form>'+switches.filter(([key])=>!HIDDEN.has(key)).map(([key,title])=>
  '<div class="chatPref"><label class="switch">'+title+'<input name="'+key+'" type="checkbox" '+(old[key]?'checked':'')+'></label>'+editor(key,old)+'</div>').join('')+
  '<div class="buttons row"><button type="submit" class="primary">저장</button></div></form>','chatSettings');
 const form=$('form',box),fields=form.elements;
 const link=box.querySelector('[data-reactions]');if(link)link.onclick=()=>{box.close();reactions.open();};
 if(focus)fields[focus]?.focus();
 form.onsubmit=e=>{
  e.preventDefault();
  const value=Object.fromEntries(switches.map(([key])=>[key,HIDDEN.has(key)?old[key]:fields[key].checked]));
  value.quick=fields.quick.value.split('\n');value.words=fields.words.value.split(',');
  value.color=fields.color.value;
  for(const [key,max] of [['quick',200],['words',40]]){
   const values=value[key].map(t=>t.trim()).filter(Boolean);
   if(values.length>20||values.some(t=>t.length>max)){
    fields[key].focus();return notify('20개까지 넣을 수 있어요. 하나에 '+max+'자까지 적어 주세요.');
   }
  }
  const prefs=chatPrefs(value);
  try{localStorage.setItem('jun.bbang.chat.'+account,JSON.stringify(prefs));}
  catch{return notify('채팅 설정을 저장하지 못했어요. 다시 해 주세요.');}
  box.close();changed(prefs);
 };
 return box;
}
