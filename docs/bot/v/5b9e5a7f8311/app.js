import {pollJson} from './poll-json.js';
import {managerAvailability} from './manager-availability.js';
import { setupChatTools } from "./chat-tools.js";
import { setupUpdates } from "./update-ui.js";
import { setupLiveGames } from "./live-games.js";
import { setupStudioTools } from "./studio-tools.js";
import { confirmAction, askName, tell } from "./dialogs.js";
import { setupWindowTools, setupCompactChat } from "./window-tools.js";
import { setupLiveDashboard } from "./live-dashboard-ui.js";
import { LIVE_TOPICS, requireLiveTopic } from "./topics.js";
import { installTopicFold } from "./topic-fold.js";
import { normalizeLiveNotice } from "./notice.js";
import { normalizeLiveTags, formatLiveTags, LIVE_TAG_MAX } from "./live-tags.js";
import { selectedOptions, renderOptions, draftOptions, setOptionsMode } from "./options-ui.js";
import { setupChat, insertChatDraft } from "./chat-ui.js";
// 시청 화면 위 팝업 알림(2026-11-17 A6): 후원·팔로우·구독 … 과 소리 끊김. 고르기는 톱니·⋯ 메뉴.
import { setupPopups } from "./popup-controller.js";
import { MAX_PRESETS, normalizePreset, readPresets, writePresets, readDefaultPreset, writeDefaultPreset, readLastTitle, rememberTitle, readLastTags, rememberTags, startConfirmText, stopNeedsConfirm, stopConfirmText } from "./preset-store.js";
import { setupStudioSide } from "./studio-program.js";
import { setupLiveAlerts, liveElapsed } from "./live-alerts.js";
import { lcdModel, paintLcd, stopSummary } from "./studio-lcd.js";
import { prepRows, paintPrep } from "./wg-studio-left.js";
import { backgroundTile, backgroundAddTile, backgroundGroupPick } from "./bg-board.js";
import { bgHotkeyIndex, isTypingElement } from "./bg-hotkeys.js";
import { mountStudioPass } from "./pass-ui.js";
import { enterKey } from "./calm-ui.js";
import { runRitual } from "./mk-ritual.js"; // 방송 시작 의식(대격변 묶음 1 — 확인 뒤 3·2·1, 건너뛰기)
const $ = (selector) => document.querySelector(selector);
// 같은 글이면 다시 쓰지 않는다(묶음 9 가볍게 — 상태를 1초마다 그릴 때 글이 그대로여도 다시 써서 화면을 다시 그리던 것)
const txt = (el, value) => { const v = value == null ? "" : String(value); if (el && el.textContent !== v) el.textContent = v; };
const EXPECTED_APP_ID = "spoon-personal-studio";
const EXPECTED_APP_VERSION = "0.28.57";   // 판을 올릴 때 app/package.json 과 같게(시험 tests/split/app-version.test.mjs)
// 화면 파일과 프로그램 판이 다를 때(2026-11-06 — 예전 글은 이제 없는 "START.cmd"를 다시 실행하라고 했다)
const OLD_PROGRAM_TEXT = "이 화면이 프로그램과 판이 달라요. 먼치킨 LIVE를 완전히 끈 뒤 다시 켜 주세요.";
const ui = {
  liveNotice: $("#liveNoticeInput"), noticeCount: $("#liveNoticeCount"), applyNotice: $("#applyNoticeButton"), noticeStatus: $("#liveNoticeStatus"), currentLiveNotice: $("#currentLiveNotice"),
  topicOptions: $("#topicOptions"), topicChoices: $("#topicChoices"), topicMessage: $("#topicMessage"),
  badge: $("#stateBadge"), versionWarning: $("#versionWarning"), account: $("#accountText"), connect: $("#connectButton"), devices: $("#deviceSelect"),
  refresh: $("#refreshDevices"), title: $("#titleInput"), audioCheck: $("#audioCheckButton"), audioDeviceError: $("#audioDeviceError"),
  audioCheckText: $("#audioCheckText"), meterFill: $("#meterFill"), start: $("#startButton"),
  stop: $("#stopButton"), result: $("#resultText"), visibility: $("#visibilityOptions"), fanPanel: $("#fanPanel"),
  fanSearch: $("#fanSearchInput"), fanSearchButton: $("#fanSearchButton"), fanSelectAll: $("#fanSelectAllButton"), fanMessage: $("#fanMessage"),
  fanResults: $("#fanResults"), selectedFans: $("#selectedFans"), planPanel: $("#planPanel"),
  planMessage: $("#planMessage"), planOptions: $("#planOptions"), refreshPlans: $("#refreshPlansButton"), notice: $("#accessNotice"),
  refreshManagers: $("#refreshManagersButton"), managerMessage: $("#managerMessage"), managerList: $("#managerList"),
  managerSearch: $("#managerSearchInput"), managerSearchButton: $("#managerSearchButton"), managerSearchResults: $("#managerSearchResults"),
  goalEnabled: $("#goalEnabled"), goalDetails: $("#goalDetails"), goalTitle: $("#goalTitleInput"),
  goalCount: $("#goalCountInput"), goalMessage: $("#goalMessage"), backgroundName: $("#backgroundNameInput"),
  backgroundFile: $("#backgroundFileInput"), addBackground: $("#addBackgroundButton"),
  backgroundMessage: $("#backgroundMessage"), backgroundList: $("#backgroundList"), currentBackground: $("#currentBackgroundText"),
  linkBackgroundFolder: $("#linkBackgroundFolder"), backgroundFolders: $("#backgroundFolders"), backgroundGroups: $("#backgroundGroups"),
  backgroundRefreshRow: $("#backgroundRefreshRow"), refreshBackgroundFolders: $("#refreshBackgroundFolders")
};
Object.assign(ui, { presetName: $("#presetName"), savePreset: $("#savePreset"), presetMessage: $("#presetMessage"), presetList: $("#presetList"), presetCount: $("#presetCount") });
// 방송 제목 칸: 마지막으로 방송을 시작한 제목(없으면 빈 칸 — 예전 고정 글 "송출 테스트"는 없앴다, 2026-10-20). 화면 저장소를 못 쓰면 빈 칸.
const titleStore = () => { try { return globalThis.localStorage; } catch { return null; } };
if (ui.title && !ui.title.value.trim()) ui.title.value = readLastTitle(titleStore());
// 해시태그 칸(2026-11-14): 마지막 방송 해시태그로 채운다. 5개·하나에 15자 — 틀리면 칸 아래에 알리고 시작 단추를 막는다.
Object.assign(ui, { tags: $("#tagsInput"), tagsHint: $("#tagsHint") });
const TAGS_HINT = "띄어 쓰기로 나눠 적어 주세요. 방송을 시작할 때 스푼 방송에 함께 붙어요.";
if (ui.tags && !ui.tags.value.trim()) ui.tags.value = readLastTags(titleStore());
function tagsError() {
  if (!ui.tags) return "";
  try { const tags = normalizeLiveTags(ui.tags.value); if (ui.tagsHint) ui.tagsHint.textContent = tags.length ? `${formatLiveTags(tags)} · ${tags.length}/${LIVE_TAG_MAX}` : TAGS_HINT; ui.tags.removeAttribute("aria-invalid"); return ""; }
  catch (error) { if (ui.tagsHint) ui.tagsHint.textContent = error.message; ui.tags.setAttribute("aria-invalid", "true"); return error.message; }
}
Object.assign(ui, { viewSwitcher: $("#viewSwitcher"), liveViewButton: $("#liveViewButton"), commandState: $("#commandState"), commandSummary: $("#commandSummary"), nextRequired: $("#nextRequiredButton") });
// 송출 창 빨간 띠(2026-10-09): 입력·송출이 끊겨 다시 잇는 중·스푼에서 방송이 끝남·엔진이 다시 켜짐 — 방송은 프로그램이 닫지 않는다(띠의 "방송 닫기"는 DJ가).
// 따로 띄운 채팅 창(?chatOnly)도 띠는 보이지만 알림 소리는 송출 창 한 곳에서만 낸다.
const renderLiveAlerts = setupLiveAlerts({ api: (path, options) => api(path, options), confirmAction, render: (state) => render(state), ...(new URLSearchParams(location.search).has("chatOnly") ? { play: () => {} } : {}) });

const visibilityNames = { 0: "전체 공개", 1: "팬 공개", 3: "구독자 공개" };
let latest = null;
// 팝업 알림(A6): 채팅 칸보다 먼저 만든다(아래 setupChat). 그 전의 상태 그리기(render)는 건너뛴다.
let popups = null;
let lastAccountId = null;
let fanResults = [];
let selectedFans = new Map();
let fanLoading = false;
let fanLookupFailed = false;
let plans = [];
let selectedPlanKey = "";
let plansLoading = false;
let plansAttempted = false;
let plansError = "";
let managers = [];
let managerSearchResults = [];
let managersBusy = false;
let managersAttempted = false;
let managersError = "";
let backgroundBusy = 0;
let lastBackgroundRenderKey = "";
let versionMismatch = false;
let startSubmitting = false;
// 먼치킨 이용권(2026-11-23 사용자 "1월 1일 부터는 당연히 송출도 먼치킨 봇을 결제 한 사람만 쓸 수 있다", pass-ui.js): 맨 위 띠(1월 1일 전 안내 · 1월 1일부터 막힘) ·
//  막혔으면 방송 시작을 묻기 전에 "이용권이 필요해요" 창. 본체도 방송 시작 승인에서 막는다(엔진 → JUN_PASS_REQUIRED). 막지 않는 판·미리 보기·따로 띄운 채팅 창은 없음(null).
const studioPass = new URLSearchParams(location.search).has("chatOnly") ? null : mountStudioPass({ getState: () => latest, toast: (text) => { ui.result.textContent = text; } });
let noticeSubmitting = false;
let noticeFeedback = "";
let noticeLiveId = null;
let presets = [];
let studioView = "setup";
let observedActiveLive = false;
let nextRequiredTarget = null;
// 라콜(라이브콜) 방송 — 방송 전 모드 고르기(아래 <livecall-prep> 가 채운다. 송출 프로그램이 아니거나 아직 안 불러왔으면 모두 일반 방송으로 답한다)
let lcPrep = null, lcMic = null, lcMod = null;
const lcChosen = () => lcPrep?.mode() === "livecall";
//  (starting: 엔진은 "시작 중" 표시를 먼저 켜고 그 방송의 모드는 조금 뒤에 넣는다 — 그 사이에는 고른 모드를 따른다)
const lcActive = () => Boolean(lcMod) && lcMod.activeMode({ busy: broadcastActive(), broadcastMode: latest?.broadcast?.mode, chosen: lcPrep?.mode(), starting: Boolean(startSubmitting || latest?.startInProgress) }) === "livecall";
const lcBody = (body, mode) => (lcMod ? lcMod.withMode(body, mode) : body);

