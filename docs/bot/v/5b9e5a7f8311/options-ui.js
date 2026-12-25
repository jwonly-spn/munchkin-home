const fields = Object.fromEntries(["allAges", "allowGuest", "saveReplay", "luckyBox", "quiz", "voiceDonation"].map(key => [key, document.getElementById(key)]));
const storageKey = "spoon.broadcast-options.v1";
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const [key, input] of Object.entries(fields)) if (typeof saved?.[key] === "boolean") input.checked = saved[key];
} catch {}
// 라콜(라이브콜) 방송 모드(2026-11-28 과제 8): 라콜은 녹화(다시듣기 저장)가 안 된다 → 다시듣기 칸을 끄고 잠그고 안내를 보인다.
//  방송 전 모드 고르기 상자(과제 12)가 setOptionsMode('livecall'|그 밖)로 알린다. DJ 가 골라 둔 값(draft·저장된 값)은 지우지 않는다 — 일반 방송으로 돌아오면 그대로.
//  엔진 상태가 라콜 방송 중(broadcast.mode)이면 고른 모드와 상관없이 잠근다. 일반 방송의 동작·글은 예전 그대로.
export const LIVECALL_REPLAY_NOTE = "라콜 방송은 녹화가 안 돼요.";
let liveCallMode = false, lastState = null, lastBusy = false;
const readFields = () => Object.fromEntries(Object.entries(fields).map(([key, input]) => [key, input.checked]));
// selectedOptions: 방송 시작 본문에 실을 값(라콜 모드면 다시듣기는 늘 꺼서). draftOptions: DJ 가 골라 둔 값 그대로(프리셋 저장용 — 라콜 모드의 잠금을 프리셋에 남기지 않는다).
export function selectedOptions() { const options = readFields(); if (liveCallMode) options.saveReplay = false; return options; }
let draft = readFields();
export function draftOptions() { const options = readFields(); if (liveCallMode) options.saveReplay = draft.saveReplay; return options; }
const lockReplay = () => { if (fields.saveReplay) { fields.saveReplay.checked = false; fields.saveReplay.disabled = true; } };
for (const input of Object.values(fields)) input.addEventListener("change", () => {
  const next = readFields();
  // 라콜 모드: 다른 칸을 바꿀 때는 잠긴 다시듣기 칸(꺼짐)을 DJ 가 고른 값으로 적지 않는다. 다시듣기 칸 자신이 바뀌었으면(프리셋 불러오기 — 칸은 잠겨 있어 손으로는 못 바꾼다) 그 값을 받는다.
  if (liveCallMode && input !== fields.saveReplay) next.saveReplay = draft.saveReplay;
  draft = next;
  if (liveCallMode) lockReplay();
  try { localStorage.setItem(storageKey, JSON.stringify(draft)); } catch {}
});
export function renderOptions(state, busy) {
  lastState = state; lastBusy = busy;
  const applied = state?.broadcast?.options;
  // 방송 중(busy)에는 엔진이 알려 준 그 방송의 모드만 본다(고른 모드가 라콜로 남은 채 일반 방송이 돌아도 잠그지 않는다). 방송 전에는 고른 모드.
  const liveCall = busy ? state?.broadcast?.mode === "livecall" : liveCallMode;
  for (const [key, input] of Object.entries(fields)) {
    input.disabled = busy;
    input.checked = busy && applied ? applied[key] : draft[key];
  }
  if (liveCall) lockReplay();
  document.getElementById("broadcastOptionsHint").textContent = busy
    ? "지금 방송에 적용한 설정이에요. 다음 방송 전에 바꿀 수 있어요." + (liveCall ? " " + LIVECALL_REPLAY_NOTE : "")
    : liveCall ? "다음 방송부터 적용돼요. " + LIVECALL_REPLAY_NOTE
    : "다음 방송부터 적용돼요. 다시듣기는 시작할 때 멤버십과 공개 범위를 확인해요.";
}
// 방송 모드가 바뀌면(방송 전 상자 — 과제 12): 'livecall' 이면 다시듣기 칸을 끄고 잠근다, 그 밖이면 예전 그대로. 마지막에 그린 상태로 곧바로 다시 그린다.
export function setOptionsMode(mode) { liveCallMode = mode === "livecall"; renderOptions(lastState, lastBusy); }
