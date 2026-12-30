// 처음에는 홈에 필요한 것만 받고 메뉴는 나중에(2026-12-25). tools/build-web-screen.mjs 가 휴대폰 묶음의 bbang/shell.js 만 메뉴 화면 대신 이 파일을 부르게 바꿔요.
//  PC 봇과 무무는 전과 같이 다 받아요(app/public 은 그대로예요). 여기 이름은 shell.js 가 부르는 이름과 같아야 하고, 없는 이름이 있으면 그 줄은 바꾸지 않아요.
//  차례: 홈이 보인 뒤 → 저절로 뜨는 것(AUTO) → 창과 소식(MORE) → 메뉴(MENUS) → 놀이 안쪽 조각(EXTRA). 누른 메뉴는 이 줄을 앞질러요.
//  받는 법: 파일을 먼저 다 받고(끊기면 여기서 멈춰서 다시 받을 수 있어요) → 그 다음에 켜요.
//  판: 코드는 판마다 폴더가 따로라(/bot/v/<판 이름>/) 새 판이 올라가도 이 화면은 끝까지 제 판의 파일을 받아요. 그래서 저절로 다시 열지 않아요.
//  새 판이 세 번 올라가 제 폴더가 지워졌을 때만(404) 알리고, DJ가 [다시 열기]를 누를 때만 열어요.
export const FILES = ["/bot/v/0be74fb5aa11/munchkin/home/sync.js","/bot/v/0be74fb5aa11/sync-ui.js","/bot/v/0be74fb5aa11/munchkin/home/remind.js","/bot/v/0be74fb5aa11/munchkin/home/ending.js","/bot/v/0be74fb5aa11/munchkin/home/windows.js","/bot/v/0be74fb5aa11/munchkin/home/voice.js","/bot/v/0be74fb5aa11/munchkin/home/more.js","/bot/v/0be74fb5aa11/board-kit.js","/bot/v/0be74fb5aa11/remind-store.js","/bot/v/0be74fb5aa11/munchkin/home/parts.js","/bot/v/0be74fb5aa11/today-card.js","/bot/v/0be74fb5aa11/keymap.js","/bot/v/0be74fb5aa11/munchkin/home/keys.js","/bot/v/0be74fb5aa11/munchkin/home/pieces.js","/bot/v/0be74fb5aa11/labs.js","/bot/v/0be74fb5aa11/voice-ui.js","/bot/v/0be74fb5aa11/voice-words.js","/bot/v/0be74fb5aa11/board-scenes.js","/bot/v/0be74fb5aa11/munchkin/guide/bbang.js","/bot/v/0be74fb5aa11/munchkin/guide/launch.js","/bot/v/0be74fb5aa11/munchkin/move-pc.js","/bot/v/0be74fb5aa11/munchkin/guide/guide.js","/bot/v/0be74fb5aa11/first-choice-ui.js","/bot/v/0be74fb5aa11/move-file.js","/bot/v/0be74fb5aa11/bbang/screens/settings.js","/bot/v/0be74fb5aa11/bbang/ui/voice-care.js","/bot/v/0be74fb5aa11/bbang/ui/after-update.js","/bot/v/0be74fb5aa11/bbang/ui/chat-settings.js","/bot/v/0be74fb5aa11/bbang/ui/pc-performance.js","/bot/v/0be74fb5aa11/bbang/screens/record-vault.js","/bot/v/0be74fb5aa11/bbang/screens/audio.js","/bot/v/0be74fb5aa11/bbang/screens/draft.js","/bot/v/0be74fb5aa11/bbang/screens/account.js","/bot/v/0be74fb5aa11/bbang/screens/setup.js","/bot/v/0be74fb5aa11/bbang/screens/settings-row.js","/bot/v/0be74fb5aa11/bbang/screens/settings-keys.js","/bot/v/0be74fb5aa11/bbang/ui/announcements.js","/bot/v/0be74fb5aa11/bbang/ui/feature-news.js","/bot/v/0be74fb5aa11/bbang/ui/chat-ease.js","/bot/v/0be74fb5aa11/bbang/ui/guard.js","/bot/v/0be74fb5aa11/bbang/screens/auto-relive.js","/bot/v/0be74fb5aa11/preset-store.js","/bot/v/0be74fb5aa11/live-tags.js","/bot/v/0be74fb5aa11/notice.js","/bot/v/0be74fb5aa11/topics.js","/bot/v/0be74fb5aa11/bbang/screens/import.js","/bot/v/0be74fb5aa11/bbang/screens/first-live.js","/bot/v/0be74fb5aa11/server-popup.js","/bot/v/0be74fb5aa11/bbang/ui/feature-art.js","/bot/v/0be74fb5aa11/bbang/screens/replay.js","/bot/v/0be74fb5aa11/bbang/ui/guard-core.js","/bot/v/0be74fb5aa11/bbang/auto-import.js","/bot/v/0be74fb5aa11/bbang/screens/record-guide.js","/bot/v/0be74fb5aa11/record-finder.js","/bot/v/0be74fb5aa11/bbang/screens/import-asks.js","/bot/v/0be74fb5aa11/bbang/screens/import-words.js","/bot/v/0be74fb5aa11/bbang/thank-defaults.js","/bot/v/0be74fb5aa11/bbang/screens/backgrounds.js","/bot/v/0be74fb5aa11/bbang/screens/say-box.js","/bot/v/0be74fb5aa11/bbang/screens/first-live-art.js","/bot/v/0be74fb5aa11/s2-poster.js","/bot/v/0be74fb5aa11/s2-join-poster.js","/bot/v/0be74fb5aa11/server-letters.js","/bot/v/0be74fb5aa11/event-posters.js","/bot/v/0be74fb5aa11/bbang/screens/recording.js","/bot/v/0be74fb5aa11/map-join-text.js","/bot/v/0be74fb5aa11/bbang/screens/ready-bot.js","/bot/v/0be74fb5aa11/munchkin/home/home.js","/bot/v/0be74fb5aa11/bbang/screens/play-start.js","/bot/v/0be74fb5aa11/bbang/screens/live-storage.js","/bot/v/0be74fb5aa11/quota-choice-ui.js","/bot/v/0be74fb5aa11/bbang/screens/play-progress.js","/bot/v/0be74fb5aa11/munchkin/home/fixes.js","/bot/v/0be74fb5aa11/bbang/screens/live.js","/bot/v/0be74fb5aa11/bbang/screens/live-jobs.js","/bot/v/0be74fb5aa11/bbang/screens/live-template.js","/bot/v/0be74fb5aa11/bbang/ui/person-key.js","/bot/v/0be74fb5aa11/bbang/screens/spoon.js","/bot/v/0be74fb5aa11/bbang/screens/spoon-games.js","/bot/v/0be74fb5aa11/bbang/ui/auto-games.js","/bot/v/0be74fb5aa11/bbang/screens/chat.js","/bot/v/0be74fb5aa11/bbang/screens/letter-notice.js","/bot/v/0be74fb5aa11/bbang/screens/play-gifts.js","/bot/v/0be74fb5aa11/bbang/ui/record-ask-live.js","/bot/v/0be74fb5aa11/bbang/screens/mixer.js","/bot/v/0be74fb5aa11/bbang/screens/drawing.js","/bot/v/0be74fb5aa11/bbang/screens/call.js","/bot/v/0be74fb5aa11/munchkin/home/live.js","/bot/v/0be74fb5aa11/spoon-play-ui.js","/bot/v/0be74fb5aa11/bbang/screens/chat-person.js","/bot/v/0be74fb5aa11/bbang/ui/chat-panels.js","/bot/v/0be74fb5aa11/bbang/screens/chat-audience.js","/bot/v/0be74fb5aa11/munchkin/home/chat.js","/bot/v/0be74fb5aa11/munchkin/letters/notice.js","/bot/v/0be74fb5aa11/bbang/ui/pressing.js","/bot/v/0be74fb5aa11/bbang/screens/capture.js","/bot/v/0be74fb5aa11/catch-board.js","/bot/v/0be74fb5aa11/livecall-prep.js","/bot/v/0be74fb5aa11/munchkin/home/timers.js","/bot/v/0be74fb5aa11/munchkin/home/routine.js","/bot/v/0be74fb5aa11/bbang/screens/spoon-ranks.js","/bot/v/0be74fb5aa11/catch-draw.js","/bot/v/0be74fb5aa11/routine-ui.js","/bot/v/0be74fb5aa11/bbang/ui/boss-notice.js","/bot/v/0be74fb5aa11/bbang/ui/game-pip.js","/bot/v/0be74fb5aa11/bbang/ui/game-pip-line.js","/bot/v/0be74fb5aa11/pip-size.js","/bot/v/0be74fb5aa11/bbang/screens/kiugi.js","/bot/v/0be74fb5aa11/kiugi-home/index.js","/bot/v/0be74fb5aa11/kiugi-home/views.js","/bot/v/0be74fb5aa11/kiugi-home/pip.js","/bot/v/0be74fb5aa11/kiugi-ui.js","/bot/v/0be74fb5aa11/pc-mode.js","/bot/v/0be74fb5aa11/listener-id.js","/bot/v/0be74fb5aa11/kiugi-home/util.js","/bot/v/0be74fb5aa11/kiugi-home/map.js","/bot/v/0be74fb5aa11/kiugi-home/scene.js","/bot/v/0be74fb5aa11/kiugi-home/moon.js","/bot/v/0be74fb5aa11/s2-info.js","/bot/v/0be74fb5aa11/kiugi/s2/battle/timeline.js","/bot/v/0be74fb5aa11/kiugi-home/map-core.js","/bot/v/0be74fb5aa11/kiugi-home/map-draw.js","/bot/v/0be74fb5aa11/kiugi-home/map-dom.js","/bot/v/0be74fb5aa11/bbang/screens/play-board.js","/bot/v/0be74fb5aa11/firstboard-draw.js","/bot/v/0be74fb5aa11/firstboard-agent.js","/bot/v/0be74fb5aa11/bbang/screens/stage/firstboard-make.js","/bot/v/0be74fb5aa11/bbang/screens/stage/firstboard-art.js","/bot/v/0be74fb5aa11/live-tools.js","/bot/v/0be74fb5aa11/gift-review-ui.js","/bot/v/0be74fb5aa11/game-start.js","/bot/v/0be74fb5aa11/shell-search.js","/bot/v/0be74fb5aa11/pc-clip.js","/bot/v/0be74fb5aa11/kiugi-home/season3-invite.js","/bot/v/0be74fb5aa11/bbang/ui/usage.js","/bot/v/0be74fb5aa11/bbang/ui/usage-panel.js","/bot/v/0be74fb5aa11/support-choice.js","/bot/v/0be74fb5aa11/bbang/ui/usage-match.js","/bot/v/0be74fb5aa11/bbang/ui/usage-recent.js","/bot/v/0be74fb5aa11/bbang/ui/usage-values.js","/bot/v/0be74fb5aa11/bbang/ui/usage-intent.js","/bot/v/0be74fb5aa11/bbang/ui/usage-topics.js","/bot/v/0be74fb5aa11/bbang/ui/usage-more.js","/bot/v/0be74fb5aa11/bbang/ui/support.js","/bot/v/0be74fb5aa11/bbang/screens/live-shortcuts.js","/bot/v/0be74fb5aa11/bbang/ui/ease-open.js","/bot/v/0be74fb5aa11/bbang/screens/bot.js","/bot/v/0be74fb5aa11/munchkin/record.js","/bot/v/0be74fb5aa11/bbang/ui/name-tags.js","/bot/v/0be74fb5aa11/bbang/screens/bot-editors.js","/bot/v/0be74fb5aa11/bbang/screens/board-layout.js","/bot/v/0be74fb5aa11/flow-recipes.js","/bot/v/0be74fb5aa11/flow-fields.js","/bot/v/0be74fb5aa11/tts-ui.js","/bot/v/0be74fb5aa11/munchkin/home/bot-more.js","/bot/v/0be74fb5aa11/bbang/screens/play.js","/bot/v/0be74fb5aa11/bbang/screens/play-list.js","/bot/v/0be74fb5aa11/bbang/screens/play-tools.js","/bot/v/0be74fb5aa11/bbang/screens/play-art.js","/bot/v/0be74fb5aa11/bbang/screens/play-songs.js","/bot/v/0be74fb5aa11/bbang/screens/stage/index.js","/bot/v/0be74fb5aa11/bbang/screens/play-shop.js","/bot/v/0be74fb5aa11/desk-theme.js","/bot/v/0be74fb5aa11/desk-dock-store.js","/bot/v/0be74fb5aa11/desk-share.js","/bot/v/0be74fb5aa11/bbang/screens/people.js","/bot/v/0be74fb5aa11/munchkin/invite.js","/bot/v/0be74fb5aa11/bank-tiers.js","/bot/v/0be74fb5aa11/bbang/screens/people-give.js","/bot/v/0be74fb5aa11/bbang/ui/old-trades.js","/bot/v/0be74fb5aa11/bbang/screens/people-scores.js","/bot/v/0be74fb5aa11/bbang/screens/people-bonus.js","/bot/v/0be74fb5aa11/bbang/screens/people-shop.js","/bot/v/0be74fb5aa11/bbang/screens/people-bank.js","/bot/v/0be74fb5aa11/bbang/screens/people-find.js","/bot/v/0be74fb5aa11/bbang/screens/people-guests.js","/bot/v/0be74fb5aa11/bbang/screens/people-exclude.js","/bot/v/0be74fb5aa11/bbang/screens/people-press.js","/bot/v/0be74fb5aa11/bbang/screens/people-erase.js","/bot/v/0be74fb5aa11/manager-invite-ui.js","/bot/v/0be74fb5aa11/munchkin/home/people-more.js","/bot/v/0be74fb5aa11/munchkin/home/regulars.js","/bot/v/0be74fb5aa11/munchkin/home/join-many.js","/bot/v/0be74fb5aa11/focused-chat.js","/bot/v/0be74fb5aa11/munchkin/home/join-many-send.js","/bot/v/0be74fb5aa11/where-saved.js","/bot/v/0be74fb5aa11/bbang/screens/pages.js","/bot/v/0be74fb5aa11/bbang/screens/stage/bank.js","/bot/v/0be74fb5aa11/bbang/screens/stage/menu.js","/bot/v/0be74fb5aa11/bbang/screens/stage/money.js","/bot/v/0be74fb5aa11/bbang/screens/stage/kit.js","/bot/v/0be74fb5aa11/bbang/screens/stage/bank-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/pointshop.js","/bot/v/0be74fb5aa11/bbang/screens/records.js","/bot/v/0be74fb5aa11/munchkin/home/moments.js","/bot/v/0be74fb5aa11/bbang/screens/album.js"], PARTS = {sync:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],guide:[18,19,20,9,21,22,23],settings:[24,25,26,27,28,29,30,31,32,33,11,34,35,0,36,37,38,39,40,41,42,43,44,9,45,46,1,2,3,4,5,6,47,48,49,50,51,52,53,54,55,56,57,58,59,7,8,10,12,13,14,15,16,60,61,62,63,64,17,65],home:[66,67,68,69,70,9,0,71,72,1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17],live:[73,74,75,40,49,76,77,78,79,32,57,31,80,81,82,83,69,39,84,28,85,86,87,64,88,9,41,42,43,44,89,38,90,91,27,92,93,94,72,50,25,11,30,95,96,97,70,0,98,99,4,100,101,1,2,3,5,6,8,102,12,13,7,10,14,15,16,17],boss:[103,43],pip:[104,105,7,106],kiugi:[107,108,109,110,111,112,7,113,65,114,115,116,117,106,118,119,120,121,60,122],asks:[83],start:[68,71],board:[123,124,125,126,127],sounds:[128,129,130,131,132],news:[36,47,60,61,62,63,65],after:[26,133,107,36,37,114,117,47,48,119,60,61,62,63,65],setup:[33,45,46,31,51,52,53,54,55,41,56,57,58,59,42,43,44],usage:[134,135,136,137,138,139,140,141,142],help:[143,134,135,136,137,138,139,140,141,142],keys:[144,11,17,12],account:[32,9],ease:[145,25,39,27,11,49,40,50,38,64],bot:[146,147,148,76,56,149,2,150,151,152,153,154,8,9,17,12,11],play:[155,144,156,82,68,157,158,71,159,160,104,11,17,12,94,161,123,105,7,106,162,163,164,124,125,126,127],people:[165,166,129,167,168,169,170,171,172,173,100,174,175,176,177,178,179,180,76,181,182,183,184,185],pages:[186,187,188,160,189,190,191,167,169,192,94],records:[193,45,49,31,194,51,52,53,54,55,64,41,42,43,44,3,9,10],album:[195],import:[45,51,52,53,54,55]}, EXTRA = ["/bot/v/0be74fb5aa11/bbang/screens/stage/auction-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/auction.js","/bot/v/0be74fb5aa11/bbang/screens/stage/balance-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/balance.js","/bot/v/0be74fb5aa11/bbang/screens/stage/battle.js","/bot/v/0be74fb5aa11/bbang/screens/stage/bid-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/bid.js","/bot/v/0be74fb5aa11/bbang/screens/stage/chosung-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/chosung.js","/bot/v/0be74fb5aa11/bbang/screens/stage/dice.js","/bot/v/0be74fb5aa11/bbang/screens/stage/draw-drum.js","/bot/v/0be74fb5aa11/bbang/screens/stage/draw.js","/bot/v/0be74fb5aa11/bbang/screens/stage/firstboard.js","/bot/v/0be74fb5aa11/bbang/screens/stage/fish-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/fish.js","/bot/v/0be74fb5aa11/bbang/screens/stage/fortune-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/fortune.js","/bot/v/0be74fb5aa11/bbang/screens/stage/fund-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/funding-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/funding.js","/bot/v/0be74fb5aa11/bbang/screens/stage/gauge-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/gauge.js","/bot/v/0be74fb5aa11/bbang/screens/stage/hand3d.js","/bot/v/0be74fb5aa11/bbang/screens/stage/letters-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/letters.js","/bot/v/0be74fb5aa11/bbang/screens/stage/life-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/life.js","/bot/v/0be74fb5aa11/bbang/screens/stage/lotto-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/lotto.js","/bot/v/0be74fb5aa11/bbang/screens/stage/lucky.js","/bot/v/0be74fb5aa11/bbang/screens/stage/match-parts.js","/bot/v/0be74fb5aa11/bbang/screens/stage/once.js","/bot/v/0be74fb5aa11/bbang/screens/stage/ox-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/ox.js","/bot/v/0be74fb5aa11/bbang/screens/stage/pick.js","/bot/v/0be74fb5aa11/bbang/screens/stage/pinball.js","/bot/v/0be74fb5aa11/bbang/screens/stage/quiz-kit.js","/bot/v/0be74fb5aa11/bbang/screens/stage/rank-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/rank.js","/bot/v/0be74fb5aa11/bbang/screens/stage/reaction.js","/bot/v/0be74fb5aa11/bbang/screens/stage/roulette-presets.js","/bot/v/0be74fb5aa11/bbang/screens/stage/roulette.js","/bot/v/0be74fb5aa11/bbang/screens/stage/rps.js","/bot/v/0be74fb5aa11/bbang/screens/stage/russian.js","/bot/v/0be74fb5aa11/bbang/screens/stage/shield-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/shield.js","/bot/v/0be74fb5aa11/bbang/screens/stage/slides-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/slides.js","/bot/v/0be74fb5aa11/bbang/screens/stage/slot.js","/bot/v/0be74fb5aa11/bbang/screens/stage/songs-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/songs.js","/bot/v/0be74fb5aa11/bbang/screens/stage/stock.js","/bot/v/0be74fb5aa11/bbang/screens/stage/teams.js","/bot/v/0be74fb5aa11/bbang/screens/stage/typing.js","/bot/v/0be74fb5aa11/bbang/screens/stage/updown-art.js","/bot/v/0be74fb5aa11/bbang/screens/stage/updown.js","/bot/v/0be74fb5aa11/m/find-ways.js","/bot/v/0be74fb5aa11/firstboard-ui.js","/bot/v/0be74fb5aa11/pinball.js","/bot/v/0be74fb5aa11/undo-band.js","/bot/v/0be74fb5aa11/josa.js"];
const BUILD = '/bot/web/build.json';
const OPEN = {
  sync: () => import('../munchkin/home/sync.js'),
  guide: () => import('../munchkin/guide/bbang.js'),
  settings: () => import('../bbang/screens/settings.js'),
  home: () => import('../bbang/screens/ready-bot.js'),
  live: () => import('../bbang/screens/live.js'),
  boss: () => import('../bbang/ui/boss-notice.js'),
  pip: () => import('../bbang/ui/game-pip.js'),
  kiugi: () => import('../bbang/screens/kiugi.js'),
  asks: () => import('../bbang/ui/record-ask-live.js'),
  start: () => import('../bbang/screens/play-start.js'),
  board: () => import('../bbang/screens/play-board.js'),
  sounds: () => import('../live-tools.js'),
  news: () => import('../bbang/ui/announcements.js'),
  after: () => import('../bbang/ui/after-update.js'),
  setup: () => import('../bbang/screens/setup.js'),
  usage: () => import('../bbang/ui/usage.js'),
  help: () => import('../bbang/ui/support.js'),
  keys: () => import('../bbang/screens/live-shortcuts.js'),
  account: () => import('../bbang/screens/account.js'),
  ease: () => import('../bbang/ui/ease-open.js'),
  bot: () => import('../bbang/screens/bot.js'),
  play: () => import('../bbang/screens/play.js'),
  people: () => import('../bbang/screens/people.js'),
  pages: () => import('../bbang/screens/pages.js'),
  records: () => import('../bbang/screens/records.js'),
  album: () => import('../bbang/screens/album.js'),
  import: () => import('../bbang/screens/import.js')
};
const AUTO = ['sync', 'boss', 'pip', 'asks', 'start'];   // 방송 중 저절로 뜨는 것: 메뉴를 안 열어도 제때 나와야 해요
const MORE = ['kiugi', 'board', 'news', 'after', 'settings', 'setup', 'sounds', 'usage', 'help', 'keys', 'account', 'ease'];
const MENUS = ['bot', 'play', 'people', 'pages', 'records', 'album', 'import'];
const NEED = {kiugi: ['boss'], live: ['boss']};   // 같이 켜져 있어야 하는 것

