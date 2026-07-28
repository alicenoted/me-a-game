'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const DATA = require('../js/data.js');
const L = require('../js/logic.js');

function makeState(date) {
  return L.newState({
    name: 'Alice',
    title: '測試冒險者',
    avatar: { skin: 0, hair: 0, hairColor: 0, clothes: 0 },
    stats: { int: 10, vit: 10, foc: 10, cre: 10, soc: 10, spi: 10 },
    date: date || '2026-07-28'
  });
}

test('XP 曲線遞增', () => {
  assert.strictEqual(L.xpToNext(1), 100);
  assert.strictEqual(L.xpToNext(2), 150);
  assert.strictEqual(L.xpToNext(5), 300);
});

test('grantXp 連續升級且溢出保留', () => {
  const s = makeState();
  const levels = L.grantXp(s, 260); // 100 (Lv1→2) + 150 (Lv2→3) = 250，剩 10
  assert.strictEqual(levels, 2);
  assert.strictEqual(s.level, 3);
  assert.strictEqual(s.xp, 10);
});

test('applyGains 封頂 100、回傳實際變化', () => {
  const stats = { int: 99, vit: 10 };
  const applied = L.applyGains(stats, { int: 3, vit: 2, unknown: 5 });
  assert.strictEqual(stats.int, 100);
  assert.strictEqual(applied.int, 1);
  assert.strictEqual(applied.vit, 2);
  assert.ok(!('unknown' in applied));
  assert.ok(!('unknown' in stats));
});

test('ensureDay 同日不重置、跨日重置 AP', () => {
  const s = makeState('2026-07-28');
  s.day.apLeft = 1;
  assert.strictEqual(L.ensureDay(s, '2026-07-28'), false);
  assert.strictEqual(s.day.apLeft, 1);
  assert.strictEqual(L.ensureDay(s, '2026-07-29'), true);
  assert.strictEqual(s.day.apLeft, DATA.AP_PER_DAY);
});

test('ensureDay 中斷連續天數時歸零', () => {
  const s = makeState('2026-07-28');
  L.performAction(s, DATA.DEFAULT_ACTIONS[0], '2026-07-28');
  assert.strictEqual(s.streak, 1);
  // 跳過 7/29，7/30 才回來 → streak 歸零
  L.ensureDay(s, '2026-07-30');
  assert.strictEqual(s.streak, 0);
});

test('performAction 扣 AP、加屬性與 XP、AP 用盡回傳 null', () => {
  const s = makeState('2026-07-28');
  const act = DATA.DEFAULT_ACTIONS[0]; // 工作衝刺 int+2 foc+1 xp20
  const r = L.performAction(s, act, '2026-07-28');
  assert.strictEqual(s.day.apLeft, DATA.AP_PER_DAY - 1);
  assert.strictEqual(s.stats.int, 12);
  assert.strictEqual(s.stats.foc, 11);
  assert.strictEqual(s.xp, 20);
  assert.strictEqual(r.xp, 20);
  assert.strictEqual(s.totalActions, 1);

  L.performAction(s, act, '2026-07-28');
  L.performAction(s, act, '2026-07-28');
  assert.strictEqual(L.performAction(s, act, '2026-07-28'), null);
  assert.strictEqual(s.totalActions, 3);
});

test('streak：連續日 +1、同日不重複、跳日重算為 1', () => {
  const s = makeState('2026-07-28');
  const act = DATA.DEFAULT_ACTIONS[2];
  L.performAction(s, act, '2026-07-28');
  L.performAction(s, act, '2026-07-28');
  assert.strictEqual(s.streak, 1);
  L.performAction(s, act, '2026-07-29');
  assert.strictEqual(s.streak, 2);
  L.performAction(s, act, '2026-07-31'); // 跳過 7/30
  assert.strictEqual(s.streak, 1);
});

test('isNextDay 跨月與非連續', () => {
  assert.strictEqual(L.isNextDay('2026-07-31', '2026-08-01'), true);
  assert.strictEqual(L.isNextDay('2026-07-28', '2026-07-30'), false);
});

