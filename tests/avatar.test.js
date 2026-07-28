'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const AV = require('../js/avatar.js');

const KNOWN = new Set(['.', 'O', 'S', 'E', 'M', 'H', 'C']);

test('底圖與髮型圖層都是 16x16 且只含已知字元', () => {
  const grids = [AV.BASE].concat(AV.HAIR_STYLES.map((h) => h.grid));
  for (const grid of grids) {
    assert.strictEqual(grid.length, AV.SIZE);
    for (const row of grid) {
      assert.strictEqual(row.length, AV.SIZE, `寬度錯誤: "${row}"`);
      for (const ch of row) assert.ok(KNOWN.has(ch), `未知字元: "${ch}"`);
    }
  }
});

test('所有外觀組合 compose 後每個字元都能對到顏色', () => {
  for (let hair = 0; hair < AV.HAIR_STYLES.length; hair++) {
    const avatar = { skin: AV.SKINS.length - 1, hair, hairColor: AV.HAIR_COLORS.length - 1, clothes: AV.CLOTHES_COLORS.length - 1 };
    const rows = AV.compose(avatar);
    for (const row of rows) {
      for (const ch of row) {
        if (ch === '.') continue;
        assert.ok(AV.colorOf(ch, avatar), `字元 ${ch} 沒有顏色`);
      }
    }
  }
});

test('defaultAvatar 索引都在範圍內', () => {
  const a = AV.defaultAvatar();
  assert.ok(a.skin >= 0 && a.skin < AV.SKINS.length);
  assert.ok(a.hair >= 0 && a.hair < AV.HAIR_STYLES.length);
  assert.ok(a.hairColor >= 0 && a.hairColor < AV.HAIR_COLORS.length);
  assert.ok(a.clothes >= 0 && a.clothes < AV.CLOTHES_COLORS.length);
});
