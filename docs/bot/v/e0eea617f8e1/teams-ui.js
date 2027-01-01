// 팀대항전 화면(방송 관리 창). 시작 전: 팀 수·팀 이름·보상을 고르고 [시작]. 진행 중: 팀마다 큰 점수와 [끝내고 보상 주기]·[점수 알리기]·[보상 없이 취소].
// 3초마다 새로 읽는다(창이 보일 때만). 입력 칸은 다시 그리지 않아 적던 내용이 지워지지 않는다.
// boardWidget(el,data,ctx): 방송 상황판 '진행 중' 줄의 한 칸(진행 중일 때만 그리고 true, 아니면 비우고 false).
// boardStarts(data,scope): 상황판의 바로 시작 단추(저장된 팀 수·팀 이름·보상으로). 켜기·끄기는 화면 머리줄의 스위치 하나("팀대항전 쓰기").
import {savedText} from './where-saved.js';
import {rewardPicker} from './reward-picker.js';
import {nyangOpen} from './season-kind.js';
import {morph,switchHtml as headSwitchHtml,dockSwitch,restNote,RESUME_HTML,bindResume} from './board-kit.js';
import {foldHtml,tipHtml,wireCalm} from './calm-ui.js';
import {headTip} from './games-ui.js';
// 2026-11-07 화면 정리: 설명은 제목 옆 ⓘ, "더 자세히"는 새 팀대항전 칸 아래 "⚙ 설정" 접는 칸, 명령어는 맨 아래 접는 칸.

