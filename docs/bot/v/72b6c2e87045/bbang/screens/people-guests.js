// 아직 무무에 오지 않은 먼치킨 봇 청취자(2026-12-22 지원 님 "가장 중요한건 그 키우기랑 애청지수 뭐 인생게임 그거 다 복원하는거야").
//  봇 기록 그대로 보여 주기만 하고 고칠 수 없다. 방송에 들어오면 저절로 이어져 위 목록으로 옮겨 간다. 번호는 화면에서만 쓰는 음수다.
import {ico} from '../icons.js';
import {esc} from '../ui/common.js';
import {indexPeople,key,match} from './people-find.js';
const fmt=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'—';
const photo=p=>/^(?:https:\/\/|data:image\/|\/(?!\/))/i.test(p.profileUrl||'')?`<img loading="lazy" referrerpolicy="no-referrer" src="${esc(p.profileUrl)}" alt="">`:'';
export const face=p=>`<span class="avatar tone${Math.abs(p.number)%5}" aria-hidden="true">${esc(Array.from(p.nickname||p.tag||'')[0])||ico('Cat')}${photo(p)}</span>`;
export const guestRows=list=>indexPeople((list||[]).map((g,i)=>({...g,number:-1-i,guest:true,history:[]})));
// 목록 끝에 붙일 사람: 순위에서는 그 값이 많은 차례
export function guestsFor(list,q,field){
 const text=key(q),rows=list.filter(p=>match(p,text));
 return field?rows.filter(p=>p[field]>0).sort((a,b)=>b[field]-a[field]):rows;
}
export const guestName=p=>esc(p.nickname||p.tag||'청취자');
export function guestDetail(p){
 const items=[['포인트',p.points,' P'],['통장 스푼',p.balance,'스푼'],['복권',p.lotto,'장'],['애청지수',p.total,'점']];
 const more=[p.level?'애청지수 '+fmt(p.level)+'레벨':'',p.tickets?'룰렛권 '+fmt(p.tickets)+'장':'',p.monsters?'키우기 몬스터 '+fmt(p.monsters)+'마리':'',p.life?'인생게임 기록 있음':''].filter(Boolean);
 return `<div class="row pHead">${face(p)}<div class="grow"><h2>${guestName(p)}</h2><small>고유닉　${p.tag&&!p.tag.startsWith('jl-')?'@'+esc(p.tag):'—'}</small></div></div>
  <div class="pWallet" role="group" aria-label="먼치킨 봇에 있던 기록">${items.map(([name,n,unit])=>`<div class="walletEntry"><small>${name}</small><strong>${fmt(n||0)}${unit}</strong></div>`).join('')}</div>
  ${more.length?`<p>${more.join('　·　')}</p>`:''}
  <p>먼치킨 봇에 있던 기록이에요.<br>방송에 들어오면 저절로 이어져요.</p>`;
}
