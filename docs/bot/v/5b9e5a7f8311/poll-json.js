// 디스크에 남기지 않고 현재 창에서만 재사용한다.
const replies=new Map(),paths=new Set(['/api/status','/api/live-bot','/api/live-games','/api/bot/studio/games','/api/bot/f/games/state','/api/bot/f/playroom/state','/api/bot/f/songs/state','/api/bot/f/kiugi/state']);
export async function pollJson(path,options={}){
 if((options.method??'GET')!=='GET'||!paths.has(path.split('?')[0]))return fetch(path,options);
 const prev=replies.get(path);
 const headers={...options.headers,'X-Mumu-Poll':'1',...(prev?{'If-None-Match':prev.tag}:{})};
 const r=await fetch(path,{...options,headers,cache:'no-store'});
 if(r.status===304&&prev){
  const value=structuredClone(prev.value),clock=r.headers.get('x-mumu-time');
  if(clock&&Number.isFinite(Number(clock))){
   if(path.split('?')[0]==='/api/bot/f/songs/state')value.at=Number(clock);
   if(path.split('?')[0]==='/api/bot/f/kiugi/state')value.now=Number(clock);
  }
  return {ok:true,status:200,json:async()=>value};
 }
 const tag=r.headers?.get?.('etag');
 if(!r.ok||!tag){replies.delete(path);return r;}
 const value=await r.json();
 replies.set(path,{tag,value:structuredClone(value)});
 if(replies.size>8)replies.delete(replies.keys().next().value);
 return {ok:true,status:r.status,headers:r.headers,json:async()=>value};
}
