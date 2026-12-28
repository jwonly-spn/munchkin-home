// 음성 명령이 알아듣는 말(2026-12-12 대격변 묶음 8 — 기획서 "버튼을 누르는 동안만 "퀴즈 시작", "신청곡 다음"이라고 말해요").
// 한 곳에서만 정한다: 본체(desktop/voice-command.cjs — 알아들을 말 목록을 음성 모델에 주고, 들은 말을 일로 바꾼다)와
//  화면(public/voice-ui.js — "이렇게 말해요" 목록)이 이 파일을 같이 쓴다.
// 하는 일은 바로 버튼 판과 같은 표(board-scenes.js QUICK_ACTIONS)의 단추만 — POST /api/bot/cards/act {key,act}(지금 할 수 있는 일만, 청취자 !명령을 대신 치지 않음).
// 빼는 것(먼치킨 원칙 6 "실수해도 괜찮다" · 단축키 지도 규칙 4): 보상·포인트가 나가는 일(팀전 끝내기 · 사탕·젤리 대결 · 럭키 드로우 자동)과 박제판 배사.
// 말(say)은 음성 모델의 낱말장에 있는 낱말을 띄어 쓴 것 — 모델이 이 말들 가운데서만 고르게 한다(grammar). 목록 밖 말은 '[unk]'(못 알아들음).
import {QUICK_ACTIONS} from './board-scenes.js';

export const VOICE_WORDS=Object.freeze([
 {key:'games',act:'chosung',say:['초성 퀴즈 시작','퀴즈 시작','초성 시작']},
 {key:'games',act:'updown',say:['업다운 시작']},
 {key:'games',act:'skip',say:['문제 넘겨','다음 문제']},
 {key:'games',act:'stop',say:['게임 끝','퀴즈 끝']},
 {key:'ox',act:'start',say:['오엑스 시작']},
 {key:'ox',act:'next',say:['오엑스 다음']},
 {key:'ox',act:'stop',say:['오엑스 끝']},
 {key:'lucky',act:'start',say:['럭키 드로우 시작']},
 {key:'lucky',act:'next',say:['럭키 드로우 다음']},
 {key:'lucky',act:'stop',say:['럭키 드로우 끝']},
 {key:'pick',act:'start',say:['뽑기판 시작']},
 {key:'pick',act:'status',say:['뽑기판 알려 줘']},
 {key:'gauge',act:'start',say:['하트 게이지 시작']},
 {key:'teams',act:'start',say:['팀전 시작']},
 {key:'stock',act:'board',say:['시세판 보여 줘']},
 {key:'stock',act:'news',say:['뉴스 보여 줘']},
 {key:'songs',act:'next',say:['다음 곡','다음 노래','신청곡 다음']},
 {key:'songs',act:'open',say:['신청 마감','신청 열어']},
 {key:'sound',act:'stop',say:['소리 꺼','소리 정지']},
].map(w=>Object.freeze({...w,say:Object.freeze([...w.say])})));
// 5초 안에 "취소"라고 하면 미뤄 둔 일을 하지 않는다(되돌리기 띠의 [되돌리기]와 같다)
export const VOICE_CANCEL=Object.freeze(['취소','되돌려']);
export const VOICE_UNKNOWN='[unk]';

const LABEL=new Map(QUICK_ACTIONS.map(([k,a,l])=>[k+':'+a,l]));
// 말 → 일. 띄어쓰기는 보지 않는다(모델이 "다음곡"으로 줘도 같다).
const squash=t=>String(t||'').replace(/\s+/g,'').trim();
const BY_SAY=new Map();
for(const w of VOICE_WORDS)for(const s of w.say)BY_SAY.set(squash(s),w);
const CANCEL=new Set(VOICE_CANCEL.map(squash));

// 모델에 줄 말 목록(JSON 글로 줄 배열) — 일 말 + 취소 말 + 못 알아들음
export function voiceGrammar(){return[...new Set([...VOICE_WORDS.flatMap(w=>w.say),...VOICE_CANCEL,VOICE_UNKNOWN])];}
// 들은 글 → {kind:'act', key, act, label, said} | {kind:'cancel', said} | {kind:'none', said}
//  모델이 목록 밖 소리를 '[unk]' 로 섞어 줄 수 있다("[unk] 다음 곡") — [unk] 를 빼고도 목록의 말과 똑같을 때만 일로 본다.
export function matchVoice(text){
 const said=String(text||'').replace(/\[unk\]/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
 const k=squash(said);
 if(!k)return{kind:'none',said:''};
 if(CANCEL.has(k))return{kind:'cancel',said};
 const w=BY_SAY.get(k);
 if(!w)return{kind:'none',said};
 return{kind:'act',key:w.key,act:w.act,label:LABEL.get(w.key+':'+w.act)||w.say[0],said};
}
// 화면 "이렇게 말해요" 목록: [{label, say:[…]}] (바로 버튼 이름 + 말)
export function voiceList(){return VOICE_WORDS.map(w=>({key:w.key,act:w.act,label:LABEL.get(w.key+':'+w.act)||w.say[0],say:[...w.say]}));}
