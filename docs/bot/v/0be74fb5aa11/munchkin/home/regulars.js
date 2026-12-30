// 먼치킨 청취자 화면의 단골(2026-12-24): DJ가 직접 고른 분이에요. 무무처럼 30일 넘게 온 분도 단골 칸에 같이 나와요(people-find.js). 그분은 빼도 그대로 단골이라 고르고 빼는 단추를 보이지 않아요.
//  고른 목록은 옛 화면의 ☆와 같은 자리(focused-chat.js, 이 PC)라 전에 고른 분이 그대로 보여요. 새 번호만 고를 수 있어요.
import {focusStore,forgetPerson,markIndex,matchTags,setFocusScope} from '../../focused-chat.js';
import {ico} from '../../bbang/icons.js';

const OPEN=9_000_000_000_000,person=p=>({tag:'jl-'+(p.id-OPEN),aka:[],nickname:p.nickname});
export const useRegulars=account=>{setFocusScope('open',account);};
// 목록을 한 번 그리는 동안은 저장한 자리를 한 번만 읽어요(청취자가 많아도 안 느려지게)
let seen=null;const chosen=()=>{if(!seen){const marks=focusStore().marks();seen={marks,index:markIndex(marks)};queueMicrotask(()=>{seen=null;});}return seen;};
export const isRegular=p=>p.id>OPEN&&matchTags(chosen().marks,person(p),chosen().index).length>0;
export const regularButton=(p,btn)=>p.id>OPEN&&!(p.days>=30)?btn('star',ico('Star')+(isRegular(p)?'단골에서 빼기':'단골로 고르기'),'soft',`aria-pressed="${isRegular(p)}"`):'';
export const toggleRegular=p=>{seen=null;return focusStore().toggle(person(p));};
// 기록을 지운 분은 단골 목록에서도 빼요
export const forgetRegular=p=>{seen=null;return p.id>OPEN&&forgetPerson(person(p).tag);};
