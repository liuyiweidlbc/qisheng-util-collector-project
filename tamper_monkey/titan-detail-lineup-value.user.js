// ==UserScript==
// @name         Titan007 阵容身价统计
// @namespace    https://titan007.com/
// @version      1.8.118
// @description  在 detail 阵容页解析并展示两队总身价、首发身价、上场身价（首发+换入替补）、首发平均年龄，并显示主客身价倍数与各线（门将/后卫/中场/前锋）身价；首发/替补标注身价·年龄·身高，点击循环；国家队比赛可再切到俱乐部名；悬停球员卡片在生日右侧显示年龄；「预计阵容」或「首发阵容」旁小图标点击切换显示球员国籍（取自悬停提示），右侧足球图标点击后在有进球球员上方显示进球图标和进球数，主队、客队各自进球前3名沿用现有进球数，按该侧当前首发图上的进球分浅金、浅蓝、浅绿三档并加细头像圈，第1名金色、第2名蓝色、第3名浅绿，并列同色；替补和伤停按全队进球前三档标出；替补和伤停标在姓名后面，两队总进球显示在首发图左上角和右上角，其下浅色小字显示图上阵容总进球，原始首发标「首」，换人开关切到替补上场后标「上」；换人开关默认把已换上的替补放到首发位置，可切回网页原始首发并记住；收起为小方块，Esc 打开/折叠；进球换人图标移到头像旁；点击主教练在新页面打开。右侧快捷栏在「球员身价」上方增加「主教练」（F2，先客后主）。嵌入窗口从主教练标题行开始。首发/上场身价在中场线最上方；主队、客队各线身价细堆叠条分别在首发图左下角、右下角。替补换入箭头右侧用浅色标出被换下球员的号码和名字。对比首发图中间显示两队首发/上场身价、均龄、主教练和比分；拼成相对本场标出是否换帅、是否变阵。对比图上的进球按钮与本页相同：点击显示全部赛事进球，右击只显示相同联赛，前3名同样用浅金、浅蓝、浅绿色圈标出。
// @match        https://live.titan007.com/detail/*
// @match        http://live.titan007.com/detail/*
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @connect      info.titan007.com
// @connect      live.titan007.com
// ==/UserScript==