function broadcastActive() {
  return Boolean(latest?.startInProgress || latest?.broadcast?.liveId || ["starting", "streaming", "stopping", "failed"].includes(latest?.broadcast?.state));
}
function setStudioView(view) {
  studioView = view === "live" && broadcastActive() ? "live" : "setup";
  document.body.dataset.studioView = studioView;
  for (const button of ui.viewSwitcher.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.studioView === studioView));
  ui.liveViewButton.disabled = !broadcastActive();
}
// 송출 프로그램(2026-11-20 화이트 갤러리)의 윗줄 글: 방송 전 = 방송 제목 · 공개 범위(지금 할 일은 "필수 안내" 글 단추가 말한다), 방송 종료 묻는 창에 숫자 세 개. 통합판은 예전 그대로.
const wgTop = () => document.body.dataset.program === "studio";
function paintWgSummary(nextText, nextTitle) {
  // (라콜 모드: 공개 범위 자리에 "전체 공개 · 라콜 방송" — 준비 중이면 "라콜 준비 중…")
  const title = ui.title.value.trim(), openName = visibilityNames[visibilityType()] ?? "", open = lcChosen() ? lcMod.summaryLabel(openName, "livecall", lcPrep.arming()) : openName, key = title + "\n" + open;
  if (ui.commandSummary.dataset.wg !== key) {
    const b = document.createElement("b"), span = document.createElement("span"); b.textContent = title; span.textContent = open;
    ui.commandSummary.replaceChildren(...(title ? [b] : []), ...(open ? [span] : [])); ui.commandSummary.dataset.wg = key;
  }
  ui.commandSummary.title = [title, open].filter(Boolean).join(" · ");
  // 좁은 창에서는 글이 말줄임으로 잘린다 — 마우스를 올리면 다 보이게(지금 할 일 + 확인할 것 목록)
  if (nextRequiredTarget) { txt(ui.nextRequired, nextText); ui.nextRequired.title = [nextText, nextTitle].filter(Boolean).join("\n"); }
}
function renderCommandBar() {
  if (!latest) return;
  paintCommandBar();
  // 노트북(1366) 화면에서는 맨 위 줄 글이 말줄임으로 잘린다 — 마우스를 올리면 다 보이게(2026-11-06)
  const box = ui.commandState.parentElement, tip = [ui.commandSummary.textContent, ui.result.textContent].filter(Boolean).join("\n");
  if (box && box.title !== tip) box.title = tip;
}
// 맨 위 줄 가운데 상태 표시창(studio-lcd.js, A5-2): 방송 상태·지난 시간·청취자·좋아요·스푼. 숫자는 방송 요약(live-dashboard-ui.js)이 알려 준다.
let liveStats = null;
window.addEventListener("jun-live-stats", (event) => { liveStats = event.detail ?? null; if (latest) paintLcd(document.getElementById("studioLcd"), lcdModel({ ...latest, liveStats })); });
// 옛 "방송 중 · 00:12:34" 표(#liveClock)는 숨긴 채 값만 맞춘다 — id 를 읽는 곳(시험·다른 코드)이 그대로 쓸 수 있게(2026-11-17 A5-2, 보이는 시간은 상태 표시창).
function paintLiveClock(active) {
  paintLcd(document.getElementById("studioLcd"), lcdModel({ ...latest, liveStats }));
  const clock = document.getElementById("liveClock");
  if (!clock) return;
  if (!clock.hidden) clock.hidden = true;
  if (!active) return;
  const b = latest.broadcast, time = b.state === "streaming" ? liveElapsed(b.startedAt) : "";
  const text = b.state === "streaming" ? (time ? `방송 중 · ${time}` : "방송 중") : b.state === "stopping" ? "종료 중" : "연결 처리 중";
  if (clock.textContent !== text) clock.textContent = text;
  const label = time ? `방송 중, ${time} 지났어요` : text;
  if (clock.getAttribute("aria-label") !== label) clock.setAttribute("aria-label", label);
}
let liveChecks = [];
function paintCommandBar() {
  paintLiveClock(broadcastActive());
  if (broadcastActive()) {
    txt(ui.commandState, latest.broadcast.state === "streaming" ? "방송 중" : latest.broadcast.state === "stopping" ? "종료 중" : "연결 처리 중");
    ui.commandState.className = "command-state live";
    // 방송 중 첫 글은 방송 제목(힐끗 봐도 어느 방송인지) — 공개 범위는 아래 줄(resultText)에 이미 있다(2026-11-06, 예전에는 "전체 공개"가 두 번 나왔다)
    const title = String(latest.broadcast.title ?? "").trim(), topic = LIVE_TOPICS.find((item) => item.id === latest.broadcast.topic)?.label;
    txt(ui.commandSummary, [title, topic].filter(Boolean).join(" · ") || `${visibilityNames[latest.broadcast.type] ?? "선택한 공개 범위"} · ${topic ?? "토픽 확인 중"}`);
    ui.commandSummary.title = ""; delete ui.commandSummary.dataset.wg; // 준비 중에 붙인 "확인할 것" 목록이 방송 중에 남지 않게
    ui.nextRequired.hidden = true;
    nextRequiredTarget = null;
    return;
  }
  const accessFocus = goalValidationMessage() ? (ui.goalTitle.value.trim() ? "#goalCountInput" : "#goalTitleInput") : visibilityType() === 1 ? "#fanSearchInput" : visibilityType() === 3 ? "#refreshPlansButton" : 'input[name="visibility"]';
  const checks = [
    { ok: Boolean(latest.bridge?.paired && latest.bridge?.transportReady), label: "계정 연결", next: "스푼 계정을 연결해 주세요", section: "accountSection", focus: "#connectButton" },
    { ok: Boolean(ui.devices.value), label: "오디오 장치", next: "오디오 장치를 골라 주세요", section: "audioSection", focus: "#deviceSelect" },
    { ok: Boolean(selectedTopic()), label: "방송 주제(토픽)", next: "방송 주제(토픽)를 골라 주세요", section: "broadcastSetupSection", focus: 'input[name="liveTopic"]' },
    { ok: Boolean(ui.title.value.trim()), label: "방송 제목", next: "방송 제목을 적어 주세요", section: "broadcastSetupSection", focus: "#titleInput" },
    { ok: accessIsReady() && !goalValidationMessage(), label: "공개 범위·목표", next: "공개 범위·목표를 확인해 주세요", section: "broadcastSetupSection", focus: accessFocus }
  ];
  // 라콜 모드: "오디오 장치" 줄은 고른 라콜 마이크(마이크가 열렸으면 끝남 — 누르면 소리 탭 맨 위 라콜 마이크 칸으로). 일반 방송은 위 줄 그대로.
  if (lcChosen()) { const mic = lcMod.micRow(lcPrep.view(), lcPrep.arming()); checks[1] = { ok: mic.ok, label: "오디오 장치", next: mic.next, section: "audioSection", box: "lcMicSection", focus: "#lcMicSelect" }; }
  liveChecks = checks;
  const completed = checks.filter((item) => item.ok).length;
  const missing = checks.filter((item) => !item.ok);
  txt(ui.commandState, completed === checks.length ? "준비 완료" : `준비 ${completed} / ${checks.length}`);
  ui.commandState.className = `command-state${completed === checks.length ? " ready" : ""}`;
  // 노트북(1366)에서 남은 일을 모두 이어 쓰면 "방…" 으로 잘렸다(2026-11-16 UI 검토 S14) → 지금 할 일 하나 + 남은 개수. 전체 목록은 마우스를 올리면 보인다.
  const summaryText = missing.length ? `${missing[0].next}${missing.length > 1 ? ` (남은 일 ${missing.length}가지)` : ""}` : "모든 필수 설정이 준비됐어요.";
  const summaryTitle = missing.length > 1 ? `확인할 것: ${missing.map((item) => item.label).join(" · ")}` : "";
  // 송출 프로그램: 이 글(지금 할 일)은 "필수 안내" 글 단추가 말하고, 윗줄 글 자리에는 방송 제목 · 공개 범위(paintWgSummary)
  if (!wgTop()) { delete ui.commandSummary.dataset.wg; txt(ui.commandSummary, summaryText); ui.commandSummary.title = summaryTitle; }
  nextRequiredTarget = missing[0] ?? null;
  paintPrepProgress(checks, completed);
  ui.nextRequired.hidden = !nextRequiredTarget;
  // 송출 윗줄(wgTop)이면 이 단추 글은 paintWgSummary 가 쓴다 — 여기서 먼저 다른 글을 썼다 바꾸면 1초마다 두 번 다시 그려졌다(묶음 9)
  if (nextRequiredTarget && !wgTop()) txt(ui.nextRequired, `${nextRequiredTarget.label} 확인`);
  if (wgTop()) paintWgSummary(summaryText, summaryTitle);
}

function presetAccountId() { return Number(latest?.bridge?.account?.id) || null; }
function presetDraft(name, id = "") {
  return normalizePreset({ id, name, title: ui.title.value, notice: ui.liveNotice.value, tags: normalizeLiveTags(ui.tags?.value ?? ""), device: ui.devices.value,
    type: visibilityType(), topic: selectedTopic(), goal: spoonGoalPayload(), options: draftOptions(), planKey: selectedPlanKey }); // draftOptions: 라콜 모드의 다시듣기 잠금을 프리셋에 남기지 않는다
}
function savePresetList(next) {
  presets = writePresets(localStorage, presetAccountId(), next);
  renderPresets();
}
function presetSummary(preset) {
  const topic = LIVE_TOPICS.find((item) => item.id === preset.topic)?.label ?? preset.topic;
  return `${visibilityNames[preset.type]} · ${topic} · ${preset.goal.enabled ? `목표 ${preset.goal.count.toLocaleString("ko-KR")}` : "목표 없음"}`;
}
function renderPresets() {
  const idle = latest?.broadcast?.state === "idle";
  const connected = Boolean(presetAccountId());
  txt(ui.presetCount, `${presets.length} / ${MAX_PRESETS}`);
  ui.savePreset.disabled = !connected || !idle || presets.length >= MAX_PRESETS || !ui.presetName.value.trim();
  ui.presetName.disabled = !connected || !idle || presets.length >= MAX_PRESETS;
  // 목록이 그대로면 다시 만들지 않는다(묶음 9 — 1초마다 통째로 다시 만들어 화면을 다시 그리고, 누르려던 단추가 바뀌던 것)
  const listKey = JSON.stringify([presets, connected ? readDefaultPreset(localStorage, presetAccountId()) : "", idle, connected]);
  if (ui.presetList._key === listKey) return;
  ui.presetList._key = listKey;
  ui.presetList.replaceChildren();
  if (!presets.length) {
    const empty = document.createElement("p"); empty.className = "preset-empty"; empty.textContent = connected ? "저장된 프리셋이 없어요." : "계정을 연결하면 이곳에 프리셋이 표시돼요."; ui.presetList.append(empty);
    return;
  }
  const defaultId = connected ? readDefaultPreset(localStorage, presetAccountId()) : "";
  for (const preset of presets) {
    const isDefault = preset.id === defaultId;
    const row = document.createElement("article"); row.className = `preset-row${isDefault ? " is-default" : ""}`;
    const text = document.createElement("div"); const title = document.createElement("strong"); title.textContent = preset.name;
    // ★ 기본 프리셋: 눌러 두면 송출을 켤 때 이 프리셋을 저절로 불러온다(다시 누르면 풀림, 하나만)
    const star = document.createElement("button"); star.type = "button"; star.className = "preset-star"; star.textContent = isDefault ? "★" : "☆";
    star.setAttribute("aria-pressed", String(isDefault)); star.title = isDefault ? "기본 프리셋이에요 · 다시 누르면 풀려요" : "기본 프리셋으로 정하기 · 송출을 켤 때 저절로 불러와요";
    star.setAttribute("aria-label", `${preset.name} ${star.title}`); star.addEventListener("click", () => toggleDefaultPreset(preset));
    const head = document.createElement("span"); head.className = "preset-head"; head.append(star, title);
    const summary = document.createElement("small"); summary.textContent = `${isDefault ? "★ 켤 때 저절로 불러와요 · " : ""}${presetSummary(preset)}`; text.append(head, summary);
    const actions = document.createElement("div"); actions.className = "preset-actions";
    for (const [label, action, danger] of [["불러오기", () => applyPreset(preset)], ["덮어쓰기", () => overwritePreset(preset)], ["지우기", () => deletePreset(preset), true]]) {
      const button = document.createElement("button"); button.type = "button"; button.className = `small secondary${danger ? " subtle-danger" : ""}`; button.textContent = label; button.disabled = !idle; button.addEventListener("click", action); actions.append(button);
    }
    row.append(text, actions); ui.presetList.append(row);
  }
}
function applyOptions(options) {
  for (const [key, value] of Object.entries(options)) { const input = document.getElementById(key); input.checked = value; input.dispatchEvent(new Event("change", { bubbles: true })); }
}
// 프리셋 이름 뒤 을/를(받침 있으면 을 — 숫자는 읽는 소리로). 예전 글은 늘 "을"이라 ‘밤 라디오’을 처럼 나왔다(2026-11-14).
function eul(name) {
  const ch = String(name ?? "").trim().slice(-1), code = ch.charCodeAt(0);
  if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28 ? "을" : "를";
  return /[013678]/.test(ch) ? "을" : "를";
}
function toggleDefaultPreset(preset) {
  const accountId = presetAccountId(); if (!accountId) return;
  const on = readDefaultPreset(localStorage, accountId) !== preset.id;
  if (!writeDefaultPreset(localStorage, accountId, on ? preset.id : null)) { ui.presetMessage.textContent = "이 PC 에 기본 프리셋을 저장하지 못했어요."; return; }
  ui.presetMessage.textContent = on ? `★ ‘${preset.name}’${eul(preset.name)} 기본 프리셋으로 정했어요. 송출을 켤 때마다 이 설정으로 시작해요.` : `‘${preset.name}’ 기본 프리셋을 풀었어요.`;
  renderPresets();
}
// 송출을 켤 때 기본 프리셋을 한 번 불러온다: 계정이 이어지고 소리 장치 목록을 받은 뒤, 방송 중이 아닐 때만(켤 때 방송 중이었으면 건드리지 않는다).
let defaultPresetDone = null, devicesListed = false;
function maybeApplyDefaultPreset(state) {
  const accountId = presetAccountId();
  if (!accountId || defaultPresetDone === accountId || !devicesListed) return;
  defaultPresetDone = accountId;
  if (state.broadcast.state !== "idle" || state.startInProgress || state.broadcast.liveId) return;
  const preset = presets.find((item) => item.id === readDefaultPreset(localStorage, accountId));
  if (preset) void applyPreset(preset, { auto: true });
}
async function applyPreset(preset, { auto = false } = {}) {
  if (latest?.broadcast?.state !== "idle") return;
  ui.title.value = preset.title; ui.liveNotice.value = preset.notice; if (ui.tags) ui.tags.value = formatLiveTags(preset.tags);
  const topic = document.querySelector(`input[name="liveTopic"][value="${CSS.escape(preset.topic)}"]`); if (topic) topic.checked = true; topicFold.refresh();
  const visibility = document.querySelector(`input[name="visibility"][value="${preset.type}"]`); if (visibility) visibility.checked = true;
  ui.goalEnabled.checked = preset.goal.enabled; ui.goalTitle.value = preset.goal.title; ui.goalCount.value = preset.goal.enabled ? String(preset.goal.count) : "";
  applyOptions(preset.options); selectedFans.clear(); fanResults = []; fanLookupFailed = false;
  let extra = "";
  if (preset.device && [...ui.devices.options].some((option) => option.value === preset.device)) ui.devices.value = preset.device;
  else if (preset.device) extra = " 저장한 오디오 장치가 없어 현재 장치를 유지했어요.";
  if (preset.type === 1) { ui.fanMessage.textContent = "안전을 위해 이 방송에 초대할 팬을 다시 선택해 주세요."; extra += " 초대할 팬을 다시 선택해 주세요."; }
  if (preset.type === 3) { selectedPlanKey = preset.planKey; await loadPlans(); extra += plans.some((plan) => plan.planKey === selectedPlanKey) ? "" : " 현재 구독 플랜을 다시 선택해 주세요."; }
  noticeFeedback = ""; renderAccessControls(); ui.presetMessage.textContent = auto ? `★ 기본 프리셋 ‘${preset.name}’${eul(preset.name)} 불러왔어요.${extra}` : `‘${preset.name}’ 설정을 불러왔어요.${extra}`;
}
function overwritePreset(preset) {
  try { const updated = { ...presetDraft(preset.name, preset.id), updatedAt: Date.now() }; savePresetList(presets.map((item) => item.id === preset.id ? updated : item)); ui.presetMessage.textContent = `‘${preset.name}’${eul(preset.name)} 현재 설정으로 덮어썼어요.`; }
  catch (error) { ui.presetMessage.textContent = error.message; }
}
async function deletePreset(preset) {
  if (!await confirmAction(`‘${preset.name}’ 프리셋을 지울까요?`)) return;
  if (readDefaultPreset(localStorage, presetAccountId()) === preset.id) writeDefaultPreset(localStorage, presetAccountId(), null);
  savePresetList(presets.filter((item) => item.id !== preset.id)); ui.presetMessage.textContent = `‘${preset.name}’${eul(preset.name)} 지웠어요.`;
}

