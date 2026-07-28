/* 核心遊戲邏輯：純函式、無 DOM，node --test 可直接測
 * UMD：瀏覽器掛在 window.GameLogic，Node 走 module.exports */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./data.js'));
  } else {
    root.GameLogic = factory(root.GameData);
  }
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  function xpToNext(level) {
    return 100 + (level - 1) * 50;
  }

  /* 加 XP 並處理連續升級，溢出 XP 保留。回傳升了幾級。 */
  function grantXp(state, amount) {
    state.xp += amount;
    var levels = 0;
    while (state.xp >= xpToNext(state.level)) {
      state.xp -= xpToNext(state.level);
      state.level += 1;
      levels += 1;
    }
    return levels;
  }

  /* 套用屬性成長，0–STAT_MAX 封頂。回傳實際變化量。 */
  function applyGains(stats, gains) {
    var applied = {};
    Object.keys(gains || {}).forEach(function (key) {
      if (!(key in stats)) return;
      var before = stats[key];
      stats[key] = Math.min(DATA.STAT_MAX, Math.max(0, before + gains[key]));
      applied[key] = stats[key] - before;
    });
    return applied;
  }

  function newState(opts) {
    return {
      version: 1,
      name: opts.name,
      title: opts.title || '',
      avatar: opts.avatar,
      stats: opts.stats,
      level: 1,
      xp: 0,
      day: { date: opts.date, apLeft: DATA.AP_PER_DAY },
      streak: 0,
      lastActedDate: null,
      totalActions: 0,
      log: [],
      chapters: [],
      customActions: [],
      achievements: [],
      createdAt: opts.date
    };
  }

  function isNextDay(prev, next) {
    var a = Date.parse(prev + 'T00:00:00Z');
    var b = Date.parse(next + 'T00:00:00Z');
    return b - a === 86400000;
  }

  /* 跨日時重置 AP；若中斷連續行動，streak 歸零。回傳是否有跨日。 */
  function ensureDay(state, date) {
    if (state.day.date === date) return false;
    state.day = { date: date, apLeft: DATA.AP_PER_DAY };
    if (state.lastActedDate && state.lastActedDate !== date &&
        !isNextDay(state.lastActedDate, date)) {
      state.streak = 0;
    }
    return true;
  }

  /* 執行一次行動：扣 AP、屬性成長、給 XP、記 streak。AP 不足回傳 null。 */
  function performAction(state, action, date) {
    ensureDay(state, date);
    if (state.day.apLeft <= 0) return null;
    state.day.apLeft -= 1;
    state.totalActions += 1;

    if (state.lastActedDate !== date) {
      state.streak = (state.lastActedDate && isNextDay(state.lastActedDate, date))
        ? state.streak + 1
        : 1;
      state.lastActedDate = date;
    }

    var applied = applyGains(state.stats, action.gains);
    var levels = grantXp(state, action.xp);
    return { applied: applied, xp: action.xp, levelsGained: levels };
  }

  /* 事件抽選：rng 注入以便測試。沒觸發回傳 null。 */
  function rollEvent(rng, events, chance) {
    if (rng() >= chance) return null;
    return events[Math.floor(rng() * events.length)];
  }

  function resolveEventChoice(state, choice) {
    var applied = applyGains(state.stats, choice.gains);
    var levels = grantXp(state, choice.xp);
    return { applied: applied, xp: choice.xp, levelsGained: levels };
  }

  /* 新增人生章節：一次性 XP 獎勵；技能由章節推導（見 skillsOf）。 */
  function addChapter(state, chapter) {
    state.chapters.push({
      id: chapter.id,
      period: chapter.period,
      title: chapter.title,
      desc: chapter.desc || '',
      skills: (chapter.skills || []).filter(function (s) { return s.trim() !== ''; })
    });
    return { xp: DATA.CHAPTER_XP, levelsGained: grantXp(state, DATA.CHAPTER_XP) };
  }

  /* 技能一律從章節推導，編輯/刪除章節不會留下同步問題。 */
  function skillsOf(state) {
    var seen = {};
    var out = [];
    state.chapters.forEach(function (ch) {
      (ch.skills || []).forEach(function (s) {
        if (!seen[s]) { seen[s] = true; out.push(s); }
      });
    });
    return out;
  }

  function levelTitle(level, titles) {
    var current = titles[0].title;
    titles.forEach(function (t) {
      if (level >= t.level) current = t.title;
    });
    return current;
  }

  function maxStat(stats) {
    return Math.max.apply(null, Object.keys(stats).map(function (k) { return stats[k]; }));
  }

  /* 檢查成就，把新解鎖的加進 state.achievements 並回傳其定義。 */
  function checkAchievements(state, defs) {
    var unlocked = [];
    defs.forEach(function (a) {
      if (state.achievements.indexOf(a.id) !== -1) return;
      var ok = false;
      switch (a.type) {
        case 'created':  ok = true; break;
        case 'actions':  ok = state.totalActions >= a.n; break;
        case 'streak':   ok = state.streak >= a.n; break;
        case 'stat':     ok = maxStat(state.stats) >= a.n; break;
        case 'level':    ok = state.level >= a.n; break;
        case 'chapters': ok = state.chapters.length >= a.n; break;
      }
      if (ok) {
        state.achievements.push(a.id);
        unlocked.push(a);
      }
    });
    return unlocked;
  }

  return {
    xpToNext: xpToNext,
    grantXp: grantXp,
    applyGains: applyGains,
    newState: newState,
    isNextDay: isNextDay,
    ensureDay: ensureDay,
    performAction: performAction,
    rollEvent: rollEvent,
    resolveEventChoice: resolveEventChoice,
    addChapter: addChapter,
    skillsOf: skillsOf,
    levelTitle: levelTitle,
    checkAchievements: checkAchievements
  };
});
