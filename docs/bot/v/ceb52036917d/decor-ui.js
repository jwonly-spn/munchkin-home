// 룰렛·퀴즈 꾸미기 창(2026-12-12 대격변 묶음 5 — 기획서 "룰렛과 퀴즈 판의 색·소리·움직임을 골라요").
// 룰렛 화면(roulette-editor.js) 머리줄의 [꾸미기] 단추가 연다. 두 칸: ① 룰렛 판(색 세트·움직임·도는 소리·당첨 소리) ② 퀴즈판(색 세트·정답 소리·째깍 소리).
//  · 색·움직임 = 이 PC 화면 값(localStorage 'jun-decor' — wheel.js saveDecor) · 소리 = 봇 설정 decorSettings(방송에 나가는 소리 — features/decor.mjs).
//  · 소리 기본값은 모두 "없음"(지금과 같다). [듣기]는 누를 때만, 이 화면에서만 난다(방송으로 나가는 길이 아니다).
//  · [판 돌려 보기]는 이 창 안에서 가짜 결과(청취자A)로만 돈다 — 진짜 룰렛·기록·채팅과 상관없다.
//  · 돌아가는 판이 방송 중에 뜨려면 설정 › 실험실에서 '돌아가는 룰렛 판'을 켠다(이 창에 한 줄 + 바로 켜는 단추).
import {PALETTES,MOTIONS,readDecor,saveDecor,spinInto,segments,wheelSvg,applyQuizPalette} from './wheel.js';
import {labOn,setLab} from './labs.js';
// 먼치킨 모바일(휴대폰 방송 — 2026-12-12 지원 님 결정): 방송에 소리를 틀 PC 가 없어 소리 고르기·듣기 칸은 안 그린다(색·움직임만). 저장해도 소리 설정은 그대로 둔다.
import {onPhone} from './where-saved.js';

