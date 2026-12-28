import {api} from '../api.js';
import {ico} from '../icons.js';
import {$, esc, notify, select} from '../ui/common.js';
import {scopes} from './draft.js';

// protocol.mjs의 resolveBroadcastAccess와 같은 초대 상한.
const maxFans=100;

export function access({draft,save,active,collapse}) {
  const fans=new Map(), area=$('#access');
  let plans=[], generation=0, pending=false;
  $('#scopeOptions').innerHTML=Object.entries(scopes).map(([type,name])=>`<button data-type="${type}">${name}${ico('Check')}</button>`).join('');
  $('#scopeOptions').onclick=e=>{
    const b=e.target.closest('button');
    if (!b) return;
    draft.type=Number(b.dataset.type);
    collapse();
    reset();
    save();
  };

  async function query(path,body,show) {
    const stamp=++generation;
    pending=true;
    save();
    try {
      const data=await api(path,body);
      if (stamp!==generation || !active()) return;
      show(data);
    } catch (error) {
      if (stamp!==generation || !active()) return;
      if (draft.type===3) plans=[];
      notify(error.message);
    } finally {
      if (stamp===generation && active()) {pending=false;save();}
    }
  }
  function reset() {
    generation++;
    fans.clear();
    plans=[];
    pending=false;
    const type=draft.type;
    $('#scope .value').textContent=scopes[type];
    for (const b of $('#scopeOptions').children) {
      const chosen=Number(b.dataset.type)===type;
      b.setAttribute('aria-pressed',chosen);
      $('svg',b).style.display=chosen?'':'none';
    }
    area.hidden=type===0;
    if (!type) return;
    if (type===3) {
      area.innerHTML='<div class="between"><span id="plans" class="grow"></span><button id="refreshPlans">새로 찾기</button></div>';
      const refresh=()=>query('/api/subscription-plans',{},data=>{
        plans=data.plans;
        $('#plans').innerHTML=select('plan','구독 플랜',[['','구독 플랜'],...plans.map(p=>[p.planKey,p.title])]);
        const input=$('#plan');
        input.value=plans.length===1 ? plans[0].planKey : draft.planKey;
        draft.planKey=input.value;
        input.onchange=()=>{draft.planKey=input.value;save();};
      });
      $('#refreshPlans').onclick=refresh;
      void refresh();
      return;
    }
    area.innerHTML=`<h3>초대할 팬</h3><form class="row"><label class="pref grow"><input placeholder="닉네임" aria-label="닉네임"></label>
      <button class="soft">찾기</button><button type="button" id="allFans">전체 선택</button></form><div class="chips"></div>`;
    const show=({fans:rows},all=false)=>{
      if (all) for (const fan of rows) {
        if (fans.size>=maxFans) break;
        fans.set(fan.id,fan);
      }
      const people=[...new Map([...fans,...rows.map(p=>[p.id,p])]).values()];
      $('.chips',area).innerHTML=people.map((p,i)=>`<label class="chip"><input type="checkbox" value="${i}" ${fans.has(p.id)?'checked':''}>${esc(p.nickname)} ${p.tag?'@'+esc(p.tag):''}</label>`).join('');
      const inputs=area.querySelectorAll('.chip input');
      function limitSelection() {
        for (const input of inputs) input.disabled=!input.checked && fans.size>=maxFans;
      }
      limitSelection();
      $('.chips',area).onchange=e=>{
        const p=people[e.target.value];
        if (!e.target.checked) fans.delete(p.id);
        else if (fans.size<maxFans) fans.set(p.id,p);
        else e.target.checked=fans.has(p.id);
        limitSelection();
        save();
      };
    };
    $('form',area).onsubmit=e=>{
      e.preventDefault();
      const text=$('input',area).value.trim();
      if (text) void query('/api/fans',{query:text},show);
    };
    $('#allFans').onclick=()=>query('/api/fans/select-all',{},data=>show(data,true));
  }
  return {reset, fans, valid:()=>!pending && (draft.type===0 || (draft.type===1?fans.size>0 && fans.size<=maxFans:plans.some(p=>p.planKey===draft.planKey)))};
}
