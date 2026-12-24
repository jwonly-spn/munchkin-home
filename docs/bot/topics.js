// Verified against the installed ZIZI 1.4.18 category table (name / val).
export const LIVE_TOPICS = Object.freeze([
  ["asmr", "ASMR"], ["chat", "그냥 수다"], ["daily", "일상"],
  ["game", "게임"], ["healing", "힐링"], ["humor", "유머"],
  ["love", "썸 · 연애"], ["music", "노래"], ["study", "공부"],
  ["together", "방송같이하기"], ["voiceacting", "목소리연기"],
  ["worries", "고민"], ["tikitaka", "티키타카"], ["book", "책 · 낭독"],
  ["sport", "스포츠"], ["netflix", "넷플릭스"], ["fangirl", "덕질"],
  ["playlist", "플리"], ["makefriend", "친구 만들기"], ["newdj", "신입DJ"],
  ["iteconomy", "IT · 경제"], ["school", "학교"], ["work", "직장"]
].map(([id, label]) => Object.freeze({ id, label })));

export function requireLiveTopic(id) {
  const topic = LIVE_TOPICS.find((item) => item.id === id);
  if (!topic) throw new Error("방송 주제(토픽)를 하나 선택해 주세요.");
  return topic;
}