function renderNotice() {
  const state = latest?.broadcast;
  const live = state?.state === "streaming";
  if (live && state.liveId !== noticeLiveId) {
    noticeLiveId = state.liveId;
    ui.liveNotice.value = state.notice ?? "";
    noticeFeedback = "";
  } else if (state?.state === "idle") {
    noticeLiveId = null;
    if (!noticeSubmitting) noticeFeedback = "";
  }
  let normalized;
  let error = "";
  try { normalized = normalizeLiveNotice(ui.liveNotice.value); }
  catch (cause) { error = cause.message; }
  const pending = noticeSubmitting || latest?.noticeUpdating;
  const unavailable = versionMismatch || !latest?.bridge.transportReady || !latest?.bridge.paired;
  ui.noticeCount.textContent = `${ui.liveNotice.value.length}/100`;
  ui.liveNotice.disabled = startSubmitting || ["starting", "stopping", "failed"].includes(state?.state) || versionMismatch;
  ui.applyNotice.hidden = !live;
  ui.applyNotice.disabled = !live || pending || unavailable || Boolean(error) || normalized === (state?.notice ?? "");
  // 송출 프로그램(화이트 갤러리)은 짧은 이름 "공지 바꾸기"(하는 일은 같다)
  ui.applyNotice.textContent = pending ? "적용 중…" : normalized === "" ? (wgTop() ? "공지 비우기" : "공지 비우기 적용") : wgTop() ? "공지 바꾸기" : "공지 변경 적용";
  ui.noticeStatus.textContent = error || (pending ? "스푼에 공지 변경을 요청하고 있어요…" : noticeFeedback || (live ? "수정 후 적용 버튼을 누르세요. 내용을 모두 지워 적용하면 공지가 비워져요." : "방송을 시작할 때 함께 올라가요. 방송 중에도 고칠 수 있어요."));
  ui.currentLiveNotice.hidden = !live;
  ui.currentLiveNotice.textContent = state?.notice ? `현재 적용된 공지\n${state.notice}` : "현재 적용된 공지가 없어요.";
  return error;
}

ui.liveNotice.addEventListener("input", () => { noticeFeedback = ""; renderAccessControls(); });
ui.applyNotice.addEventListener("click", async () => {
  if (noticeSubmitting || latest?.broadcast.state !== "streaming") return;
  const liveId = latest.broadcast.liveId;
  const draft = ui.liveNotice.value;
  noticeSubmitting = true;
  noticeFeedback = "";
  renderNotice();
  try {
    const state = await api("/api/notice", { method: "POST", body: JSON.stringify({ notice: normalizeLiveNotice(draft) }) });
    noticeFeedback = ui.liveNotice.value === draft ? "스푼이 공지 변경 요청을 처리했어요." : "이전 입력 내용이 적용됐어요. 추가로 수정한 내용은 아직 적용하지 않았어요.";
    render(state);
  } catch (error) { noticeFeedback = `공지 변경 실패: ${error.message} 입력 내용은 유지돼요.`; }
  finally {
    noticeSubmitting = false;
    await refreshStatus();
    if (latest?.broadcast.liveId !== liveId) noticeFeedback = "방송이 바뀌었어요. 공지 상태를 확인해 주세요.";
    renderNotice();
  }
});

function selectedTopic() {
  return document.querySelector('input[name="liveTopic"]:checked')?.value;
}

// 라이브 토픽 단추(2026-12-12 지원 님): 첫 줄만 보이고 나머지는 [더 보기] · 즐겨찾기는 맨 앞 — topic-fold.js
const topicFold = installTopicFold(ui.topicChoices, LIVE_TOPICS);
ui.topicChoices.addEventListener("change", renderAccessControls);

async function api(path, options = {}) {
  if (versionMismatch && String(options.method ?? "GET").toUpperCase() === "POST" && path.split("?")[0] !== "/api/stop") {
    throw new Error(OLD_PROGRAM_TEXT);
  }
  const response = await pollJson(path, { ...options, headers: { "Content-Type": "application/json", ...(options.headers ?? {}) } });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error || "요청이 실패했어요."), { code: body.code });
  return body;
}

function visibilityType() {
  const value = document.querySelector('input[name="visibility"]:checked')?.value;
  return value ? Number(value) : NaN;
}

function resetAccessChoices() {
  fanResults = [];
  selectedFans = new Map();
  fanLookupFailed = false;
  plans = [];
  selectedPlanKey = "";
  plansAttempted = false;
  plansError = "";
  managers = [];
  managerSearchResults = [];
  managersAttempted = false;
  managersError = "";
}

function goalValidationMessage() {
  if (!ui.goalEnabled.checked) return "";
  const title = ui.goalTitle.value.trim();
  const count = Number(ui.goalCount.value);
  if (title.length < 1 || title.length > 10) return "목표 제목을 1~10자로 입력해 주세요.";
  if (!Number.isInteger(count) || count < 10 || count > 100000) return "목표 스푼 수를 10~100,000 사이의 정수로 입력해 주세요.";
  return "";
}

function spoonGoalPayload() {
  return {
    enabled: ui.goalEnabled.checked,
    title: ui.goalTitle.value.trim(),
    count: ui.goalEnabled.checked ? Number(ui.goalCount.value) : 0
  };
}

function accessIsReady() {
  const type = visibilityType();
  if (type === 0) return true;
  if (type === 1) return selectedFans.size > 0 && !fanLookupFailed;
  return type === 3 && plansAttempted && !plansLoading && !plansError && plans.some((plan) => plan.planKey === selectedPlanKey);
}

// 목록(팬·구독 플랜·매니저)은 내용이 바뀐 때만 새로 만든다(2026-11-06): 1초마다 오는 상태로 늘 새로 만들면
// 누르는 사이(마우스를 누르고 떼는 동안)에 단추가 바뀌어 "초대"·"해제"·플랜 고르기가 가끔 먹지 않았다.
let fanListKey = "", planListKey = "", managerListKey = "";
function renderFanLists() {
  const key = JSON.stringify([fanResults.map((fan) => [fan.id, fan.nickname, fan.tag]), [...selectedFans.values()].map((fan) => [fan.id, fan.nickname])]);
  if (key === fanListKey) return;
  fanListKey = key;
  ui.fanResults.replaceChildren();
  for (const fan of fanResults) {
    const item = document.createElement("div");
    item.className = "person-row";
    const name = document.createElement("span");
    name.textContent = fan.tag ? `${fan.nickname} (@${fan.tag})` : fan.nickname;
    const button = document.createElement("button");
    button.className = "small secondary";
    button.textContent = selectedFans.has(fan.id) ? "선택됨" : "초대";
    button.disabled = selectedFans.has(fan.id);
    button.addEventListener("click", () => {
      selectedFans.set(fan.id, fan);
      fanResults = [];
      ui.fanSearch.value = "";
      ui.fanMessage.textContent = `${fan.nickname} 님을 초대 목록에 넣었어요.`;
      renderAccessControls();
    });
    item.append(name, button);
    ui.fanResults.append(item);
  }
  ui.selectedFans.replaceChildren();
  if (selectedFans.size > 0) {
    const heading = document.createElement("p");
    heading.className = "selection-heading";
    heading.textContent = `초대할 팬 ${selectedFans.size}명`;
    ui.selectedFans.append(heading);
  }
  for (const fan of selectedFans.values()) {
    const chip = document.createElement("span");
    chip.className = "person-chip";
    chip.append(document.createTextNode(fan.nickname));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `${fan.nickname} 초대 취소`);
    remove.addEventListener("click", () => {
      selectedFans.delete(fan.id);
      renderAccessControls();
    });
    chip.append(remove);
    ui.selectedFans.append(chip);
  }
}

function renderPlans() {
  const key = JSON.stringify([plans.map((plan) => [plan.planKey, plan.title]), selectedPlanKey, plansLoading, plansError, plansAttempted, latest?.broadcast.state !== "idle"]);
  if (key === planListKey) return;
  planListKey = key;
  ui.planOptions.replaceChildren();
  if (plansLoading) ui.planMessage.textContent = "현재 계정의 구독 플랜을 불러오는 중이에요…";
  else if (plansError) ui.planMessage.textContent = plansError;
  else if (plansAttempted && plans.length === 0) ui.planMessage.textContent = "사용할 수 있는 구독 플랜이 없어요. 스푼에서 플랜을 먼저 확인해 주세요.";
  else if (plans.length === 1) ui.planMessage.textContent = `‘${plans[0].title}’ 플랜을 사용해요.`;
  else if (plans.length > 1) ui.planMessage.textContent = "방송에 사용할 플랜을 하나 선택하세요.";
  else ui.planMessage.textContent = "현재 계정의 플랜을 확인해요.";
  for (const plan of plans) {
    const label = document.createElement("label");
    label.className = "plan-choice";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "subscriptionPlan";
    radio.value = plan.planKey;
    radio.checked = plan.planKey === selectedPlanKey;
    radio.disabled = plansLoading || latest?.broadcast.state !== "idle";
    radio.addEventListener("change", () => {
      selectedPlanKey = plan.planKey;
      renderAccessControls();
    });
    const text = document.createElement("span");
    text.textContent = plan.title;
    label.append(radio, text);
    ui.planOptions.append(label);
  }
}