const STYLE_ID='teams-ui-style';
const CSS=`
.tm-page{display:grid;gap:16px;max-width:980px;font-size:15px;color:var(--ink);word-break:keep-all;overflow-wrap:break-word;}
.tm-page>div:empty{display:none}
.tm-page [hidden]{display:none!important}
.tm-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:18px 20px;min-width:0}
.tm-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px}
.tm-head>div:first-child{flex:1;min-width:220px}
.tm-head h2{margin:0;font-size:19px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.tm-sub{margin:4px 0 0;color:var(--muted);font-size:15px;line-height:1.5}
.tm-actions{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
.tm-actions.left{margin:16px 0 0}
.tm-page .tm-btn{min-height:44px;padding:10px 18px;font-size:16px!important;font-weight:700;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:11px!important;white-space:nowrap}
.tm-page .tm-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--surface)}
.tm-page .tm-btn.quiet{background:transparent;color:var(--muted);border-color:transparent}
.tm-page .tm-btn[data-armed="1"]{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.tm-field{display:grid;gap:6px;margin-top:16px;min-width:0;align-content:start}
.tm-field>b{font-size:15px;font-weight:700}
.tm-help{font-size:15px;color:var(--muted);line-height:1.5;margin:0}
.tm-choices{display:flex;flex-wrap:wrap;gap:8px}
.tm-page .tm-choices button{min-height:44px;padding:9px 18px;font-size:16px!important;font-weight:700;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px!important}
.tm-page .tm-choices button[aria-pressed="true"]{border-color:var(--accent);background:var(--blue-soft);color:var(--accent)}
.tm-names{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px}
.tm-page input:not([type=checkbox]):not([type=radio]),.tm-page select{font-size:16px!important;min-height:44px;color:var(--ink)}
.tm-page .reward-picker{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:15px}
.tm-page .reward-picker label{display:flex;align-items:center;gap:8px;white-space:nowrap;font-weight:600}
.tm-page .reward-picker select{min-width:150px}
.tm-page .reward-picker input[type=number]{width:96px}
.tm-page .reward-picker input[type=text]{min-width:220px}
.tm-rewards{display:grid;gap:8px}
.tm-reward-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.tm-reward-row>.reward-picker{flex:1 1 320px;min-width:0}
.tm-page .tm-btn.small{min-height:36px;padding:6px 12px;font-size:14px!important}
.tm-row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}
@media (max-width:560px){.tm-row2{grid-template-columns:minmax(0,1fr)}}
.tm-check{display:flex;gap:10px;align-items:center;margin-top:16px;font-size:16px;font-weight:600}
.tm-check input{width:20px;height:20px;flex:none}
.tm-check+.tm-help{margin:4px 0 0 30px}
.tm-page details:not(.calm-fold){margin-top:18px;border-top:1px solid var(--line);padding-top:12px}
.tm-page details:not(.calm-fold)>summary{cursor:pointer;font-weight:700;color:var(--muted);font-size:15px}
.tm-page details.tm-fold{margin-top:0;padding-top:18px}
.tm-page details.tm-fold>summary{font-size:16px}
.tm-pill{display:inline-flex;align-items:center;font-size:15px;font-weight:700;border-radius:999px;padding:3px 11px;background:var(--blue-soft);color:var(--accent);white-space:nowrap}
.tm-pill.soft{background:var(--soft);color:var(--muted)}
.tm-banner{margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--soft);font-size:15px;line-height:1.5}
.tm-teams{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px;margin-top:16px}
.tm-team{background:var(--soft);border-radius:14px;padding:14px 16px;min-width:0;border:2px solid transparent}
.tm-team.lead{border-color:var(--accent)}
.tm-team h3{margin:0;font-size:18px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:8px;overflow-wrap:break-word;word-break:keep-all}
.tm-score{display:block;font-size:48px;font-weight:800;line-height:1.05;letter-spacing:-.02em;margin-top:6px;font-variant-numeric:tabular-nums}
.tm-score small{font-size:18px;font-weight:700;color:var(--muted);margin-left:4px}
.tm-bar{height:10px;border-radius:999px;background:var(--surface);overflow:hidden;margin-top:10px}
.tm-bar span{display:block;height:100%;background:var(--accent);border-radius:999px}
.tm-top{margin:10px 0 0;color:var(--muted);font-size:15px;overflow-wrap:break-word;word-break:keep-all;line-height:1.5}
.tm-foot{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:8px;margin-top:14px}
.tm-interval{display:inline-flex;align-items:center;gap:8px;margin-right:auto;font-size:14px;font-weight:700;color:var(--muted);white-space:nowrap}
.tm-interval select{min-height:38px;font-size:14px}
.tm-last{font-size:16px;line-height:1.6;margin:8px 0 0;overflow-wrap:break-word;word-break:keep-all}
.tm-list{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:8px}
.tm-list li{font-size:15px;color:var(--muted);overflow-wrap:break-word;word-break:keep-all}
.tm-deliver li{display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--ink);font-size:16px;font-weight:700;padding:6px 0;border-bottom:1px solid var(--line)}
.tm-deliver li:last-child{border-bottom:0}
.tm-deliver li.did span{opacity:.45}
.tm-page .tm-chk{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);border-radius:10px!important;padding:7px 12px;min-height:40px;font-size:15px!important;font-weight:700;color:var(--muted);white-space:nowrap}
.tm-page .tm-chk[aria-pressed="true"]{background:var(--blue-soft);border-color:var(--accent);color:var(--accent)}
.tm-cmds{background:var(--soft);border-radius:14px;padding:14px 16px}
.tm-cmds b{font-size:16px}
.tm-cmds code{font-family:inherit;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:1px 7px;user-select:all}
.tm-cmds ul{margin:8px 0 0;padding-left:1.1em;font-size:15px}
.tm-cmds li+li{margin-top:5px}
.tm-cmds .tm-help{margin-top:10px}
/* 상황판 "진행 중" 칸: 팀 이름과 점수는 한 덩어리(줄은 팀 사이에서만 바뀐다) */
.tm-run{word-break:keep-all;overflow-wrap:break-word;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;min-width:0;cursor:pointer}
.tm-run .k{font-size:14px;color:var(--muted);font-weight:700;white-space:nowrap}
.tm-run .v{font-size:16px;font-weight:800;min-width:0;overflow-wrap:break-word;word-break:keep-all;font-variant-numeric:tabular-nums}
.tm-run .tm-t{white-space:nowrap}
.tm-run .v em{font-style:normal;color:var(--accent)}
.jb-run-in>.tm-run{background:transparent;border:0;border-radius:0;padding:0;min-height:0;flex:1 1 auto;width:100%;flex-wrap:nowrap}
.jb-run-in .tm-run .v{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-banner.jf-rest{display:flex}
`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const DEFAULT_NAMES=['파랑','빨강','초록','노랑'];
export const teamWord=name=>String(name).endsWith('팀')?String(name):name+'팀';
export function rewardText(r){if(!r||r.kind==='none')return '보상 없음';if(r.kind==='lotto')return `복권 ${fmt(r.amount)}장`;if(r.kind==='roulette')return `룰렛권 ${fmt(r.amount)}장`;if(r.kind==='points')return `${fmt(r.amount)}포인트`;if(r.kind==='nyang')return nyangOpen()?`${fmt(r.amount)}냥`:`${fmt(r.amount)}포인트`;return String(r.text||'기타 보상');}
// 보상 여러 개(2026-10-07): '복권 10장 + 100냥'. 예전 판·기록은 reward 하나.
export const rewardList=x=>Array.isArray(x?.rewards)&&x.rewards.length?x.rewards:x?.reward&&x.reward.kind&&x.reward.kind!=='none'?[x.reward]:[];
export const rewardsText=list=>(Array.isArray(list)&&list.length?list.map(rewardText).join(' + '):'보상 없음');
// 이긴 팀 보상 고르기: 복권·룰렛권·냥(DJ 키우기)·직접 정하기, 4개까지
export const TEAM_REWARD_KINDS=Object.freeze(['lotto','roulette','nyang','custom']),TEAM_REWARD_MAX=4;
// 팀대항전 냥 보상은 이긴 팀 한 사람에 100냥(2026-10-09 사용자 결정 — 모든 방송 같은 값, 수를 적는 칸이 없다. 엔진 rules.mjs KIUGI_RULES.game.teams 와 같다)
export const TEAM_NYANG=100;
// 서버의 normalizeReward 와 같은 모양(설정이 바뀌었는지 비교할 때만 쓴다)
// 점수 안내 간격 고르기(분, 0 = 끔). 저장된 값이 목록에 없으면 그 값도 넣는다.
const INTERVALS=[0,3,5,10,15,20,30,60];
export function intervalSelect(value,attrs=''){const now=Number.isFinite(Number(value))?Math.trunc(Number(value)):10,list=[...new Set([...INTERVALS,now])].filter(n=>n>=0&&n<=120).sort((a,b)=>a-b);return `<select ${attrs} aria-label="채팅에 점수 안내 간격">${list.map(n=>`<option value="${n}"${n===now?' selected':''}>${n?`${n}분마다`:'끔 (직접 알리기만)'}</option>`).join('')}</select>`;}
function rewardShape(r={}){const kind=['none','lotto','roulette','points','nyang','custom'].includes(r.kind)?r.kind:'none';if(kind==='none')return{kind,amount:0,text:''};if(kind==='custom')return{kind,amount:0,text:String(r.text||'').trim().slice(0,60)};return{kind,amount:Math.trunc(Number(r.amount))||1,text:'',...(kind==='roulette'?{rouletteId:String(r.rouletteId||'basic')}:{})};}
const elapsed=ms=>{const m=Math.max(0,Math.floor(ms/60000));return m<1?'방금 시작했어요':m<60?`${m}분째`:`${Math.floor(m/60)}시간 ${m%60}분째`;};
const when=at=>new Date(at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
function injectStyle(){if(typeof document==='undefined'||document.getElementById(STYLE_ID))return;const s=document.createElement('style');s.id=STYLE_ID;s.textContent=CSS;document.head.append(s);}

// 끝난 판 한 줄(이름 없이 팀 점수만)
export function resultText(h){
 if(!h)return '';const teams=h.teams||[],scores=teams.map(t=>`${t.name} ${fmt(t.score)}`).join(' · ');
 if(h.status==='cancelled')return `보상 없이 취소했어요 · ${scores}`;
 const win=(h.winners||[]).map(i=>teams[i]?.name).filter(Boolean);
 if(!win.length)return `점수를 얻은 팀이 없어 우승팀이 없었어요 · ${scores}`;
 const list=rewardList(h),gift=list.length?(h.rewarded?` · ${fmt(h.rewarded)}명에게 ${rewardsText(list)}`:h.failed?'':' · 보상 받은 사람 없음'):'';
 const fail=!h.failed?'':(h.manual||0)>=h.failed?` · ${fmt(h.failed)}명은 자동으로 주지 못해 직접 전달 목록에 넣었어요`:` · ${fmt(h.failed)}명은 자동으로 주지 못했어요(작동 기록에 이름이 있어요)`;
 const why=h.reason==='ended'?' · 방송이 끝나 정리':h.reason==='next-live'?' · 다음 방송을 켤 때 정리':'';
 return `${win.length>1?'공동 우승 '+win.join('·'):teamWord(win[0])+' 우승'} (${fmt(h.topScore)}점)${gift}${fail} · ${scores}${why}`;
}
// 저장된 팀 이름으로 4칸 채우기: 서버(teamNamesFor)와 같은 규칙 — 비었거나 겹치거나 너무 길면 아직 안 쓴 기본 이름으로
export function fillNames(list=[]){
 const out=[],src=Array.isArray(list)?list:[];
 for(let i=0;i<4;i++){let name=String(src[i]??'').replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim();if(!name||out.includes(name)||[...name].length>10)name=DEFAULT_NAMES.find(d=>!out.includes(d))||`${i+1}번`;out.push(name);}
 return out;
}
// 진행 중 화면 위의 안내 한 줄(없으면 빈 글)
export function bannerText(state){
 const c=state?.current;if(!c)return '';
 if(!c.sameLive)return state.settings?.settleOnEnd===false?'지난 방송의 팀대항전이에요. 다음에 봇이 켜지면 보상 없이 접어요.':'지난 방송의 팀대항전이에요. 다음에 봇이 켜지면 그 방송 점수로 정리해요.';
 if(c.status==='paused')return '봇이 멈춰 있어서 점수가 쌓이지 않아요. 다시 켜면 이어서 세요.';
 if(c.status==='settling')return '보상을 주고 있어요. 잠시만 기다려 주세요.';
 return state.running?'':'봇이 쉬고 있어요.';
}
// 안내 줄에 [봇 다시 켜기]를 붙일 때: 이번 방송의 판인데 봇이 쉬고 있을 때
export const bannerResume=state=>{const c=state?.current;return !!c&&c.sameLive===true&&c.status!=='settling'&&state.running!==true;};
// 점수 세는 법(가중치가 1이 아니면 숫자까지)
export function scoreHelp(chatW=1,heartW=1){
 const cw=Number.isFinite(Number(chatW))?Number(chatW):1,hw=Number.isFinite(Number(heartW))?Number(heartW):1;
 if(cw===1&&hw===1)return '점수 = 채팅(5초에 한 번까지) + 좋아요·하트지원.';
 const chat=`채팅 1번에 ${fmt(cw)}점(5초에 한 번까지)`,heart=`하트 1개에 ${fmt(hw)}점(좋아요·하트지원)`;
 if(!cw)return `점수 = ${heart}. 채팅은 세지 않아요.`;
 if(!hw)return `점수 = ${chat}. 하트는 세지 않아요.`;
 return `점수 = ${chat} + ${heart}.`;
}
// 팀 카드 하나(이름·닉네임은 모두 escape)
export function teamCardHtml(t,max=1,escape=esc){
 const top=Array.isArray(t.top)?t.top:[];
 return `<div class="tm-team${t.lead?' lead':''}"><h3>${escape(teamWord(t.name))}${t.lead?'<span class="tm-pill">1등</span>':''}</h3><span class="tm-score">${fmt(t.score)}<small>점</small></span><p class="tm-help">${fmt(t.members)}명</p><div class="tm-bar" aria-hidden="true"><span style="width:${Math.round((Number(t.score)||0)/Math.max(1,max)*100)}%"></span></div><p class="tm-top">${top.length?top.map(m=>`${escape(m.nickname)} ${fmt(m.score)}`).join(' · '):'아직 점수를 얻은 사람이 없어요.'}</p></div>`;
}
// 직접 전달할 보상 한 줄
export function deliverRowHtml(r,escape=esc){return `<li class="${r.done?'did':''}"><span>${escape(r.nickname)} · ${escape(r.text)}</span><button type="button" class="tm-chk" data-done="${escape(r.id)}" aria-pressed="${r.done===true}">전달함</button></li>`;}
// 방송 상황판 '진행 중' 칸
export function widgetHtml(data,escape=esc){
 if(!data?.active||!Array.isArray(data.teams))return '';
 const state=data.status==='paused'?'<span class="k">멈춤</span>':data.status==='settling'?'<span class="k">보상 주는 중</span>':'';
 // 팀 이름과 점수는 한 덩어리(tm-t, 줄바꿈 없음): 줄은 " · " 에서만 바뀐다
 return `<div class="tm-run" role="button" tabindex="0" title="팀대항전 화면 열기"><span class="k">팀전</span><span class="v">${data.teams.map(t=>`<span class="tm-t">${t.lead?`<em>${escape(t.name)} ${fmt(t.score)}</em>`:`${escape(t.name)} ${fmt(t.score)}`}</span>`).join(' · ')}</span>${state}</div>`;
}
// 저장하지 않은 변경 알리기(방송 관리 창의 changed·saved): 칸(area)마다 고친 것을 모아, 처음 고칠 때 changed(), 모두 저장하거나 버리면 saved().
export function unsavedEdits(changed,saved){const on=new Set();return{mark(area='form'){const first=!on.size;on.add(area);if(first&&typeof changed==='function')changed();},clear(area){const had=on.size;if(area===undefined)on.clear();else on.delete(area);if(had&&!on.size&&typeof saved==='function')saved();},has:area=>area===undefined?on.size>0:on.has(area)};}
// 화면 머리줄의 켜기·끄기 스위치(누르면 바로 저장된다). 모든 봇 기능 화면이 같은 모양(board-kit.js).
// 끄면 채팅 명령어에 답하지 않고 자동으로 시작하지도 않는다(화면의 [시작]은 그대로 쓸 수 있다).
export function switchHtml(on){return headSwitchHtml('팀대항전 쓰기',on,{attrs:'data-act="onoff"',hint:'끄면 채팅 명령어에 답하지 않고 자동으로 시작하지도 않아요. 누르면 바로 저장돼요.'});}
// 같은 것을 다시 받으면 칸을 건드리지 않고, 점수만 바뀌면 글자만 고친다.
export function boardWidget(el,data,ctx={}){
 if(!el)return false;injectStyle();
 const html=widgetHtml(data,ctx.escape||esc);
 if(!html){el.innerHTML='';el._jbHtml='';el.hidden=true;return false;}
 el.hidden=false;morph(el,html);
 const box=el.firstElementChild,open=()=>ctx.navigate?.('teams');
 if(box){box.onclick=open;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};}
 return true;
}
// 상황판의 바로 시작 단추: 켜 두었고 봇이 일하고 있고 진행 중인 판이 없을 때(저장된 팀 수·팀 이름·보상으로 시작한다)
export function boardStarts(data,scope={}){
 const s=data?.start;if(!data||data.active||s?.enabled!==true||scope.running!==true||scope.ready!==true)return[];
 const names=Array.isArray(s.names)?s.names.slice(0,4).join('·'):'';
 return[{key:'teams',label:'팀전',ask:`${s.teamCount||2}팀${names?`(${names})`:''} · 한 번 더 누르면 시작해요`.slice(0,60),run:async ctx=>{await ctx.api('f/teams/start',{});return '팀대항전을 시작했어요.';}}];
}

