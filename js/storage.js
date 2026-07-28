/* localStorage 存讀檔＋匯入驗證＋損毀 fallback */
(function (root) {
  var KEY = 'me-a-game-save-v1';
  var CORRUPT_KEY = 'me-a-game-save-corrupt';

  var STAT_KEYS = ['int', 'vit', 'foc', 'cre', 'soc', 'spi'];

  /* 匯入／讀檔的基本形狀驗證 */
  function validate(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (obj.version !== 1) return false;
    if (typeof obj.name !== 'string' || obj.name === '') return false;
    if (!obj.stats || typeof obj.stats !== 'object') return false;
    for (var i = 0; i < STAT_KEYS.length; i++) {
      if (typeof obj.stats[STAT_KEYS[i]] !== 'number') return false;
    }
    if (typeof obj.level !== 'number' || typeof obj.xp !== 'number') return false;
    if (!obj.day || typeof obj.day.date !== 'string' || typeof obj.day.apLeft !== 'number') return false;
    if (!Array.isArray(obj.chapters) || !Array.isArray(obj.achievements)) return false;
    if (!obj.avatar || typeof obj.avatar !== 'object') return false;
    return true;
  }

  /* 讀檔失敗（JSON 損毀或格式不符）時備份原始字串並回 null，讓遊戲回到建檔流程 */
  function load() {
    var raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
    if (!raw) return null;
    try {
      var obj = JSON.parse(raw);
      if (!validate(obj)) throw new Error('invalid save shape');
      return obj;
    } catch (e) {
      try {
        localStorage.setItem(CORRUPT_KEY, raw);
        localStorage.removeItem(KEY);
      } catch (e2) { /* 忽略：儲存空間問題時仍回到建檔流程 */ }
      return null;
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* 儲存空間滿等狀況：遊戲仍可玩，只是不會保存 */ }
  }

  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) { /* 同上 */ }
  }

  function serialize(state) {
    return JSON.stringify(state, null, 2);
  }

  function parseImport(text) {
    var obj = JSON.parse(text); // 讓呼叫端 catch 語法錯誤
    if (!validate(obj)) throw new Error('格式不符：這不是 ME: A GAME 的存檔');
    return obj;
  }

  root.GameStorage = {
    KEY: KEY,
    validate: validate,
    load: load,
    save: save,
    clear: clear,
    serialize: serialize,
    parseImport: parseImport
  };
})(window);