function renderManagerLists() {
  if (latest?.features?.managerEdit === false) return;
  const ready = Boolean(!versionMismatch && latest?.bridge.paired && latest?.bridge.transportReady);
  const broadcastBusy = latest?.broadcast.state !== "idle";
  const key = JSON.stringify([managers.map((m) => [m.id, m.nickname, m.tag]), managerSearchResults.map((m) => [m.id, m.nickname, m.tag]), ready, broadcastBusy, managersBusy, managersError, managersAttempted]);
  if (key === managerListKey) return;
  managerListKey = key;
  ui.managerList.replaceChildren();
  if (managersAttempted && !managersBusy && !managersError && managers.length === 0) {
    const empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = "등록된 고정 매니저가 없어요.";
    ui.managerList.append(empty);
  }
  for (const manager of managers) {
    const item = document.createElement("div");
    item.className = "person-row";
    const name = document.createElement("span");
    name.textContent = manager.tag ? `${manager.nickname} (@${manager.tag})` : manager.nickname;
    const button = document.createElement("button");
    button.className = "small secondary";
    button.textContent = "해제";
    button.disabled = !ready || broadcastBusy || managersBusy;
    button.addEventListener("click", () => changeManager("remove", manager));
    item.append(name, button);
    ui.managerList.append(item);
  }
  ui.managerSearchResults.replaceChildren();
  for (const follower of managerSearchResults) {
    const item = document.createElement("div");
    item.className = "person-row";
    const name = document.createElement("span");
    name.textContent = follower.tag ? `${follower.nickname} (@${follower.tag})` : follower.nickname;
    const button = document.createElement("button");
    button.className = "small secondary";
    const alreadyManager = managers.some((manager) => manager.id === follower.id);
    button.textContent = alreadyManager ? "등록됨" : "추가";
    button.disabled = alreadyManager || !ready || broadcastBusy || managersBusy;
    button.addEventListener("click", () => changeManager("add", follower));
    item.append(name, button);
    ui.managerSearchResults.append(item);
  }
  ui.refreshManagers.disabled = !ready || broadcastBusy || managersBusy;
  ui.managerSearch.disabled = !ready || broadcastBusy || managersBusy;
  ui.managerSearchButton.disabled = !ready || broadcastBusy || managersBusy;
  if (managersBusy) ui.managerMessage.textContent = "스푼 서버에서 매니저 목록을 확인하는 중이에요…";
  else if (managersError) ui.managerMessage.textContent = managersError;
  else if (managersAttempted) ui.managerMessage.textContent = `스푼 서버에서 확인된 고정 매니저 ${managers.length}명`;
  else ui.managerMessage.textContent = "송출 계정을 연결하면 지금 목록을 불러와요.";
}

function applyBackgroundResponse(value) {
  if (!latest) return;
  if (Array.isArray(value.backgrounds)) latest.backgrounds = value.backgrounds;
  if (Array.isArray(value.folders)) latest.backgroundFolders = value.folders;
  if (Object.hasOwn(value, "currentBackground")) latest.broadcast.currentBackground = value.currentBackground;
}

async function fileBase64(file) {
  if (!file) throw new Error("이미지 파일을 선택해 주세요.");
  if (file.size > 50 * 1024 * 1024) throw new Error("배경 사진은 한 장에 50MB까지 올릴 수 있어요.");
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("이미지 파일을 읽지 못했어요."));
    reader.readAsDataURL(file);
  });
  return String(dataUrl).slice(String(dataUrl).indexOf(",") + 1);
}

// 사진 파일 종류(엔진은 JSON 이 아닌 본문을 사진 바이트로 받고, 실제 모양은 파일 머리로 다시 본다)
function imageType(file) {
  return /^image\/(jpeg|png|webp)$/i.test(file?.type || "") ? file.type : "application/octet-stream";
}

function automaticBackgroundName(file) {
  const stem = String(file?.name ?? "").replace(/\.[^.]+$/, "").trim();
  return (stem || "새 배경").slice(0, 60);
}

async function addSelectedBackgrounds() {
  const files = [...ui.backgroundFile.files];
  if (!files.length) {
    ui.backgroundMessage.textContent = "등록할 사진을 한 장 이상 선택해 주세요.";
    return;
  }
  backgroundBusy += 1;
  lastBackgroundRenderKey = "";
  renderBackgrounds();
  const customName = ui.backgroundName.value.trim();
  const failures = [];
  let completed = 0;
  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      ui.backgroundMessage.textContent = `${files.length}장 중 ${index + 1}번째 사진을 등록하는 중이에요…`;
      try {
        const name = files.length === 1 && customName ? customName : automaticBackgroundName(file);
        // 사진 파일을 그대로 보낸다(2026-10-11 — base64 JSON 은 엔진을 0.2~0.6초 멈춰 방송 소리에 구멍을 냈다).
        const value = await api(`/api/backgrounds/add?name=${encodeURIComponent(name)}`, { method: "POST", headers: { "Content-Type": imageType(file) }, body: file });
        applyBackgroundResponse(value);
        completed += 1;
      } catch (error) {
        failures.push(`${file.name}: ${error.message}`);
      }
    }
  } finally {
    backgroundBusy = Math.max(0, backgroundBusy - 1);
    lastBackgroundRenderKey = "";
    renderBackgrounds();
  }
  if (!failures.length) {
    ui.backgroundMessage.textContent = `${completed}장의 배경을 등록했어요.`;
    ui.backgroundName.value = "";
    ui.backgroundFile.value = "";
  } else {
    ui.backgroundMessage.textContent = `${completed}장은 등록했어요. 실패 ${failures.length}장 · ${failures.join(" · ")}`;
  }
}

async function backgroundAction(path, body, pendingText) {
  backgroundBusy += 1;
  ui.backgroundMessage.textContent = pendingText;
  renderBackgrounds();
  try {
    // 사진 파일(교체)은 그대로, 나머지는 JSON 으로
    const value = await api(path, body instanceof Blob ? { method: "POST", headers: { "Content-Type": imageType(body) }, body } : { method: "POST", body: JSON.stringify(body) });
    applyBackgroundResponse(value);
    ui.backgroundMessage.textContent = "변경 내용을 저장했어요.";
  } catch (error) {
    ui.backgroundMessage.textContent = error.message;
  } finally {
    backgroundBusy = Math.max(0, backgroundBusy - 1);
    renderBackgrounds();
  }
}

// 폴더 새로고침: 연결 폴더를 지금 새로 읽고, 늘어난·빠진 장 수를 알려 준다.
async function refreshBackgroundFolders() {
  const before = (latest?.backgrounds ?? []).filter((item) => item.source === "folder").length;
  await backgroundAction("/api/backgrounds/rescan", {}, "폴더를 다시 읽는 중이에요…");
  const after = (latest?.backgrounds ?? []).filter((item) => item.source === "folder").length;
  if (!/다시 읽는 중|저장했어요/.test(ui.backgroundMessage.textContent)) return; // 오류 글은 그대로 둔다
  ui.backgroundMessage.textContent = after > before ? `새 사진 ${after - before}장을 찾았어요.` : after < before ? `폴더에서 빠진 사진 ${before - after}장을 목록에서 뺐어요.` : "폴더를 다시 읽었어요. 바뀐 사진은 없어요.";
}

// Linked folders: pick with the system dialog; pictures follow the folder.
let backgroundGroup = "";
async function linkBackgroundFolder() {
  const path = await window.studioWindow?.pickFolder?.();
  if (path) await backgroundAction("/api/backgrounds/folder", { path }, "폴더의 사진을 읽는 중이에요…");
}
function renderBackgroundFolders(all) {
  const folders = latest.backgroundFolders ?? [];
  ui.linkBackgroundFolder.hidden = !window.studioWindow?.pickFolder;
  ui.linkBackgroundFolder.disabled = versionMismatch || backgroundBusy > 0;
  // 폴더 새로고침(2026-10-13): 연결한 폴더가 있을 때만 사진 목록 바로 위에 둔다(폴더 칸은 위로 스크롤해야 보여서).
  ui.backgroundRefreshRow.hidden = !folders.length;
  ui.refreshBackgroundFolders.disabled = versionMismatch || backgroundBusy > 0;
  ui.backgroundFolders.replaceChildren(...folders.map((path) => {
    const row = document.createElement("div");
    row.className = "background-folder-row";
    const label = document.createElement("span");
    label.textContent = path;
    label.title = path;
    const unlink = document.createElement("button");
    unlink.className = "small secondary";
    unlink.textContent = "연결 해제";
    unlink.disabled = versionMismatch || backgroundBusy > 0;
    unlink.addEventListener("click", async () => {
      if (await confirmAction("이 폴더 연결을 끊을까요? 폴더 안 사진 파일은 지워지지 않아요.")) void backgroundAction("/api/backgrounds/folder", { path, remove: true }, "폴더 연결을 끊는 중이에요…");
    });
    row.append(label, unlink);
    return row;
  }));
  const groups = [...new Set(all.filter((item) => item.source === "folder").map((item) => item.group))];
  if (backgroundGroup && backgroundGroup !== "내 사진" && !groups.includes(backgroundGroup)) backgroundGroup = "";
  ui.backgroundGroups.hidden = !groups.length;
  // 폴더 고르기(2026-11-17 A5-3): 배경판 맨 위 고르는 칸 하나 — 예전 묶음 단추 줄과 같은 값(전체 · 직접 등록 · 폴더마다)
  const options = [["", "전체"], ...(all.some((item) => item.source !== "folder") ? [["내 사진", "직접 등록"]] : []), ...groups.map((group) => [group, group])];
  ui.backgroundGroups.replaceChildren(backgroundGroupPick(options, backgroundGroup, { onChange: (value) => { backgroundGroup = value; lastBackgroundRenderKey = ""; renderBackgrounds(); } }));
  if (!backgroundGroup) return all;
  return all.filter((item) => backgroundGroup === "내 사진" ? item.source !== "folder" : item.group === backgroundGroup);
}

// 지금 방송 배경 한 줄. 콘텐츠 미리설정·캐치마인드(임시 배경)는 배경 목록에 없는 것이 맞다 — "(로컬 이미지 삭제됨)"은 목록 사진을 지웠을 때만.
function currentBackgroundText(current, everything) {
  if (!current) return "현재 방송에 적용된 배경이 없어요.";
  const note = current.cue ? " (콘텐츠 미리설정)" : current.temporary ? " (잠깐 바꾼 배경)" : current.id && !everything.some((item) => item.id === current.id) ? " (로컬 이미지 삭제됨)" : "";
  return `현재 방송 배경: ${current.name}${note}`;
}
// 배경 카드: 목록(사진·이름·묶음)이 바뀌었을 때만 새로 만들고, "방송 중" 같은 표시는 그 자리에서 고친다(2026-10-09).
// 예전에는 배경을 바꿀 때마다 카드를 모두 새로 만들어(숨긴 칸이어도) 원본 사진을 전부 다시 받았다. 사진은 작은 미리 보기(thumb)·나중에 받기(lazy).
// 배경판(2026-11-17 A5-3, bg-board.js): 한 줄에 3장(넓으면 4장) · 3:4 사진 · 앞 아홉 장에 번호 1~9 · 방송 중 사진은 쿠키색 테두리와 "방송 중" 표 ·
// 이름 변경·이미지 교체·지우기는 사진 위 ⋯ 메뉴 · 맨 끝 "사진 넣기" 칸. 누르면 바꾸는 길(backgroundAction)은 그대로.
let backgroundCards = [], lastBackgroundList = null;
// "사진 넣기" 칸: 사진 더하기 · 폴더 연결 칸(접는 칸)을 펼치고 사진 고르기 칸으로 간다(등록은 지금 길 그대로)
function openBackgroundAdd() {
  const more = ui.backgroundFile.closest("details");
  if (more) more.open = true;
  ui.backgroundFile.scrollIntoView?.({ block: "nearest" });
  ui.backgroundFile.focus();
}
function renderBackgrounds() {
  if (!latest) return;
  const everything = latest.backgrounds ?? [];
  const current = latest.broadcast.currentBackground;
  const active = latest.broadcast.state === "streaming";
  const currentText = currentBackgroundText(current, everything);
  if (ui.currentBackground.textContent !== currentText) ui.currentBackground.textContent = currentText;
  const renderKey = JSON.stringify({ folders: latest.backgroundFolders ?? [], group: backgroundGroup, busy: backgroundBusy > 0, versionMismatch });
  if (renderKey === lastBackgroundRenderKey && everything === lastBackgroundList) {
    for (const tile of backgroundCards) tile.paint(current, active);
    return;
  }
  lastBackgroundRenderKey = renderKey; lastBackgroundList = everything; backgroundCards = [];
  const backgrounds = renderBackgroundFolders(everything);
  ui.addBackground.disabled = versionMismatch || backgroundBusy > 0;
  ui.backgroundName.disabled = versionMismatch || backgroundBusy > 0;
  ui.backgroundFile.disabled = versionMismatch || backgroundBusy > 0;
  ui.backgroundList.replaceChildren();
  if (!backgrounds.length) {
    // 빈 판(처음 켠 DJ가 맨 먼저 보는 곳, 2026-11-17 최종 검토): 안내 글은 한 줄 전체(background-empty), 그 뒤에 "사진 넣기" 칸도 둔다
    const empty = document.createElement("p");
    empty.className = "hint background-empty";
    empty.textContent = everything.length ? "이 묶음에는 사진이 없어요." : "아직 등록한 배경이 없어요. 사진을 등록하거나 사진 폴더를 연결해 주세요.";
    ui.backgroundList.append(empty, backgroundAddTile({ onClick: openBackgroundAdd }));
    return;
  }
  for (const [index, background] of backgrounds.entries()) {
    const tile = backgroundTile(background, index, {
      current, active, showGroup: !backgroundGroup, disabled: versionMismatch || backgroundBusy > 0,
      onSelect: () => {
        const liveNow = latest?.broadcast.state === "streaming";
        if (versionMismatch || (!liveNow && background.selected)) return;
        void backgroundAction("/api/backgrounds/select", { id: background.id }, liveNow ? "스푼 방송 배경을 바꾸는 중이에요…" : "다음 방송 배경을 선택하는 중이에요…");
      },
      onRename: async () => {
        const name = await askName("새 배경 이름을 입력하세요.", background.name);
        if (name !== null) void backgroundAction("/api/backgrounds/rename", { id: background.id, name }, "이름을 바꾸는 중이에요…");
      },
      onReplace: () => {
        const chooser = document.createElement("input");
        chooser.type = "file";
        chooser.accept = "image/jpeg,image/png,image/webp";
        chooser.addEventListener("change", async () => {
          try {
            const file = chooser.files[0];
            if (!file) return;
            await backgroundAction(`/api/backgrounds/replace?id=${encodeURIComponent(background.id)}`, file, "이미지를 교체하는 중이에요…");
          } catch (error) { ui.backgroundMessage.textContent = error.message; }
        }, { once: true });
        chooser.click();
      },
      onRemove: async () => {
        if (await confirmAction(`‘${background.name}’ 배경을 지울까요?`)) {
          void backgroundAction("/api/backgrounds/delete", { id: background.id }, "배경을 지우는 중이에요…");
        }
      }
    });
    backgroundCards.push(tile);
    ui.backgroundList.append(tile.card);
  }
  ui.backgroundList.append(backgroundAddTile({ onClick: openBackgroundAdd }));
}

