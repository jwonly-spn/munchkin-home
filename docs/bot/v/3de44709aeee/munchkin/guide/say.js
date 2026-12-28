// 봇이 할 말을 적는 칸과 저장 규칙(2026-12-23). 무무의 say-box.js · first-live.js 와 같은 규칙이에요.
//  봇과 모바일이 같이 써서 이 폴더 밖의 파일은 불러오지 않아요. {nickname} 같은 기호는 [청취자 이름] 이름표로 보여요.
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TOKENS={nickname:'청취자 이름',count:'개수'};
const SAME={user:'nickname','유저':'nickname','이름':'nickname','닉네임':'nickname',amount:'count','수량':'count','스푼':'count'};
const PART=/(\{[^{}\s]{1,20}\})/;
export const canonical=text=>String(text??'').split(PART).map(p=>{const k=PART.test(p)&&p.slice(1,-1);return k&&SAME[k]?'{'+SAME[k]+'}':p;}).join('');
const flat=text=>canonical(text).replace(/\s+/g,' ').trim();
const EXAMPLE={nickname:'하늬',count:50};
/** 미리보기 글: 이름표 자리에 지어낸 이름과 개수를 넣어요 */
export const sayText=(text,values=EXAMPLE)=>canonical(text).split(PART).map(p=>PART.test(p)?String(values[p.slice(1,-1)]??TOKENS[p.slice(1,-1)]??p.slice(1,-1)):p).join('');

// 봇이 할 말 세 가지. base: 추천 설정이 넣어 두는 기본 글(src/bot/recommended-setup.mjs) · ideas: 말투 세 가지(src/bot/welcome.mjs). 시험이 두 곳과 견줘요.
export const SAY={
  join:{title:'청취자가 들어오면 <br>뭐라고 할까요?',groups:['autoSettings'],tokens:['nickname'],event:'님이 들어왔어요',base:'{nickname}님 어서 오세요!\n편하게 듣다 가세요 😊',
    ideas:['{nickname}님, 어서 와요! 편하게 쉬다 가요.','{nickname}님, 반가워요.','{nickname}님 왔다! 어서 와요!']},
  like:{title:'좋아요를 누르면 <br>뭐라고 할까요?',groups:['thankSettings','autoSettings'],tokens:['nickname'],event:'님이 좋아요를 눌렀어요',base:'{nickname}님 좋아요 고마워요',
    ideas:['{nickname}님, 좋아요 눌러 줘서 고마워요!','{nickname}님, 좋아요 감사합니다.','{nickname}님, 좋아요 꾹! 신나요!']},
  gift:{title:'후원을 받으면 <br>뭐라고 할까요?',groups:['thankSettings','autoSettings'],tokens:['nickname','count'],event:'님이 후원했어요',base:'와, {nickname}님 {count}스푼! 🎉\n오늘 방송 성공이에요',
    ideas:['{nickname}님, {count}스푼 고마워요. 덕분에 힘이 나요!','{nickname}님, {count}스푼 감사합니다.','와! {nickname}님, {count}스푼이라니! 정말 고마워요!']}
};
const basic=r=>r&&!r.tag&&!r.planLevel&&!Object.keys(r).some(k=>k.startsWith('gift')&&r[k]);
const rowText=r=>String(r?.text??r?.response??'').trim();
const rowsOf=(kind,settings)=>{for(const g of SAY[kind].groups){const list=settings?.[g]?.[kind];if(list!==undefined)return list||[];}return [];};
/** 지금 저장된 말. text: 직접 적은 글('' 이면 기본 글) · any: 줄이 하나라도 있는지 · on: 지금 나가는지 */
export function readSaved(kind,{settings}){
  const rows=rowsOf(kind,settings),has=r=>basic(r)&&rowText(r),row=rows.find(r=>has(r)&&r.enabled!==false)||rows.find(has);
  const text=row?canonical(rowText(row)):'';
  return {text:flat(text)===flat(SAY[kind].base)?'':text,any:rows.some(r=>rowText(r)||r?.audioData),on:!!row&&row.enabled!==false};
}
/** 고친 말 한 줄만 바꾼 설정 묶음. 다른 줄과 다른 칸은 그대로예요. */
export function withSaved(kind,{settings,defaults},text){
  const group=SAY[kind].groups[0],config={...defaults?.[group],...settings?.[group]},rows=[...rowsOf(kind,settings)];
  const pick=[r=>rowText(r)&&r.enabled!==false,r=>rowText(r),r=>r.enabled!==false,()=>true].find(f=>rows.some(r=>basic(r)&&f(r)));
  const at=pick?rows.findIndex(r=>basic(r)&&pick(r)):-1;
  if(at<0)rows.unshift({text,enabled:true,delay:0});else{const {response,...row}=rows[at];rows[at]={...row,text,enabled:true};}
  return {[group]:{...config,[kind]:rows}};
}

