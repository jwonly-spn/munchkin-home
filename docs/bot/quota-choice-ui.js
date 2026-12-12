export function quotaCopy(q) {
  const r = q.current, n = v => Number(v).toLocaleString('ko-KR');
  return {
    title: q.released ? `오늘 호출 한도를 ${Math.floor(r.percent)}% 사용했어요` : `오늘 호출 한도를 ${Math.floor(r.percent)}% 써서 절약 모드를 켰어요`,
    usage: `${r.label} 기준 · ${n(r.used)} / ${n(r.limit)}회 사용 · ${n(r.remaining)}회 남음`,
    explanation: '스푼에서 정한 봇 사용 한도는 DJ 한 명당 하루 2만 회예요. 방송 정보·청취자 목록·후원 내역을 조회하거나 봇이 채팅을 보내면 이 횟수를 써요. 채팅·입장·좋아요·후원 알림을 받는 것은 횟수를 쓰지 않아요.',
    risk: '한도에 닿으면 그날 밤 12시까지 봇이 채팅을 보내지 못해요. 한도는 한국 시간 자정에 다시 시작해요.',
    action: '남은 양이 25% 아래로 내려가면 절약 모드가 저절로 켜져요. 청취자 목록을 남은 양에 맞춰 덜 자주 받아서 퇴장 인사가 조금 늦어지고, 봇 채팅은 몇 개씩 한 채팅에 모아서 보내요. 자동 안내·인사는 시간당 최대 120개로 줄여요. 방송 채팅에는 한 번 안내해요.',
    note: '명령어 답장·후원 감사는 계속 보내요. 그대로 사용을 고르면 오늘은 절약 모드를 쓰지 않아요. 방송 중 채팅에 !절약해제 를 입력해도 그 방송 동안 꺼져요. 스푼 한도 자체는 풀 수 없어요.',
    source: r.endpoint === 'count' ? '스푼이 남은 양을 알려 주지 않아 봇이 센 오늘 호출 수로 어림했어요.' : '스푼이 응답으로 알려 준 남은 양이에요.'
  };
}

export function mountQuotaChoice({host, save, refresh, toast = () => {}}) {
  let current = null, dialog = null, shown = null, stopped = false;
  const strip = document.createElement('div'); strip.className = 'bot-alert-strip'; strip.dataset.tone = 'warn'; strip.hidden = true;
  const label = document.createElement('span'), button = document.createElement('button'); button.type = 'button'; button.textContent = '호출량과 선택 보기';
  strip.append(label, button); host.append(strip);
  function close() { const el = dialog; dialog = null; if (el) { el.close(); el.remove(); } }
  function open() {
    if (!current?.warning || dialog || stopped) return;
    const q = current, copy = quotaCopy(q), previous = document.activeElement;
    dialog = document.createElement('dialog'); const el = dialog; el.className = 'studio-dialog quota-choice-dialog'; el.setAttribute('aria-label', copy.title);
    const title = document.createElement('h2'); title.textContent = copy.title; el.append(title);
    for (const key of ['usage','explanation','risk','action','note','source']) { const p = document.createElement('p'); p.textContent = copy[key]; if (key === 'source') p.className = 'quota-source'; el.append(p); }
    const error = document.createElement('p'); error.setAttribute('role','alert'); el.append(error);
    const actions = document.createElement('div'); actions.className = 'quota-choice-actions';
    const choices = [['reduce','절약 모드 쓰기'],['continue','그대로 사용']];
    for (const [choice, text] of choices) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (choice === 'reduce') b.className = 'primary';
      b.onclick = async () => {
        actions.querySelectorAll('button').forEach(x => x.disabled = true);
        try { await save({key:q.key, choice}); close(); toast(choice === 'reduce' ? '오늘은 절약 모드로 쓸게요.' : '오늘은 절약 모드 없이 그대로 쓸게요.'); await refresh(); }
        catch (e) { error.textContent = e.message || '저장하지 못했어요. 다시 선택해 주세요.'; actions.querySelectorAll('button').forEach(x => x.disabled = false); }
      }; actions.append(b);
    }
    el.append(actions); document.body.append(el);
    el.addEventListener('close', () => { if (dialog === el) dialog = null; el.remove(); if (previous?.isConnected) previous.focus(); }, {once:true});
    el.showModal(); actions.querySelector('button').focus();
  }
  button.onclick = open;
  return {
    update(q) {
      if (stopped) return;
      if (!q?.warning || current?.key !== q.key || current?.choice !== q.choice) close();
      current = q; strip.hidden = !q?.warning;
      if (!q?.warning) return;
      label.textContent = q.reducing ? '절약 모드 켜짐 · 퇴장 인사가 조금 늦고 봇 채팅은 모아서 보내요.' : q.released ? '오늘 호출 한도 75% 넘게 사용 · 이번 방송은 !절약해제 로 원래대로 쓰는 중이에요.' : '오늘 호출 한도 75% 넘게 사용 · 그대로 쓰는 중이에요.';
      if (!q.choice && shown !== q.key && !document.querySelector('dialog[open]')) { shown = q.key; open(); }
    },
    stop() { stopped = true; close(); strip.remove(); }
  };
}
