import {has} from '../look-name.js';
// 청취자 한 사람을 고를 수 있는지, 뭐라고 부를지, 설정에 어떻게 적을지는 여기에서만 정한다(2026-12-23).
//  무무의 청취자는 고유닉이 있어야 고를 수 있다. 봇의 새 청취자는 고유닉이 없고 번호로만 알아본다(tag 가 비어 있다).
//  봇 엔진은 그 사람을 jl-번호로 적는다. jl- 은 이 PC 안의 이름이라 화면에는 늘 #번호로 보인다.
const BASE=9_000_000_000_000,END=10_000_000_000_000,MACHINE=/^@?jl-(\d{1,15})$/i;
const inTag=tag=>{const n=MACHINE.exec(tag||'')?.[1];return n?Number(n):0;};
const inId=id=>Number.isSafeInteger(id)&&id>BASE&&id<END?id-BASE:0;
// 봇이 준 번호(무무와, 옛 기록뿐인 사람은 0)
export const botNumber=p=>has.air||!p?0:inId(p.id)||inTag(p.tag);
const realTag=p=>has.air||!inTag(p?.tag)?p?.tag:null;
export const canPick=p=>has.air?!!p?.tag:!!(realTag(p)||botNumber(p));
// 화면에 보일 이름표: 고유닉이 있으면 고유닉(앞에 at), 없으면 봇 번호, 그것도 없으면 빈 글
export const nameTag=(p,at='')=>realTag(p)?at+realTag(p):botNumber(p)?'#'+botNumber(p):'';
// 엔진에 넘기는 이름(미리보기 · 시험): 실제 방송과 같게 채워진다
export const engineTag=p=>realTag(p)||(botNumber(p)?'jl-'+botNumber(p):p?.tag);

// 지정 인사 한 줄이 이 사람의 것인가. 봇은 청취자 화면이 적은 줄(spoonId)과 번호로 적힌 옛 줄도 같은 사람으로 본다
export const ownsRow=(p,row)=>has.air?(row.studioNumber?+p.number===+row.studioNumber:p.tag===row.tag):
 row.spoonId!=null?p.id===row.spoonId:inTag(row.tag)?botNumber(p)===inTag(row.tag):!!row.tag&&p.tag===row.tag;
// 청취자 목록에 없는 사람의 줄
export function rowPerson(row){
 if(has.air)return {number:row.studioNumber,tag:row.tag,nickname:row.studioNumber?'#'+row.studioNumber:'@'+row.tag};
 const p={id:row.spoonId,tag:row.tag},n=botNumber(p);
 return n?{id:BASE+n,number:n,tag:realTag(p)??null,nickname:'#'+n}:{tag:row.tag,nickname:'@'+row.tag};
}
// 새 줄에 적을 사람. 봇은 청취자 화면의 [지정 인사]와 같은 모양이다
export const rowKey=p=>has.air?{tag:p.tag,studioNumber:p.number}:{...(botNumber(p)?{spoonId:BASE+botNumber(p)}:{}),tag:engineTag(p)};
export function bindRow(row,p){
 if(has.air){row.tag=p.tag;if(p.number)row.studioNumber=p.number;}
 else if(!ownsRow(p,row))Object.assign(row,rowKey(p));
}
