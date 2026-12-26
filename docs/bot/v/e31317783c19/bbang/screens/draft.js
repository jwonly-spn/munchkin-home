import {readPresets, readDefaultPreset, writePresets, writeDefaultPreset, normalizePreset,
  readLastTags, readLastTitle, rememberTitle, rememberTags} from '../../preset-store.js';
import {normalizeLiveTags, formatLiveTags} from '../../live-tags.js';
import {normalizeLiveNotice} from '../../notice.js';
import {LIVE_TOPICS} from '../../topics.js';
import {$, esc, dialog, toggle, notify} from '../ui/common.js';

export const optionNames = {allAges:'전체이용가', allowGuest:'비로그인 입장 허용', saveReplay:'스푼 다시듣기',
  luckyBox:'럭키박스 받기', quiz:'퀴즈 받기', voiceDonation:'음성 도네이션 받기'};
const optionsKey = 'spoon.broadcast-options.v1';
export const scopes = {0:'전체 공개',1:'팬 공개',3:'구독자 공개'};
const key = id => 'jun.bbang.ready.' + id;
const read = k => {
  try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
};

export function draftFor(id) {
  // 메뉴에서 돌아온 한 번만 편집본을 복원한다. 새 창에서는 기본 프리셋을 쓴다.
  try {
    const back='jun.bbang.return.'+id;
    const saved=sessionStorage.getItem(back);
    if (saved) {sessionStorage.removeItem(back);return JSON.parse(saved);}
  } catch {}
  const preset = readPresets(localStorage,id).find(p=>p.id===readDefaultPreset(localStorage,id));
  const draft = read(key(id));
  const initial = draft || {title:readLastTitle(localStorage),tags:readLastTags(localStorage),topic:localStorage.getItem('jun.live.topic')};
  const data = preset ? {...preset,tags:formatLiveTags(preset.tags)} : initial;
  const options = preset?.options || read(optionsKey);
  return {
    title:data.title ?? '', tags:data.tags ?? '', notice:data.notice ?? '', device:localStorage.getItem('jun.bbang.device.'+id)??data.device??'',
    mode:draft?.mode??0,
    topic:LIVE_TOPICS.some(t=>t.id===data.topic) ? data.topic : 'chat',
    type:[0,1,3].includes(data.type)?data.type:0, planKey:data.planKey || '',
    goal:data.goal || {enabled:false,title:'',count:0},
    options:Object.fromEntries(Object.keys(optionNames).map(k=>[k,options?.[k] ?? (k!=='saveReplay')]))
  };
}

// 기존 마지막 방송 제목·태그는 시작을 확인한 뒤에만 바꾼다. 초대 명단은 저장하지 않는다.
export function saveDraft(id, draft, field) {
  try {
    localStorage.setItem(key(id),JSON.stringify(draft));
    if (field==='device') localStorage.setItem('jun.bbang.device.'+id,draft.device);
    if (field==='topic') localStorage.setItem('jun.live.topic',draft.topic);
    if (field==='options') localStorage.setItem(optionsKey,JSON.stringify(draft.options));
    return true;
  } catch { return false; }
}
// 방송 중 퀴즈 · 럭키박스 창에서 바로 켜요. 지금 방송은 그대로이고 다음 방송부터 받아요(별표로 골라 둔 저장 설정이 있으면 그것도).
export function receiveNext(id, kind) {
  try {
    const draft=read(key(id));
    if (draft) localStorage.setItem(key(id),JSON.stringify({...draft,options:{...draft.options,[kind]:true}}));
    localStorage.setItem(optionsKey,JSON.stringify({...read(optionsKey),[kind]:true}));
    const main=readDefaultPreset(localStorage,id), list=readPresets(localStorage,id);
    if (list.some(p=>p.id===main)) writePresets(localStorage,id,list.map(p=>p.id===main?{...p,options:{...p.options,[kind]:true}}:p));
    return true;
  } catch { return false; }
}

export function startBody(draft, fans) {
  const {type, topic, title, device, notice, tags, options, goal, planKey} = draft;
  return {...(draft.mode===1?{mode:'livecall'}:draft.mode===2?{mode:'content'}:{}),topic, title, device, type, notice:normalizeLiveNotice(notice), tags:normalizeLiveTags(tags),
    inviteMemberIds:type===1?[...fans.keys()]:[], options:{...options},
    spoonGoal:{enabled:goal.enabled,title:goal.title.trim(),count:goal.enabled?Number(goal.count):0},
    ...(type===3?{planKey}:{})};
}
export function remember(body) {
  return rememberTitle(localStorage,body.title) && rememberTags(localStorage,body.tags);
}

export function presets({draft,id,load,valid}) {
  const slot = $('#slot');
  const list = [null,null,null];
  for (const p of readPresets(localStorage,id)) {
    const i=p.slot!=null && !list[p.slot]?p.slot:list.indexOf(null);
    list[i]={...p,slot:i};
  }
  function draw(index=0) {
    slot.innerHTML = [0,1,2].map(i=>`<option value="${i}">${esc(list[i]?.name || '프리셋 '+(i+1))}</option>`).join('');
    slot.selectedIndex = index;
    $('#loadDraft').disabled = !list[index];
  }
  const initial=readDefaultPreset(localStorage,id);
  draw(Math.max(0,list.findIndex(p=>p && p.id===initial)));
  slot.onchange = ()=>$('#loadDraft').disabled = !list[slot.selectedIndex];
  $('#loadDraft').onclick = ()=>{
    const p = list[slot.selectedIndex];
    if (p) load({...structuredClone(p),tags:formatLiveTags(p.tags)});
  };
  $('#saveDraft').onclick = ()=>{
    if (!valid()) return notify('먼저 준비 상태를 확인해 주세요.');
    const index=slot.selectedIndex, old=list[index], defaultId=readDefaultPreset(localStorage,id);
    const box=dialog('송출 프리셋 저장',`<div class="field"><input id="draftName" maxlength="20" aria-label="프리셋 이름" value="${esc(slot.selectedOptions[0].textContent)}"></div>
      ${toggle('default13','다음 실행 때 기본으로 쓰기',old && old.id===defaultId)}
      <div class="buttons row"><button class="primary">저장</button></div>`);
    $('#draftName',box).select();
    $('.primary',box).onclick = ()=>{
      try {
        const item=normalizePreset({...draft,slot:index,name:$('#draftName',box).value,id:old?.id});
        const next=[...list];
        next[index]=item;
        writePresets(localStorage,id,next.filter(Boolean));
        list[index]=item;
        draw(index);
        const need=$('#default13',box).checked;
        if ((need || old?.id===defaultId) && !writeDefaultPreset(localStorage,id,need?item.id:null)) throw Error('저장하지 못했어요. 한 번 더 해 주세요.');
        box.close();
        notify('프리셋을 저장했어요.');
      } catch (error) {
        let message=$('p',box);
        if (!message) message=box.appendChild(document.createElement('p'));
        message.textContent=error.name==='Error'?error.message:'저장하지 못했어요. 한 번 더 해 주세요.';
      }
    };
  };
}
