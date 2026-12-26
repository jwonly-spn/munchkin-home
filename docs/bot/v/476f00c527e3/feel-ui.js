// 움직임·소리 화면(2026-12-12 대격변 묶음 1 — 손맛·감성을 DJ 가 고르게).
// 여는 곳: ⋯ 더보기 [움직임·소리] · 찾기 "소리"·"움직임". 봇·웹봇·송출 한 창 안 먼치킨 칸에서 같은 화면(이 PC 에만 저장 — jun-feel).
//  송출 창(⋯ [움직임·소리])도 같은 화면 — 봇과 주소가 달라 저장이 따로라 그 창에서 쓰는 줄만: 송출 = 방송 시작 의식(인사 없음) · 봇 = 하루 첫 인사(시작 의식 없음).
// 고르는 것: 움직임(윈도우 설정 따르기·켜기·줄이기) · 먼치킨 소리(자동·늘 켜기·끄기 + 크기 + 들어 보기) · 유리 바탕(윈도우 11)
//  · 방송 시작 의식 · 하루 첫 인사 · 축하 폭죽(몇 스푼부터).
import {savedText} from './where-saved.js';
import {getFeel,setFeel,resetFeel,onFeelChange,motionOk} from './mk-feel.js';
import {playSound,soundState} from './mk-sound.js';

