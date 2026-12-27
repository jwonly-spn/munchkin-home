// 먼치킨 모바일 명령어(시안 2026-12-23 '명령어 찾기'·'단추 옆 명령어'). 낱말과 찾기는 엔진과 같이 쓰는 command-words.js 에 있어요.
import {LIST, WANT, WORDS, liveName, resolveList, search, whatOf, useOf, searchRows} from './command-words.js';
import {sentences} from '../web/gate-flow.js';
export {LIST, WANT, WORDS, liveName, resolveList, search, whatOf, useOf, searchRows};

// 자주 쓰는 것(시안 OFTEN): [LIST 의 기본 이름, 뒤에 붙는 말]
export const OFTEN = [['!초성퀴즈', '시작'], ['!포인트지급', '닉네임 수량'], ['!다음곡', '']];

// 도는 놀이(작은 창의 key)마다 지금 쓸 명령어. 단추 글은 작은 창에 같은 글의 단추가 있을 때만 눌러져요.
export const GAME_CMDS = {
  chosung: [['!초성퀴즈', '힌트', '힌트 주기'], ['!초성퀴즈', '넘기기', '다음 문제'], ['!초성퀴즈', '종료', '끝내기']],
  ox: [['!OX', '다음', '다음 문제'], ['!OX', '종료', '끝내기']],
  // 시안 05: 도는 중에는 !탕 · !참가 · !러시안 취소. !시작은 무무 [참가자와 시작]과 같은 일(play-progress.js 가 ‘!시작’을 보내요)
  russian: [['!탕', '', '차례인 분이 쏘기'], ['!참가', '', '놀이에 들어오기'], ['!러시안', '취소', '판 접기'], ['!시작', '', '시작하기']],
  roulette: [['!룰렛', '', '돌리기'], ['!룰렛지급', '닉네임', '룰렛권 주기'], ['!룰렛회수', '닉네임', '룰렛권 빼기']],
  draw: [['!추첨', '', '한 명 더 뽑기']],
  teams: [['!팀전', '종료', '끝내기']]
};

export const EXAMPLES = ['복권 주고 싶어', '퀴즈 힌트', '다음 곡 틀기', '포인트 빼기'];

export function pick(list, base, tail) {
  return list.find((r) => r[4] === base && r[5] === tail) || null;
}

export function often(list) {
  return OFTEN.map(([b, t]) => pick(list, b, t)).filter(Boolean);
}

// 도는 놀이의 지금 쓸 명령어: [명령어 글, 단추 글]
export function gameCmds(list, key) {
  return (GAME_CMDS[key] || []).map(([b, t, label]) => {
    const row = pick(list, b, t);
    return row ? [row[0], label] : null;
  }).filter(Boolean);
}

/** 엔진 줄 모두에서 말로 찾아요. shown: 이미 보인 명령어 글(같은 이름은 다시 안 보여요). */

export const NEEDS_FILL = /닉네임|수량|번호|내용|스푼$|분 /;

// 봇이 쉬는 중(채팅 !봇 쉬기): 엔진 /api/live-bot 이 쉬는 동안 trouble.kind 'off' 를 줘요(bot-face trouble()).
// 다시 켜는 명령어는 DJ 가 바꾼 이름 그대로 · 목록에 없으면 복사 단추 없이 기본 이름만 글로.
// 그 밖의 종류(룰렛만 쉼 · 스푼 연결 끊김 …)는 가리지 않고 엔진이 준 글을 그대로 보여요. 엔진이 급한 것 하나만 골라 줘요.
export function restText(bot, list) {
  const t = bot?.trouble;
  if (t && t.kind !== 'off') return typeof t.text === 'string' && t.text.trim() ? {lines: sentences(t.text.trim()), copy: '', fix: t.fix === 'link' ? 'link' : ''} : null;
  if (t?.kind !== 'off') return null;
  const wake = pick(list || [], '!봇', '켜기')?.[0] || '';
  return {lines: ['봇이 쉬는 중이에요.', `채팅에 ${wake || '!봇 켜기'}를 치면 다시 일해요.`], copy: wake};
}

// 방금 한 일(시안 01·02): 엔진 반응 기록(/api/bot/reaction-log)에서 봇이 실제로 한 일만 골라요.
// 기록의 text 는 채팅이면 채팅 글이라 절대 쓰지 않아요. 정해진 모양(‘후원 N스푼’ · ‘입장’ …)일 때만 그 뜻을 써요.
const DID_KIND = [[/^후원 (\d+)스푼$/, 'Gift', (n) => `${n}님께 감사했어요`, (m) => `${m[1]}스푼`], [/^입장$/, 'UserRound', (n) => `${n}님께 인사했어요`, () => '들어왔어요'],
  [/^좋아요$/, 'Heart', (n) => `${n}님께 좋아요 감사했어요`, () => ''], [/^팔로우$/, 'Heart', (n) => `${n}님께 팔로우 감사했어요`, () => ''], [/^하트지원$/, 'Heart', (n) => `${n}님께 하트 감사했어요`, () => '']];
export function didList(rows, max = 4) {
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (out.length >= max) break;
    const steps = Array.isArray(r?.steps) ? r.steps.filter((s) => s && s.title !== '처리') : [];
    const name = String(r?.name || '').trim();
    if (!steps.length || !name) continue;
    const text = String(r.text || ''), at = r.at || steps.at(-1)?.at;
    const k = DID_KIND.map(([re, icon, title, sub]) => { const m = text.match(re); return m && {icon, title: title(name), sub: sub(m)}; }).find(Boolean);
    if (k) out.push({...k, at});
    else if (steps.some((s) => s.title === 'command')) out.push({icon: 'Bot', title: `${name}님 명령어에 답했어요`, sub: '', at});
  }
  return out;
}
