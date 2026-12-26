// 채팅 단어 색칠(2026-12-12 대격변 묶음 3 — 기획서 "내가 정한 단어, 물음표 채팅, !명령어 채팅을 색으로 나눠요").
// 봇 프로그램의 방송 채팅 칸(bot-chat-ui.js)에서 청취자 줄만 세 가지로 나눈다: 내 단어(DJ 가 정한 낱말이 들어 있음) · 질문(물음표) · 명령(! 로 시작).
//  색만으로 나누지 않는다 — 줄 왼쪽 띠 색 + 이름 옆 작은 글자 표("단어"·"질문"·"명령") + 맞은 낱말은 밑줄 칠(<mark>).
// 설정은 이 PC 에만(localStorage 'jun-chat-paint' — 켜기·끄기, 세 가지 각각, 낱말 목록). 채팅 글·청취자 이름은 어디에도 저장하지 않는다(고르는 것은 화면 안에서만).
// 위쪽(PAINT_DEFAULTS·cleanPaint·paintOf·splitHits·readPaint·writePaint)은 문서 없이 돈다(노드 시험에서 바로 부른다).

import {savedText} from './where-saved.js';
export const PAINT_KEY='jun-chat-paint',PAINT_WORDS_MAX=20,PAINT_WORD_LEN=20;
// 처음 값(작은 선택 — 추천안): 켬 · 질문·명령 색칠 켬 · 내 단어는 비어 있음(DJ 가 적어야 칠해진다)
export const PAINT_DEFAULTS=Object.freeze({on:true,word:true,ask:true,cmd:true,words:Object.freeze([])});
// 줄 종류: 이름표 글 · 설명
export const PAINT_KINDS=Object.freeze({word:{tag:'단어',label:'내가 정한 단어'},ask:{tag:'질문',label:'물음표 채팅'},cmd:{tag:'명령',label:'!명령어 채팅'}});

const word=v=>String(v??'').normalize('NFC').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,PAINT_WORD_LEN);
// 낱말 목록: 쉼표·줄바꿈으로 나눈 글 또는 배열 → 겹치지 않는 낱말 20개까지(대소문자 무시)
export function cleanWords(v){
 const list=Array.isArray(v)?v:String(v??'').split(/[,，\n]/);
 const out=[],seen=new Set();
 for(const raw of list){const w=word(raw);const k=w.toLocaleLowerCase('ko-KR');if(!w||seen.has(k))continue;seen.add(k);out.push(w);if(out.length>=PAINT_WORDS_MAX)break;}
 return out;
}
export function cleanPaint(v){
 const o=v&&typeof v==='object'?v:{};
 const flag=(k)=>typeof o[k]==='boolean'?o[k]:PAINT_DEFAULTS[k];
 return{on:flag('on'),word:flag('word'),ask:flag('ask'),cmd:flag('cmd'),words:cleanWords(o.words)};
}
export function readPaint(storage){try{const raw=storage?.getItem(PAINT_KEY);return cleanPaint(raw?JSON.parse(raw):null);}catch{return cleanPaint(null);}}
export function writePaint(storage,v){const c=cleanPaint(v);try{storage?.setItem(PAINT_KEY,JSON.stringify(c));}catch{}return c;}

// 채팅 한 줄을 어느 종류로 칠할까 → {kind:'word'|'ask'|'cmd'|null, hits:[맞은 낱말]}. 차례: 내 단어 → 명령 → 질문
//  (명령이 먼저: "!신청곡 별 헤는 밤?" 같은 명령은 명령으로 본다)
export function paintOf(text,cfg=PAINT_DEFAULTS){
 const c=cfg&&cfg.words&&Array.isArray(cfg.words)?cfg:cleanPaint(cfg);
 const t=String(text??'');
 if(!c.on||!t.trim())return{kind:null,hits:[]};
 if(c.word&&c.words.length){
  const low=t.toLocaleLowerCase('ko-KR'),hits=c.words.filter(w=>low.includes(w.toLocaleLowerCase('ko-KR')));
  if(hits.length)return{kind:'word',hits};
 }
 const s=t.trimStart();
 if(c.cmd&&/^[!！]\S/.test(s))return{kind:'cmd',hits:[]};
 if(c.ask&&/[?？]/.test(t))return{kind:'ask',hits:[]};
 return{kind:null,hits:[]};
}
// 글을 맞은 낱말 자리에서 나눈다 → [{text, hit:boolean}] (겹치면 먼저 나온 긴 낱말)
export function splitHits(text,hits){
 const t=String(text??''),low=t.toLocaleLowerCase('ko-KR'),ws=[...new Set(hits||[])].filter(Boolean).sort((a,b)=>b.length-a.length);
 if(!ws.length||!t)return[{text:t,hit:false}];
 const out=[];let i=0,plain='';
 while(i<t.length){
  const w=ws.find(x=>low.startsWith(x.toLocaleLowerCase('ko-KR'),i));
  if(w){if(plain){out.push({text:plain,hit:false});plain='';}out.push({text:t.slice(i,i+w.length),hit:true});i+=w.length;}
  else{plain+=t[i];i++;}
 }
 if(plain)out.push({text:plain,hit:false});
 return out;
}

