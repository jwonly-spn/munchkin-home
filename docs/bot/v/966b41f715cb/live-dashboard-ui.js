import {badgeNode,moderationActions} from './listener-ui.js';
import {starButton} from './focused-chat.js';
import { confirmAction } from "./dialogs.js";
import { programOf } from "./studio-program.js";
import { setupListenerCard } from "./listener-card-panel.js";
// 한 번에 쓸 수 있는 개수 — 엔진(src/live-dashboard.mjs itemLimit)과 같은 셈(2026-10-25 로켓 부스트: 1회 한도가 비어 있으면 1개, 남은 개수를 모르면 1개, 0 이면 못 씀)
export const itemLimit = item => { const left = item?.remaining ?? 1; return left < 1 ? 0 : Math.min(left, item?.maxUse || 1, 1000); };
export function setupLiveDashboard({ api, getState, refreshState }) {
  const $ = id => document.getElementById(id), format = value => value === null || value === undefined ? "미확인" : value.toLocaleString("ko-KR");
  const post = (path, body) => api(path, { method: "POST", body: JSON.stringify(body) });
  let tab = "chat", activeScope = "", summary = null, page = null, rows = [], busy = false, statsBusy = false, actionBusy = false, editBusy = false;
  // 맨 위 줄 상태 표시창(studio-lcd.js)이 읽는 숫자 — 방송 요약을 받을 때마다 알린다(처음 지울 때는 null)
  const announceStats = (detail) => { try { window.dispatchEvent(new CustomEvent("jun-live-stats", { detail })); } catch {} };
  // 청취자 정보 칸(A5-5): 채팅 이름·청취자 목록을 누르면 채팅 기록 위에 열린다(예전 관리 창은 그대로 두되 부르지 않는다)
  const cardHost = $("listenerCardHost"), card = cardHost ? setupListenerCard({ host: cardHost }) : null, sponsorSpoons = new Map();
  let profile = null, selectedItem = null, profileRevision = 0, revision = 0, nextRefresh = 0, nextStats = 0;
  const live = () => getState()?.broadcast?.state === "streaming";
  const ready = () => Boolean(getState()?.bridge?.paired && getState()?.bridge?.transportReady);
  const ranksUnavailable = () => tab === "ranks" && live() && getState()?.broadcast?.type !== 0;
  const scope = () => `${getState()?.bridge?.account?.id ?? ""}:${getState()?.broadcast?.liveId ?? ""}`;
  const kind = () => tab === "ranks" ? $("rankKind").value : tab;
  const setDisabled = (node, value) => { if (node.disabled !== value) node.disabled = value; };
  const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
  function avatar(person) {
    const node = el("span", person.nickname?.slice(0, 1) || "♪", "listener-avatar");
    const url = person.profileUrl || person.thumbnail;
    if (url?.startsWith("https://")) { const img = el("img"); img.src = url; img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer"; img.addEventListener("error", () => img.remove()); node.append(img); }
    return node;
  }
  function resetScope() {
    const current = scope(); if (current === activeScope) return;
    activeScope = current; revision++; summary = null; page = null; rows = []; profile = null; selectedItem = null;
    card?.close(); $("listenerDialog").close(); $("itemDialog").close(); $("liveDataRows").replaceChildren(); $("liveDataMore").hidden = true;
    $("liveEditFeedback").textContent = ""; $("liveStatsError").textContent = "";
    const state = getState()?.broadcast;
    $("liveTitle").value = state?.title ?? "";
    for (const id of ["totalSpoons", "totalLikes", "listenerCount"]) $(id).textContent = "—";
    nextRefresh = 0; nextStats = 0; announceStats(null);
  }
  function controls() {
    $("liveConsole").hidden = !live();
    setDisabled($("applyLiveEdit"), !live() || !ready() || !summary || editBusy || !$("liveTitle").value.trim());
    setDisabled($("liveTitle"), editBusy || !live());
    $("refreshLiveData").disabled = busy || !ready() || ranksUnavailable() || (tab !== "inventory" && !live());
    $("rankKind").disabled = ranksUnavailable();
    $("liveDataMore").disabled = busy;
  }
  async function stats() {
    if (!live() || !ready() || statsBusy) return;
    const captured = scope(); statsBusy = true;
    try {
      const result = await api("/api/live-dashboard?kind=summary"); if (captured !== scope() || !live()) return;
      summary = result; announceStats({ listeners: result.listeners, totalLikes: result.totalLikes, totalSpoons: result.totalSpoons });
      $("totalSpoons").textContent = format(result.totalSpoons); $("totalLikes").textContent = format(result.totalLikes); $("listenerCount").textContent = format(result.listeners);
      $("liveStatsTime").textContent = `${new Date().toLocaleTimeString("ko-KR")} 갱신`;
      $("liveStatsError").textContent = "";
    } catch (error) { if (captured === scope()) { summary = null; $("liveStatsError").textContent = `통계 조회 실패: ${error.message} 보이는 숫자는 마지막으로 불러온 값이에요.`; } }
    finally { statsBusy = false; nextStats = Date.now() + 5000; controls(); }
  }
  function renderRows() {
    const list = $("liveDataRows"); list.replaceChildren();
    if (!rows.length) { list.append(el("p", tab === "inventory" ? "가진 DJ 아이템이 없어요." : "보여 줄 목록이 없어요.", "hint")); return; }
    rows.forEach((p, i) => {
      const row = el("button", undefined, "listener-row"); row.type = "button";
      if (tab === "ranks") row.append(el("span", String(i + 1), "rank-number"));
      row.append(avatar(p)); const text = el("span", undefined, "listener-description"); text.append(el("strong", p.nickname || p.title));
      if (tab === "inventory") text.append(el("small", `남은 개수 ${format(p.remaining)} · 한 번에 ${format(itemLimit(p))}개까지`));
      else if (tab === "listeners") text.append(el("small", `${p.tag?`@${p.tag} · `:""}${p.isManager ? "매니저 · " : ""}내 방송 누적 ${format(p.cumulativeSpoons)} 스푼`));
      else text.append(el("small", `${format(kind() === "likes" ? p.likes : p.spoons)} ${kind() === "likes" ? "좋아요" : "스푼"}`));
      row.append(text); row.addEventListener("click", () => tab === "inventory" ? openItem(p) : openProfile(p, page, { card: true }));
      row.setAttribute("aria-label", tab === "inventory" ? `${p.title} 아이템 보기` : `${p.nickname} 프로필 및 관리`);
      // 청취자 목록: 이름 옆 ☆로 지정 채팅에 넣고 뺀다(행 단추 안에는 단추를 둘 수 없어 옆에 둔다).
      if (tab === "listeners" && p.tag) { const wrap = el("div", undefined, "listener-row-wrap"); wrap.append(row, starButton({ tag: p.tag, nickname: p.nickname }, { onError: message => { $("liveDataError").textContent = message; } })); list.append(wrap); }
      else list.append(row);
    });
  }
  async function load(more = false) {
    if (busy || tab === "chat" || !ready() || (tab !== "inventory" && !live())) return;
    if (ranksUnavailable()) {
      page = null; rows = []; $("liveDataRows").replaceChildren(); $("liveDataMore").hidden = true;
      $("liveDataError").textContent = "";
      $("liveDataHint").textContent = "순위는 전체 공개 방송에서만 볼 수 있어요.";
      nextRefresh = Date.now() + 5000; controls(); return;
    }
    const captured = scope(), rev = revision, selectedKind = kind(); busy = true; controls();
    if (!more) $("liveDataError").textContent = "";
    try {
      const result = await api(`/api/live-dashboard?kind=${selectedKind}${more && page?.next ? `&cursor=${encodeURIComponent(page.next)}` : ""}`);
      if (captured !== scope() || rev !== revision) return;
      page = result; const incoming = result.rows ?? result.items ?? [];
      if (tab === "ranks" && kind() === "sponsors") for (const r of incoming) if (Number.isFinite(r.spoons)) sponsorSpoons.set(r.id, r.spoons);
      rows = more ? [...new Map([...rows, ...incoming].map(row => [row.id, row])).values()] : incoming;
      renderRows(); $("liveDataMore").hidden = !result.next;
      $("liveDataError").textContent = result.cumulativeError || "";
      $("liveDataHint").textContent = tab === "listeners" ? "프로필 사진을 눌러 관리 · 내 방송 누적 후원은 스푼에서 불러온 값이에요. ‘확인 안 됨’은 0이라는 뜻이 아니에요."
        : tab === "inventory" ? "가진 DJ 아이템이에요. 방송 중에 개수를 보고 쓸 수 있어요."
        : kind() === "cumulative" ? "내 방송 누적 후원 · 스푼이 준 순서와 개수" : "이번 방송 순위 · 5초마다 자동 갱신";
    } catch (error) { if (captured === scope() && rev === revision) $("liveDataError").textContent = `조회 실패: ${error.message}${rows.length ? " 목록은 마지막으로 불러온 값이에요." : ""}`; }
    finally { busy = false; nextRefresh = rev === revision ? Date.now() + (more ? 15000 : 5000) : 0; controls(); }
  }
  // 정보 칸에 그릴 모양(새 서버 요청 없이 /api/live-profile 의 답과 마지막으로 본 후원 순위만 쓴다)
  function listenerOf(result) {
    const person = result.person, level = result.activity?.level;
    const actions = [];
    if (person.tag) actions.push({ label: "고유닉 복사", run: async () => { try { await navigator.clipboard.writeText(person.tag); card?.say("고유닉을 복사했어요."); } catch { card?.say("복사하지 못했어요. 고유닉을 직접 골라 복사해 주세요."); } } });
    if (!result.isSelf) for (const [action, label] of moderationActions(result, { managerEdit: getState()?.features?.managerEdit !== false })) actions.push({ label, danger: action === "block", run: () => moderate(action, label) });
    // 옛 관리 창에 있던 것: 프로필 사진(없으면 첫 글자) · 배지 줄 · 애청지수 경험치 · 사용자 ID(자세히 → 옛 창)
    const act = result.activity, exp = act ? { exp: act.exp, nextExp: act.nextExp, percent: act.percent } : null;
    actions.push({ label: "자세히", detail: true, run: () => openProfile(person, { token: result.token, liveId: result.liveId }) });
    return { nickname: person.nickname, tag: person.tag, role: "", level, exp, avatarNode: avatar(person), badgeNode: badgeNode(person, result.isManager), spoons: sponsorSpoons.get(person.id), cumulative: result.cumulativeSpoons, actions };
  }
  async function openProfileCard(p, source) {
    const captured = scope(), request = ++profileRevision; profile = null;
    card.open({ nickname: p.nickname, tag: p.tag, note: "프로필을 불러오고 있어요…" });
    try {
      const result = await post("/api/live-profile", { token: source.token, liveId: source.liveId, userId: p.id });
      if (captured !== scope() || request !== profileRevision) return;
      profile = result; card.open(listenerOf(result));
    } catch (error) { if (captured === scope() && request === profileRevision) card.say(`프로필 조회 실패: ${error.message}`); }
  }
  async function openProfile(p, source = page, options = {}) {
    if (!live() || !source || source.liveId!==getState().broadcast.liveId || actionBusy) return;
    if (options.card && card) return openProfileCard(p, source);
    const captured = scope(), request = ++profileRevision; profile = null; $("listenerProfile").replaceChildren(el("strong", p.nickname), el("p", "프로필을 불러오고 있어요…", "hint"));
    $("listenerActions").replaceChildren(); $("listenerFeedback").textContent = ""; $("listenerDialog").showModal();
    try {
      const result = await post("/api/live-profile", { token: source.token, liveId: source.liveId, userId: p.id });
      if (captured !== scope() || request !== profileRevision || !$("listenerDialog").open) return;
      profile = result;
      $("listenerProfile").replaceChildren(avatar(result.person), el("h3", result.person.nickname), el("p", `@${result.person.tag} · ID ${result.person.id}`, "hint"), el("p", `내 방송 누적 후원 ${format(result.cumulativeSpoons)} 스푼`));
      $("listenerProfile").append(badgeNode(result.person,result.isManager));
      // 송출 프로그램에는 봇 기록(애청지수·방문 기록)이 없다 — 그 줄은 아예 그리지 않는다(봇 프로그램에서 봐요).
      const separate=programOf(getState())==="studio";
      const progress=result.activity;
      if(progress){const box=el('section',undefined,'listener-level'),bar=el('progress');bar.max=progress.nextExp;bar.value=progress.exp;bar.setAttribute('aria-label','애청지수 경험치');box.append(el('strong',`애청지수 Lv.${progress.level}`),bar,el('small',`${format(progress.exp)} / ${format(progress.nextExp)} EXP · ${progress.percent.toFixed(1)}%`));$("listenerProfile").append(box);}else if(!separate)$("listenerProfile").append(el('p','애청지수 기록 없음','hint'));
      if(result.person.tag){
        const copy=el('button','고유닉 복사','secondary');copy.type='button';
        copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(result.person.tag);$("listenerFeedback").textContent='고유닉을 복사했어요.';}catch{$("listenerFeedback").textContent='복사하지 못했어요. 고유닉을 직접 골라 복사해 주세요.';}});
        $("listenerProfile").append(copy);
      }
      if (result.isSelf) return;
      for (const [action, label] of moderationActions(result, { managerEdit: getState()?.features?.managerEdit !== false })) {
        const button = el("button", label, action === "block" ? "danger" : "secondary");
        button.addEventListener("click", () => moderate(action, label)); $("listenerActions").append(button);
      }
    } catch (error) { if (captured === scope() && request === profileRevision) $("listenerFeedback").textContent = `프로필 조회 실패: ${error.message}`; }
  }
  async function moderate(action, label) {
    if (actionBusy || !profile) return;
    const target = profile, captured = scope();
    if (!await confirmAction(`${target.person.nickname} (@${target.person.tag}, ID ${target.person.id})\n${label}하시겠습니까?`)) return;
    actionBusy = true; card?.setBusy(true); for (const b of $("listenerActions").children) b.disabled = true;
    try {
      await post("/api/live-action", { action, userId: target.person.id, token: target.token, liveId: target.liveId, requestId: crypto.randomUUID() });
      if (captured === scope()) { $("listenerFeedback").textContent = `${label} 요청을 처리했어요.`; card?.say(`${label} 요청을 처리했어요.`); nextRefresh = 0; }
    } catch (error) { if (captured === scope()) { $("listenerFeedback").textContent = `처리 확인 실패: ${error.message} 다시 시도하기 전에 상태를 확인해 주세요.`; card?.say(`처리 확인 실패: ${error.message} 다시 시도하기 전에 상태를 확인해 주세요.`); } }
    finally { actionBusy = false; card?.setBusy(false); for (const b of $("listenerActions").children) b.disabled = false; }
  }
  function openItem(item) {
    if (!page || actionBusy) return; selectedItem = { ...item, token: page.token, liveId: page.liveId };
    $("itemDescription").textContent = `${item.title} · 남은 개수 ${format(item.remaining)}`;
    const limit = itemLimit(item);
    $("itemQuantity").value = "1"; $("itemQuantity").max = Math.max(1, limit);
    $("useInventoryItem").disabled = !live() || !limit;
    $("itemFeedback").textContent = !limit ? "남은 아이템이 없어요." : live() ? `쓰면 가진 개수에서 빠져요. 한 번에 ${format(limit)}개까지 쓸 수 있어요.` : "아이템은 방송 중에 쓸 수 있어요."; $("itemDialog").showModal();
  }
  $("useInventoryItem").addEventListener("click", async () => {
    if (actionBusy || !selectedItem || !live()) return;
    const item = selectedItem, combo = Number($("itemQuantity").value), captured = scope();
    if (!Number.isInteger(combo) || combo < 1 || combo > itemLimit(item)) { $("itemFeedback").textContent = `1~${format(itemLimit(item))}개 사이로 입력해 주세요.`; return; }
    if (!await confirmAction(`${item.title} ${combo}개를 지금 방송에서 쓸까요?\n가진 개수에서 빠져요.`)) return;
    actionBusy = true; $("useInventoryItem").disabled = true;
    try {
      await post("/api/live-action", { action: "useItem", itemId: item.id, combo, token: item.token, liveId: item.liveId, requestId: crypto.randomUUID() });
      if (captured === scope()) { $("itemFeedback").textContent = "아이템을 썼어요. 닫은 뒤 보관함에서 남은 개수를 확인해 주세요."; nextRefresh = 0; }
    } catch (error) { if (captured === scope()) $("itemFeedback").textContent = `사용 결과 확인 실패: ${error.message} 중복 사용을 막기 위해 닫은 뒤 보관함 수량을 다시 확인하세요.`; }
    finally { actionBusy = false; }
  });
  $("applyLiveEdit").addEventListener("click", async () => {
    if (editBusy || !summary || !live()) return;
    const captured = scope(), state = getState().broadcast;
    const body = { token: summary.token, liveId: summary.liveId };
    if ($("liveTitle").value.trim() !== state.title) body.title = $("liveTitle").value.trim();
    if (Object.keys(body).length === 2) { $("liveEditFeedback").textContent = "바꾼 내용이 없어요."; return; }
    editBusy = true; controls();
    try { await post("/api/live-edit", body); if (captured === scope()) $("liveEditFeedback").textContent = "방송 설정을 적용했어요."; await refreshState(); }
    catch (error) { if (captured === scope()) $("liveEditFeedback").textContent = `변경 실패: ${error.message} 적은 내용은 그대로 있어요.`; }
    finally { editBusy = false; controls(); }
  });
  // 채팅 칸의 탭 단추만 고른다. 송출 창의 패널(방송 설정·시청 화면 등)도 data-panel 을 쓰기 때문에,
  // 넓게 고르면 방송 설정을 누를 때마다 채팅 칸이 없는 목록을 불러오려다 "조회 실패"가 떴다.
  const panelTabs = [...document.querySelectorAll(".studio-tabs button[data-panel]")];
  for (const button of panelTabs) button.addEventListener("click", () => {
    tab = button.dataset.panel; revision++; page = null; rows = []; $("liveDataRows").replaceChildren(); $("liveDataMore").hidden = true;
    for (const b of panelTabs) b.setAttribute("aria-pressed", String(b === button));
    $("chatTab").hidden = tab !== "chat"; $("liveDataTab").hidden = tab === "chat"; $("rankKind").hidden = tab !== "ranks";
    $("liveDataTitle").textContent = { listeners: "청취자", ranks: "실시간 순위", inventory: "아이템 보관함" }[tab] || "";
    $("liveDataHint").textContent = !ready() ? "송출 계정을 먼저 연결해 주세요." : !live() && tab !== "inventory" ? "방송을 시작하면 목록이 보여요." : "목록을 불러옵니다…";
    $("liveDataError").textContent = ""; nextRefresh = 0; void load(); controls();
  });
  $("rankKind").addEventListener("change", () => { revision++; page = null; rows = []; $("liveDataRows").replaceChildren(); $("liveDataMore").hidden = true; nextRefresh = 0; void load(); });
  $("refreshLiveData").addEventListener("click", () => load()); $("liveDataMore").addEventListener("click", () => load(true));
  $("closeListener").addEventListener("click", () => { profileRevision++; $("listenerDialog").close(); }); $("closeItem").addEventListener("click", () => $("itemDialog").close());
  $("liveTitle").addEventListener("input", controls);
  // Background pages stop fetching when idle. Chat keeps its independent bounded poll.
  // 목록(청취자·순위·보관함)은 그 칸이 실제로 보일 때만 새로 고친다(2026-10-09: 채팅 칸을 접었거나 다른 탭이면 5초마다 묻지 않는다).
  const shown = node => Boolean(node) && !node.hidden && node.offsetParent !== null;
  setInterval(() => { resetScope(); controls(); if (document.hidden) return; if (Date.now() >= nextStats) void stats(); if (Date.now() >= nextRefresh && shown($("liveDataTab")) && !$("listenerDialog").open && !$("itemDialog").open) void load(); }, 1000);
  resetScope(); controls();
  return { openProfile };
}