export const FEEL_TEXT=Object.freeze({
 title:'움직임·소리',
 lead:savedText('먼치킨이 누를 때·바뀔 때 보여 주는 움직임과 작은 소리예요. 이 PC에만 저장돼요.','device'),
 leadStudio:'송출 창이 누를 때·바뀔 때 보여 주는 움직임과 작은 소리예요. 봇 프로그램과 따로 이 PC에 저장돼요.',
 motion:'움직임',motionSub:'줄이면 화면이 바뀔 때·창이 뜰 때의 움직임이 모두 멈춰요.',
 motionAuto:'윈도우 설정대로',motionOn:'켜기',motionReduce:'줄이기',
 motionNow:on=>on?'지금은 움직임이 켜져 있어요.':'지금은 움직임을 줄였어요.',
 sound:'먼치킨 소리',
 soundSub:'저장·켜기·끄기·못 했을 때 아주 작은 소리를 내요. 방송 중에는 늘 조용해요.',
 soundAuto:'자동',soundOn:'늘 켜기',soundOff:'끄기',
 soundAutoSub:'자동: 헤드셋이면 그대로, 스피커면 작게 내요.',
 soundOnSub:'늘 켜기: 스피커여도 줄이지 않아요.',
 liveNoListen:'방송 중에는 들어 볼 수 없어요. 방송에 소리가 섞이지 않게 막아 뒀어요.',
 soundOffSub:'끄기: 소리를 내지 않아요.',
 volume:'크기',listen:'들어 보기',
 listenNames:{on:'켜기',off:'끄기',ok:'저장',fail:'못 했어요',pop:'창 뜸',cheer:'축하',tick:'시작 의식'},
 output:o=>o==='headset'?'지금은 헤드셋이라 그대로 내요.':o==='speaker'?'지금은 스피커라 작게 내요.':'소리 나가는 곳을 몰라 작게 내요.',
 glass:'유리 바탕',glassSub:'윈도우 11에서 메뉴 뒤가 살짝 비쳐요. 윈도우 10은 지금 바탕 그대로예요.',
 ritual:'방송 시작 의식',ritualSub:'방송을 시작할 때 3·2·1 숨 고르기를 보여 줘요. 시작이 2초쯤 늦어져요.',
 greet:'하루 첫 인사',greetSub:'그날 처음 켤 때 먼치킨이 오른쪽 아래에서 인사해요.',
 confetti:'축하 폭죽',confettiSub:n=>`${n.toLocaleString('ko-KR')}스푼 이상 후원이 오면 내 화면에만 폭죽이 터져요. 방송에는 안 나가요.`,
 confettiMin:'몇 스푼부터',confettiTry:'미리 보기',
 reset:'처음대로',close:'닫기',
 on:'켜짐',off:'꺼짐',
 saved:'바꿨어요.',
});

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(label,cls,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
function seg(name,options,current,pick){
 const box=el('span','mk-feel-seg');box.setAttribute('role','group');
 for(const [value,label] of options){const b=btn(label,'small',()=>pick(value));b.setAttribute('aria-pressed',String(value===current));b.dataset.feel=`${name}-${value}`;box.append(b);}
 return box;
}
function sw(on,label,flip){
 const b=btn(on?FEEL_TEXT.on:FEEL_TEXT.off,'small mk-feel-switch',flip);b.setAttribute('role','switch');b.setAttribute('aria-checked',String(on));b.setAttribute('aria-label',label);b.dataset.feel='sw-'+label;
 return b;
}
function line(title,sub,control){
 const r=el('div','mk-feel-row');const words=el('div');words.append(el('b',null,title));
 // 문장마다 줄을 바꿔 읽기 쉽게
 for(const s of [].concat(sub))if(s)for(const one of String(s).match(/[^.?!]+[.?!]*/g).map(x=>x.trim()).filter(Boolean))words.append(el('span',null,one));
 r.append(words,control||el('span'));return r;
}

let openDialog=null;
export function openFeelDialog({toast=()=>{}}={}){
 if(openDialog?.isConnected){openDialog.querySelector('button')?.focus();return openDialog;}
 const d=el('dialog','ask-dialog mk-feel');d.setAttribute('aria-labelledby','mk-feel-title');
 const h=el('h2',null,FEEL_TEXT.title);h.id='mk-feel-title';
 const body=el('div','mk-feel-body');
 const foot=el('div','ask-actions mk-keys-foot');
 const glassOk=typeof globalThis.studioWindow?.setGlass==='function';
 const studio=document.body.classList.contains('studio-app');
 const change=patch=>{setFeel(patch);};
 function paint(){
  const f=getFeel(),focusId=document.activeElement?.dataset?.feel;
  body.textContent='';
  body.append(line(FEEL_TEXT.motion,[FEEL_TEXT.motionSub,FEEL_TEXT.motionNow(motionOk(f))],seg('motion',[['auto',FEEL_TEXT.motionAuto],['on',FEEL_TEXT.motionOn],['reduce',FEEL_TEXT.motionReduce]],f.motion,v=>change({motion:v}))));
  const soundSub=f.sound==='on'?FEEL_TEXT.soundOnSub:f.sound==='off'?FEEL_TEXT.soundOffSub:FEEL_TEXT.soundAutoSub;
  const sr=line(FEEL_TEXT.sound,[FEEL_TEXT.soundSub,soundSub,f.sound==='auto'?FEEL_TEXT.output(soundState().output):''],seg('sound',[['auto',FEEL_TEXT.soundAuto],['on',FEEL_TEXT.soundOn],['off',FEEL_TEXT.soundOff]],f.sound,v=>change({sound:v})));
  const tools=el('div','mk-feel-sounds');
  const vol=el('label','mk-feel-vol');const range=el('input');range.type='range';range.min='0';range.max='1';range.step='0.05';range.value=String(f.volume);range.dataset.feel='volume';
  range.addEventListener('change',()=>change({volume:Number(range.value)}));vol.append(el('span',null,FEEL_TEXT.volume),range);
  tools.append(vol);
  for(const [k,label] of Object.entries(FEEL_TEXT.listenNames)){const b=btn(`▶ ${label}`,'small ghost',()=>{if(!playSound(k,{force:true})&&soundState().live)toast?.(FEEL_TEXT.liveNoListen);});b.setAttribute('aria-label',`${FEEL_TEXT.listen}: ${label}`);b.dataset.feel='listen-'+k;tools.append(b);}
  sr.append(tools);body.append(sr);
  if(glassOk)body.append(line(FEEL_TEXT.glass,FEEL_TEXT.glassSub,sw(f.glass,FEEL_TEXT.glass,()=>change({glass:!getFeel().glass}))));
  if(studio)body.append(line(FEEL_TEXT.ritual,FEEL_TEXT.ritualSub,sw(f.ritual,FEEL_TEXT.ritual,()=>change({ritual:!getFeel().ritual}))));
  else body.append(line(FEEL_TEXT.greet,FEEL_TEXT.greetSub,sw(f.greet,FEEL_TEXT.greet,()=>change({greet:!getFeel().greet}))));
  const cr=line(FEEL_TEXT.confetti,FEEL_TEXT.confettiSub(f.confettiMin),sw(f.confetti,FEEL_TEXT.confetti,()=>change({confetti:!getFeel().confetti})));
  const ct=el('div','mk-feel-sounds');
  const minLabel=el('label','mk-feel-vol');const min=el('input');min.type='number';min.min='1';min.max='10000000';min.step='100';min.value=String(f.confettiMin);min.inputMode='numeric';min.dataset.feel='confettiMin';min.style.width='110px';
  min.addEventListener('change',()=>{const n=Math.round(Number(min.value));if(n>=1)change({confettiMin:n});else min.value=String(getFeel().confettiMin);});
  minLabel.append(el('span',null,FEEL_TEXT.confettiMin),min);
  ct.append(minLabel,btn(FEEL_TEXT.confettiTry,'small ghost',()=>{import('./mk-feel.js').then(m=>m.celebrate({force:true}));}));
  cr.append(ct);body.append(cr);
  if(focusId)body.querySelector(`[data-feel="${focusId}"]`)?.focus();
 }
 foot.append(btn(FEEL_TEXT.reset,'ghost',()=>{resetFeel();toast(FEEL_TEXT.saved);}),btn(FEEL_TEXT.close,'primary',()=>d.close()));
 d.append(h,el('p','mk-keys-lead',studio?FEEL_TEXT.leadStudio:FEEL_TEXT.lead),body,foot);
 const off=onFeelChange(paint);
 d.addEventListener('close',()=>{off();d.remove();if(openDialog===d)openDialog=null;});
 paint();
 document.body.append(d);openDialog=d;
 try{d.showModal();}catch{d.setAttribute('open','');}
 return d;
}