const win = window, doc = document, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 20000;   // 파일 하나를 기다리는 시간: 답이 없는 파일 하나가 나머지를 붙잡지 않게 해요
const got = {}, going = {}, waiters = {}, files = new Map(), have = new Set(), slow = new Set();   // have: 다 받은 파일 · slow: 답이 없어 그만 기다린 파일
let pressing = 0, shown = false, hidden = '', gone = false, asking = null;
const own = () => doc.querySelector('script[data-build]')?.dataset.build || '';
function one(file, job) {
  if (!files.has(file)) {
    const cut = new AbortController(); let t = 0; slow.delete(file);
    const p = Promise.race([
      win.fetch(file, {priority: job.hurry ? 'high' : 'low', signal: cut.signal}).then((r) => { if (!r.ok) throw Object.assign(Error('못 받음 ' + r.status), {status: r.status}); return r.arrayBuffer(); }),
      new Promise((_, no) => { t = setTimeout(() => { slow.add(file); no(Error('답이 없음 ' + file)); cut.abort(); }, WAIT_MS); })
    ]).finally(() => clearTimeout(t));
    p.then(() => have.add(file), () => files.delete(file)); files.set(file, p);
  }
  return files.get(file);
}
async function fetchAll(list, job) {
  const left = [...list]; let bad = null;
  await Promise.all(Array.from({length: 6}, async () => { while (left.length) { while (!job.hurry && pressing) await sleep(40); if (left.length) await one(left.shift(), job).catch((e) => { if (job.hurry) throw e; bad ??= e; }); } }));
  if (bad) throw bad;   // 뒤에서 받을 때는 하나를 못 받아도 나머지를 다 받아 본 뒤에 알려요
}
// 제 파일이 사이트에 없을 때(404)만, 지금 나가 있는 판을 물어봐요. 판이 다르면 이 화면의 폴더가 지워진 거예요
const stale = () => gone || (asking ||= (async () => {
  try { const r = await win.fetch(BUILD + '?t=' + Date.now(), {cache: 'no-store'}), id = r.ok ? (await r.json()).id || 'old' : ''; gone = Boolean(own() && id && id !== own()); } catch { /* 끊기면 다음에 */ }
  asking = null; return gone;
})());
const missed = async (e) => (gone || e?.status === 404 && await stale());
const listOf = (names) => [...new Set(names.flatMap((n) => PARTS[n] || []))].map((i) => FILES[i]);
async function open(name) {
  if (got[name]) return got[name];
  for (const n of NEED[name] || []) await open(n);
  const m = await OPEN[name]();
  if (!got[name]) { got[name] = m; for (const f of waiters[name] || []) { try { f(m); } catch (e) { console.error(e); } } delete waiters[name]; }
  return got[name];
}
/** 누른 것: 바로 받아요. 못 받으면 던져요(부른 화면이 [다시 불러오기]를 보여요) */
export function load(name) {
  if (got[name]) return Promise.resolve(got[name]);
  return going[name] ||= (async () => {
    pressing++;
    try { await fetchAll(listOf([name, ...NEED[name] || []]), {hurry: true}); return await open(name); }
    finally { pressing--; delete going[name]; }
  })();
}
const when = (name, f) => { if (got[name]) f(got[name]); else (waiters[name] ||= []).push(f); };
/** 켜질 때까지 기다려요(뒤에서 받는 차례 그대로). shell.js 가 guide · sync 를 이렇게 받아요 */
export const part = (name) => new Promise((r) => when(name, r));