(function () {
  'use strict';

  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const inFrame = pageWin.top !== pageWin.self;

  const PANEL_ID = 'tm-lineup-value-panel';
  const STYLE_ID = 'tm-lineup-value-style';
  const SCRIPT_VERSION = '1.8.118';
  const METRIC_STORAGE_KEY = 'tm-lv-starter-metric-mode';
  const VALUE_AGE_STORAGE_KEY = 'tm-lv-starter-value-with-age';
  const NAT_STORAGE_KEY = 'tm-lv-show-nat';
  const GOAL_STORAGE_KEY = 'tm-lv-show-goals';
  const GOAL_LEAGUE_KEY = 'tm-lv-goal-league';
  const PITCH_SUBS_KEY = 'tm-lv-pitch-subs';
  const PITCH_VALUE_KEY = 'tm-lv-pitch-value';
  const BALL_ICON = '⚽';
  const PITCH_SUBS_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M8 19V7.2M5.1 10.1L8 6.6l2.9 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>' +
    '<path d="M16 5v11.8M13.1 13.9L16 17.4l2.9-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path>' +
    '</svg>';
  const NAT_ICON_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"></circle>' +
    '<ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="currentColor" stroke-width="1.6"></ellipse>' +
    '<path d="M3.2 12h17.6M5.2 8.2h13.6M5.2 15.8h13.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"></path>' +
    '</svg>';
  const CLUB_CACHE_KEY = 'tm-player-club-cache-v10';
  const FORCE_NATIONAL_KEY = 'tm-lv-force-national';
  const FORCE_NAT_TITLE =
    '自动判断未认出国家队时，把本场标为国家队。之后点到「俱乐部」才会请求球员资料。';
  const CLUB_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const BASE_METRIC_MODES = [
    { key: 'value', label: '身价' },
    { key: 'age', label: '年龄' },
    { key: 'height', label: '身高' },
  ];
  const CLUB_METRIC_MODE = { key: 'club', label: '俱乐部' };
  let lineupObserver = null;
  let observedBox = null;
  let lastHtml = '';
  let lastMetricSig = '';
  let refreshing = false;
  let panelCollapsed = false;
  let refreshTimer = null;
  let metricModeKey = 'value';
  let valueWithAge = false;
  let showNat = false;
  let showGoals = false;
  let goalLeagueOnly = false;
  let showPitchSubs = true;
  let showPitchValue = false;
  let pitchSuppress = 0;
  let goalLoading = false;
  let goalPack = null;
  let goalRankScope = null;
  let goalReq = 0;
  let nationalMatch = null;
  let nationalPromise = null;
  let nationalForced = false;
  const clubState = {};
  let clubQueue = Promise.resolve();
  let coachNewPageBound = false;
  let quickCoachOwned = false;

  function playBlob(playEl) {
    const ul = playEl.querySelector('ul');
    const src = ul || playEl;
    return (src.textContent || '').replace(/\u00a0/g, ' ');
  }

  /** 页面格式：身价：600(万欧元) 或 身价：60(万英磅) */
  function parseValueWan(playEl) {
    const blob = playBlob(playEl);
    let m = blob.match(/身价[：:]\s*(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]);
    m = blob.match(/(\d+(?:\.\d+)?)\([^)]*万/);
    return m ? parseFloat(m[1]) : null;
  }

  function parseValueUnit(playEl) {
    const blob = playBlob(playEl);
    if (blob.indexOf('身价') === -1) return '';
    if (/欧元/.test(blob)) return '万欧元';
    if (/英镑|英磅/.test(blob)) return '万英镑';
    if (/美元|美金/.test(blob)) return '万美元';
    if (/万/.test(blob)) return '万';
    return '';
  }

  function birthdayFromText(text) {
    const m = String(text || '').match(/(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
    if (!m) return null;
    return { y: parseInt(m[1], 10), m: parseInt(m[2], 10), d: parseInt(m[3], 10) };
  }

  function birthdayKey(bday) {
    return bday ? bday.y + '-' + bday.m + '-' + bday.d : '';
  }

  function parseBirthday(playEl) {
    const cached = playEl && playEl.dataset && playEl.dataset.tmBday;
    if (cached) {
      const fromCache = birthdayFromText(cached);
      if (fromCache) return fromCache;
    }
    const m = playBlob(playEl).match(/生日[：:]\s*(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
    if (!m) return null;
    return { y: parseInt(m[1], 10), m: parseInt(m[2], 10), d: parseInt(m[3], 10) };
  }

  function stampBirthday(playEl, sourceEl) {
    if (!playEl) return;
    const blob = playBlob(sourceEl || playEl);
    const m = blob.match(/生日[：:]\s*(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
    const bday = m
      ? { y: parseInt(m[1], 10), m: parseInt(m[2], 10), d: parseInt(m[3], 10) }
      : null;
    const key = birthdayKey(bday);
    if (key) playEl.dataset.tmBday = key;
    else delete playEl.dataset.tmBday;
  }

  function parseHeightCm(playEl) {
    const m = playBlob(playEl).match(/身高[：:]\s*(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  function matchAsOfDate() {
    if (pageWin.matchTime instanceof Date && !isNaN(pageWin.matchTime.getTime())) {
      return pageWin.matchTime;
    }
    if (typeof pageWin.strTime === 'string' && pageWin.strTime) {
      const d = new Date(String(pageWin.strTime).replace(/-/g, '/'));
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  }

  function calcAge(bday, asOf) {
    if (!bday || !asOf) return null;
    let age = asOf.getFullYear() - bday.y;
    const md = asOf.getMonth() + 1;
    const dd = asOf.getDate();
    if (md < bday.m || (md === bday.m && dd < bday.d)) age -= 1;
    return age >= 0 && age < 80 ? age : null;
  }

  function activeMetricModes() {
    return nationalMatch ? BASE_METRIC_MODES.concat([CLUB_METRIC_MODE]) : BASE_METRIC_MODES.slice();
  }

  function loadMetricModeKey() {
    try {
      const saved = localStorage.getItem(METRIC_STORAGE_KEY);
      if (saved === 'value' || saved === 'age' || saved === 'height' || saved === 'club') return saved;
    } catch (e) {}
    return 'value';
  }

  function saveMetricModeKey() {
    try {
      localStorage.setItem(METRIC_STORAGE_KEY, metricModeKey);
    } catch (e) {}
  }

  function currentMetricMode() {
    const modes = activeMetricModes();
    for (let i = 0; i < modes.length; i++) {
      if (modes[i].key === metricModeKey) return modes[i];
    }
    return modes[0];
  }

  function nextMetricMode() {
    const modes = activeMetricModes();
    const cur = currentMetricMode();
    const i = modes.findIndex(function (m) {
      return m.key === cur.key;
    });
    return modes[(i + 1) % modes.length];
  }

  function modeCycleText() {
    return activeMetricModes()
      .map(function (m) {
        return m.label;
      })
      .join(' → ');
  }

  function loadValueWithAge() {
    try {
      return localStorage.getItem(VALUE_AGE_STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function saveValueWithAge() {
    try {
      localStorage.setItem(VALUE_AGE_STORAGE_KEY, valueWithAge ? '1' : '0');
    } catch (e) {}
  }

  function formatAgeText(playEl) {
    const age = calcAge(parseBirthday(playEl), matchAsOfDate());
    return Number.isFinite(age) ? age + '岁' : '-';
  }

  function findBirthdayLi(playEl) {
    const ul = playEl && playEl.querySelector('ul');
    if (!ul) return null;
    const lis = ul.querySelectorAll('li');
    for (let i = 0; i < lis.length; i++) {
      if (/生日[：:]/.test((lis[i].textContent || '').replace(/\u00a0/g, ' '))) {
        return lis[i];
      }
    }
    return null;
  }

  function annotateHoverAge(playEl) {
    const li = findBirthdayLi(playEl);
    if (!li) return;
    const age = calcAge(parseBirthday(playEl), matchAsOfDate());
    if (!Number.isFinite(age)) return;
    const text = '（' + age + '岁）';
    li.classList.add('tm-lv-bday');
    let span = li.querySelector('.tm-lv-hover-age');
    if (!span) {
      span = document.createElement('span');
      span.className = 'tm-lv-hover-age';
      li.appendChild(span);
    }
    if (span.textContent !== text) span.textContent = text;
  }

  function widenHoverCard(playEl) {
    const ul = playEl && playEl.querySelector('ul');
    if (!ul) return;
    ul.style.setProperty('width', '250px', 'important');
    ul.style.setProperty('min-width', '250px', 'important');
    const lis = ul.children;
    for (let i = 0; i < lis.length; i++) {
      const li = lis[i];
      if (!li || li.tagName !== 'LI') continue;
      if (li.classList && li.classList.contains('icon')) continue;
      li.style.setProperty('width', '160px', 'important');
      li.style.setProperty('max-width', 'none', 'important');
      li.style.setProperty('overflow', 'visible', 'important');
      li.style.setProperty('text-overflow', 'clip', 'important');
    }
  }

  function annotateAllHoverAges(box) {
    if (!box) return;
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      box.querySelectorAll('.play').forEach(function (playEl) {
        widenHoverCard(playEl);
        annotateHoverAge(playEl);
      });
    } finally {
      refreshing = prevRefreshing;
    }
  }

  function loadShowNat() {
    try {
      return localStorage.getItem(NAT_STORAGE_KEY) === '1';
    } catch (e) {}
    return false;
  }

  function saveShowNat() {
    try {
      localStorage.setItem(NAT_STORAGE_KEY, showNat ? '1' : '0');
    } catch (e) {}
  }

  function parseNationality(playEl) {
    const ul = playEl && playEl.querySelector('ul');
    if (!ul) return '';
    const lis = ul.querySelectorAll('li');
    for (let i = 0; i < lis.length; i++) {
      const text = (lis[i].textContent || '').replace(/\u00a0/g, ' ').trim();
      const m = text.match(/国籍[：:]\s*(.+)/);
      if (m && m[1]) return m[1].trim();
    }
    return '';
  }

  function lineupTitleEl() {
    const box = document.getElementById('matchBox2');
    const parent = box && box.parentElement;
    if (parent) {
      const titles = parent.querySelectorAll(':scope > .title');
      for (let i = 0; i < titles.length; i++) {
        const text = titles[i].textContent || '';
        if (text.indexOf('预计阵容') !== -1 || text.indexOf('首发阵容') !== -1) return titles[i];
      }
    }
    const all = document.querySelectorAll('.title');
    for (let i = 0; i < all.length; i++) {
      const text = all[i].textContent || '';
      if (text.indexOf('预计阵容') !== -1 || text.indexOf('首发阵容') !== -1) return all[i];
    }
    return null;
  }

  /** 无首发时站点常把整块阵容 content 设为 display:none，按钮会一起藏住。 */
  function ensureLineupChromeVisible() {
    const box = document.getElementById('matchBox2');
    if (!box) return;
    let el = box.parentElement;
    while (el && el !== document.body) {
      if (getComputedStyle(el).display === 'none') {
        el.style.setProperty('display', 'block', 'important');
        el.dataset.tmLvForcedShow = '1';
      }
      el = el.parentElement;
    }
  }

  function syncNatToggle() {
    const btn = document.querySelector('.tm-lv-nat-btn');
    if (!btn) return;
    btn.classList.toggle('tm-lv-nat-on', showNat);
    btn.title = showNat ? '点击隐藏国籍' : '点击显示国籍';
    btn.setAttribute('aria-pressed', showNat ? 'true' : 'false');
  }

  function toggleShowNat(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    showNat = !showNat;
    saveShowNat();
    syncNatToggle();
    renderNationality(document.getElementById('matchBox2'));
  }

  function ensureNatToggle() {
    ensureLineupChromeVisible();
    const title = lineupTitleEl();
    if (!title) return;
    if (getComputedStyle(title).position === 'static') title.style.position = 'relative';
    let btn = title.querySelector('.tm-lv-nat-btn');
    if (!btn) {
      btn = document.createElement('span');
      btn.className = 'tm-lv-nat-btn';
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.setAttribute('aria-label', '显示国籍');
      btn.innerHTML = NAT_ICON_SVG;
      title.appendChild(btn);
      btn.addEventListener('click', toggleShowNat);
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        toggleShowNat(e);
      });
    }
    syncNatToggle();
  }

  function renderNationality(box) {
    if (!box) return;
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      box.querySelectorAll('.play').forEach(function (playEl) {
        let el = playEl.querySelector('.tm-lv-nat');
        if (!showNat) {
          if (el) el.remove();
          return;
        }
        const nat = parseNationality(playEl);
        if (!nat) {
          if (el) el.remove();
          return;
        }
        if (!el) {
          el = document.createElement('b');
          el.className = 'tm-lv-nat';
          const metric = playEl.querySelector('.tm-lv-metric');
          const nameEl = playEl.querySelector('.name');
          const anchor = metric || nameEl;
          if (anchor) anchor.insertAdjacentElement('afterend', el);
          else playEl.appendChild(el);
        }
        if (el.textContent !== nat) el.textContent = nat;
        el.title = nat;
      });
    } finally {
      refreshing = prevRefreshing;
    }
  }

  function loadShowGoals() {
    try {
      return localStorage.getItem(GOAL_STORAGE_KEY) === '1';
    } catch (e) {}
    return false;
  }

  function loadGoalLeagueOnly() {
    try {
      return localStorage.getItem(GOAL_LEAGUE_KEY) === '1';
    } catch (e) {}
    return false;
  }

  function saveShowGoals() {
    try {
      localStorage.setItem(GOAL_STORAGE_KEY, showGoals ? '1' : '0');
      localStorage.setItem(GOAL_LEAGUE_KEY, showGoals && goalLeagueOnly ? '1' : '0');
    } catch (e) {}
  }

  function gmGetText(url) {
    return new Promise(function (resolve, reject) {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('需要允许 GM_xmlhttpRequest 才能读取球员进球'));
        return;
      }
      GM_xmlhttpRequest({
        method: 'GET',
        url: url,
        timeout: 15000,
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
        onload: function (res) {
          if (res.status >= 200 && res.status < 300) resolve(res.responseText || '');
          else reject(new Error('读取失败 HTTP ' + res.status));
        },
        onerror: function () {
          reject(new Error('读取球员数据失败'));
        },
        ontimeout: function () {
          reject(new Error('读取球员数据超时'));
        },
      });
    });
  }

  function seasonFromTitle() {
    const m = String(document.title || '').match(/(\d{4}(?:-\d{4})?)\s*赛季/);
    return m ? m[1] : '';
  }

  function matchLeagueName() {
    const a = document.querySelector('a.LName');
    return a ? String(a.textContent || '').replace(/\s+/g, '') : '';
  }

  function matchSclassId() {
    const a = document.querySelector('a.LName');
    const href = (a && a.getAttribute('href')) || '';
    let m = href.match(/[?&]sclassid=(\d+)/i);
    if (!m) m = href.match(/\/(?:SubLeague|subleague|League|CupMatch|cupmatch)\/(\d+)\.html/i);
    return m ? m[1] : '';
  }

  function goalCacheKey(ids, season, sclassId, leagueName) {
    return [ids.home || '', ids.away || '', season || '', sclassId || '', leagueName || '', 'both'].join('|');
  }

  function readGoalTable(table) {
    const byId = {};
    const players = [];
    let total = 0;
    const empty = { byId: byId, total: 0, players: players };
    if (!table) return empty;
    const rows = table.querySelectorAll('tr');
    let header = null;
    for (let r = 0; r < rows.length; r++) {
      const text = String(rows[r].textContent || '').replace(/\s+/g, '');
      if (text.indexOf('总进球') !== -1 && text.indexOf('球员') !== -1) {
        header = rows[r];
        break;
      }
    }
    if (!header) return empty;
    const heads = header.cells || header.children;
    let goalIdx = -1;
    let nameIdx = -1;
    for (let i = 0; i < heads.length; i++) {
      const text = String(heads[i].textContent || '').replace(/\s+/g, '');
      if (nameIdx < 0 && text.indexOf('球员') !== -1) nameIdx = i;
      if (goalIdx < 0 && text.indexOf('总进球') !== -1) goalIdx = i;
    }
    if (goalIdx < 0 || nameIdx < 0) return empty;
    const headerIndex = Array.prototype.indexOf.call(rows, header);
    for (let r = headerIndex + 1; r < rows.length; r++) {
      const cells = rows[r].cells || rows[r].children;
      if (!cells || cells.length <= goalIdx || cells.length <= nameIdx) continue;
      const link = cells[nameIdx].querySelector && cells[nameIdx].querySelector('a');
      const href = (link && link.getAttribute('href')) || '';
      const idm = href.match(/playerid=(\d+)/i) || href.match(/\/player\/\d+\/(\d+)\.html/i);
      const goals = parseInt(String(cells[goalIdx].textContent || '').replace(/\s+/g, ''), 10);
      if (!idm || !isFinite(goals) || goals <= 0) continue;
      let name = link ? String(link.textContent || '') : '';
      if (!name) name = String(cells[nameIdx].textContent || '');
      name = name.replace(/\s+/g, ' ').trim();
      byId[idm[1]] = goals;
      players.push({ id: idm[1], name: name, goals: goals });
      total += goals;
    }
    return { byId: byId, total: total, players: players };
  }

  function mergeGoalPlayers(into, part) {
    const index = {};
    into.forEach(function (p, i) {
      index[p.id] = i;
    });
    (part.players || []).forEach(function (p) {
      const at = index[p.id];
      if (at == null) {
        index[p.id] = into.length;
        into.push({ id: p.id, name: p.name || '', goals: p.goals });
        return;
      }
      into[at].goals += p.goals;
      if (!into[at].name && p.name) into[at].name = p.name;
    });
  }

  function addGoalMap(target, part) {
    Object.keys((part && part.byId) || {}).forEach(function (id) {
      target[id] = (target[id] || 0) + part.byId[id];
    });
  }

  function sameLeagueTable(doc) {
    const menu = doc.querySelector('#menuContent [id^="menu_"]');
    const idm = menu && String(menu.id || '').match(/menu_(\d+)/);
    const name = menu ? String(menu.textContent || '').replace(/\s+/g, '') : '';
    return {
      table: idm ? doc.getElementById('tb_' + idm[1]) : null,
      name: name,
    };
  }

  function parseGoalTable(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const byId = {};
    const players = [];
    let total = 0;
    doc.querySelectorAll('table[id^="tb_"]').forEach(function (table) {
      const part = readGoalTable(table);
      addGoalMap(byId, part);
      mergeGoalPlayers(players, part);
      total += part.total;
    });
    const league = sameLeagueTable(doc);
    const leagueParsed = readGoalTable(league.table);
    return {
      byId: byId,
      total: total,
      players: players,
      leagueById: leagueParsed.byId,
      leagueTotal: leagueParsed.total,
      leaguePlayers: leagueParsed.players,
      leagueName: league.name || '',
    };
  }

  function resolveGoalSeason(teamId) {
    const fromTitle = seasonFromTitle();
    if (fromTitle) return Promise.resolve(fromTitle);
    return gmGetText('https://info.titan007.com/cn/team/PlayerData/' + teamId + '.html').then(function (html) {
      const m = String(html || '').match(/currMatchSeason\s*=\s*['"]([^'"]+)['"]/);
      if (!m) throw new Error('未能识别当前赛季');
      return m[1];
    });
  }

  function loadSideGoals(teamId, season) {
    const url =
      'https://info.titan007.com/cn/team/PlayerDataAjax.aspx?SclassID=0&matchSeason=' +
      encodeURIComponent(season) +
      '&teamID=' +
      teamId +
      '&_=' +
      Date.now();
    return gmGetText(url).then(function (html) {
      if (!/menuContent|id=["']tb_/.test(html)) throw new Error('球员进球数据为空');
      return parseGoalTable(html);
    });
  }

  function ensureGoalData() {
    const ids = matchTeamIds();
    if (!ids.home || !ids.away) return Promise.reject(new Error('未能识别两队，无法读取进球'));
    const sclassId = matchSclassId();
    const leagueName = matchLeagueName();
    return resolveGoalSeason(ids.home).then(function (season) {
      const key = goalCacheKey(ids, season, sclassId, leagueName);
      if (goalPack && goalPack.key === key && goalPack.leagueById && goalPack.homePlayers && goalPack.awayPlayers)
        return goalPack;
      return Promise.all([
        loadSideGoals(ids.home, season),
        loadSideGoals(ids.away, season),
      ]).then(function (pair) {
        const byId = {};
        const leagueById = {};
        addGoalMap(byId, pair[0]);
        addGoalMap(byId, pair[1]);
        addGoalMap(leagueById, { byId: pair[0].leagueById });
        addGoalMap(leagueById, { byId: pair[1].leagueById });
        goalPack = {
          key: key,
          leagueName: pair[0].leagueName || pair[1].leagueName || leagueName || '',
          homeLeagueName: pair[0].leagueName || leagueName || '',
          awayLeagueName: pair[1].leagueName || leagueName || '',
          homeTotal: pair[0].total,
          awayTotal: pair[1].total,
          homeLeague: pair[0].leagueTotal,
          awayLeague: pair[1].leagueTotal,
          byId: byId,
          leagueById: leagueById,
          homePlayers: pair[0].players || [],
          awayPlayers: pair[1].players || [],
          homeLeaguePlayers: pair[0].leaguePlayers || [],
          awayLeaguePlayers: pair[1].leaguePlayers || [],
        };
        return goalPack;
      });
    });
  }

  function syncGoalToggle() {
    const buttons = document.querySelectorAll('.tm-lv-goal-btn');
    if (!buttons.length) return;
    buttons.forEach(function (btn) {
      btn.classList.toggle('tm-lv-goal-on', showGoals && !goalLeagueOnly);
      btn.classList.toggle('tm-lv-goal-league', showGoals && goalLeagueOnly);
      btn.classList.toggle('tm-lv-goal-loading', goalLoading);
      const inCmp = btn.classList.contains('tm-lv-cmp-goal');
      let title = inCmp
        ? '点击在对比首发图显示全部赛事进球，右击只显示相同联赛'
        : '点击显示全部赛事进球，右击只显示本场相同联赛';
      if (!inCmp && !hasPageLineup()) title = '本场暂无首发。点击选主队、客队近场比赛，拼成首发图显示在本页';
      else if (goalLoading) title = '正在读取进球';
      else if (showGoals && goalLeagueOnly) title = '当前只显示相同联赛进球，右击隐藏；点击改为全部赛事';
      else if (showGoals) title = '当前显示全部赛事进球，点击隐藏；右击改为相同联赛';
      btn.title = title;
      btn.setAttribute('aria-pressed', showGoals ? 'true' : 'false');
    });
  }

  /** 当前首发图上这一侧球员的进球合计。换人开关打开时图上已是替补上场后的阵容。 */
  function pitchXiGoalTotal(box, side, goalMap) {
    const root = box.querySelector('.plays .' + (side === 'home' ? 'home' : 'guest'));
    if (!root) return 0;
    const seen = {};
    let total = 0;
    root.querySelectorAll('.play').forEach(function (playEl) {
      const id = playerId(playEl);
      if (!id || seen[id]) return;
      seen[id] = 1;
      const goals = goalMap[String(id)];
      if (goals > 0) total += goals;
    });
    return total;
  }

  /** 按进球数取前 N 档。同一进球数同一名次，不把后面的人挤掉。 */
  function denseGoalRanks(entries, limit) {
    const tiers = [];
    (entries || []).forEach(function (entry) {
      const goals = entry && entry.goals;
      if (goals > 0 && tiers.indexOf(goals) < 0) tiers.push(goals);
    });
    tiers.sort(function (a, b) {
      return b - a;
    });
    const rankOf = {};
    tiers.slice(0, limit || 3).forEach(function (goals, i) {
      rankOf[goals] = i + 1;
    });
    const byId = {};
    (entries || []).forEach(function (entry) {
      if (!entry || !entry.id || !rankOf[entry.goals]) return;
      byId[String(entry.id)] = rankOf[entry.goals];
    });
    return byId;
  }

  function topScorers(players, limit) {
    const ranks = denseGoalRanks(players, limit);
    return (players || [])
      .filter(function (p) {
        return p && p.id && ranks[String(p.id)];
      })
      .map(function (p) {
        return {
          id: String(p.id),
          name: p.name || '',
          goals: p.goals,
          rank: ranks[String(p.id)],
        };
      })
      .sort(function (a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        return String(a.name || '').localeCompare(String(b.name || ''), 'zh');
      });
  }

  function goalEntriesIn(root, goalMap) {
    const entries = [];
    if (!root) return entries;
    root.querySelectorAll('.play').forEach(function (playEl) {
      const id = playerId(playEl);
      const goals = id && goalMap[String(id)];
      if (id && goals) entries.push({ id: String(id), goals: goals });
    });
    return entries;
  }

  function withGoalRanks(entries, fn) {
    const prev = goalRankScope;
    goalRankScope = denseGoalRanks(entries, 3);
    try {
      return fn();
    } finally {
      goalRankScope = prev;
    }
  }

  function goalCountEntries(players) {
    return (players || []).map(function (p) {
      return { id: p && p.id, goals: cmpGoalCount(p) };
    });
  }

  function playersInCols(cols) {
    const list = [];
    (cols || []).forEach(function (col) {
      (col.players || []).forEach(function (p) {
        list.push(p);
      });
    });
    return list;
  }

  function goalTopNow() {
    const empty = { home: [], away: [], byId: {} };
    if (!goalPack) return empty;
    const mode = goalLeagueOnly ? 'league' : 'all';
    if (goalPack.topMode === mode && goalPack.topCache) return goalPack.topCache;
    const home = topScorers(goalLeagueOnly ? goalPack.homeLeaguePlayers : goalPack.homePlayers, 3);
    const away = topScorers(goalLeagueOnly ? goalPack.awayLeaguePlayers : goalPack.awayPlayers, 3);
    const byId = {};
    home.concat(away).forEach(function (p) {
      byId[p.id] = p.rank;
    });
    goalPack.topMode = mode;
    goalPack.topCache = { home: home, away: away, byId: byId };
    return goalPack.topCache;
  }

  function goalRankOf(id) {
    if (!showGoals || !id) return 0;
    return goalTopNow().byId[String(id)] || 0;
  }

  function renderGoalMarks() {
    document.querySelectorAll('.tm-lv-goal, .tm-lv-goal-sum').forEach(function (el) {
      el.remove();
    });
    document.querySelectorAll('#matchBox2 .tm-lv-top1, #matchBox2 .tm-lv-top2, #matchBox2 .tm-lv-top3').forEach(function (el) {
      el.classList.remove('tm-lv-top1', 'tm-lv-top2', 'tm-lv-top3');
    });
    syncGoalToggle();
    if (!showGoals || !goalPack) return;
    const box = document.getElementById('matchBox2');
    if (!box) return;
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      const goalMap = goalLeagueOnly ? goalPack.leagueById || {} : goalPack.byId || {};
      const pitchRank = {
        home: denseGoalRanks(goalEntriesIn(box.querySelector('.plays .home'), goalMap), 3),
        away: denseGoalRanks(goalEntriesIn(box.querySelector('.plays .guest'), goalMap), 3),
      };
      const squadRank = { home: {}, away: {} };
      ['home', 'away'].forEach(function (side) {
        const sel = side === 'home' ? '.home' : '.guest';
        const entries = [];
        box.querySelectorAll('.plays ' + sel + ', .backupPlay ' + sel + ', .backupPlay2 ' + sel + ', .hurtPlay ' + sel).forEach(function (root) {
          goalEntriesIn(root, goalMap).forEach(function (entry) {
            entries.push(entry);
          });
        });
        squadRank[side] = denseGoalRanks(entries, 3);
      });
      box.querySelectorAll('.play').forEach(function (playEl) {
        const id = playerId(playEl);
        const goals = id && goalMap[String(id)];
        if (!goals) return;
        const side = playEl.closest('.guest') ? 'away' : playEl.closest('.home') ? 'home' : '';
        const onPitch = !!playEl.closest('.plays');
        const rank = side ? ((onPitch ? pitchRank[side] : squadRank[side])[String(id)] || 0) : 0;
        if (rank) playEl.classList.add('tm-lv-top' + rank);
        const badge = document.createElement('span');
        badge.className = 'tm-lv-goal' + (rank ? ' tm-lv-goal-r' + rank : '');
        badge.title = rank ? (onPitch ? '场上进球第' : '队内进球第') + rank + '，' + goals + '球' : goals + '球';
        badge.innerHTML = BALL_ICON + '<span>' + goals + '</span>';
        if (playEl.closest('.plays')) {
          const host = playEl.querySelector('span') || playEl;
          host.appendChild(badge);
          return;
        }
        const nameEl = playEl.querySelector('.name');
        if (nameEl) nameEl.insertAdjacentElement('afterend', badge);
        else playEl.appendChild(badge);
      });
      const plays = box.querySelector('.plays');
      if (plays) {
        [
          { side: 'home', total: goalLeagueOnly ? goalPack.homeLeague : goalPack.homeTotal },
          { side: 'away', total: goalLeagueOnly ? goalPack.awayLeague : goalPack.awayTotal },
        ].forEach(function (item) {
          const sum = document.createElement('span');
          sum.className = 'tm-lv-goal-sum tm-lv-goal-sum-' + item.side;
          const leagueLabel =
            item.side === 'home' ? goalPack.homeLeagueName : goalPack.awayLeagueName;
          const comp = goalLeagueOnly ? leagueLabel || goalPack.leagueName || '相同联赛' : '全部赛事';
          const xiTotal = pitchXiGoalTotal(box, item.side, goalMap);
          const xiMark = showPitchSubs ? '上' : '首';
          const xiLabel = showPitchSubs ? '上场阵容总进球' : '首发总进球';
          sum.title = comp + '总进球 ' + item.total + '，' + xiLabel + ' ' + xiTotal;
          sum.innerHTML =
            '<span class="tm-lv-goal-sum-row">' +
            BALL_ICON +
            '<span>' +
            item.total +
            '</span></span><span class="tm-lv-goal-sum-xi"><span class="tm-lv-goal-sum-tag">' +
            xiMark +
            '</span>' +
            xiTotal +
            '</span>';
          plays.appendChild(sum);
        });
      }
    } finally {
      refreshing = prevRefreshing;
    }
  }

  function refreshGoalMarks(alertOnError) {
    ensureGoalToggle();
    if (!showGoals) {
      renderGoalMarks();
      maybeRepaintCmpGoals();
      return;
    }
    const ids = matchTeamIds();
    const season = seasonFromTitle();
    const parts = goalPack ? String(goalPack.key || '').split('|') : [];
    const samePack =
      goalPack &&
      ids.home &&
      ids.away &&
      parts[0] === ids.home &&
      parts[1] === ids.away &&
      (!season || parts[2] === season) &&
      parts[3] === (matchSclassId() || '') &&
      parts[4] === (matchLeagueName() || '') &&
      parts[5] === 'both';
    if (samePack) {
      renderGoalMarks();
      maybeRepaintCmpGoals();
      return;
    }
    if (goalLoading) return;
    goalLoading = true;
    syncGoalToggle();
    const req = ++goalReq;
    ensureGoalData()
      .then(function () {
        if (req !== goalReq || !showGoals) return;
        goalLoading = false;
        renderGoalMarks();
        maybeRepaintCmpGoals();
      })
      .catch(function (err) {
        if (req !== goalReq) return;
        goalLoading = false;
        showGoals = false;
        saveShowGoals();
        syncGoalToggle();
        renderGoalMarks();
        maybeRepaintCmpGoals();
        if (alertOnError) alert((err && err.message) || '读取球员进球失败');
      });
  }

  function applyGoalMode(show, leagueOnly) {
    if (goalLoading) return;
    showGoals = show;
    goalLeagueOnly = !!leagueOnly && show;
    saveShowGoals();
    if (!showGoals) {
      goalReq += 1;
      renderGoalMarks();
      maybeRepaintCmpGoals();
      return;
    }
    refreshGoalMarks(true);
  }

  function hasPageLineup() {
    const box = document.getElementById('matchBox2');
    return !!(box && box.querySelectorAll('.plays .play').length);
  }

  function pageAcceptsSynth() {
    const box = document.getElementById('matchBox2');
    if (!box) return false;
    if (box.dataset.tmLvSynth === '1') return true;
    return box.querySelectorAll('.plays .play').length === 0;
  }

  function toggleShowGoals(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.button === 2) return;
    }
    if (!hasPageLineup()) {
      openCmpModal();
      return;
    }
    if (showGoals && !goalLeagueOnly) applyGoalMode(false, false);
    else applyGoalMode(true, false);
  }

  function toggleGoalLeague(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!hasPageLineup()) {
      openCmpModal();
      return;
    }
    if (showGoals && goalLeagueOnly) applyGoalMode(false, false);
    else applyGoalMode(true, true);
  }

  function ensureGoalToggle() {
    ensureLineupChromeVisible();
    const title = lineupTitleEl();
    if (!title) return;
    if (getComputedStyle(title).position === 'static') title.style.position = 'relative';
    let btn = title.querySelector('.tm-lv-goal-btn');
    if (!btn) {
      btn = document.createElement('span');
      btn.className = 'tm-lv-goal-btn';
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.setAttribute('aria-label', '显示进球');
      btn.textContent = BALL_ICON;
      title.appendChild(btn);
      btn.addEventListener('click', toggleShowGoals);
      btn.addEventListener('contextmenu', toggleGoalLeague);
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        toggleShowGoals(e);
      });
    }
    syncGoalToggle();
  }

  function loadPitchSubs() {
    try {
      return localStorage.getItem(PITCH_SUBS_KEY) !== '0';
    } catch (e) {}
    return true;
  }

  function savePitchSubs() {
    try {
      localStorage.setItem(PITCH_SUBS_KEY, showPitchSubs ? '1' : '0');
    } catch (e) {}
  }

  function loadPitchValue() {
    try {
      return localStorage.getItem(PITCH_VALUE_KEY) === '1';
    } catch (e) {}
    return false;
  }

  function savePitchValue() {
    try {
      localStorage.setItem(PITCH_VALUE_KEY, showPitchValue ? '1' : '0');
    } catch (e) {}
  }

  function withPitchSuppress(fn) {
    pitchSuppress += 1;
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      fn();
    } finally {
      refreshing = prevRefreshing;
      Promise.resolve().then(function () {
        pitchSuppress = Math.max(0, pitchSuppress - 1);
      });
    }
  }

  function pagePlayHtml(playEl) {
    const clone = playEl.cloneNode(true);
    clone.querySelectorAll('.tm-lv-hover-age').forEach(function (n) {
      n.remove();
    });
    clone.querySelectorAll('.tm-lv-bday').forEach(function (n) {
      n.classList.remove('tm-lv-bday');
    });
    clone
      .querySelectorAll('.tm-lv-metric, .tm-lv-subout, .tm-lv-nat, .tm-lv-goal')
      .forEach(function (n) {
        n.remove();
      });
    return clone.innerHTML;
  }

  function capturePlayOrig(box) {
    if (!box) return;
    box.querySelectorAll('.play').forEach(function (playEl) {
      const mouse = playEl.getAttribute('onmouseover') || '';
      const curId = playerId(playEl);
      const known = playEl.dataset.tmLvOrig != null;
      if (known && (!curId || curId !== origPlayId(playEl))) return;
      playEl.dataset.tmLvOrig = pagePlayHtml(playEl);
      playEl.dataset.tmLvMouse = mouse;
      playEl.dataset.tmLvClass = playEl.className;
    });
  }

  function origPlayId(playEl) {
    const mouse = (playEl && playEl.dataset && playEl.dataset.tmLvMouse) || '';
    let m = mouse.match(/setImgUrl\((\d+)\)/);
    if (m) return m[1];
    const html = (playEl && playEl.dataset && playEl.dataset.tmLvOrig) || '';
    m = html.match(/playerTech_(\d+)/) || html.match(/\/player\/\d+\/(\d+)\.html/i);
    return m ? m[1] : '';
  }

  function restorePlayOrig(playEl) {
    if (!playEl || playEl.dataset.tmLvOrig == null) return;
    if (String(playerId(playEl) || '') === String(origPlayId(playEl) || '')) return;
    lastMetricSig = '';
    playEl.innerHTML = playEl.dataset.tmLvOrig;
    const mouse = playEl.dataset.tmLvMouse || '';
    if (mouse) playEl.setAttribute('onmouseover', mouse);
    else playEl.removeAttribute('onmouseover');
    if (playEl.dataset.tmLvClass) playEl.className = playEl.dataset.tmLvClass;
    stampBirthday(playEl);
  }

  const PITCH_NOPHOTO =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#e5e7eb"/>' +
        '<circle cx="32" cy="24" r="12" fill="#9ca3af"/>' +
        '<path d="M12 58c4-12 12-18 20-18s16 6 20 18" fill="#9ca3af"/></svg>'
    );

  function playerPhotoSrc(id) {
    const data = String((pageWin && pageWin.playerImgData) || '');
    const m = data.match(new RegExp('(?:^|\\^)' + id + ',(images/[^\\^]*)'));
    if (!m || !m[1]) return PITCH_NOPHOTO;
    return '//zq.titan007.com/Image/player/' + m[1];
  }

  function latestSubId(starterId, replacedBy) {
    let cur = starterId;
    const seen = {};
    while (replacedBy[cur] && !seen[cur]) {
      seen[cur] = 1;
      cur = replacedBy[cur];
    }
    return cur;
  }

  function pitchSubPairs(box) {
    const inToOut = subInToOutMap();
    const replacedBy = {};
    Object.keys(inToOut).forEach(function (inId) {
      replacedBy[inToOut[inId]] = inId;
    });
    const byId = {};
    box.querySelectorAll('.play').forEach(function (playEl) {
      const id = playerId(playEl);
      if (id && !byId[id]) byId[id] = playEl;
    });
    const pairs = [];
    box.querySelectorAll('.plays .play').forEach(function (pitchEl) {
      const starterId = playerId(pitchEl);
      const subId = latestSubId(starterId, replacedBy);
      if (!starterId || !subId || subId === starterId) return;
      const benchEl = byId[subId];
      if (!benchEl || (benchEl.closest && benchEl.closest('.plays'))) return;
      pairs.push({ pitch: pitchEl, bench: benchEl });
    });
    return pairs;
  }

  function fillPitchFromBench(pitchEl, benchEl) {
    const pitch = pitchEl.cloneNode(true);
    const bench = benchEl.cloneNode(true);
    const subId = playerId(bench);
    const subLink = bench.querySelector('.name a');
    const subNum = shirtNo(bench);
    const subTech = bench.querySelector('.eventicon, [id^="playerTech_"]');
    pitch.setAttribute('onmouseover', 'setImgUrl(' + subId + ')');
    const num = pitch.querySelector('.num');
    if (num) num.textContent = subNum ? subNum + ' ' : '';
    const img = pitch.querySelector('.headpic img');
    if (img) {
      img.setAttribute('src', playerPhotoSrc(subId));
      if (img.id && /^playerImg_\d+$/.test(img.id)) img.id = 'playerImg_' + subId;
    }
    const link = pitch.querySelector('.name a');
    if (link && subLink) {
      link.textContent = subLink.textContent;
      link.setAttribute('href', subLink.getAttribute('href') || '');
      const title = subLink.getAttribute('title');
      if (title) link.setAttribute('title', title);
      else link.removeAttribute('title');
    }
    const ul = pitch.querySelector('ul');
    const subUl = bench.querySelector('ul');
    if (ul && subUl) ul.innerHTML = subUl.innerHTML;
    stampBirthday(pitch, bench);
    let tech = pitch.querySelector('[id^="playerTech_"]');
    if (!tech) {
      tech = document.createElement('div');
      pitch.appendChild(tech);
    }
    tech.id = 'playerTech_' + subId;
    tech.innerHTML = eventIconHtml(subTech);
    const captain = pitch.querySelector('.captain');
    if (captain) captain.remove();
    return pitch;
  }

  function fillBenchFromPitch(benchEl, pitchEl) {
    const bench = benchEl.cloneNode(true);
    const pitch = pitchEl.cloneNode(true);
    const starterId = playerId(pitch);
    const starterLink = pitch.querySelector('.name a');
    const starterNum = shirtNo(pitch);
    const starterTech = pitch.querySelector('[id^="playerTech_"]');
    bench.setAttribute('onmouseover', 'setImgUrl(' + starterId + ')');
    const num = bench.querySelector('.name i');
    if (num) num.textContent = starterNum ? starterNum + ' ' : '';
    const link = bench.querySelector('.name a');
    if (link && starterLink) {
      link.textContent = starterLink.textContent;
      link.setAttribute('href', starterLink.getAttribute('href') || '');
      const title = starterLink.getAttribute('title');
      if (title) link.setAttribute('title', title);
      else link.removeAttribute('title');
    }
    const ul = bench.querySelector('ul');
    const starterUl = pitch.querySelector('ul');
    if (ul && starterUl) ul.innerHTML = starterUl.innerHTML;
    stampBirthday(bench, pitch);
    let tech = bench.querySelector('.eventicon, [id^="playerTech_"]');
    if (!tech) {
      tech = document.createElement('div');
      tech.className = 'eventicon';
      const name = bench.querySelector('.name');
      if (name) name.insertAdjacentElement('afterend', tech);
      else bench.appendChild(tech);
    }
    tech.id = 'playerTech_' + starterId;
    if (!tech.classList.contains('eventicon')) tech.classList.add('eventicon');
    tech.innerHTML = eventIconHtml(starterTech);
    return bench;
  }

  function assignPlayView(playEl, view) {
    lastMetricSig = '';
    playEl.innerHTML = view.innerHTML;
    const mouse = view.getAttribute('onmouseover');
    if (mouse) playEl.setAttribute('onmouseover', mouse);
    else playEl.removeAttribute('onmouseover');
    if (view.dataset && view.dataset.tmBday) playEl.dataset.tmBday = view.dataset.tmBday;
    else delete playEl.dataset.tmBday;
  }

  function restoreOriginalLineup(box) {
    if (!box) return;
    capturePlayOrig(box);
    withPitchSuppress(function () {
      box.querySelectorAll('.play').forEach(restorePlayOrig);
    });
  }

  function placeSubsOnPitch(box) {
    if (!box || !showPitchSubs) return;
    const pairs = pitchSubPairs(box);
    if (!pairs.length) return;
    const jobs = pairs.map(function (pair) {
      return {
        pitch: pair.pitch,
        bench: pair.bench,
        pitchView: fillPitchFromBench(pair.pitch, pair.bench),
        benchView: fillBenchFromPitch(pair.bench, pair.pitch),
      };
    });
    withPitchSuppress(function () {
      jobs.forEach(function (job) {
        assignPlayView(job.pitch, job.pitchView);
        job.pitch.classList.remove('captain');
        assignPlayView(job.bench, job.benchView);
      });
    });
  }

  function syncPitchSubsToggle() {
    const center = document.querySelector('#matchBox2 .backupPlay2 .bu_txt .center');
    if (!center) return;
    center.classList.toggle('tm-lv-pitch-on', showPitchSubs);
    center.title = showPitchSubs
      ? '换上的替补在首发位置。点击恢复网页原始首发'
      : '当前是网页原始首发。点击把换上的替补放到首发图';
    center.setAttribute('aria-pressed', showPitchSubs ? 'true' : 'false');
  }

  function togglePitchSubs(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    showPitchSubs = !showPitchSubs;
    savePitchSubs();
    syncPitchSubsToggle();
    refresh();
  }

  function ensurePitchSubsToggle() {
    const old = document.querySelector('.tm-lv-pitch-btn');
    if (old) old.remove();
    const center = document.querySelector('#matchBox2 .backupPlay2 .bu_txt .center');
    if (!center) return;
    if (!center.getAttribute('data-tm-pitch-bound')) {
      center.setAttribute('data-tm-pitch-bound', '1');
      center.setAttribute('role', 'button');
      center.setAttribute('tabindex', '0');
      center.style.cursor = 'pointer';
      center.addEventListener('click', togglePitchSubs);
      center.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        togglePitchSubs(e);
      });
    }
    syncPitchSubsToggle();
  }

  const CMP_ICON = '首';
  let cmpReq = 0;
  let cmpPack = null;
  let cmpSelected = null;
  const cmpLineupCache = {};

  let cmpScrollLock = null;

  function lockCmpPage() {
    if (cmpScrollLock) return;
    const root = document.documentElement;
    cmpScrollLock = {
      body: document.body.style.overflow,
      root: root.style.overflow,
    };
    document.body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';
  }

  function unlockCmpPage() {
    if (!cmpScrollLock) return;
    document.body.style.overflow = cmpScrollLock.body;
    document.documentElement.style.overflow = cmpScrollLock.root;
    cmpScrollLock = null;
  }

  let cmpChrome = null;

  function hideCmpChrome() {
    if (cmpChrome) return;
    const quick = document.getElementById(QUICK_PANEL_ID);
    const panel = document.getElementById(PANEL_ID);
    cmpChrome = {
      quickDisplay: quick ? quick.style.display : '',
      panelDisplay: panel ? panel.style.display : '',
    };
    if (quick) quick.style.display = 'none';
    if (panel) panel.style.display = 'none';
  }

  function restoreCmpChrome() {
    if (!cmpChrome) return;
    const quick = document.getElementById(QUICK_PANEL_ID);
    const panel = document.getElementById(PANEL_ID);
    if (quick) quick.style.display = cmpChrome.quickDisplay || '';
    if (panel) panel.style.display = cmpChrome.panelDisplay || '';
    cmpChrome = null;
  }

  function closeCmpModal() {
    const modal = document.getElementById('tm-lv-cmp');
    if (!modal || modal.hidden) return false;
    modal.hidden = true;
    unlockCmpPage();
    restoreCmpChrome();
    return true;
  }

  function sideLink(selectors) {
    for (let i = 0; i < selectors.length; i++) {
      const a = document.querySelector(selectors[i]);
      if (a) return a;
    }
    return null;
  }

  function cmpTeamMeta(side) {
    const a = sideLink(
      side === 'home'
        ? ['.homeN a[href*="Summary/"]', '#content .title .homeN a[href*="Summary/"]']
        : ['.guestN a[href*="Summary/"]', '#content .title .guestN a[href*="Summary/"]']
    );
    const href = (a && a.getAttribute('href')) || '';
    const idm = href.match(/\/Summary\/(\d+)\.html/i);
    return {
      id: idm ? idm[1] : '',
      name: a ? String(a.textContent || '').replace(/\s+/g, '') : side === 'home' ? '主队' : '客队',
    };
  }

  function cmpFormation(el) {
    const text = String((el && el.textContent) || '').replace(/\s+/g, '');
    const m = text.match(/(\d+(?:-\d+){1,6})/);
    return m ? m[1] : '';
  }

  function cmpCoachFrom(el) {
    const a = el && el.querySelector('a.coach');
    if (!a) {
      const m = String((el && el.textContent) || '').match(/主教练[:：]\s*([^)）]+)/);
      return { name: m ? m[1].replace(/\s+/g, '') : '', href: '' };
    }
    const title = String(a.getAttribute('title') || '').replace(/\s+/g, '');
    const text = String(a.textContent || '').replace(/\s+/g, '');
    const fromText = text.match(/主教练[:：]\s*([^)）]+)/);
    let href = String(a.getAttribute('href') || '').trim();
    if (href.indexOf('//') === 0) href = 'https:' + href;
    return { name: title || (fromText ? fromText[1] : ''), href: href };
  }

  function cmpMoneyUnit(doc) {
    const blob = doc && doc.body ? doc.body.textContent || '' : '';
    if (blob.indexOf('万欧元') !== -1) return '万欧元';
    if (blob.indexOf('万英镑') !== -1 || blob.indexOf('万英磅') !== -1) return '万英镑';
    if (blob.indexOf('万美元') !== -1 || blob.indexOf('万美金') !== -1) return '万美元';
    return '万欧元';
  }

  function normCoachName(name) {
    return String(name || '')
      .replace(/主教练[:：]/g, '')
      .replace(/[()（）\s.·•・]/g, '')
      .toLowerCase();
  }

  function coachChanged(past, cur) {
    const a = normCoachName(past);
    const b = normCoachName(cur);
    return !!(a && b && a !== b);
  }

  function currentCmpCoach(side) {
    return cmpCoachFrom(document.querySelector(side === 'home' ? '.homeN' : '.guestN'));
  }

  function currentCmpScore() {
    const el = document.getElementById('headVs');
    const text = String((el && el.textContent) || '').replace(/\s+/g, '');
    const m = text.match(/(\d+)\s*[-:：]\s*(\d+)/);
    return m ? m[1] + '-' + m[2] : '';
  }

  let pageLineupSnap = null;

  function rememberPageLineup() {
    if (pageLineupSnap) return;
    const box = document.getElementById('matchBox2');
    if (box && box.dataset.tmLvSynth === '1') return;
    const homeCoach = currentCmpCoach('home');
    const awayCoach = currentCmpCoach('away');
    const homeForm = currentCmpForm('home');
    const awayForm = currentCmpForm('away');
    if (!homeCoach.name && !awayCoach.name && !homeForm && !awayForm && !hasPageLineup()) return;
    pageLineupSnap = {
      homeForm: homeForm,
      awayForm: awayForm,
      homeCoach: homeCoach,
      awayCoach: awayCoach,
      score: currentCmpScore(),
    };
  }

  /** 拼成写进本页之后，本场阵型和教练以打开对比前的页面为准。 */
  function baseCmpSide(side) {
    const box = document.getElementById('matchBox2');
    if (box && box.dataset.tmLvSynth === '1' && pageLineupSnap) {
      if (side === 'home') {
        return {
          form: pageLineupSnap.homeForm || '',
          coach: pageLineupSnap.homeCoach || { name: '', href: '' },
          score: pageLineupSnap.score || '',
        };
      }
      return {
        form: pageLineupSnap.awayForm || '',
        coach: pageLineupSnap.awayCoach || { name: '', href: '' },
        score: pageLineupSnap.score || '',
      };
    }
    return {
      form: currentCmpForm(side),
      coach: currentCmpCoach(side),
      score: currentCmpScore(),
    };
  }

  function cmpPlayerFromScope(scope) {
    const a = scope.querySelector('.name a, a[href*="/player/"]');
    const href = (a && a.getAttribute('href')) || '';
    let idm = href.match(/\/player\/\d+\/(\d+)\.html/i) || href.match(/playerid=(\d+)/i);
    if (!idm && scope.getAttribute) {
      idm = String(scope.getAttribute('onmouseover') || '').match(/setImgUrl\((\d+)\)/);
    }
    if (!idm) {
      const tagged = scope.querySelector('[id^="playerImg_"], [id^="playerTech_"]');
      idm = tagged && String(tagged.id || '').match(/(\d+)/);
    }
    const numEl = scope.querySelector('.num, .name i');
    const name = a ? String(a.textContent || '').replace(/\s+/g, ' ').trim() : '';
    const imgEl = scope.querySelector('.headpic img');
    let img = (imgEl && imgEl.getAttribute('src')) || '';
    if (img.indexOf('//') === 0) img = 'https:' + img;
    const blob = String(scope.textContent || '').replace(/\u00a0/g, ' ');
    const vm = blob.match(/身价[：:]\s*(\d+(?:\.\d+)?)/);
    return {
      id: idm ? idm[1] : '',
      href: href,
      name: name,
      num: numEl ? String(numEl.textContent || '').replace(/\s+/g, '') : '',
      img: img,
      value: vm ? parseFloat(vm[1]) : null,
      bday: birthdayFromText(blob),
      subIn: !!scope.querySelector('img[src*="bf_img2/4.png"]'),
    };
  }

  function cmpPlayers(root, selector) {
    if (!root) return [];
    return Array.from(root.querySelectorAll(selector))
      .map(cmpPlayerFromScope)
      .filter(function (p) {
        return p.id || p.name;
      });
  }

  function currentCmpXi(side) {
    const sel = '#matchBox2 .plays .' + (side === 'home' ? 'home' : 'guest') + ' .play';
    return Array.from(document.querySelectorAll(sel)).map(function (playEl) {
      const swapped =
        playEl.dataset &&
        playEl.dataset.tmLvOrig &&
        String(playerId(playEl) || '') !== String(origPlayId(playEl) || '');
      if (!swapped) return cmpPlayerFromScope(playEl);
      const holder = document.createElement('div');
      holder.innerHTML = playEl.dataset.tmLvOrig;
      return cmpPlayerFromScope(holder);
    }).filter(function (p) {
      return p.id || p.name;
    });
  }

  function currentCmpColumns(side) {
    const root = document.querySelector('#matchBox2 .plays .' + (side === 'home' ? 'home' : 'guest'));
    if (!root) return [];
    return Array.from(root.children)
      .filter(function (el) {
        return el.classList && el.classList.contains('playBox');
      })
      .map(function (box) {
        const top = parseFloat(box.style.top);
        return {
          top: isNaN(top) ? 0 : top,
          players: Array.from(box.children)
            .filter(function (el) {
              return el.classList && el.classList.contains('play');
            })
            .map(function (playEl) {
              const swapped =
                playEl.dataset &&
                playEl.dataset.tmLvOrig &&
                String(playerId(playEl) || '') !== String(origPlayId(playEl) || '');
              if (!swapped) return cmpPlayerFromScope(playEl);
              const holder = document.createElement('div');
              holder.innerHTML = playEl.dataset.tmLvOrig;
              return cmpPlayerFromScope(holder);
            })
            .filter(function (p) {
              return p.id || p.name;
            }),
        };
      })
      .filter(function (col) {
        return col.players.length;
      });
  }

  function currentCmpBench(side) {
    const sel = '#matchBox2 .backupPlay2 .' + (side === 'home' ? 'home' : 'guest') + ' .play';
    return Array.from(document.querySelectorAll(sel)).map(function (playEl) {
      const swapped =
        playEl.dataset &&
        playEl.dataset.tmLvOrig &&
        String(playerId(playEl) || '') !== String(origPlayId(playEl) || '');
      if (!swapped) return cmpPlayerFromScope(playEl);
      const holder = document.createElement('div');
      holder.innerHTML = playEl.dataset.tmLvOrig;
      return cmpPlayerFromScope(holder);
    }).filter(function (p) {
      return p.id || p.name;
    });
  }

  function currentCmpHurt(side) {
    const sel = '#matchBox2 .hurtPlay .' + (side === 'home' ? 'home' : 'guest') + ' .play';
    return cmpPlayers(document, sel);
  }

  function currentCmpForm(side) {
    return cmpFormation(document.querySelector(side === 'home' ? '.homeN' : '.guestN'));
  }

  function parseTeamCountJs(js) {
    const start = String(js || '').indexOf('teamCount');
    if (start < 0) throw new Error('没有读到赛程');
    const lb = js.indexOf('[', start);
    const next = js.indexOf('var teamHonor', lb);
    let slice = (next > lb ? js.slice(lb, next) : js.slice(lb)).trim();
    slice = slice.replace(/;\s*$/, '');
    if (!slice || slice === 'null') return [];
    const rows = new Function('return ' + slice)();
    return Array.isArray(rows) ? rows : [];
  }

  function shortLeagueLabel(name) {
    const n = String(name || '').replace(/\s+/g, '');
    if (!n) return '';
    if (/欧协|协会联|欧会杯|Conference/i.test(n)) return '欧协';
    if (/欧罗巴|欧联(?!合)|Europa\s*League/i.test(n)) return '欧联';
    if (/欧冠|冠军联赛|冠军杯|Champions\s*League/i.test(n)) return '欧冠';
    return String(name || '').split('^')[0];
  }

  function rowMatchesCurrentLeague(row) {
    const sclassId = matchSclassId();
    const leagueName = matchLeagueName();
    const rowSclass = String(row[4] || '');
    const rowLeague = String(row[5] || '').split('^')[0];
    if (sclassId && rowSclass && rowSclass === String(sclassId)) return true;
    const curShort = shortLeagueLabel(leagueName);
    const rowShort = shortLeagueLabel(rowLeague);
    if (curShort && rowShort && curShort === rowShort && /^(欧冠|欧联|欧协)$/.test(curShort)) return true;
    if (leagueName && rowLeague && String(leagueName).replace(/\s+/g, '') === String(rowLeague).replace(/\s+/g, '')) {
      return true;
    }
    return false;
  }

  function recentCmpMatches(rows, teamId, mode, leagueVenue, oppId) {
    const asOf = matchAsOfDate();
    const curId = String((pageWin && pageWin.scheduleID) || '');
    const tid = String(teamId || '');
    const oid = String(oppId || '');
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length < 11) continue;
      const id = String(row[0] || '');
      if (!id || id === curId) continue;
      const homeId = String(row[1] || '');
      const awayId = String(row[2] || '');
      let venue = '';
      if (mode === 'h2h') {
        if (!oid || homeId !== tid || awayId !== oid) continue;
        venue = 'home';
      } else if (mode === 'league') {
        if (!rowMatchesCurrentLeague(row)) continue;
        if (homeId === tid) venue = 'home';
        else if (awayId === tid) venue = 'away';
        else continue;
        if (leagueVenue === 'home' || leagueVenue === 'away') {
          if (venue !== leagueVenue) continue;
        }
      } else {
        venue = mode === 'away' ? 'away' : 'home';
        if (venue === 'home' && homeId !== tid) continue;
        if (venue === 'away' && awayId !== tid) continue;
      }
      const when = String(row[3] || '');
      const at = new Date(when.replace(/-/g, '/'));
      if (!isNaN(at.getTime()) && asOf && at.getTime() >= asOf.getTime()) continue;
      const homeName = String(row[7] || '').split('^')[0];
      const awayName = String(row[8] || '').split('^')[0];
      const hs = row[9];
      const awayScore = row[10];
      const scored = hs !== '' && hs != null && awayScore !== '' && awayScore != null;
      const leagueRaw = String(row[5] || '').split('^')[0];
      out.push({
        id: id,
        when: when,
        league: shortLeagueLabel(leagueRaw) || leagueRaw,
        leagueRaw: leagueRaw,
        sclassId: String(row[4] || ''),
        homeName: homeName,
        awayName: awayName,
        opponent: venue === 'home' ? awayName : homeName,
        score: scored ? String(hs) + '-' + String(awayScore) : '',
        venue: venue,
      });
      if (out.length >= 6) break;
    }
    return out;
  }

  function recentVenueMatches(rows, teamId, venue) {
    return recentCmpMatches(rows, teamId, venue === 'away' ? 'away' : 'home');
  }

  /** 本场主队作主、客队作客的历史交锋。两队赛程合并去重，近6场。 */
  function recentH2hMatches(homeRows, awayRows, homeId, awayId) {
    const seen = {};
    const rows = [];
    function push(list) {
      (list || []).forEach(function (row) {
        const id = row && String(row[0] || '');
        if (!id || seen[id]) return;
        seen[id] = 1;
        rows.push(row);
      });
    }
    push(homeRows);
    push(awayRows);
    rows.sort(function (a, b) {
      return String(b[3] || '').localeCompare(String(a[3] || ''));
    });
    return recentCmpMatches(rows, homeId, 'h2h', '', awayId);
  }

  function currentLeagueTitle() {
    return shortLeagueLabel(matchLeagueName()) || matchLeagueName() || '同联赛';
  }

  function findCmpRow(side, id) {
    const info = cmpPack && cmpPack[side];
    if (!info || !id) return null;
    const all = (info.rows || []).concat(info.leagueRows || []);
    for (let i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    const h2h = cmpPack.h2h || [];
    for (let j = 0; j < h2h.length; j++) {
      if (h2h[j].id !== id) continue;
      const copy = {};
      const src = h2h[j];
      Object.keys(src).forEach(function (key) {
        copy[key] = src[key];
      });
      copy.venue = side === 'away' ? 'away' : 'home';
      return copy;
    }
    return null;
  }

  function formatCmpWhen(when) {
    return String(when || '').slice(0, 16);
  }

  function cmpMatchupText(row) {
    const score = row.score || 'vs';
    return String(row.homeName || '') + '  ' + score + '  ' + String(row.awayName || '');
  }

  function cmpSelfResultMark(row) {
    const m = String(row.score || '').match(/^(\d+)\s*[-:]\s*(\d+)$/);
    if (!m) return '';
    const hs = Number(m[1]);
    const as = Number(m[2]);
    if (!Number.isFinite(hs) || !Number.isFinite(as)) return '';
    const self = row.venue === 'away' ? as : hs;
    const opp = row.venue === 'away' ? hs : as;
    if (self > opp) return '<i class="tm-lv-cmp-mark tm-lv-cmp-mark-w" aria-label="胜">✓</i>';
    if (self < opp) return '<i class="tm-lv-cmp-mark tm-lv-cmp-mark-l" aria-label="负">✗</i>';
    return '<i class="tm-lv-cmp-mark tm-lv-cmp-mark-d" aria-label="平">–</i>';
  }

  function cmpTeamNameHtml(name, selfKind, resultMark) {
    if (selfKind === 'home' || selfKind === 'away') {
      return (
        '<em class="tm-lv-cmp-self tm-lv-cmp-self-' +
        selfKind +
        '">' +
        escHtml(name || '') +
        (resultMark || '') +
        '</em>'
      );
    }
    return '<span class="tm-lv-cmp-opp">' + escHtml(name || '') + '</span>';
  }

  function cmpMatchupHtml(row) {
    const score = row.score || 'vs';
    const mark = cmpSelfResultMark(row);
    return (
      cmpTeamNameHtml(row.homeName, row.venue === 'home' ? 'home' : '', row.venue === 'home' ? mark : '') +
      '  <span class="tm-lv-cmp-score">' +
      escHtml(score) +
      '</span>  ' +
      cmpTeamNameHtml(row.awayName, row.venue === 'away' ? 'away' : '', row.venue === 'away' ? mark : '')
    );
  }

  function cmpLeagueStyle(name) {
    const n = String(name || '').replace(/\s+/g, '');
    const rules = [
      [/欧协|欧会|协会联|Conference/i, '#dcfce7', '#166534'],
      [/欧联|欧罗巴|Europa/i, '#ffedd5', '#c2410c'],
      [/欧冠|冠军杯|Champions/i, '#fef3c7', '#1e3a8a'],
      [/欧国联|国家联赛/i, '#e0e7ff', '#3730a3'],
      [/世俱杯|世俱/i, '#fef3c7', '#92400e'],
      [/意乙|意大利乙/i, '#e0f2fe', '#0369a1'],
      [/意甲|意大利甲|SerieA/i, '#dbeafe', '#1d4ed8'],
      [/意杯|意大利杯|CoppaItalia/i, '#ccfbf1', '#0f766e'],
      [/英超|PremierLeague/i, '#ede9fe', '#6d28d9'],
      [/英冠|Championship/i, '#fee2e2', '#b91c1c'],
      [/英甲/i, '#fef9c3', '#a16207'],
      [/英乙/i, '#ffedd5', '#9a3412'],
      [/足总杯|社区盾/i, '#fee2e2', '#991b1b'],
      [/英联杯|联赛杯|卡拉宝/i, '#dcfce7', '#15803d'],
      [/西乙|西班牙乙/i, '#ffedd5', '#ea580c'],
      [/西甲|西班牙甲|LaLiga/i, '#fff7ed', '#c2410c'],
      [/国王杯/i, '#fef9c3', '#a16207'],
      [/德乙|德国乙/i, '#fecaca', '#9f1239'],
      [/德甲|德国甲|Bundesliga/i, '#fee2e2', '#dc2626'],
      [/德国杯/i, '#f1f5f9', '#334155'],
      [/法乙|法国乙/i, '#e0e7ff', '#4338ca'],
      [/法甲|法国甲|Ligue1/i, '#fef9c3', '#854d0e'],
      [/法国杯/i, '#dbeafe', '#1e40af'],
      [/荷甲|荷兰甲|Eredivisie/i, '#ffedd5', '#ea580c'],
      [/葡超|葡萄牙/i, '#dcfce7', '#166534'],
      [/苏超/i, '#dcfce7', '#14532d'],
      [/比甲/i, '#fef9c3', '#a16207'],
      [/土超/i, '#fee2e2', '#b91c1c'],
      [/中超/i, '#fee2e2', '#dc2626'],
      [/日职|J联赛|J1/i, '#ffe4e6', '#be123c'],
      [/韩K|K联赛/i, '#fee2e2', '#9f1239'],
      [/美职|MLS/i, '#dbeafe', '#1d4ed8'],
      [/巴甲/i, '#dcfce7', '#166534'],
      [/阿甲/i, '#e0f2fe', '#0284c7'],
      [/澳超/i, '#ffedd5', '#c2410c'],
      [/沙特/i, '#dcfce7', '#15803d'],
    ];
    for (let i = 0; i < rules.length; i++) {
      if (rules[i][0].test(n)) return 'background:' + rules[i][1] + ';color:' + rules[i][2];
    }
    return 'background:#f1f5f9;color:#334155';
  }

  function cmpLeagueHtml(name) {
    return '<span class="tm-lv-cmp-lg" style="' + cmpLeagueStyle(name) + '">' + escHtml(name) + '</span>';
  }

  function cmpRowButtonHtml(side, row) {
    const pack = cmpLineupCache[row.id];
    const form = pack ? (row.venue === 'away' ? pack.awayForm : pack.homeForm) : '';
    const pastCoach = pack ? (row.venue === 'away' ? pack.awayCoach : pack.homeCoach) : null;
    const base = baseCmpSide(side);
    const changed = !!(form && base.form && form !== base.form);
    const coachCh = coachChanged(pastCoach && pastCoach.name, base.coach && base.coach.name);
    const selected = cmpSelected && cmpSelected[side] === row.id;
    return (
      '<button type="button" class="tm-lv-cmp-row' +
      (selected ? ' tm-lv-cmp-on' : '') +
      '" data-id="' +
      row.id +
      '" data-side="' +
      side +
      '"><span class="tm-lv-cmp-when">' +
      escHtml(formatCmpWhen(row.when)) +
      '</span>' +
      cmpLeagueHtml(row.league) +
      '<b class="tm-lv-cmp-matchup">' +
      cmpMatchupHtml(row) +
      '</b>' +
      (form || coachCh
        ? '<span class="tm-lv-cmp-formchip' +
          (changed || coachCh ? ' tm-lv-cmp-formchip-on' : '') +
          '">' +
          escHtml(form) +
          (changed ? ' 变阵' : '') +
          (coachCh ? ' 换帅' : '') +
          '</span>'
        : '') +
      '</button>'
    );
  }

  function cmpH2hChip(pack, venue, side) {
    if (!pack) return '';
    const form = venue === 'away' ? pack.awayForm : pack.homeForm;
    const pastCoach = venue === 'away' ? pack.awayCoach : pack.homeCoach;
    const base = baseCmpSide(side);
    const changed = !!(form && base.form && form !== base.form);
    const coachCh = coachChanged(pastCoach && pastCoach.name, base.coach && base.coach.name);
    if (!form && !coachCh) return '';
    return (
      '<span class="tm-lv-cmp-formchip' +
      (changed || coachCh ? ' tm-lv-cmp-formchip-on' : '') +
      '">' +
      escHtml(form) +
      (changed ? ' 变阵' : '') +
      (coachCh ? ' 换帅' : '') +
      '</span>'
    );
  }

  function cmpH2hButtonHtml(row) {
    const pack = cmpLineupCache[row.id];
    const selected = cmpSelected && cmpSelected.home === row.id && cmpSelected.away === row.id;
    return (
      '<button type="button" class="tm-lv-cmp-row' +
      (selected ? ' tm-lv-cmp-on' : '') +
      '" data-h2h="1" data-id="' +
      row.id +
      '"><span class="tm-lv-cmp-when">' +
      escHtml(formatCmpWhen(row.when)) +
      '</span>' +
      cmpLeagueHtml(row.league) +
      '<b class="tm-lv-cmp-matchup">' +
      cmpMatchupHtml(row) +
      '</b><span class="tm-lv-cmp-h2h-chips">' +
      cmpH2hChip(pack, 'home', 'home') +
      cmpH2hChip(pack, 'away', 'away') +
      '</span></button>'
    );
  }

  function cmpColumns(doc, side) {
    const root = doc.querySelector('#matchBox2 .plays .' + (side === 'home' ? 'home' : 'guest'));
    if (!root) return [];
    return Array.from(root.children)
      .filter(function (el) {
        return el.classList && el.classList.contains('playBox');
      })
      .map(function (box) {
        const top = parseFloat(box.style.top);
        return {
          top: isNaN(top) ? 0 : top,
          players: Array.from(box.children)
            .filter(function (el) {
              return el.classList && el.classList.contains('play');
            })
            .map(cmpPlayerFromScope)
            .filter(function (p) {
              return p.id || p.name;
            }),
        };
      })
      .filter(function (col) {
        return col.players.length;
      });
  }

  function parseDetailLineup(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const home = cmpPlayers(doc, '#matchBox2 .plays .home .play');
    const away = cmpPlayers(doc, '#matchBox2 .plays .guest .play');
    let homeCols = cmpColumns(doc, 'home');
    let awayCols = cmpColumns(doc, 'away');
    if (!homeCols.length && home.length) homeCols = [{ top: 80, players: home }];
    if (!awayCols.length && away.length) awayCols = [{ top: 80, players: away }];
    return {
      homeForm: cmpFormation(doc.querySelector('.homeN')),
      awayForm: cmpFormation(doc.querySelector('.guestN')),
      homeCoach: cmpCoachFrom(doc.querySelector('.homeN')),
      awayCoach: cmpCoachFrom(doc.querySelector('.guestN')),
      unit: cmpMoneyUnit(doc),
      home: home,
      away: away,
      homeCols: homeCols,
      awayCols: awayCols,
      homeBench: cmpPlayers(doc, '#matchBox2 .backupPlay2 .home .play'),
      awayBench: cmpPlayers(doc, '#matchBox2 .backupPlay2 .guest .play'),
    };
  }

  function loadCmpLineup(id) {
    if (cmpLineupCache[id] && cmpLineupCache[id].v === 5) return Promise.resolve(cmpLineupCache[id]);
    return gmGetText('https://live.titan007.com/detail/' + id + 'cn.htm?lineup=1').then(function (html) {
      const parsed = parseDetailLineup(html);
      if (!parsed.home.length && !parsed.away.length) parsed.empty = true;
      parsed.v = 5;
      cmpLineupCache[id] = parsed;
      return parsed;
    });
  }

  function cmpPool(items, limit, worker) {
    let cursor = 0;
    function next() {
      if (cursor >= items.length) return Promise.resolve();
      const item = items[cursor++];
      return Promise.resolve()
        .then(function () {
          return worker(item);
        })
        .then(next, next);
    }
    const jobs = [];
    const n = Math.min(limit, items.length);
    for (let i = 0; i < n; i++) jobs.push(next());
    return Promise.all(jobs);
  }

  function cmpName(p) {
    return (p.num ? p.num + ' ' : '') + (p.name || '');
  }

  function cmpCoreNeed(have) {
    if (have >= 6) return 4;
    if (have >= 4) return 3;
    if (have >= 2) return have;
    return 99;
  }

  function renderCmpCores(side) {
    const modal = document.getElementById('tm-lv-cmp');
    const box = modal && modal.querySelector('[data-side="' + side + '"] .tm-lv-cmp-core');
    if (!box || !cmpPack) return;
    const rows = cmpPack[side].rows;
    const current = currentCmpXi(side);
    const hurt = currentCmpHurt(side);
    const curSet = {};
    const hurtSet = {};
    current.forEach(function (p) {
      if (p.id) curSet[p.id] = 1;
    });
    hurt.forEach(function (p) {
      if (p.id) hurtSet[p.id] = 1;
    });
    const count = {};
    const meta = {};
    let have = 0;
    rows.forEach(function (row) {
      const pack = cmpLineupCache[row.id];
      const xi = pack && (row.venue === 'away' ? pack.away : pack.home);
      if (!xi || !xi.length) return;
      have += 1;
      xi.forEach(function (p) {
        if (!p.id) return;
        count[p.id] = (count[p.id] || 0) + 1;
        meta[p.id] = p;
      });
    });
    const need = cmpCoreNeed(have);
    const list = Object.keys(count)
      .filter(function (id) {
        return count[id] >= need && !curSet[id];
      })
      .map(function (id) {
        return { player: meta[id], n: count[id], hurt: !!hurtSet[id] };
      })
      .sort(function (a, b) {
        return b.n - a.n;
      });
    if (!have) {
      box.textContent = '正在读取各场首发…';
      return;
    }
    if (!list.length) {
      box.textContent = '近' + have + '场里，没有常首发却缺席本场的人。';
      return;
    }
    box.innerHTML =
      '<b>常首发、本场没上</b>' +
      list
        .map(function (item) {
          return (
            '<span>' +
            escHtml(cmpName(item.player)) +
            ' ' +
            item.n +
            '/' +
            have +
            (item.hurt ? ' 伤停' : '') +
            '</span>'
          );
        })
        .join('');
  }

  function cmpIdSet(list) {
    const set = {};
    (list || []).forEach(function (p) {
      if (p.id) set[p.id] = 1;
    });
    return set;
  }

  function cmpMetricText(p) {
    const money = Number.isFinite(p.value) ? formatMoney(p.value, '万欧元') : '-';
    const age = calcAge(p.bday, matchAsOfDate());
    const ageText = Number.isFinite(age) ? age + '岁' : '-';
    if (money === '-' && ageText === '-') return '';
    return money + '/' + ageText;
  }

  function cmpGoalCount(p) {
    if (!showGoals || !goalPack || !p || !p.id) return 0;
    const map = goalLeagueOnly ? goalPack.leagueById || {} : goalPack.byId || {};
    const goals = map[String(p.id)];
    return goals > 0 ? goals : 0;
  }

  function cmpGoalBadge(p) {
    const goals = cmpGoalCount(p);
    if (!goals) return '';
    const rank = goalRankOf(p && p.id);
    const cls = 'tm-lv-cmp-gmark' + (rank ? ' tm-lv-goal-r' + rank : '');
    const title = rank ? '队内进球第' + rank + '，' + goals + '球' : goals + '球';
    return '<u class="' + cls + '" title="' + title + '">' + BALL_ICON + '<span>' + goals + '</span></u>';
  }

  function cmpRankCls(p) {
    const rank = goalRankOf(p && p.id);
    return rank ? ' tm-lv-top' + rank : '';
  }

  function cmpGoalSums() {
    if (!showGoals || !goalPack) return '';
    const home = goalLeagueOnly ? goalPack.homeLeague : goalPack.homeTotal;
    const away = goalLeagueOnly ? goalPack.awayLeague : goalPack.awayTotal;
    const comp = goalLeagueOnly ? goalPack.leagueName || '相同联赛' : '全部赛事';
    return (
      '<span class="tm-lv-cmp-gsum tm-lv-cmp-gsum-h" title="' +
      escHtml(comp + '总进球') +
      '">' +
      BALL_ICON +
      '<span>' +
      home +
      '</span></span><span class="tm-lv-cmp-gsum tm-lv-cmp-gsum-a" title="' +
      escHtml(comp + '总进球') +
      '">' +
      BALL_ICON +
      '<span>' +
      away +
      '</span></span>'
    );
  }

  function cmpPlayerHref(p, teamId) {
    let href = String((p && p.href) || '').trim();
    if (href.indexOf('//') === 0) href = 'https:' + href;
    else if (href.charAt(0) === '/') href = 'https://info.titan007.com' + href;
    if (/^https?:/i.test(href) && /\/player\//i.test(href)) return href;
    const id = p && p.id;
    if (id && teamId) return 'https://info.titan007.com/cn/team/player/' + teamId + '/' + id + '.html';
    return /^https?:/i.test(href) ? href : '';
  }

  function cmpCardEdges(p, teamId, cls, title) {
    const url = cmpPlayerHref(p, teamId);
    if (!url) {
      return {
        open: '<div class="' + cls + '" title="' + title + '">',
        close: '</div>',
      };
    }
    return {
      open:
        '<a class="' +
        cls +
        ' tm-lv-cmp-plink" href="' +
        escHtml(url) +
        '" target="_blank" rel="noopener noreferrer" title="' +
        title +
        '">',
      close: '</a>',
    };
  }

  function cmpPitchCard(p, mark, teamId) {
    const img = p.img || PITCH_NOPHOTO;
    const tag = mark.tag ? '<em>' + escHtml(mark.tag) + '</em>' : '';
    const title = escHtml((mark.tag ? mark.tag + ' ' : '') + cmpName(p));
    const edge = cmpCardEdges(p, teamId, 'tm-lv-cmp-pl ' + mark.cls + cmpRankCls(p), title);
    return (
      edge.open +
      cmpGoalBadge(p) +
      '<i>' +
      escHtml(p.num || '') +
      '</i><div class="tm-lv-cmp-av"><img class="tm-lv-cmp-photo-img" alt="" src="' +
      escHtml(img) +
      '"></div><b>' +
      escHtml(p.name || '') +
      '</b><span>' +
      escHtml(cmpMetricText(p)) +
      '</span>' +
      tag +
      edge.close
    );
  }

  function cmpBenchCard(p, mark, side, teamId) {
    const tag = mark.tag ? '<em>' + escHtml(mark.tag) + '</em>' : '';
    const title = escHtml((mark.tag ? mark.tag + ' ' : '') + cmpName(p));
    const edge = cmpCardEdges(p, teamId, 'tm-lv-cmp-bc tm-lv-cmp-bc-' + side + ' ' + mark.cls + cmpRankCls(p), title);
    return (
      edge.open +
      cmpGoalBadge(p) +
      '<i>' +
      escHtml(p.num || '') +
      '</i><span><b>' +
      escHtml(p.name || '') +
      '</b>' +
      tag +
      '<small>' +
      escHtml(cmpMetricText(p)) +
      '</small></span>' +
      edge.close
    );
  }

  function cmpSumValues(list) {
    let sum = 0;
    let n = 0;
    (list || []).forEach(function (p) {
      if (!Number.isFinite(p.value)) return;
      sum += p.value;
      n += 1;
    });
    return n ? sum : NaN;
  }

  function cmpAgeStat(list) {
    const asOf = matchAsOfDate();
    let sum = 0;
    let n = 0;
    (list || []).forEach(function (p) {
      const age = calcAge(p.bday, asOf);
      if (!Number.isFinite(age)) return;
      sum += age;
      n += 1;
    });
    return { avg: n ? sum / n : null, n: n };
  }

  function cmpOnField(starters, bench) {
    return (starters || []).concat(
      (bench || []).filter(function (p) {
        return p.subIn;
      })
    );
  }

  function cmpCoachHtml(coach, changed, curName) {
    const name = (coach && coach.name) || '';
    if (!name) return '';
    const tip = changed ? (curName ? '换帅，本场 ' + curName : '与本场主教练不同') : '';
    const diff = changed ? ' tm-lv-cmp-diff' : '';
    const title = escHtml(tip || name);
    if (coach.href) {
      return (
        '<a class="nm coach' +
        diff +
        '" title="' +
        title +
        '" href="' +
        escHtml(coach.href) +
        '" target="_blank" rel="noopener noreferrer">' +
        escHtml(name) +
        '</a>'
      );
    }
    if (!changed) return '<b class="nm">' + escHtml(name) + '</b>';
    return '<em class="nm tm-lv-cmp-diff" title="' + title + '">' + escHtml(name) + '</em>';
  }

  function cmpFormHtml(form, changed, curForm) {
    if (!form) return '';
    if (!changed) return escHtml(form);
    const tip = curForm ? '变阵，本场 ' + curForm : '与本场阵型不同';
    return '<em class="tm-lv-cmp-diff" title="' + escHtml(tip) + '">' + escHtml(form) + '</em>';
  }

  function cmpScoreHtml(score, title) {
    return '<span title="' + escHtml(title || '') + '">' + escHtml(score || '-') + '</span>';
  }

  function cmpSumLine(label, homeVal, awayVal, homeUnit, awayUnit) {
    const mark = frameRatioMark(homeVal, awayVal);
    const markHtml = mark.text ? '<span class="tm-lv-cmp-sum-x">' + escHtml(mark.text) + '</span>' : '';
    return (
      '<span class="tm-lv-cmp-sum"><b>' +
      escHtml(label) +
      '</b><span class="tm-lv-cmp-sum-h">' +
      escHtml(formatMoney(homeVal, homeUnit || '万欧元')) +
      '</span>' +
      (mark.side === 'h' ? markHtml : '') +
      '<span class="tm-lv-cmp-sum-sep">vs</span><span class="tm-lv-cmp-sum-a">' +
      escHtml(formatMoney(awayVal, awayUnit || '万欧元')) +
      '</span>' +
      (mark.side === 'a' ? markHtml : '') +
      '</span>'
    );
  }

  function cmpPairLine(label, homeHtml, awayHtml) {
    return (
      '<span class="tm-lv-cmp-sum"><b>' +
      escHtml(label) +
      '</b><span class="tm-lv-cmp-sum-h">' +
      homeHtml +
      '</span><span class="tm-lv-cmp-sum-sep">vs</span><span class="tm-lv-cmp-sum-a">' +
      awayHtml +
      '</span></span>'
    );
  }

  function cmpMidHtml(home, away, flags) {
    home = home || {};
    away = away || {};
    const homeXi = home.starters || [];
    const awayXi = away.starters || [];
    const hasPlayers = homeXi.length || awayXi.length;
    if (!hasPlayers && !(home.score || away.score)) return '';
    const homeUnit = home.unit || '万欧元';
    const awayUnit = away.unit || homeUnit;
    let html = '<div class="tm-lv-cmp-mid">';
    if (hasPlayers) {
      html += cmpSumLine('首发', cmpSumValues(homeXi), cmpSumValues(awayXi), homeUnit, awayUnit);
      html += cmpSumLine(
        '上场',
        cmpSumValues(cmpOnField(homeXi, home.bench)),
        cmpSumValues(cmpOnField(awayXi, away.bench)),
        homeUnit,
        awayUnit
      );
      html +=
        '<span class="tm-lv-cmp-sum"><b>均龄</b><span class="tm-lv-cmp-sum-h">' +
        escHtml(formatAvgAge(cmpAgeStat(homeXi))) +
        '</span><span class="tm-lv-cmp-sum-sep">vs</span><span class="tm-lv-cmp-sum-a">' +
        escHtml(formatAvgAge(cmpAgeStat(awayXi))) +
        '</span></span>';
    }
    if (flags && flags.singleScore) {
      html +=
        '<span class="tm-lv-cmp-sum"><b>比分</b><span class="tm-lv-cmp-sum-mid">' +
        escHtml(home.score || away.score || '-') +
        '</span></span>';
    } else {
      html += cmpPairLine('比分', cmpScoreHtml(home.score, home.scoreTitle), cmpScoreHtml(away.score, away.scoreTitle));
    }
    html += '</div>';
    return html;
  }

  /** 教练在底边中线两侧，阵型在教练名下面。主队靠中线右对齐，客队左对齐。 */
  function cmpCoachLineHtml(home, away, flags) {
    home = home || {};
    away = away || {};
    flags = flags || {};
    function side(meta, kind) {
      const formOn = kind === 'home' ? flags.homeForm : flags.awayForm;
      const curForm = kind === 'home' ? flags.homeCurForm : flags.awayCurForm;
      const coachOn = kind === 'home' ? flags.homeCoach : flags.awayCoach;
      const coach = cmpCoachHtml(meta.coach, coachOn, meta.curCoach);
      const form = cmpFormHtml(meta.form, formOn, curForm);
      if (!coach && !form) return '';
      return coach + (form ? '<b class="fm">' + form + '</b>' : '');
    }
    const h = side(home, 'home');
    const a = side(away, 'away');
    if (!h && !a) return '';
    return '<div class="tm-lv-cmp-coachline"><span class="h">' + h + '</span><span class="a">' + a + '</span></div>';
  }

  /** 源数据按当时半场从左到右。换到另一侧时，列顺序和每列上下都要翻，左右边路才对着。 */
  function orientCmpCols(cols, side, venue) {
    const list = (cols || []).slice();
    const flip = (side === 'home' && venue === 'away') || (side === 'away' && venue === 'home');
    if (!flip) return list;
    return list.reverse().map(function (col) {
      return {
        top: col.top,
        players: (col.players || []).slice().reverse(),
      };
    });
  }
  function cmpLinesFromCols(cols, isHome) {
    const ordered = (cols || []).slice();
    if (!isHome) ordered.reverse();
    const g = {
      gk: { val: 0, n: 0 },
      def: { val: 0, n: 0 },
      mid: { val: 0, n: 0 },
      fw: { val: 0, n: 0 },
    };
    function add(key, players) {
      (players || []).forEach(function (p) {
        if (!Number.isFinite(p.value)) return;
        g[key].val += p.value;
        g[key].n += 1;
      });
    }
    if (!ordered.length) return g;
    add('gk', ordered[0].players);
    if (ordered.length === 1) return g;
    add('fw', ordered[ordered.length - 1].players);
    if (ordered.length === 2) return g;
    if (ordered.length === 3) {
      add('def', ordered[1].players);
      return g;
    }
    add('def', ordered[1].players);
    for (let i = 2; i < ordered.length - 1; i++) add('mid', ordered[i].players);
    return g;
  }

  function cmpCornerBarsHtml(home, away) {
    home = home || {};
    away = away || {};
    const maxTotal = Math.max(frameLineTotal(home.lines), frameLineTotal(away.lines), 1);
    const h = frameCornerInner(home.lines, '', home.unit || '万欧元', maxTotal, false);
    const a = frameCornerInner(away.lines, '', away.unit || '万欧元', maxTotal, true);
    if (!h && !a) return '';
    return (
      (h
        ? '<div class="tm-lv-cmp-corner tm-lv-cmp-corner-h" title="' + escHtml(h.title) + '">' + h.svg + '</div>'
        : '') +
      (a
        ? '<div class="tm-lv-cmp-corner tm-lv-cmp-corner-a" title="' + escHtml(a.title) + '">' + a.svg + '</div>'
        : '')
    );
  }

  function cmpXiMark(p, curXi, hurt) {
    if (p.id && curXi[p.id]) return { cls: 'keep', tag: '' };
    if (p.id && hurt[p.id]) return { cls: 'hurt', tag: '伤停' };
    return { cls: 'miss', tag: '没上' };
  }

  function cmpBenchMark(p, curXi, curBench, hurt) {
    if (p.id && curXi[p.id]) return { cls: 'up', tag: '首发' };
    if (p.id && hurt[p.id]) return { cls: 'hurt', tag: '伤停' };
    if (p.id && curBench[p.id]) return { cls: 'keep', tag: '' };
    return { cls: 'miss', tag: '没上' };
  }

  let cmpGoalSig = '';

  function cmpGoalSignature() {
    return [
      showGoals ? '1' : '0',
      goalLeagueOnly ? 'L' : 'A',
      goalLoading ? '1' : '0',
      goalPack ? goalPack.key : '',
    ].join('|');
  }

  function noteCmpGoalPaint() {
    cmpGoalSig = cmpGoalSignature();
  }

  function maybeRepaintCmpGoals() {
    const modal = document.getElementById('tm-lv-cmp');
    if (!modal || modal.hidden) return;
    if (!cmpSelected || !cmpSelected.home || !cmpSelected.away) return;
    const sig = cmpGoalSignature();
    if (sig === cmpGoalSig) return;
    cmpGoalSig = sig;
    renderCmpBoard();
  }

  function currentSideMeta(side) {
    const base = baseCmpSide(side);
    const box = document.getElementById('matchBox2');
    return {
      starters: currentCmpXi(side),
      bench: currentCmpBench(side),
      form: base.form,
      coach: base.coach,
      score: base.score,
      scoreTitle: '本场比分',
      unit: detectUnit(box || document.body),
      lines: cmpLinesFromCols(currentCmpColumns(side), side === 'home'),
    };
  }

  function renderCmpBoard() {
    const modal = document.getElementById('tm-lv-cmp');
    const board = modal && modal.querySelector('.tm-lv-cmp-board');
    if (!board || !cmpPack) return;
    rememberPageLineup();
    const pickedBoth = cmpSelected && cmpSelected.home && cmpSelected.away;
    if (!pickedBoth) {
      board.innerHTML = '<p class="tm-lv-cmp-empty">左右各选一场后，才并排显示本场和拼成的首发图。</p>';
      return;
    }
    function sideBlock(side) {
      const id = cmpSelected && cmpSelected[side];
      if (!id) {
        return {
          cap: '<p class="tm-lv-cmp-empty">' + (side === 'home' ? '再选一场主队比赛' : '再选一场客队比赛') + '</p>',
          pitch: '<div class="tm-lv-cmp-wait">未选</div>',
          news: '',
          bench: '',
          pastSet: {},
        };
      }
      const row = findCmpRow(side, id);
      const pack = cmpLineupCache[id];
      const venue = row && row.venue === 'away' ? 'away' : 'home';
      const pastForm = pack ? (venue === 'away' ? pack.awayForm : pack.homeForm) : '';
      const pastCoach = pack ? (venue === 'away' ? pack.awayCoach : pack.homeCoach) : null;
      const base = baseCmpSide(side);
      const formCh = !!(pastForm && base.form && pastForm !== base.form);
      const coachCh = coachChanged(pastCoach && pastCoach.name, base.coach && base.coach.name);
      const when = row && row.when ? formatCmpWhen(row.when) : '';
      const cap2 =
        (formCh
          ? '<em class="tm-lv-cmp-flag">变阵</em> 本场<b class="tm-lv-cmp-curform">' + escHtml(base.form) + '</b>'
          : '') +
        (coachCh ? ' <em class="tm-lv-cmp-flag">换帅</em> 本场' + escHtml((base.coach && base.coach.name) || '') : '');
      const cap =
        '<div class="tm-lv-cmp-cap"><div>' +
        escHtml(when) +
        '  ' +
        (row ? cmpMatchupHtml(row) : escHtml(cmpPack[side].name)) +
        (pastForm ? ' ' + escHtml(pastForm) : '') +
        '</div><div class="tm-lv-cmp-cap2">' +
        cap2 +
        '</div></div>';
      const meta = pack
        ? {
            starters: (venue === 'away' ? pack.away : pack.home) || [],
            bench: (venue === 'away' ? pack.awayBench : pack.homeBench) || [],
            form: pastForm,
            coach: pastCoach || { name: '', href: '' },
            score: (row && row.score) || '',
            scoreTitle: row ? cmpMatchupText(row) : '',
            unit: pack.unit || '万欧元',
            formChanged: formCh,
            coachChanged: coachCh,
            curForm: base.form || '',
            curCoach: (base.coach && base.coach.name) || '',
          }
        : null;
      if (!pack) {
        return {
          cap: cap,
          pitch: '<div class="tm-lv-cmp-wait">正在读取阵容…</div>',
          news: '',
          bench: '',
          pastSet: {},
          meta: null,
        };
      }
      let cols = orientCmpCols(venue === 'away' ? pack.awayCols : pack.homeCols, side, venue);
      if (meta) meta.lines = cmpLinesFromCols(cols, side === 'home');
      const pastXi = (venue === 'away' ? pack.away : pack.home) || [];
      const pastBench = (venue === 'away' ? pack.awayBench : pack.homeBench) || [];
      if (!pastXi.length) {
        return {
          cap: cap,
          pitch: '<div class="tm-lv-cmp-wait">这场没有首发</div>',
          news: '',
          bench: '',
          pastSet: {},
          meta: meta,
        };
      }
      const curXi = currentCmpXi(side);
      const curBench = currentCmpBench(side);
      const teamId = (cmpPack[side] && cmpPack[side].teamId) || '';
      const hurt = currentCmpHurt(side);
      const curXiSet = cmpIdSet(curXi);
      const curBenchSet = cmpIdSet(curBench);
      const hurtSet = cmpIdSet(hurt);
      const pastSet = cmpIdSet(pastXi);
      const n = cols.length || 1;
      const colW = n <= 5 ? 100 : 500 / n;
      const pitch = withGoalRanks(goalCountEntries(pastXi), function () {
        return (cols || [])
          .map(function (col, i) {
            return (
              '<div class="tm-lv-cmp-col" style="left:' +
              i * colW +
              'px;width:' +
              colW +
              'px;top:' +
              Math.max(0, (480 - ((col.players || []).length * 95 - 15)) / 2) +
              'px">' +
              col.players
                .map(function (player) {
                  return cmpPitchCard(player, cmpXiMark(player, curXiSet, hurtSet), teamId);
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
      });
      const added = curXi.filter(function (player) {
        return player.id && !pastSet[player.id];
      });
      const squadEntries = goalCountEntries(pastXi.concat(pastBench).concat(added));
      const news = withGoalRanks(squadEntries, function () {
        return added.length
          ? added
              .map(function (player) {
                return cmpBenchCard(player, { cls: 'new', tag: '新' }, side, teamId);
              })
              .join('')
          : '';
      });
      const bench = withGoalRanks(squadEntries, function () {
        return pastBench.length
          ? pastBench
              .map(function (player) {
                return cmpBenchCard(player, cmpBenchMark(player, curXiSet, curBenchSet, hurtSet), side, teamId);
              })
              .join('')
          : '<span class="tm-lv-cmp-empty">那场没有替补</span>';
      });
      return { cap: cap, pitch: pitch, news: news, bench: bench, pastSet: pastSet, meta: meta };
    }
    const home = sideBlock('home');
    const away = sideBlock('away');
    const plain = { cls: 'keep', tag: '' };
    function colsHtml(cols, renderPlayer) {
      const n = (cols && cols.length) || 1;
      const colW = n <= 5 ? 100 : 500 / n;
      return (cols || [])
        .map(function (col, i) {
          return (
            '<div class="tm-lv-cmp-col" style="left:' +
            i * colW +
            'px;width:' +
            colW +
            'px;top:' +
            Math.max(0, (480 - ((col.players || []).length * 95 - 15)) / 2) +
            'px">' +
            (col.players || []).map(renderPlayer).join('') +
            '</div>'
          );
        })
        .join('');
    }
    function fieldHtml(homeInner, awayInner, overlay) {
      return (
        '<div class="tm-lv-cmp-scale"><div class="tm-lv-cmp-field">' +
        (overlay || '') +
        '<div class="tm-lv-cmp-half tm-lv-cmp-half-home">' +
        homeInner +
        '</div><div class="tm-lv-cmp-half tm-lv-cmp-half-away">' +
        awayInner +
        '</div></div></div>'
      );
    }
    function benchHtml(homeCards, awayCards) {
      return (
        '<div class="tm-lv-cmp-subs"><div class="tm-lv-cmp-subs-side">' +
        homeCards +
        '</div><div class="tm-lv-cmp-subs-mid">替补</div><div class="tm-lv-cmp-subs-side">' +
        awayCards +
        '</div></div>'
      );
    }
    const curHomeCols = currentCmpColumns('home');
    const curAwayCols = currentCmpColumns('away');
    function curXiMark(player, pastSet) {
      const hasPast = pastSet && Object.keys(pastSet).length;
      if (!hasPast || !player.id || pastSet[player.id]) return plain;
      return { cls: 'new', tag: '新' };
    }
    const curHomeMeta = currentSideMeta('home');
    const curAwayMeta = currentSideMeta('away');
    const curField = fieldHtml(
      withGoalRanks(goalCountEntries(playersInCols(curHomeCols)), function () {
        return colsHtml(curHomeCols, function (player) {
          return cmpPitchCard(player, curXiMark(player, home.pastSet), cmpPack.home.teamId);
        });
      }),
      withGoalRanks(goalCountEntries(playersInCols(curAwayCols)), function () {
        return colsHtml(curAwayCols, function (player) {
          return cmpPitchCard(player, curXiMark(player, away.pastSet), cmpPack.away.teamId);
        });
      }),
      cmpMidHtml(curHomeMeta, curAwayMeta, { singleScore: true }) +
        cmpCoachLineHtml(curHomeMeta, curAwayMeta, {}) +
        cmpCornerBarsHtml(curHomeMeta, curAwayMeta) +
        cmpGoalSums()
    );
    const curHomeSquad = currentCmpXi('home').concat(currentCmpBench('home'));
    const curAwaySquad = currentCmpXi('away').concat(currentCmpBench('away'));
    const curBench = benchHtml(
      withGoalRanks(goalCountEntries(curHomeSquad), function () {
        return currentCmpBench('home')
          .map(function (player) {
            return cmpBenchCard(player, plain, 'home', cmpPack.home.teamId);
          })
          .join('');
      }),
      withGoalRanks(goalCountEntries(curAwaySquad), function () {
        return currentCmpBench('away')
          .map(function (player) {
            return cmpBenchCard(player, plain, 'away', cmpPack.away.teamId);
          })
          .join('');
      })
    );
    const curCap =
      '<div class="tm-lv-cmp-cap"><b>本场</b> ' +
      escHtml(cmpPack.home.name) +
      ' ' +
      escHtml(currentCmpForm('home') || '') +
      ' · ' +
      escHtml(cmpPack.away.name) +
      ' ' +
      escHtml(currentCmpForm('away') || '') +
      '</div>';
    board.innerHTML =
      '<div class="tm-lv-cmp-legend"><span><i class="keep"></i>本场仍在</span><span><i class="miss"></i>本场没上</span><span><i class="hurt"></i>伤停</span><span><i class="up"></i>替补升首发</span><span><i class="new"></i>本场新首发</span></div>' +
      '<div class="tm-lv-cmp-pair">' +
      '<section class="tm-lv-cmp-pane"><h4>本场</h4><div class="tm-lv-cmp-capslot">' +
      curCap +
      '</div>' +
      curField +
      curBench +
      '</section>' +
      '<section class="tm-lv-cmp-pane"><h4>拼成</h4><div class="tm-lv-cmp-capslot"><div class="tm-lv-cmp-caps">' +
      home.cap +
      away.cap +
      '</div></div>' +
      fieldHtml(
        home.pitch,
        away.pitch,
        (function () {
          const flags = {
            homeCoach: !!(home.meta && home.meta.coachChanged),
            awayCoach: !!(away.meta && away.meta.coachChanged),
            homeForm: !!(home.meta && home.meta.formChanged),
            awayForm: !!(away.meta && away.meta.formChanged),
            homeCurForm: (home.meta && home.meta.curForm) || '',
            awayCurForm: (away.meta && away.meta.curForm) || '',
          };
          return (
            cmpMidHtml(home.meta, away.meta, flags) +
            cmpCoachLineHtml(home.meta, away.meta, flags) +
            cmpCornerBarsHtml(home.meta, away.meta) +
            cmpGoalSums()
          );
        })()
      ) +
      benchHtml(home.bench, away.bench) +
      '<div class="tm-lv-cmp-fresh"><div>' +
      (home.news ? '<b>本场新首发</b>' + home.news : '') +
      '</div><div>' +
      (away.news ? '<b>本场新首发</b>' + away.news : '') +
      '</div></div>' +
      '</section></div>';
    fitCmpField(board);
    noteCmpGoalPaint();
    syncGoalToggle();
    if (pageAcceptsSynth()) applyCmpSynthToPage();
  }

  function synthPlayHtml(p, teamId) {
    const id = String(p.id || '');
    const img = p.img || PITCH_NOPHOTO;
    const bday = birthdayKey(p.bday);
    const val = Number.isFinite(p.value) ? String(p.value) : '';
    return (
      '<div class="play" data-tm-synth="1"' +
      (id ? ' onmouseover="setImgUrl(' + id + ')"' : '') +
      '><span><div class="headicon"><em class="num">' +
      escHtml(p.num || '') +
      ' </em><div class="headpic"><img src="' +
      escHtml(img) +
      '"></div></div><div class="name"><a href="//info.titan007.com/cn/team/player/' +
      escHtml(String(teamId || '0')) +
      '/' +
      id +
      '.html" target="_blank">' +
      escHtml(p.name || '') +
      '</a></div><ul><li class="icon" id="playerImg_' +
      id +
      '"></li>' +
      (p.name ? '<li>姓名：' + escHtml(p.name) + '</li>' : '') +
      (bday ? '<li>生日：' + escHtml(bday) + '</li>' : '') +
      (val ? '<li>身价：' + escHtml(val) + '(万欧元)</li>' : '') +
      '</ul></span><div id="playerTech_' +
      id +
      '"></div></div>'
    );
  }

  function synthColsHtml(cols, teamId) {
    return (cols || [])
      .map(function (col) {
        const n = (col.players || []).length;
        const top = Math.max(0, (480 - (n * 95 - 15)) / 2);
        return (
          '<div class="playBox" style="top: ' +
          top +
          'px;">' +
          (col.players || [])
            .map(function (p) {
              return synthPlayHtml(p, teamId);
            })
            .join('') +
          '</div>'
        );
      })
      .join('');
  }

  function synthBenchHtml(list, teamId) {
    return (list || [])
      .map(function (p) {
        const id = String(p.id || '');
        const bday = birthdayKey(p.bday);
        const val = Number.isFinite(p.value) ? String(p.value) : '';
        return (
          '<div class="play" data-tm-synth="1"><span><div class="name"><i>' +
          escHtml(p.num || '') +
          ' </i><a href="//info.titan007.com/cn/team/player/' +
          escHtml(String(teamId || '0')) +
          '/' +
          id +
          '.html" target="_blank">' +
          escHtml(p.name || '') +
          '</a></div><div class="eventicon" id="playerTech_' +
          id +
          '"></div><ul><li class="icon" id="playerImg_' +
          id +
          '"></li>' +
          (p.name ? '<li>姓名：' + escHtml(p.name) + '</li>' : '') +
          (bday ? '<li>生日：' + escHtml(bday) + '</li>' : '') +
          (val ? '<li>身价：' + escHtml(val) + '(万欧元)</li>' : '') +
          '</ul></span></div>'
        );
      })
      .join('');
  }

  function cmpSelectedSideCols(side) {
    const id = cmpSelected && cmpSelected[side];
    if (!id || !cmpPack) return null;
    const row = findCmpRow(side, id);
    const pack = cmpLineupCache[id];
    if (!pack || !row) return null;
    const venue = row.venue === 'away' ? 'away' : 'home';
    const cols = orientCmpCols(venue === 'away' ? pack.awayCols : pack.homeCols, side, venue);
    const coach = venue === 'away' ? pack.awayCoach : pack.homeCoach;
    return {
      cols: cols,
      form: venue === 'away' ? pack.awayForm : pack.homeForm,
      bench: (venue === 'away' ? pack.awayBench : pack.homeBench) || [],
      starters: (venue === 'away' ? pack.away : pack.home) || [],
      coach: coach || { name: '', href: '' },
      score: row.score || '',
      scoreTitle: cmpMatchupText(row),
      unit: pack.unit || '万欧元',
      teamId: cmpPack[side].teamId || '',
    };
  }

  function coachLinkHtml(coach) {
    if (!coach || !coach.name) return '';
    const label = '(主教练: ' + coach.name + ')';
    if (!coach.href) return escHtml(label);
    return (
      '<a class="coach" target="_blank" rel="noopener noreferrer" title="' +
      escHtml(coach.name) +
      '" href="' +
      escHtml(coach.href) +
      '">' +
      escHtml(label) +
      '</a>'
    );
  }

  function synthFlagHtml(on, text) {
    return on ? ' <em class="tm-lv-synth-flag">' + escHtml(text) + '</em>' : '';
  }

  function applyCmpSynthToPage() {
    if (!cmpSelected || !cmpSelected.home || !cmpSelected.away) return;
    rememberPageLineup();
    const home = cmpSelectedSideCols('home');
    const away = cmpSelectedSideCols('away');
    if (!home || !away || !home.cols.length || !away.cols.length) return;
    const box = document.getElementById('matchBox2');
    if (!box) return;
    const plays = box.querySelector('.plays');
    const homeRoot = plays && plays.querySelector('.home');
    const guestRoot = plays && plays.querySelector('.guest');
    const backup = box.querySelector('.backupPlay2');
    const homeBench = backup && backup.querySelector('.home');
    const guestBench = backup && backup.querySelector('.guest');
    if (!homeRoot || !guestRoot) return;
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      homeRoot.innerHTML = synthColsHtml(home.cols, home.teamId);
      guestRoot.innerHTML = synthColsHtml(away.cols, away.teamId);
      if (homeBench) homeBench.innerHTML = synthBenchHtml(home.bench, home.teamId);
      if (guestBench) guestBench.innerHTML = synthBenchHtml(away.bench, away.teamId);
      if (backup && ((home.bench && home.bench.length) || (away.bench && away.bench.length))) {
        backup.style.display = 'block';
      }
      box.dataset.tmLvSynth = '1';
      const snap = pageLineupSnap || {};
      const homeFormCh = !!(home.form && snap.homeForm && home.form !== snap.homeForm);
      const awayFormCh = !!(away.form && snap.awayForm && away.form !== snap.awayForm);
      const homeCoachCh = coachChanged(home.coach && home.coach.name, snap.homeCoach && snap.homeCoach.name);
      const awayCoachCh = coachChanged(away.coach && away.coach.name, snap.awayCoach && snap.awayCoach.name);
      const homeN = document.querySelector('.homeN');
      const guestN = document.querySelector('.guestN');
      if (homeN) {
        const a = homeN.querySelector('a:not(.coach)');
        homeN.innerHTML =
          (a ? a.outerHTML : escHtml(cmpPack.home.name)) +
          ' ' +
          escHtml(home.form || '') +
          synthFlagHtml(homeFormCh, '变阵') +
          coachLinkHtml(home.coach) +
          synthFlagHtml(homeCoachCh, '换帅');
      }
      if (guestN) {
        const a = guestN.querySelector('a:not(.coach)');
        guestN.innerHTML =
          coachLinkHtml(away.coach) +
          synthFlagHtml(awayCoachCh, '换帅') +
          (a ? a.outerHTML : escHtml(cmpPack.away.name)) +
          ' ' +
          escHtml(away.form || '') +
          synthFlagHtml(awayFormCh, '变阵');
      }
    } finally {
      refreshing = prevRefreshing;
    }
    closeCmpModal();
    scheduleRefresh();
  }

  function fitCmpField(board) {
    if (!board) return;
    board.querySelectorAll('.tm-lv-cmp-scale').forEach(function (wrap) {
      const field = wrap.querySelector('.tm-lv-cmp-field');
      if (!field) return;
      const w = wrap.clientWidth;
      if (!w) return;
      const s = w / 1040;
      field.style.transform = 'scale(' + s + ')';
      wrap.style.height = Math.ceil(510 * s) + 'px';
    });
  }

  function renderCmpLists() {
    const modal = document.getElementById('tm-lv-cmp');
    if (!modal || !cmpPack) return;
    const leagueTitle = currentLeagueTitle();
    ['home', 'away'].forEach(function (side) {
      const sec = modal.querySelector('[data-side="' + side + '"]');
      if (!sec) return;
      const info = cmpPack[side];
      const mode = info.venue === 'away' ? 'away' : 'home';
      const modeName = mode === 'away' ? '客场' : '主场';
      const leagueMode = info.leagueVenue === 'away' ? 'away' : 'home';
      const leagueModeName = leagueMode === 'away' ? '客场' : '主场';
      sec.querySelector('h3').textContent = info.name + ' · 近6个' + modeName;
      sec.querySelectorAll('.tm-lv-cmp-venue > .tm-lv-cmp-venue-btn[data-venue]').forEach(function (btn) {
        if (btn.closest('.tm-lv-cmp-league-block')) return;
        btn.classList.toggle('tm-lv-cmp-on', btn.getAttribute('data-venue') === mode);
      });
      const list = sec.querySelector('.tm-lv-cmp-list');
      if (!info.rows.length) {
        list.innerHTML = '<p class="tm-lv-cmp-empty">没有更早的' + modeName + '。</p>';
      } else {
        list.innerHTML = info.rows
          .map(function (row) {
            return cmpRowButtonHtml(side, row);
          })
          .join('');
      }
      const leagueHead = sec.querySelector('.tm-lv-cmp-league-h');
      if (leagueHead) {
        leagueHead.textContent =
          '同联赛 · ' + leagueTitle + ' · 近6个' + leagueModeName;
      }
      sec.querySelectorAll('[data-league-venue]').forEach(function (btn) {
        btn.classList.toggle('tm-lv-cmp-on', btn.getAttribute('data-league-venue') === leagueMode);
      });
      const leagueList = sec.querySelector('.tm-lv-cmp-league');
      if (leagueList) {
        if (!(info.leagueRows && info.leagueRows.length)) {
          leagueList.innerHTML =
            '<p class="tm-lv-cmp-empty">没有更早的' +
            escHtml(leagueTitle) +
            leagueModeName +
            '。</p>';
        } else {
          leagueList.innerHTML = info.leagueRows
            .map(function (row) {
              return cmpRowButtonHtml(side, row);
            })
            .join('');
        }
      }
      renderCmpCores(side);
    });
    const h2hList = modal.querySelector('.tm-lv-cmp-h2h');
    if (h2hList) {
      const h2h = cmpPack.h2h || [];
      if (!h2h.length) {
        h2hList.innerHTML = '<p class="tm-lv-cmp-empty">没有更早的同主客交锋。</p>';
      } else {
        h2hList.innerHTML = h2h
          .map(function (row) {
            return cmpH2hButtonHtml(row);
          })
          .join('');
      }
    }
    renderCmpBoard();
  }

  function scrollCmpToCompare() {
    if (!cmpSelected || !cmpSelected.home || !cmpSelected.away) return;
    const modal = document.getElementById('tm-lv-cmp');
    const box = modal && modal.querySelector('.tm-lv-cmp-box');
    if (!box || box.scrollTop < 24) return;
    box.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function prefetchCmpRows(rows) {
    const req = cmpReq;
    return cmpPool(rows, 3, function (row) {
      if (req !== cmpReq) return null;
      return loadCmpLineup(row.id).then(function () {
        if (req !== cmpReq) return;
        renderCmpLists();
      });
    });
  }

  function setCmpVenue(side, venue) {
    const info = cmpPack && cmpPack[side];
    if (!info || (venue !== 'home' && venue !== 'away') || info.venue === venue) return;
    info.venue = venue;
    info.rows = recentCmpMatches(info.all, info.teamId, venue);
    if (cmpSelected && cmpSelected[side] && !findCmpRow(side, cmpSelected[side])) {
      cmpSelected[side] = null;
    }
    renderCmpLists();
    prefetchCmpRows(info.rows);
  }

  function setCmpLeagueVenue(side, venue) {
    const info = cmpPack && cmpPack[side];
    if (!info || (venue !== 'home' && venue !== 'away') || info.leagueVenue === venue) return;
    info.leagueVenue = venue;
    info.leagueRows = recentCmpMatches(info.all, info.teamId, 'league', venue);
    if (cmpSelected && cmpSelected[side] && !findCmpRow(side, cmpSelected[side])) {
      cmpSelected[side] = null;
    }
    renderCmpLists();
    prefetchCmpRows(info.leagueRows);
  }

  function selectH2hRow(id) {
    const modal = document.getElementById('tm-lv-cmp');
    if (!modal || !cmpPack || !id) return;
    if (!cmpSelected) cmpSelected = { home: null, away: null };
    const on = cmpSelected.home === id && cmpSelected.away === id;
    cmpSelected.home = on ? null : id;
    cmpSelected.away = on ? null : id;
    renderCmpLists();
    if (!on) scrollCmpToCompare();
    if (on || cmpLineupCache[id]) return;
    loadCmpLineup(id)
      .then(function () {
        if (!document.getElementById('tm-lv-cmp') || document.getElementById('tm-lv-cmp').hidden) return;
        renderCmpLists();
      })
      .catch(function () {
        const board = modal.querySelector('.tm-lv-cmp-board');
        if (board) board.innerHTML = '<p class="tm-lv-cmp-empty">读取那场阵容失败。</p>';
      });
  }

  function selectCmpRow(side, id) {
    const modal = document.getElementById('tm-lv-cmp');
    if (!modal || !cmpPack) return;
    if (!cmpSelected) cmpSelected = { home: null, away: null };
    cmpSelected[side] = cmpSelected[side] === id ? null : id;
    renderCmpLists();
    scrollCmpToCompare();
    const selectedId = cmpSelected[side];
    if (!selectedId || cmpLineupCache[selectedId]) return;
    loadCmpLineup(selectedId)
      .then(function () {
        if (!document.getElementById('tm-lv-cmp') || document.getElementById('tm-lv-cmp').hidden) return;
        renderCmpLists();
      })
      .catch(function () {
        const board = modal.querySelector('.tm-lv-cmp-board');
        if (board) board.innerHTML = '<p class="tm-lv-cmp-empty">读取那场阵容失败。</p>';
      });
  }

  function ensureCmpModal() {
    let modal = document.getElementById('tm-lv-cmp');
    if (
      modal &&
      (!modal.querySelector('[data-league-venue]') ||
        !modal.querySelector('.tm-lv-cmp-h2h') ||
        !modal.querySelector('.tm-lv-cmp-tools'))
    ) {
      modal.remove();
      modal = null;
    }
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'tm-lv-cmp';
    modal.className = 'tm-lv-cmp';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="tm-lv-cmp-mask"></div>' +
      '<div class="tm-lv-cmp-box" role="dialog" aria-label="近6场首发对比">' +
      '<header><b>近6场首发对比</b><span>上表、下表可分别切主客场；下表仅同联赛。底部是同主客交锋，点一场会同时选中两边。左边是本场，右边是选中比赛拼成的阵容。拼成图中间对照身价、均龄、主教练、比分，并标出是否换帅、是否变阵。</span><button type="button" class="tm-lv-cmp-x">关闭</button></header>' +
      '<div class="tm-lv-cmp-tools"><button type="button" class="tm-lv-goal-btn tm-lv-cmp-goal" aria-label="显示进球">' +
      BALL_ICON +
      '<span>进球</span></button><span class="tm-lv-cmp-goal-hint">左击：全部赛事进球。右击：只显示本场相同联赛。</span></div>' +
      '<div class="tm-lv-cmp-board"><p class="tm-lv-cmp-empty">左右各选一场后，才并排显示本场和拼成的首发图。</p></div>' +
      '<div class="tm-lv-cmp-cols">' +
      '<section data-side="home"><div class="tm-lv-cmp-head"><h3>主队</h3><div class="tm-lv-cmp-venue"><button type="button" class="tm-lv-cmp-venue-btn tm-lv-cmp-on" data-venue="home">主场</button><button type="button" class="tm-lv-cmp-venue-btn" data-venue="away">客场</button></div></div><div class="tm-lv-cmp-core"></div><div class="tm-lv-cmp-list"></div><div class="tm-lv-cmp-league-block"><div class="tm-lv-cmp-league-head"><h4 class="tm-lv-cmp-league-h">同联赛</h4><div class="tm-lv-cmp-venue"><button type="button" class="tm-lv-cmp-venue-btn tm-lv-cmp-on" data-league-venue="home">主场</button><button type="button" class="tm-lv-cmp-venue-btn" data-league-venue="away">客场</button></div></div><div class="tm-lv-cmp-league"></div></div></section>' +
      '<section data-side="away"><div class="tm-lv-cmp-head"><h3>客队</h3><div class="tm-lv-cmp-venue"><button type="button" class="tm-lv-cmp-venue-btn" data-venue="home">主场</button><button type="button" class="tm-lv-cmp-venue-btn tm-lv-cmp-on" data-venue="away">客场</button></div></div><div class="tm-lv-cmp-core"></div><div class="tm-lv-cmp-list"></div><div class="tm-lv-cmp-league-block"><div class="tm-lv-cmp-league-head"><h4 class="tm-lv-cmp-league-h">同联赛</h4><div class="tm-lv-cmp-venue"><button type="button" class="tm-lv-cmp-venue-btn" data-league-venue="home">主场</button><button type="button" class="tm-lv-cmp-venue-btn tm-lv-cmp-on" data-league-venue="away">客场</button></div></div><div class="tm-lv-cmp-league"></div></div></section>' +
      '</div>' +
      '<div class="tm-lv-cmp-h2h-block"><div class="tm-lv-cmp-league-head"><h4 class="tm-lv-cmp-h2h-h">同主客交锋 · 近6场</h4><span>本场主队作主、客队作客。点一场，两边都用这场首发。</span></div><div class="tm-lv-cmp-h2h"></div></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener(
      'wheel',
      function (e) {
        const box = modal.querySelector('.tm-lv-cmp-box');
        if (box && box.contains(e.target)) return;
        e.preventDefault();
      },
      { passive: false }
    );
    modal.querySelector('.tm-lv-cmp-mask').addEventListener('click', closeCmpModal);
    modal.querySelector('.tm-lv-cmp-x').addEventListener('click', closeCmpModal);
    modal.addEventListener(
      'error',
      function (e) {
        const img = e.target;
        if (!img || !img.classList || !img.classList.contains('tm-lv-cmp-photo-img')) return;
        if (img.getAttribute('src') === PITCH_NOPHOTO) return;
        img.src = PITCH_NOPHOTO;
      },
      true
    );
    modal.addEventListener('click', function (e) {
      const goalBtn = e.target.closest && e.target.closest('.tm-lv-cmp-goal');
      if (goalBtn) {
        e.preventDefault();
        if (goalLoading) return;
        if (showGoals && !goalLeagueOnly) applyGoalMode(false, false);
        else applyGoalMode(true, false);
        return;
      }
      const leagueVenueBtn = e.target.closest && e.target.closest('[data-league-venue]');
      if (leagueVenueBtn) {
        const sec = leagueVenueBtn.closest('[data-side]');
        if (sec) setCmpLeagueVenue(sec.getAttribute('data-side'), leagueVenueBtn.getAttribute('data-league-venue'));
        return;
      }
      const venueBtn = e.target.closest && e.target.closest('.tm-lv-cmp-venue-btn[data-venue]');
      if (venueBtn) {
        const sec = venueBtn.closest('[data-side]');
        if (sec) setCmpVenue(sec.getAttribute('data-side'), venueBtn.getAttribute('data-venue'));
        return;
      }
      const btn = e.target.closest && e.target.closest('.tm-lv-cmp-row');
      if (!btn) return;
      if (btn.getAttribute('data-h2h') === '1') {
        selectH2hRow(btn.getAttribute('data-id'));
        return;
      }
      selectCmpRow(btn.getAttribute('data-side'), btn.getAttribute('data-id'));
    });
    modal.addEventListener('contextmenu', function (e) {
      const goalBtn = e.target.closest && e.target.closest('.tm-lv-cmp-goal');
      if (goalBtn) {
        e.preventDefault();
        e.stopPropagation();
        if (goalLoading) return;
        if (showGoals && goalLeagueOnly) applyGoalMode(false, false);
        else applyGoalMode(true, true);
        return;
      }
      const btn = e.target.closest && e.target.closest('.tm-lv-cmp-row');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      window.open('https://live.titan007.com/detail/' + id + 'cn.htm?lineup=1', '_blank', 'noopener');
    });
    return modal;
  }

  function openCmpModal() {
    const modal = ensureCmpModal();
    modal.hidden = false;
    syncGoalToggle();
    lockCmpPage();
    hideCmpChrome();
    const board = modal.querySelector('.tm-lv-cmp-board');
    if (board) board.innerHTML = '<p class="tm-lv-cmp-empty">左右各选一场后，才并排显示本场和拼成的首发图。</p>';
    modal.querySelectorAll('.tm-lv-cmp-list, .tm-lv-cmp-league, .tm-lv-cmp-h2h').forEach(function (el) {
      el.innerHTML = '<p class="tm-lv-cmp-empty">正在读取赛程…</p>';
    });
    modal.querySelectorAll('.tm-lv-cmp-core').forEach(function (el) {
      el.textContent = '';
    });
    const home = cmpTeamMeta('home');
    const away = cmpTeamMeta('away');
    if (!home.id || !away.id) {
      modal.querySelector('[data-side="home"] .tm-lv-cmp-list').innerHTML =
        '<p class="tm-lv-cmp-empty">未能识别两队。</p>';
      return;
    }
    cmpSelected = { home: null, away: null };
    const req = ++cmpReq;
    Promise.all([
      gmGetText('https://info.titan007.com/jsData/teamInfo/teamDetail/tdl' + home.id + '.js?version=' + dataJsVersion(0)),
      gmGetText('https://info.titan007.com/jsData/teamInfo/teamDetail/tdl' + away.id + '.js?version=' + dataJsVersion(0)),
    ])
      .then(function (pair) {
        if (req !== cmpReq) return;
        const homeRows = parseTeamCountJs(pair[0]);
        const awayRows = parseTeamCountJs(pair[1]);
        cmpPack = {
          home: {
            name: home.name,
            teamId: home.id,
            all: homeRows,
            venue: 'home',
            leagueVenue: 'home',
            rows: recentCmpMatches(homeRows, home.id, 'home'),
            leagueRows: recentCmpMatches(homeRows, home.id, 'league', 'home'),
          },
          away: {
            name: away.name,
            teamId: away.id,
            all: awayRows,
            venue: 'away',
            leagueVenue: 'away',
            rows: recentCmpMatches(awayRows, away.id, 'away'),
            leagueRows: recentCmpMatches(awayRows, away.id, 'league', 'away'),
          },
          h2h: recentH2hMatches(homeRows, awayRows, home.id, away.id),
        };
        renderCmpLists();
        return prefetchCmpRows(
          cmpPack.home.rows
            .concat(cmpPack.away.rows)
            .concat(cmpPack.home.leagueRows)
            .concat(cmpPack.away.leagueRows)
            .concat(cmpPack.h2h || [])
        );
      })
      .catch(function (err) {
        if (req !== cmpReq) return;
        const msg = (err && err.message) || '读取赛程失败';
        modal.querySelectorAll('.tm-lv-cmp-list, .tm-lv-cmp-league, .tm-lv-cmp-h2h').forEach(function (el) {
          el.innerHTML = '<p class="tm-lv-cmp-empty">' + escHtml(msg) + '</p>';
        });
      });
  }

  function toggleCmpModal(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const modal = document.getElementById('tm-lv-cmp');
    if (modal && !modal.hidden) {
      closeCmpModal();
      return;
    }
    openCmpModal();
  }

  function ensureCmpToggle() {
    ensureLineupChromeVisible();
    const title = lineupTitleEl();
    if (!title) return;
    if (getComputedStyle(title).position === 'static') title.style.position = 'relative';
    let btn = title.querySelector('.tm-lv-cmp-btn');
    if (!btn) {
      btn = document.createElement('span');
      btn.className = 'tm-lv-cmp-btn';
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.setAttribute('aria-label', '近6场首发对比');
      btn.textContent = CMP_ICON;
      btn.title = '近6场首发、替补对比：主客场列表 + 同联赛列表';
      title.appendChild(btn);
      btn.addEventListener('click', toggleCmpModal);
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        toggleCmpModal(e);
      });
    }
  }

  function shirtNo(playEl) {
    const el = playEl && (playEl.querySelector('.num') || playEl.querySelector('.name i'));
    return el ? String(el.textContent || '').replace(/\s+/g, '') : '';
  }

  function shortName(playEl) {
    const a = playEl && playEl.querySelector('.name a');
    if (!a) return '';
    return (a.getAttribute('title') || a.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function playerIdFromHref(a) {
    const m = ((a && a.getAttribute('href')) || '').match(/\/(\d+)\.html/i);
    return m ? m[1] : '';
  }

  /** 重要事件里的换人：4 换入、5 换出。主队图标在名字前，客队图标在名字后。 */
  function subInToOutMap() {
    const root = document.getElementById('teamEventDiv');
    const map = {};
    if (!root) return map;
    root.querySelectorAll('li').forEach(function (li) {
      if (!li.querySelector('img[src*="bf_img2/11.png"]')) return;
      li.querySelectorAll('.data > span').forEach(function (span) {
        const role = {};
        let pendingIcon = '';
        let pendingId = '';
        for (let i = 0; i < span.childNodes.length; i++) {
          const n = span.childNodes[i];
          if (!n || n.nodeType !== 1) continue;
          if (n.tagName === 'IMG') {
            const m = (n.getAttribute('src') || '').match(/bf_img2\/(\d+)\.png/);
            const kind = m && (m[1] === '4' || m[1] === '5') ? m[1] : '';
            if (!kind) continue;
            if (pendingId && !role[pendingId]) {
              role[pendingId] = kind;
              pendingId = '';
            } else {
              pendingIcon = kind;
            }
            continue;
          }
          if (n.tagName !== 'A') continue;
          const id = playerIdFromHref(n);
          if (!id) continue;
          if (pendingIcon) {
            role[id] = pendingIcon;
            pendingIcon = '';
          } else {
            pendingId = id;
          }
        }
        let inId = '';
        let outId = '';
        Object.keys(role).forEach(function (id) {
          if (role[id] === '4') inId = id;
          if (role[id] === '5') outId = id;
        });
        if (inId && outId) map[inId] = outId;
      });
    });
    return map;
  }

  function lineupPlayerIndex(box) {
    const map = {};
    box.querySelectorAll('.play').forEach(function (playEl) {
      const id = playerId(playEl);
      if (!id) return;
      map[id] = { num: shirtNo(playEl), name: shortName(playEl) };
    });
    return map;
  }

  function eventIconHtml(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.tm-lv-subout').forEach(function (n) {
      n.remove();
    });
    return clone.innerHTML;
  }

  /** 替补换入箭头右侧，浅色标出被换下的号码和名字。换上首发时不再标，避免白字盖住身价。 */
  function annotateSubOut(box) {
    if (!box) return;
    if (showPitchSubs) {
      box.querySelectorAll('.tm-lv-subout').forEach(function (el) {
        el.remove();
      });
      return;
    }
    const index = lineupPlayerIndex(box);
    const inToOut = subInToOutMap();
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      box.querySelectorAll('.backupPlay2 .eventicon img[src*="bf_img2/4.png"]').forEach(function (img) {
        const title = (img.getAttribute('title') || '') + (img.getAttribute('alt') || '');
        if (title && title.indexOf('换入') < 0) return;
        const playEl = img.closest && img.closest('.play');
        const inId = playEl && playerId(playEl);
        const outId = inId && inToOut[inId];
        const meta = outId && index[outId];
        let label = img.nextElementSibling;
        if (!(label && label.classList && label.classList.contains('tm-lv-subout'))) label = null;
        if (!meta || (!meta.num && !meta.name)) {
          if (label) label.remove();
          return;
        }
        const html =
          (meta.num ? '<span class="tm-lv-subout-num">' + escHtml(meta.num) + '</span>' : '') +
          '<span class="tm-lv-subout-name">' +
          escHtml(meta.name || '') +
          '</span>';
        if (!label) {
          label = document.createElement('span');
          label.className = 'tm-lv-subout';
          img.insertAdjacentElement('afterend', label);
        }
        if (label.getAttribute('data-out') !== outId || !label.querySelector('.tm-lv-subout-name')) {
          label.innerHTML = html;
          label.setAttribute('data-out', outId);
          label.title = '换下 ' + (meta.num ? meta.num + ' ' : '') + (meta.name || '');
        }
      });
    } finally {
      refreshing = prevRefreshing;
    }
  }

  function formatPlayerMetric(playEl, modeKey, unit) {
    const money = formatMoney(parseValueWan(playEl), unit);
    if (modeKey === 'age') {
      return formatAgeText(playEl);
    }
    if (modeKey === 'height') {
      const h = parseHeightCm(playEl);
      return Number.isFinite(h) ? Math.round(h) + 'cm' : '-';
    }
    if (modeKey === 'club') {
      const id = playerId(playEl);
      if (!id) return '-';
      const hit = clubState[id];
      if (!hit || hit.pending) return '…';
      return hit.name || '-';
    }
    if (valueWithAge) {
      return money + '/' + formatAgeText(playEl);
    }
    return money;
  }

  function normalizeTeamName(s) {
    return String(s || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, '')
      .replace(/\./g, '')
      .trim()
      .toLowerCase();
  }

  function isContinentAddr(addr) {
    return /^(欧洲|亚洲|非洲|北美洲|南美洲|大洋洲|中北美洲|中美洲)$/.test(
      String(addr || '').trim()
    );
  }

  function sideTeamId(selectors) {
    for (let i = 0; i < selectors.length; i++) {
      const a = document.querySelector(selectors[i]);
      if (!a) continue;
      const m = (a.getAttribute('href') || '').match(/\/Summary\/(\d+)\.html/i);
      if (m) return m[1];
    }
    return '';
  }

  function matchTeamIds() {
    return {
      home: sideTeamId([
        '.homeN a[href*="Summary/"]',
        '.home a[href*="Summary/"]',
        '#content .title .homeN a[href*="Summary/"]',
      ]),
      away: sideTeamId([
        '.guestN a[href*="Summary/"]',
        '.guest a[href*="Summary/"]',
        '#content .title .guestN a[href*="Summary/"]',
      ]),
    };
  }

  /** info 站球员 js 不带当前小时版本号会 404。 */
  function dataJsVersion(hourOffset) {
    const d = new Date(Date.now() + (hourOffset || 0) * 3600000);
    const p = function (n) {
      return (n < 10 ? '0' : '') + n;
    };
    return String(d.getFullYear()) + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours());
  }

  function playerJsUrl(playerId, hourOffset) {
    return (
      'https://info.titan007.com/jsData/playerInfo/player' +
      playerId +
      '.js?version=' +
      dataJsVersion(hourOffset)
    );
  }

  /** 在空白 iframe 里执行跨域 js，避免污染详情页全局变量。 */
  function loadJsInFrame(url, timeoutMs) {
    return new Promise(function (resolve) {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:absolute;width:0;height:0;border:0;';
      iframe.src = 'about:blank';
      document.documentElement.appendChild(iframe);
      let done = false;
      const timer = window.setTimeout(function () {
        finish(null);
      }, timeoutMs || 12000);
      function finish(val) {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        iframe.remove();
        resolve(val);
      }
      function start() {
        try {
          const doc = iframe.contentDocument;
          const script = doc.createElement('script');
          script.src = url;
          script.onload = function () {
            let snap = null;
            try {
              const w = iframe.contentWindow;
              snap = {
                teamDetail: (w && w.teamDetail) || null,
                nowTeamInfo: (w && w.nowTeamInfo) || null,
                transferInfo: (w && w.transferInfo) || null,
              };
            } catch (e) {}
            finish(snap);
          };
          script.onerror = function () {
            finish(null);
          };
          (doc.head || doc.documentElement).appendChild(script);
        } catch (e) {
          finish(null);
        }
      }
      start();
    });
  }

  function currentScheduleId() {
    if (typeof pageWin.scheduleID !== 'undefined' && pageWin.scheduleID) return String(pageWin.scheduleID);
    const m = location.pathname.match(/(\d{5,})/);
    return m ? m[1] : '';
  }

  function readForcedNationalIds() {
    try {
      const arr = JSON.parse(localStorage.getItem(FORCE_NATIONAL_KEY) || '[]');
      return Array.isArray(arr) ? arr.map(String) : [];
    } catch (e) {
      return [];
    }
  }

  function isRememberedNational() {
    const id = currentScheduleId();
    return !!(id && readForcedNationalIds().indexOf(id) >= 0);
  }

  function rememberForceNational() {
    const id = currentScheduleId();
    if (!id) return;
    const arr = readForcedNationalIds().filter(function (x) {
      return x !== id;
    });
    arr.push(id);
    while (arr.length > 40) arr.shift();
    try {
      localStorage.setItem(FORCE_NATIONAL_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function forceNationalMatch() {
    if (nationalForced && nationalMatch === true) return;
    nationalForced = true;
    nationalMatch = true;
    rememberForceNational();
    updatePanelModeChip();
    lastMetricSig = '';
    renderStarterMetrics();
  }

  function detectNationalMatch() {
    if (nationalForced) return Promise.resolve(true);
    if (nationalMatch !== null) return Promise.resolve(nationalMatch);
    if (nationalPromise) return nationalPromise;
    const ids = matchTeamIds();
    if (!ids.home || !ids.away) return Promise.resolve(false);
    nationalPromise = Promise.all([
      loadJsInFrame('https://info.titan007.com/jsData/teamInfo/teamDetail/tdl' + ids.home + '.js'),
      loadJsInFrame('https://info.titan007.com/jsData/teamInfo/teamDetail/tdl' + ids.away + '.js'),
    ])
      .then(function (wins) {
        if (nationalForced) return true;
        const flags = wins.map(function (w) {
          const td = w && w.teamDetail;
          return !!(td && isContinentAddr(td[15]));
        });
        if (wins.some(function (w) { return !w; })) {
          nationalPromise = null;
          return false;
        }
        nationalMatch = flags[0] && flags[1];
        return nationalMatch;
      })
      .catch(function () {
        nationalPromise = null;
        return false;
      });
    return nationalPromise;
  }

  function sideExcludeName(playEl) {
    const names = teamNames();
    if (playEl.closest && playEl.closest('.guest')) return names.away;
    if (playEl.closest && playEl.closest('.home')) return names.home;
    return '';
  }

  function pickClubName(nowTeamInfo, transferInfo, excludeTeamName) {
    const ex = normalizeTeamName(excludeTeamName);
    if (nowTeamInfo && nowTeamInfo.length) {
      for (let i = 0; i < nowTeamInfo.length; i++) {
        const name = String((nowTeamInfo[i] && nowTeamInfo[i][0]) || '').trim();
        if (!name || normalizeTeamName(name) === ex) continue;
        return name;
      }
    }
    if (transferInfo && transferInfo.length) {
      for (let i = transferInfo.length - 1; i >= 0; i--) {
        const row = transferInfo[i];
        if (!row || row.length < 8) continue;
        const toName = String(row[7] || row[8] || '').trim();
        if (!toName || normalizeTeamName(toName) === ex) continue;
        return toName;
      }
    }
    return '';
  }

  function readClubCacheMap() {
    try {
      const raw = localStorage.getItem(CLUB_CACHE_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function readCachedClubName(playerId) {
    const hit = readClubCacheMap()[playerId];
    if (!hit || Date.now() - hit.ts >= CLUB_CACHE_TTL_MS) return undefined;
    if (!hit.club || !hit.club.name) return undefined;
    return String(hit.club.name);
  }

  function writeCachedClubName(playerId, name) {
    try {
      const cache = readClubCacheMap();
      cache[playerId] = {
        club: name ? { name: name, href: null } : null,
        ts: Date.now(),
      };
      localStorage.setItem(CLUB_CACHE_KEY, JSON.stringify(cache));
    } catch (e) {}
  }

  function playerPageUrl(playEl, id) {
    const link = playEl.querySelector('a[href*="/player/"]');
    if (link) {
      let href = link.getAttribute('href') || '';
      if (href.indexOf('//') === 0) return 'https:' + href;
      if (href.indexOf('http') === 0) return href;
      if (href.charAt(0) === '/') return 'https://info.titan007.com' + href;
    }
    const ids = matchTeamIds();
    const teamId = playEl.closest && playEl.closest('.guest') ? ids.away : ids.home;
    if (!teamId || !id) return '';
    return 'https://info.titan007.com/cn/team/player/' + teamId + '/' + id + '.html';
  }

  function lineupClubTasks(box) {
    const tasks = [];
    const seen = {};
    if (!box) return tasks;
    box.querySelectorAll('.play').forEach(function (playEl) {
      const id = playerId(playEl);
      if (!id || seen[id] || clubState[id]) return;
      seen[id] = true;
      tasks.push({
        id: id,
        exclude: sideExcludeName(playEl),
        starter: !!(playEl.closest && playEl.closest('.plays')),
        away: !!(playEl.closest && playEl.closest('.guest')),
        pageUrl: playerPageUrl(playEl, id),
      });
    });
    return tasks;
  }

  function applyCachedClubs(tasks) {
    const pending = [];
    tasks.forEach(function (task) {
      const cached = readCachedClubName(task.id);
      if (cached === undefined) {
        clubState[task.id] = { pending: true, name: '' };
        pending.push(task);
        return;
      }
      clubState[task.id] = { pending: false, name: cached };
    });
    return pending;
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  function paintClubsIfNeeded() {
    if (currentMetricMode().key !== 'club') return;
    lastMetricSig = '';
    renderStarterMetrics();
  }

  function storeClubName(task, name) {
    if (!name) return false;
    clubState[task.id] = { pending: false, name: name };
    writeCachedClubName(task.id, name);
    paintClubsIfNeeded();
    return true;
  }

  function readClubFromWin(task, w) {
    const name = w ? pickClubName(w.nowTeamInfo, w.transferInfo, task.exclude) : '';
    return storeClubName(task, name);
  }

  /** 球员 js 在对应资料页被访问前会 404。no-cors 把页面请求发出去即可，读不到正文。 */
  function warmPlayerPage(url) {
    if (!url) return Promise.resolve();
    return new Promise(function (resolve) {
      const timer = window.setTimeout(resolve, 8000);
      fetch(url, { mode: 'no-cors', credentials: 'include' }).then(
        function () {
          window.clearTimeout(timer);
          resolve();
        },
        function () {
          window.clearTimeout(timer);
          resolve();
        }
      );
    });
  }

  function fetchClubOnce(task) {
    return loadJsInFrame(playerJsUrl(task.id, 0), 8000).then(function (w) {
      if (readClubFromWin(task, w)) return true;
      if (task.warmed) return false;
      task.warmed = true;
      return warmPlayerPage(task.pageUrl).then(function () {
        return loadJsInFrame(playerJsUrl(task.id, 0), 8000);
      }).then(function (w2) {
        return readClubFromWin(task, w2);
      });
    }, function () {
      return false;
    });
  }

  function clubsStillMissing(tasks) {
    return tasks.filter(function (task) {
      const hit = clubState[task.id];
      return !hit || !hit.name;
    });
  }

  /** 固定数量同时请求。谁先返回谁先显示，失败的先留着，交给后面补请求。 */
  function fetchPool(tasks, size, gapMs) {
    if (!tasks.length) return Promise.resolve(0);
    let index = 0;
    let filled = 0;
    function next() {
      if (index >= tasks.length) return Promise.resolve();
      const task = tasks[index];
      index += 1;
      const wait = index > size ? sleep(gapMs || 0) : Promise.resolve();
      return wait.then(function () {
        return fetchClubOnce(task);
      }).then(function (ok) {
        if (ok) filled += 1;
        return next();
      }, function () {
        return next();
      });
    }
    const workers = [];
    const n = Math.min(size, tasks.length);
    for (let i = 0; i < n; i++) workers.push(next());
    return Promise.all(workers).then(function () {
      return filled;
    });
  }

  function giveUpClubs(tasks) {
    tasks.forEach(function (task) {
      if (clubState[task.id] && clubState[task.id].name) return;
      clubState[task.id] = { pending: false, name: '' };
    });
    paintClubsIfNeeded();
  }

  /** 被限流的球员隔开再要。连续一轮一个都没补上就停，避免越请求越被拦。 */
  function refillClubs(tasks, round) {
    const left = clubsStillMissing(tasks);
    if (!left.length) return Promise.resolve();
    if (round >= 3) {
      giveUpClubs(left);
      return Promise.resolve();
    }
    return sleep(round ? 1500 : 800).then(function () {
      return fetchPool(left, 1, 450);
    }).then(function (filled) {
      if (!filled && round >= 1) {
        giveUpClubs(clubsStillMissing(tasks));
        return;
      }
      return refillClubs(tasks, round + 1);
    });
  }

  function zipSides(list) {
    const home = [];
    const away = [];
    list.forEach(function (task) {
      if (task.away) away.push(task);
      else home.push(task);
    });
    const out = [];
    const n = Math.max(home.length, away.length);
    for (let i = 0; i < n; i++) {
      if (home[i]) out.push(home[i]);
      if (away[i]) out.push(away[i]);
    }
    return out;
  }

  function fetchClubBatches(tasks) {
    const starters = [];
    const rest = [];
    tasks.forEach(function (task) {
      if (task.starter) starters.push(task);
      else rest.push(task);
    });
    const ordered = zipSides(starters).concat(zipSides(rest));
    return fetchPool(ordered, 1, 160).then(function () {
      return refillClubs(ordered, 0);
    });
  }

  function ensureClubs() {
    const box = document.getElementById('matchBox2');
    const tasks = lineupClubTasks(box);
    const pending = applyCachedClubs(tasks);
    if (currentMetricMode().key === 'club') {
      lastMetricSig = '';
      renderStarterMetrics();
    }
    if (!pending.length) return clubQueue;
    clubQueue = clubQueue
      .then(function () {
        return fetchClubBatches(pending);
      })
      .catch(function () {});
    return clubQueue;
  }

  function refreshNationalClubMode() {
    detectNationalMatch().then(function (isNational) {
      updatePanelModeChip();
      if (!isNational) return;
      if (metricModeKey === 'club') ensureClubs();
    });
  }

  function playerId(playEl) {
    const onmouseover = playEl.getAttribute('onmouseover') || '';
    let m = onmouseover.match(/setImgUrl\((\d+)\)/);
    if (m) return m[1];

    const link = playEl.querySelector('a[href*="/player/"]');
    if (link) {
      m = (link.getAttribute('href') || '').match(/\/player\/\d+\/(\d+)\.html/i);
      if (m) return m[1];
    }

    const tech = playEl.querySelector('[id^="playerTech_"]');
    if (tech) {
      m = tech.id.match(/playerTech_(\d+)/);
      if (m) return m[1];
    }

    const img = playEl.querySelector('[id^="playerImg_"]');
    if (img) {
      m = img.id.match(/playerImg_(\d+)/);
      if (m) return m[1];
    }
    return null;
  }

  function hasSubIn(playEl) {
    return !!playEl.querySelector('img[src*="bf_img2/4.png"]');
  }

  function collectPlayers(root) {
    if (!root) return [];
    const out = [];
    root.querySelectorAll('.play').forEach(function (playEl) {
      const val = parseValueWan(playEl);
      const id = playerId(playEl);
      if (!Number.isFinite(val) || !id) return;
      out.push({ id: id, val: val, subIn: hasSubIn(playEl) });
    });
    return out;
  }

  function dedupePlayers(list) {
    const map = new Map();
    list.forEach(function (p) {
      map.set(p.id, p);
    });
    return Array.from(map.values());
  }

  function sumValues(list) {
    return list.reduce(function (s, p) {
      return s + p.val;
    }, 0);
  }

  /** 首发平均年龄：按比赛日计整岁，无生日的不计。 */
  function starterAgeStat(root) {
    const asOf = matchAsOfDate();
    let sum = 0;
    let n = 0;
    if (root) {
      root.querySelectorAll('.play').forEach(function (playEl) {
        const age = calcAge(parseBirthday(playEl), asOf);
        if (!Number.isFinite(age)) return;
        sum += age;
        n += 1;
      });
    }
    return { avg: n ? sum / n : null, n: n };
  }

  function formatAvgAge(stat) {
    if (!stat || !Number.isFinite(stat.avg)) return '-';
    return stat.avg.toFixed(1);
  }

  function detectUnit(box) {
    const sample = box.querySelector('.play');
    if (sample) {
      const unit = parseValueUnit(sample);
      if (unit) return unit;
    }
    return '万英镑';
  }

  function parseFormationStr(isHome) {
    const box = document.getElementById('matchBox2');
    const scope = box
      ? box.closest('#matchData, #content, .content') || document
      : document;
    const el = scope.querySelector(isHome ? '.homeN' : '.guestN');
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.coach').forEach(function (c) {
      c.remove();
    });
    const m = (clone.textContent || '').replace(/\s+/g, ' ').match(/(\d(?:-\d){1,5})/);
    return m ? m[1] : '';
  }

  /** 源站主教练链接无 target，点击会离开当前 detail 页。改为新开页面。 */
  function coachPageUrl(a) {
    const href = (a.getAttribute('href') || '').trim();
    if (!href || href === '#' || /^javascript:/i.test(href)) return '';
    try {
      return new URL(href, location.href).href;
    } catch (e) {
      return '';
    }
  }

  function stampCoachNewPage(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('a.coach[href]').forEach(function (a) {
      if (!coachPageUrl(a)) return;
      if (a.getAttribute('target') !== '_blank') a.setAttribute('target', '_blank');
      const rel = a.getAttribute('rel') || '';
      if (!/\bnoopener\b/.test(rel)) {
        a.setAttribute('rel', (rel + ' noopener noreferrer').trim());
      }
    });
  }

  function bindCoachNewPage() {
    if (coachNewPageBound) return;
    coachNewPageBound = true;
    document.addEventListener(
      'click',
      function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target && e.target.closest && e.target.closest('a.coach');
        if (!a) return;
        const url = coachPageUrl(a);
        if (!url) return;
        e.preventDefault();
        e.stopPropagation();
        window.open(url, '_blank', 'noopener,noreferrer');
      },
      true
    );
  }

  const QUICK_PANEL_ID = 'tm-team-quick-panel';

  function firstSideCoachUrl(selectors) {
    for (let i = 0; i < selectors.length; i++) {
      const url = coachPageUrl(document.querySelector(selectors[i]));
      if (url && /\/team\/coach\//i.test(url)) return url;
    }
    return '';
  }

  function openBothCoachPages() {
    const awayUrl = firstSideCoachUrl([
      '.guestN a.coach',
      '.guest a.coach',
      '#content .title .guestN a.coach',
    ]);
    const homeUrl = firstSideCoachUrl([
      '.homeN a.coach',
      '.home a.coach',
      '#content .title .homeN a.coach',
    ]);
    const urls = [];
    if (awayUrl) urls.push(awayUrl);
    if (homeUrl && homeUrl !== awayUrl) urls.push(homeUrl);
    if (urls.length < 2) {
      alert('未能识别两队主教练链接，无法打开主教练页面。');
      return;
    }
    urls.forEach(function (url) {
      window.open(url, '_blank');
    });
  }

  function quickButtonLabel(btn) {
    const label = btn.querySelector('.label');
    return label ? (label.textContent || '').replace(/\s+/g, '') : '';
  }

  /** 右侧快捷栏来自另一支旧脚本时，把主教练插到球员身价上面，并重排 F1–F5。 */
  function installQuickCoachButton() {
    const panel = document.getElementById(QUICK_PANEL_ID);
    if (!panel) return false;
    if (panel.getAttribute('data-tm-lv-coach') === '1') return true;

    const buttons = panel.querySelectorAll('.tm-btn');
    if (!buttons.length) return false;

    let hasCoach = false;
    let valueBtn = null;
    for (let i = 0; i < buttons.length; i++) {
      const label = quickButtonLabel(buttons[i]);
      if (label === '主教练') hasCoach = true;
      if (label === '球员身价') valueBtn = buttons[i];
    }
    if (hasCoach) {
      panel.setAttribute('data-tm-lv-coach', '1');
      return true;
    }
    if (!valueBtn) return false;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tm-btn';
    btn.title = '先打开客队、再打开主队主教练 (F2)';
    btn.innerHTML = '<span class="hotkey">F2</span><span class="label">主教练</span>';
    btn.addEventListener('click', openBothCoachPages);
    valueBtn.parentNode.insertBefore(btn, valueBtn);

    const order = ['历史排名', '主教练', '球员身价', '球员数据', '联赛排名'];
    const byLabel = {};
    panel.querySelectorAll('.tm-btn').forEach(function (b) {
      byLabel[quickButtonLabel(b)] = b;
    });
    order.forEach(function (label, i) {
      const b = byLabel[label];
      if (!b) return;
      const key = 'F' + (i + 1);
      const hotkey = b.querySelector('.hotkey');
      if (hotkey) hotkey.textContent = key;
      const title = b.getAttribute('title') || '';
      if (/\(F\d\)/.test(title)) b.title = title.replace(/\(F\d\)/, '(' + key + ')');
      panel.appendChild(b);
    });

    panel.setAttribute('data-tm-lv-coach', '1');
    quickCoachOwned = true;
    return true;
  }

  function bindQuickCoachHotkey() {
    document.addEventListener(
      'keydown',
      function (e) {
        if (!quickCoachOwned) return;
        if (!/^F[1-5]$/.test(e.key)) return;
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const el = e.target;
        const tag = el && el.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (el && el.isContentEditable)
        ) {
          return;
        }
        const panel = document.getElementById(QUICK_PANEL_ID);
        if (!panel) return;
        const buttons = panel.querySelectorAll('.tm-btn');
        let target = null;
        for (let i = 0; i < buttons.length; i++) {
          const hotkey = buttons[i].querySelector('.hotkey');
          if (hotkey && (hotkey.textContent || '').trim() === e.key) {
            target = buttons[i];
            break;
          }
        }
        if (!target) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        target.click();
      },
      true
    );
  }

  function watchQuickCoachButton() {
    bindQuickCoachHotkey();
    let tries = 0;
    const timer = window.setInterval(function () {
      tries += 1;
      if (installQuickCoachButton() || tries >= 40) window.clearInterval(timer);
    }, 300);
  }

  function sidePlayBoxes(sideRoot) {
    if (!sideRoot) return [];
    const out = [];
    for (let i = 0; i < sideRoot.children.length; i++) {
      const el = sideRoot.children[i];
      if (
        el.classList &&
        el.classList.contains('playBox') &&
        el.querySelector('.play')
      ) {
        out.push(el);
      }
    }
    return out;
  }

  function sameSizeList(a, b) {
    return (
      a.length === b.length &&
      a.every(function (v, i) {
        return v === b[i];
      })
    );
  }

  function shouldReverseLineBoxes(boxes, isHome, formationStr) {
    const sizes = boxes.map(function (b) {
      return b.querySelectorAll('.play').length;
    });
    const parts = String(formationStr || '')
      .split('-')
      .map(function (n) {
        return parseInt(n, 10);
      })
      .filter(function (n) {
        return n > 0;
      });
    if (parts.length && sizes.length === parts.length + 1) {
      const fromBack = [1].concat(parts);
      const fromFront = fromBack.slice().reverse();
      if (sameSizeList(sizes, fromFront) && !sameSizeList(sizes, fromBack)) {
        return true;
      }
      if (sameSizeList(sizes, fromBack)) return false;
    }
    return !isHome;
  }

  /** 主队 playBox 从左到右：门将 → 后卫 → [中场…] → 前锋；客队相反。多列中场合并为一条中场线。 */
  function groupLineBoxes(sideRoot, isHome, formationStr) {
    const boxes = sidePlayBoxes(sideRoot);
    const ordered = shouldReverseLineBoxes(boxes, isHome, formationStr)
      ? boxes.slice().reverse()
      : boxes.slice();
    const g = { gk: [], def: [], mid: [], fw: [] };
    if (!ordered.length) return g;
    g.gk = [ordered[0]];
    if (ordered.length === 1) return g;
    g.fw = [ordered[ordered.length - 1]];
    if (ordered.length === 2) return g;
    if (ordered.length === 3) {
      g.def = [ordered[1]];
      return g;
    }
    g.def = [ordered[1]];
    g.mid = ordered.slice(2, -1);
    return g;
  }

  function packLineBoxes(boxes) {
    const players = [];
    let n = 0;
    (boxes || []).forEach(function (b) {
      n += b.querySelectorAll('.play').length;
      players.push.apply(players, collectPlayers(b));
    });
    return { val: sumValues(dedupePlayers(players)), n: n };
  }

  function summarizeLines(sideRoot, isHome) {
    const formation = parseFormationStr(isHome);
    const grouped = groupLineBoxes(sideRoot, isHome, formation);
    return {
      formation: formation,
      gk: packLineBoxes(grouped.gk),
      def: packLineBoxes(grouped.def),
      mid: packLineBoxes(grouped.mid),
      fw: packLineBoxes(grouped.fw),
    };
  }

  /** 柱顶数值：只显示数量级（亿/万），不重复货币名；货币见标题栏「单位」 */
  function formatMoney(n, unit) {
    if (!Number.isFinite(n)) return '-';
    const scale = (unit || '万英镑').replace(/英镑|英磅|欧元|美元|美金/g, '') || '万';

    if (n >= 10000) {
      const yi = n / 10000;
      const num =
        yi >= 10
          ? yi.toFixed(1)
          : yi.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
      return num + '亿';
    }

    const num = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
    return num + scale;
  }

  /** 柱顶数字：「亿」单独缩小，其余场合仍用纯文本 */
  function moneyLabelHtml(n, unit) {
    const text = formatMoney(n, unit);
    const m = /^(.+?)(亿)$/.exec(text);
    if (!m) return escHtml(text);
    return escHtml(m[1]) + '<span class="tm-lv-unit">亿</span>';
  }

  /** 标题栏单位：显示货币（如英镑），而非单独的「万」 */
  function formatUnitLabel(unit) {
    const u = unit || '万英镑';
    if (/英镑|英磅/.test(u)) return '英镑';
    if (/欧元/.test(u)) return '欧元';
    if (/美元|美金/.test(u)) return '美元';
    return u;
  }

  function formatDiff(home, away, unit) {
    if (!Number.isFinite(home) || !Number.isFinite(away)) return '-';
    const d = home - away;
    if (Math.abs(d) < 0.05) return '持平';
    const sign = d > 0 ? '+' : '-';
    return sign + formatMoney(Math.abs(d), unit);
  }

  /** 身价倍数：较高一方相对较低一方，如「主 1.8倍」「客 3.2倍」 */
  function formatRatio(home, away) {
    if (!Number.isFinite(home) || !Number.isFinite(away)) {
      return { text: '-', side: '' };
    }
    if (home <= 0 && away <= 0) return { text: '-', side: '' };
    if (home <= 0) return { text: '客 ∞', side: 'a' };
    if (away <= 0) return { text: '主 ∞', side: 'h' };

    const lo = Math.min(home, away);
    const hi = Math.max(home, away);
    const r = hi / lo;
    if (r < 1.02) return { text: '持平', side: '' };

    const num =
      r >= 100
        ? r.toFixed(0)
        : r >= 10
          ? r.toFixed(1).replace(/\.0$/, '')
          : r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    if (home >= away) return { text: '主 ' + num + '倍', side: 'h' };
    return { text: '客 ' + num + '倍', side: 'a' };
  }

  function teamNames() {
    const box = document.getElementById('matchBox2');
    const scope = box ? box.closest('#matchData, #content, .content') || document : document;
    const homeEl = scope.querySelector(
      '.homeN a[href*="team/Summary"], .homeN a[href*="team/summary"]'
    );
    const awayEl = scope.querySelector(
      '.guestN a[href*="team/Summary"], .guestN a[href*="team/summary"]'
    );
    return {
      home:
        (homeEl && homeEl.textContent.trim()) ||
        (typeof pageWin.homeTeamName === 'string' && pageWin.homeTeamName) ||
        '主队',
      away:
        (awayEl && awayEl.textContent.trim()) ||
        (typeof pageWin.guestTeamName === 'string' && pageWin.guestTeamName) ||
        '客队',
    };
  }

  function computeStats() {
    const box = document.getElementById('matchBox2');
    if (!box) return null;

    const homeStarters = collectPlayers(box.querySelector('.plays .home'));
    const awayStarters = collectPlayers(box.querySelector('.plays .guest'));
    const homeBench = collectPlayers(box.querySelector('.backupPlay2 .home'));
    const awayBench = collectPlayers(box.querySelector('.backupPlay2 .guest'));
    const homeInjured = collectPlayers(box.querySelector('.hurtPlay .home'));
    const awayInjured = collectPlayers(box.querySelector('.hurtPlay .guest'));

    if (!homeStarters.length && !awayStarters.length) return null;

    const homeTotal = dedupePlayers(homeStarters.concat(homeBench, homeInjured));
    const awayTotal = dedupePlayers(awayStarters.concat(awayBench, awayInjured));
    const homeOnField = dedupePlayers(
      homeStarters.concat(homeBench.filter(function (p) {
        return p.subIn;
      }))
    );
    const awayOnField = dedupePlayers(
      awayStarters.concat(awayBench.filter(function (p) {
        return p.subIn;
      }))
    );

    return {
      unit: detectUnit(box),
      home: {
        total: sumValues(homeTotal),
        starter: sumValues(homeStarters),
        onField: sumValues(homeOnField),
        lines: summarizeLines(box.querySelector('.plays .home'), true),
        counts: {
          total: homeTotal.length,
          starter: homeStarters.length,
          onField: homeOnField.length,
        },
        age: starterAgeStat(box.querySelector('.plays .home')),
      },
      away: {
        total: sumValues(awayTotal),
        starter: sumValues(awayStarters),
        onField: sumValues(awayOnField),
        lines: summarizeLines(box.querySelector('.plays .guest'), false),
        counts: {
          total: awayTotal.length,
          starter: awayStarters.length,
          onField: awayOnField.length,
        },
        age: starterAgeStat(box.querySelector('.plays .guest')),
      },
    };
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  const CHART_BAR_MAX_PX = 96;
  const CHART_BAR_WIDTH_PX = 20;
  const CHART_BAR_GAP_PX = 4;
  const CHART_GROUP_GAP_PX = 8;
  const CHART_LABEL_TOP_PX = 16;

  function barHeightPx(value, max) {
    if (!Number.isFinite(value) || max <= 0) return 0;
    return Math.max(3, Math.round((value / max) * CHART_BAR_MAX_PX));
  }

  function barItemHtml(val, unit, px, kind, title) {
    const money = formatMoney(val, unit);
    const label = moneyLabelHtml(val, unit);
    const tip = title ? title + ' ' + money : money;
    return (
      '<div class="tm-lv-item">' +
      '<span class="tm-lv-vval-sizer" aria-hidden="true">' +
      label +
      '</span>' +
      '<div class="tm-lv-slot">' +
      '<span class="tm-lv-vval tm-lv-vval-' +
      kind +
      '" style="--bh:' +
      px +
      'px" title="' +
      escHtml(tip) +
      '">' +
      label +
      '</span>' +
      '<div class="tm-lv-vbar tm-lv-vbar-' +
      kind +
      '" style="height:' +
      px +
      'px" title="' +
      escHtml(tip) +
      '"></div></div></div>'
    );
  }

  function panelBodyHtml(stats) {
    const names = teamNames();
    const unit = stats.unit;
    const groups = [
      { label: '首发', key: 'starter', sub: '主首发 · 客首发' },
      { label: '上场', key: 'onField', sub: '首发+换入' },
      { label: '总身价', key: 'total', sub: '名单合计' },
    ];

    let globalMax = 0;
    groups.forEach(function (g) {
      globalMax = Math.max(globalMax, stats.home[g.key], stats.away[g.key]);
    });
    if (globalMax <= 0) globalMax = 1;

    const clusters = groups
      .map(function (g) {
        const h = stats.home[g.key];
        const a = stats.away[g.key];
        const hPx = barHeightPx(h, globalMax);
        const aPx = barHeightPx(a, globalMax);
        const ratio = formatRatio(h, a);
        const ratioClass =
          ratio.side === 'h'
            ? ' tm-lv-ratio-h'
            : ratio.side === 'a'
              ? ' tm-lv-ratio-a'
              : '';
        return (
          '<div class="tm-lv-cluster">' +
          '<div class="tm-lv-bars">' +
          barItemHtml(h, unit, hPx, 'h', names.home) +
          barItemHtml(a, unit, aPx, 'a', names.away) +
          '</div>' +
          '<div class="tm-lv-xlabel">' +
          escHtml(g.label) +
          '<span class="tm-lv-xsub">' +
          escHtml(g.sub) +
          '</span>' +
          '<span class="tm-lv-ratio' +
          ratioClass +
          '" title="身价倍数（较高方 / 较低方）">' +
          escHtml(ratio.text) +
          '</span></div></div>'
        );
      })
      .join('');

    return (
      '<div class="tm-lv-chart">' +
      '<div class="tm-lv-legend">' +
      '<span class="tm-lv-leg tm-lv-leg-home"><i></i>' +
      escHtml(names.home) +
      '（主）</span>' +
      '<span class="tm-lv-leg tm-lv-leg-away"><i></i>' +
      escHtml(names.away) +
      '（客）</span></div>' +
      ageLineHtml(stats, names) +
      '<div class="tm-lv-clusters">' +
      clusters +
      '</div></div>' +
      linesBlockHtml(stats, names, unit)
    );
  }

  function linesBlockHtml(stats, names, unit) {
    const h = stats.home && stats.home.lines;
    const a = stats.away && stats.away.lines;
    if (!h || !a) return '';

    const LINE_SEGS = [
      { key: 'gk', label: '门将', cls: 'gk' },
      { key: 'def', label: '后卫', cls: 'def' },
      { key: 'mid', label: '中场', cls: 'mid' },
      { key: 'fw', label: '前锋', cls: 'fw' },
    ];

    function segsOf(lines) {
      return LINE_SEGS.map(function (s) {
        const cell = lines[s.key] || { val: 0, n: 0 };
        return {
          key: s.key,
          label: s.label,
          cls: s.cls,
          val: cell.val || 0,
          n: cell.n || 0,
        };
      }).filter(function (s) {
        return s.n > 0 || s.val > 0;
      });
    }

    function sumSegs(segs) {
      return segs.reduce(function (t, s) {
        return t + s.val;
      }, 0);
    }

    const homeSegs = segsOf(h);
    const awaySegs = segsOf(a);
    if (!homeSegs.length && !awaySegs.length) return '';

    const homeTotal = sumSegs(homeSegs);
    const awayTotal = sumSegs(awaySegs);
    const maxTotal = Math.max(homeTotal, awayTotal, 1);

    const LINE_COLORS = {
      gk: '#fbbf24',
      def: '#34d399',
      mid: '#60a5fa',
      fw: '#fb7185',
    };

    function stackRowHtml(segs, total, kind, teamName) {
      const vbW = 1000;
      const vbH = 18;
      const barW = total > 0 ? Math.round((total / maxTotal) * vbW) : 0;
      let x = 0;
      const titles = [];
      const rects = segs
        .map(function (s) {
          if (!(s.val > 0) || !total) return '';
          let w = Math.round((s.val / total) * barW);
          if (w < 1) w = 1;
          if (x + w > barW) w = Math.max(0, barW - x);
          const left = x;
          x += w;
          const pct = (s.val / total) * 100;
          const title =
            (teamName || '') +
            ' ' +
            s.label +
            ' ' +
            formatMoney(s.val, unit) +
            '（' +
            s.n +
            '人，' +
            (pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)) +
            '%）';
          titles.push(s.label + ' ' + formatMoney(s.val, unit));
          return (
            '<rect x="' +
            left +
            '" y="0" width="' +
            w +
            '" height="' +
            vbH +
            '" fill="' +
            LINE_COLORS[s.cls] +
            '"><title>' +
            escHtml(title) +
            '</title></rect>'
          );
        })
        .join('');
      return (
        '<div class="tm-lv-stack-row">' +
        '<div class="tm-lv-stack-side tm-lv-stack-side-' +
        kind +
        '">' +
        (kind === 'h' ? '主' : '客') +
        '</div>' +
        '<div class="tm-lv-stack-track" title="' +
        escHtml((teamName || '') + ' ' + titles.join(' · ')) +
        '">' +
        '<svg class="tm-lv-stack-svg" viewBox="0 0 ' +
        vbW +
        ' ' +
        vbH +
        '" width="100%" height="' +
        vbH +
        '" preserveAspectRatio="none" style="display:block;width:100%;height:' +
        vbH +
        'px">' +
        '<rect x="0" y="0" width="' +
        vbW +
        '" height="' +
        vbH +
        '" fill="#eef2f7"></rect>' +
        rects +
        '</svg></div>' +
        '<div class="tm-lv-stack-total tm-lv-stack-total-' +
        kind +
        '">' +
        escHtml(formatMoney(total, unit)) +
        '</div></div>'
      );
    }

    const formH = h.formation || '';
    const formA = a.formation || '';
    const formText =
      formH && formA && formH !== formA
        ? formH + ' / ' + formA
        : formH || formA || '';

    const legend = LINE_SEGS.map(function (s) {
      return (
        '<span class="tm-lv-stack-leg"><b class="tm-lv-stack-' +
        s.cls +
        '"></b>' +
        escHtml(s.label) +
        '</span>'
      );
    }).join('');

    return (
      '<div class="tm-lv-lines">' +
      '<div class="tm-lv-lines-head"><span>各线身价</span>' +
      (formText
        ? '<span class="tm-lv-form">' + escHtml(formText) + '</span>'
        : '') +
      '</div>' +
      '<div class="tm-lv-stack-legend">' +
      legend +
      '</div>' +
      stackRowHtml(homeSegs, homeTotal, 'h', names.home) +
      stackRowHtml(awaySegs, awayTotal, 'a', names.away) +
      '</div>'
    );
  }

  function panelShellHtml(unit) {
    return (
      '<div class="tm-lv-head" role="button" tabindex="0" title="点击收起 (Esc)">' +
      '<span class="tm-lv-title">阵容身价对比</span>' +
      '<div class="tm-lv-head-actions">' +
      '<span class="tm-lv-mode" role="button" tabindex="0">身价</span>' +
      '<span class="tm-lv-pitch-value" role="button" tabindex="0" title="在首发图显示身价、上场、年龄和各线身价条">上图</span>' +
      '<span class="tm-lv-force-nat" role="button" tabindex="0" title="' +
      escHtml(FORCE_NAT_TITLE) +
      '">国家队</span>' +
      '<span class="tm-lv-unit">单位：' +
      escHtml(formatUnitLabel(unit || '万英镑')) +
      '</span>' +
      '<span class="tm-lv-ver" title="阵容身价统计 ' +
      SCRIPT_VERSION +
      '">' +
      SCRIPT_VERSION +
      '</span>' +
      '<span class="tm-lv-toggle" aria-hidden="true">▾</span>' +
      '</div></div>' +
      '<div class="tm-lv-body"></div>'
    );
  }

  function setPanelCollapsed(panel, collapsed) {
    panelCollapsed = collapsed;
    panel.classList.toggle('tm-lv-collapsed', collapsed);
    const toggle = panel.querySelector('.tm-lv-toggle');
    if (toggle) toggle.textContent = collapsed ? '▸' : '▾';
    const head = panel.querySelector('.tm-lv-head');
    if (head) head.title = collapsed ? '点击展开 (Esc)' : '点击收起 (Esc)';
    const title = panel.querySelector('.tm-lv-title');
    if (title) title.textContent = collapsed ? '身价' : '阵容身价对比';
  }

  function bindPanelToggle(panel) {
    if (panel.getAttribute('data-tm-toggle-bound')) return;
    panel.setAttribute('data-tm-toggle-bound', '1');

    const head = panel.querySelector('.tm-lv-head');
    if (!head) return;

    function toggle() {
      setPanelCollapsed(panel, !panel.classList.contains('tm-lv-collapsed'));
    }

    head.addEventListener('click', toggle);
    head.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  }

  function toggleValuePanel() {
    const panel = document.getElementById(PANEL_ID);
    if (!panel || panel.style.display === 'none') return false;
    setPanelCollapsed(panel, !panel.classList.contains('tm-lv-collapsed'));
    return true;
  }

  function bindValuePanelHotkey() {
    document.addEventListener(
      'keydown',
      function (e) {
        if (e.key !== 'Escape' && e.key !== 'Esc') return;
        if (e.repeat) return;
        if (closeCmpModal()) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        const el = e.target;
        const tag = el && el.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (el && el.isContentEditable)
        ) {
          return;
        }
        if (!toggleValuePanel()) return;
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
  }

  function currentModeChipLabel() {
    const mode = currentMetricMode();
    if (mode.key === 'value' && valueWithAge) return '身价/年龄';
    return mode.label;
  }

  function metricClickTitle() {
    const mode = currentMetricMode();
    const next = nextMetricMode();
    let text;
    if (mode.key === 'club') {
      text = '当前俱乐部，点击切换' + next.label + '，右击切到身价/年龄，再右击回到俱乐部，双击回到身价';
    } else if (mode.key === 'value' && valueWithAge && clubRightBack) {
      text = '当前身价/年龄，右击回到俱乐部，点击切换' + next.label + '，双击回到身价';
    } else if (mode.key === 'value') {
      text = valueWithAge
        ? '当前身价/年龄，点击切换' + next.label + '，右击切回身价，双击回到身价'
        : '当前身价，点击切换' + next.label + '，右击显示身价/年龄，双击回到身价';
    } else {
      text =
        '当前' +
        mode.label +
        '，点击切换' +
        next.label +
        '，双击回到身价（' +
        modeCycleText() +
        '）';
    }
    if (nationalMatch !== true) text += '。Alt+点击标为本场国家队，再切到俱乐部才请求资料';
    return text;
  }

  function syncForceNatButton() {
    const show = nationalMatch !== true;
    document.querySelectorAll('.tm-lv-force-nat').forEach(function (btn) {
      btn.style.display = show ? 'inline-flex' : 'none';
      if (btn.getAttribute('data-tm-bound')) return;
      btn.setAttribute('data-tm-bound', '1');
      btn.title = FORCE_NAT_TITLE;
      const run = function (e) {
        e.preventDefault();
        e.stopPropagation();
        forceNationalMatch();
      };
      btn.addEventListener('click', run);
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        run(e);
      });
    });
  }

  function updatePanelModeChip() {
    const chip = document.querySelector('#' + PANEL_ID + ' .tm-lv-mode');
    if (chip) {
      chip.textContent = currentModeChipLabel();
      chip.setAttribute('title', metricClickTitle());
    }
    syncForceNatButton();
    const modeKey = currentMetricMode().key;
    document.querySelectorAll('#' + PANEL_ID + ' .tm-lv-chip').forEach(function (el) {
      el.classList.toggle('tm-lv-chip-on', el.getAttribute('data-tm-mode') === modeKey);
    });
  }

  let metricClickTimer = null;
  let clubRightBack = false;
  let valueWithAgeBeforeClubFlip = false;
  const METRIC_CLICK_DELAY = 260;

  function clubModeAvailable() {
    return activeMetricModes().some(function (m) {
      return m.key === 'club';
    });
  }

  function cancelClubAgeFlip() {
    if (!clubRightBack) return;
    clubRightBack = false;
    valueWithAge = !!valueWithAgeBeforeClubFlip;
    saveValueWithAge();
  }

  function stopMetricClickTimer() {
    if (!metricClickTimer) return;
    window.clearTimeout(metricClickTimer);
    metricClickTimer = null;
  }

  function onMetricPointerClick(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (metricClickTimer) {
      stopMetricClickTimer();
      return;
    }
    metricClickTimer = window.setTimeout(function () {
      metricClickTimer = null;
      cycleMetricMode();
    }, METRIC_CLICK_DELAY);
  }

  function onMetricPointerDblClick(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    stopMetricClickTimer();
    clubRightBack = false;
    valueWithAge = false;
    saveValueWithAge();
    if (currentMetricMode().key === 'value') {
      lastMetricSig = '';
      renderStarterMetrics();
      return;
    }
    setMetricModeByKey('value');
  }

  function onMetricContextMenu(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    stopMetricClickTimer();
    const key = currentMetricMode().key;
    if (key === 'club' && clubModeAvailable()) {
      if (!clubRightBack) valueWithAgeBeforeClubFlip = valueWithAge;
      clubRightBack = true;
      valueWithAge = true;
      saveValueWithAge();
      setMetricModeByKey('value');
      return;
    }
    if (key === 'value' && valueWithAge && clubRightBack && clubModeAvailable()) {
      clubRightBack = false;
      valueWithAge = !!valueWithAgeBeforeClubFlip;
      saveValueWithAge();
      setMetricModeByKey('club');
      return;
    }
    clubRightBack = false;
    if (key !== 'value') return;
    valueWithAge = !valueWithAge;
    saveValueWithAge();
    lastMetricSig = '';
    renderStarterMetrics();
  }

  function bindPanelModeChip(panel) {
    const chip = panel.querySelector('.tm-lv-mode');
    if (!chip || chip.getAttribute('data-tm-bound')) return;
    chip.setAttribute('data-tm-bound', '1');
    chip.addEventListener('click', onMetricPointerClick);
    chip.addEventListener('dblclick', onMetricPointerDblClick);
    chip.addEventListener('contextmenu', onMetricContextMenu);
    chip.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        cycleMetricMode();
      }
    });
  }

  function bindMetricClick(box) {
    if (!box || box.getAttribute('data-tm-metric-bound')) return;
    box.setAttribute('data-tm-metric-bound', '1');
    box.addEventListener(
      'click',
      function (e) {
        const badge = e.target.closest && e.target.closest('.tm-lv-metric');
        if (!badge || !box.contains(badge)) return;
        if (e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          forceNationalMatch();
          return;
        }
        onMetricPointerClick(e);
      },
      true
    );
    box.addEventListener(
      'dblclick',
      function (e) {
        const badge = e.target.closest && e.target.closest('.tm-lv-metric');
        if (!badge || !box.contains(badge)) return;
        onMetricPointerDblClick(e);
      },
      true
    );
    box.addEventListener(
      'contextmenu',
      function (e) {
        const badge = e.target.closest && e.target.closest('.tm-lv-metric');
        if (!badge || !box.contains(badge)) return;
        onMetricContextMenu(e);
      },
      true
    );
  }

  function clearStarterMetrics() {
    document.querySelectorAll('#matchBox2 .tm-lv-metric').forEach(function (el) {
      el.remove();
    });
    lastMetricSig = '';
  }

  function lineupMetricRoots(box) {
    if (!box) return [];
    return [
      box.querySelector('.plays'),
      box.querySelector('.backupPlay2'),
      box.querySelector('.hurtPlay'),
    ].filter(Boolean);
  }

  function ensureMetricBadge(playEl, inline) {
    const nameEl = playEl.querySelector('.name');
    if (!nameEl) return null;
    let badge = null;
    for (let i = 0; i < playEl.children.length; i++) {
      const c = playEl.children[i];
      if (c.classList && c.classList.contains('tm-lv-metric')) {
        badge = c;
        break;
      }
    }
    if (!badge && nameEl.nextElementSibling &&
        nameEl.nextElementSibling.classList &&
        nameEl.nextElementSibling.classList.contains('tm-lv-metric')) {
      badge = nameEl.nextElementSibling;
    }
    if (!badge) badge = playEl.querySelector('.tm-lv-metric');
    if (!badge) {
      badge = document.createElement('b');
      badge.className = 'tm-lv-metric';
      nameEl.insertAdjacentElement('afterend', badge);
    }
    badge.classList.toggle('tm-lv-metric-inline', !!inline);
    return badge;
  }

  function starterMetricSignature(box, modeKey, unit) {
    const parts = [modeKey, valueWithAge ? '1' : '0'];
    lineupMetricRoots(box).forEach(function (root) {
      root.querySelectorAll('.play').forEach(function (playEl) {
        parts.push(
          (playerId(playEl) || '') +
            ':' +
            formatPlayerMetric(playEl, modeKey, unit)
        );
      });
    });
    return parts.join('|');
  }

  function isScriptNode(n) {
    if (!n || !n.classList) return false;
    return (
      n.classList.contains('tm-lv-metric') ||
      n.classList.contains('tm-lv-hover-age') ||
      n.classList.contains('tm-lv-bday') ||
      n.classList.contains('tm-lv-subout') ||
      n.classList.contains('tm-lv-subout-num') ||
      n.classList.contains('tm-lv-subout-name') ||
      n.classList.contains('tm-lv-nat') ||
      n.classList.contains('tm-lv-goal') ||
      n.classList.contains('tm-lv-goal-sum') ||
      n.classList.contains('tm-lv-goal-sum-row') ||
      n.classList.contains('tm-lv-goal-sum-xi') ||
      n.classList.contains('tm-lv-goal-sum-tag') ||
      n.classList.contains('tm-lv-goal-btn') ||
      n.classList.contains('tm-lv-pitch-btn')
    );
  }

  function isMetricMutation(record) {
    const lists = [record.addedNodes, record.removedNodes];
    for (let i = 0; i < lists.length; i++) {
      const nodes = lists[i];
      if (!nodes) continue;
      for (let j = 0; j < nodes.length; j++) {
        const n = nodes[j];
        if (n && n.nodeType === 1 && !isScriptNode(n)) return false;
      }
    }
    const t = record.target;
    if (isScriptNode(t)) return true;
    if (
      t &&
      t.closest &&
      (t.closest('.tm-lv-metric') ||
        t.closest('.tm-lv-hover-age') ||
        t.closest('.tm-lv-subout') ||
        t.closest('.tm-lv-nat') ||
        t.closest('.tm-lv-goal') ||
        t.closest('.tm-lv-goal-sum'))
    ) {
      return true;
    }
    for (let i = 0; i < lists.length; i++) {
      const nodes = lists[i];
      if (!nodes) continue;
      for (let j = 0; j < nodes.length; j++) {
        if (isScriptNode(nodes[j])) return true;
      }
    }
    return false;
  }

  function metricsMissing(box, modeKey, unit) {
    const roots = lineupMetricRoots(box);
    for (let i = 0; i < roots.length; i++) {
      const plays = roots[i].querySelectorAll('.play');
      for (let j = 0; j < plays.length; j++) {
        const playEl = plays[j];
        const text = formatPlayerMetric(playEl, modeKey, unit);
        if (modeKey !== 'club' && (!text || text === '-' || text === '-/-')) continue;
        if (!playEl.querySelector('.tm-lv-metric')) return true;
      }
    }
    return false;
  }

  function renderStarterMetrics() {
    const box = document.getElementById('matchBox2');
    if (!box) {
      clearStarterMetrics();
      return;
    }
    const roots = lineupMetricRoots(box);
    if (!roots.length) {
      clearStarterMetrics();
      return;
    }

    const unit = detectUnit(box);
    const mode = currentMetricMode();
    const sig = starterMetricSignature(box, mode.key, unit);
    if (sig === lastMetricSig && !metricsMissing(box, mode.key, unit)) {
      updatePanelModeChip();
      bindMetricClick(box);
      return;
    }

    const title = metricClickTitle();
    const prevRefreshing = refreshing;
    refreshing = true;
    try {
      const playsRoot = box.querySelector('.plays');
      roots.forEach(function (root) {
        const inline = root !== playsRoot;
        root.querySelectorAll('.play').forEach(function (playEl) {
          const text = formatPlayerMetric(playEl, mode.key, unit);
          if (mode.key !== 'club' && (!text || text === '-' || text === '-/-')) return;
          const badge = ensureMetricBadge(playEl, inline);
          if (!badge) return;
          badge.textContent = text || '-';
          badge.setAttribute(
            'title',
            mode.key === 'club' && text && text !== '…' && text !== '-'
              ? text + '。' + title
              : title
          );
          badge.setAttribute('data-tm-mode', mode.key);
        });
      });
      lastMetricSig = sig;
    } finally {
      refreshing = prevRefreshing;
    }
    updatePanelModeChip();
    bindMetricClick(box);
  }

  function setMetricModeByKey(key) {
    const modes = activeMetricModes();
    const found = modes.some(function (m) {
      return m.key === key;
    });
    if (!found) return;
    if (metricModeKey === key) return;
    metricModeKey = key;
    saveMetricModeKey();
    if (key === 'club') ensureClubs();
    else renderStarterMetrics();
  }

  function cycleMetricMode() {
    cancelClubAgeFlip();
    metricModeKey = nextMetricMode().key;
    saveMetricModeKey();
    if (metricModeKey === 'club') ensureClubs();
    else renderStarterMetrics();
  }

  function injectStyle() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '#' +
      PANEL_ID +
      ' {' +
      'position: fixed;' +
      'left: 16px;' +
      'bottom: 20px;' +
      'z-index: 999998;' +
      'width: min(360px, calc(100vw - 32px));' +
      'border: 1px solid #d8e2ec;' +
      'border-radius: 10px;' +
      'background: linear-gradient(180deg, #f8fbff 0%, #f1f5f9 100%);' +
      'overflow: hidden;' +
      'font-size: 12px;' +
      'color: #1e293b;' +
      'box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);' +
      'box-sizing: border-box;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed {' +
      'width: auto;' +
      'min-width: 0;' +
      'max-width: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-head {' +
      'display: flex;' +
      'align-items: center;' +
      'justify-content: space-between;' +
      'gap: 8px;' +
      'padding: 8px 12px;' +
      'background: #e8eef5;' +
      'border-bottom: 1px solid #d8e2ec;' +
      'font-weight: 600;' +
      'font-size: 12px;' +
      'color: #475569;' +
      'cursor: pointer;' +
      'user-select: none;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed .tm-lv-head {' +
      'border-bottom: none;' +
      'padding: 6px 10px;' +
      'gap: 4px;' +
      'justify-content: center;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-head-actions {' +
      'display: flex;' +
      'align-items: center;' +
      'gap: 8px;' +
      'flex-shrink: 0;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed .tm-lv-mode,' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed .tm-lv-unit {' +
      'display: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-ver {' +
      'font-weight: 500;' +
      'font-size: 10px;' +
      'line-height: 1;' +
      'color: #94a3b8;' +
      'flex-shrink: 0;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-toggle {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'width: 18px;' +
      'height: 18px;' +
      'font-size: 14px;' +
      'line-height: 1;' +
      'color: #64748b;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-title {' +
      'overflow: hidden;' +
      'text-overflow: ellipsis;' +
      'white-space: nowrap;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed .tm-lv-title {' +
      'flex: none;' +
      'max-width: none;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-collapsed .tm-lv-body {' +
      'display: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-unit {' +
      'font-weight: 500;' +
      'color: #64748b;' +
      'font-size: 11px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-body {' +
      'padding: 10px 12px 12px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart {' +
      'background: rgba(255,255,255,0.72);' +
      'border: 1px solid #e2e8f0;' +
      'border-radius: 8px;' +
      'padding: 8px 10px 10px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-legend {' +
      'display: flex;' +
      'flex-wrap: wrap;' +
      'gap: 8px 14px;' +
      'margin-bottom: 8px;' +
      'font-size: 10px;' +
      'color: #64748b;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart .tm-lv-ages {' +
      'display: flex;' +
      'align-items: baseline;' +
      'gap: 4px;' +
      'margin: -2px 0 8px;' +
      'font-size: 12px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart .tm-lv-ages b {' +
      'margin-right: 2px;' +
      'font-weight: 600;' +
      'color: #475569;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart .tm-lv-sum-h {' +
      'font-weight: 700;' +
      'color: #15803d;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart .tm-lv-sum-a {' +
      'font-weight: 700;' +
      'color: #0369a1;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-chart .tm-lv-sum-sep {' +
      'color: #94a3b8;' +
      'font-size: 11px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-leg {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'gap: 4px;' +
      'max-width: 100%;' +
      'overflow: hidden;' +
      'text-overflow: ellipsis;' +
      'white-space: nowrap;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-leg i {' +
      'display: inline-block;' +
      'width: 8px;' +
      'height: 8px;' +
      'border-radius: 2px;' +
      'flex-shrink: 0;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-leg-home i {' +
      'background: linear-gradient(180deg, #bbf7d0, #86efac);' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-leg-away i {' +
      'background: linear-gradient(180deg, #bae6fd, #7dd3fc);' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-clusters {' +
      'display: flex;' +
      'align-items: flex-end;' +
      'justify-content: center;' +
      'gap: ' +
      CHART_GROUP_GAP_PX +
      'px;' +
      'padding: 0 4px 0;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-cluster {' +
      'flex: 0 0 auto;' +
      'display: flex;' +
      'flex-direction: column;' +
      'align-items: center;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-bars {' +
      'display: flex !important;' +
      'flex-direction: row !important;' +
      'align-items: flex-end !important;' +
      'justify-content: center;' +
      'gap: ' +
      CHART_BAR_GAP_PX +
      'px;' +
      'border-bottom: 1px solid #cbd5e1;' +
      'box-sizing: border-box;' +
      'padding-top: ' +
      CHART_LABEL_TOP_PX +
      'px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-item {' +
      'display: flex !important;' +
      'flex-direction: column !important;' +
      'align-items: center !important;' +
      'justify-content: flex-end !important;' +
      'gap: 2px;' +
      'flex: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-slot {' +
      'position: relative;' +
      'width: ' +
      CHART_BAR_WIDTH_PX +
      'px;' +
      'height: ' +
      CHART_BAR_MAX_PX +
      'px;' +
      'flex: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval-sizer {' +
      'margin: 0;' +
      'padding: 0;' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'line-height: 1.15;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      'font-variant-numeric: tabular-nums;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval-sizer {' +
      'display: block;' +
      'height: 0;' +
      'overflow: hidden;' +
      'visibility: hidden;' +
      'pointer-events: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval {' +
      'position: absolute;' +
      'left: 50%;' +
      'bottom: calc(var(--bh, 0px) + 2px);' +
      'transform: translateX(-50%);' +
      'z-index: 1;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-unit {' +
      'font-size: 9px;' +
      'font-weight: 600;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval-h {' +
      'color: #15803d;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vval-a {' +
      'color: #0369a1;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vbar {' +
      'position: absolute;' +
      'left: 0;' +
      'bottom: 0;' +
      'margin: 0;' +
      'padding: 0;' +
      'width: ' +
      CHART_BAR_WIDTH_PX +
      'px;' +
      'border-radius: 3px 3px 0 0;' +
      'box-sizing: border-box;' +
      'transition: height 0.35s ease;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vbar-h {' +
      'background: linear-gradient(180deg, #bbf7d0, #86efac);' +
      'border: 1px solid #4ade80;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-vbar-a {' +
      'background: linear-gradient(180deg, #bae6fd, #7dd3fc);' +
      'border: 1px solid #38bdf8;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-xlabel {' +
      'margin-top: 6px;' +
      'font-size: 11px;' +
      'font-weight: 600;' +
      'color: #334155;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-xsub {' +
      'display: block;' +
      'margin-top: 1px;' +
      'font-size: 9px;' +
      'font-weight: 400;' +
      'color: #94a3b8;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-ratio {' +
      'display: block;' +
      'margin-top: 3px;' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'line-height: 1.2;' +
      'color: #64748b;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-ratio-h {' +
      'color: #15803d;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-ratio-a {' +
      'color: #0369a1;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-lines {' +
      'margin-top: 8px;' +
      'background: rgba(255,255,255,0.72);' +
      'border: 1px solid #e2e8f0;' +
      'border-radius: 8px;' +
      'padding: 8px 10px 10px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-lines-head {' +
      'display: flex;' +
      'align-items: baseline;' +
      'justify-content: space-between;' +
      'gap: 8px;' +
      'margin-bottom: 4px;' +
      'font-size: 11px;' +
      'font-weight: 600;' +
      'color: #334155;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-form {' +
      'font-size: 10px;' +
      'font-weight: 500;' +
      'color: #64748b;' +
      'flex-shrink: 0;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-legend {' +
      'display: flex;' +
      'flex-wrap: wrap;' +
      'gap: 6px 10px;' +
      'margin-bottom: 8px;' +
      'font-size: 10px;' +
      'color: #64748b;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'gap: 4px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg b {' +
      'display: inline-block;' +
      'width: 8px;' +
      'height: 8px;' +
      'border-radius: 2px;' +
      'flex-shrink: 0;' +
      'font-weight: 400;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-row {' +
      'display: grid;' +
      'grid-template-columns: 18px minmax(0,1fr) 64px;' +
      'align-items: center;' +
      'gap: 6px;' +
      'margin-top: 6px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-side {' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'line-height: 20px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-side-h,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-total-h {' +
      'color: #15803d;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-side-a,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-total-a {' +
      'color: #0369a1;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-total {' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'text-align: right;' +
      'white-space: nowrap;' +
      'line-height: 20px;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-track {' +
      'height: 18px !important;' +
      'min-height: 18px !important;' +
      'line-height: 0 !important;' +
      'background: transparent;' +
      'overflow: hidden;' +
      'text-align: left;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-svg {' +
      'display: block !important;' +
      'width: 100% !important;' +
      'height: 18px !important;' +
      'max-height: 18px !important;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-gk,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg b.tm-lv-stack-gk {' +
      'background: #fbbf24;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-def,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg b.tm-lv-stack-def {' +
      'background: #34d399;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-mid,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg b.tm-lv-stack-mid {' +
      'background: #60a5fa;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-fw,' +
      '#' +
      PANEL_ID +
      ' .tm-lv-stack-leg b.tm-lv-stack-fw {' +
      'background: #fb7185;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-mode {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'min-width: 36px;' +
      'padding: 1px 7px;' +
      'border-radius: 999px;' +
      'border: 1px solid #93c5fd;' +
      'background: #eff6ff;' +
      'color: #1d4ed8;' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'line-height: 16px;' +
      'cursor: pointer;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-mode:hover {' +
      'background: #dbeafe;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-force-nat {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'padding: 1px 7px;' +
      'border-radius: 999px;' +
      'border: 1px dashed #94a3b8;' +
      'background: #fff;' +
      'color: #64748b;' +
      'font-size: 11px;' +
      'font-weight: 600;' +
      'line-height: 16px;' +
      'cursor: pointer;' +
      'user-select: none;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-force-nat:hover {' +
      'border-color: #64748b;' +
      'color: #334155;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-force-nat {' +
      'pointer-events: auto;' +
      '}' +
      '#matchBox2 .plays .playBox .play > span {' +
      'height: auto;' +
      'min-height: 60px;' +
      '}' +
      '#matchBox2 .plays .playBox .play {' +
      'height: auto;' +
      'min-height: 80px;' +
      'position: relative;' +
      'overflow: visible;' +
      '}' +
      '#matchBox2 .plays .playBox .play [id^="playerTech_"] {' +
      'position: absolute !important;' +
      'top: 2px !important;' +
      'left: calc(50% + 26px) !important;' +
      'right: auto !important;' +
      'bottom: auto !important;' +
      'width: auto !important;' +
      'max-width: 42px;' +
      'height: auto !important;' +
      'min-height: 0 !important;' +
      'line-height: 0 !important;' +
      'margin: 0 !important;' +
      'padding: 0 !important;' +
      'display: flex !important;' +
      'flex-direction: column;' +
      'align-items: flex-start;' +
      'gap: 1px;' +
      'z-index: 4;' +
      'overflow: hidden !important;' +
      'font-size: 0 !important;' +
      'color: transparent !important;' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .plays .guest .playBox .play [id^="playerTech_"] {' +
      'left: auto !important;' +
      'right: calc(50% + 26px) !important;' +
      'align-items: flex-end;' +
      '}' +
      '#matchBox2 .plays .playBox .play [id^="playerTech_"] img {' +
      'display: block !important;' +
      'width: 14px !important;' +
      'height: 14px !important;' +
      'margin: 0 !important;' +
      'float: none !important;' +
      '}' +
      '#matchBox2 .plays .playBox .play .tm-lv-metric {' +
      'display: table;' +
      'box-sizing: border-box;' +
      'position: relative;' +
      'z-index: 5;' +
      'margin: 1px auto 0;' +
      'padding: 0 3px;' +
      'width: auto;' +
      'max-width: none;' +
      'min-height: 0;' +
      'height: auto;' +
      'min-height: 15px;' +
      'line-height: 15px;' +
      'font-size: 10px;' +
      'font-weight: 700;' +
      'font-style: normal;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      'overflow: visible;' +
      'text-overflow: clip;' +
      'color: #15803d;' +
      'background: rgba(255,255,255,0.18);' +
      'border: none;' +
      'border-radius: 3px;' +
      'box-shadow: none;' +
      'text-shadow: 0 0 3px rgba(255,255,255,0.95), 0 1px 1px rgba(255,255,255,0.8);' +
      'cursor: pointer;' +
      'user-select: none;' +
      '}' +
      '#matchBox2 .plays .guest .playBox .play .tm-lv-metric {' +
      'color: #0369a1;' +
      '}' +
      '#matchBox2 .backupPlay2 .home,' +
      '#matchBox2 .backupPlay2 .guest {' +
      'display: grid !important;' +
      'grid-template-columns: repeat(3, minmax(0, 1fr));' +
      'align-items: start;' +
      '}' +
      '#matchBox2 .backupPlay2 .play {' +
      'width: auto !important;' +
      'height: auto !important;' +
      'float: none !important;' +
      'margin: 1px 2px !important;' +
      '}' +
      '#matchBox2 .backupPlay .play,' +
      '#matchBox2 .hurtPlay .play {' +
      'display: flex !important;' +
      'flex-wrap: wrap;' +
      'align-items: center;' +
      'gap: 1px 3px;' +
      '}' +
      '#matchBox2 .backupPlay .play .name,' +
      '#matchBox2 .hurtPlay .play .name {' +
      'display: inline-flex !important;' +
      'align-items: center;' +
      'flex: 1 1 auto;' +
      'width: auto !important;' +
      'max-width: none;' +
      'min-width: 0;' +
      'float: none !important;' +
      'vertical-align: middle;' +
      'overflow: hidden;' +
      '}' +
      '#matchBox2 .backupPlay2 .play > span {' +
      'display: flex;' +
      'flex-wrap: wrap;' +
      'align-items: center;' +
      'gap: 1px 3px;' +
      'width: 100%;' +
      'height: auto !important;' +
      '}' +
      '#matchBox2 .backupPlay2 .play > span .name {' +
      'display: inline-flex !important;' +
      'align-items: center;' +
      'flex: 1 1 auto;' +
      'width: auto !important;' +
      'max-width: none;' +
      'min-width: 0;' +
      'margin: 0;' +
      'overflow: hidden;' +
      '}' +
      '#matchBox2 .backupPlay2 .play,' +
      '#matchBox2 .hurtPlay .play {' +
      'color: #333;' +
      '}' +
      '#matchBox2 .backupPlay2 .play > span .eventicon,' +
      '#matchBox2 .backupPlay2 [id^="playerTech_"] {' +
      'position: static !important;' +
      'top: auto !important;' +
      'left: auto !important;' +
      'right: auto !important;' +
      'flex: 0 0 100%;' +
      'width: auto !important;' +
      'max-width: none !important;' +
      'height: auto !important;' +
      'min-height: 0 !important;' +
      'margin: 0 !important;' +
      'line-height: 14px !important;' +
      'font-size: 12px !important;' +
      'color: #64748b !important;' +
      'overflow: visible !important;' +
      '}' +
      '#matchBox2 .backupPlay .play .tm-lv-metric,' +
      '#matchBox2 .hurtPlay .play .tm-lv-metric,' +
      '#matchBox2 .tm-lv-metric-inline {' +
      'display: inline-block;' +
      'flex: 0 0 auto;' +
      'box-sizing: border-box;' +
      'position: relative;' +
      'z-index: 5;' +
      'margin: 0;' +
      'padding: 0 2px;' +
      'width: auto;' +
      'max-width: none;' +
      'min-height: 0;' +
      'height: 13px;' +
      'line-height: 13px;' +
      'font-size: 9px;' +
      'font-weight: 600;' +
      'font-style: normal;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      'vertical-align: middle;' +
      'color: #15803d;' +
      'background: rgba(255,255,255,0.55);' +
      'border-radius: 3px;' +
      'cursor: pointer;' +
      'user-select: none;' +
      '}' +
      '#matchBox2 .backupPlay .guest .play .tm-lv-metric,' +
      '#matchBox2 .hurtPlay .guest .play .tm-lv-metric {' +
      'color: #0369a1;' +
      '}' +
      '#matchBox2 .plays .playBox .play span ul,' +
      '#matchBox2 .backupPlay2 .play span ul {' +
      'width: 250px !important;' +
      'min-width: 250px !important;' +
      'box-sizing: content-box !important;' +
      '}' +
      '#matchBox2 .plays .playBox .play span ul {' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .plays .playBox .play span ul li,' +
      '#matchBox2 .backupPlay2 .play span ul li {' +
      'width: 160px !important;' +
      'max-width: none !important;' +
      'overflow: visible !important;' +
      'text-overflow: clip !important;' +
      '}' +
      '#matchBox2 .plays .playBox .play span ul li.icon,' +
      '#matchBox2 .backupPlay2 .play span ul li.icon {' +
      'width: 75px !important;' +
      'overflow: hidden !important;' +
      '}' +
      '#matchBox2 .plays .playBox .play .tm-lv-metric:hover ~ ul {' +
      'display: none !important;' +
      '}' +
      '#matchBox2 .play ul li.tm-lv-bday .tm-lv-hover-age {' +
      'display: inline;' +
      'margin-left: 4px;' +
      'font-weight: 600;' +
      'white-space: nowrap;' +
      '}' +
      '#matchBox2 .plays {' +
      'position: relative;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame {' +
      'position: absolute !important;' +
      'top: 22px;' +
      'left: 50% !important;' +
      'right: auto !important;' +
      'bottom: auto !important;' +
      'transform: translateX(-50%);' +
      'width: auto !important;' +
      'max-width: none;' +
      'margin: 0;' +
      'padding: 6px 8px;' +
      'display: flex;' +
      'flex-direction: column;' +
      'align-items: center;' +
      'gap: 4px;' +
      'z-index: 20;' +
      'border: 1px solid rgba(226, 232, 240, 0.95);' +
      'border-radius: 6px;' +
      'background: rgba(255, 255, 255, 0.92);' +
      'box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);' +
      'overflow: visible;' +
      'font-size: 12px;' +
      'line-height: 1.4;' +
      'pointer-events: none;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum {' +
      'display: flex;' +
      'align-items: baseline;' +
      'gap: 4px;' +
      'white-space: nowrap;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum b {' +
      'font-weight: 600;' +
      'color: #475569;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-h,' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-a {' +
      'font-size: 16px;' +
      'font-weight: 700;' +
      'line-height: 1.2;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-h {' +
      'color: #15803d;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-a {' +
      'color: #0369a1;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-sep {' +
      'color: #94a3b8;' +
      'font-size: 12px;' +
      'font-weight: 600;' +
      '}' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-x,' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-x-h,' +
      '#' +
      PANEL_ID +
      '.tm-lv-frame .tm-lv-sum-x-a {' +
      'color: #dc2626;' +
      'font-weight: 700;' +
      '}' +
      '#tm-lv-corner-h,' +
      '#tm-lv-corner-a {' +
      'position: absolute;' +
      'bottom: 2px;' +
      'z-index: 6;' +
      'width: 32%;' +
      'height: 16px;' +
      'pointer-events: auto;' +
      '}' +
      '#tm-lv-corner-h { left: auto; right: calc(50% + 16px); }' +
      '#tm-lv-corner-a { left: calc(50% + 16px); right: auto; }' +
      '#tm-lv-corner-h svg,' +
      '#tm-lv-corner-a svg {' +
      'display: block;' +
      'width: 100%;' +
      'height: 16px;' +
      'border-radius: 3px;' +
      '}' +
      '#tm-lv-pitch-sum {' +
      'position: absolute;' +
      'top: 21px;' +
      'left: 50%;' +
      'transform: translateX(-50%);' +
      'z-index: 20;' +
      'display: flex;' +
      'flex-direction: column;' +
      'align-items: center;' +
      'gap: 1px;' +
      'max-width: 560px;' +
      'padding: 2px 6px;' +
      'border: 1px solid rgba(226,232,240,.95);' +
      'border-radius: 4px;' +
      'background: rgba(255,255,255,.92);' +
      'box-shadow: 0 1px 3px rgba(15,23,42,.12);' +
      'pointer-events: none;' +
      'font-size: 10px;' +
      'line-height: 14px;' +
      '}' +
      '#tm-lv-pitch-sum .tm-lv-sum { display: flex; align-items: baseline; gap: 3px; white-space: nowrap; }' +
      '#tm-lv-pitch-sum .tm-lv-sum b { font-weight: 600; color: #475569; }' +
      '#tm-lv-pitch-sum .tm-lv-sum-h,' +
      '#tm-lv-pitch-sum .tm-lv-sum-a { font-size: 12px; font-weight: 700; line-height: 14px; }' +
      '#tm-lv-pitch-sum .tm-lv-sum-h { color: #15803d; }' +
      '#tm-lv-pitch-sum .tm-lv-sum-a { color: #0369a1; }' +
      '#tm-lv-pitch-sum .tm-lv-sum-sep { color: #94a3b8; font-size: 10px; font-weight: 600; }' +
      '#tm-lv-pitch-sum .tm-lv-sum-x,' +
      '#tm-lv-pitch-sum .tm-lv-sum-x-h,' +
      '#tm-lv-pitch-sum .tm-lv-sum-x-a { color: #dc2626; font-size: 10px; font-weight: 700; }' +
      '#' +
      PANEL_ID +
      ' .tm-lv-pitch-value {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'padding: 1px 7px;' +
      'border-radius: 999px;' +
      'border: 1px solid #86efac;' +
      'background: #f0fdf4;' +
      'color: #166534;' +
      'font-size: 11px;' +
      'font-weight: 700;' +
      'line-height: 16px;' +
      'cursor: pointer;' +
      '}' +
      '#' +
      PANEL_ID +
      ' .tm-lv-pitch-value.tm-lv-on {' +
      'background: #166534;' +
      'border-color: #166534;' +
      'color: #fff;' +
      '}' +
      '#matchBox2 .backupPlay2 .eventicon:has(.tm-lv-subout),' +
      '#matchBox2 .backupPlay .eventicon:has(.tm-lv-subout) {' +
      'width: auto !important;' +
      'min-width: 0 !important;' +
      'height: 14px !important;' +
      'line-height: 14px !important;' +
      'overflow: visible !important;' +
      '}' +
      '#matchBox2 .plays .tm-lv-subout {' +
      'display: none !important;' +
      '}' +
      '#matchBox2 .backupPlay2 .eventicon .tm-lv-subout,' +
      '#matchBox2 .backupPlay .eventicon .tm-lv-subout {' +
      'display: inline-flex !important;' +
      'align-items: center !important;' +
      'vertical-align: middle !important;' +
      'width: auto !important;' +
      'height: 14px !important;' +
      'min-width: 0 !important;' +
      'position: static !important;' +
      'margin-left: 3px;' +
      'font-size: 10px !important;' +
      'font-weight: 400 !important;' +
      'line-height: 14px !important;' +
      'color: #73866c;' +
      'white-space: nowrap;' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .backupPlay2 .eventicon .tm-lv-subout-num,' +
      '#matchBox2 .backupPlay2 .eventicon .tm-lv-subout-name,' +
      '#matchBox2 .backupPlay .eventicon .tm-lv-subout-num,' +
      '#matchBox2 .backupPlay .eventicon .tm-lv-subout-name {' +
      'display: block !important;' +
      'width: auto !important;' +
      'height: auto !important;' +
      'min-width: 0 !important;' +
      'position: static !important;' +
      'vertical-align: baseline !important;' +
      'margin: 0 !important;' +
      'padding: 0 !important;' +
      'font-size: 10px !important;' +
      'font-weight: 400 !important;' +
      'line-height: 14px !important;' +
      '}' +
      '#matchBox2 .backupPlay2 .eventicon .tm-lv-subout-num,' +
      '#matchBox2 .backupPlay .eventicon .tm-lv-subout-num {' +
      'margin-right: 2px !important;' +
      '}' +
      '.tm-lv-nat-btn {' +
      'position: absolute;' +
      'left: calc(50% + 46px);' +
      'top: 50%;' +
      'transform: translateY(-50%);' +
      'z-index: 8;' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'width: 22px;' +
      'height: 22px;' +
      'margin: 0;' +
      'padding: 0;' +
      'border: 1px solid #cbd5e1;' +
      'border-radius: 6px;' +
      'background: #fff;' +
      'color: #64748b;' +
      'cursor: pointer;' +
      'user-select: none;' +
      'line-height: 0;' +
      '}' +
      '.tm-lv-nat-btn:hover {' +
      'border-color: #94a3b8;' +
      'color: #1e293b;' +
      '}' +
      '.tm-lv-nat-btn.tm-lv-nat-on {' +
      'background: #f1f5f9;' +
      'border-color: #334155;' +
      'color: #0f172a;' +
      '}' +
      '.tm-lv-nat-btn.tm-lv-nat-on:hover {' +
      'background: #e2e8f0;' +
      'border-color: #0f172a;' +
      'color: #0f172a;' +
      '}' +
      '.tm-lv-nat-btn svg {' +
      'display: block;' +
      'width: 14px;' +
      'height: 14px;' +
      '}' +
      '.tm-lv-goal-btn {' +
      'position: absolute;' +
      'left: calc(50% + 72px);' +
      'top: 50%;' +
      'transform: translateY(-50%);' +
      'z-index: 8;' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'width: 22px;' +
      'height: 22px;' +
      'margin: 0;' +
      'padding: 0;' +
      'border: 1px solid #cbd5e1;' +
      'border-radius: 6px;' +
      'background: #fff;' +
      'color: #64748b;' +
      'cursor: pointer;' +
      'user-select: none;' +
      'line-height: 22px;' +
      'font-size: 14px;' +
      '}' +
      '.tm-lv-goal-btn:hover {' +
      'border-color: #94a3b8;' +
      'color: #1e293b;' +
      '}' +
      '.tm-lv-goal-btn.tm-lv-goal-on {' +
      'background: #f0fdf4;' +
      'border-color: #166534;' +
      'color: #166534;' +
      '}' +
      '.tm-lv-goal-btn.tm-lv-goal-league {' +
      'background: #eff6ff;' +
      'border-color: #1d4ed8;' +
      'color: #1d4ed8;' +
      '}' +
      '.tm-lv-goal-btn.tm-lv-goal-loading {' +
      'opacity: 0.55;' +
      'cursor: progress;' +
      '}' +
      '.tm-lv-pitch-btn { display: none !important; }' +
      '#matchBox2 .backupPlay2 .bu_txt .center {' +
      'cursor: pointer;' +
      'user-select: none;' +
      '}' +
      '#matchBox2 .backupPlay2 .bu_txt .center.tm-lv-pitch-on {' +
      'outline: 2px solid #1d4ed8;' +
      'outline-offset: 2px;' +
      'border-radius: 6px;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum {' +
      'position: absolute;' +
      'top: 8px;' +
      'z-index: 8;' +
      'display: inline-flex;' +
      'flex-direction: column;' +
      'align-items: flex-end;' +
      'gap: 0;' +
      'margin: 0;' +
      'padding: 1px 6px 2px 4px;' +
      'border-radius: 10px;' +
      'background: rgba(255,255,255,0.92);' +
      'color: #166534;' +
      'font-size: 13px;' +
      'font-weight: 700;' +
      'line-height: 16px;' +
      'white-space: nowrap;' +
      'pointer-events: none;' +
      'box-shadow: 0 1px 2px rgba(15,23,42,0.16);' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum-home {' +
      'left: 10px;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum-away {' +
      'right: 10px;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum span {' +
      'display: inline !important;' +
      'position: static !important;' +
      'width: auto !important;' +
      'height: auto !important;' +
      'min-height: 0 !important;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum .tm-lv-goal-sum-row {' +
      'display: inline-flex !important;' +
      'align-items: center;' +
      'gap: 1px;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum .tm-lv-goal-sum-xi {' +
      'display: block !important;' +
      'color: #94a3b8;' +
      'font-size: 11px;' +
      'font-weight: 600;' +
      'line-height: 12px;' +
      'letter-spacing: 0.02em;' +
      '}' +
      '#matchBox2 .plays > .tm-lv-goal-sum .tm-lv-goal-sum-tag {' +
      'display: inline !important;' +
      'margin-right: 2px;' +
      'font-weight: 700;' +
      '}' +
      '#matchBox2 .plays .playBox .play span > .tm-lv-goal {' +
      'position: absolute !important;' +
      'left: 50% !important;' +
      'top: 0 !important;' +
      'z-index: 6;' +
      'transform: translate(-50%, -88%);' +
      'display: inline-flex !important;' +
      'align-items: center;' +
      'gap: 1px;' +
      'width: auto !important;' +
      'height: 16px !important;' +
      'min-width: 0 !important;' +
      'min-height: 0 !important;' +
      'padding: 0 4px 0 1px;' +
      'border-radius: 8px;' +
      'background: rgba(255,255,255,0.94);' +
      'color: #166534;' +
      'font-size: 12px;' +
      'font-weight: 700;' +
      'font-style: normal;' +
      'line-height: 16px !important;' +
      'vertical-align: top !important;' +
      'white-space: nowrap;' +
      'pointer-events: none;' +
      'box-shadow: 0 1px 2px rgba(15,23,42,0.18);' +
      '}' +
      '#matchBox2 .plays .playBox .play .tm-lv-goal span {' +
      'display: inline !important;' +
      'position: static !important;' +
      'width: auto !important;' +
      'height: auto !important;' +
      'min-height: 0 !important;' +
      'vertical-align: baseline !important;' +
      '}' +
      '#matchBox2 .plays .playBox .play span > .tm-lv-goal.tm-lv-goal-r1,' +
      '#matchBox2 .backupPlay .tm-lv-goal.tm-lv-goal-r1,' +
      '#matchBox2 .backupPlay2 .tm-lv-goal.tm-lv-goal-r1,' +
      '#matchBox2 .hurtPlay .tm-lv-goal.tm-lv-goal-r1 {' +
      'background: #fde68a;' +
      'color: #92400e;' +
      'box-shadow: 0 0 0 1px #f5c542;' +
      '}' +
      '#matchBox2 .plays .playBox .play span > .tm-lv-goal.tm-lv-goal-r2,' +
      '#matchBox2 .backupPlay .tm-lv-goal.tm-lv-goal-r2,' +
      '#matchBox2 .backupPlay2 .tm-lv-goal.tm-lv-goal-r2,' +
      '#matchBox2 .hurtPlay .tm-lv-goal.tm-lv-goal-r2 {' +
      'background: #bae6fd;' +
      'color: #075985;' +
      'box-shadow: 0 0 0 1px #38bdf8;' +
      '}' +
      '#matchBox2 .plays .playBox .play span > .tm-lv-goal.tm-lv-goal-r3,' +
      '#matchBox2 .backupPlay .tm-lv-goal.tm-lv-goal-r3,' +
      '#matchBox2 .backupPlay2 .tm-lv-goal.tm-lv-goal-r3,' +
      '#matchBox2 .hurtPlay .tm-lv-goal.tm-lv-goal-r3 {' +
      'background: #bbf7d0;' +
      'color: #166534;' +
      'box-shadow: 0 0 0 1px #4ade80;' +
      '}' +
      '#matchBox2 .play.tm-lv-top1 .headpic {' +
      'box-shadow: 0 0 0 3px #eab308;' +
      '}' +
      '#matchBox2 .play.tm-lv-top2 .headpic {' +
      'box-shadow: 0 0 0 3px #0ea5e9;' +
      '}' +
      '#matchBox2 .play.tm-lv-top3 .headpic {' +
      'box-shadow: 0 0 0 3px #4ade80;' +
      '}' +
      '#matchBox2 .backupPlay .tm-lv-goal,' +
      '#matchBox2 .hurtPlay .tm-lv-goal {' +
      'display: inline-flex !important;' +
      'position: static !important;' +
      'flex: 0 0 auto;' +
      'align-items: center;' +
      'gap: 1px;' +
      'width: auto !important;' +
      'height: auto !important;' +
      'min-width: 0 !important;' +
      'min-height: 0 !important;' +
      'margin: 0 4px 0 1px;' +
      'padding: 0;' +
      'color: #166534;' +
      'font-size: 12px;' +
      'font-weight: 700;' +
      'line-height: 16px !important;' +
      'vertical-align: middle;' +
      'white-space: nowrap;' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .backupPlay .tm-lv-goal span,' +
      '#matchBox2 .hurtPlay .tm-lv-goal span {' +
      'display: inline !important;' +
      'position: static !important;' +
      'width: auto !important;' +
      'height: auto !important;' +
      'min-height: 0 !important;' +
      'line-height: 16px !important;' +
      'vertical-align: baseline !important;' +
      '}' +
      '#matchBox2 .plays .play .tm-lv-nat {' +
      'display: block;' +
      'box-sizing: border-box;' +
      'position: relative;' +
      'z-index: 5;' +
      'width: max-content;' +
      'max-width: 96px;' +
      'margin: 0 auto;' +
      'padding: 0 1px;' +
      'height: 12px;' +
      'line-height: 12px;' +
      'font-size: 10px;' +
      'font-weight: 700;' +
      'font-style: normal;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      'overflow: hidden;' +
      'text-overflow: ellipsis;' +
      'color: #1e293b;' +
      'background: transparent;' +
      'text-shadow: 0 0 3px rgba(255,255,255,0.95), 0 1px 1px rgba(255,255,255,0.85);' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .backupPlay .play .tm-lv-nat,' +
      '#matchBox2 .hurtPlay .play .tm-lv-nat,' +
      '#matchBox2 .backupPlay2 .play .tm-lv-nat {' +
      'display: inline-block;' +
      'flex: 0 0 auto;' +
      'position: relative;' +
      'z-index: 5;' +
      'width: auto;' +
      'max-width: 72px;' +
      'margin: 0;' +
      'padding: 0 2px;' +
      'height: 13px;' +
      'line-height: 13px;' +
      'font-size: 9px;' +
      'font-weight: 600;' +
      'font-style: normal;' +
      'text-align: center;' +
      'white-space: nowrap;' +
      'vertical-align: middle;' +
      'overflow: hidden;' +
      'text-overflow: ellipsis;' +
      'color: #334155;' +
      'background: rgba(255,255,255,0.7);' +
      'border-radius: 3px;' +
      'text-shadow: none;' +
      'pointer-events: none;' +
      '}' +
      '#matchBox2 .plays .playBox .play .tm-lv-metric[data-tm-mode="club"] {' +
      'max-width: 76px;' +
      '}' +
      '#matchBox2 .backupPlay .play .tm-lv-metric[data-tm-mode="club"],' +
      '#matchBox2 .hurtPlay .play .tm-lv-metric[data-tm-mode="club"],' +
      '#matchBox2 .tm-lv-metric-inline[data-tm-mode="club"] {' +
      'max-width: 64px;' +
      'overflow: hidden;' +
      'text-overflow: ellipsis;' +
      '}' +
      '.tm-lv-cmp-btn {' +
      'position: absolute;' +
      'left: calc(50% + 98px);' +
      'top: 50%;' +
      'transform: translateY(-50%);' +
      'z-index: 8;' +
      'display: inline-flex;' +
      'align-items: center;' +
      'justify-content: center;' +
      'width: 22px;' +
      'height: 22px;' +
      'border: 1px solid #cbd5e1;' +
      'border-radius: 6px;' +
      'background: #fff;' +
      'color: #334155;' +
      'cursor: pointer;' +
      'font-size: 12px;' +
      'font-weight: 700;' +
      'line-height: 22px;' +
      '}' +
      '.tm-lv-cmp {' +
      'position: fixed;' +
      'inset: 0;' +
      'z-index: 1000002;' +
      'font-size: 13px;' +
      'color: #1e293b;' +
      '}' +
      '.tm-lv-cmp[hidden] { display: none !important; }' +
      '.tm-lv-cmp-mask { position: absolute; inset: 0; background: rgba(15,23,42,.45); }' +
      '.tm-lv-cmp-box {' +
      'position: relative;' +
      'z-index: 1;' +
      'width: min(1680px, calc(100vw - 24px));' +
      'height: calc(100vh - 24px);' +
      'max-height: calc(100vh - 24px);' +
      'margin: 12px auto;' +
      'background: #fff;' +
      'border-radius: 12px;' +
      'box-shadow: 0 16px 50px rgba(15,23,42,.28);' +
      'overflow-x: hidden;' +
      'overflow-y: auto;' +
      'overscroll-behavior: contain;' +
      '}' +
      '.tm-lv-cmp-box header {' +
      'position: sticky;' +
      'top: 0;' +
      'z-index: 3;' +
      'display: flex;' +
      'align-items: center;' +
      'gap: 10px;' +
      'padding: 12px 14px;' +
      'border-bottom: 1px solid #e2e8f0;' +
      'background: #fff;' +
      '}' +
      '.tm-lv-cmp-box header b { font-size: 15px; }' +
      '.tm-lv-cmp-box header span { flex: 1; color: #64748b; font-size: 12px; }' +
      '.tm-lv-cmp-x {' +
      'border: 0;' +
      'background: #f1f5f9;' +
      'border-radius: 6px;' +
      'padding: 4px 8px;' +
      'cursor: pointer;' +
      '}' +
      '.tm-lv-cmp-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px; }' +
      '.tm-lv-cmp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }' +
      '.tm-lv-cmp-cols h3 { margin: 0; font-size: 14px; }' +
      '.tm-lv-cmp-venue { display: flex; border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; }' +
      '.tm-lv-cmp-venue-btn { border: 0; background: #fff; color: #475569; padding: 2px 10px; font-size: 12px; cursor: pointer; }' +
      '.tm-lv-cmp-venue-btn.tm-lv-cmp-on { background: #0369a1; color: #fff; }' +
      '.tm-lv-cmp-venue-btn + .tm-lv-cmp-venue-btn { border-left: 1px solid #cbd5e1; }' +
      '.tm-lv-cmp-core { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; color: #9a3412; font-size: 12px; }' +
      '.tm-lv-cmp-core b { width: 100%; color: #9a3412; }' +
      '.tm-lv-cmp-core span { background: #fff7ed; border-radius: 4px; padding: 1px 6px; }' +
      '.tm-lv-cmp-league-block {' +
      'margin-top: 14px;' +
      'padding: 10px;' +
      'border: 1px solid #94a3b8;' +
      'border-radius: 10px;' +
      'background: #f8fafc;' +
      '}' +
      '.tm-lv-cmp-league-head {' +
      'display: flex;' +
      'align-items: center;' +
      'justify-content: space-between;' +
      'gap: 8px;' +
      'margin-bottom: 8px;' +
      '}' +
      '.tm-lv-cmp-league-h {' +
      'margin: 0;' +
      'font-size: 13px;' +
      'font-weight: 700;' +
      'color: #334155;' +
      '}' +
      '.tm-lv-cmp-league-block .tm-lv-cmp-venue-btn.tm-lv-cmp-on { background: #0369a1; }' +
      '.tm-lv-cmp-h2h-block {' +
      'width: min(760px, calc(100% - 24px));' +
      'margin: 0 auto 14px;' +
      'padding: 10px;' +
      'border: 1px solid #94a3b8;' +
      'border-radius: 10px;' +
      'background: #f8fafc;' +
      '}' +
      '.tm-lv-cmp-h2h-block .tm-lv-cmp-league-head span {' +
      'color: #64748b;' +
      'font-size: 12px;' +
      '}' +
      '.tm-lv-cmp-h2h-chips { display: inline-flex; gap: 4px; justify-content: flex-end; }' +
      '.tm-lv-cmp-lg {' +
      'display: inline-block;' +
      'padding: 0 6px;' +
      'border-radius: 4px;' +
      'font-weight: 700;' +
      'line-height: 18px;' +
      '}' +
      '.tm-lv-cmp-row {' +
      'display: grid;' +
      'grid-template-columns: max-content max-content minmax(0, 1fr) max-content;' +
      'justify-content: start;' +
      'align-items: center;' +
      'gap: 8px;' +
      'width: 100%;' +
      'margin: 0 0 4px;' +
      'padding: 6px 8px;' +
      'border: 1px solid #e2e8f0;' +
      'border-radius: 8px;' +
      'background: #fff;' +
      'text-align: left;' +
      'cursor: pointer;' +
      'color: #1e293b;' +
      'font-size: 12px;' +
      '}' +
      '.tm-lv-cmp-row > span,' +
      '.tm-lv-cmp-row > b {' +
      'white-space: nowrap;' +
      'word-break: keep-all;' +
      'width: auto;' +
      'max-width: none;' +
      '}' +
      '.tm-lv-cmp-matchup { overflow: hidden; text-overflow: ellipsis; font-weight: 500; }' +
      '.tm-lv-cmp-self {' +
      'position: relative;' +
      'display: inline-block;' +
      'font-style: normal;' +
      'font-weight: 800;' +
      'padding: 0 10px 2px 4px;' +
      'border-radius: 3px;' +
      '}' +
      '.tm-lv-cmp-self-home { color: #166534; background: #ecfdf5; }' +
      '.tm-lv-cmp-self-away { color: #075985; background: #f0f9ff; }' +
      '.tm-lv-cmp-mark {' +
      'position: absolute;' +
      'right: 0;' +
      'bottom: -1px;' +
      'font-style: normal;' +
      'font-weight: 700;' +
      'font-size: 10px;' +
      'line-height: 1;' +
      '}' +
      '.tm-lv-cmp-mark-w { color: #16a34a; }' +
      '.tm-lv-cmp-mark-l { color: #dc2626; }' +
      '.tm-lv-cmp-mark-d { color: #94a3b8; }' +
      '.tm-lv-cmp-opp { font-weight: 400; color: #64748b; }' +
      '.tm-lv-cmp-score { font-weight: 700; color: #0f172a; }' +
      '.tm-lv-cmp-formchip {' +
      'display: inline-block;' +
      'padding: 1px 7px;' +
      'border-radius: 4px;' +
      'background: #e2e8f0;' +
      'color: #334155;' +
      'font-size: 12px;' +
      'line-height: 18px;' +
      '}' +
      '.tm-lv-cmp-formchip-on {' +
      'background: #fdba74;' +
      'color: #7c2d12;' +
      'font-weight: 700;' +
      'box-shadow: inset 0 0 0 1px #ea580c;' +
      '}' +
      '.tm-lv-cmp-row.tm-lv-cmp-on { border-color: #0369a1; background: #f0f9ff; }' +
      '.tm-lv-cmp-diff { border-top: 1px solid #e2e8f0; padding: 10px 14px 14px; overflow: auto; background: #f8fafc; }' +
      '.tm-lv-cmp-diff-h { font-weight: 700; margin-bottom: 6px; }' +
      '.tm-lv-cmp-diff-h a { font-weight: 400; margin-left: 8px; }' +
      '.tm-lv-cmp-form { margin: 0 0 8px; color: #334155; }' +
      '.tm-lv-cmp-split { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }' +
      '.tm-lv-cmp-split ul { margin: 4px 0 0; padding-left: 18px; }' +
      '.tm-lv-cmp-split em { color: #b91c1c; font-style: normal; }' +
      '.tm-lv-cmp-empty { color: #64748b; margin: 4px 0; }' +
      '.tm-lv-cmp-board { padding: 10px 14px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }' +
      '.tm-lv-cmp-legend { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 6px; color: #475569; font-size: 11px; }' +
      '.tm-lv-cmp-legend i { display: inline-block; width: 8px; height: 8px; margin-right: 3px; border-radius: 2px; vertical-align: middle; }' +
      '.tm-lv-cmp-legend i.keep { background: #166534; }' +
      '.tm-lv-cmp-legend i.miss { background: #ea580c; }' +
      '.tm-lv-cmp-legend i.hurt { background: #dc2626; }' +
      '.tm-lv-cmp-legend i.up { background: #2563eb; }' +
      '.tm-lv-cmp-legend i.new { background: #16a34a; }' +
      '.tm-lv-cmp-caps { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 6px; }' +
      '.tm-lv-cmp-cap { font-size: 12px; line-height: 16px; color: #334155; }' +
      '.tm-lv-cmp-cap > div:first-child { white-space: nowrap; }' +
      '.tm-lv-cmp-cap2 { color: #334155; min-height: 16px; }' +
      '.tm-lv-cmp-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }' +
      '.tm-lv-cmp-pane { min-width: 0; }' +
      '.tm-lv-cmp-pane h4 { height: 20px; margin: 0 0 2px; font-size: 14px; line-height: 20px; }' +
      '.tm-lv-cmp-capslot { height: 64px; overflow: hidden; margin-bottom: 4px; }' +
      '.tm-lv-cmp-pane .tm-lv-cmp-caps { grid-template-columns: 1fr 1fr; gap: 4px; margin: 0; }' +
      '.tm-lv-cmp-scale { position: relative; width: 100%; overflow: hidden; }' +
      '.tm-lv-cmp-field {' +
      'position: absolute; left: 0; top: 0; width: 1040px; height: 510px;' +
      'background: url(https://live.titan007.com/images/statistics/court.png) no-repeat;' +
      'background-size: 100% 100%; transform-origin: top left;' +
      '}' +
      '.tm-lv-cmp-half { position: absolute; top: 25px; width: 500px; height: 460px; }' +
      '.tm-lv-cmp-half-home { left: 20px; }' +
      '.tm-lv-cmp-half-away { left: 520px; }' +
      '.tm-lv-cmp-col { position: absolute; }' +
      '.tm-lv-cmp-wait { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #14532d; font-size: 14px; }' +
      '.tm-lv-cmp-pl { position: relative; width: 100px; height: 80px; margin: 0 0 15px; text-align: center; box-sizing: border-box; }' +
      'a.tm-lv-cmp-pl, a.tm-lv-cmp-bc { color: inherit; text-decoration: none; cursor: pointer; }' +
      'a.tm-lv-cmp-pl { display: block; }' +
      'a.tm-lv-cmp-pl:hover > b, a.tm-lv-cmp-bc:hover b { text-decoration: underline; }' +
      '.tm-lv-cmp-col > .tm-lv-cmp-pl:last-child { margin-bottom: 0; }' +
      '.tm-lv-cmp-pl > i {' +
      'position: absolute; left: 25px; top: -3px; z-index: 2; width: 18px; height: 18px;' +
      'border-radius: 50%; color: #fff; font-style: normal; font-size: 12px; font-weight: 700; line-height: 18px; text-align: center;' +
      '}' +
      '.tm-lv-cmp-half-home .tm-lv-cmp-pl > i { background: #fb8c00; }' +
      '.tm-lv-cmp-half-away .tm-lv-cmp-pl > i { background: #1e88e5; }' +
      '.tm-lv-cmp-av { width: 40px; height: 40px; margin: 0 auto; border-radius: 50%; overflow: hidden; background: #e5e7eb; }' +
      '.tm-lv-cmp-av img { width: 40px; height: 40px; object-fit: cover; display: block; }' +
      '.tm-lv-cmp-pl > b {' +
      'display: block; width: 100px; margin-top: 1px; color: #333; font-size: 12px; font-weight: 400; line-height: 16px;' +
      'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;' +
      '}' +
      '.tm-lv-cmp-pl > span { display: block; font-size: 11px; line-height: 14px; white-space: nowrap; }' +
      '.tm-lv-cmp-half-home .tm-lv-cmp-pl > span { color: #15803d; }' +
      '.tm-lv-cmp-half-away .tm-lv-cmp-pl > span { color: #0369a1; }' +
      '.tm-lv-cmp-pl > em {' +
      'position: absolute; right: 0; top: 22px; padding: 0 3px; border-radius: 3px;' +
      'background: #fff7ed; color: #9a3412; font-style: normal; font-size: 10px; line-height: 14px;' +
      '}' +
      '.tm-lv-cmp-pl.new > em { background: #dcfce7; color: #166534; }' +
      '.tm-lv-cmp-pl.new .tm-lv-cmp-av { box-shadow: 0 0 0 2px #16a34a; }' +
      '.tm-lv-cmp-pl.miss .tm-lv-cmp-av { box-shadow: 0 0 0 2px #ea580c; }' +
      '.tm-lv-cmp-pl.hurt .tm-lv-cmp-av { box-shadow: 0 0 0 2px #dc2626; }' +
      '.tm-lv-cmp-fresh { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }' +
      '.tm-lv-cmp-fresh > div > b { display: block; width: 100%; margin-bottom: 4px; color: #166534; font-size: 12px; }' +
      '.tm-lv-cmp-subs {' +
      'display: grid; grid-template-columns: 1fr 36px 1fr; gap: 8px; align-items: start;' +
      'margin-top: 8px; padding: 8px; border-radius: 6px; background: #cfe8b6;' +
      '}' +
      '.tm-lv-cmp-subs-side { display: flex; flex-wrap: wrap; gap: 6px 10px; }' +
      '.tm-lv-cmp-subs-mid { padding-top: 8px; color: #3f6212; font-size: 13px; font-weight: 700; text-align: center; }' +
      '.tm-lv-cmp-bc { display: flex; align-items: center; gap: 4px; width: 168px; min-height: 36px; }' +
      '.tm-lv-cmp-bc > i {' +
      'flex: none; width: 20px; height: 20px; border-radius: 50%; color: #fff; font-style: normal;' +
      'font-size: 12px; font-weight: 700; line-height: 20px; text-align: center;' +
      '}' +
      '.tm-lv-cmp-bc-home > i { background: #fb8c00; }' +
      '.tm-lv-cmp-bc-away > i { background: #1e88e5; }' +
      '.tm-lv-cmp-bc > span { min-width: 0; }' +
      '.tm-lv-cmp-bc b { display: block; color: #333; font-size: 12px; font-weight: 400; line-height: 16px; white-space: nowrap; }' +
      '.tm-lv-cmp-bc em { margin-left: 4px; color: #9a3412; font-style: normal; font-size: 10px; }' +
      '.tm-lv-cmp-bc.hurt em { color: #991b1b; }' +
      '.tm-lv-cmp-bc.up em { color: #1d4ed8; }' +
      '.tm-lv-cmp-bc.new em { color: #166534; }' +
      '.tm-lv-cmp-bc small { display: block; font-size: 11px; line-height: 14px; }' +
      '.tm-lv-cmp-bc-home small { color: #15803d; }' +
      '.tm-lv-cmp-bc-away small { color: #0369a1; }' +
      '.tm-lv-cmp-tools {' +
      'display: flex;' +
      'align-items: center;' +
      'gap: 10px;' +
      'padding: 8px 14px;' +
      'border-bottom: 1px solid #e2e8f0;' +
      'background: #fff;' +
      '}' +
      '.tm-lv-cmp-goal-hint { color: #64748b; font-size: 12px; }' +
      '.tm-lv-cmp .tm-lv-goal-btn {' +
      'position: static;' +
      'left: auto;' +
      'top: auto;' +
      'transform: none;' +
      'width: auto;' +
      'height: 26px;' +
      'padding: 0 8px;' +
      'gap: 4px;' +
      'line-height: 24px;' +
      '}' +
      '.tm-lv-cmp .tm-lv-goal-btn span { font-size: 12px; font-weight: 700; }' +
      '.tm-lv-cmp-curform {' +
      'display: inline-block;' +
      'margin-left: 3px;' +
      'padding: 0 5px;' +
      'border-radius: 3px;' +
      'background: #fde047;' +
      'color: #422006;' +
      'font-weight: 800;' +
      'line-height: 16px;' +
      'box-shadow: 0 0 0 1px #eab308, 0 0 8px rgba(250,204,21,.95);' +
      '}' +
      '.tm-lv-cmp-flag {' +
      'display: inline-block;' +
      'margin-left: 3px;' +
      'padding: 0 4px;' +
      'border-radius: 3px;' +
      'background: #ffedd5;' +
      'color: #9a3412;' +
      'font-style: normal;' +
      'font-weight: 700;' +
      'font-size: 11px;' +
      'line-height: 16px;' +
      '}' +
      '.tm-lv-cmp-same {' +
      'margin-left: 3px;' +
      'color: #64748b;' +
      'font-style: normal;' +
      'font-weight: 600;' +
      '}' +
      '.tm-lv-cmp-mid {' +
      'position: absolute;' +
      'z-index: 6;' +
      'top: 21px;' +
      'left: 50%;' +
      'transform: translateX(-50%);' +
      'display: flex;' +
      'flex-direction: column;' +
      'align-items: center;' +
      'gap: 1px;' +
      'max-width: 560px;' +
      'padding: 4px 8px;' +
      'border: 1px solid rgba(226,232,240,.95);' +
      'border-radius: 6px;' +
      'background: rgba(255,255,255,.94);' +
      'box-shadow: 0 1px 4px rgba(15,23,42,.12);' +
      'font-size: 12px;' +
      'line-height: 16px;' +
      'pointer-events: none;' +
      '}' +
      '.tm-lv-cmp-sum { display: flex; align-items: baseline; gap: 4px; white-space: nowrap; }' +
      '.tm-lv-cmp-sum b { font-weight: 600; color: #475569; }' +
      '.tm-lv-cmp-sum-h, .tm-lv-cmp-sum-a, .tm-lv-cmp-sum-mid { font-size: 14px; font-weight: 700; line-height: 1.2; }' +
      '.tm-lv-cmp-sum-h { color: #15803d; }' +
      '.tm-lv-cmp-sum-a, .tm-lv-cmp-sum-mid { color: #0369a1; }' +
      '.tm-lv-cmp-sum-mid { color: #0f172a; }' +
      '.tm-lv-cmp-sum-sep { color: #94a3b8; font-size: 12px; font-weight: 600; }' +
      '.tm-lv-cmp-sum-x { color: #dc2626; font-weight: 700; }' +
      '.tm-lv-cmp-mid a { pointer-events: auto; color: inherit; text-decoration: none; }' +
      '.tm-lv-cmp-mid a:hover { text-decoration: underline; }' +
      '.tm-lv-cmp-coachline,' +
      '#tm-lv-coachline {' +
      'position: absolute;' +
      'left: 0;' +
      'right: 0;' +
      'top: 489px;' +
      'height: 0;' +
      'z-index: 7;' +
      'margin: 0;' +
      'padding: 0;' +
      'pointer-events: none;' +
      'font-size: 13px;' +
      'font-weight: 700;' +
      'line-height: 18px;' +
      '}' +
      '.tm-lv-cmp-coachline > span,' +
      '#tm-lv-coachline > span {' +
      'position: absolute;' +
      'bottom: 0;' +
      'display: flex;' +
      'flex-direction: column;' +
      'gap: 0;' +
      'padding: 1px 6px 2px;' +
      'border-radius: 3px;' +
      'background: rgba(255,255,255,.92);' +
      'white-space: nowrap;' +
      '}' +
      '.tm-lv-cmp-coachline > .h,' +
      '#tm-lv-coachline > .h { right: calc(50% + 10px); align-items: flex-end; color: #166534; text-align: right; }' +
      '.tm-lv-cmp-coachline > .a,' +
      '#tm-lv-coachline > .a { left: calc(50% + 10px); align-items: flex-start; color: #075985; text-align: left; }' +
      '.tm-lv-cmp-coachline .nm,' +
      '#tm-lv-coachline .nm,' +
      '.tm-lv-cmp-coachline .fm,' +
      '#tm-lv-coachline .fm { font-weight: 700; line-height: 16px; }' +
      '.tm-lv-cmp-coachline .fm,' +
      '#tm-lv-coachline .fm { font-size: 12px; }' +
      '.tm-lv-cmp-coachline a,' +
      '#tm-lv-coachline a { pointer-events: auto; color: inherit; text-decoration: none; cursor: pointer; }' +
      '.tm-lv-cmp-coachline a:hover,' +
      '#tm-lv-coachline a:hover { text-decoration: underline; }' +
      '.tm-lv-cmp-coachline .tm-lv-cmp-diff,' +
      '#tm-lv-coachline .tm-lv-cmp-diff {' +
      'display: inline-block;' +
      'padding: 0 4px;' +
      'border-radius: 3px;' +
      'background: #ffedd5;' +
      'color: #9a3412;' +
      'font-style: normal;' +
      'pointer-events: auto;' +
      'cursor: help;' +
      '}' +
      'a.tm-lv-cmp-diff { cursor: pointer; }' +
      '.tm-lv-cmp-corner {' +
      'position: absolute;' +
      'bottom: 2px;' +
      'z-index: 6;' +
      'width: 32%;' +
      'height: 16px;' +
      'pointer-events: auto;' +
      '}' +
      '.tm-lv-cmp-corner-h { right: calc(50% + 16px); }' +
      '.tm-lv-cmp-corner-a { left: calc(50% + 16px); }' +
      '.tm-lv-cmp-corner svg { display: block; width: 100%; height: 16px; border-radius: 3px; }' +
      '.tm-lv-cmp-gsum {' +
      'position: absolute;' +
      'top: 8px;' +
      'z-index: 6;' +
      'display: inline-flex;' +
      'align-items: center;' +
      'gap: 1px;' +
      'padding: 1px 6px 1px 3px;' +
      'border-radius: 10px;' +
      'background: rgba(255,255,255,.92);' +
      'color: #166534;' +
      'font-size: 13px;' +
      'font-weight: 700;' +
      'line-height: 16px;' +
      'box-shadow: 0 1px 2px rgba(15,23,42,.16);' +
      '}' +
      '.tm-lv-cmp-gsum-h { left: 8px; }' +
      '.tm-lv-cmp-gsum-a { right: 8px; }' +
      '.tm-lv-cmp-gmark {' +
      'display: inline-flex;' +
      'align-items: center;' +
      'gap: 1px;' +
      'padding: 0 4px 0 1px;' +
      'border-radius: 8px;' +
      'background: rgba(255,255,255,.94);' +
      'color: #166534;' +
      'font-size: 12px;' +
      'font-weight: 700;' +
      'font-style: normal;' +
      'line-height: 16px;' +
      'text-decoration: none;' +
      'box-shadow: 0 1px 2px rgba(15,23,42,.18);' +
      '}' +
      '.tm-lv-cmp-pl > .tm-lv-cmp-gmark {' +
      'position: absolute;' +
      'left: 50%;' +
      'top: 0;' +
      'z-index: 4;' +
      'transform: translate(-50%, -70%);' +
      '}' +
      '.tm-lv-cmp-bc > .tm-lv-cmp-gmark { margin-right: 2px; }' +
      '.tm-lv-cmp-gmark.tm-lv-goal-r1 { background: #fde68a; color: #92400e; box-shadow: 0 0 0 1px #f5c542; }' +
      '.tm-lv-cmp-gmark.tm-lv-goal-r2 { background: #bae6fd; color: #075985; box-shadow: 0 0 0 1px #38bdf8; }' +
      '.tm-lv-cmp-gmark.tm-lv-goal-r3 { background: #bbf7d0; color: #166534; box-shadow: 0 0 0 1px #4ade80; }' +
      '.tm-lv-cmp-pl.tm-lv-top1 .tm-lv-cmp-av { outline: 3px solid #eab308; outline-offset: 1px; }' +
      '.tm-lv-cmp-pl.tm-lv-top2 .tm-lv-cmp-av { outline: 3px solid #0ea5e9; outline-offset: 1px; }' +
      '.tm-lv-cmp-pl.tm-lv-top3 .tm-lv-cmp-av { outline: 3px solid #4ade80; outline-offset: 1px; }' +
      '.tm-lv-synth-flag {' +
      'display: inline-block;' +
      'margin-left: 3px;' +
      'padding: 0 4px;' +
      'border-radius: 3px;' +
      'background: #ffedd5;' +
      'color: #9a3412;' +
      'font-style: normal;' +
      'font-weight: 700;' +
      'font-size: 12px;' +
      'line-height: 16px;' +
      '}' +
      '.tm-lv-synth-same {' +
      'margin-left: 3px;' +
      'color: #64748b;' +
      'font-style: normal;' +
      'font-weight: 600;' +
      'font-size: 12px;' +
      '}' +
      '#tm-lineup-value-panel.tm-lv-frame .tm-lv-sum-soft .tm-lv-sum-h,' +
      '#tm-lineup-value-panel.tm-lv-frame .tm-lv-sum-soft .tm-lv-sum-a { font-size: 13px; }';
    (document.body || document.head || document.documentElement).appendChild(style);
  }

  function frameRatioMark(home, away) {
    const ratio = formatRatio(home, away);
    if (!ratio.side) return { side: '', text: '' };
    const raw = String(ratio.text).replace(/^[主客]\s*/, '');
    return { side: ratio.side, text: /倍$/.test(raw) ? raw : raw + '倍' };
  }

  function frameSumHtml(label, key, stats, names) {
    const unit = stats.unit;
    const home = stats.home[key];
    const away = stats.away[key];
    const mark = frameRatioMark(home, away);
    const markHtml = mark.text
      ? '<span class="tm-lv-sum-x tm-lv-sum-x-' + mark.side + '">' + escHtml(mark.text) + '</span>'
      : '';
    return (
      '<span class="tm-lv-sum" title="' +
      escHtml(names.home + ' / ' + names.away) +
      '"><b>' +
      escHtml(label) +
      '</b><span class="tm-lv-sum-h" title="' +
      escHtml(names.home) +
      '">' +
      escHtml(formatMoney(home, unit)) +
      '</span>' +
      (mark.side === 'h' ? markHtml : '') +
      '<span class="tm-lv-sum-sep">vs</span><span class="tm-lv-sum-a" title="' +
      escHtml(names.away) +
      '">' +
      escHtml(formatMoney(away, unit)) +
      '</span>' +
      (mark.side === 'a' ? markHtml : '') +
      '</span>'
    );
  }

  function ageTip(stat, teamName) {
    const base = (teamName || '') + ' 首发平均年龄';
    if (!stat || !stat.n) return base;
    return base + ' ' + formatAvgAge(stat) + '（' + stat.n + '人，按比赛日计算）';
  }

  function ageLineHtml(stats, names, label) {
    const home = stats.home && stats.home.age;
    const away = stats.away && stats.away.age;
    return (
      '<span class="tm-lv-sum tm-lv-ages" title="首发平均年龄，按比赛日计算，无生日的不计">' +
      '<b>' +
      escHtml(label || '均龄') +
      '</b><span class="tm-lv-sum-h" title="' +
      escHtml(ageTip(home, names.home)) +
      '">' +
      escHtml(formatAvgAge(home)) +
      '</span><span class="tm-lv-sum-sep">vs</span><span class="tm-lv-sum-a" title="' +
      escHtml(ageTip(away, names.away)) +
      '">' +
      escHtml(formatAvgAge(away)) +
      '</span></span>'
    );
  }

  function framePairLine(label, homeHtml, awayHtml) {
    return (
      '<span class="tm-lv-sum tm-lv-sum-soft"><b>' +
      escHtml(label) +
      '</b><span class="tm-lv-sum-h">' +
      homeHtml +
      '</span><span class="tm-lv-sum-sep">vs</span><span class="tm-lv-sum-a">' +
      awayHtml +
      '</span></span>'
    );
  }

  /** 拼成阵容写进本页后，中场白框只保留比分。教练和阵型在底边中线两侧。 */
  function synthFrameExtraHtml() {
    const box = document.getElementById('matchBox2');
    if (!box || box.dataset.tmLvSynth !== '1') return '';
    const home = cmpSelectedSideCols('home');
    const away = cmpSelectedSideCols('away');
    if (!home || !away) return '';
    return framePairLine(
      '比分',
      '<span title="' + escHtml(home.scoreTitle || '') + '">' + escHtml(home.score || '-') + '</span>',
      '<span title="' + escHtml(away.scoreTitle || '') + '">' + escHtml(away.score || '-') + '</span>'
    );
  }

  function synthCoachLineInner() {
    const box = document.getElementById('matchBox2');
    if (!box || box.dataset.tmLvSynth !== '1') return '';
    const home = cmpSelectedSideCols('home');
    const away = cmpSelectedSideCols('away');
    if (!home || !away) return '';
    const snap = pageLineupSnap || {};
    const homeCoachName = (home.coach && home.coach.name) || '';
    const awayCoachName = (away.coach && away.coach.name) || '';
    const curHomeCoach = (snap.homeCoach && snap.homeCoach.name) || '';
    const curAwayCoach = (snap.awayCoach && snap.awayCoach.name) || '';
    const flags = {
      homeCoach: coachChanged(homeCoachName, curHomeCoach),
      awayCoach: coachChanged(awayCoachName, curAwayCoach),
      homeForm: !!(home.form && snap.homeForm && home.form !== snap.homeForm),
      awayForm: !!(away.form && snap.awayForm && away.form !== snap.awayForm),
      homeCurForm: snap.homeForm || '',
      awayCurForm: snap.awayForm || '',
    };
    const line = cmpCoachLineHtml(
      { form: home.form, coach: home.coach, curCoach: curHomeCoach },
      { form: away.form, coach: away.coach, curCoach: curAwayCoach },
      flags
    );
    const m = line.match(/^<div class="tm-lv-cmp-coachline">(.*)<\/div>$/);
    return m ? m[1] : '';
  }

  function mountPitchCoachLine() {
    const pitch = document.querySelector('#matchBox2 .plays');
    if (!pitch) return;
    const html = synthCoachLineInner();
    let el = document.getElementById('tm-lv-coachline');
    if (!html) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'tm-lv-coachline';
      el.className = 'tm-lv-coachline';
      pitch.appendChild(el);
    } else if (el.parentNode !== pitch) {
      pitch.appendChild(el);
    }
    if (el.getAttribute('data-html') !== html) {
      el.innerHTML = html;
      el.setAttribute('data-html', html);
    }
  }

  function frameStripInnerHtml(stats) {
    const names = teamNames();
    return (
      frameSumHtml('首发', 'starter', stats, names) +
      frameSumHtml('上场', 'onField', stats, names) +
      ageLineHtml(stats, names) +
      synthFrameExtraHtml() +
      '<span class="tm-lv-force-nat" role="button" tabindex="0" title="' +
      escHtml(FORCE_NAT_TITLE) +
      '">国家队</span>'
    );
  }

  const FRAME_LINES = [
    { key: 'gk', label: '门将', color: '#3b82f6' },
    { key: 'def', label: '后卫', color: '#facc15' },
    { key: 'mid', label: '中场', color: '#22c55e' },
    { key: 'fw', label: '前锋', color: '#ef4444' },
  ];

  function frameLineSegs(lines) {
    return FRAME_LINES.map(function (s) {
      const cell = (lines && lines[s.key]) || { val: 0, n: 0 };
      return { label: s.label, color: s.color, val: cell.val || 0, n: cell.n || 0 };
    }).filter(function (s) {
      return s.val > 0 || s.n > 0;
    });
  }

  function frameLineTotal(lines) {
    return frameLineSegs(lines).reduce(function (sum, s) {
      return sum + s.val;
    }, 0);
  }

  /** fromRight：客队从右下角向中场排，门将贴右端。长度相对两队较大一方。 */
  function frameCornerInner(lines, teamName, unit, maxTotal, fromRight) {
    const segs = frameLineSegs(lines);
    const total = segs.reduce(function (sum, s) {
      return sum + s.val;
    }, 0);
    if (!(total > 0)) return null;
    const vbW = 1000;
    const vbH = 16;
    const cap = maxTotal > 0 ? maxTotal : total;
    const barW = Math.max(1, Math.round((total / cap) * vbW));
    // 内端贴中线：主队色块靠容器右侧，客队色块靠容器左侧。
    let x = fromRight ? barW : vbW - barW;
    const titles = [];
    const rects = segs
      .map(function (s) {
        if (!(s.val > 0)) return '';
        let w = Math.round((s.val / total) * barW);
        if (w < 1) w = 1;
        if (fromRight) {
          if (x - w < 0) w = Math.max(0, x);
          x -= w;
        } else if (x + w > vbW) {
          w = Math.max(0, vbW - x);
        }
        const left = x;
        if (!fromRight) x += w;
        const pct = (s.val / total) * 100;
        const title =
          s.label +
          ' ' +
          formatMoney(s.val, unit) +
          '（' +
          s.n +
          '人，' +
          (pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)) +
          '%）';
        titles.push(title);
        return (
          '<rect x="' +
          left +
          '" y="0" width="' +
          w +
          '" height="' +
          vbH +
          '" fill="' +
          s.color +
          '"><title>' +
          escHtml(title) +
          '</title></rect>'
        );
      })
      .join('');
    return {
      title: (teamName || '') + ' ' + titles.join(' · '),
      svg:
        '<svg viewBox="0 0 ' +
        vbW +
        ' ' +
        vbH +
        '" preserveAspectRatio="none">' +
        rects +
        '</svg>',
    };
  }

  function mountFrameCorner(host, id, className, lines, teamName, unit, maxTotal, fromRight) {
    const built = frameCornerInner(lines, teamName, unit, maxTotal, fromRight);
    let el = document.getElementById(id);
    if (!built) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      host.appendChild(el);
    } else if (el.parentNode !== host) {
      host.appendChild(el);
    }
    el.className = className;
    el.title = built.title;
    if (el.getAttribute('data-html') !== built.svg) {
      el.innerHTML = built.svg;
      el.setAttribute('data-html', built.svg);
    }
  }

  function mountFrameCorners(stats, host) {
    const names = teamNames();
    const unit = stats.unit;
    const maxTotal = Math.max(frameLineTotal(stats.home.lines), frameLineTotal(stats.away.lines), 1);
    mountFrameCorner(host, 'tm-lv-corner-h', 'tm-lv-corner tm-lv-corner-h', stats.home.lines, names.home, unit, maxTotal, false);
    mountFrameCorner(host, 'tm-lv-corner-a', 'tm-lv-corner tm-lv-corner-a', stats.away.lines, names.away, unit, maxTotal, true);
  }

  /** 主教练所在标题行。没有则退回整块阵容，避免只露出球场、裁掉教练。 */
  function lineupPinAnchor() {
    const box = document.getElementById('matchBox2');
    const pitch = box && box.querySelector('.plays');
    const coach = document.querySelector(
      '#matchBox2 a.coach, .homeN a.coach, .guestN a.coach, #matchBox2 .coach'
    );
    const target = pitch || box;
    if (coach && target) {
      let row = coach;
      while (row.parentElement && row.parentElement !== document.body) {
        const parent = row.parentElement;
        const holdsPitch = parent.contains(target);
        const rowHoldsPitch = row.contains(target) || (pitch && pitch.contains(row));
        if (holdsPitch && !rowHoldsPitch) return row;
        row = parent;
      }
    }
    return box || pitch;
  }

  /** 把主教练标题连同首发图顶到 iframe 可视区。不隐藏其它区块。 */
  function pinPitchToTop() {
    if (!inFrame) return;
    const anchor = lineupPinAnchor();
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    if (rect.height < 8) return;
    const y = rect.top;
    if (Math.abs(y) < 8) return;
    const root = document.documentElement;
    const prev = parseFloat(root.style.marginTop) || 0;
    root.style.marginTop = prev - y + 'px';
  }

  let pinTimerStarted = false;
  function schedulePinLineup() {
    pinPitchToTop();
    if (pinTimerStarted) return;
    pinTimerStarted = true;
    [400, 1200, 2500].forEach(function (ms) {
      window.setTimeout(pinPitchToTop, ms);
    });
  }

  function syncPitchValueBtn() {
    const btn = document.querySelector('#' + PANEL_ID + ' .tm-lv-pitch-value');
    if (!btn) return;
    btn.classList.toggle('tm-lv-on', showPitchValue);
    btn.title = showPitchValue
      ? '首发图正在显示身价、上场、年龄和各线身价条，点击隐藏'
      : '在首发图显示身价、上场、年龄和各线身价条';
  }

  function bindPitchValueBtn(panel) {
    const btn = panel && panel.querySelector('.tm-lv-pitch-value');
    if (!btn || btn.getAttribute('data-tm-bound')) return;
    btn.setAttribute('data-tm-bound', '1');
    function toggle(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      showPitchValue = !showPitchValue;
      savePitchValue();
      syncPitchValueOverlay(computeStats());
    }
    btn.addEventListener('click', toggle);
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      toggle(e);
    });
    syncPitchValueBtn();
  }

  function pitchValueInnerHtml(stats) {
    const names = teamNames();
    return (
      frameSumHtml('身价', 'starter', stats, names) +
      frameSumHtml('上场', 'onField', stats, names) +
      ageLineHtml(stats, names, '年龄') +
      synthFrameExtraHtml()
    );
  }

  function clearPitchValueOverlay() {
    const box = document.getElementById('tm-lv-pitch-sum');
    if (box) box.remove();
    if (inFrame) return;
    const homeBar = document.getElementById('tm-lv-corner-h');
    const awayBar = document.getElementById('tm-lv-corner-a');
    if (homeBar) homeBar.remove();
    if (awayBar) awayBar.remove();
  }

  function syncPitchValueOverlay(stats) {
    syncPitchValueBtn();
    const pitch = document.querySelector('#matchBox2 .plays');
    if (inFrame || !showPitchValue || !stats || !pitch) {
      clearPitchValueOverlay();
      return;
    }
    const html = pitchValueInnerHtml(stats);
    let el = document.getElementById('tm-lv-pitch-sum');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tm-lv-pitch-sum';
      pitch.appendChild(el);
    } else if (el.parentNode !== pitch) {
      pitch.appendChild(el);
    }
    if (el.getAttribute('data-html') !== html) {
      el.innerHTML = html;
      el.setAttribute('data-html', html);
    }
    mountFrameCorners(stats, pitch);
  }

  function mountFrameStrip(stats) {
    const pitch = document.querySelector('#matchBox2 .plays');
    const host = pitch || document.getElementById('matchBox2');
    if (!host) return;
    const html = frameStripInnerHtml(stats);
    mountFrameCorners(stats, host);
    if (html === lastHtml && document.getElementById(PANEL_ID)) {
      schedulePinLineup();
      return;
    }

    refreshing = true;
    try {
      let panel = document.getElementById(PANEL_ID);
      if (!panel) {
        panel = document.createElement('div');
        panel.id = PANEL_ID;
      }
      panel.className = 'tm-lv-frame';
      if (panel.parentNode !== host) host.appendChild(panel);
      panel.innerHTML = html;
      panel.style.display = 'flex';
      lastHtml = html;
      schedulePinLineup();
    } finally {
      refreshing = false;
    }
  }

  function mountPanel(stats) {
    if (inFrame) {
      mountFrameStrip(stats);
      return;
    }
    const bodyHtml = panelBodyHtml(stats);
    if (bodyHtml === lastHtml) return;

    refreshing = true;
    try {
      let panel = document.getElementById(PANEL_ID);
      const collapsed = panel
        ? panel.classList.contains('tm-lv-collapsed')
        : panelCollapsed;

      if (!panel) {
        panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.innerHTML = panelShellHtml(stats.unit);
        (document.body || document.documentElement).appendChild(panel);
        bindPanelToggle(panel);
        bindPanelModeChip(panel);
        bindPitchValueBtn(panel);
      } else if (panel.parentNode !== document.body && document.body) {
        document.body.appendChild(panel);
        bindPanelToggle(panel);
        bindPanelModeChip(panel);
        bindPitchValueBtn(panel);
      } else {
        const unitEl = panel.querySelector('.tm-lv-unit');
        if (unitEl) unitEl.textContent = '单位：' + formatUnitLabel(stats.unit);
        bindPanelModeChip(panel);
        bindPitchValueBtn(panel);
      }

      const body = panel.querySelector('.tm-lv-body');
      if (body) body.innerHTML = bodyHtml;

      setPanelCollapsed(panel, collapsed);
      updatePanelModeChip();
      panel.style.display = 'block';
      lastHtml = bodyHtml;
    } finally {
      refreshing = false;
    }
  }

  function hidePanel() {
    const panel = document.getElementById(PANEL_ID);
    if (panel) panel.style.display = 'none';
    lastHtml = '';
    clearStarterMetrics();
  }

  function bindLineupObserver(box) {
    if (!box || (lineupObserver && observedBox === box)) return;

    if (lineupObserver) {
      lineupObserver.disconnect();
      lineupObserver = null;
    }

    observedBox = box;
    lineupObserver = new MutationObserver(function (records) {
      if (pitchSuppress || refreshing) return;
      let relevant = false;
      for (let i = 0; i < records.length; i++) {
        const t = records[i].target;
        if (!t) continue;
        if (t.id === PANEL_ID || t.id === 'tm-lv-pitch-sum' || t.id === 'tm-lv-corner-h' || t.id === 'tm-lv-corner-a') continue;
        if (
          t.closest &&
          (t.closest('#' + PANEL_ID) ||
            t.closest('#tm-lv-pitch-sum') ||
            t.closest('#tm-lv-corner-h') ||
            t.closest('#tm-lv-corner-a'))
        ) {
          continue;
        }
        if (isMetricMutation(records[i])) continue;
        relevant = true;
        break;
      }
      if (relevant) scheduleRefresh();
    });
    lineupObserver.observe(box, { childList: true, subtree: true });
  }

  function bindEventObserver() {
    const el = document.getElementById('teamEventDiv');
    if (!el || el.__tmLvEventWatch) return;
    el.__tmLvEventWatch = true;
    new MutationObserver(function () {
      if (refreshing) return;
      scheduleRefresh();
    }).observe(el, { childList: true, subtree: true });
  }

  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = window.setTimeout(function () {
      refreshTimer = null;
      refresh();
    }, 400);
  }

  function refresh() {
    try {
      if (inFrame) pinPitchToTop();
      const box = document.getElementById('matchBox2');
      capturePlayOrig(box);
      restoreOriginalLineup(box);
      stampCoachNewPage(document);
      const stats = computeStats();
      if (!stats) {
        hidePanel();
        ensureLineupChromeVisible();
        placeSubsOnPitch(box);
        ensureNatToggle();
        ensurePitchSubsToggle();
        ensureCmpToggle();
        ensureGoalToggle();
        renderNationality(box);
        refreshGoalMarks(false);
        mountPitchCoachLine();
        syncPitchValueOverlay(null);
        if (inFrame) schedulePinLineup();
        return;
      }

      mountPanel(stats);
      placeSubsOnPitch(box);
      renderStarterMetrics();
      ensureNatToggle();
      ensurePitchSubsToggle();
      ensureCmpToggle();
      renderNationality(document.getElementById('matchBox2'));
      refreshGoalMarks(false);
      annotateAllHoverAges(document.getElementById('matchBox2'));
      annotateSubOut(document.getElementById('matchBox2'));
      bindLineupObserver(document.getElementById('matchBox2'));
      bindEventObserver();
      refreshNationalClubMode();
      mountPitchCoachLine();
      syncPitchValueOverlay(stats);
    } catch (err) {
      console.warn('[Titan007 阵容身价统计]', err);
    }
  }

  function waitForLineup() {
    let tries = 0;
    const step = inFrame ? 120 : 1000;
    const maxTries = inFrame ? 50 : 20;
    const timer = window.setInterval(function () {
      tries += 1;
      const box = document.getElementById('matchBox2');
      if (box) {
        window.clearInterval(timer);
        if (inFrame) pinPitchToTop();
        refresh();
        bindLineupObserver(box);
      } else if (tries >= maxTries) {
        window.clearInterval(timer);
      }
    }, step);
  }

  function init() {
    metricModeKey = loadMetricModeKey();
    valueWithAge = loadValueWithAge();
    showNat = loadShowNat();
    showGoals = loadShowGoals();
    goalLeagueOnly = showGoals && loadGoalLeagueOnly();
    showPitchSubs = loadPitchSubs();
    showPitchValue = loadPitchValue();
    if (isRememberedNational()) {
      nationalForced = true;
      nationalMatch = true;
    }
    bindCoachNewPage();
    if (inFrame) {
      window.addEventListener('message', function (event) {
        const data = event.data;
        if (!data || data.source !== 'socbeta-trace' || data.type !== 'lineup-viewport') return;
        pinPitchToTop();
        window.setTimeout(pinPitchToTop, 60);
        window.setTimeout(pinPitchToTop, 240);
      });
      pinPitchToTop();
    }
    if (!inFrame) {
      bindValuePanelHotkey();
      watchQuickCoachButton();
    }
    stampCoachNewPage(document);
    injectStyle();
    const legacy = document.getElementById('tm-lineup-value-inline');
    if (legacy) legacy.remove();
    refresh();
    waitForLineup();
    window.addEventListener('load', refresh, { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