// 두 번 눌러야 하는 단추(끝내기·취소): 첫 번째에 문구가 바뀌고 4초 안에 한 번 더 누르면 한다.
function twoStep(button,label,confirmLabel,run){
 button.onclick=async()=>{
  if(button.dataset.armed!=='1'){button.dataset.armed='1';button.textContent=confirmLabel;clearTimeout(button.armTimer);button.armTimer=setTimeout(()=>{button.dataset.armed='';button.textContent=label;},4000);return;}
  clearTimeout(button.armTimer);button.dataset.armed='';button.textContent=label;await run();
 };
}

// 켜기·끄기(채팅 명령어)는 누르면 바로 저장한다. 새 팀대항전 칸은 [시작], "더 자세히"는 [설정 저장]을 눌러야 저장한다.
// changed·saved: 방송 관리 창이 넘겨 주면 저장하지 않은 변경을 알린다(다른 화면으로 갈 때 묻게).
export async function render({root,api,head,toast,isCurrent=()=>true,changed,saved}){
 injectStyle();
 root.innerHTML=(head?head('팀대항전'):'<h1>팀대항전</h1>')+'<div class="tm-page"><div data-tm="onoff"></div><div data-tm="main"></div><div data-tm="last"></div><div data-tm="cmds"></div></div>';
 headTip(root,'채팅과 하트로 팀 점수를 모아요. 끝나면 1등 팀에게 보상을 줘요.');
 const page=root.querySelector('.tm-page'),main=page.querySelector('[data-tm=main]'),lastBox=page.querySelector('[data-tm=last]'),cmdBox=page.querySelector('[data-tm=cmds]'),onoffBox=page.querySelector('[data-tm=onoff]');
 let state=await api('f/teams/state'),mode='',picker=null,pickers=[],busy=false,stopped=false,cmdKey='',lastKey='',onoffKey='';
 const edits=unsavedEdits(changed,saved);
 bindResume(main,{api,toast,after:async()=>{try{await reload();}catch{}if(!stopped&&isCurrent())paint();}});
 // 안내 줄: 글이 같으면 다시 그리지 않는다(누르던 [봇 다시 켜기]가 사라지지 않게)
 const setNote=(box,text,resume)=>{const html=text?`<span>${esc(text)}</span>${resume?RESUME_HTML:''}`:'';box.hidden=!html;if(box._tmHtml!==html){box._tmHtml=html;box.innerHTML=html;box.classList.toggle('jf-rest',!!resume);}};
 // 새 팀대항전 칸에 적으면 'setup', "더 자세히" 칸이면 'adv'
 const onEdit=e=>{if(mode==='setup')edits.mark(e.target?.closest?.('details')?'adv':'setup');};
 main.addEventListener('input',onEdit);main.addEventListener('change',onEdit);
 const run=async(fn,done)=>{if(busy)return;busy=true;page.querySelectorAll('[data-act]').forEach(b=>{b.disabled=true;});try{await fn();if(done)toast(done);}catch(e){toast(e.message);}finally{busy=false;page.querySelectorAll('[data-act]').forEach(b=>{b.disabled=false;});if(isCurrent())paint();}};
 const reload=async()=>{state=await api('f/teams/state');};
 // 설정 저장: 일반 설정 저장 길(명령어 겹침 검사 포함)로, 이 묶음만 바뀌지 않았을 때 저장한다.
 const save=async patch=>{const value={...state.settings,...patch};await api('settings',{group:'teamSettings',value,groupRevisions:{teamSettings:state.version}});await reload();};

 function setupView(){
  const s=state.settings,n=[2,3,4].includes(s.teamCount)?s.teamCount:2,names=fillNames(s.teamNames);
  main.innerHTML=`<section class="tm-card">
   <div class="tm-head"><div><h2>새 팀대항전 ${tipHtml('들어온 순서대로 돌아가며 팀을 나눠요. 시작 때 방에 있던 사람도 바로 나눠요.','팀 나누기 설명')}</h2></div>
    <div class="tm-actions"><button type="button" class="tm-btn primary" data-act="start">시작</button></div></div>
   <p class="tm-banner" data-tm="off" hidden></p>
   <div class="tm-field"><b>팀 수</b><div class="tm-choices" role="group" aria-label="팀 수">${[2,3,4].map(k=>`<button type="button" data-n="${k}" aria-pressed="${k===n}">${k}팀</button>`).join('')}</div></div>
   <div class="tm-field"><b>팀 이름</b><div class="tm-names">${names.map((x,i)=>`<input data-name="${i}" maxlength="10" value="${esc(x)}" aria-label="${i+1}번째 팀 이름"${i>=n?' hidden':''}>`).join('')}</div></div>
   <label class="tm-field"><b>채팅에 점수 안내</b>${intervalSelect(s.announceEveryMin,'data-adv="announceEveryMin"')}<span class="tm-help">점수가 그대로면 건너뛰어요. 진행 중에도 바꿀 수 있어요.</span></label>
   <div class="tm-field"><b>이긴 팀 보상</b><div data-tm="reward"></div><p class="tm-help">1등 팀에서 <span data-tm="min">${fmt(s.minScore||1)}</span>점 이상 얻은 사람이 받아요. 동점이면 모두 받아요. 현금·스푼·실물은 보상으로 걸지 말아 주세요.</p></div>
   <details class="calm-fold cg-in-card" data-calm-key="teams-settings"><summary><span><i class="ui-gear" aria-hidden="true"></i>설정</span><span class="calm-sub">점수 세는 법 · 자동 시작 · 명령어</span></summary><div class="calm-fold-body">
    <div class="tm-row2">
     <label class="tm-field"><b>채팅 1번의 점수</b><input type="number" data-adv="chatWeight" min="0" max="100" step="1" value="${s.chatWeight??1}"><span class="tm-help">같은 사람의 채팅은 5초에 한 번까지만 세요. 명령어(!)는 세지 않아요.</span></label>
     <label class="tm-field"><b>하트 1개의 점수</b><input type="number" data-adv="heartWeight" min="0" max="100" step="1" value="${s.heartWeight??1}"><span class="tm-help">좋아요와 하트지원(유료 하트)을 모두 세요.</span></label>
     <label class="tm-field"><b>보상 받는 최소 점수</b><input type="number" data-adv="minScore" min="1" max="1000000" step="1" value="${s.minScore??1}"></label>
    </div>
    <label class="tm-check"><input type="checkbox" data-adv="autoStart"${s.autoStart?' checked':''}> 방송이 시작되면 자동으로 시작</label><p class="tm-help">방송 처음부터 점수를 세요. 같은 방송에서는 한 번만 자동으로 시작해요.</p>
    <label class="tm-check"><input type="checkbox" data-adv="settleOnEnd"${s.settleOnEnd!==false?' checked':''}> 방송이 끝나면 그때 점수로 보상 주기</label><p class="tm-help">끄면 방송이 끝날 때 보상 없이 접어요.</p>
    <div class="tm-row2">
     <label class="tm-field"><b>내 팀 보기 명령어</b><input data-adv="cmd" maxlength="20" value="${esc(s.cmd)}"></label>
     <label class="tm-field"><b>팀전 명령어</b><input data-adv="adminCmd" maxlength="20" value="${esc(s.adminCmd)}"></label>
    </div>
    <div class="tm-actions left"><button type="button" class="tm-btn" data-act="save">저장</button></div>
   </div></details></section>`;
  wireCalm(main);
  // 팀전 보상: 복권·룰렛권·냥·직접 정하기를 4개까지 함께(2026-10-07, 예: 복권 10장 + 100냥). 예전에 저장한 '없음'은 복권 1장으로 연다.
  // 줄마다 고르기 칸 하나. 첫 줄은 예전 칸(이 PC에 기억한 마지막 선택 'jun-teams-reward')을 그대로 쓴다.
  const box=main.querySelector('[data-tm=reward]');box.className='tm-rewards';pickers=[];
  const addRow=initial=>{
   if(pickers.length>=TEAM_REWARD_MAX)return;
   const p=rewardPicker({storageKey:pickers.length?`jun-teams-reward-${pickers.length+1}`:'jun-teams-reward',initial,kinds:TEAM_REWARD_KINDS,customLabel:'직접 정하기',nyang:TEAM_NYANG});
   const row=document.createElement('div');row.className='tm-reward-row';row.append(p.el);
   const drop=document.createElement('button');drop.type='button';drop.className='tm-btn quiet small';drop.textContent='지우기';drop.onclick=()=>{if(pickers.length<2)return;pickers=pickers.filter(x=>x!==p);row.remove();paintRows();edits.mark('setup');};
   row.append(drop);box.insertBefore(row,more);pickers.push(p);paintRows();
  };
  const more=document.createElement('button');more.type='button';more.className='tm-btn small';more.textContent='+ 보상 더하기';more.onclick=()=>{addRow(nyangOpen()?{kind:'nyang',amount:TEAM_NYANG}:{kind:'lotto',amount:1});edits.mark('setup');};
  const paintRows=()=>{more.hidden=pickers.length>=TEAM_REWARD_MAX;box.querySelectorAll('.tm-reward-row>button').forEach(b=>{b.hidden=pickers.length<2;});};
  box.append(more);
  const saved=rewardList(s);for(const r of saved.length?saved:[s.reward])addRow(r);
  picker=pickers[0];
  const count=()=>Number(main.querySelector('.tm-choices [aria-pressed=true]')?.dataset.n)||2;
  main.querySelectorAll('.tm-choices button').forEach(b=>{b.onclick=()=>{main.querySelectorAll('.tm-choices button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));const k=Number(b.dataset.n);main.querySelectorAll('[data-name]').forEach(i=>{i.hidden=Number(i.dataset.name)>=k;});edits.mark('setup');};});
  const typedNames=()=>[...main.querySelectorAll('[data-name]')].slice(0,count()).map(i=>i.value.replace(/\s+/g,' ').trim());
  // "더 자세히" 칸 → 저장할 값(켜짐은 맨 위 단추가 따로 바로 저장한다)
  const advPatch=()=>{
   const v=key=>main.querySelector(`[data-adv=${key}]`),patch={};
   for(const key of ['chatWeight','heartWeight','minScore','announceEveryMin']){const x=v(key).value.trim();if(!/^\d+$/.test(x))throw Error('숫자를 확인해 주세요.');patch[key]=Number(x);}
   for(const key of ['autoStart','settleOnEnd'])patch[key]=v(key).checked;
   for(const key of ['cmd','adminCmd']){const x=v(key).value.trim();patch[key]=x.startsWith('!')?x:'!'+x;}
   return patch;
  };
  // 시작: 고친 팀 수·이름·보상(그리고 "더 자세히"에서 고치고 저장하지 않은 것)을 먼저 저장한다(시작하면 이 칸이 닫히므로)
  main.querySelector('[data-act=start]').onclick=()=>run(async()=>{
   const k=count(),list=typedNames(),rewards=pickers.map(p=>p.value()),reward=rewards[0],adv=edits.has('adv')?advPatch():{};
   if(list.some(x=>!x))throw Error('팀 이름을 모두 적어 주세요.');
   if(new Set(list).size!==list.length)throw Error('팀 이름이 겹쳐요. 서로 다르게 적어 주세요.');
   if(rewards.some(r=>r.kind==='custom'&&!r.text))throw Error('보상 내용을 적어 주세요.');
   const all=[...list];for(const x of [...(state.settings.teamNames||[]),...DEFAULT_NAMES])if(all.length<4&&x&&!all.includes(x))all.push(x);
   const next={teamCount:k,teamNames:all,reward:rewardShape(reward),rewards:rewards.map(rewardShape)},s0=state.settings;
   if(Object.keys(adv).length||JSON.stringify(next)!==JSON.stringify({teamCount:s0.teamCount,teamNames:s0.teamNames,reward:rewardShape(s0.reward),rewards:(rewardList(s0).length?rewardList(s0):[s0.reward]).map(rewardShape)})){try{await save({...adv,...next});}catch(e){toast('설정은 저장하지 못했지만 이번 판은 시작할게요: '+e.message);}}
   state=await api('f/teams/start',{teamCount:k,names:list,reward,rewards});edits.clear();
  },'팀대항전을 시작했어요.');
  main.querySelector('[data-act=save]').onclick=()=>run(async()=>{await save(advPatch());edits.clear('adv');},'팀대항전 설정을 저장했어요.');
 }
 function liveView(){
  main.innerHTML=`<section class="tm-card">
   <div class="tm-head"><div><h2>팀대항전 <span class="tm-pill" data-live="pill">진행 중</span></h2><p class="tm-sub" data-live="sub"></p></div>
    <div class="tm-actions"><button type="button" class="tm-btn" data-act="announce">점수 알리기</button><button type="button" class="tm-btn primary" data-act="end">끝내고 보상 주기</button></div></div>
   <p class="tm-banner" data-live="banner" hidden></p>
   <div class="tm-teams" data-live="teams" aria-live="polite"></div>
   <div class="tm-foot"><label class="tm-interval">채팅에 점수 안내 ${intervalSelect(state.settings?.announceEveryMin,'data-live="interval"')}</label><button type="button" class="tm-btn quiet" data-act="cancel">보상 없이 취소</button></div></section>`;
  // 점수 안내 간격: 진행 중에도 바로 저장한다(2026-10-04 사용자: "점수 안내가 너무 자주 나와 시간을 정하고 싶다")
  main.querySelector('[data-live=interval]').onchange=e=>{const n=Number(e.currentTarget.value);void run(async()=>{await save({announceEveryMin:n});},n?`점수 안내를 ${n}분마다로 바꿨어요.`:'점수 안내를 껐어요. [점수 알리기]로만 알려요.');};
  main.querySelector('[data-act=announce]').onclick=()=>run(async()=>{state=await api('f/teams/announce',{});if(!state.announced)throw Error('방금 알렸거나 채팅이 밀려 있어요. 잠시 뒤에 다시 눌러 주세요.');},'채팅에 지금 점수를 알렸어요.');
  twoStep(main.querySelector('[data-act=end]'),'끝내고 보상 주기','한 번 더 누르면 끝나요',()=>run(async()=>{state=await api('f/teams/end',{});},'팀대항전을 끝냈어요.'));
  twoStep(main.querySelector('[data-act=cancel]'),'보상 없이 취소','한 번 더 누르면 취소돼요',()=>run(async()=>{state=await api('f/teams/cancel',{});},'팀대항전을 취소했어요.'));
 }
 function paintLive(){
  const c=state.current,q=s=>main.querySelector(`[data-live=${s}]`);if(!c)return;
  const max=Math.max(1,...c.teams.map(t=>t.score));
  q('pill').textContent=c.status==='paused'?'멈춤':c.status==='settling'?'보상 주는 중':'진행 중';q('pill').className='tm-pill'+(c.status==='live'?'':' soft');
  q('sub').textContent=`${elapsed(Date.now()-c.startAt)} · ${fmt(c.people)}명 참여 · 보상 ${c.rewardLabel||rewardText(c.reward)}${c.auto?' · 자동 시작':''}`;
  setNote(q('banner'),bannerText(state),bannerResume(state));
  q('teams').innerHTML=c.teams.map(t=>teamCardHtml(t,max)).join('');
  const live=c.status==='live',endBtn=main.querySelector('[data-act=end]'),cancelBtn=main.querySelector('[data-act=cancel]'),say=main.querySelector('[data-act=announce]');
  if(!busy){say.disabled=!live||!state.running;endBtn.disabled=c.status==='settling';cancelBtn.disabled=c.status==='settling';}
 }
 function paintSetup(){
  const off=main.querySelector('[data-tm=off]'),start=main.querySelector('[data-act=start]');if(!off)return;
  // 방송에 연결되지 않았으면 그 말만, 방송 중인데 봇이 쉬고 있으면 [봇 다시 켜기]를 함께
  const rest=state.ready&&!state.running?restNote():null;
  setNote(off,!state.ready?'방송을 켜고 봇이 들어가면 시작할 수 있어요.':rest?`${rest.text} 봇이 켜져 있어야 점수가 쌓여요.`:'',!!rest?.resume);
  if(!busy)start.disabled=!state.ready||!state.running;
  const min=main.querySelector('[data-tm=min]');if(min)min.textContent=fmt(state.settings.minScore||1);
 }
 // 지난 판: 결과 한 줄 + (기타 보상이면) 직접 전달할 사람 목록. 이름은 보상 기록(기타 보상 목록)에서만 읽는다.
 async function paintLast(force=false){
  const h=state.history||[],live=!!state.current,key=h.map(x=>x.id).join(',')+(live?'|live':'');if(key===lastKey&&!force)return;lastKey=key;
  if(!h.length){lastBox.innerHTML='';return;}
  const x=h[0];let rows=[];
  // 기타 보상, 또는 자동으로 주지 못해 직접 전달 목록에 넣은 사람이 있을 때
  if(rewardList(x).some(r=>r.kind==='custom')&&x.rewarded>0||x.manual>0){try{rows=((await api('rewards/custom')).rows||[]).filter(r=>String(r.id).startsWith(`reward:team:${x.id}:`));}catch{}}
  if(stopped||lastKey!==key)return;
  // 진행 중일 때는 지난 판을 접어 두어 지금 점수만 눈에 띄게 한다
  const open=lastBox.querySelector('details.tm-fold')?.open===true;
  lastBox.innerHTML=`<${live?`details class="tm-card tm-fold"${open?' open':''}`:'section class="tm-card"'}>${live?'<summary>지난 팀대항전 보기</summary>':'<div class="tm-head"><div><h2>지난 팀대항전</h2></div></div>'}<p class="tm-last">${esc(when(x.endAt))} · ${esc(resultText(x))}</p>
   ${rows.length?`<div class="tm-field"><b>직접 전달할 보상 · 남은 ${fmt(rows.filter(r=>!r.done).length)}명</b><p class="tm-help">봇이 대신 주지 않아요. 직접 전달했으면 눌러 주세요.</p><ul class="tm-list tm-deliver">${rows.map(r=>deliverRowHtml(r)).join('')}</ul></div>`:''}
   ${h.length>1?`<details><summary>이전 기록 ${h.length-1}개</summary><ul class="tm-list">${h.slice(1).map(y=>`<li>${esc(when(y.endAt))} · ${esc(resultText(y))}</li>`).join('')}</ul></details>`:''}
   <p class="tm-help" style="margin-top:10px">끝난 판은 이름 없이 팀 점수만 남아요.</p></${live?'details':'section'}>`;
  lastBox.querySelectorAll('[data-done]').forEach(b=>{b.onclick=async()=>{b.disabled=true;try{await api('rewards/custom',{id:b.dataset.done,done:b.getAttribute('aria-pressed')!=='true'});}catch(e){toast(e.message);}if(!stopped)await paintLast(true);};});
 }
 function paintCmds(){
  // 진행 중이면 그 판의 점수 규칙, 아니면 저장한 설정
  const s=state.settings,w=state.current?.weights,cw=w?w.chat:s.chatWeight??1,hw=w?w.like:s.heartWeight??1,key=[s.cmd,s.adminCmd,cw,hw,s.enabled!==false].join('|');if(key===cmdKey)return;cmdKey=key;
  cmdBox.innerHTML=foldHtml('청취자가 쓰는 명령어',`<div class="cg-cmds"><ul>
   <li><code>${esc(s.cmd)}</code> 내 팀과 팀 점수를 봐요</li>
   <li><code>${esc(s.adminCmd)}</code> 팀 점수를 봐요 (두 명령어 모두 팀대항전을 할 때만 답해요)</li>
   <li>DJ·매니저: <code>${esc(s.adminCmd)} 시작 3</code> · <code>${esc(s.adminCmd)} 종료</code> · <code>${esc(s.adminCmd)} 취소</code></li></ul>
   <p>${esc(scoreHelp(cw,hw))} 매니저가 채팅으로 시작·종료하려면 봇 계정이 DJ의 매니저여야 해요. ${savedText('팀과 점수는 이 PC에만 저장돼요.')}${s.enabled===false?' 지금은 채팅 명령어를 꺼 두어서 답하지 않아요.':''}</p></div>`,{key:'teams-cmds',plain:true,sub:s.enabled===false?'채팅 명령어 꺼짐':''});wireCalm(cmdBox);
 }
 // 맨 위 켜기·끄기: 저장된 설정에서 켜짐만 바꿔 바로 저장한다(새 팀대항전 칸에 적던 것은 그대로 둔다)
 function paintOnOff(){
  const on=state.settings?.enabled!==false,key=String(on);if(key===onoffKey)return;onoffKey=key;
  onoffBox.innerHTML=switchHtml(on);
  const sw=onoffBox.querySelector('.jf-switch');dockSwitch(root,sw);
  const b=sw.querySelector('[data-act=onoff]');b.onclick=()=>run(async()=>{b.disabled=true;try{await save({enabled:!on});}finally{b.disabled=false;}},on?'팀대항전을 껐어요. 채팅 명령어에 답하지 않아요.':'팀대항전을 켰어요.');
 }
 function paint(){
  const want=state.current?'live':'setup';
  // 진행 중으로 바뀌면 새 팀대항전 칸이 닫힌다(적던 것은 사라진다)
  if(want!==mode){mode=want;edits.clear();if(want==='live')liveView();else setupView();}
  if(mode==='live')paintLive();else paintSetup();
  paintOnOff();void paintLast();paintCmds();
 }
 paint();
 const timer=setInterval(async()=>{
  if(stopped)return;if(!isCurrent()||!root.isConnected){stop();return;}
  if(busy||document.hidden)return;
  try{await reload();if(!stopped&&isCurrent()&&!busy)paint();}catch{}
 },3000);
 function stop(){stopped=true;clearInterval(timer);}
 return stop;
}
