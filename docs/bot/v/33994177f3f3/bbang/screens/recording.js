import {look} from '../look-name.js';
import {api} from '../api.js';
import {$,ask,esc,expand,notify,toggle} from '../ui/common.js';

const labels={sound:'방송 소리',image:'배경 바뀜',poll:'투표함',step:'콘텐츠 단계'};
const endpoint='/api/recordings/settings';
// 저절로 지워지는 날(목록 줄마다 작게 — 12/18 점검 결함 2). "계속" 보관인 녹방에는 붙이지 않는다.
export const expiresText=at=>{const d=new Date(at);return Number.isFinite(at)?(d.getMonth()+1)+'월 '+d.getDate()+'일에 지워져요':'';};
export function recordingSettings(ctx,lock) {
  const master=$('#keepMaster'), details=$('#keepDetails'), button=$('#keepExpand');
  let plus, prefs, busy=false, version=0;
  function paint() {
    master.disabled=plus && (!prefs || busy);
    master.checked=!!prefs?.enabled;
    if (!prefs) return;
    for (const key of Object.keys(labels)) $('#keep_'+key).checked=prefs[key];
    for (const b of details.querySelectorAll('[data-days]')) b.setAttribute('aria-pressed',+b.dataset.days===prefs.days);
    for (const input of details.querySelectorAll('input,button')) input.disabled=busy;
    const size=(prefs.sound?58:0)+(prefs.image?5:0);
    $('#estimate').textContent=!prefs.enabled?'저장 안 함':size?'1시간에 약 '+size+' MB':'1시간에 1 MB 미만';
  }
  async function change(key,value) {
    if (!prefs || busy || !plus) return;
    const next={...prefs,[key]:value}, stamp=version;
    if (key!=='days') {
      const selected=Object.keys(labels).some(k=>next[k]);
      if (key!=='enabled') next.enabled=selected;
      if (next.enabled && !selected) next.sound=true;
    }
    busy=true;
    lock(true);
    paint();
    let keepOld=false;
    try {
      // 7·30일 → "계속": 이미 남긴 녹방도 계속 보관할지 한 번 묻는다(12/18 점검 결함 2). 창을 닫으면 "아니요"와 같다.
      if (key==='days' && value===0 && prefs.days>0)
        keepOld=await ask('보관 기간을 ‘계속’으로 바꿔요','이미 남긴 녹방도 계속 보관할까요? ‘아니요’를 누르면 이미 남긴 녹방은 원래 날짜에 지워져요.','예, 계속 보관','아니요');
      if (stamp!==version || !ctx.active()) return;
      const saved=await api(endpoint,keepOld?{...next,keepOld:true}:next);
      if (stamp===version && ctx.active()) prefs=saved;
    } catch {notify('저장하지 못했어요. 한 번 더 해 주세요.');}
    finally {busy=false;lock(false);if(ctx.active())paint();}
    if (keepOld && ctx.active()) void kept();
  }
  async function kept() {
    const target=$('#kept');
    if (!target) return;
    try {
      const data=await api('/api/recordings');
      target.innerHTML=data.recordings.map(r=>`<div class="cut">${esc(r.title)}</div>${r.expiresAt?'<small class="sub">'+expiresText(r.expiresAt)+'</small>':''}${r.audioFailed?'<small>저장 안 됨 · '+esc(r.audioError)+'</small>':''}`).join('');
    } catch (error) {target.textContent=error.message;}
  }
  master.onclick=e=>{
    if (plus) return;
    e.preventDefault();
    if (details.hidden) button.click();
  };
  master.onchange=()=>change('enabled',master.checked);
  async function load() {
    const stamp=++version;
    try {
      const data=await api(endpoint);
      if (!ctx.active() || stamp!==version) return;
      prefs=data;
      details.innerHTML='<div class="prefgrid">'+Object.entries(labels).map(([k,n])=>toggle('keep_'+k,n)).join('')+'</div>'
        +'<div class="between"><span>예상 용량</span><span class="sub" id="estimate"></span></div>'
        +'<div class="between"><span>보관 기간</span><div class="row retention">'+[0,30,7].map(n=>`<button data-days="${n}">${n?n+'일':'계속'}</button>`).join('')+'</div></div><small class="sub">7일·30일을 고르면 보관 기간이 지난 녹방은 저절로 지워져요.</small><div id="kept"></div>';
      for (const k of Object.keys(labels)) $('#keep_'+k).onchange=e=>change(k,e.target.checked);
      for (const b of details.querySelectorAll('[data-days]')) b.onclick=()=>change('days',+b.dataset.days);
      paint();
    } catch (error) {if(ctx.active() && stamp===version)details.textContent=error.message;}
  }
  button.onclick=async()=>{
    const open=expand(button,details);
    $('#keepPanel').scrollIntoView({block:'nearest'});
    if (!open || !plus) return;
    if (!prefs) await load();
    if (!prefs || !ctx.active()) return;
    await kept();
  };
  return value=>{
    if (value===plus) return;
    plus=value;
    version++;
    prefs=null;
    details.hidden=true;
    button.setAttribute('aria-expanded','false');
    master.setAttribute('aria-label',plus?`${look.name} 녹방 남기기`:`${look.name} 녹방 PLUS 미리보기`);
    details.classList.toggle('freeText',!plus);
    details.innerHTML=plus?'':'<div>PLUS부터 배경과 투표함까지 그대로 다시 틀 수 있어요.<br>이미 남긴 녹방은 지워지지 않아요.</div><button class="soft" data-learn>PLUS 알아보기</button>';
    if (!plus) $('[data-learn]',details).onclick=()=>{
      details.textContent='PLUS에서는 방송 소리와 배경, 투표, 콘텐츠 단계를 저장하고 같은 순서로 다시 틀 수 있어요. 기존 녹방은 그대로 남아요.';
    };
    paint();
    if (plus) void load();
  };
}