// ── 화면(채팅 칸 안의 [색칠] 단추와 작은 설정 칸) ──
// doc·storage·onChange(cfg) 를 받아 {button, panel, get(), set()} 을 돌려준다. 창이 여럿이어도 같은 PC 저장값을 따른다(storage 사건).
export function mountPaintTools({doc,storage,win=null,onChange=()=>{}}){
 let cfg=readPaint(storage),open=false;
 const node=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const button=node('button','bc-paint-btn','색칠');button.type='button';button.title='질문·명령어·내가 정한 단어를 색으로 나눠요';
 button.setAttribute('aria-expanded','false');
 const panel=node('div','bc-paint-panel');panel.hidden=true;panel.setAttribute('role','group');panel.setAttribute('aria-label','채팅 색칠 설정');
 const id='bc-paint-'+Math.random().toString(36).slice(2,8);button.setAttribute('aria-controls',id);panel.id=id;
 const top=node('label','bc-paint-row bc-paint-main'),onBox=node('input');onBox.type='checkbox';top.append(onBox,node('b','', '채팅 색칠 켜기'));
 const kinds=node('div','bc-paint-kinds'),boxes={};
 for(const k of ['word','ask','cmd']){const l=node('label','bc-paint-row'),b=node('input');b.type='checkbox';boxes[k]=b;const tag=node('span','bc-paint-tag',PAINT_KINDS[k].tag);tag.dataset.paint=k;l.append(b,tag,node('span','',PAINT_KINDS[k].label));kinds.append(l);}
 const wl=node('label','bc-paint-wl','내가 정한 단어 (쉼표로 나눠요 · 20개까지)'),words=node('input','bc-paint-words');words.type='text';words.id=id+'-w';wl.htmlFor=words.id;words.maxLength=PAINT_WORDS_MAX*(PAINT_WORD_LEN+2);words.placeholder='예: 생일, 축하, 노래';
 const save=node('button','bc-paint-save','단어 저장');save.type='button';
 const wrow=node('div','bc-paint-wrow');wrow.append(words,save);
 const note=node('p','bc-paint-note',savedText('이 PC 에만 저장해요. 채팅 글은 저장하지 않아요.','device'));
 panel.append(top,kinds,wl,wrow,note);
 function paint(){
  onBox.checked=cfg.on;for(const k of Object.keys(boxes)){boxes[k].checked=cfg[k];boxes[k].disabled=!cfg.on;}
  if(doc.activeElement!==words)words.value=cfg.words.join(', ');words.disabled=!cfg.on||!cfg.word;save.disabled=words.disabled;
  button.setAttribute('aria-pressed',String(cfg.on));button.dataset.on=cfg.on?'1':'';
 }
 const apply=next=>{cfg=writePaint(storage,next);paint();onChange(cfg);};
 onBox.addEventListener('change',()=>apply({...cfg,on:onBox.checked}));
 for(const k of Object.keys(boxes))boxes[k].addEventListener('change',()=>apply({...cfg,[k]:boxes[k].checked}));
 const saveWords=()=>{apply({...cfg,words:cleanWords(words.value)});words.value=cfg.words.join(', ');};
 save.addEventListener('click',saveWords);
 // Enter 로 저장(한글 조합 중 Enter 는 넘긴다)
 words.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();saveWords();}});
 button.addEventListener('click',()=>{open=!open;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open)onBox.focus?.();});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();open=false;panel.hidden=true;button.setAttribute('aria-expanded','false');button.focus?.();}});
 win?.addEventListener?.('storage',e=>{if(e.key===PAINT_KEY||e.key===null){cfg=readPaint(storage);paint();onChange(cfg);}});
 paint();
 return{button,panel,get:()=>cfg,set:apply};
}
