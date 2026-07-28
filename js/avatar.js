/* 16x16 像素頭像：底圖 + 髮型圖層合成，canvas 渲染
 * 字元圖例：. 透明 / O 輪廓 / S 膚色 / E 眼睛 / M 嘴巴 / H 頭髮 / C 衣服
 * UMD：瀏覽器掛在 window.GameAvatar，Node 走 module.exports（給測試用） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GameAvatar = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var SIZE = 16;

  var BASE = [
    '................',
    '................',
    '...OOOOOOOOOO...',
    '..OSSSSSSSSSSO..',
    '..OSSSSSSSSSSO..',
    '..OSSSSSSSSSSO..',
    '..OSSESSSSESSO..',
    '..OSSSSMMSSSSO..',
    '...OSSSSSSSSO...',
    '....OOOOOOOO....',
    '...OCCCCCCCCO...',
    '..OSCCCCCCCCSO..',
    '..OSCCCCCCCCSO..',
    '...OCCCCCCCCO...',
    '....OO....OO....',
    '................'
  ];

  /* 髮型圖層：'.' 表示不覆蓋 */
  var HAIR_SHORT = [
    '................',
    '................',
    '...OOOOOOOOOO...',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '...H........H...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];

  var HAIR_LONG = [
    '................',
    '................',
    '...OOOOOOOOOO...',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '...H........H...',
    '.HH..........HH.',
    '.HH..........HH.',
    '.HH..........HH.',
    '.HH..........HH.',
    '.HH..........HH.',
    '..H..........H..',
    '................',
    '................',
    '................'
  ];

  var HAIR_TWIN = [
    '................',
    '................',
    '...OOOOOOOOOO...',
    '.HOHHHHHHHHHHOH.',
    'HHOHHHHHHHHHHOHH',
    'HHOHHHHHHHHHHOHH',
    '.H.H........H.H.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];

  var HAIR_BUN = [
    '......OOOO......',
    '.....OHHHHO.....',
    '...OOOOOOOOOO...',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '...H........H...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ];

  var HAIR_STYLES = [
    { name: '短髮',   grid: HAIR_SHORT },
    { name: '長髮',   grid: HAIR_LONG },
    { name: '雙馬尾', grid: HAIR_TWIN },
    { name: '丸子頭', grid: HAIR_BUN }
  ];

  var SKINS = [
    { name: '白皙', color: '#f6d1a8' },
    { name: '小麥', color: '#e8b482' },
    { name: '蜜糖', color: '#c98d5e' }
  ];

  var HAIR_COLORS = [
    { name: '黑棕', color: '#3a2e2a' },
    { name: '深棕', color: '#6b4a30' },
    { name: '淺棕', color: '#a06a3a' },
    { name: '金色', color: '#d9a441' },
    { name: '粉色', color: '#c76b8e' },
    { name: '紫色', color: '#7d5ba6' }
  ];

  var CLOTHES_COLORS = [
    { name: '湖綠', color: '#2a9d8f' },
    { name: '橘紅', color: '#e76f51' },
    { name: '海藍', color: '#457b9d' },
    { name: '魔法紫', color: '#9b5de5' },
    { name: '草綠', color: '#6a994e' },
    { name: '櫻粉', color: '#ef7fa8' }
  ];

  var FIXED_COLORS = { O: '#1a1c2c', E: '#1a1c2c', M: '#c9575d' };

  /* avatar = { skin, hair, hairColor, clothes }（皆為索引） */
  function compose(avatar) {
    var hair = HAIR_STYLES[avatar.hair].grid;
    var rows = [];
    for (var y = 0; y < SIZE; y++) {
      var row = '';
      for (var x = 0; x < SIZE; x++) {
        var h = hair[y][x];
        row += (h !== '.') ? h : BASE[y][x];
      }
      rows.push(row);
    }
    return rows;
  }

  function colorOf(ch, avatar) {
    if (ch === 'S') return SKINS[avatar.skin].color;
    if (ch === 'H') return HAIR_COLORS[avatar.hairColor].color;
    if (ch === 'C') return CLOTHES_COLORS[avatar.clothes].color;
    return FIXED_COLORS[ch] || null;
  }

  function render(canvas, avatar, scale) {
    var ctx = canvas.getContext('2d');
    canvas.width = SIZE * scale;
    canvas.height = SIZE * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var rows = compose(avatar);
    for (var y = 0; y < SIZE; y++) {
      for (var x = 0; x < SIZE; x++) {
        var color = colorOf(rows[y][x], avatar);
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }

  function defaultAvatar() {
    return { skin: 0, hair: 1, hairColor: 0, clothes: 5 };
  }

  return {
    SIZE: SIZE,
    BASE: BASE,
    HAIR_STYLES: HAIR_STYLES,
    SKINS: SKINS,
    HAIR_COLORS: HAIR_COLORS,
    CLOTHES_COLORS: CLOTHES_COLORS,
    compose: compose,
    colorOf: colorOf,
    render: render,
    defaultAvatar: defaultAvatar
  };
});