// ── 새 판 안내 ── 누를 때만 다시 열어요
const NEW = '새 화면이 나왔어요.', CUT = '화면을 다 받지 못했어요. 인터넷을 확인한 뒤 다시 눌러 주세요.';
function reopen(b) { b.disabled = true; void (win.MUNCHKIN_RENEW ? win.MUNCHKIN_RENEW(false) : Promise.reject()).catch(() => { b.disabled = false; }); }   // 끊겼으면 그대로 두고 다시 누를 수 있게
function tell() {
  if (doc.querySelector('.mk-ui.mNew')) return;   // 전체 메뉴의 주요공지 배지도 이름이 mNew 예요
  const d = doc.createElement('div'); d.className = 'mk-ui mNew'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>${NEW}</span><button type="button">다시 열기</button>`;
  const b = d.querySelector('button'); b.onclick = () => reopen(b);
  doc.body.append(d);
}
/** 봇 화면이 누를 때 부르는 조각(놀이 안쪽 등)을 못 받았을 때: 제 폴더가 지워진 것이면 알려요. 오류는 그대로 부른 화면에 넘겨요 */
export async function lost(e) {
  try { const r = await win.fetch(import.meta.url, {method: 'HEAD', cache: 'no-store'}); if (r.status === 404 && await stale()) tell(); } catch { /* 끊긴 것 */ }
  throw e;
}

// ── 뒤에서 받기 ──
const net = () => win.navigator?.connection || {};
const thrifty = () => Boolean(net().saveData || /2g/.test(net().effectiveType || ''));
const idle = () => new Promise((r) => (win.requestIdleCallback ? win.requestIdleCallback(r, {timeout: 1500}) : setTimeout(r, 60)));
const online = (ms) => new Promise((r) => { const end = () => { clearTimeout(t); win.removeEventListener('online', end); r(); }, t = setTimeout(end, ms); win.addEventListener('online', end); });
const undone = new Set();   // 못 켠 것: 나머지를 다 켠 뒤에 다시 해요
async function bring(n) { await fetchAll(listOf([n]), {hurry: false}); await idle(); while (pressing) await sleep(40); await open(n); }
// 하나가 못 켜져도 나머지는 이어서 켜요
async function batch(names) {
  if (gone) return;
  // 다 받은 뒤 차례대로 켜요. 3초가 넘게 걸리면 먼저 받은 것부터 켜고, 답이 없던 것은 여기서 또 기다리지 않고 나중에 다시 받아요
  let over = false; const all = fetchAll(listOf(names), {hurry: false}).catch(() => {}).then(() => { over = true; }), left = [...names];
  await Promise.race([all, sleep(3000)]);
  while (left.length) {
    if (gone) return;
    const i = over ? 0 : left.findIndex((n) => listOf([n]).every((f) => have.has(f)));
    if (i < 0) { await sleep(40); continue; }
    const [n] = left.splice(i, 1);
    if (listOf([n]).some((f) => slow.has(f))) { undone.add(n); continue; }
    try { await bring(n); undone.delete(n); } catch (e) { console.warn(e); undone.add(n); if (await missed(e)) tell(); }
  }
}
// 못 켠 것을 될 때까지 천천히 되풀이해요. 제 판이 지워졌으면 그만둬요
let trying = null;
const again = () => trying ||= (async () => { for (let ms = 3000; undone.size && !gone; ms = Math.min(ms * 2, 60000)) { await online(ms); await batch([...undone]); } })().finally(() => { trying = null; });
async function behind() {
  for (let i = 0; i < 80 && !doc.querySelector('#mView:not([hidden])')?.childElementCount; i++) await sleep(50);   // 홈이 보일 때까지(안 보이면 4초)
  shown = true;
  // 저절로 뜨는 것이 먼저예요. 끊겨서 못 받았으면 이어질 때까지 조금 기다렸다가 다시 해요
  await batch(AUTO);
  if (undone.size && !gone) await Promise.race([again(), sleep(6000)]);
  // 보이는 홈 밑의 봇 화면도 같이 켜 둬요(놀이 · 단축키가 거기에 있어요)
  await batch(['guide', ...(hidden ? [hidden] : [])]);
  await batch(MORE);
  void again();   // 기다리지 않아요: 끝내 안 켜지는 하나 때문에 메뉴 미리 받기가 멈추지 않게
  while (doc.hidden) await sleep(1000);
  if (thrifty() || gone) return;   // 데이터 절약 · 아주 느린 인터넷: 메뉴는 누를 때
  await batch(MENUS); void again();
  if (gone || net().effectiveType && net().effectiveType !== '4g') return;
  await fetchAll(EXTRA, {hurry: false}).catch(async (e) => { if (await missed(e)) tell(); });
  // 받은 조각을 이 화면의 것으로 잡아 둬요. 켜는 것은 누를 때
  for (const f of EXTRA) { if (!files.has(f)) continue; const l = doc.createElement('link'); l.rel = 'modulepreload'; l.href = f; doc.head.append(l); }
}
void behind();

// ── 메뉴 화면 ── 아직 안 받았으면 그 메뉴의 틀을 먼저 보이고, 받으면 같은 자리에 진짜 화면을 그려요
const LATE = '<p data-late role="status">불러오는 중…</p>', FAIL = '<div class="stgEmpty"><p role="alert"></p><button type="button" class="soft">다시 불러오기</button></div>';
function screen(name, fn, title = '', cls = '', id = '') {
  return (ctx) => {
    if (got[name]) return got[name][fn](ctx);
    const root = ctx.root, head = title ? `<header class="between"><h1>${title}</h1></header>` : '';
    let real = null, left = false;
    const here = () => !left && ctx.active();
    const start = (m) => {
      if (real || !here()) return;
      root.removeAttribute('id'); root.className = ''; root.innerHTML = '';
      const now = ctx.current();
      real = m[fn](ctx) || {}; real.update?.(now.state, now.bot);
    };
    const frame = () => { if (id) root.id = id; root.className = cls; root.innerHTML = head + LATE; };
    const go = async () => {
      frame();
      try { start(await load(name)); } catch (e) {
        console.warn(e);
        const old = await missed(e);
        if (!here()) return;
        root.innerHTML = head + FAIL; real = null;
        root.querySelector('[role=alert]').textContent = old ? NEW : CUT;
        const b = root.querySelector('button');
        if (old) { b.textContent = '다시 열기'; b.onclick = () => reopen(b); return; }
        const retry = () => { win.removeEventListener('online', retry); if (here() && b.isConnected) void go(); };
        b.onclick = retry; win.addEventListener('online', retry);
      }
    };
    if ((name === 'home' || name === 'live') && (!shown || win.MUNCHKIN_WEB?.covered?.())) { hidden = name; frame(); when(name, start); if (shown) void batch([name]).then(again); } else void go();
    const face = {update() {}, active: () => false, dispose() { left = true; real?.dispose?.(); }};
    return new Proxy(face, {
      get: (t, k) => { if (k === 'dispose' || !real) return t[k]; const v = real[k]; return typeof v === 'function' ? v.bind(real) : v; },
      set: (t, k, v) => { (real || t)[k] = v; return true; }
    });
  };
}
export const readyBot = screen('home', 'readyBot'), ready = readyBot, live = screen('live', 'live');
export const account = screen('account', 'account', '', 'rmFirst');
export const bot = screen('bot', 'bot', '', 'botDesk');
export const play = screen('play', 'play', '놀이', 'playPage');
export const people = screen('people', 'people', '청취자', '', 'audience');
export const records = screen('records', 'records', '기록', '', 'history');
export const recordImport = screen('import', 'recordImport', '설정', '', 'recordImport');
export const kiugi = screen('kiugi', 'kiugi', '키우기', 'kiugiPage');
export const album = screen('album', 'album', '추억앨범', 'albumPage alStack');
export const bank = screen('pages', 'bank', '통장', 'playPage'), menu = screen('pages', 'menu', '메뉴판', 'playPage');
export const settings = screen('settings', 'settings', '설정', '', 'sSettings');

// ── 창 · 단추 ── 누르면 받아서 열어요
//  받는 동안 또 누르거나 다른 것을 눌렀으면 앞의 누름은 버려요(같은 창이 여럿 열리거나, 딴 화면 위에 늦게 뜨지 않게)
let presses = 0;
doc.addEventListener?.('click', (e) => { if (e.isTrusted !== false && e.target?.closest?.('button,a,[role=button]')) { presses++; quiet(); } }, true);
const say = (text) => { const t = doc.querySelector('#toast'); if (t) { t.textContent = text; t.hidden = !text; } };
const OPENING = '여는 중이에요.', quiet = () => { if (doc.querySelector('#toast')?.textContent === OPENING) say(''); };
const press = (name, fn) => (...a) => {
  if (got[name]) return got[name][fn](...a);
  const mine = ++presses, wait = setTimeout(() => { if (mine === presses) say(OPENING); }, 400);
  const end = () => { clearTimeout(wait); if (mine === presses) quiet(); };
  return load(name).then((m) => { end(); if (mine === presses) return m[fn](...a); }, async (e) => {
    end(); console.warn(e); if (mine !== presses) return; if (await missed(e)) return tell();
    const t = doc.querySelector('#toast'); if (!t) return;
    t.textContent = CUT; t.hidden = false; setTimeout(() => { t.hidden = true; }, 4000);
  });
};
export const login = press('account', 'login'), profile = press('account', 'profile'), openHelp = press('help', 'openHelp'), openEase = press('ease', 'openEase'), showRecord = press('settings', 'showRecord');
export const openNews = (...a) => got.settings?.openNews(...a) ?? null;
export function installChatbot(ctx, issue) {
  const b = doc.querySelector('#muChatbot');
  if (b) b.onclick = () => void load('usage').then(() => b.click(), () => {});
  when('usage', (m) => m.installChatbot(ctx, issue));
}
export const clearUsage = () => got.usage?.clearUsage();

// ── 1초마다 부르는 것 ── 켜진 뒤부터 돌아요
const tick = (name, fn) => (...a) => got[name]?.[fn](...a);
export const syncAsks = tick('asks', 'syncAsks'), checkBoard = tick('board', 'checkBoard'), syncShortcuts = tick('keys', 'syncShortcuts'), startForBroadcast = tick('start', 'startForBroadcast'), firstSetup = tick('setup', 'firstSetup');
// ── 한 번 켜 두는 것 ──
const once = (name, fn) => (...a) => when(name, (m) => m[fn](...a));
export const installShortcuts = once('keys', 'installShortcuts'), startGamePip = once('pip', 'startGamePip'), startBossPip = once('kiugi', 'startBossPip'), playLiveSounds = once('sounds', 'playLiveSounds');
const later = (name, fn) => (...a) => { let real = null; when(name, (m) => { real = m[fn](...a); }); return (...b) => real?.(...b); };
export const announcements = later('news', 'announcements'), startupOpeners = later('after', 'startupOpeners');
export function createBossNotice(o) {
  let real = null; when('boss', (m) => { real = m.createBossNotice(o); });
  const none = {sync() {}, original() {}, replaceUnder() {}, mount: () => () => {}};
  return new Proxy(none, {get: (t, k) => (real || t)[k]});
}
let who = null, asked = false;
export function preferences(ctx) {
  if (got.settings) return got.settings.preferences(ctx);
  doc.body.dataset.program = 'studio';
  try { doc.body.classList.toggle('sStill', !!JSON.parse(win.localStorage.getItem('jun.bbang.preferences.' + ctx.bot.accountId) || '{}').softMotion); } catch { /* 저장 공간을 못 읽으면 처음 값 */ }
  who = ctx; if (!asked) { asked = true; when('settings', (m) => m.preferences(who)); }
}
// 뒤에서 다 받으므로 봇의 미리 받기(1분 뒤)는 쉬어요
export const warmer = () => () => false;

// ── 휴대폰에는 없는 것(송출 · PC): look.has 가 꺼져 있어 부르지 않아요. 큐시트(cue-ui)도 받지 않아요 ──
const none = () => {};
export const syncGuard = none, pendingReactions = none, syncCare = none, syncRelive = none, syncCueAudio = none, liveContent = none, startPerformance = none, samplePerformance = none;
export const hotfix = () => ({check() {}}), updateBar = () => ({check() {}, el: null}), liveGames = () => ({attach: () => ({open() {}, dispose() {}})});