// 방송 중 숫자 키 1~9: 지금 보이는 배경판의 n 번째 사진을 누른 것과 같은 길(backgroundAction)로 바꾼다. 그 번호 사진이 없으면 아무것도 안 한다(A5-7).
document.addEventListener("keydown", (event) => {
  const index = bgHotkeyIndex(event, {
    live: latest?.broadcast?.state === "streaming",
    typing: isTypingElement(event.target) || isTypingElement(document.activeElement),
    dialogOpen: Boolean(document.querySelector("dialog[open], [aria-haspopup][aria-expanded='true']")),
    cueRunning: !lcActive() && document.getElementById("cueSection")?.dataset.mode === "run" // 라콜 모드에는 콘텐츠 미리설정이 없다
  });
  if (index === null) return;
  const tile = ui.backgroundList.querySelector(`[data-bg-index="${index}"]`);
  if (!tile) return;
  event.preventDefault();
  tile.click();
});

function renderAccessControls() {
  const type = ["starting", "streaming", "stopping", "failed"].includes(latest?.broadcast.state) && Number.isInteger(latest.broadcast.type) ? latest.broadcast.type : visibilityType();
  const ready = Boolean(!versionMismatch && latest?.bridge.paired && latest?.bridge.transportReady);
  const busy = startSubmitting || latest?.startInProgress || ["starting", "streaming", "stopping", "failed"].includes(latest?.broadcast.state);
  paintLcMode();
  renderOptions(latest, busy || versionMismatch);
  ui.fanPanel.hidden = type !== 1;
  ui.planPanel.hidden = type !== 3;
  const topic = LIVE_TOPICS.find((item) => item.id === (busy ? latest?.broadcast.topic ?? selectedTopic() : selectedTopic()));
  ui.topicOptions.disabled = busy || versionMismatch;
  txt(ui.topicMessage, topic ? `선택한 방송 주제(토픽): ${topic.label}` : "방송 주제(토픽)를 선택해야 방송을 시작할 수 있어요.");
  txt(ui.notice, `공개 범위: ${visibilityNames[type] ?? "선택한 범위"} · 방송 주제(토픽): ${topic?.label ?? "미선택"}`);
  txt(ui.start, `${visibilityNames[type] ?? "선택한"} 방송 시작`);
  if (lcActive()) txt(ui.start, lcMod.startLabel(visibilityNames[type] ?? "선택한", "livecall"));
  for (const radio of ui.visibility.querySelectorAll("input")) radio.disabled = busy;
  ui.fanSearch.disabled = !ready || busy || fanLoading;
  ui.fanSearchButton.disabled = !ready || busy || fanLoading;
  ui.fanSelectAll.disabled = !ready || busy || fanLoading;
  ui.refreshPlans.disabled = !ready || busy || plansLoading;
  ui.goalEnabled.disabled = busy;
  ui.goalTitle.disabled = busy;
  ui.goalCount.disabled = busy;
  if (ui.tags) ui.tags.disabled = busy || versionMismatch;
  ui.goalDetails.hidden = !ui.goalEnabled.checked;
  const goalError = goalValidationMessage();
  const noticeError = renderNotice();
  const tagError = tagsError();
  txt(ui.goalMessage, goalError || (ui.goalEnabled.checked ? "이 목표를 방송 시작 정보에 포함해요." : ""));
  renderFanLists();
  renderPlans();
  renderManagerLists();
  renderBackgrounds();
  // 라콜 모드: 녹음 장치 대신 라콜 준비가 끝났는지(장전 → ready)를 본다 — 준비될 때까지 시작 잠금
  const lcOn = lcChosen();
  ui.start.disabled = !ready || busy || latest?.updateReserved || !topic || (lcOn ? !lcPrep.ready() : !ui.devices.value) || !ui.title.value.trim() || !accessIsReady() || Boolean(goalError) || Boolean(noticeError) || Boolean(tagError);
  renderCommandBar();
}

