import {has} from '../look-name.js';
import {ask,notify} from '../ui/common.js';
import {botNumber,canPick,nameTag} from '../ui/person-key.js';
// 청취자 → 더 보기 → 통계에서 빼기(people.js 에서 나눴다 — 화면 파일 5만 바이트 아래로)
export async function excludePerson(p,{config,active,save}){
 // 봇: 고유닉도 번호도 없으면 적을 이름이 없다. 말없이 끝내지 않고 까닭을 보여 준다
 if(!canPick(p))return notify(has.air?'고유닉이 없는 청취자예요. 방송에 한 번 들어오면 뺄 수 있어요.':'고유닉도 번호도 없는 청취자예요. 방송에 한 번 들어오면 뺄 수 있어요.');
 const tags=new Set(config.presenceIgnoreTags||[]),ids=new Set(config.presenceIgnoreIds||[]),number=botNumber(p);
 // 봇: 예전에 번호로 적어 둔 것도 같은 사람이다
 const mine=t=>t===p.tag||!!number&&botNumber({tag:t})===number,excluded=ids.has(p.id)||[...tags].some(mine);
 if(!await ask('통계에서 빼기',nameTag(p,'@')+(excluded?' 님을 통계에 다시 넣을까요?':' 님을 통계에서 뺄까요?'),'확인')||!active())return;
 for(const t of [...tags])if(mine(t))tags.delete(t);
 if(excluded)ids.delete(p.id);
 // 옛 기록뿐인 사람의 번호는 화면에서만 쓴다. 고유닉으로 적어야 봇이 알아본다
 else if(!has.air&&p.old)tags.add(p.tag);
 else ids.add(p.id);
 await save({...config,presenceIgnoreIds:[...ids],presenceIgnoreTags:[...tags]});
 if(active())notify('저장했어요.');
}