// 미리 넣은 소리(features/decor.mjs DECOR_PRESETS 와 같은 목록 — 시험이 견준다)
export const PRESETS=Object.freeze([
 {id:'whoosh',label:'휙',file:'whoosh-short.wav',volume:40,for:'spin'},
 {id:'glide',label:'스르륵',file:'transition-glide.wav',volume:40,for:'spin'},
 {id:'coin',label:'동전',file:'coin-collect.wav',volume:50,for:'win'},
 {id:'fanfare',label:'빰빠밤',file:'achievement.wav',volume:55,for:'win'},
 {id:'chime',label:'딩동',file:'success-warm-chime.wav',volume:50,for:'correct'},
 {id:'levelup',label:'뾰로롱',file:'xp-up.wav',volume:45,for:'correct'},
 {id:'tick',label:'째깍',file:'tap-ui-tick.wav',volume:35,for:'tick'},
]);
const SLOTS=[
 {group:'roulette',slot:'spin',title:'도는 소리',hint:'룰렛이 결과를 기다리는 동안 한 번'},
 {group:'roulette',slot:'win',title:'당첨 소리',hint:'결과가 채팅으로 나갈 때 한 번'},
 {group:'quiz',slot:'correct',title:'정답 소리',hint:'초성퀴즈·업다운 정답, OX 정답 공개 때'},
 {group:'quiz',slot:'tick',title:'째깍 소리',hint:'문제 시간이 5초 남았을 때부터 1초마다'},
];
const SAMPLE=[{name:'꽝',p:40},{name:'룰렛권 1장',p:25},{name:'복권 1장',p:15},{name:'노래 신청',p:10},{name:'실드 +10',p:7},{name:'대박',p:3}];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FILE_MAX=25*1024*1024;
let styled=false;
function ensureStyle(){if(styled||typeof document==='undefined')return;styled=true;if(document.querySelector('link[href$="decor.css"]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href='/bot/v/ceb52036917d/decor.css';document.head.append(l);}

// 소리 값 → 고르기 칸 값: '' 없음 · 'preset:이름' · 'file'
export const choiceOf=v=>!v?'':v.preset?'preset:'+v.preset:v.audioData?'file':'';
export function soundUrl(v){if(!v)return '';if(v.preset){const p=PRESETS.find(x=>x.id===v.preset);return p?'feel/sounds/'+p.file:'';}return v.audioData||'';}
export function volumeOf(v){if(!v)return 50;if(Number.isFinite(v.volume))return v.volume;const p=PRESETS.find(x=>x.id===v.preset);return p?p.volume:100;}

export async function openDecor({api,toast=()=>{}}={}){
 if(typeof document==='undefined')return null;
 ensureStyle();document.querySelector('dialog.mk-decor')?.remove();
 const phone=onPhone();
 let revisions=null,sounds={roulette:{spin:null,win:null},quiz:{correct:null,tick:null}},look=readDecor(),player=null,dirty=false;
 try{const d=await api('settings');revisions=d.groupRevisions;const s=d.settings?.decorSettings||d.defaults?.decorSettings;if(s)sounds={roulette:{spin:null,win:null,...(s.roulette||{})},quiz:{correct:null,tick:null,...(s.quiz||{})}};}
 catch(e){toast(e.message||'설정을 불러오지 못했어요.');}
 const dlg=document.createElement('dialog');dlg.className='mk-decor';dlg.setAttribute('aria-labelledby','mk-decor-title');
 const cards=(name,current)=>`<div class="mk-decor-cards" role="radiogroup" aria-label="색 세트">${Object.entries(PALETTES).map(([k,p])=>`<button type="button" role="radio" class="mk-decor-card" data-pal="${name}" data-key="${k}" aria-checked="${k===current}"><span class="mk-decor-mini">${wheelSvg(segments(SAMPLE.slice(0,6)),k)}</span><span>${esc(p.label)}</span></button>`).join('')}</div>`;
 const quizCards=current=>`<div class="mk-decor-cards" role="radiogroup" aria-label="퀴즈판 색 세트">${Object.entries(PALETTES).map(([k,p])=>`<button type="button" role="radio" class="mk-decor-card" data-pal="quiz" data-key="${k}" aria-checked="${k===current}"><span class="mk-decor-tiles" data-decor-pal="${k}"><b>ㄱ</b><b>ㅇ</b><b>ㅇ</b></span><span>${esc(p.label)}</span></button>`).join('')}</div>`;
 const soundRow=s=>{const v=sounds[s.group][s.slot],c=choiceOf(v);return `<div class="mk-decor-sound" data-group="${s.group}" data-slot="${s.slot}">
  <div class="mk-decor-sound-name"><b>${esc(s.title)}</b><small>${esc(s.hint)}</small></div>
  <select aria-label="${esc(s.title)}"><option value="">없음</option>${PRESETS.map(p=>`<option value="preset:${p.id}"${c==='preset:'+p.id?' selected':''}>${esc(p.label)}${p.for===s.slot?' (추천)':''}</option>`).join('')}<option value="file"${c==='file'?' selected':''}>${c==='file'&&v.fileName?esc('내 파일 · '+v.fileName.slice(0,24)):'내 파일…'}</option></select>
  <input type="range" min="0" max="100" step="5" value="${volumeOf(v)}" aria-label="${esc(s.title)} 음량"${v?'':' disabled'}>
  <button type="button" class="mk-decor-listen"${v?'':' disabled'}>듣기</button>
  <input type="file" accept="audio/*" hidden></div>`;};
 const labLine=()=>labOn('wheel')?'<span class="mk-decor-on">방송 중에 내 화면에 판이 떠요.</span>':'<span>판은 실험실에서 켜야 떠요.</span> <button type="button" class="mk-decor-lab">지금 켜기</button>';
 dlg.innerHTML=`<div class="mk-decor-head"><h2 id="mk-decor-title">룰렛·퀴즈 꾸미기</h2><button type="button" class="mk-decor-x" aria-label="닫기">✕</button></div>
 <div class="mk-decor-body">
  <section class="mk-decor-sec" aria-labelledby="mk-decor-r"><h3 id="mk-decor-r">룰렛 판</h3>
   <p class="mk-decor-note">청취자가 !룰렛을 치면 내 화면 오른쪽 아래에 작은 판이 돌아요. 결과는 지금처럼 채팅으로도 나가요.<br><span class="mk-decor-labline">${labLine()}</span></p>
   <div class="mk-decor-split"><div>
    <h4>색</h4>${cards('wheel',look.palette)}
    <h4>움직임</h4><div class="mk-decor-seg" role="radiogroup" aria-label="움직임">${Object.entries(MOTIONS).map(([k,m])=>`<button type="button" role="radio" data-motion="${k}" aria-checked="${k===look.motion}">${esc(m.label)}</button>`).join('')}</div>
   </div><div class="mk-decor-preview"><div class="mk-decor-stage"></div><p class="mk-decor-presult" aria-live="polite">청취자A님의 기본 룰렛</p><button type="button" class="mk-decor-try">판 돌려 보기</button></div></div>
   ${phone?'':`<h4>소리</h4>${SLOTS.slice(0,2).map(soundRow).join('')}`}
  </section>
  <section class="mk-decor-sec" aria-labelledby="mk-decor-q"><h3 id="mk-decor-q">퀴즈판</h3>
   <p class="mk-decor-note">방송 상황판의 초성퀴즈·업다운 칸 색이에요.</p>
   <h4>색</h4>${quizCards(look.quiz)}
   ${phone?'':`<h4>소리</h4>${SLOTS.slice(2).map(soundRow).join('')}`}
  </section>
  ${phone?'':'<p class="mk-decor-warn">소리는 방송으로 나가서 청취자도 들어요. 처음엔 모두 "없음"이에요.</p>'}
 </div>
 <div class="mk-decor-foot"><button type="button" class="mk-decor-cancel">닫기</button><button type="button" class="mk-decor-save primary">저장</button></div>`;
 document.body.append(dlg);
 const $=s=>dlg.querySelector(s),$$=s=>[...dlg.querySelectorAll(s)];
 const stopPlayer=()=>{try{player?.pause();}catch{}player=null;};
 const close=()=>{stopPlayer();dlg.close();dlg.remove();};
 const tryNow=()=>{const r=SAMPLE[Math.floor(Math.random()*SAMPLE.length)].name,spin={nickname:'청취자A',roulette:'기본 룰렛',items:SAMPLE,results:[r],count:1};$('.mk-decor-presult').textContent='청취자A님의 기본 룰렛';$('.mk-decor-try').disabled=true;spinInto($('.mk-decor-stage'),spin,look).then(()=>{if(!dlg.isConnected)return;$('.mk-decor-presult').textContent='🎯 '+r;$('.mk-decor-try').disabled=false;});};
 const still=()=>spinInto($('.mk-decor-stage'),{items:SAMPLE,results:[SAMPLE[0].name]},{...look,motion:'none'},{rand:()=>.5});
 still();
 dlg.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.matches('.mk-decor-x,.mk-decor-cancel')){if(dirty&&!confirm('저장하지 않은 꾸미기가 있어요. 닫을까요?'))return;close();return;}
  if(t.dataset.pal){const k=t.dataset.key;for(const b of $$(`[data-pal="${t.dataset.pal}"]`))b.setAttribute('aria-checked',String(b===t));if(t.dataset.pal==='quiz')look={...look,quiz:k};else{look={...look,palette:k};still();}dirty=true;return;}
  if(t.dataset.motion){for(const b of $$('[data-motion]'))b.setAttribute('aria-checked',String(b===t));look={...look,motion:t.dataset.motion};dirty=true;return;}
  if(t.matches('.mk-decor-try')){tryNow();return;}
  if(t.matches('.mk-decor-lab')){setLab('wheel',true);$('.mk-decor-labline').innerHTML=labLine();return;}
  if(t.matches('.mk-decor-listen')){const row=t.closest('.mk-decor-sound'),v=sounds[row.dataset.group][row.dataset.slot],url=soundUrl(v);if(!url)return;stopPlayer();player=new Audio(url);player.volume=Math.max(0,Math.min(1,Number(row.querySelector('input[type=range]').value)/100));player.play().catch(()=>toast('소리를 틀지 못했어요.'));return;}
  if(t.matches('.mk-decor-save'))void save();
 });
 for(const row of $$('.mk-decor-sound')){
  const sel=row.querySelector('select'),vol=row.querySelector('input[type=range]'),file=row.querySelector('input[type=file]'),listen=row.querySelector('.mk-decor-listen'),g=row.dataset.group,s=row.dataset.slot;
  const sync=()=>{const v=sounds[g][s];vol.disabled=!v;listen.disabled=!v;if(v)vol.value=volumeOf(v);};
  sel.onchange=()=>{const c=sel.value;if(c==='file'){file.click();return;}sounds[g][s]=c?{preset:c.slice(7)}:null;dirty=true;sync();};
  file.onchange=()=>{const f=file.files?.[0];file.value='';if(!f){sel.value=choiceOf(sounds[g][s]);return;}if(f.size>FILE_MAX||!/^audio\//.test(f.type||'')){toast('25MB 아래 소리 파일만 넣을 수 있어요.');sel.value=choiceOf(sounds[g][s]);return;}
   const r=new FileReader();r.onload=()=>{sounds[g][s]={audioData:String(r.result),volume:Number(vol.value)||80,fileName:f.name.slice(0,120)};sel.querySelector('option[value=file]').textContent='내 파일 · '+f.name.slice(0,24);sel.value='file';dirty=true;sync();};r.onerror=()=>toast('파일을 읽지 못했어요.');r.readAsDataURL(f);};
  vol.oninput=()=>{const v=sounds[g][s];if(v){sounds[g][s]={...v,volume:Number(vol.value)};dirty=true;}};
 }
 async function save(){
  const btn=$('.mk-decor-save');btn.disabled=true;
  try{
   saveDecor(look);applyQuizPalette(look);
   const r=await api('settings',{group:'decorSettings',value:sounds,groupRevisions:revisions});revisions=r?.groupRevisions||revisions;
   dirty=false;toast('꾸미기를 저장했어요.');close();
  }catch(e){toast(e.message||'저장하지 못했어요.');btn.disabled=false;}
 }
 dlg.addEventListener('cancel',e=>{if(dirty&&!confirm('저장하지 않은 꾸미기가 있어요. 닫을까요?')){e.preventDefault();return;}stopPlayer();setTimeout(()=>dlg.remove(),0);});
 dlg.showModal();
 return dlg;
}