const chip=key=>`<span class="mgTag" contenteditable="false" data-token="${esc(key)}">${esc(TOKENS[key]||key)}</span>`;
const sayHtml=text=>canonical(text).split(PART).map(p=>PART.test(p)?chip(p.slice(1,-1)):esc(p).replace(/\n/g,'<br>')).join('');
const read=node=>[...node.childNodes].map(n=>n.nodeType===3?n.nodeValue:n.dataset?.token?'{'+n.dataset.token+'}':n.nodeName==='BR'?'\n':(n.nodeName==='DIV'?'\n':'')+read(n)).join('');
const readSay=node=>read(node).replace(/ /g,' ').replace(/ +/g,' ').replace(/^\n+/,'');

export function sayBox(host,{value='',placeholder='',label='',tokens=['nickname'],max=200,onchange=()=>{},onenter=()=>{}}){
  host.innerHTML=`<div class="mgSay" role="textbox" contenteditable="true" aria-label="${esc(label)}" enterkeyhint="done" data-hint="${esc(sayText(placeholder))}">${sayHtml(value)}</div>
    <div class="mgTags">${tokens.map(k=>`<button type="button" data-token="${k}">+ ${esc(TOKENS[k])}</button>`).join('')}</div>`;
  const box=host.firstElementChild;
  let last=canonical(value),caret=null;
  const keep=()=>{const s=getSelection();if(s.rangeCount&&box.contains(s.getRangeAt(0).startContainer))caret=s.getRangeAt(0).cloneRange();};
  function end(){const r=document.createRange();r.selectNodeContents(box);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);caret=r.cloneRange();}
  function set(text){last=canonical(text);box.innerHTML=sayHtml(text);box.classList.toggle('mgEmpty',!last.trim());if(document.activeElement===box)end();}
  const changed=()=>{
    const text=readSay(box);
    if(text.length>max)return set(last);
    last=text;box.classList.toggle('mgEmpty',!text.trim());keep();onchange(text.trim());
  };
  function put(node){
    box.focus({preventScroll:true});
    if(caret&&box.contains(caret.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(caret);}else end();
    const s=getSelection(),r=s.getRangeAt(0);r.deleteContents();r.insertNode(node);r.setStartAfter(node);r.collapse(true);
    s.removeAllRanges();s.addRange(r);changed();
  }
  box.classList.toggle('mgEmpty',!last.trim());
  box.addEventListener('input',e=>{if(!e.isComposing)changed();});
  box.addEventListener('compositionend',changed);
  for(const type of ['keyup','mouseup','blur'])box.addEventListener(type,keep);
  box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();onenter();}});
  // 붙여 넣는 글은 모양을 빼고 글자만 받아요
  box.addEventListener('paste',e=>{e.preventDefault();put(document.createTextNode((e.clipboardData?.getData('text/plain')||'').replace(/\s+/g,' ')));});
  box.addEventListener('drop',e=>e.preventDefault());
  host.querySelector('.mgTags').addEventListener('click',e=>{
    const key=e.target.closest('[data-token]')?.dataset.token;if(!key)return;
    const t=document.createElement('template');t.innerHTML=chip(key);put(t.content.firstChild);
  });
  return {set(text){set(text);onchange(last.trim());}};
}
