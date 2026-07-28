/* 遊戲內容定義：屬性、行動、事件、成就、稱號
 * UMD：瀏覽器掛在 window.GameData，Node 走 module.exports（給測試用） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GameData = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var STATS = [
    { key: 'int', name: '智力', icon: '🧠', color: '#41a6f6' },
    { key: 'vit', name: '體力', icon: '💪', color: '#38b764' },
    { key: 'foc', name: '專注', icon: '🎯', color: '#ffcd75' },
    { key: 'cre', name: '創造', icon: '🎨', color: '#b13e53' },
    { key: 'soc', name: '社交', icon: '💬', color: '#ef7d57' },
    { key: 'spi', name: '心靈', icon: '🌙', color: '#a7a4e0' }
  ];

  var DEFAULT_ACTIONS = [
    { id: 'work',    name: '工作衝刺', emoji: '💼', gains: { int: 2, foc: 1 }, xp: 20 },
    { id: 'qa',      name: '獵捕 Bug', emoji: '🐛', gains: { foc: 2, int: 1 }, xp: 22 },
    { id: 'sport',   name: '運動時間', emoji: '🏃', gains: { vit: 3 },         xp: 18 },
    { id: 'supp',    name: '吃營養品', emoji: '💊', gains: { vit: 1, spi: 1 }, xp: 10 },
    { id: 'study',   name: '閱讀學習', emoji: '📚', gains: { int: 2, cre: 1 }, xp: 20 },
    { id: 'party',   name: '朋友聚會', emoji: '🎉', gains: { soc: 3 },         xp: 18 },
    { id: 'zen',     name: '冥想放空', emoji: '🧘', gains: { spi: 2, foc: 1 }, xp: 15 },
    { id: 'create',  name: '創作時間', emoji: '🎨', gains: { cre: 3 },         xp: 20 }
  ];

  var EVENTS = [
    {
      id: 'gacha',
      text: '路上遇到一台閃閃發光的神祕扭蛋機……',
      choices: [
        { label: '投幣轉一發！', gains: { cre: 2 }, xp: 10, flavor: '轉出了一顆奇妙的靈感球！' },
        { label: '拍照傳給朋友', gains: { soc: 2 }, xp: 10, flavor: '朋友秒回：「幫我轉一個！」' }
      ]
    },
    {
      id: 'bug-wild',
      text: '野生的 Bug 出現了！它看起來很難重現……',
      choices: [
        { label: '追！寫下重現步驟', gains: { foc: 3 }, xp: 15, flavor: '成功抓到！這就是 QA 的浪漫。' },
        { label: '先記 backlog 明天再說', gains: { spi: 1 }, xp: 5, flavor: '有時候放過自己也是一種智慧。' }
      ]
    },
    {
      id: 'old-friend',
      text: '好久不見的老朋友突然傳訊息來。',
      choices: [
        { label: '馬上約吃飯', gains: { soc: 3 }, xp: 12, flavor: '聊了三小時，充飽電！' },
        { label: '深夜長文回覆', gains: { cre: 1, soc: 1 }, xp: 8, flavor: '寫著寫著把自己感動了。' }
      ]
    },
    {
      id: 'sale',
      text: '保健品購物網站正在打折！',
      choices: [
        { label: '研究成分再下單', gains: { int: 2 }, xp: 10, flavor: '成分表看好看滿，買得安心。' },
        { label: '忍住不買', gains: { spi: 2 }, xp: 10, flavor: '省下的錢也是一種收穫。' }
      ]
    },
    {
      id: 'rain',
      text: '下班突然下起大雨，沒帶傘。',
      choices: [
        { label: '衝了！雨中狂奔', gains: { vit: 2 }, xp: 10, flavor: '淋濕了，但莫名的爽快。' },
        { label: '在便利商店等雨停', gains: { spi: 1, int: 1 }, xp: 8, flavor: '順便看完了一本小書。' }
      ]
    },
    {
      id: 'idea',
      text: '半夜突然冒出一個超棒的點子！',
      choices: [
        { label: '爬起來記下來', gains: { cre: 3 }, xp: 12, flavor: '未來的自己會感謝現在的你。' },
        { label: '相信明天還記得', gains: { vit: 1 }, xp: 5, flavor: '（劇透：明天忘得一乾二淨。）睡飽也很重要啦。' }
      ]
    },
    {
      id: 'spec-hole',
      text: '看規格文件時發現一個沒人注意到的漏洞。',
      choices: [
        { label: '立刻開票追問', gains: { int: 2, foc: 1 }, xp: 15, flavor: '團隊：「還好有你！」' },
        { label: '先自己驗證一輪', gains: { foc: 2 }, xp: 12, flavor: '證據齊全，一開票就服眾。' }
      ]
    },
    {
      id: 'street-cat',
      text: '巷口的貓突然主動靠過來蹭你。',
      choices: [
        { label: '蹲下來吸貓', gains: { spi: 3 }, xp: 10, flavor: '心靈完全被治癒了。' },
        { label: '拍下來發限動', gains: { soc: 2 }, xp: 8, flavor: '收穫大量愛心與「在哪！」' }
      ]
    }
  ];

  var LEVEL_TITLES = [
    { level: 1,  title: '見習冒險者' },
    { level: 3,  title: '初階冒險者' },
    { level: 5,  title: '練達旅人' },
    { level: 8,  title: '資深探索者' },
    { level: 12, title: '傳奇獵人' },
    { level: 16, title: '人生大師' }
  ];

  var ACHIEVEMENTS = [
    { id: 'created',   name: '冒險開始',   desc: '完成角色建立',        icon: '🌟', type: 'created' },
    { id: 'act1',      name: '第一步',     desc: '完成第一次行動',      icon: '👣', type: 'actions',  n: 1 },
    { id: 'act10',     name: '習慣成形',   desc: '累積 10 次行動',      icon: '🔟', type: 'actions',  n: 10 },
    { id: 'act50',     name: '自律玩家',   desc: '累積 50 次行動',      icon: '🏅', type: 'actions',  n: 50 },
    { id: 'act100',    name: '百鍊成鋼',   desc: '累積 100 次行動',     icon: '💯', type: 'actions',  n: 100 },
    { id: 'streak3',   name: '三日不斷',   desc: '連續 3 天有行動',     icon: '🔥', type: 'streak',   n: 3 },
    { id: 'streak7',   name: '一週達人',   desc: '連續 7 天有行動',     icon: '📅', type: 'streak',   n: 7 },
    { id: 'streak14',  name: '雙週傳說',   desc: '連續 14 天有行動',    icon: '🗓️', type: 'streak',   n: 14 },
    { id: 'stat50',    name: '嶄露頭角',   desc: '任一屬性達到 50',     icon: '📈', type: 'stat',     n: 50 },
    { id: 'stat80',    name: '登峰造極',   desc: '任一屬性達到 80',     icon: '⛰️', type: 'stat',     n: 80 },
    { id: 'lvl5',      name: '小有名氣',   desc: '等級達到 5',          icon: '⭐', type: 'level',    n: 5 },
    { id: 'lvl10',     name: '名震一方',   desc: '等級達到 10',         icon: '🌠', type: 'level',    n: 10 },
    { id: 'chapters5', name: '人生說書人', desc: '記錄 5 段人生歷程',   icon: '📖', type: 'chapters', n: 5 }
  ];

  return {
    STATS: STATS,
    DEFAULT_ACTIONS: DEFAULT_ACTIONS,
    EVENTS: EVENTS,
    LEVEL_TITLES: LEVEL_TITLES,
    ACHIEVEMENTS: ACHIEVEMENTS,
    AP_PER_DAY: 3,
    EVENT_CHANCE: 0.25,
    CHAPTER_XP: 40,
    STAT_MAX: 100,
    CUSTOM_ACTION_XP: 15
  };
});