test('rollEvent 依 rng 決定觸發與抽選', () => {
  // 第一次 rng 用於觸發判定、第二次用於選事件
  const seq = (values) => { let i = 0; return () => values[i++]; };
  assert.strictEqual(L.rollEvent(seq([0.25]), DATA.EVENTS, 0.25), null);
  const picked = L.rollEvent(seq([0.1, 0.0]), DATA.EVENTS, 0.25);
  assert.strictEqual(picked.id, DATA.EVENTS[0].id);
  const last = L.rollEvent(seq([0.1, 0.999]), DATA.EVENTS, 0.25);
  assert.strictEqual(last.id, DATA.EVENTS[DATA.EVENTS.length - 1].id);
});

test('resolveEventChoice 套用獎勵', () => {
  const s = makeState();
  const choice = { label: 'x', gains: { soc: 2 }, xp: 12 };
  const r = L.resolveEventChoice(s, choice);
  assert.strictEqual(s.stats.soc, 12);
  assert.strictEqual(s.xp, 12);
  assert.strictEqual(r.applied.soc, 2);
});

test('addChapter 給 XP、skillsOf 從章節推導並去重', () => {
  const s = makeState();
  L.addChapter(s, { id: 'c1', period: '2018-2022', title: '大學', skills: ['測試思維', '簡報'] });
  L.addChapter(s, { id: 'c2', period: '2023', title: '入行 QA', skills: ['測試思維', 'Jira', ''] });
  assert.strictEqual(s.xp, DATA.CHAPTER_XP * 2); // 80 XP，未達升級門檻
  assert.strictEqual(s.level, 1);
  assert.strictEqual(s.chapters.length, 2);
  assert.deepStrictEqual(L.skillsOf(s), ['測試思維', '簡報', 'Jira']);
  // 刪除章節後技能跟著消失（推導式，無同步問題）
  s.chapters = s.chapters.filter((c) => c.id !== 'c1');
  assert.deepStrictEqual(L.skillsOf(s), ['測試思維', 'Jira']);
});

test('levelTitle 取最高符合門檻', () => {
  assert.strictEqual(L.levelTitle(1, DATA.LEVEL_TITLES), '見習冒險者');
  assert.strictEqual(L.levelTitle(4, DATA.LEVEL_TITLES), '初階冒險者');
  assert.strictEqual(L.levelTitle(20, DATA.LEVEL_TITLES), '人生大師');
});

test('checkAchievements 條件解鎖且不重複', () => {
  const s = makeState();
  let unlocked = L.checkAchievements(s, DATA.ACHIEVEMENTS);
  assert.deepStrictEqual(unlocked.map((a) => a.id), ['created']);

  L.performAction(s, DATA.DEFAULT_ACTIONS[0], '2026-07-28');
  unlocked = L.checkAchievements(s, DATA.ACHIEVEMENTS);
  assert.deepStrictEqual(unlocked.map((a) => a.id), ['act1']);

  // 再檢查一次不會重複解鎖
  unlocked = L.checkAchievements(s, DATA.ACHIEVEMENTS);
  assert.deepStrictEqual(unlocked, []);

  s.stats.int = 85;
  s.level = 10;
  unlocked = L.checkAchievements(s, DATA.ACHIEVEMENTS);
  const ids = unlocked.map((a) => a.id);
  assert.ok(ids.includes('stat50'));
  assert.ok(ids.includes('stat80'));
  assert.ok(ids.includes('lvl5'));
  assert.ok(ids.includes('lvl10'));
});

test('newState 初始值完整', () => {
  const s = makeState('2026-07-28');
  assert.strictEqual(s.version, 1);
  assert.strictEqual(s.level, 1);
  assert.strictEqual(s.day.apLeft, DATA.AP_PER_DAY);
  assert.strictEqual(s.day.date, '2026-07-28');
  assert.deepStrictEqual(s.chapters, []);
  assert.deepStrictEqual(s.achievements, []);
});
