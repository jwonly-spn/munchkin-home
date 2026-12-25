// 좋아요·하트·팔로우 감사 기본 글(2026-12-21 지원 님 "응, 켜 둬"): 입장 인사만 하고 좋아요에는 조용하던 일을 막는다.
// 엔진(engine/bbang-bot.mjs)과 봇 화면(screens/bot.js)이 같은 글을 쓴다. DJ가 글을 적은 칸이나 '안 쓰기'로 둔 칸은 건드리지 않는다.
export const THANK_DEFAULTS=Object.freeze({like:'{nickname}님 좋아요 고마워요',heart:'💗 {nickname}님 하트 {count}개 고마워요',follow:'{nickname}님 팔로우 고마워요'});
export const written=rows=>!!rows?.some(r=>String(r?.text??r?.response??'').trim()||r?.audioData);
// 인사나 감사를 켠 봇만 기본 글로 답한다. 애청지수·놀이만 켠 방송에는 새 말을 시작하지 않는다.
export const thanksReady=quick=>!!(quick?.greeting||quick?.thanks||quick?.autoGroups?.some(k=>k==='autoSettings'||k==='thankSettings'));