// <livecall-link> 라이브콜 판 잇기(2026-11-28 라콜 방송). 라콜 방송 동안만 DJ 채팅 왼쪽에 라이브콜 칸을 끼우고 본체와 판을 잇는다.
//  · 일반 방송은 아무것도 불러오지 않는다: 판 파일(livecall-ui.js)은 라콜 방송이 처음 켜질 때 늦게 불러온다(load).
//  · 칸은 studio-layout.js 가 준다(window.junStudioLayout.call(true) → {head, host} — 저장하는 배치에는 안 들어가는 손님 칸). 방송이 끝나면 판을 치우고 칸을 뺀다.
//  · 상태는 본체(livecall-side.cjs)가 바뀔 때마다 보낸다(window.studio.onLivecall) → 판.update(view). 판의 단추는 window.studio.livecall(name, payload) 그대로(답 {ok, error}).
//  · 내 카드 = 송출 계정 닉네임·사진(사진이 없으면 판이 먼치킨 그림을 쓴다). ⋯ 메뉴 항목은 onMenu(id, extra) 로 넘긴다.
//  · 디자인 미리 보기: 주소에 lcdemo=<장면> 이 있고 본체(window.studio)가 없을 때만 지어낸 장면(livecall-demo.js)을 그린다 — 단추는 아무 데도 안 간다.
function createCallLink(win, load, onMenu) {
  const LIVE_STATES = ["starting", "streaming", "stopping", "failed"];
  // held = 칸을 잡았는가(call(true) 가 칸을 줬다 — 판이 안 붙었어도 끝날 때 꼭 치운다) · fails = 이번 방송에서 판 붙이기가 실패한 횟수(한 번만 다시 시도)
  let panel = null, off = null, want = false, busy = false, mod = null, held = false, fails = 0;
  //    (방송 전 장면 ready · arming · refused 는 판을 띄우지 않는다 — 방송 전에는 라이브콜 칸이 없다. 그 장면은 방송 전 상자가 쓴다)
  const scene = () => { try { const name = win.studio ? null : new URLSearchParams(win.location.search).get("lcdemo"); return ["ready", "arming", "refused"].includes(name) ? null : name; } catch { return null; } };
  const act = async (name, payload) => (win.studio ? win.studio.livecall(name, payload) : { ok: false, error: "" });
  // 실패를 삼키지 않는다: 창의 오류 길(error 사건 — error-report-ui.js 가 자동 오류 보고로 보낸다)로 넘긴다
  const report = (error) => { try { win.reportError(error); } catch {} };
  const drop = () => { if (!held) return; held = false; try { win.junStudioLayout?.call?.(false); } catch (error) { report(error); } };
  function unmount() {
    try { off?.(); } catch {}
    try { panel?.destroy(); } catch {}
    off = null; panel = null;
  }
  function close() { unmount(); drop(); fails = 0; }
  // 판을 못 열었을 때 칸에 남기는 작은 대체(판 파일에 기대지 않는다): 한 줄 + [스푼 화면 열기](본체의 스푼 화면 보이기 — 판의 ⋯ › 스푼 화면 열기와 같은 길)
  function lost(slot) {
    const doc = win.document, title = doc.createElement("b"), box = doc.createElement("div"), line = doc.createElement("p"), button = doc.createElement("button");
    title.className = "dock-grip"; title.textContent = "라이브콜";
    box.className = "l3-lost"; line.textContent = "라이브콜 판을 열지 못했어요."; line.setAttribute("role", "alert");
    button.type = "button"; button.className = "secondary"; button.textContent = "스푼 화면 열기";
    button.addEventListener("click", () => { act("show-spoon").catch(() => {}); });
    box.append(line, button);
    slot.head.replaceChildren(title); slot.host.replaceChildren(box);
  }
  async function open(state, demo) {
    busy = true;
    try {
      mod ||= await load("./livecall-ui.js");
      const fake = demo === null ? null : await load("./livecall-demo.js");
      if (!want || panel) return;
      const slot = win.junStudioLayout?.call?.(true);
      if (!slot) return;
      held = true;
      if (fails) slot.host.replaceChildren(); // 앞 시도가 남긴 대체 글을 걷는다
      slot.head.innerHTML = mod.headHtml();
      const account = state?.bridge?.account;
      const me = fake ? fake.DEMO_ME : { name: typeof account?.nickname === "string" ? account.nickname : "", pic: typeof account?.profileUrl === "string" ? account.profileUrl : "" };
      // 미리 보기에서는 지어낸 상태에서만 도는 가짜 단추를 넘긴다(livecall-demo.js demoActs — 아무 데도 안 간다)
      const made = panel = mod.mountLivecall(slot.host, { act: fake?.demoActs ? fake.demoActs(demo, (next) => made.update(next)) : act, me, onMenu });
      if (fake) { made.update(fake.demoView(demo)); return; }
      // 붙인 뒤 지금 상태를 한 번 묻는다(본체는 바뀔 때만 보낸다). 그사이 새 상태가 먼저 왔으면 그것이 더 새것이라 버린다.
      let pushed = false;
      off = win.studio.onLivecall((view) => { pushed = true; made.update(view); });
      const first = await act("state").catch(() => null);
      if (!pushed && panel === made && first?.ok === true && first.view) made.update(first.view);
    } catch (error) {
      // 판 파일 불러오기·붙이기·잇기 중 하나가 실패: 보고하고, 반쯤 붙은 판은 떼고, 칸에는 대체 글을 남긴다. 다음 상태 때 한 번만 다시 해 본다(sync).
      fails += 1;
      report(error);
      unmount();
      if (!want) { drop(); return; }
      try {
        const slot = win.junStudioLayout?.call?.(true);
        if (slot) { held = true; lost(slot); }
      } catch (again) { report(again); drop(); } // 대체도 못 그리면 빈 칸을 남기지 않는다
    } finally { busy = false; }
  }
  return {
    // 상태를 받을 때마다(1초): 켤 때·끌 때만 일한다
    sync(state) {
      const demo = scene();
      want = demo !== null || (state?.broadcast?.mode === "livecall" && LIVE_STATES.includes(state.broadcast.state));
      if (!want) { if (panel || held || fails) close(); return; }
      // 칸 배치(studio-layout.js)가 아직 안 차려졌으면(또는 따로 띄운 채팅 창이면) 불러오지 않는다 — 다음 상태 때 다시 본다.
      // 실패는 한 방송에 한 번만 다시 시도한다(fails 2 부터는 대체 글 그대로 — 방송이 끝나면 0 으로).
      if (panel || busy || fails > 1 || typeof win.junStudioLayout?.call !== "function") return;
      void open(state, demo);
    }
  };
}
// </livecall-link>
// <livecall-menu> 라이브콜 판 머리 ⋯ 메뉴에서 판이 알려 온 항목(2026-11-28 — livecall-ui.js 의 onMenu).
//  · 게스트 모두 끄기·초대하기·최근 내린 사람·알림 소리·스푼 화면 열기는 판이 스스로 한다(본체에 바로 — 'invite'·'recent'·'sound'·'show-spoon' 은 알림일 뿐).
//  · 여기서 하는 일은 판 밖에 뜨는 것 하나: 'beta' = 베타 안내 창(글 + [확인]).
//  · 헤드셋 줄은 사용자가 정한 글(11/27 밤) — 소리가 두 번씩 들릴 때만 헤드셋·이어폰을 권한다.
const LC_BETA_LINES = [
  "라콜 방송은 아직 시험 중이에요. 안 되면 스푼 화면으로 할 수 있어요",
  "",
  "· 방송에 노랫소리나 청취자 목소리가 두 번씩 들리면 헤드셋이나 이어폰을 써 주세요",
  "· 오디오 인터페이스의 루프백(되돌림) 마이크는 꺼 주세요",
  "· 라콜 방송은 녹화가 안 돼요",
  "· 효과음·음악은 PC 소리로 함께 나가요"
];
function onCallMenu(id) {
  if (id !== "beta") return;
  // 창을 못 띄워도 판은 그대로 돈다 — 실패는 창의 오류 길(자동 오류 보고)로 넘긴다
  try { Promise.resolve(tell(LC_BETA_LINES.join("\n"))).catch((error) => reportError(error)); } catch (error) { reportError(error); }
}
// </livecall-menu>
const callLink = createCallLink(window, (file) => (file === "./livecall-demo.js" ? import("./livecall-demo.js") : import("./livecall-ui.js")), (id, extra) => onCallMenu(id, extra));
// <livecall-prep> 방송 전 "일반 방송 / 라콜 방송(베타)" 고르기(2026-11-28 — livecall-prep.js). 송출 프로그램에서만 늦게 불러온다(통합판·일반 방송은 이 파일 없이도 그대로 돈다).
//  · lcPrep = 모드 고르기 상자(방송 준비 판, 준비 목록 바로 앞) · lcMic = 라콜 마이크 칸(소리 탭 맨 위) · lcMod = 그 파일의 순수 규칙(글).
//  · 고른 모드는 저장하지 않는다(켤 때마다 일반 방송). 방송 중에는 엔진이 알려 준 그 방송의 모드를 따른다(lcActive).
//  · 라콜 모드에서 달라지는 것: 다시듣기 잠금(options-ui setOptionsMode) · 녹화 안내(recording-ui setRecordingMode) · 콘텐츠 미리설정 탭 감춤(studio-layout — 사용자 "필요없어 안 쓰니까") ·
//    소리 탭의 기존 장치 칸 접기(body[data-lc-mode] — livecall.css) · 시작 단추 글·잠금 · 윗줄 요약 · 준비 목록 "오디오 장치" 줄 · 시작 본문의 mode 칸. 배경·방제·편지함·소리 탭은 그대로.
// (lcPrep · lcMic · lcMod · lcChosen · lcActive · lcBody 는 파일 위쪽 — 다른 그리기 함수들이 먼저 읽는다)
let lcLoading = false, lcFailed = false, lcPainted = "normal", lcKey = "";
// 화면을 모드에 맞춘다(상태를 받을 때마다 — 바뀔 때만 일한다): 방송 중에는 상자를 잠그고, 라콜이면 미리설정 탭·기존 장치 칸을 감추고 라콜 마이크 칸을 보인다.
//  여기서 던져도 일반 방송의 시작 단추 그리기(renderAccessControls)가 멈추지 않게 감싼다 — 오류는 오류 길로.
//  라콜 모드로 바뀌는 순간 콘텐츠 미리설정·녹화본이 이 PC 에서 틀던 소리를 멈추게 알린다(jun-livecall-mode — 감춘 탭 뒤의 소리는 방송에 들어가고 멈출 길이 없다).
function paintLcMode() {
  if (!lcPrep) return;
  try {
    const busy = broadcastActive() || startSubmitting, on = lcActive(), mode = on ? "livecall" : "normal";
    lcPrep.lock(busy, busy ? mode : null);
    if (mode === lcPainted) return;
    lcPainted = mode;
    if (on) document.body.dataset.lcMode = "livecall"; else delete document.body.dataset.lcMode;
    window.junStudioLayout?.mode?.(mode);
    lcMic?.show(on);
    if (on) window.dispatchEvent(new CustomEvent("jun-livecall-mode", { detail: { mode } }));
  } catch (error) { try { window.reportError(error); } catch {} }
}
async function loadLcPrep() {
  if (lcPrep || lcLoading || lcFailed) return;
  if (!wgTop()) return;
  // 칸 배치(studio-layout.js)·준비 목록(control-desk.js)이 차려진 뒤에 놓는다 — 아직이면 다음 상태 때 다시 본다
  const before = document.getElementById("prepProgress"), page = before?.parentElement, audio = document.querySelector('.dock-page[data-page="audio"]');
  if (!before || !page || !audio) return;
  lcLoading = true;
  try {
    const mod = await import("./livecall-prep.js"), rec = await import("./recording-ui.js");
    // 디자인 미리 보기(본체 없음 + 주소에 lcdemo=ready|arming|refused): 지어낸 본체로 방송 전 모습만 그린다
    let side = window.studio ?? null, demo = false;
    if (!side) { const name = new URLSearchParams(location.search).get("lcdemo"); if (name !== null) { const fake = await import("./livecall-demo.js"); if (fake.PREP_SCENES.includes(name)) { side = fake.demoPrepApi(name); demo = true; } } }
    const act = async (name, payload) => (typeof side?.livecall === "function" ? side.livecall(name, payload) : { ok: false, error: "LC_UNAVAILABLE" });
    const listen = typeof side?.onLivecall === "function" ? (fn) => side.onLivecall(fn) : null;
    lcMod = mod;
    lcMic = mod.mountMicBox(audio, { act });
    lcPrep = mod.mountModeBox(page, before, { act, listen, report: (error) => { try { window.reportError(error); } catch {} },
      onMode: (mode) => { setOptionsMode(mode); rec.setRecordingMode(mode); },
      // 준비 상태가 바뀌면(400ms 마다 올 수 있다): 라콜 마이크 칸은 늘 맞추고, 시작 단추·요약·준비 목록은 보이는 것이 바뀔 때만 다시 그린다
      onChange: () => {
        if (!lcPrep) return;
        const view = lcPrep.view(); lcMic.update(view);
        const key = JSON.stringify([lcPrep.mode(), lcPrep.ready(), lcPrep.arming(), mod.micRow(view, lcPrep.arming())]);
        if (key === lcKey) return;
        lcKey = key; if (latest) renderAccessControls();
      } });
    if (demo) lcPrep.set("livecall");
    if (latest) renderAccessControls();
  } catch (error) { lcFailed = true; try { window.reportError(error); } catch {} } // 못 불러오면 상자 없이 일반 방송만(오류 길로 보고 — 다시 시도하지 않는다)
  finally { lcLoading = false; }
}
// </livecall-prep>
// <voice-echo> 소리 탭 "목소리 에코" 카드(2026-11-28 과제 18 — voice-echo-ui.js): 끄기·약하게·노래방 + 내 울림 듣기 + 노래 싱크. 송출 프로그램에서만 늦게 불러온다.
//  소리 탭 판이 차려진 뒤에 놓는다(아직이면 다음 상태 때 다시 본다). 못 불러오면 카드 없이 그대로(오류 길로 한 번 보고 — 다시 시도하지 않는다).
let voiceCard = null, voiceLoading = false, voiceFailed = false;
async function loadVoiceEcho() {
  if (voiceCard || voiceLoading || voiceFailed || !wgTop()) return;
  const audio = document.querySelector('.dock-page[data-page="audio"]');
  if (!audio) return;
  voiceLoading = true;
  try {
    const mod = await import("./voice-echo-ui.js");
    voiceCard = mod.mountVoiceEcho(audio, { post: (path, body) => api(path, { method: "POST", body: JSON.stringify(body) }), device: () => ui.devices.value });
    if (latest) paintVoiceEcho(latest);
  } catch (error) { voiceFailed = true; try { window.reportError(error); } catch {} }
  finally { voiceLoading = false; }
}
function paintVoiceEcho(state) {
  try { voiceCard?.update(state, { livecall: lcActive(), ultra: document.documentElement.dataset.pcMode === "ultra" }); } catch (error) { try { window.reportError(error); } catch {} }
}
// </voice-echo>
function render(state) {
  const receipt = state.studioConnector;
  txt(document.getElementById('studioReceipt'), receipt
    ? `${receipt.account.nickname} · ${new Date(receipt.receivedAt).toLocaleTimeString()} 계정 전달 확인 (송출 연결 전)`
    : '전용 확장에서 전달받은 계정이 없어요.');
  const probeMessages = {
    'read-confirmed': '로그인 요청·현재 방송 조회를 확인했어요. 독립 송출은 아직 검증 전이에요.',
    'wrong-page': '한국 스푼 홈페이지 탭에서 확장을 실행해 주세요.',
    'account-changed': '검사 중 계정이 바뀌었거나 로그아웃됐어요. 로그인 후 새 코드로 다시 검사하세요.',
    'runtime-unavailable': '스푼 페이지의 연결 기능을 찾지 못했어요. 페이지를 새로고침하고 다시 검사하세요.',
    'login-required': '로그인 요청을 확인하지 못했어요. 스푼에 다시 로그인하고 검사해 주세요.',
    'timeout': '스푼 응답 시간이 초과됐어요. 잠시 후 새 코드로 다시 검사하세요.',
    'request-failed': '스푼 조회 응답을 확인하지 못했어요. 이 화면의 검사 결과를 알려 주세요.'
  };
  txt(document.getElementById('studioProbe'), receipt?.probe
    ? probeMessages[receipt.probe.state] || '알 수 없는 검사 결과예요.'
    : '실제 로그인 요청 검사는 아직 하지 않았어요.');
  txt(document.getElementById('studioProbeSteps'), receipt?.probe
    ? [['runtime','페이지 연결'],['refresh','로그인 갱신 검사'],['accountRequest','계정 전용 조회'],['liveRequest','현재 방송 조회']]
      .map(([key,label]) => `${label}: ${receipt.probe.steps[key] ? '확인' : '미확인'}`).join(' · ')
    : '');

  latest = state;
  versionMismatch = state.appId !== EXPECTED_APP_ID || state.appVersion !== EXPECTED_APP_VERSION;
  ui.versionWarning.hidden = !versionMismatch;
  const accountId = state.bridge.account?.id ?? null;
  if (accountId !== lastAccountId) {
    lastAccountId = accountId;
    resetAccessChoices();
    presets = accountId ? readPresets(localStorage, Number(accountId)) : [];
    txt(ui.presetMessage, accountId ? "프리셋을 불러오거나 현재 설정을 저장하세요." : "스푼 계정을 연결하면 프리셋을 저장할 수 있어요.");
  }
  window.dispatchEvent(new CustomEvent('jun-input-status',{detail:state}));
  const ready = !versionMismatch && state.bridge.paired && state.bridge.transportReady;
  const streaming = state.startInProgress || ["starting", "streaming", "stopping"].includes(state.broadcast.state);
  const mayNeedStop = streaming || Boolean(state.broadcast.liveId) || state.broadcast.state === "failed";
  const activeNow = Boolean(mayNeedStop || state.broadcast.state === "failed");
  if (activeNow && !observedActiveLive) studioView = "live";
  if (!activeNow && observedActiveLive) studioView = "setup";
  observedActiveLive = activeNow;
  setStudioView(studioView);
  txt(ui.badge, state.broadcast.state === "streaming" ? "방송 중" : ready ? "연결됨" : state.bridge.pairing ? "승인 대기" : "연결 필요");
  ui.badge.className = `badge ${state.broadcast.state === "streaming" ? "hot" : ready ? "ok" : ""}`;
  txt(ui.account, state.bridge.account ? ready ? `${state.bridge.account.nickname} 계정이 연결됐어요.` : `${state.bridge.account.nickname} · 이전 계정 정보예요. 현재 스푼 연결을 확인해 주세요.` : "스푼 로그인을 기다리고 있어요.");
  // 이미 연결됐으면 로그인 단추는 눈에 덜 띄게(2026-11-06 — 연결된 뒤에도 파란 큰 단추라 "아직 로그인해야 하나?"로 보였다)
  if (ui.connect.classList.contains("secondary") !== Boolean(ready)) ui.connect.classList.toggle("secondary", Boolean(ready));
  ui.connect.disabled = streaming || versionMismatch;
  ui.audioCheck.disabled = versionMismatch || streaming || state.updateReserved || !ui.devices.value || state.audioCheck?.state === "checking";
  ui.stop.disabled = !mayNeedStop;
  renderLiveAlerts(state);
  callLink.sync(state);
  void loadLcPrep();
  void loadVoiceEcho(); paintVoiceEcho(state);
  try { popups?.status(state); } catch {}
  if (state.broadcast.state === "streaming" && state.broadcast.reconnecting) txt(ui.result, `소리 송출이 끊겨 다시 연결하고 있어요. (${state.broadcast.reconnecting}번째) 방송은 닫지 않았어요.`);
  else if (state.broadcast.state === "streaming" && state.broadcast.inputLost) txt(ui.result, `마이크·PC 소리 입력이 끊겨 다시 연결하고 있어요. 방송은 그대로예요.`);
  // 방송 번호(ID)는 DJ에게 쓸모가 없어 뺐다(2026-11-06) — 노트북 화면에서 이 줄이 잘려 정작 "소리 확인" 안내가 안 보였다
  else if (state.broadcast.state === "streaming") txt(ui.result, `${visibilityNames[state.broadcast.type] ?? "선택한 범위"} 방송 중 · 휴대폰으로 소리를 확인해 보세요.`);
  else if (state.broadcast.state === "failed") txt(ui.result, `송출 실패: ${state.broadcast.error}`);
  else if (state.broadcast.error) txt(ui.result, `오류: ${state.broadcast.error}`);
  else if (versionMismatch) {
    txt(ui.result, OLD_PROGRAM_TEXT);
    ui.result.dataset.keep = "true";
  }
  // 방송 전에는 상태 칸("준비 2/5")과 지금 할 일 한 줄로 충분하다 — "아직 방송하지 않았어요." 를 덧붙이면 노트북에서 두 글이 다 잘렸다(2026-11-16 S14)
  else if (state.broadcast.state === "idle" && !ui.result.dataset.keep) txt(ui.result, "");
  // 끊김·입력 끊김·실패 안내는 노트북(1366)에서 방송 제목보다 먼저 보이게(control-desk.css 가 is-alert 일 때 제목을 먼저 줄인다)
  const resultAlert = (state.broadcast.state === "streaming" && Boolean(state.broadcast.reconnecting || state.broadcast.inputLost)) || state.broadcast.state === "failed" || Boolean(state.broadcast.error);
  if (ui.result.classList.contains("is-alert") !== resultAlert) ui.result.classList.toggle("is-alert", resultAlert);
  ui.audioCheck.textContent=state.inputMixer?.settings.mode==='split'?'따로 받기 소리 확인':'5초 소리 확인';
  const check = state.audioCheck;
  if (check?.state === "done" && check.device === ui.devices.value) {
    const peak = check.peakDb === null ? "측정 불가" : `${check.peakDb.toFixed(1)} dB`;
    txt(ui.audioCheckText, check.audible ? `소리가 확인됐어요 · 최고 ${peak}` : `거의 소리가 없어요 · 최고 ${peak} · 장치 음량을 확인하거나 다른 장치를 골라 보세요.`);
    ui.meterFill.style.width = check.peakDb === null ? "0%" : `${Math.max(0, Math.min(100, (check.peakDb + 60) * (100 / 60)))}%`;
    ui.meterFill.className = check.audible ? "audible" : "quiet";
  } else if (check?.state === "checking" && check.device === ui.devices.value) {
    txt(ui.audioCheckText, "5초 동안 소리를 들어 봐요. 마이크만 들어오는 장치면 PC 소리는 잡히지 않아요.");
    ui.meterFill.style.width = "35%";
    ui.meterFill.className = "checking";
  }
  renderAccessControls();
  renderPresets();
  maybeApplyDefaultPreset(state);
  if (ready && visibilityType() === 3 && !plansAttempted && !plansLoading) void loadPlans();
  const managerEdit = state.features?.managerEdit !== false;
  if (!managerEdit) lockManagerSection();
  if (managerEdit && ready && state.broadcast.state === "idle" && !managersAttempted && !managersBusy) void loadManagers();
}

