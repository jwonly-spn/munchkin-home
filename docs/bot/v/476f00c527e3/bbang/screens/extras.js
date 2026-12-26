import {look} from '../look-name.js';
import {api} from '../api.js';
import {ico} from '../icons.js';
import {$,ask,dialog,esc,expand,label,notify,toggle} from '../ui/common.js';
import {optionNames} from './draft.js';
import {audioPanel} from './audio.js';
import {spoonDialog} from './spoon.js';
import {recordingSettings} from './recording.js';

export const extrasPanel = ()=>`
  <div id="keepPanel" class="pane">
    <div id="keepLine" class="between compact15">
      <button id="keepExpand" aria-expanded="false">${ico('History')}<span>${look.name} 녹방 남기기 ${label('PLUS')}</span>${ico('ChevronDown')}</button>
      <label class="switch"><input aria-label="${look.name} 녹방 남기기" id="keepMaster" type="checkbox" disabled></label>
    </div><div id="keepDetails" hidden></div>
    <div id="keepUnavailable" class="row" hidden>${ico('History')}라콜 방송은 ${look.name} 녹방이 남지 않아요</div>
  </div>
  <button id="more" aria-expanded="false" aria-controls="extras">${ico('SlidersHorizontal')}방송 설정 더 보기<span class="chev">${ico('ChevronDown')}</span></button>
  <div id="extras" hidden>
    <div class="row extras15">
      <button id="prep13" class="plain" title="청취자 화면을 볼 계정 (내 방송 계정과 다른 계정)" aria-description="내 방송이 청취자에게 어떻게 보이는지 보려면, 방송하는 계정과 다른 스푼 계정으로 한 번 로그인해 주세요.">시청 계정</button><button id="spoon" class="soft">스푼 투표함 · 사연함</button>
      <button id="tools" class="icon soft" aria-label="스튜디오 더 보기">${ico('Ellipsis')}</button>
    </div>
    <div class="pane prefs">
      <div class="between"><h2>송출 프리셋</h2><div class="row"><select id="slot" aria-label="송출 프리셋"></select>
        <button class="soft" id="saveDraft">저장</button><button id="loadDraft">불러오기</button></div></div>
      <label class="pref"><span>태그 · 최대 5개</span><input id="tags" placeholder="#심야 #음악" autocomplete="off"></label>
      <label class="pref"><span>방송 공지 · 최대 100자</span><textarea id="greeting" maxlength="100" placeholder="처음 들어온 청취자에게 인사해 보세요"></textarea></label>
      <div><div class="between"><h3>스푼 목표</h3><button id="goalAdd" class="plain">${ico('Plus')}목표 추가</button></div>
        <div class="goal row" hidden><input id="goalTitle" maxlength="10" placeholder="목표 이름" aria-label="목표 이름" class="grow">
          <input id="goalCount" inputmode="numeric" placeholder="10~100,000" aria-label="스푼 수">스푼
          <button class="icon" aria-label="목표 빼기">${ico('X')}</button></div></div>
      <div id="managerBox"><div class="between"><h3>스푼 매니저</h3><button id="managerAdd">${ico('Plus')}매니저 추가</button></div><div id="managers"></div></div>
    </div>
    <div class="pane prefs"><h2>입장과 참여</h2>
      <div class="prefgrid">${Object.entries(optionNames).map(([id,name])=>toggle(id,name)).join('')}</div>
      <small>스푼 다시듣기는 시작할 때 멤버십과 공개 범위를 확인해요.</small>
    </div>
    ${audioPanel()}
  </div>`;

