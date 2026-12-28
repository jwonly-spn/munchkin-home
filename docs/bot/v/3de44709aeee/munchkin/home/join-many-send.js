// 옛 기록 한 번에 잇기 · 되돌리기를 열 명씩 나눠 보내요(2026-12-24). join-many.js 가 불러요.
//  쉰 명을 한 번에 보내면 휴대폰 서버가 기다리는 10초를 넘어, 다 이었는데도 실패로 보일 수 있어요.
//  한 묶음을 이으면 목록이 바뀌어서, 다음 묶음은 새 목록에서 고유닉으로 다시 찾아요(번호만 믿으면 다른 사람과 이을 수 있어요).
export const STEP=10;
const CHANGED='그 사이 기록이 바뀌었어요. 다시 골라 주세요.';

/** pairs: [{tag 옛 고유닉, from 옛 번호, to 새 번호}] → [{to, tag, ok, waiting?, error?}] 하나도 못 보냈으면 오류를 그대로 던져요 */
export async function sendJoins(request,generation,pairs,tell=()=>{}){
  const results=[];
  for(let i=0;i<pairs.length;i+=STEP){
    const part=pairs.slice(i,i+STEP),bad=error=>({to,tag})=>({to,tag,ok:false,error});
    tell(i,pairs.length);
    let go=part;
    try{
      if(i){
        const now=await request('directory'),old=new Map(now.rows.filter(p=>p.join?.side==='old').map(p=>[p.tag,p.number])),news=new Set(now.rows.filter(p=>p.join?.side==='new').map(p=>p.number));
        generation=now.generation;
        go=part.filter(p=>old.has(p.tag)&&news.has(p.to)).map(p=>({...p,from:old.get(p.tag)}));
        results.push(...part.filter(p=>!old.has(p.tag)||!news.has(p.to)).map(bad(CHANGED)));
        if(!go.length)continue;
      }
      results.push(...(await request('join-many',{generation,pairs:go.map(({from,to})=>({from,to}))})).results);
    }catch(error){
      // 답을 못 받아도 이어졌을 수 있어요. 목록에서 정말 이어졌는지 봐요
      const now=await request('directory').catch(()=>null),linked=p=>now?.rows.some(x=>x.number===p.to&&x.tag===p.tag&&x.unlink);
      const found=go.filter(linked);
      if(!results.some(r=>r.ok)&&!found.length)throw error;
      results.push(...found.map(({to,tag})=>({to,tag,ok:true})),...go.filter(p=>!found.includes(p)).map(bad(error.message)),...pairs.slice(i+STEP).map(bad('앞에서 멈춰서 아직 잇지 않았어요.')));
      break;
    }
  }
  return results;
}

/** people: [{number, tag}] → [{number, tag, ok, short?, error?}] */
export async function sendSplits(request,people,tell=()=>{}){
  const results=[];
  for(let i=0;i<people.length;i+=STEP){
    const part=people.slice(i,i+STEP);
    tell(i,people.length);
    try{results.push(...(await request('split-many',{people:part})).results);}
    catch(error){
      const now=await request('directory').catch(()=>null),left=p=>!now||now.rows.some(x=>x.number===p.number&&x.tag===p.tag&&x.unlink);
      if(!results.some(r=>r.ok)&&part.every(left))throw error;
      results.push(...part.map(p=>left(p)?{...p,ok:false,error:error.message}:{...p,ok:true}),...people.slice(i+STEP).map(p=>({...p,ok:false,error:'앞에서 멈춰서 아직 되돌리지 않았어요.'})));
      break;
    }
  }
  return results;
}