// 심사용: 고정 매니저 칸의 조작은 숨기고 안내 한 줄만 보여 준다(스푼 안내: 매니저 지정은 DJ가 스푼 앱에서 직접).
function lockManagerSection() {
  const section = document.getElementById("managerSection");
  if (!section || section.dataset.reviewLocked === "1") return;
  section.dataset.reviewLocked = "1";
  for (const el of section.querySelectorAll('.section-heading .hint, #refreshManagersButton, #managerMessage, #managerReconnectButton, #managerList, label[for="managerSearchInput"], .row, #managerSearchResults')) el.style.display = "none";
  const note = document.createElement("p");
  note.className = "hint review-note";
  note.textContent = "매니저 지정은 스푼 앱에서 직접 해 주세요. (스푼 안내에 따라 심사용에서는 뺐어요)";
  section.append(note);
}

// 1초마다 상태 묻기: 앞 요청이 끝나기 전에는 다시 묻지 않는다. 배경 목록은 가진 번호(bg)와 다를 때만 받는다(2026-10-09 —
// 사진 2000장이면 목록이 0.6MB라 1초마다 받기에는 컸다). 목록이 빠진 답이면 가진 목록을 그대로 쓴다.
let statusTask = null;
async function fetchStatus() {
  try {
    const known = latest?.backgroundsVersion;
    const state = await api(`/api/status${known ? `?bg=${encodeURIComponent(known)}` : ""}`);
    if (!Array.isArray(state.backgrounds) && latest && state.backgroundsVersion === known) { state.backgrounds = latest.backgrounds; state.backgroundFolders = latest.backgroundFolders; }
    render(state);
  }
  catch (error) { ui.result.textContent = error.message; window.dispatchEvent(new CustomEvent("jun-status-fail")); } // 연결 신호등(studio-signal.js)이 엔진이 답하지 않는 것을 셈
}
// 직접 부르면(시작·종료 뒤) 앞 요청을 기다린 뒤 새로 묻는다. 1초마다는 pollStatus(앞 요청이 남아 있으면 건너뛴다).
async function refreshStatus() {
  if (statusTask) await statusTask.catch(() => {});
  const task = statusTask = fetchStatus();
  try { await task; } finally { if (statusTask === task) statusTask = null; }
}
// 창이 작업 표시줄로 내려가 있고 방송도 안 하면 5초에 한 번만 묻는다(묶음 9 — 방송 중·시작 중에는 그대로 1초. 창을 다시 띄우면 다음 박자에 바로)
let hiddenPolls = 0;
const quietHidden = () => { try { return !broadcastActive() && !startSubmitting && (document.visibilityState === "hidden" || window.studioWindow?.windowHidden?.() === true); } catch { return false; } };
function pollStatus() { if (statusTask) return; if (quietHidden() && ++hiddenPolls % 5) return; hiddenPolls = 0; void refreshStatus(); }

async function loadDevices() {
  const selected = ui.devices.value;
  ui.devices.innerHTML = '<option value="">불러오는 중…</option>';
  try {
    const { devices } = await api("/api/devices");
    ui.audioDeviceError.hidden = true;
    ui.audioDeviceError.textContent = "";
    ui.devices.innerHTML = '<option value="">장치를 선택하세요</option>';
    const recommended = devices.find((device) => /^Streaming\b/i.test(device));
    for (const device of devices) {
      const option = document.createElement("option");
      option.value = device;
      option.textContent = device === recommended ? `${device} (DSP 루프백 권장)` : device;
      option.selected = device === (selected || recommended);
      ui.devices.append(option);
    }
  } catch (error) {
    ui.devices.innerHTML = '<option value="">장치 확인 실패</option>';
    ui.audioDeviceError.textContent = `오디오 장치를 불러오지 못했어요: ${error.message}`;
    ui.audioDeviceError.hidden = false;
  }
  devicesListed = true;
  if (latest) render(latest);
}

async function loadManagers() {
  managersBusy = true;
  managersAttempted = true;
  managersError = "";
  renderAccessControls();
  try {
    ({ managers } = await api("/api/managers", { method: "POST", body: "{}" }));
  } catch (error) {
    managersError = error.message;
  } finally {
    managersBusy = false;
    renderAccessControls();
  }
}

async function searchManagers() {
  const query = ui.managerSearch.value.trim();
  if (!query) {
    managersError = "검색할 팔로워의 닉네임을 입력해 주세요.";
    renderAccessControls();
    return;
  }
  managersBusy = true;
  managersError = "";
  managerSearchResults = [];
  renderAccessControls();
  try {
    ({ followers: managerSearchResults } = await api("/api/managers/search", {
      method: "POST",
      body: JSON.stringify({ query })
    }));
    if (managerSearchResults.length === 0) managersError = "일치하는 팔로워를 찾지 못했어요.";
  } catch (error) {
    managersError = error.message;
  } finally {
    managersBusy = false;
    renderAccessControls();
  }
}

async function changeManager(action, person) {
  managersBusy = true;
  managersError = action === "add" ? `${person.nickname} 님을 추가하고 스푼 서버에서 확인하는 중이에요…` : `${person.nickname} 님을 해제하고 스푼 서버에서 확인하는 중이에요…`;
  renderAccessControls();
  try {
    ({ managers } = await api(`/api/managers/${action}`, {
      method: "POST",
      body: JSON.stringify({ userId: person.id })
    }));
    managerSearchResults = [];
    ui.managerSearch.value = "";
    managersError = "";
  } catch (error) {
    managersError = error.message;
  } finally {
    managersBusy = false;
    managersAttempted = true;
    renderAccessControls();
  }
}

async function searchFans() {
  const query = ui.fanSearch.value.trim();
  if (!query) {
    ui.fanMessage.textContent = "검색할 닉네임을 입력해 주세요.";
    return;
  }
  fanLoading = true;
  fanLookupFailed = false;
  ui.fanMessage.textContent = "팔로워를 찾는 중이에요…";
  renderAccessControls();
  try {
    ({ fans: fanResults } = await api("/api/fans", { method: "POST", body: JSON.stringify({ query }) }));
    ui.fanMessage.textContent = fanResults.length ? "초대할 계정의 ‘초대’를 누르세요." : "일치하는 팔로워를 찾지 못했어요.";
  } catch (error) {
    fanResults = [];
    fanLookupFailed = true;
    ui.fanMessage.textContent = error.message;
  } finally {
    fanLoading = false;
    renderAccessControls();
  }
}

async function selectAllFans() {
  fanLoading = true;
  fanLookupFailed = false;
  ui.fanMessage.textContent = "초대할 팔로워를 확인하는 중이에요…";
  renderAccessControls();
  try {
    const { fans } = await api("/api/fans/select-all", { method: "POST", body: "{}" });
    selectedFans.clear();
    for (const fan of fans) selectedFans.set(fan.id, fan);
    fanResults = [];
    ui.fanMessage.textContent = fans.length
      ? `팔로워 ${fans.length}명을 초대 목록에 넣었어요.`
      : "초대할 팔로워가 없어요.";
  } catch (error) {
    fanLookupFailed = true;
    ui.fanMessage.textContent = error.message;
  } finally {
    fanLoading = false;
    renderAccessControls();
  }
}

async function loadPlans() {
  plansLoading = true;
  plansAttempted = true;
  plansError = "";
  renderAccessControls();
  try {
    ({ plans } = await api("/api/subscription-plans", { method: "POST", body: "{}" }));
    if (plans.length === 1) selectedPlanKey = plans[0].planKey;
    else if (!plans.some((plan) => plan.planKey === selectedPlanKey)) selectedPlanKey = "";
  } catch (error) {
    plans = [];
    selectedPlanKey = "";
    plansError = error.message;
  } finally {
    plansLoading = false;
    renderAccessControls();
  }
}