function managerList(ctx) {
  const container=$('#managers');
  let busy=false;
  async function change(action,person) {
    if (busy || !ctx.active()) return;
    const adding=action==='add';
    if (!await ask(adding?'매니저 추가':'해제',person.nickname,adding?'추가':'해제') || !ctx.active()) return;
    return load('/api/managers/'+action,{userId:person.id});
  }
  async function load(path='/api/managers',body={}) {
    if (busy) return;
    busy=true;
    try {
      const {managers}=await api(path,body);
      container.innerHTML=managers.map(m=>`<div class="between"><span>${esc(m.nickname)} ${esc(m.tag)}</span><button>해제</button></div>`).join('');
      container.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>change('remove',managers[i]));
    } catch (error) {notify(error.message);}
    finally {busy=false;}
  }
  $('#managerAdd').onclick=()=>{
    const box=dialog('매니저 추가','<form class="row"><label class="pref grow"><input aria-label="매니저 검색" placeholder="매니저 검색"></label><button>찾기</button></form><div class="matches"></div>');
    $('form',box).onsubmit=async e=>{
      e.preventDefault();
      const query=$('input',box).value.trim();
      if (!query || busy) return;
      busy=true;
      const results=$('.matches',box);
      results.replaceChildren();
      try {
        const {followers}=await api('/api/managers/search',{query});
        for (const person of followers) {
          const button=document.createElement('button');
          button.textContent=person.nickname+' '+(person.tag||'');
          button.onclick=()=>{box.close();void change('add',person);};
          results.append(button);
        }
      } catch (error) {results.textContent=error.message;}
      finally {busy=false;}
    };
  };
  return load;
}

export function extras(ctx,draft,save,lock) {
  const more=$('#more'), viewer=$('#prep13'), keep=$('#keepDetails');
  const loadManagers=managerList(ctx);
  const sw=window.studioWindow;
  let viewerRequest=0;
  async function viewerState() {
    const request=++viewerRequest;
    let detail='';
    try {
      const result=await sw?.viewerAction?.('state');
      const account=result?.account;
      if (result?.viewerOpen===false) detail='화면 꺼짐';
      else if (account?.state==='in') detail=account.same?'계정 변경 필요':'연결됨';
      else if (account?.state==='out') detail='로그인 필요';
    } catch {} // 계정을 읽지 못한 상태에서는 로그인을 단정하지 않는다.
    if (request===viewerRequest && ctx.active()) viewer.textContent=detail?'시청 계정 · '+detail:'시청 계정';
  }
  viewer.onclick=async()=>{
    try {await sw.openViewer();await viewerState();} catch (error) {notify(error.message);}
  };
  $('#spoon').onclick=()=>spoonDialog(ctx);
  $('#tools').onclick=()=>{
    const box=dialog('스튜디오 더 보기','<button id="note">방송 노트</button>');
    $('#note',box).onclick=async()=>{
      box.close();
      try { await sw.memo('toggle'); } catch (error) {notify(error.message);}
    };
  };
  more.onclick=()=>{
    if (!expand(more,$('#extras'))) return;
    more.scrollIntoView({block:'start'});
    void viewerState();
    void loadManagers();
  };
  const recording=recordingSettings(ctx,lock);
  for (const [id,key] of [['tags','tags'],['greeting','notice']]) {
    $('#'+id).oninput=e=>{draft[key]=e.target.value;save();};
  }
  for (const key of Object.keys(optionNames)) {
    $('#'+key).onchange=e=>{draft.options[key]=e.target.checked;save('options');};
  }
  $('#goalTitle').oninput=e=>{draft.goal.title=e.target.value;save();};
  $('#goalCount').oninput=e=>{draft.goal.count=e.target.value;save();};
  $('#goalAdd').onclick=()=>{draft.goal.enabled=true;draw();save();$('#goalTitle').focus();};
  $('.goal button').onclick=()=>{draft.goal={enabled:false,title:'',count:0};draw();save();};
  function draw() {
    $('#tags').value=draft.tags;
    $('#greeting').value=draft.notice;
    for (const key of Object.keys(optionNames)) $('#'+key).checked=draft.options[key];
    $('.goal').hidden=!draft.goal.enabled;
    $('#goalAdd').disabled=draft.goal.enabled;
    $('#goalTitle').value=draft.goal.title;
    $('#goalCount').value=draft.goal.count || '';
  }
  let nextCheck=0;
  return {draw, mode(index) {
    $('#keepLine').hidden=index===1;
    $('#keepUnavailable').hidden=index!==1;
    $('#keepExpand').setAttribute('aria-expanded','false');
    keep.hidden=true;
  }, update(bot) {
    recording(!!bot.plus);
    if (!$('#extras').hidden && Date.now()>nextCheck) {nextCheck=Date.now()+3000;void viewerState();}
  }};
}
