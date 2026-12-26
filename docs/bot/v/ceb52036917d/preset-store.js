import { normalizeLiveTags, formatLiveTags } from "./live-tags.js";

const OPTION_KEYS = ["allAges", "allowGuest", "saveReplay", "luckyBox", "quiz", "voiceDonation"];
const MAX_PRESETS = 3;
// 프리셋·마지막 방송의 해시태그(2026-11-14): 틀린 것이 저장돼 있으면(예전 판·손으로 고친 저장소) 비운다
const safeTags = (value) => { try { return normalizeLiveTags(value ?? []); } catch { return []; } };

function text(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function presetStorageKey(accountId) {
  if (!Number.isInteger(Number(accountId)) || Number(accountId) <= 0) throw new Error("Spoon 계정을 먼저 연결해 주세요.");
  return `spoon.broadcast-presets.v1.${Number(accountId)}`;
}

export function normalizePreset(input) {
  const name = text(input?.name, 20);
  const title = text(input?.title, 30);
  const type = Number(input?.type);
  const goalEnabled = input?.goal?.enabled === true;
  const goalTitle = text(input?.goal?.title, 10);
  const goalCount = Number(input?.goal?.count);
  if (!name) throw new Error("프리셋 이름을 입력해 주세요.");
  if (!title) throw new Error("방송 제목을 입력해 주세요.");
  if (![0, 1, 3].includes(type)) throw new Error("공개 범위를 확인해 주세요.");
  if (!text(input?.topic, 40)) throw new Error("방송 주제(토픽)를 선택해 주세요.");
  if (goalEnabled && (!goalTitle || !Number.isInteger(goalCount) || goalCount < 10 || goalCount > 100000)) throw new Error("Spoon 목표를 확인해 주세요.");
  return {
    id: text(input?.id, 80) || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    ...(Number.isInteger(input.slot)&&input.slot>=0&&input.slot<MAX_PRESETS?{slot:input.slot}:{}),
    name, title, notice: typeof input?.notice === "string" ? input.notice.slice(0, 100) : "", tags: safeTags(input?.tags),
    device: text(input?.device, 300), type, topic: text(input.topic, 40),
    goal: { enabled: goalEnabled, title: goalTitle, count: goalEnabled ? goalCount : 0 },
    options: Object.fromEntries(OPTION_KEYS.map((key) => [key, key==='allAges'?input?.options?.[key]!==false:input?.options?.[key]===true])),
    planKey: type === 3 ? text(input?.planKey, 200) : "",
    updatedAt: Number.isFinite(Number(input?.updatedAt)) ? Number(input.updatedAt) : Date.now()
  };
}

export function readPresets(storage, accountId) {
  try {
    const parsed = JSON.parse(storage.getItem(presetStorageKey(accountId)) || "[]");
    if (!Array.isArray(parsed)) return [];
    const result = [];
    for (const item of parsed.slice(0, MAX_PRESETS)) try { result.push(normalizePreset(item)); } catch {}
    return result;
  } catch { return []; }
}

export function writePresets(storage, accountId, presets) {
  const normalized = presets.slice(0, MAX_PRESETS).map(normalizePreset);
  storage.setItem(presetStorageKey(accountId), JSON.stringify(normalized));
  return normalized;
}

// 기본 프리셋(2026-11-14 사용자 "매번 설정할 때 기록 불러오기 덮어쓰기 하잖아. 기본으로 설정도 하나 만들자 별표 버튼 같은거 —
// 선택 해놓으면 껐다 켜도 그걸로 돼있는거야"): 계정마다 프리셋 하나의 id 를 기억해 두고, 송출을 켤 때 그 프리셋을 저절로 불러온다.
// 저장소를 못 쓰면 조용히 넘어간다(기본 없음).
export function defaultPresetKey(accountId) { return `${presetStorageKey(accountId)}.default`; }
export function readDefaultPreset(storage, accountId) {
  try { const id = storage?.getItem(defaultPresetKey(accountId)); return typeof id === "string" && id.length <= 80 ? id : ""; } catch { return ""; }
}
export function writeDefaultPreset(storage, accountId, id) {
  try {
    const key = defaultPresetKey(accountId);
    if (id) storage?.setItem(key, String(id).slice(0, 80)); else storage?.removeItem(key);
    return true;
  } catch { return false; }
}

// 마지막 방송 제목(2026-10-20 1.0.0 준비 W5): 예전에는 제목 칸이 늘 "송출 테스트"로 채워져 있어 프리셋을 안 쓰는 DJ 가 그 제목으로
// 실제 방송을 시작할 수 있었다. 이제 방송을 시작한 제목을 이 PC 의 화면 저장소에 두고 다음에 켤 때 채운다(없으면 빈 칸 — 제목을 적어야 시작 단추가 켜진다).
// 이 PC 하나에 하나(계정마다 따로 두지 않는다 — 제목 칸은 계정을 잇기 전에 채운다). 저장소를 못 쓰면(막힘·가득 참) 조용히 넘어간다.
export const LAST_TITLE_KEY = "spoon.broadcast-last-title.v1";
export const TITLE_MAX = 30;
export function readLastTitle(storage) {
  try {
    const value = storage?.getItem(LAST_TITLE_KEY);
    const title = typeof value === "string" ? value.trim() : "";
    return title && title.length <= TITLE_MAX ? title : "";
  } catch { return ""; }
}
export function rememberTitle(storage, title) {
  const value = typeof title === "string" ? title.trim() : "";
  if (!value || value.length > TITLE_MAX) return false;
  try { storage?.setItem(LAST_TITLE_KEY, value); return true; } catch { return false; }
}
// 마지막 방송 해시태그(2026-11-14): 제목처럼 이 PC 에 하나 — 다음에 켜면 해시태그 칸을 채운다
export const LAST_TAGS_KEY = "spoon.broadcast-last-tags.v1";
export function readLastTags(storage) {
  try { return formatLiveTags(safeTags(JSON.parse(storage?.getItem(LAST_TAGS_KEY) || "[]"))); } catch { return ""; }
}
export function rememberTags(storage, tags) {
  try { storage?.setItem(LAST_TAGS_KEY, JSON.stringify(safeTags(tags))); return true; } catch { return false; }
}
// 방송 시작 확인 창 글: 제목을 맨 위에 보여 준다(다른 방송 제목으로 실제 방송을 열지 않게)
//  라콜 방송(mode 'livecall' — 2026-11-28)이면 한 줄 더: 베타 · 게스트 수 · 녹화 안 됨. 일반 방송 글은 예전 그대로.
export const LIVECALL_CONFIRM_LINE = "라콜 방송(베타) · 게스트 최대 8명 · 녹화 안 됨";
export function startConfirmText({ title, topic, visibility, tags = [], mode }) {
  const tagLine = formatLiveTags(tags);
  return `방송 제목: ${String(title ?? "").trim()}\n${tagLine ? `해시태그: ${tagLine}\n` : ""}방송 주제(토픽): ${topic}\n공개 범위: ${visibility}\n${mode === "livecall" ? `${LIVECALL_CONFIRM_LINE}\n` : ""}방송을 지금 시작할까요?`;
}

// 방송 종료 확인 창 글(2026-11-06): 예전에는 "방송 종료"를 누르면 묻지 않고 바로 끝났다(맨 위 줄 단추라 방송 중에 잘못 누르기 쉽다).
// 연결이 끊겨 방송 번호를 모를 때도 종료 요청 전에는 확인한다.
export function stopNeedsConfirm(state) {
  const s = state?.broadcast?.state;
  return Boolean(state?.startInProgress) || s === "streaming" || s === "starting" || s === "failed";
}
export function stopConfirmText({ title } = {}) {
  const name = String(title ?? "").trim();
  return `${name ? `방송 제목: ${name}\n` : ""}방송을 끝낼까요?\n끝내면 청취자에게도 방송이 바로 끝나요. 다시 시작하면 새 방송이 돼요.`;
}

export { MAX_PRESETS };