ui.connect.addEventListener("click", async () => {
  try {
    window.open("https://www.spooncast.net/kr/live#studio-in-app", "_blank", "noopener");
    ui.result.textContent = "앱 안에서 로그인하면 자동 연결돼요.";
    ui.result.dataset.keep = "true";
    await refreshStatus();
  } catch (error) { ui.result.textContent = error.message; }
});
ui.addBackground.addEventListener("click", addSelectedBackgrounds);
ui.linkBackgroundFolder.addEventListener("click", () => void linkBackgroundFolder().catch((error) => { ui.backgroundMessage.textContent = error.message; }));
ui.refreshBackgroundFolders.addEventListener("click", () => void refreshBackgroundFolders().catch((error) => { ui.backgroundMessage.textContent = error.message; }));
ui.refresh.addEventListener("click", loadDevices);
document.getElementById("managerReconnectButton").addEventListener("click",()=>ui.connect.click());
ui.refreshManagers.addEventListener("click", loadManagers);
ui.managerSearchButton.addEventListener("click", searchManagers);
ui.managerSearch.addEventListener("keydown", (event) => {
  if (enterKey(event)) {
    event.preventDefault();
    void searchManagers();
  }
});
ui.devices.addEventListener("change", () => {
  ui.meterFill.style.width = "0%";
  ui.audioCheckText.textContent = "PC 소리가 함께 들어오는 장치가 없으면 '마이크 · PC 소리'에서 '따로 받기'를 고르고 적용한 뒤 확인해 주세요.";
  if (latest) render(latest);
});
ui.title.addEventListener("input", renderAccessControls);
ui.tags?.addEventListener("input", renderAccessControls);
ui.viewSwitcher.addEventListener("click", (event) => { const button = event.target.closest("button[data-studio-view]"); if (button) setStudioView(button.dataset.studioView); });
function goToCheck(target) {
  if (!target) return;
  window.dispatchEvent(new CustomEvent("jun-studio-reveal", {detail: {section: target.section}}));
  const section = document.getElementById(target.box || target.section); // box = 탭은 section 으로 찾고 보여 줄 칸은 따로일 때(라콜 마이크 칸)
  section?.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => section?.querySelector(target.focus)?.focus(), 350);
}
ui.nextRequired.addEventListener("click", () => goToCheck(nextRequiredTarget));
// 방송 준비 탭 맨 위 진행 표시(2026-11-17 UI 검토 S11): 맨 위 줄 "준비 n/5"와 같은 다섯 가지를 한 목록으로(예전에는 칸 안 1·2·3 단계가 따로 있어 두 곳을 번갈아 봐야 했다).
// 끝난 것은 ✓ 작은 표로 접고, 남은 것은 단추(누르면 그 칸으로). 칸(#prepProgress)은 control-desk.js 가 방송 준비 탭 맨 위에 만든다.
let prepSignature = "";
function paintPrepProgress(checks, completed) {
  const box = document.getElementById("prepProgress");
  if (!box) return;
  // 송출 프로그램(화이트 갤러리): 같은 다섯 가지를 "준비 n/5" + 가는 막대 + 줄(이름 · 지금 값 — 빠진 줄은 "골라 주세요")로. 값은 그 입력칸 · 엔진 상태 그대로.
  if (wgTop()) {
    const rows = prepRows(checks, { account: latest?.bridge?.account?.nickname, audio: ui.devices.selectedOptions?.[0]?.textContent, topic: LIVE_TOPICS.find((item) => item.id === selectedTopic())?.label, title: ui.title.value, access: visibilityNames[visibilityType()] });
    if (lcChosen() && rows[1]?.ok) rows[1].value = lcMod.micRow(lcPrep.view()).value; // 라콜 모드: "오디오 장치" 줄의 값은 고른 라콜 마이크 이름
    const key = "wg|" + JSON.stringify(rows) + checks.map((c) => c.focus).join("|");
    if (key === prepSignature) return;
    prepSignature = key;
    paintPrep(box, rows, (index) => goToCheck(checks[index]));
    return;
  }
  const sig = checks.map((c) => `${c.label}:${c.ok ? 1 : 0}`).join("|");
  if (sig === prepSignature) return;
  prepSignature = sig;
  const head = document.createElement("p"); head.className = "prep-head";
  const count = document.createElement("strong"); count.textContent = completed === checks.length ? "방송 준비 끝" : `방송 준비 ${completed} / ${checks.length}`;
  const tip = document.createElement("span"); tip.textContent = completed === checks.length ? "맨 위 \"방송 시작\"을 누르면 돼요." : "남은 일을 누르면 그 칸으로 가요.";
  head.append(count, tip);
  const list = document.createElement("ol"); list.className = "prep-list";
  for (const check of checks) {
    const item = document.createElement("li"); item.dataset.done = check.ok ? "1" : "0";
    if (check.ok) { item.textContent = `✓ ${check.label}`; item.setAttribute("aria-label", `${check.label} 끝`); }
    else { const b = document.createElement("button"); b.type = "button"; b.className = "secondary small"; b.textContent = check.next; b.addEventListener("click", () => goToCheck(check)); item.append(b); }
    list.append(item);
  }
  box.replaceChildren(head, list);
}
ui.presetName.addEventListener("input", renderPresets);
ui.savePreset.addEventListener("click", () => {
  try {
    if (presets.length >= MAX_PRESETS) throw new Error("프리셋은 최대 3개까지 저장할 수 있어요.");
    const preset = presetDraft(ui.presetName.value); savePresetList([...presets, preset]); ui.presetName.value = ""; ui.presetMessage.textContent = `‘${preset.name}’${eul(preset.name)} 저장했어요.`; renderPresets();
  } catch (error) { ui.presetMessage.textContent = error.message; }
});
ui.goalEnabled.addEventListener("change", renderAccessControls);
ui.goalTitle.addEventListener("input", renderAccessControls);
ui.goalCount.addEventListener("input", renderAccessControls);
ui.visibility.addEventListener("change", () => {
  renderAccessControls();
  if (visibilityType() === 3 && latest?.bridge.transportReady && !plansAttempted) void loadPlans();
});
ui.fanSearchButton.addEventListener("click", searchFans);
ui.fanSelectAll.addEventListener("click", selectAllFans);
ui.fanSearch.addEventListener("keydown", (event) => {
  if (enterKey(event)) {
    event.preventDefault();
    void searchFans();
  }
});
ui.refreshPlans.addEventListener("click", loadPlans);
ui.audioCheck.addEventListener("click", async () => {
  if(latest?.inputMixer?.settings.mode==='split'){document.getElementById('checkInputMixer').click();document.getElementById('mixerSection').scrollIntoView({block:'center'});return;}
  ui.audioCheck.disabled = true;
  ui.audioCheckText.textContent = "5초 동안 듣는 중이에요. 지금 말하고 음악을 재생하세요…";
  try { render(await api("/api/audio-check", { method: "POST", body: JSON.stringify({ device: ui.devices.value }) })); }
  catch (error) { ui.audioCheckText.textContent = `소리 확인 실패: ${error.message}`; await refreshStatus(); }
});
ui.start.addEventListener("click", async () => {
  if (startSubmitting) return;
  // 고른 모드(라콜이면 준비가 끝났을 때만 — 단추가 잠겨 있지만 한 번 더 본다). 일반 방송은 예전 그대로.
  const mode = lcChosen() ? "livecall" : "normal";
  if (mode === "livecall" && !lcPrep.ready()) return;
  let topic;
  try { topic = requireLiveTopic(selectedTopic()); }
  catch (error) { ui.result.textContent = error.message; return; }
  const type = visibilityType();
  if (!accessIsReady()) {
    ui.result.textContent = type === 1 ? "팬 공개로 초대할 팔로워를 먼저 선택해 주세요." :
      type === 3 ? "구독 플랜을 확인하고 선택해 주세요." : "공개 범위를 선택해 주세요.";
    return;
  }
  let tags;
  try { tags = normalizeLiveTags(ui.tags?.value ?? ""); }
  catch (error) { ui.result.textContent = error.message; ui.tags?.focus(); return; }
  // 라콜 방송: 확인 창에 한 줄 더(베타 · 게스트 수 · 녹화 안 됨). 묻는 동안 준비가 풀렸으면 시작하지 않고 한 줄로 알린다(켤 수 없어 일반으로 돌아갔으면 상자 아래 띠가 말한다).
  //  (모양이 "} else" 다음 줄 if 인 까닭: 일반 방송의 아래 확인 줄과 그 다음 줄은 기존 시험 pins-ui-studio 가 글자로 지킨다 — 그 줄을 그대로 두려고 라콜 갈래를 앞 줄에 붙였다)
  if (mode === "livecall") {
    if (!await confirmAction(startConfirmText({ title: ui.title.value, topic: topic.label, visibility: visibilityNames[type], tags, mode }))) return;
    if (!lcChosen() || !lcPrep.ready()) { if (lcChosen()) ui.result.textContent = lcMod.PREP_TEXT.notReady; return; }
  } else
  if (!await confirmAction(startConfirmText({ title: ui.title.value, topic: topic.label, visibility: visibilityNames[type], tags }))) return;
  // 시작 의식(소리가 방송에 안 들어가게 시작 요청 전에 끝남 · 움직임·소리 화면에서 끌 수 있음)
  if (!await runRitual()) return;
  rememberTitle(titleStore(), ui.title.value);
  rememberTags(titleStore(), tags);
  startSubmitting = true;
  try {
    // 확인 창과 시작 효과가 뜬 동안 공개 범위가 달라졌다면 다시 확인해야 한다.
    if (type !== visibilityType() || !accessIsReady()) {
      ui.result.textContent = "공개 범위를 다시 확인해 주세요.";
      return;
    }
    renderAccessControls();
    ui.start.disabled = true;
    ui.result.textContent = mode === "livecall" ? lcMod.PREP_TEXT.starting : "방송과 음성 송출을 시작하는 중이에요…";
    ui.result.dataset.keep = "true";
    const body = {
      topic: topic.id,
      notice: normalizeLiveNotice(ui.liveNotice.value),
      tags,
      title: ui.title.value,
      device: ui.devices.value,
      type,
      inviteMemberIds: type === 1 ? [...selectedFans.keys()] : [],
      spoonGoal: spoonGoalPayload(),
      options: selectedOptions(),
      ...(type === 3 ? { planKey: selectedPlanKey } : {})
    };
    render(await api("/api/start", { method: "POST", body: JSON.stringify(lcBody(body, mode)) })); // 라콜이면 mode 칸을 더한다(일반은 예전 본문 그대로)
  } catch (error) {
    ui.result.textContent = `시작 실패: ${error.message}`;
    // 일반 방송인데 본체가 라콜 준비를 든 채라 거절됐으면(화면만 다시 불러온 뒤 등): 장전을 풀고 다시 누르라고 알린다(못 풀면 상자 아래 띠)
    if (error.code === "LC_ARMED" && mode === "normal" && lcPrep && await lcPrep.release()) ui.result.textContent = lcMod.PREP_TEXT.dropped;
    await refreshStatus();
  } finally {
    startSubmitting = false;
    renderAccessControls();
  }
});
// 방송 종료: 방송 중이면 한 번 묻는다(2026-11-06 — 맨 위 줄 단추라 방송 중에 잘못 누르면 묻지 않고 바로 끝났다). 묻는 동안 다시 누르지 않게.
let stopAsking = false;
ui.stop.addEventListener("click", async () => {
  if (stopAsking) return;
  const liveId = latest?.program === "studio" && !latest.features?.embedded ? latest.broadcast?.liveId : null;
  if (stopNeedsConfirm(latest)) {
    stopAsking = true;
    // 송출 프로그램: 기본 단추 "계속 방송하기" + 지금 듣는 청취자 · 방송 시간 · 받은 스푼(상태 표시창이 쓰는 값 — 모르는 것은 뺀다). 방송 제목 줄은 숫자 줄이 대신한다.
    try { if (!await confirmAction(stopConfirmText(wgTop() ? {} : { title: latest?.broadcast?.title }), "방송 끝내기", wgTop() ? { cancelLabel: "계속 방송하기", lead: true, stats: stopSummary(lcdModel({ ...latest, liveStats })) } : {})) return; }
    finally { stopAsking = false; }
  }
  stopAsking = true;
  ui.stop.disabled = true;
  ui.result.textContent = "방송을 종료하는 중이에요…";
  try {
    delete ui.result.dataset.keep;
    render(await api(liveId ? "/api/stop?liveId=" + liveId : "/api/stop", { method: "POST", body: "{}" }));
  } catch (error) { if (liveId && latest?.broadcast?.liveId === liveId) ui.stop.disabled = false; ui.result.textContent = `종료 실패: ${error.message}`; }
  finally { stopAsking = false; }
});

await refreshStatus();
// Audio device discovery must not delay chat controls during reconnection.
void loadDevices();
let livePanel;
popups = setupPopups({ api, getState: () => versionMismatch ? null : latest, insertDraft: insertChatDraft });
const chatController = setupChat({ api, getState: () => versionMismatch ? null : latest, onProfile:(person,context)=>livePanel.openProfile(person,context,{card:true}), popups });
setInterval(pollStatus, 1000);

livePanel = setupLiveDashboard({ api, getState: () => versionMismatch ? null : latest, refreshState: refreshStatus });

const studioCode = document.getElementById('studioCode');
const studioCodeMessage = document.getElementById('studioCodeMessage');
document.getElementById('studioCodeButton').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/studio-connector/code', { method: 'POST' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    studioCode.value = data.code; studioCode.hidden = false;
    document.getElementById('studioCopyButton').hidden = false;
    studioCodeMessage.textContent = '5분 동안 한 번만 사용할 수 있어요. 새 코드를 발급하면 이전 코드는 만료돼요.';
  } catch { studioCodeMessage.textContent = '코드를 발급하지 못했어요. 프로그램 연결을 확인해 주세요.'; }
});
document.getElementById('studioCopyButton').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(studioCode.value); studioCodeMessage.textContent = '복사했어요. 스푼 탭의 전용 확장에 붙여 넣으세요.'; }
  catch { studioCode.focus(); studioCode.select(); studioCodeMessage.textContent = '선택한 코드를 Ctrl+C로 복사해 주세요.'; }
});

setupWindowTools();

setupChatTools({api,getState:()=>versionMismatch?null:latest,sendQuickMessage:chatController.sendQuickMessage});
setupLiveGames({api});
setupStudioTools({getState:()=>latest});

setupCompactChat();
setupUpdates();
// 송출 프로그램(따로 설치한 판)만: 예전 방송 관리 바로가기 숨기기, "예전 통합판(JUN LIVE)에서 송출 설정 가져오기".
setupStudioSide({getState:()=>versionMismatch?null:latest});

// LIVE 첫 방송과 세부 설정은 같은 입력 장치와 송출 절차를 사용한다.
if (latest?.program === 'studio' && !new URLSearchParams(location.search).has('chatOnly')) {
  const {mountLive} = await import('./live-first.js');
  mountLive({ui, api, openProfile:livePanel.openProfile, refreshStatus, get:()=>({state:latest, liveStats, checks:liveChecks, topic:selectedTopic(),
    visibility:visibilityNames[visibilityType()] ?? "공개 범위 선택", type:visibilityType(), lc:lcChosen()}), renderAccessControls});
}
