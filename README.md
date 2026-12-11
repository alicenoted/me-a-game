# ME: A GAME 🕹️

把自己視覺化成 RPG 遊戲角色的人生養成遊戲——復古像素風。

- **過去** → 人生歷程時間軸：把走過的路寫成「已完成任務」，累積技能徽章
- **現在** → 角色狀態：六屬性（智力／體力／專注／創造／社交／心靈）、等級、稱號、雷達圖
- **未來** → 每日養成：每天 3 點行動點，安排行動讓角色成長，觸發突發事件、解鎖成就

## 怎麼玩

線上版：**https://alicenoted-coder.github.io/me-a-game/**（merge 到 `main` 後由 GitHub Actions 自動部署）

也可以直接用瀏覽器打開 `index.html` 離線玩，不用安裝任何東西。

第一次進入會走「角色建立」流程：取名字 → 捏像素頭像 → 分配屬性 → 記錄人生章節。
存檔保存在瀏覽器 `localStorage`，可以在「設定」匯出／匯入 JSON 備份。

## 開發

純靜態網頁：HTML + CSS + 原生 JavaScript，零依賴、無 build step。

```
index.html          頁面
css/style.css       像素風主題
js/data.js          遊戲內容定義（行動、事件、成就、稱號）
js/logic.js         核心邏輯（純函式，無 DOM）
js/avatar.js        16x16 像素頭像合成與渲染
js/storage.js       localStorage 存讀檔與匯入驗證
js/main.js          UI 控制器
tests/              單元測試
docs/superpowers/specs/  設計文件
```

跑測試（需要 Node.js 18+）：

```bash
node --test tests/logic.test.js tests/avatar.test.js
```

## 生活習慣紀錄（LINE Bot）

`habit-tracker/` 是另一個獨立的小工具：做完事傳給 LINE Bot，自動分類存檔，網頁看頻率、修正錯誤。
詳見 [habit-tracker/README.md](habit-tracker/README.md)。

## 授權說明

像素中文字型使用 [Cubic 11 俐方體11號](https://github.com/ACh-K/Cubic-11)（SIL Open Font License），字型檔已內建於 `assets/fonts/`。
