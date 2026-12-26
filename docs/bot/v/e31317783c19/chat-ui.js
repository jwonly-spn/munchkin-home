import {setupFocusedChat} from './focused-chat.js';
import {setupActivityToasts} from './activity-toasts.js';
import {programOf} from './studio-program.js';
// 같은 채팅 줄을 캐치마인드 그림판 옆 채팅 칸에도 나눠 준다(2026-10-09, 화면 메모리에만).
import {chatFeed} from './chat-feed.js';
// 읽기 쉬운 채팅 칸(2026-10-10): 사람마다 같은 이름 색·같은 사람 줄 묶기·새 채팅 수·알림 줄 묶기·글자 크기(chat-view.js, 모양은 chat-view.css)
import {nameColor,continuesGroup,countsAsUnread,unreadLabel,isNoise,noiseShown,collapseTarget,noticeSummary,mergeNotice,noticeLabel,chatBadges,readView,writeView,CHAT_VIEW_KEY,CHAT_SIZES,COLLAPSE_LOOKBACK} from './chat-view.js';
// 채팅 칸 모양(chat-view.css)은 다른 스타일 뒤에 붙인다(같은 이름의 예전 규칙을 덮는다).
function ensureChatCss(){try{if(typeof document==='undefined'||!document.head||document.querySelector('link[href="/bot/v/e31317783c19/chat-view.css"]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href='/bot/v/e31317783c19/chat-view.css';document.head.append(link);}catch{}}
// 송출 DJ 채팅 칸에 두는 줄 수(2026-11-17 Task 2b): 최근 500줄만 화면에(기록은 그대로)
export const CHAT_KEEP_ROWS = 500;
// 입력칸에 글만 넣고 초점을 준다(A6 [감사 인사] 단추가 쓴다). 보내지 않는다. 칸이 없으면 false.
// 쓰던 글이 있으면(2026-11-17 최종 검토) 덮어쓰지 않는다: 200자 안에 들어가면 한 칸 띄우고 뒤에 붙이고, 넘치면 그대로 두고 짧게 알린다(false).
export const DRAFT_KEPT_NOTE = "쓰던 글이 있어서 감사 인사를 넣지 않았어요.";
const CHAT_MAX = 200;
export function insertChatDraft(text) {
  const input = typeof document !== "undefined" ? document.getElementById("chatInput") : null;
  if (!input) return false;
  const add = String(text ?? "").trim(), typed = String(input.value ?? "").replace(/\s+$/, "");
  let next = add.slice(0, CHAT_MAX);
  if (typed.trim()) {
    next = `${typed} ${add}`;
    if (next.length > CHAT_MAX) {
      try { const note = document.getElementById("chatFeedback"); if (note) note.textContent = DRAFT_KEPT_NOTE; } catch {}
      try { input.focus(); } catch {}
      return false;
    }
  }
  input.value = next;
  try { input.dispatchEvent(new Event("input", { bubbles: true })); } catch {}
  try { input.focus(); } catch {}
  return true;
}
// popups(2026-11-17 A6 — popup-controller.js): 시청 화면 위 팝업 알림. 받은 소식을 넘기고, 팝업으로 받는 종류는 작은 알림을 띄우지 않는다(겹치지 않게).
export function setupChat({ api, getState, onProfile, popups = null }) {
  ensureChatCss();
  const activityToasts=setupActivityToasts({skip:kind=>popups?.covers?.(kind)===true});
  const $ = id => document.getElementById(id);
  const list = $("chatMessages"), input = $("chatInput"), send = $("chatSend"), status = $("chatStatus"), feedback = $("chatFeedback"), reconnect = $("chatReconnect"), jump = $("chatJump");
  const panel = list.closest?.(".chat-panel") || document.querySelector(".chat-panel");
  // 보기 설정(글자 크기·입장/좋아요 알림 줄·묶기): ··· 메뉴 맨 위. 이 PC에만 저장하고, 따로 띄운 채팅 창과 같이 바뀐다.
  const store = () => { try { return localStorage; } catch { return null; } };
  let view = readView(store());
  const viewBox = document.createElement("div"); viewBox.className = "chat-view-menu"; viewBox.setAttribute("role", "group"); viewBox.setAttribute("aria-label", "채팅 보기");
  const viewTitle = document.createElement("p"); viewTitle.className = "chat-view-title"; viewTitle.textContent = "DJ 채팅 글자 크기";
  const sizes = document.createElement("div"); sizes.className = "chat-size"; sizes.setAttribute("role", "group"); sizes.setAttribute("aria-label", "DJ 채팅 글자 크기");
  const sizeButtons = CHAT_SIZES.map(([key, label]) => { const b = document.createElement("button"); b.type = "button"; b.className = "small secondary"; b.dataset.size = key; b.textContent = label; b.addEventListener("click", () => setView({ ...view, size: key })); sizes.append(b); return b; });
  const toggles = [["enters", "입장 알림 보기"], ["likes", "좋아요 알림 보기"], ["collapse", "이어진 알림은 한 줄로 묶기"]].map(([key, text]) => {
    const label = document.createElement("label"); label.className = "chat-view-toggle"; const box = document.createElement("input"); box.type = "checkbox"; box.dataset.pref = key;
    box.addEventListener("change", () => setView({ ...view, [key]: box.checked })); const span = document.createElement("span"); span.textContent = text; label.append(box, span); return { key, box, label };
  });
  const viewNote = document.createElement("p"); viewNote.className = "chat-view-note"; viewNote.textContent = "후원·하트 지원·애청온도 알림은 늘 보여요.";
  viewBox.append(viewTitle, sizes, ...toggles.map(t => t.label), viewNote);
  $("chatMenu")?.prepend(viewBox);
  function paintView() {
    if (panel) {
      panel.dataset.chatSize = view.size;
      if (view.enters) delete panel.dataset.hideEnters; else panel.dataset.hideEnters = "1";
      if (view.likes) delete panel.dataset.hideLikes; else panel.dataset.hideLikes = "1";
    }
    for (const b of sizeButtons) b.setAttribute("aria-pressed", String(b.dataset.size === view.size));
    for (const t of toggles) t.box.checked = view[t.key];
  }
  function setView(next) { const follow = list.scrollHeight - list.scrollTop - list.clientHeight < 60, before = view; view = writeView(store(), next); paintView(); if (before.enters !== view.enters || before.likes !== view.likes) regroup(); if (follow) list.scrollTop = list.scrollHeight; }
  globalThis.addEventListener?.("storage", event => { if (event.key === CHAT_VIEW_KEY) { const before = view; view = readView(store()); paintView(); if (before.enters !== view.enters || before.likes !== view.likes) regroup(); } });
  paintView();
  // 송출 프로그램(따로 설치한 판): 봇 기록이 없어서 기록 지키기에 묻지 않고, 스푼 API 봇 채팅(jl 번호)도 섞지 않는다
  // (웹 채팅의 고유닉과 jl 번호를 한곳에 모으는 것은 스푼이 막은 "결합"이다).
  const separate = () => programOf(getState()) === "studio";
  // 지정 채팅: ☆로 고른 사람의 채팅만 따로 모은다(탭 + 채팅 아래 함께 보기). 채팅 글은 화면 메모리에만 둔다.
  // check: 기록을 지운 청취자가 목록에 남아 있으면(지우기 전 백업을 복원한 경우) 뺀다.
  const guard={check:tags=>api('/api/bot/f/guard/check',{method:'POST',body:JSON.stringify({tags})})};
  const focus=setupFocusedChat({list,getState,feedback,check:tags=>separate()?Promise.resolve({erased:[]}):guard.check(tags)});
  let people=new Map(),personQueue=Promise.resolve();
  function identity(message,epoch,liveId){
    const key=`${epoch}:${message.userId}`;
    if(!people.has(key)){
      const task=personQueue.then(()=>api('/api/chat-person',{method:'POST',body:JSON.stringify({epoch,liveId,userId:message.userId})}));
      personQueue=task.catch(()=>{});people.set(key,task);task.catch(()=>{people.delete(key);});
      while(people.size>300)people.delete(people.keys().next().value);
    }
    return people.get(key);
  }
  // 고유닉(프로필) 저절로 찾기(2026-10-09, 큰 방): 예전에는 새로 채팅한 사람·좋아요 누른 사람마다 바로 물어
  // 스푼 웹 연결이 프로필 조회로 꽉 차 채팅·후원 이벤트를 잃었다(5분에 969번). 이제는
  //  - 좋아요·후원 줄은 저절로 묻지 않는다(누르면 묻는다),
  //  - 채팅 줄은 1.2초에 한 사람씩, 가장 최근 줄부터, 기다리는 사람은 30명까지(넘으면 오래된 줄은 "클릭해서 확인"),
  //  - 지정 채팅으로 고른 이름의 줄은 먼저, 화면에서 이미 지워진 줄은 묻지 않는다,
  //  - 따로 띄운 채팅 창(chatOnly)은 저절로 묻지 않는다(같은 일을 두 번 하지 않게 — 누르면 묻는다).
  const AUTO_LOOKUP=!(typeof location!=='undefined'&&new URLSearchParams(location.search).has('chatOnly'));
  const LOOKUP_GAP_MS=1200,LOOKUP_WAITING=30;
  const waiting=new Map();let lookupTimer=null,lastLookupAt=0;
  function wantIdentity(message,epoch,liveId,row,priority){
    const key=`${epoch}:${message.userId}`;
    if(people.has(key))return people.get(key);
    let w=waiting.get(key);
    if(!w){w={key,message,epoch,liveId,rows:[],done:[]};}else waiting.delete(key);
    waiting.set(key,w); // 다시 넣어 가장 최근으로
    w.priority=w.priority||priority;w.rows.push(row);
    const promise=new Promise((resolve,reject)=>w.done.push({resolve,reject}));
    // 넘치면 가장 오래 기다린 줄부터 뺀다(지정 채팅 이름의 줄은 남긴다)
    while(waiting.size>LOOKUP_WAITING){const old=[...waiting.values()].find(x=>!x.priority)??waiting.values().next().value;waiting.delete(old.key);for(const d of old.done)d.reject(Error('대기 줄이 길어 건너뜀'));}
    pumpLookups();
    return promise;
  }
  function pumpLookups(){if(lookupTimer||!waiting.size)return;lookupTimer=setTimeout(runLookup,Math.max(0,lastLookupAt+LOOKUP_GAP_MS-Date.now()));}
  function runLookup(){
    lookupTimer=null;
    const all=[...waiting.values()].reverse(),pick=all.find(w=>w.priority&&w.rows.some(r=>r.isConnected))??all.find(w=>w.rows.some(r=>r.isConnected));
    for(const w of all)if(!w.rows.some(r=>r.isConnected)||snapshot?.epoch!==w.epoch){waiting.delete(w.key);for(const d of w.done)d.reject(Error('지워진 줄'));}
    if(pick&&waiting.has(pick.key)){waiting.delete(pick.key);lastLookupAt=Date.now();identity(pick.message,pick.epoch,pick.liveId).then(r=>{for(const d of pick.done)d.resolve(r);},e=>{for(const d of pick.done)d.reject(e);});}
    pumpLookups();
  }
  let snapshot = null, after = 0, polling = false, connecting = false, sending = false, retryAt = 0, contextId = null, linkDown = false;
  const labels = { idle: "방송을 시작하면 채팅이 연결돼요.", connecting: "채팅을 연결하고 있어요…", connected: "실시간 채팅 연결됨", disconnected: "채팅 연결을 다시 시도해요…" };
  const setDisabled = (node, value) => { if (node.disabled !== value) node.disabled = value; };
  function live() { return getState()?.broadcast?.state === "streaming"; }
  function ready() { return getState()?.broadcast?.state === "streaming" && getState()?.bridge?.transportReady; }
  function controls() {
    const valid = !linkDown && ready() && snapshot?.state === "connected" && snapshot.liveId === getState()?.broadcast?.liveId;
    setDisabled(send, !valid || sending || !input.value.trim() || input.value.length > 200);
    setDisabled(input, !live());
    setDisabled(reconnect, !ready() || connecting || sending);
    // 같은 글이면 다시 쓰지 않는다(묶음 9 — 채팅 확인 때마다 글자 칸·단추를 다시 써서 화면을 다시 그리던 것)
    const count = $("chatCount"), countText = `${input.value.length}/200`, sendText = sending ? "…" : "↑", sendLabel = sending ? "전송 중" : "전송";
    if (count.textContent !== countText) count.textContent = countText;
    if (send.textContent !== sendText) send.textContent = sendText;
    if (send.getAttribute("aria-label") !== sendLabel) send.setAttribute("aria-label", sendLabel);
  }
  // 줄 묶기·알림 줄 묶기에 쓰는 최근 줄 정보(화면 메모리에만). last: 마지막 줄, lastChat: 마지막 채팅 줄, noiseSince: 그 뒤에 붙은 알림 줄 종류,
  // recent: 최근 몇 줄(알림 줄을 더할 자리 찾기), unread: 위로 올려 읽는 동안 쌓인 새 채팅 수, managers: 방송 정보에서 본 매니저 번호.
  let last = null, lastChat = null, noiseSince = new Set(), recent = [], unread = 0, managers = new Set();
  // 그린 줄마다 그 줄 정보(종류·사람·시각·묶음 몇 번째) — 보기 설정을 바꾸면 묶음을 다시 맞춘다(아래 regroup). 화면 메모리에만.
  const rowInfo = new WeakMap();
  function forgetRows() { last = null; lastChat = null; noiseSince = new Set(); recent = []; unread = 0; jump.hidden = true; }
  // 입장·좋아요 알림 줄을 보이거나 숨기면(2026-10-11) 같은 사람 줄 묶기를 처음부터 다시 맞춘다: 이름 없는 이어진 줄이 다시 보인 남의 알림 줄 밑에
  // 매달리지 않게(그때는 이름을 다시 보인다), 숨긴 알림 줄 사이의 같은 사람 줄은 다시 잇는다. 넣을 때의 규칙(display)과 같다.
  function regroup() {
    let prev = null;
    for (const row of [...list.children]) {
      const info = rowInfo.get(row);
      if (!info) { prev = null; continue; }
      if (info.kind === "chat") {
        const cont = Boolean(prev && continuesGroup(prev, info));
        info.group = cont ? prev.group + 1 : 1; row.classList.toggle("chat-cont", cont); prev = info;
      } else if (!(isNoise(info.kind) && !noiseShown(view, info.kind))) prev = null;
    }
  }
  // 오래된 줄(맨 아래 RECENT_ROWS 줄 밖)은 화면 밖이면 그리지 않는다(chat-view.css .chat-old — content-visibility, 2026-10-11 2000줄 읽기 모드를 가볍게).
  // 맨 아래 줄들은 늘 그려 둔다 — 따라 내려가기·"새 채팅 n개"가 어림 높이로 흔들리지 않게. 뒤에서부터 아직 표시하지 않은 줄만 본다.
  const RECENT_ROWS = 80;
  function markOld() { for (let i = list.childElementCount - RECENT_ROWS - 1; i >= 0; i--) { const r = list.children[i]; if (!r || r.classList.contains("chat-old")) break; r.classList.add("chat-old"); } }
  const node = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
  function paintBadges(box, info) { box.replaceChildren(...chatBadges(info).map(b => { const e = node("span", "chat-badge", b.label); e.dataset.badge = b.key; return e; })); }
  // 좋아요·입장 묶음 줄: 두 사람 이상이면 한 사람씩 한 줄(2026-10-26 사용자 "외 1명 말고 한 줄씩 — 그 사람 이름도 봐야 되니까")
  function paintNotice(info) {
    const label = noticeLabel(info.sum); info.name.textContent = label.name;
    if (label.lines.length) {
      const box = node("span", "chat-notice-list");
      for (const l of label.lines) { const r = node("span", "chat-notice-person"); r.append(node("b", "", l.name)); if (l.text) r.append(node("span", "chat-notice-n", l.text)); box.append(r); }
      if (label.more) box.append(node("span", "chat-notice-more", `그 밖에 ${label.more.toLocaleString("ko-KR")}명`));
      info.text.replaceChildren(box);
      info.row.title = [label.name, ...label.lines.map(l => l.text ? `${l.name} ${l.text}` : l.name)].join("\n");
    } else { info.text.textContent = label.text; info.row.title = `${label.name} · ${label.text}`; }
  }
  function display(next) {
    focus.sync(); focus.reset(next.liveId);
    activityToasts.update(next);
    try { popups?.feed?.(next); } catch {}
    // 지정 채팅은 같은 방송이면 비우지 않는다(같은 줄은 연결+순번 키로 한 번만 들어간다).
    if (snapshot?.epoch !== next.epoch) {
      list.replaceChildren(); people.clear(); after = 0; jump.hidden = true; chatFeed.clear(); forgetRows();
    }
    const epochChanged = snapshot?.epoch !== next.epoch;
    snapshot = next; if (epochChanged) focus.redraw();
    if (Array.isArray(next.managerIds)) managers = new Set(next.managerIds);
    const statusText = next.error || labels[next.state] || labels.idle;
    if (status.textContent !== statusText) status.textContent = statusText;
    if (status.dataset.state !== next.state) status.dataset.state = next.state;
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    let added = 0, fresh = 0, changed = false;
    for (const message of next.messages ?? []) {
      if (message.seq <= after) continue;
      after = message.seq;
      // 줄 하나가 이상해도(모르는 모양) 그 줄만 건너뛰고 나머지는 그린다(2026-10-11 — 예전에는 목록 전체가 멈췄다)
      try {
      const kind = message.activity ? String(message.kind || "activity") : "chat", at = Number(message.receivedAt);
      const mine = message.userId === getState()?.bridge?.account?.id;
      const epoch=next.epoch,liveId=next.liveId;
      // 캐치마인드 그림판 옆 채팅 칸에도(입장 줄은 빼고 — 그림 그리는 동안 채팅이 밀리지 않게)
      if (kind !== "enter") chatFeed.push({key:`${epoch}:${message.seq}`,nickname:message.nickname,text:message.text,mine,activity:Boolean(message.activity),at:message.receivedAt});
      // 좋아요·입장 알림: 최근 몇 줄 안에 같은 알림 줄이 있으면 새 줄을 만들지 않고 그 줄에 더한다("밤톨 외 5명 · 좋아요 12개")
      if (isNoise(kind) && view.collapse) {
        const i = collapseTarget(recent, { kind, at });
        if (i >= 0) { mergeNotice(recent[i].sum, { ...message, at }); paintNotice(recent[i]); changed = true; continue; }
      }
      const row = document.createElement("div"); row.className = "chat-message"; row.dataset.kind = kind;
      if (message.activity) row.classList.add("chat-activity");
      if (mine) row.classList.add("mine");
      const info = { kind, userId: message.userId, activity: Boolean(message.activity), mine, at, group: 1, row }; rowInfo.set(row, info);
      // 애청온도 알림: 따뜻한 색의 한 줄("🌡️ 밤톨님의 애청온도가 올랐어요 · 36.5° → 37.0°"). 알림 줄 끄기와 관계없이 늘 보인다.
      if (kind === "temperature") {
        row.classList.add("chat-temperature"); row.setAttribute("role", "note");
        const text = node("p", "");
        const who = typeof message.nickname === "string" && message.nickname.trim() ? message.nickname.trim() : "";
        if (who) text.append(node("strong", "", who), `님의 ${message.text}`); else text.append(message.text);
        row.append(node("span", "chat-icon", "🌡️"), text); list.append(row);
        last = info; lastChat = null; noiseSince = new Set(); recent.push(info); if (recent.length > COLLAPSE_LOOKBACK) recent.shift();
        added++; if (countsAsUnread(info)) fresh++;
        continue;
      }
      if (isNoise(kind) || kind === "follow") row.classList.add("chat-notice");
      if (kind === "spoon" || kind === "paid-heart") row.classList.add("chat-gift");
      // 사람마다 같은 이름 색(스푼 번호로 정한다). DJ 본인 줄은 강조색.
      if (kind === "chat" && !mine) row.dataset.cn = String(nameColor(message.userId));
      // 같은 사람이 잇달아 쓴 줄은 이름을 다시 쓰지 않는다(사이의 알림 줄이 모두 숨겨져 있으면 이어 본다)
      if (kind === "chat") {
        const prev = last?.kind === "chat" ? last : lastChat && noiseSince.size && [...noiseSince].every(k => !noiseShown(view, k)) ? lastChat : null;
        if (prev && prev.row.isConnected && continuesGroup(prev, info)) { info.group = prev.group + 1; row.classList.add("chat-cont"); }
        lastChat = info; noiseSince = new Set();
      } else if (isNoise(kind)) noiseSince.add(kind);
      else { lastChat = null; noiseSince = new Set(); }
      const order=focus.nextOrder(),line=tagValue=>({key:`${epoch}:${message.seq}`,order,tag:tagValue,nickname:message.nickname,text:message.text,at:message.receivedAt,open:()=>openProfile(),canOpen:()=>snapshot?.epoch===epoch});
      const personButton=document.createElement('button');personButton.type='button';personButton.className='chat-person';personButton.setAttribute('aria-label',`${message.nickname} 프로필 보기`);
      const picture=document.createElement('span');picture.className='chat-avatar';picture.textContent=message.nickname.slice(0,1)||'♪';
      const names=document.createElement('span');names.className='chat-person-names';
      const name=document.createElement('strong');name.textContent=message.nickname;
      const badges=node('span','chat-badges');if(kind==='chat')paintBadges(badges,{mine,manager:managers.has(message.userId),vipGrade:message.vipGrade,planLevel:message.planLevel});
      // DJ 본인 줄은 고유닉을 저절로 묻지 않는다(누르면 묻는다). 아직 모르는 동안의 안내 글은 줄에 마우스를 올렸을 때만 보인다(data-pending, chat-view.css).
      const auto=AUTO_LOOKUP&&!message.activity&&!mine;
      const tag=document.createElement('small');tag.textContent=auto?'고유닉 확인 중':message.activity?'':'클릭해서 프로필 확인';if(!message.activity)tag.dataset.pending='1';names.append(name,badges,tag);personButton.append(picture,names);
      const text=document.createElement('p');text.textContent=message.text;
      if (isNoise(kind) || kind === "follow" || kind === "spoon" || kind === "paid-heart") row.append(node("span", "chat-icon", { like: "♡", enter: "→", follow: "＋", spoon: "✦", "paid-heart": "♥" }[kind]));
      row.append(personButton,text);list.append(row);added++;if(countsAsUnread(info))fresh++;
      if (isNoise(kind)) { info.summary = true; info.startAt = at; info.sum = noticeSummary({ ...message, at }); info.name = name; info.text = text; paintNotice(info); }
      last = info; recent.push(info); if (recent.length > COLLAPSE_LOOKBACK) recent.shift();
      let filled=false;
      const fill=result=>{
        if(filled||!row.isConnected||snapshot?.epoch!==epoch)return;filled=true;
        tag.textContent=result.person.tag?`@${result.person.tag}`:'고유닉 미확인';tag.title=tag.textContent;if(result.person.tag)delete tag.dataset.pending;
        if(kind==='chat')paintBadges(badges,{mine,manager:result.isManager===true||managers.has(message.userId),vipGrade:result.person.vipGrade??message.vipGrade,planLevel:result.person.planLevel??message.planLevel});
        if(!message.activity&&result.person.tag){focus.add(line(result.person.tag));if(!row.classList.contains('mine'))focus.decorate(row,{tag:result.person.tag,nickname:message.nickname});}
        if(result.person.profileUrl?.startsWith('https://')){
          const img=document.createElement('img');img.src=result.person.profileUrl;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove());picture.append(img);
        }
      };
      if(auto)wantIdentity(message,epoch,liveId,row,Boolean(focus.isMarkedName?.(message.nickname))).then(fill).catch(()=>{if(row.isConnected&&!filled)tag.textContent='클릭해서 프로필 확인';});
      // 프로필 열기. 지정 채팅 칸의 이름에서도 부르고, 그때는 안 되는 까닭을 그 칸에 보여 준다.
      const openProfile=async()=>{
        if(snapshot?.epoch!==epoch)throw Error('채팅이 다시 연결돼서 이 줄의 프로필은 열 수 없어요.');
        if(!ready())throw Error('방송 중에만 프로필을 볼 수 있어요.');
        if(personButton.disabled)return;
        personButton.disabled=true;
        try{people.delete(`${epoch}:${message.userId}`);const result=await identity(message,epoch,liveId);fill(result);if(snapshot?.epoch===epoch)await onProfile(result.person,result);}
        finally{personButton.disabled=false;}
      };
      personButton.addEventListener('click',async()=>{
        if(snapshot?.epoch!==epoch||!ready())return;
        try{await openProfile();}catch(error){feedback.textContent=`프로필 조회 실패: ${error.message}`;}
      });
      } catch {}
    }
    // 줄이 많으면 오래된 줄을 한꺼번에 지우고 스크롤은 한 번만 맞춘다(2026-10-09: 예전에는 줄마다 높이를 재서 큰 방이면 화면이 수 초씩 멈췄다).
    // 화면에는 최근 CHAT_KEEP_ROWS(500)줄만 둔다(2026-11-17 Task 2b 가볍게 — 예전에는 위로 올려 읽는 동안 2000줄까지 두었다). 기록(엔진의 채팅 기록)은 그대로.
    // 위로 올려 읽는 중이면 지운 만큼 스크롤을 맞춰 읽던 줄이 그 자리에 남는다.
    const keep = CHAT_KEEP_ROWS, extra = list.childElementCount - keep;
    if (extra > 0) {
      const before = atBottom ? 0 : list.scrollHeight;
      for (let i = 0; i < extra; i++) list.firstElementChild.remove();
      // 맨 위에 남은 줄이 묶음의 이어진 줄이면 이름을 다시 보인다
      const top = list.firstElementChild; if (top) { top.classList.remove("chat-cont"); const i = rowInfo.get(top); if (i) i.group = 1; }
      if (!atBottom) list.scrollTop = Math.max(0, list.scrollTop - (before - list.scrollHeight));
    }
    if (added) markOld();
    // 맨 아래를 보고 있으면 따라 내려가고, 위로 올려 읽는 중이면 멈춘 채 "새 채팅 n개 ↓"(알림 줄은 세지 않는다)
    if ((added || changed) && atBottom) list.scrollTop = list.scrollHeight;
    else if (fresh) { unread += fresh; jump.textContent = unreadLabel(unread); jump.hidden = false; }
    $("chatEmpty").hidden = list.childElementCount > 0;
    controls();
  }
  async function connect(force = false) {
    if (!ready() || connecting) return;
    connecting = true; retryAt = Date.now() + 5000; controls();
    try { display(await api("/api/chat/connect", { method: "POST", body: JSON.stringify({ force }) })); }
    catch (error) { status.textContent = `채팅 연결 실패: ${error.message}`; }
    finally { connecting = false; retryAt = Date.now() + 5000; controls(); }
  }
  async function poll() {
    if (polling) return;
    polling = true;
    try {
      const currentId = getState()?.broadcast?.liveId ?? null;
      if (contextId !== currentId) { contextId = currentId; input.value = ""; feedback.textContent = ""; snapshot = null; after = 0; list.replaceChildren(); chatFeed.clear(); forgetRows(); if (currentId === null) focus.end(); }
      const next = await api(`/api/chat?after=${after}&activityAfter=${activityToasts.after}&epoch=${encodeURIComponent(snapshot?.epoch ?? "")}`);
      linkDown = false; display(next);
      if (ready() && !["connecting", "connected"].includes(snapshot.state) && Date.now() >= retryAt) void connect();
    } catch {
      // 한 번 못 받아도(프로그램이 바쁨·다시 켜지는 중) 지금 줄과 연결 번호(epoch)는 그대로 두고 다음에 이어 받는다(2026-10-11 — 예전에는 목록을 모두 지우고
      // 처음부터 다시 그렸다). 프로그램이 다시 켜져 연결 번호가 바뀌었으면 다음에 받은 것이 알려 주어 그때 새로 그린다. 그동안 보내기는 막아 둔다.
      linkDown = true; status.textContent = "프로그램과 채팅 연결을 확인하고 있어요…"; controls();
    } finally { polling = false; }
  }
  async function submit(quickText = null) {
    const quick = typeof quickText === 'string';
    controls();
    if (sending || linkDown || !ready() || snapshot?.state !== 'connected' || snapshot.liveId !== getState()?.broadcast?.liveId) {
      if (quick) feedback.textContent = sending ? '메시지를 전송 중이에요.' : '채팅이 연결된 뒤 퀵메시지를 보내 주세요.';
      return false;
    }
    const draft = quick ? quickText : input.value;
    if (!draft.trim() || draft.length > 200) return false;
    const epoch = snapshot.epoch, liveId = snapshot.liveId;
    sending = true; feedback.textContent = ""; controls();
    try {
      await api("/api/chat/send", { method: "POST", body: JSON.stringify({ message: draft, epoch, liveId, clientId: crypto.randomUUID() }) });
      if (!quick && getState()?.broadcast?.liveId === liveId && input.value === draft) input.value = "";
      feedback.textContent = "보냈어요.";
      return true;
    } catch (error) {
      if (quick && getState()?.broadcast?.liveId === liveId && !input.value) { input.value = draft; input.dispatchEvent(new Event('input')); }
      feedback.textContent = `전송 확인 실패: ${error.message} ${quick?'저장 문구와 작성 중인 입력은 유지돼요.':'입력은 유지돼요.'} 다시 보내기 전에 채팅창을 확인해 주세요.`;
      return false;
    }
    finally { sending = false; controls(); input.focus(); }
  }
  const recoverButton=$('recoverConnection'),loginButton=$('openBroadcastLogin'),recoveryStatus=$('connectionRecoveryStatus');
  loginButton?.addEventListener('click',async()=>{try{if(window.studioWindow?.openLogin)await window.studioWindow.openLogin();else recoveryStatus.textContent='먼치킨 프로그램에서 송출 계정 로그인을 열어 주세요.';}catch{recoveryStatus.textContent='로그인 창을 열지 못했어요. 다시 시도해 주세요.';}});
  recoverButton?.addEventListener('click',async()=>{
    recoverButton.disabled=true;
    try{
      if(ready()){await connect(true);recoveryStatus.textContent=snapshot?.state==='connected'?'채팅이 연결됐어요.':'채팅 연결을 확인하고 있어요.';}
      else if(window.studioWindow?.recoverConnection){const r=await window.studioWindow.recoverConnection();recoveryStatus.textContent=r.ok?'송출 계정 연결을 다시 잇는 중 · 이어지면 채팅도 저절로 다시 붙어요.':r.reason==='login-required'?'송출 계정 로그인 창에서 로그인을 확인해 주세요.':r.reason==='cooldown'||r.reason==='busy'?'연결 처리 중이에요. 잠시 후 다시 확인해 주세요.':r.reason==='livecall'?'라콜 방송 중에는 스푼 화면을 다시 불러오지 않아요(방송이 끊겨요).':'네트워크를 확인하거나 송출 계정 로그인을 열어 주세요.';}
      else recoveryStatus.textContent='먼치킨 LIVE에서 "연결 다시 잇기"를 눌러 주세요.';
    }catch{recoveryStatus.textContent='연결을 다시 잇지 못했어요. 송출 계정 로그인을 확인해 주세요.';}
    finally{recoverButton.disabled=false;}
  });
  send.addEventListener("click", () => void submit());
  reconnect.addEventListener("click", () => connect(true));
  input.addEventListener("input", controls);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); void submit(); }
  });
  jump.addEventListener("click", () => { list.scrollTop = list.scrollHeight; jump.hidden = true; unread = 0; });
  list.addEventListener("scroll", () => { if (list.scrollHeight - list.scrollTop - list.clientHeight < 60) { jump.hidden = true; unread = 0; } });
  // 스푼 API 봇으로 받은 채팅(jl 번호): 지정 채팅에만 넣는다(위 채팅 칸에는 지금처럼 웹 채팅이 보인다). 화면 메모리에만.
  // 지정한 사람이 있을 때만 1.5초마다 가져온다. PC 방송이 아닐 때(휴대폰 방송)는 방송이 바뀌면 지난 줄을 비운다.
  // 처음에는 지난 줄을 한꺼번에 받는다 — 지정 채팅은 보낸 때(at)로 줄 세우므로 웹 채팅 사이 제자리에 들어간다.
  // 청취자 채팅만 넣는다(kind 가 없거나 'listener'). DJ 줄·봇이 보낸 줄(kind 'dj'·'bot')은 봇 프로그램 채팅 칸에서만 보인다.
  // 송출 프로그램은 가져오지 않는다(위 separate).
  let openAfter=0,openBoot='',openPolling=false,openAt=0;
  async function pollOpen(){
    if(openPolling||Date.now()-openAt<1500||!focus.hasMarks?.()||separate())return;
    openPolling=true;openAt=Date.now();
    try{
      const r=await api(`/api/open-chat?after=${openAfter}&boot=${encodeURIComponent(openBoot)}`);
      if(r.boot!==openBoot){openBoot=r.boot||'';openAfter=0;}
      if(r.liveId&&getState()?.broadcast?.state!=='streaming')focus.reset(r.liveId);
      for(const x of r.rows||[]){if(!(x.seq>openAfter))continue;openAfter=x.seq;if(x.kind&&x.kind!=='listener')continue;focus.add({key:'open:'+x.id,order:focus.nextOrder(),tag:x.tag,nickname:x.nickname,text:x.text,at:x.at});}
    }catch{}finally{openPolling=false;}
  }
  // A single short poll at a time; no growing history or overlapping requests.
  // 창이 작업 표시줄로 내려가 있고 방송도 안 하면 3초에 한 번만(묶음 9 — 방송 중에는 그대로 0.75초)
  let quietTick = 0;
  const quiet = () => !live() && !getState()?.startInProgress && (()=>{try{return document.visibilityState==='hidden'||globalThis.window?.studioWindow?.windowHidden?.()===true;}catch{return false;}})();
  setInterval(()=>{if (quiet() && ++quietTick % 4) return; quietTick = 0; void poll();void pollOpen();}, 750);
  void poll();
  // 캐치마인드 그림판 옆 채팅 칸에서 보내는 글도 이 칸과 같은 길(송출 DJ 채팅)로 보낸다.
  chatFeed.setSender(text => submit(text));
  return { sendQuickMessage: text => submit(text) };
}
