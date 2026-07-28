/* UI 控制器：畫面切換、角色建立精靈、分頁渲染、彈窗與提示 */
(function () {
  'use strict';

  var DATA = window.GameData;
  var L = window.GameLogic;
  var ST = window.GameStorage;
  var AV = window.GameAvatar;

  var state = null;
  var currentTab = 'status';

  /* ===== 小工具 ===== */

  function $(sel) { return document.querySelector(sel); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), attrs[k]);
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function statName(key) {
    for (var i = 0; i < DATA.STATS.length; i++) {
      if (DATA.STATS[i].key === key) return DATA.STATS[i].name;
    }
    return key;
  }

  function gainsText(gains) {
    return Object.keys(gains || {}).map(function (k) {
      return statName(k) + '+' + gains[k];
    }).join(' ');
  }

  function saveNow() { ST.save(state); }

  /* ===== 提示訊息 ===== */

  function toast(msg, kind) {
    var node = el('div', { class: 'toast' + (kind ? ' toast-' + kind : ''), text: msg });
    $('#toasts').appendChild(node);
    setTimeout(function () { node.remove(); }, 3200);
  }

  function announceResults(result, unlocked) {
    if (result && result.levelsGained > 0) {
      toast('🎉 升級！Lv ' + state.level + '「' + L.levelTitle(state.level, DATA.LEVEL_TITLES) + '」', 'level');
    }
    (unlocked || []).forEach(function (a) {
      toast(a.icon + ' 成就解鎖：' + a.name);
    });
  }

  function logEntry(text) {
    state.log.unshift({ date: todayStr(), text: text });
    if (state.log.length > 30) state.log.length = 30;
  }

  /* ===== 彈窗 ===== */

  function openModal(children, opts) {
    closeModal();
    var modal = el('div', { class: 'modal' }, children);
    var backdrop = el('div', { class: 'modal-backdrop' }, [modal]);
    if (!opts || !opts.locked) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) closeModal();
      });
    }
    $('#modal-root').appendChild(backdrop);
    return modal;
  }

  function closeModal() {
    $('#modal-root').innerHTML = '';
  }

  /* ===== 畫面切換 ===== */

  function show(id) {
    ['screen-title', 'screen-wizard', 'screen-main'].forEach(function (s) {
      $('#' + s).classList.toggle('hidden', s !== id);
    });
  }

  /* ===== 標題畫面 ===== */

  function renderTitle() {
    var preview = state ? state.avatar : AV.defaultAvatar();
    AV.render($('#title-avatar'), preview, 8);
    var box = $('#title-buttons');
    box.innerHTML = '';
    if (state) {
      box.appendChild(el('button', {
        class: 'btn btn-gold blink',
        text: '▶ 繼續冒險',
        onclick: function () { enterMain(); }
      }));
    } else {
      box.appendChild(el('button', {
        class: 'btn btn-gold blink',
        text: '▶ 開始冒險',
        onclick: function () { startWizard(); }
      }));
    }
    show('screen-title');
  }

  /* ===== 角色建立精靈 ===== */

  var WIZ_STEPS = ['名字', '外觀', '屬性', '歷程', '確認'];
  var wiz = null;

  function startWizard() {
    wiz = {
      step: 0,
      name: 'Alice',
      title: '人生冒險者',
      avatar: AV.defaultAvatar(),
      alloc: {},
      chapters: []
    };
    DATA.STATS.forEach(function (s) { wiz.alloc[s.key] = 0; });
    show('screen-wizard');
    renderWizard();
  }

  var ALLOC_POOL = 30;
  var ALLOC_BASE = 10;
  var ALLOC_MAX_PER_STAT = 20; // 單項最多再加 20（10+20=30）

  function allocUsed() {
    return DATA.STATS.reduce(function (sum, s) { return sum + wiz.alloc[s.key]; }, 0);
  }

  function renderWizard() {
    var stepsBox = $('#wizard-steps');
    stepsBox.innerHTML = '';
    WIZ_STEPS.forEach(function (name, i) {
      stepsBox.appendChild(el('span', {
        class: 'wizard-step-dot' + (i === wiz.step ? ' active' : ''),
        text: (i + 1) + '.' + name
      }));
    });

    var body = $('#wizard-body');
    body.innerHTML = '';
    [renderWizName, renderWizAvatar, renderWizAlloc, renderWizChapters, renderWizConfirm][wiz.step](body);

    $('#wizard-back').style.visibility = wiz.step === 0 ? 'hidden' : 'visible';
    $('#wizard-next').textContent = wiz.step === WIZ_STEPS.length - 1 ? '✨ 建立角色！' : '下一步 ▶';
  }

  function renderWizName(body) {
    body.appendChild(el('h2', { class: 'title-gold', text: '你是誰，冒險者？' }));
    body.appendChild(el('p', { class: 'text-muted', text: '幫遊戲裡的自己取個名字和稱號。' }));
    var nameInput = el('input', { type: 'text', value: wiz.name, maxlength: '20' });
    nameInput.addEventListener('input', function () { wiz.name = nameInput.value; });
    var titleInput = el('input', { type: 'text', value: wiz.title, maxlength: '20' });
    titleInput.addEventListener('input', function () { wiz.title = titleInput.value; });
    body.appendChild(el('label', { class: 'field' }, [el('span', { text: '角色名字' }), nameInput]));
    body.appendChild(el('label', { class: 'field' }, [el('span', { text: '自訂稱號（例如：QA 魔法師）' }), titleInput]));
  }

  function renderWizAvatar(body) {
    body.appendChild(el('h2', { class: 'title-gold', text: '捏出像素的自己' }));
    var editor = el('div', { class: 'avatar-editor' });
    var previewBox = el('div', { class: 'avatar-preview-box' });
    var canvas = el('canvas', { width: '160', height: '160' });
    previewBox.appendChild(canvas);
    editor.appendChild(previewBox);
    editor.appendChild(buildAvatarControls(wiz.avatar, function () {
      AV.render(canvas, wiz.avatar, 10);
    }));
    body.appendChild(editor);
    AV.render(canvas, wiz.avatar, 10);
  }

  /* 外觀控制列（精靈與設定共用）。onChange 用來重繪預覽。 */
  function buildAvatarControls(avatar, onChange) {
    var box = el('div', { style: 'flex:1 1 260px;' });

    function swatchRow(labelText, items, prop, useColor) {
      var row = el('div', { class: 'swatch-row' });
      row.appendChild(el('span', { class: 'row-label', text: labelText }));
      var wrap = el('div', { class: 'swatches' });
      items.forEach(function (item, idx) {
        var sw = el('button', {
          class: 'swatch' + (useColor ? '' : ' swatch-text') + (avatar[prop] === idx ? ' selected' : ''),
          title: item.name,
          text: useColor ? '' : item.name,
          onclick: function () {
            avatar[prop] = idx;
            wrap.querySelectorAll('.swatch').forEach(function (n, i) {
              n.classList.toggle('selected', i === idx);
            });
            onChange();
          }
        });
        if (useColor) sw.style.background = item.color;
        wrap.appendChild(sw);
      });
      row.appendChild(wrap);
      return row;
    }

    box.appendChild(swatchRow('膚色', AV.SKINS, 'skin', true));
    box.appendChild(swatchRow('髮型', AV.HAIR_STYLES, 'hair', false));
    box.appendChild(swatchRow('髮色', AV.HAIR_COLORS, 'hairColor', true));
    box.appendChild(swatchRow('衣服', AV.CLOTHES_COLORS, 'clothes', true));
    return box;
  }

  function renderWizAlloc(body) {
    body.appendChild(el('h2', { class: 'title-gold', text: '分配初始屬性' }));
    body.appendChild(el('p', { class: 'text-muted', text: '每項底值 ' + ALLOC_BASE + '，自由分配 ' + ALLOC_POOL + ' 點。想想現在的自己最像哪種角色？' }));
    var pool = el('div', { class: 'alloc-pool' });
    body.appendChild(pool);

    function updatePool() {
      pool.textContent = '剩餘點數：' + (ALLOC_POOL - allocUsed());
    }

    DATA.STATS.forEach(function (s) {
      var val = el('span', { class: 'alloc-val', text: String(ALLOC_BASE + wiz.alloc[s.key]) });
      var minus = el('button', {
        class: 'btn btn-small', text: '−',
        onclick: function () {
          if (wiz.alloc[s.key] > 0) { wiz.alloc[s.key] -= 1; val.textContent = String(ALLOC_BASE + wiz.alloc[s.key]); updatePool(); }
        }
      });
      var plus = el('button', {
        class: 'btn btn-small', text: '＋',
        onclick: function () {
          if (allocUsed() < ALLOC_POOL && wiz.alloc[s.key] < ALLOC_MAX_PER_STAT) {
            wiz.alloc[s.key] += 1; val.textContent = String(ALLOC_BASE + wiz.alloc[s.key]); updatePool();
          }
        }
      });
      body.appendChild(el('div', { class: 'alloc-row' }, [
        el('span', { class: 'stat-name', text: s.icon + ' ' + s.name }),
        minus, val, plus
      ]));
    });
    updatePool();
  }

  /* 章節表單（精靈與遊戲內共用）。submit(chapter) 回傳 false 表示驗證失敗。 */
  function chapterForm(existing, submitLabel, onSubmit) {
    var box = el('div');
    var period = el('input', { type: 'text', value: existing ? existing.period : '', placeholder: '例如：2015-2019' });
    var title = el('input', { type: 'text', value: existing ? existing.title : '', placeholder: '例如：大學修行時代' });
    var desc = el('textarea', { rows: '3', placeholder: '這段時期發生了什麼？' });
    desc.value = existing ? existing.desc : '';
    var skills = el('input', { type: 'text', value: existing ? existing.skills.join('、') : '', placeholder: '用「、」或逗號分隔，例如：測試思維、簡報' });

    box.appendChild(el('label', { class: 'field' }, [el('span', { text: '年份／期間' }), period]));
    box.appendChild(el('label', { class: 'field' }, [el('span', { text: '章節標題' }), title]));
    box.appendChild(el('label', { class: 'field' }, [el('span', { text: '描述' }), desc]));
    box.appendChild(el('label', { class: 'field' }, [el('span', { text: '獲得技能' }), skills]));

    box.appendChild(el('button', {
      class: 'btn btn-gold', text: submitLabel,
      onclick: function () {
        if (title.value.trim() === '') { toast('⚠️ 章節標題不能是空的'); return; }
        onSubmit({
          id: existing ? existing.id : uid(),
          period: period.value.trim(),
          title: title.value.trim(),
          desc: desc.value,
          skills: skills.value.split(/[、,，]/).map(function (s) { return s.trim(); }).filter(Boolean)
        });
      }
    }));
    return box;
  }

  function renderWizChapters(body) {
    body.appendChild(el('h2', { class: 'title-gold', text: '記錄過去的歷程' }));
    body.appendChild(el('p', { class: 'text-muted', text: '把人生的重要章節寫成「已完成任務」。可以先跳過，之後隨時能在遊戲裡補。每段章節 +' + DATA.CHAPTER_XP + ' XP！' }));

    var list = el('div');
    body.appendChild(list);

    function renderList() {
      list.innerHTML = '';
      wiz.chapters.forEach(function (ch, idx) {
        list.appendChild(el('div', { class: 'panel-dark', style: 'margin-bottom:8px;' }, [
          el('span', { class: 'chapter-period', text: ch.period ? '[' + ch.period + '] ' : '' }),
          el('span', { text: ch.title + ' ' }),
          el('button', {
            class: 'btn btn-small btn-danger', text: '刪除',
            onclick: function () { wiz.chapters.splice(idx, 1); renderList(); }
          })
        ]));
      });
    }
    renderList();

    body.appendChild(el('hr', { style: 'border-color:#3b4468; margin:12px 0;' }));
    body.appendChild(chapterForm(null, '＋ 加入章節', function (ch) {
      wiz.chapters.push(ch);
      renderList();
      renderWizard(); // 清空表單
    }));
  }

  function renderWizConfirm(body) {
    body.appendChild(el('h2', { class: 'title-gold', text: '準備好開始冒險了嗎？' }));
    var canvas = el('canvas', { width: '128', height: '128' });
    var frame = el('div', { class: 'avatar-preview-box', style: 'display:inline-block;' }, [canvas]);
    body.appendChild(el('div', { class: 'text-center' }, [frame]));
    AV.render(canvas, wiz.avatar, 8);

    var statsText = DATA.STATS.map(function (s) {
      return s.name + ' ' + (ALLOC_BASE + wiz.alloc[s.key]);
    }).join('｜');

    body.appendChild(el('div', { class: 'panel-dark', style: 'margin-top:12px;' }, [
      el('div', { text: '名字：' + (wiz.name.trim() || 'Alice') + '「' + (wiz.title.trim() || '人生冒險者') + '」' }),
      el('div', { text: '屬性：' + statsText }),
      el('div', { text: '人生章節：' + wiz.chapters.length + ' 段' })
    ]));
  }

  function wizardNext() {
    if (wiz.step === 0 && wiz.name.trim() === '') {
      toast('⚠️ 先取個名字吧！');
      return;
    }
    if (wiz.step < WIZ_STEPS.length - 1) {
      wiz.step += 1;
      renderWizard();
      return;
    }
    finishWizard();
  }

  function finishWizard() {
    var stats = {};
    DATA.STATS.forEach(function (s) { stats[s.key] = ALLOC_BASE + wiz.alloc[s.key]; });
    state = L.newState({
      name: wiz.name.trim() || 'Alice',
      title: wiz.title.trim() || '人生冒險者',
      avatar: wiz.avatar,
      stats: stats,
      date: todayStr()
    });
    wiz.chapters.forEach(function (ch) { L.addChapter(state, ch); });
    var unlocked = L.checkAchievements(state, DATA.ACHIEVEMENTS);
    logEntry('角色誕生！冒險開始。');
    saveNow();
    enterMain();
    announceResults(null, unlocked);
    toast('🗺️ 歡迎來到你的人生冒險！');
  }

  /* ===== 主畫面 ===== */

  var TABS = [
    { id: 'status',  name: '📊 狀態' },
    { id: 'story',   name: '📖 歷程' },
    { id: 'actions', name: '⚡ 行動' },
    { id: 'skills',  name: '🏷️ 技能' },
    { id: 'ach',     name: '🏆 成就' },
    { id: 'settings', name: '⚙️ 設定' }
  ];

  function enterMain() {
    L.ensureDay(state, todayStr());
    saveNow();
    show('screen-main');
    renderTabs();
    renderAll();
  }

  function renderAll() {
    renderHud();
    renderPanel();
  }

  function renderHud() {
    AV.render($('#hud-avatar'), state.avatar, 6);
    $('#hud-name').textContent = state.name;
    $('#hud-title-badge').textContent = state.title;
    $('#hud-level').textContent = 'Lv ' + state.level + '・' + L.levelTitle(state.level, DATA.LEVEL_TITLES);
    $('#hud-ap').textContent = '⚡ 行動點 ' + state.day.apLeft + '/' + DATA.AP_PER_DAY;
    $('#hud-streak').textContent = '🔥 連續 ' + state.streak + ' 天';
    var need = L.xpToNext(state.level);
    $('#hud-xp-fill').style.width = Math.min(100, (state.xp / need) * 100) + '%';
    $('#hud-xp-label').textContent = 'XP ' + state.xp + ' / ' + need;
  }

  function renderTabs() {
    var nav = $('#tabs');
    nav.innerHTML = '';
    TABS.forEach(function (t) {
      nav.appendChild(el('button', {
        class: 'btn tab-btn' + (currentTab === t.id ? ' active' : ''),
        text: t.name,
        onclick: function () { currentTab = t.id; renderTabs(); renderPanel(); }
      }));
    });
  }

  function renderPanel() {
    var panel = $('#tab-panel');
    panel.innerHTML = '';
    ({
      status: renderStatusTab,
      story: renderStoryTab,
      actions: renderActionsTab,
      skills: renderSkillsTab,
      ach: renderAchTab,
      settings: renderSettingsTab
    })[currentTab](panel);
  }

  /* --- 狀態 --- */

  function renderStatusTab(panel) {
    var layout = el('div', { class: 'status-layout' });

    var avatarCol = el('div', { class: 'status-avatar-col' });
    var big = el('canvas', { width: '160', height: '160' });
    avatarCol.appendChild(el('div', { class: 'avatar-preview-box' }, [big]));
    avatarCol.appendChild(el('div', { class: 'text-muted', style: 'margin-top:8px;', text: '冒險開始日 ' + state.createdAt }));
    layout.appendChild(avatarCol);

    var statsCol = el('div', { class: 'status-stats-col' });
    DATA.STATS.forEach(function (s) {
      var v = state.stats[s.key];
      var fill = el('div', { class: 'bar-fill' });
      fill.style.width = v + '%';
      fill.style.background = s.color;
      statsCol.appendChild(el('div', { class: 'stat-row' }, [
        el('div', { class: 'stat-head' }, [
          el('span', { text: s.icon + ' ' + s.name }),
          el('span', { text: v + ' / ' + DATA.STAT_MAX })
        ]),
        el('div', { class: 'bar' }, [fill])
      ]));
    });

    var radar = el('canvas', { width: '220', height: '220', style: 'display:block; margin: 12px auto 0;' });
    statsCol.appendChild(radar);

    layout.appendChild(statsCol);
    panel.appendChild(layout);

    AV.render(big, state.avatar, 10);
    drawRadar(radar);
  }

  function drawRadar(canvas) {
    var ctx = canvas.getContext('2d');
    var cx = canvas.width / 2;
    var cy = canvas.height / 2;
    var R = Math.min(cx, cy) - 28;
    var n = DATA.STATS.length;

    function point(i, ratio) {
      var ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 網格
    [0.33, 0.66, 1].forEach(function (ring) {
      ctx.beginPath();
      for (var i = 0; i <= n; i++) {
        var p = point(i % n, ring);
        i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
      }
      ctx.strokeStyle = '#3b4468';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // 軸線與標籤
    ctx.font = '12px "Cubic 11", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var edge = point(i, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(edge[0], edge[1]);
      ctx.strokeStyle = '#3b4468';
      ctx.stroke();
      var lp = point(i, 1.18);
      ctx.fillStyle = '#94b0c2';
      ctx.fillText(DATA.STATS[i].name, lp[0], lp[1]);
    }

    // 數值多邊形
    ctx.beginPath();
    for (var j = 0; j <= n; j++) {
      var idx = j % n;
      var ratio = state.stats[DATA.STATS[idx].key] / DATA.STAT_MAX;
      var p2 = point(idx, Math.max(0.04, ratio));
      j === 0 ? ctx.moveTo(p2[0], p2[1]) : ctx.lineTo(p2[0], p2[1]);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 205, 117, 0.35)';
    ctx.fill();
    ctx.strokeStyle = '#ffcd75';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /* --- 歷程 --- */

  function renderStoryTab(panel) {
    panel.appendChild(el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;' }, [
      el('h2', { class: 'title-gold', text: '人生歷程' }),
      el('button', { class: 'btn btn-gold btn-small', text: '＋ 新增章節', onclick: function () { openChapterModal(null); } })
    ]));

    if (state.chapters.length === 0) {
      panel.appendChild(el('p', { class: 'text-muted', text: '還沒有記錄任何章節。點「新增章節」把過去的重要時期寫成已完成任務吧！' }));
      return;
    }

    var timeline = el('div', { class: 'timeline' });
    state.chapters.forEach(function (ch) {
      var card = el('div', { class: 'chapter-card panel-dark' });
      card.appendChild(el('div', { class: 'chapter-period', text: ch.period || '——' }));
      var titleRow = el('div', { class: 'chapter-title' });
      titleRow.appendChild(el('span', { text: ch.title }));
      titleRow.appendChild(el('span', { class: 'chapter-quest-tag', text: '任務完成 ✔' }));
      card.appendChild(titleRow);
      if (ch.desc) card.appendChild(el('div', { class: 'chapter-desc', text: ch.desc }));
      if (ch.skills.length > 0) {
        var badges = el('div', { class: 'badges', style: 'margin-top:8px;' });
        ch.skills.forEach(function (s) {
          badges.appendChild(el('span', { class: 'badge', style: 'font-size:0.8rem; padding:2px 8px;', text: s }));
        });
        card.appendChild(badges);
      }
      card.appendChild(el('div', { class: 'chapter-actions' }, [
        el('button', { class: 'btn btn-small', text: '編輯', onclick: function () { openChapterModal(ch); } }),
        el('button', {
          class: 'btn btn-small btn-danger', text: '刪除',
          onclick: function () {
            openConfirmModal('刪除章節「' + ch.title + '」？', function () {
              state.chapters = state.chapters.filter(function (c) { return c.id !== ch.id; });
              saveNow();
              renderAll();
            });
          }
        })
      ]));
      timeline.appendChild(card);
    });
    panel.appendChild(timeline);
  }

  function openChapterModal(existing) {
    var heading = el('h3', { text: existing ? '編輯章節' : '新增人生章節' });
    var form = chapterForm(existing, existing ? '儲存' : '＋ 加入（+' + DATA.CHAPTER_XP + ' XP）', function (ch) {
      if (existing) {
        var target = state.chapters.filter(function (c) { return c.id === existing.id; })[0];
        target.period = ch.period;
        target.title = ch.title;
        target.desc = ch.desc;
        target.skills = ch.skills;
      } else {
        var result = L.addChapter(state, ch);
        logEntry('記錄了人生章節「' + ch.title + '」 +' + DATA.CHAPTER_XP + ' XP');
        var unlocked = L.checkAchievements(state, DATA.ACHIEVEMENTS);
        announceResults(result, unlocked);
      }
      saveNow();
      closeModal();
      renderAll();
    });
    openModal([heading, form, el('div', { class: 'modal-actions' }, [
      el('button', { class: 'btn', text: '取消', onclick: closeModal })
    ])]);
  }

  function openConfirmModal(text, onYes) {
    openModal([
      el('h3', { text: '確認' }),
      el('p', { text: text }),
      el('div', { class: 'modal-actions' }, [
        el('button', { class: 'btn', text: '取消', onclick: closeModal }),
        el('button', { class: 'btn btn-danger', text: '確定', onclick: function () { closeModal(); onYes(); } })
      ])
    ]);
  }

  /* --- 行動 --- */

  function allActions() {
    return DATA.DEFAULT_ACTIONS.concat(state.customActions);
  }

  function renderActionsTab(panel) {
    var apLeft = state.day.apLeft;
    panel.appendChild(el('div', { class: 'ap-display' }, [
      el('span', { text: '今日行動點：' }),
      el('span', { class: 'title-gold', text: '⚡'.repeat(apLeft) + '·'.repeat(Math.max(0, DATA.AP_PER_DAY - apLeft)) + ' ' + apLeft + '/' + DATA.AP_PER_DAY })
    ]));
    if (apLeft === 0) {
      panel.appendChild(el('p', { class: 'text-muted', style: 'margin-bottom:10px;', text: '今天的行動點用完了！好好休息，明天會自動補滿。' }));
    }

    var grid = el('div', { class: 'actions-grid' });
    allActions().forEach(function (action) {
      var btn = el('button', {
        class: 'action-card',
        onclick: function () { doAction(action); }
      }, [
        el('span', { class: 'action-emoji', text: action.emoji }),
        el('span', { text: action.name }),
        el('span', { class: 'action-gain', text: gainsText(action.gains) + ' ・XP+' + action.xp })
      ]);
      if (apLeft === 0) btn.disabled = true;
      grid.appendChild(btn);
    });
    panel.appendChild(grid);

    panel.appendChild(el('div', { style: 'margin-top:12px;' }, [
      el('button', { class: 'btn btn-small', text: '＋ 自訂行動', onclick: openCustomActionModal })
    ]));

    panel.appendChild(el('h3', { class: 'title-gold', style: 'margin:18px 0 8px;', text: '冒險紀錄' }));
    var log = el('ul', { class: 'log-list' });
    if (state.log.length === 0) {
      log.appendChild(el('li', { text: '（還沒有紀錄）' }));
    }
    state.log.forEach(function (entry) {
      log.appendChild(el('li', { text: '[' + entry.date + '] ' + entry.text }));
    });
    panel.appendChild(log);
  }

  function doAction(action) {
    var result = L.performAction(state, action, todayStr());
    if (!result) {
      toast('⚡ 行動點不夠了，明天再來！');
      renderAll();
      return;
    }
    logEntry(action.emoji + ' ' + action.name + '：' + gainsText(result.applied) + '，XP+' + result.xp);
    var unlocked = L.checkAchievements(state, DATA.ACHIEVEMENTS);
    saveNow();
    renderAll();
    toast(action.emoji + ' ' + action.name + '！' + gainsText(result.applied) + '  XP+' + result.xp);
    announceResults(result, unlocked);

    var event = L.rollEvent(Math.random, DATA.EVENTS, DATA.EVENT_CHANCE);
    if (event) openEventModal(event);
  }

  function openEventModal(event) {
    var choiceButtons = event.choices.map(function (choice) {
      return el('button', {
        class: 'btn',
        text: '▶ ' + choice.label,
        onclick: function () { resolveEvent(event, choice); }
      });
    });
    openModal([
      el('h3', { text: '❗ 突發事件' }),
      el('p', { class: 'event-text', text: event.text }),
      el('div', { class: 'event-choices' }, choiceButtons)
    ], { locked: true });
  }

  function resolveEvent(event, choice) {
    var result = L.resolveEventChoice(state, choice);
    logEntry('❗ ' + event.text + '→' + choice.label + '（' + gainsText(result.applied) + '，XP+' + result.xp + '）');
    var unlocked = L.checkAchievements(state, DATA.ACHIEVEMENTS);
    saveNow();
    openModal([
      el('h3', { text: '❗ 突發事件' }),
      el('p', { class: 'event-text', text: choice.flavor }),
      el('p', { class: 'title-gold', text: gainsText(result.applied) + '  XP+' + result.xp }),
      el('div', { class: 'modal-actions' }, [
        el('button', { class: 'btn btn-gold', text: '繼續', onclick: function () { closeModal(); renderAll(); } })
      ])
    ], { locked: true });
    announceResults(result, unlocked);
  }

  function openCustomActionModal() {
    var name = el('input', { type: 'text', placeholder: '例如：練吉他', maxlength: '10' });
    var emoji = el('input', { type: 'text', placeholder: '🎸', maxlength: '4' });

    var selects = [];
    function statSelect(labelText) {
      var sel = document.createElement('select');
      sel.style.cssText = 'width:100%; background:var(--panel-dark); color:var(--ink); border:3px solid var(--ink); font-family:inherit; font-size:1rem; padding:8px;';
      sel.appendChild(el('option', { value: '', text: '（無）' }));
      DATA.STATS.forEach(function (s) {
        sel.appendChild(el('option', { value: s.key, text: s.icon + ' ' + s.name + ' +2' }));
      });
      selects.push(sel);
      return el('label', { class: 'field' }, [el('span', { text: labelText }), sel]);
    }

    openModal([
      el('h3', { text: '自訂行動' }),
      el('label', { class: 'field' }, [el('span', { text: '名稱' }), name]),
      el('label', { class: 'field' }, [el('span', { text: 'Emoji（選填）' }), emoji]),
      statSelect('成長屬性 1'),
      statSelect('成長屬性 2（選填）'),
      el('p', { class: 'text-muted', text: '自訂行動每次 XP+' + DATA.CUSTOM_ACTION_XP }),
      el('div', { class: 'modal-actions' }, [
        el('button', { class: 'btn', text: '取消', onclick: closeModal }),
        el('button', {
          class: 'btn btn-gold', text: '建立',
          onclick: function () {
            if (name.value.trim() === '') { toast('⚠️ 行動要有名稱'); return; }
            var gains = {};
            selects.forEach(function (sel) {
              if (sel.value) gains[sel.value] = (gains[sel.value] || 0) + 2;
            });
            if (Object.keys(gains).length === 0) { toast('⚠️ 至少選一個成長屬性'); return; }
            state.customActions.push({
              id: uid(),
              name: name.value.trim(),
              emoji: emoji.value.trim() || '✨',
              gains: gains,
              xp: DATA.CUSTOM_ACTION_XP,
              custom: true
            });
            saveNow();
            closeModal();
            renderPanel();
            toast('✨ 新行動已加入！');
          }
        })
      ])
    ]);
  }

  /* --- 技能 --- */

  function renderSkillsTab(panel) {
    panel.appendChild(el('h2', { class: 'title-gold', style: 'margin-bottom:12px;', text: '技能徽章' }));
    var skills = L.skillsOf(state);
    if (skills.length === 0) {
      panel.appendChild(el('p', { class: 'text-muted', text: '技能會從人生章節裡累積。到「歷程」新增章節並填上獲得技能吧！' }));
      return;
    }
    var badges = el('div', { class: 'badges' });
    skills.forEach(function (s) {
      badges.appendChild(el('span', { class: 'badge', text: '⬖ ' + s }));
    });
    panel.appendChild(badges);
    panel.appendChild(el('p', { class: 'text-muted', style: 'margin-top:14px;', text: '共 ' + skills.length + ' 個技能，全部來自你走過的路。' }));
  }

  /* --- 成就 --- */

  function renderAchTab(panel) {
    var unlockedCount = state.achievements.length;
    panel.appendChild(el('h2', { class: 'title-gold', style: 'margin-bottom:12px;', text: '成就 ' + unlockedCount + '/' + DATA.ACHIEVEMENTS.length }));
    var grid = el('div', { class: 'ach-grid' });
    DATA.ACHIEVEMENTS.forEach(function (a) {
      var unlocked = state.achievements.indexOf(a.id) !== -1;
      grid.appendChild(el('div', { class: 'ach-card' + (unlocked ? '' : ' locked') }, [
        el('span', { class: 'ach-icon', text: unlocked ? a.icon : '🔒' }),
        el('div', {}, [
          el('div', { class: 'ach-name', text: a.name }),
          el('div', { class: 'ach-desc', text: a.desc })
        ])
      ]));
    });
    panel.appendChild(grid);
  }

  /* --- 設定 --- */

  function renderSettingsTab(panel) {
    // 名字與稱號
    var group1 = el('div', { class: 'settings-group' });
    group1.appendChild(el('h3', { text: '角色' }));
    var name = el('input', { type: 'text', value: state.name, maxlength: '20' });
    var title = el('input', { type: 'text', value: state.title, maxlength: '20' });
    group1.appendChild(el('div', { class: 'settings-row' }, [
      el('label', { class: 'field' }, [el('span', { text: '名字' }), name]),
      el('label', { class: 'field' }, [el('span', { text: '稱號' }), title]),
      el('button', {
        class: 'btn', text: '儲存',
        onclick: function () {
          if (name.value.trim() === '') { toast('⚠️ 名字不能是空的'); return; }
          state.name = name.value.trim();
          state.title = title.value.trim();
          saveNow();
          renderHud();
          toast('✅ 已更新');
        }
      })
    ]));
    group1.appendChild(el('div', { style: 'margin-top:10px;' }, [
      el('button', { class: 'btn', text: '🎨 重新編輯外觀', onclick: openAvatarModal })
    ]));
    panel.appendChild(group1);

    // 存檔
    var group2 = el('div', { class: 'settings-group' });
    group2.appendChild(el('h3', { text: '存檔' }));
    var fileInput = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none;' });
    fileInput.addEventListener('change', function () {
      var file = fileInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          state = ST.parseImport(String(reader.result));
          saveNow();
          enterMain();
          toast('📂 匯入成功，歡迎回來！');
        } catch (e) {
          toast('⚠️ 匯入失敗：' + e.message);
        }
        fileInput.value = '';
      };
      reader.readAsText(file);
    });
    group2.appendChild(el('div', { class: 'settings-row' }, [
      el('button', {
        class: 'btn', text: '⬇ 匯出存檔 JSON',
        onclick: function () {
          var blob = new Blob([ST.serialize(state)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'me-a-game-save.json';
          a.click();
          URL.revokeObjectURL(a.href);
        }
      }),
      el('button', { class: 'btn', text: '⬆ 匯入存檔 JSON', onclick: function () { fileInput.click(); } }),
      fileInput
    ]));
    panel.appendChild(group2);

    // 危險區
    var group3 = el('div', { class: 'settings-group' });
    group3.appendChild(el('h3', { text: '危險區' }));
    group3.appendChild(el('button', {
      class: 'btn btn-danger', text: '🗑 重置存檔（不可復原）',
      onclick: function () {
        openConfirmModal('確定要刪除存檔、重新開始人生冒險？這個動作不可復原（建議先匯出備份）。', function () {
          ST.clear();
          state = null;
          currentTab = 'status';
          renderTitle();
        });
      }
    }));
    panel.appendChild(group3);

    panel.appendChild(el('p', { class: 'text-muted', text: 'ME: A GAME v1 — 像素字型：Cubic 11（OFL）' }));
  }

  function openAvatarModal() {
    var temp = {
      skin: state.avatar.skin,
      hair: state.avatar.hair,
      hairColor: state.avatar.hairColor,
      clothes: state.avatar.clothes
    };
    var canvas = el('canvas', { width: '128', height: '128' });
    var editor = el('div', { class: 'avatar-editor' }, [
      el('div', { class: 'avatar-preview-box' }, [canvas]),
      buildAvatarControls(temp, function () { AV.render(canvas, temp, 8); })
    ]);
    openModal([
      el('h3', { text: '重新編輯外觀' }),
      editor,
      el('div', { class: 'modal-actions' }, [
        el('button', { class: 'btn', text: '取消', onclick: closeModal }),
        el('button', {
          class: 'btn btn-gold', text: '儲存',
          onclick: function () {
            state.avatar = temp;
            saveNow();
            closeModal();
            renderAll();
            toast('🎨 新造型完成！');
          }
        })
      ])
    ]);
    AV.render(canvas, temp, 8);
  }

  /* ===== 啟動 ===== */

  function init() {
    state = ST.load();
    renderTitle();

    $('#wizard-back').addEventListener('click', function () {
      if (wiz.step > 0) { wiz.step -= 1; renderWizard(); }
    });
    $('#wizard-next').addEventListener('click', wizardNext);

    // 跨日偵測：每分鐘檢查，日期變了就重置 AP 並重繪
    setInterval(function () {
      if (state && L.ensureDay(state, todayStr())) {
        saveNow();
        if (!$('#screen-main').classList.contains('hidden')) renderAll();
        toast('🌅 新的一天！行動點已補滿。');
      }
    }, 60000);
  }

  init();
})();
