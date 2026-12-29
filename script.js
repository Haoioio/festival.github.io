    (function () {
      'use strict';

      function upgradeEmoji(root) {
        if (!window.twemoji) return;
        window.twemoji.parse(root || document.body, {
          base: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/',
          folder: 'svg',
          ext: '.svg',
          className: 'emoji'
        });
      }

      /* ====================================================================
         01. 节日数据：1900–2099 年任意年份动态换算（完全离线可用）
             LUNAR_INFO 为农历月序与闰月编码，QM_HEX 为每年清明日期（2 bit/年）
         ==================================================================== */
      const MIN_YEAR = 1900, MAX_YEAR = 2099;
      const LUNAR_INFO = [19416,19168,42352,21717,53856,55632,91476,22176,39632,21970,19168,42422,42192,53840,119381,46400,54944,44450,38320,84343,18800,42160,46261,27216,27968,109396,11104,38256,21234,18800,25958,54432,59984,28309,23248,11104,100067,37600,116951,51536,54432,120998,46416,22176,107956,9680,37584,53938,43344,46423,27808,46416,86869,19872,42448,83315,21168,43432,59728,27296,44710,43856,19296,43748,42352,21088,62051,55632,23383,22176,38608,19925,19152,42192,54484,53840,54616,46400,46496,103846,38320,18864,43380,42160,45690,27216,27968,44870,43872,38256,19189,18800,25776,29859,59984,27480,23232,43872,38613,37600,51552,55636,54432,55888,30034,22176,43959,9680,37584,51893,43344,46240,47780,44368,21977,19360,42416,86390,21168,43312,31060,27296,44368,23378,19296,42726,42208,53856,60005,54576,23200,30371,38608,19195,19152,42192,118966,53840,54560,56645,46496,22224,21938,18864,42359,42160,43600,111189,27936,44448,84835,37744,18936,18800,25776,92326,59984,27296,108228,43744,37600,53987,51552,54615,54432,55888,23893,22176,42704,21972,21200,43448,43344,46240,46758,44368,21920,43940,42416,21168,45683,26928,29495,27296,44368,84821,19296,42352,21732,53600,59752,54560,55968,92838,22224,19168,43476,41680,53584,62034];
      const QM_HEX = '5a5a5a5656565656565656555555555555555515151515151515150505050505050505010101010101010100000000000000';

      const FIXED_TEMPLATES = [
        { name: '元旦', date: '01-01', emoji: '🎉', category: '法定假日' },
        { name: '情人节', date: '02-14', emoji: '💝', category: '纪念与假期' },
        { name: '妇女节', date: '03-08', emoji: '🌸', category: '纪念与假期' },
        { name: '植树节', date: '03-12', emoji: '🌳', category: '纪念与假期' },
        { name: '劳动节', date: '05-01', emoji: '🛠️', category: '法定假日' },
        { name: '青年节', date: '05-04', emoji: '⚡', category: '纪念与假期' },
        { name: '儿童节', date: '06-01', emoji: '🎈', category: '纪念与假期' },
        { name: '建党节', date: '07-01', emoji: '🚩', category: '纪念与假期' },
        { name: '暑假', date: '07-05', emoji: '☀️', category: '纪念与假期' },
        { name: '建军节', date: '08-01', emoji: '🎖️', category: '纪念与假期' },
        { name: '教师节', date: '09-10', emoji: '📚', category: '纪念与假期' },
        { name: '国庆节', date: '10-01', emoji: '🇨🇳', category: '法定假日' },
        { name: '万圣节', date: '10-31', emoji: '🎃', category: '纪念与假期' },
        { name: '平安夜', date: '12-24', emoji: '🕯️', category: '纪念与假期' },
        { name: '圣诞节', date: '12-25', emoji: '🎄', category: '纪念与假期' },
        { name: '跨年夜', date: '12-31', emoji: '✨', category: '纪念与假期' }
      ];

      const LUNAR_META = {
        '除夕': '🧨', '春节': '🏮', '元宵节': '🏮', '龙抬头': '🐉',
        '腊八节': '🥣', '端午节': '🎋', '七夕节': '💞', '中元节': '🕯️',
        '中秋节': '🥮', '重阳节': '🍂'
      };

      const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

      function parseDate(str) {
        const parts = str.split('-').map(Number);
        return new Date(parts[0], parts[1] - 1, parts[2]);
      }

      function formatDate(str) {
        const d = parseDate(str);
        return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + WEEKDAYS[d.getDay()];
      }

      function pad2(n) { return n < 10 ? '0' + n : String(n); }
      function fmtSolar(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

      function leapMonth(y) { return LUNAR_INFO[y - MIN_YEAR] & 0xf; }
      function monthDays(y, m) { return (LUNAR_INFO[y - MIN_YEAR] & (0x10000 >> m)) ? 30 : 29; }
      function leapDays(y) { return leapMonth(y) ? ((LUNAR_INFO[y - MIN_YEAR] & 0x10000) ? 30 : 29) : 0; }
      function yearDays(y) {
        let sum = 348;
        for (let m = 1; m <= 12; m++) if (LUNAR_INFO[y - MIN_YEAR] & (0x10000 >> m)) sum++;
        return sum + leapDays(y);
      }

      const NEW_YEAR_CACHE = {};
      function lunarNewYear(y) {
        if (NEW_YEAR_CACHE[y]) return NEW_YEAR_CACHE[y];
        let offset = 31; // 1900-01-31 为农历 1900 年正月初一
        for (let i = MIN_YEAR; i < y; i++) offset += yearDays(i);
        const d = new Date(1900, 0, offset);
        NEW_YEAR_CACHE[y] = d;
        return d;
      }

      function lunarToSolar(y, m, d) {
        let offset = m === 1 && d === 1 ? 0 : d - 1;
        const leap = leapMonth(y);
        for (let i = 1; i < m; i++) {
          offset += monthDays(y, i);
          if (leap === i) offset += leapDays(y);
        }
        const ny = lunarNewYear(y);
        return offset === 0 ? ny : new Date(ny.getFullYear(), ny.getMonth(), ny.getDate() + offset);
      }

      function qingmingDay(y) {
        const byte = parseInt(QM_HEX.substr(((y - MIN_YEAR) >> 2) * 2, 2), 16);
        return 4 + ((byte >> (6 - ((y - MIN_YEAR) & 3) * 2)) & 3);
      }

      function festivalsOfYear(y) {
        const list = [];
        FIXED_TEMPLATES.forEach(function (item) {
          list.push({ name: item.name, date: y + '-' + item.date, emoji: item.emoji, category: item.category });
        });
        list.push({ name: '清明节', date: y + '-04-0' + qingmingDay(y), emoji: '🌿', category: '法定假日' });
        for (const ly of [y - 1, y]) {
          if (ly >= MIN_YEAR && ly <= MAX_YEAR) {
            const s = fmtSolar(lunarToSolar(ly, 12, 8));
            if (s.slice(0, 4) === String(y)) {
              list.push({ name: '腊八节', date: s, emoji: LUNAR_META['腊八节'], category: '传统节日' });
            }
          }
        }
        const ny = lunarNewYear(y);
        list.push({ name: '除夕', date: fmtSolar(new Date(ny.getFullYear(), ny.getMonth(), ny.getDate() - 1)), emoji: LUNAR_META['除夕'], category: '传统节日' });
        list.push({ name: '春节', date: fmtSolar(ny), emoji: LUNAR_META['春节'], category: '传统节日' });
        for (const [name, m, d] of [
          ['元宵节', 1, 15], ['龙抬头', 2, 2], ['端午节', 5, 5],
          ['七夕节', 7, 7], ['中元节', 7, 15], ['中秋节', 8, 15], ['重阳节', 9, 9]
        ]) {
          list.push({ name: name, date: fmtSolar(lunarToSolar(y, m, d)), emoji: LUNAR_META[name], category: '传统节日' });
        }
        return list;
      }

      function buildFestivals() {
        const list = [];
        for (let y = MIN_YEAR; y <= MAX_YEAR; y++) {
          list.push.apply(list, festivalsOfYear(y));
        }
        list.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
        list.forEach(function (item, i) { item.idx = i; });
        return list;
      }

      const allFestivals = buildFestivals();
      const todayNow = new Date();
      let state = {
        year: 'upcoming',
        filter: '全部',
        query: '',
        sort: 'time',
        upcomingEnd: Math.min(MAX_YEAR, todayNow.getFullYear() + 5)
      };

      function diffParts(targetStr, now) {
        const target = parseDate(targetStr);
        const diff = target.getTime() - now.getTime();
        const past = diff <= 0;
        const abs = Math.abs(diff);
        return {
          past: past,
          isToday: diff > 0 && diff < 86400000,
          totalDays: Math.floor(abs / 86400000),
          days: past ? 0 : Math.floor(abs / 86400000),
          hours: past ? 0 : Math.floor(abs / 3600000) % 24,
          minutes: past ? 0 : Math.floor(abs / 60000) % 60,
          seconds: past ? 0 : Math.floor(abs / 1000) % 60
        };
      }

      function pad(n) { return n < 10 ? '0' + n : String(n); }

      function statusBadge(item, p, now) {
        if (p.past) return { text: '已过去', cls: 'past' };
        if (p.isToday) return { text: '就是今天', cls: 'today' };
        if (p.totalDays <= 7) return { text: '即将到来', cls: 'soon' };
        return { text: '等待中', cls: '' };
      }

      function progressBetween(prevDate, targetDate, now) {
        const start = parseDate(prevDate).getTime();
        const end = parseDate(targetDate).getTime();
        if (end <= start) return 100;
        const ratio = (now.getTime() - start) / (end - start);
        return Math.max(0, Math.min(100, Math.round(ratio * 100)));
      }

      /* ====================================================================
         02. 渲染卡片（仅在筛选/排序/增删时重建，倒计时每秒只更新文本）
         ==================================================================== */
      const grid = document.getElementById('festivalGrid');

      function visibleFestivals(now) {
        const q = state.query.trim().toLowerCase();
        const todayStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
        const endYearStr = String(state.upcomingEnd);
        let list = allFestivals.filter(function (item) {
          if (state.year === 'upcoming') {
            if (item.date < todayStr || item.date.slice(0, 4) > endYearStr) return false;
          } else if (item.date.slice(0, 4) !== state.year) {
            return false;
          }
          if (state.filter !== '全部' && item.category !== state.filter) return false;
          if (q && (item.name + ' ' + item.date).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
        if (state.sort === 'name') {
          list.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
        } else {
          list.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
        }
        return list;
      }

      function updateSummary(list, now) {
        const el = document.getElementById('resultSummary');
        const isUpcoming = state.year === 'upcoming';
        const scope = isUpcoming ? '即将到来（已加载至 ' + state.upcomingEnd + ' 年）' : state.year + ' 年';
        if (!list.length) {
          el.textContent = scope + ' · 没有符合条件的节日';
          return;
        }
        const upcoming = list.filter(function (item) { return diffParts(item.date, now).past === false; });
        let tail = '';
        if (upcoming.length) {
          const first = upcoming[0];
          const days = diffParts(first.date, now).totalDays;
          tail = ' · 下一个：<strong>' + escapeHtml(first.name) + '</strong>（' + (days === 0 ? '就是今天' : '还有 ' + days + ' 天') + '）';
        } else {
          tail = ' · 全部已过去';
        }
        el.innerHTML = scope + ' · 共 <strong>' + list.length + '</strong> 个节日' + tail;
      }

      function renderGrid(now) {
        const list = visibleFestivals(now);
        updateSummary(list, now);
        if (!list.length) {
          grid.innerHTML = '<div class="empty-state"><span class="empty-emoji">🔭</span>没有找到符合条件的节日，换个年份或关键词试试吧～</div>';
          return;
        }
        const next = getNextFestival(now);
        const frag = document.createDocumentFragment();

        list.forEach(function (item, index) {
          const p = diffParts(item.date, now);
          const badge = statusBadge(item, p, now);
          const card = document.createElement('article');
          card.className = 'festival-card' + (p.past ? ' is-past' : '') + (next && item.date === next.date && item.name === next.name ? ' is-next' : '');
          card.dataset.date = item.date;
          card.dataset.name = item.name;
          card.dataset.idx = item.idx;
          card.style.animationDelay = Math.min(index * 25, 350) + 'ms';

          card.innerHTML =
            '<div class="festival-inner">' +
              '<div class="festival-top">' +
                '<div class="festival-icon" aria-hidden="true">' + escapeHtml(item.emoji) + '</div>' +
                '<div class="festival-heading">' +
                  '<h3>' + escapeHtml(item.name) + '</h3>' +
                  '<div class="festival-date">' + formatDate(item.date) + '</div>' +
                  '<span class="festival-category">' + escapeHtml(item.category) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="countdown-line">' +
                '<span class="countdown-days" data-role="days">' + p.totalDays + '</span>' +
                '<span class="countdown-days-unit" data-role="unit">' + (p.past ? '天前' : '天') + '</span>' +
                '<span class="countdown-hms" data-role="hms">' + (p.past ? '' : pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds)) + '</span>' +
              '</div>' +
              '<div class="festival-footer">' +
                '<div class="progress-track"><div class="progress-fill" data-role="progress" style="width:0%"></div></div>' +
                '<span class="badge ' + badge.cls + '" data-role="badge">' + badge.text + '</span>' +
              '</div>' +
            '</div>';

          frag.appendChild(card);
        });

        if (state.year === 'upcoming' && state.sort === 'time') {
          const moreWrap = document.createElement('div');
          moreWrap.className = 'load-more-wrap';
          if (state.upcomingEnd < MAX_YEAR) {
            const btn = document.createElement('button');
            btn.className = 'load-more';
            btn.type = 'button';
            btn.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i> 加载更多年份（至 ' + Math.min(MAX_YEAR, state.upcomingEnd + 5) + ' 年）';
            btn.addEventListener('click', function () {
              state.upcomingEnd = Math.min(MAX_YEAR, state.upcomingEnd + 5);
              renderGrid(new Date());
            });
            moreWrap.appendChild(btn);
          } else {
            moreWrap.innerHTML = '<span class="end-note">已展示至 ' + MAX_YEAR + ' 年，可输入任意年份查看历年或指定年份的节日 ✨</span>';
          }
          frag.appendChild(moreWrap);
        }
        grid.innerHTML = '';
        grid.appendChild(frag);
        updateGridTimers(now);
        upgradeEmoji(grid);
      }

      function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (ch) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
      }

      function getNextFestival(now) {
        const todayStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
        let lo = 0, hi = allFestivals.length - 1, ans = -1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (allFestivals[mid].date >= todayStr) { ans = mid; hi = mid - 1; }
          else lo = mid + 1;
        }
        return ans >= 0 ? allFestivals[ans] : null;
      }

      function updateGridTimers(now) {
        const cards = grid.querySelectorAll('.festival-card');
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const p = diffParts(card.dataset.date, now);
          const badge = statusBadge(null, p, now);
          card.querySelector('[data-role="days"]').textContent = p.totalDays;
          card.querySelector('[data-role="unit"]').textContent = p.past ? '天前' : '天';
          card.querySelector('[data-role="hms"]').textContent = p.past ? '' : pad(p.hours) + ':' + pad(p.minutes) + ':' + pad(p.seconds);
          const badgeEl = card.querySelector('[data-role="badge"]');
          badgeEl.textContent = badge.text;
          badgeEl.className = 'badge ' + badge.cls;
          card.classList.toggle('is-past', p.past);
          const idx = Number(card.dataset.idx);
          const prev = idx > 0 ? allFestivals[idx - 1] : null;
          const percent = p.past ? 100 : (prev ? progressBetween(prev.date, card.dataset.date, now) : 0);
          card.querySelector('[data-role="progress"]').style.width = percent + '%';
        }
      }

      /* ====================================================================
         03. Hero 主卡片更新
         ==================================================================== */
      function updateFeature(now) {
        const next = getNextFestival(now);
        if (!next) return;
        const p = diffParts(next.date, now);
        const idx = allFestivals.indexOf(next);
        const prev = idx > 0 ? allFestivals[idx - 1] : null;
        const percent = prev ? progressBetween(prev.date, next.date, now) : 0;
        const badge = statusBadge(next, p, now);

        const emojiEl = document.getElementById('featureEmoji');
        if (emojiEl.dataset.value !== next.emoji) {
          emojiEl.dataset.value = next.emoji;
          emojiEl.textContent = next.emoji;
          upgradeEmoji(emojiEl);
        }
        document.getElementById('featureName').textContent = next.name;
        const badgeEl = document.getElementById('featureBadge');
        badgeEl.textContent = badge.text;
        badgeEl.className = 'badge ' + badge.cls;
        document.getElementById('featureMeta').textContent = formatDate(next.date);
        document.getElementById('fDays').textContent = p.days;
        document.getElementById('fHours').textContent = pad(p.hours);
        document.getElementById('fMinutes').textContent = pad(p.minutes);
        document.getElementById('fSeconds').textContent = pad(p.seconds);
        document.getElementById('featureProgress').style.width = percent + '%';
        document.getElementById('featurePrev').textContent = prev ? '从 ' + prev.name + ' 开始等待' : '等待开始';
        document.getElementById('featurePercent').textContent = '等待进度 ' + percent + '%';
      }

      function renderAll(now) {
        updateFeature(now);
        renderGrid(now);
      }

      /* ====================================================================
         04. 打字机：动态播报下一个节日，并循环展示短句
         ==================================================================== */
      const typingEl = document.getElementById('typingText');
      let typeIndex = 0, charIndex = 0, deleting = false;

      function typeSentences() {
        const next = getNextFestival(new Date());
        const p = next ? diffParts(next.date, new Date()) : null;
        const sentences = [
          next ? '下一个节日：' + next.name + '，还有 ' + p.days + ' 天 ' + pad(p.hours) + ' 时' : '节日倒计时已就绪',
          '时间会悄悄把期待变成惊喜 ✨',
          '1900 – 2099 年节日，历年未来随心查 📅'
        ];
        const text = sentences[typeIndex % sentences.length];
        if (!deleting) {
          charIndex++;
          typingEl.textContent = text.slice(0, charIndex);
          upgradeEmoji(typingEl);
          if (charIndex === text.length) {
            deleting = true;
            setTimeout(typeLoop, 2200);
            return;
          }
        } else {
          charIndex--;
          typingEl.textContent = text.slice(0, charIndex);
          upgradeEmoji(typingEl);
          if (charIndex === 0) { deleting = false; typeIndex++; }
        }
        setTimeout(typeLoop, deleting ? 35 : 95);
      }
      function typeLoop() { typeSentences(); }
      setTimeout(typeLoop, 400);

      /* ====================================================================
         05. 交互绑定：年份切换、分类筛选、搜索、排序、导航、站点计时
         ==================================================================== */
      const yearInput = document.getElementById('yearInput');
      const yearGroup = document.getElementById('yearGroup');
      yearInput.placeholder = String(new Date().getFullYear());

      function renderYearChips() {
        const curYear = new Date().getFullYear();
        const baseYear = state.year === 'upcoming' ? curYear : Number(state.year);
        const years = [];
        if (state.year === 'upcoming') {
          for (let y = curYear; y <= curYear + 2; y++) years.push(y);
        }
        for (let y = baseYear - 2; y <= baseYear + 2; y++) years.push(y);
        const unique = years.filter(function (v, i) {
          return v >= MIN_YEAR && v <= MAX_YEAR && years.indexOf(v) === i;
        }).sort(function (a, b) { return a - b; });
        const chips = ['upcoming'].concat(unique.map(String));
        yearGroup.innerHTML = chips.map(function (v) {
          const label = v === 'upcoming'
            ? '<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> 即将到来'
            : (v === String(curYear) ? '今年 · ' + v : v + ' 年');
          return '<button class="year-chip' + (state.year === v ? ' active' : '') + '" type="button" data-year="' + v + '">' + label + '</button>';
        }).join('');
      }

      function setYear(year) {
        state.year = year;
        yearInput.value = year === 'upcoming' ? '' : year;
        renderYearChips();
        renderGrid(new Date());
      }

      function applyYearInput() {
        const val = parseInt(yearInput.value, 10);
        if (isNaN(val)) { yearInput.value = state.year === 'upcoming' ? '' : state.year; return; }
        setYear(String(Math.max(MIN_YEAR, Math.min(MAX_YEAR, val))));
      }

      yearGroup.addEventListener('click', function (e) {
        const btn = e.target.closest('.year-chip');
        if (btn) setYear(btn.dataset.year);
      });
      yearInput.addEventListener('change', applyYearInput);
      yearInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { applyYearInput(); this.blur(); }
      });
      document.getElementById('prevYear').addEventListener('click', function () {
        const base = state.year === 'upcoming' ? new Date().getFullYear() : Number(state.year);
        setYear(String(Math.max(MIN_YEAR, base - 1)));
      });
      document.getElementById('nextYear').addEventListener('click', function () {
        const base = state.year === 'upcoming' ? new Date().getFullYear() : Number(state.year);
        setYear(String(Math.min(MAX_YEAR, base + 1)));
      });
      document.getElementById('yearJumpBtn').addEventListener('click', function () {
        setYear(String(new Date().getFullYear()));
        yearInput.focus();
        yearInput.select();
      });

      document.getElementById('filterGroup').addEventListener('click', function (e) {
        const btn = e.target.closest('.filter-chip');
        if (!btn) return;
        this.querySelectorAll('.filter-chip').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.filter = btn.dataset.filter;
        renderGrid(new Date());
      });

      document.getElementById('searchInput').addEventListener('input', function (e) {
        state.query = e.target.value;
        renderGrid(new Date());
      });

      document.getElementById('sortSelect').addEventListener('change', function (e) {
        state.sort = e.target.value;
        renderGrid(new Date());
      });

      // 导航滚动高亮（主题切换与返回顶部/底部由 fab-button.js 负责，与原站一致）
      const navLinks = Array.prototype.slice.call(document.querySelectorAll('nav ul li a'));
      const sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
      // 站点运行起始时间，按固定日期累计，不会随页面刷新清零
      const SITE_START = new Date(2025, 1, 1, 0, 0, 0).getTime();

      function onScroll() {
        const pos = window.scrollY + 140;
        let current = 0;
        sections.forEach(function (sec, i) { if (sec && sec.offsetTop <= pos) current = i; });
        navLinks.forEach(function (a, i) {
          a.classList.toggle('active', i === current);
          if (i === current) a.setAttribute('aria-current', 'page');
          else a.removeAttribute('aria-current');
        });
      }
      window.addEventListener('scroll', onScroll, { passive: true });

      // 每秒刷新所有倒计时与站点累计运行时间（id 与原站页脚一致）
      function updateSiteTimer() {
        const uptime = Math.floor(Math.max(0, Date.now() - SITE_START) / 1000);
        document.getElementById('days').textContent = Math.floor(uptime / 86400);
        document.getElementById('hours').textContent = pad(Math.floor(uptime / 3600) % 24);
        document.getElementById('minutes').textContent = pad(Math.floor(uptime / 60) % 60);
        document.getElementById('seconds').textContent = pad(uptime % 60);
      }

      function tick() {
        const now = new Date();
        updateFeature(now);
        updateGridTimers(now);
        updateSiteTimer();
      }

      // 浏览器后台标签页定时器会降频，切回前台时立即校准
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) tick();
      });

      renderYearChips();
      renderAll(new Date());
      updateSiteTimer();
      upgradeEmoji(document.body);
      onScroll();
      setInterval(tick, 1000);
    })();
