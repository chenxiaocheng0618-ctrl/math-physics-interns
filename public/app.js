(function () {
  'use strict';

  const DEFAULT_TITLE = '数理实习观测站 · 数学与物理名企实习汇总';
  const STORAGE_KEY = 'physics-intern-atlas.v1';
  const PUBLIC_SITE_URL = 'https://chenxiaocheng0618-ctrl.github.io/math-physics-interns/';
  const REMOTE_DATA_BASE = 'https://chenxiaocheng0618-ctrl.github.io/math-physics-interns/data/';
  const APK_DOWNLOAD_URL = 'https://github.com/chenxiaocheng0618-ctrl/math-physics-interns/releases/latest/download/math-physics-interns.apk';
  const REMOTE_CACHE_KEY = 'physics-intern-atlas.remote-cache.v1';
  const IS_ANDROID_APP = Boolean(window.AndroidBridge) || location.hostname === 'appassets.androidplatform.net';
  const VIEWS = {
    discover: '岗位发现',
    saved: '我的收藏',
    track: '投递进度',
    companies: '公司官网',
  };
  const STAGES = ['已投递', '面试中', '已结束'];
  const SORTS = ['上海优先', '最新发布', '公司名称'];
  const FILTER_DEFS = [
    ['major', '专业适配'],
    ['cities', '工作城市'],
    ['mode', '办公方式'],
    ['employer', '企业类型'],
    ['field', '岗位方向'],
    ['type', '实习类型'],
  ];

  const ICONS = {
    discover: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z"/>',
    saved: '<path d="M6 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15l-6-4z"/>',
    track: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 5 18 0m-9 1v3"/>',
    companies: '<path d="M3 21h18M5 21V4l11-1v18m0-12h4v12M8 7h1m3 0h1M8 11h1m3 0h1M8 15h1m3 0h1"/>',
    sliders: '<path d="M3 6h10m4 0h4M3 12h2m4 0h12M3 18h12m4 0h2"/><circle cx="15" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
    degree: '<path d="m2 9 10-5 10 5-10 5zm4 2.5v5q6 4 12 0v-5M22 9v6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h2M3 10h18"/>',
    verify: '<path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5z"/><path d="m8.5 11.5 2.4 2.5 4.8-5"/>',
    external: '<path d="M14 3h7v7m0-7-10 10m-1-8H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4m0-11-6.8 4"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  };

  const LOGOS = [
    [/英伟达|NVIDIA/i, 'NV', '#eaf3db', '#426e15'],
    [/小红书/i, '小红书', '#ffebed', '#bc3444'],
    [/科磊|KLA/i, 'KLA', '#edf0fb', '#344d99'],
    [/百度/i, 'Baidu', '#edf1ff', '#3154a6'],
    [/阿斯麦|ASML/i, 'ASML', '#e8f1fa', '#1e508e'],
    [/英仕曼|Man Group/i, 'MAN', '#e8f1f8', '#255b8a'],
    [/WorldQuant|世坤/i, 'WQ', '#eceff5', '#374d6b'],
    [/智元/i, 'AGI', '#e5f4ef', '#1f675c'],
    [/蔚来/i, 'NIO', '#e7f3fa', '#1d5687'],
    [/Optiver/i, 'OPT', '#fff0e6', '#b84b17'],
    [/迪士尼|Disney/i, 'DSN', '#edf1fc', '#335399'],
    [/启迈|QIMA/i, 'QIMA', '#eaf3f8', '#255a7d'],
    [/仙工/i, 'SEER', '#eaeffb', '#334d94'],
    [/Apple/i, 'Apple', '#eceff3', '#273646'],
    [/激光/i, '激光所', '#eaf4f6', '#21616b'],
    [/乐鑫/i, 'ESP', '#ffeceb', '#b53a34'],
    [/杉数/i, '杉数', '#eef1fa', '#334d8a'],
    [/得物/i, '得物', '#eaf7f6', '#166e69'],
    [/Sereact/i, 'SR', '#efeefc', '#4c3ca8'],
    [/它石/i, 'TARS', '#eaf3f9', '#255582'],
    [/地平线/i, 'HRZ', '#ebf2fc', '#2b5296'],
    [/MiniMax/i, 'MM', '#f5ecfb', '#6c3499'],
    [/光启无界|Lumicross/i, '光启', '#e7f6f2', '#17695b'],
    [/Meshy/i, 'Meshy', '#f3edfc', '#5f3b9c'],
    [/石墨/i, '石墨', '#e9f2fb', '#255e99'],
    [/PicWiz/i, 'PW', '#fff1e8', '#a85118'],
    [/字节/i, '字节', '#e6f2f8', '#2b6790'],
    [/腾讯/i, '腾讯', '#e5f2fc', '#215f99'],
    [/美团/i, '美团', '#fbf2d6', '#705918'],
    [/阿里/i, '阿里', '#fff0e3', '#9d5916'],
    [/米哈游/i, 'miH', '#edf1fb', '#405f93'],
    [/特斯拉|Tesla/i, 'TSLA', '#fdeced', '#b4232c'],
    [/村田/i, '村田', '#eaf1f8', '#2c587d'],
    [/纳峰/i, '纳峰', '#eaf4f0', '#216658'],
  ];

  const icon = (k) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${ICONS[k] || ''}</svg>`;
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s) => document.querySelector(s);

  function defaultFilters() {
    return {
      cities: [],
      major: [],
      employer: [],
      mode: [],
      field: [],
      type: [],
      remoteOnly: false,
      salaryOnly: false,
      recentOnly: false,
      query: '',
      sort: '上海优先',
    };
  }

  function emptyState() {
    return { filters: defaultFilters(), saved: [], stages: {}, notes: {} };
  }

  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
      const filters = defaultFilters();
      for (const k of ['cities', 'major', 'employer', 'mode', 'field', 'type']) {
        if (Array.isArray(raw.filters?.[k])) {
          filters[k] = raw.filters[k].filter((x) => typeof x === 'string');
        }
      }
      for (const flag of ['remoteOnly', 'salaryOnly', 'recentOnly']) {
        if (typeof raw.filters?.[flag] === 'boolean') filters[flag] = raw.filters[flag];
      }
      if (typeof raw.filters?.query === 'string') filters.query = raw.filters.query;
      if (SORTS.includes(raw.filters?.sort)) filters.sort = raw.filters.sort;
      const saved = Array.isArray(raw.saved) ? raw.saved.filter((x) => typeof x === 'string') : [];
      const stages = Object.fromEntries(Object.entries(raw.stages || {}).filter(([, v]) => STAGES.includes(v)));
      const notes = Object.fromEntries(
        Object.entries(raw.notes || {}).filter(([, v]) => typeof v === 'string' && v.trim())
      );
      return { filters, saved, stages, notes };
    } catch {
      return emptyState();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  let state = readState();
  let jobs = [];
  let directories = [];
  let supplierWatch = [];
  let unverified = new Set();
  let lastRun = null;
  let lastRunAt = null;
  let updateLog = [];
  let loaded = Boolean(window.OFFLINE_CATALOG);
  let loadError = false;
  let view = 'discover';
  let trackStage = '';
  let showClosed = false;
  let dirQuery = '';
  let modal = null; // { kind: 'job' | 'filters' | 'share' | 'log' | 'backup', jobId?: string, shareScope?: 'job' | 'site' }
  let toastTimer = null;

  function hydrateCatalog(catalog, logData) {
    if (catalog && Array.isArray(catalog.jobs)) {
      jobs = catalog.jobs;
      directories = Array.isArray(catalog.directories) ? catalog.directories : [];
      supplierWatch = Array.isArray(catalog.supplierWatch) ? catalog.supplierWatch : [];
      lastRun = catalog.lastRun || catalog.date || null;
      lastRunAt = catalog.lastRunAt || null;
      unverified = new Set(catalog.unverified || []);
      loaded = true;
      loadError = false;
    }
    if (logData && Array.isArray(logData.entries)) {
      updateLog = logData.entries;
    }
  }

  if (window.OFFLINE_CATALOG) {
    hydrateCatalog(window.OFFLINE_CATALOG, window.OFFLINE_UPDATE_LOG);
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function logo(name) {
    const spec = LOGOS.find(([re]) => re.test(name)) || [null, String(name || '?').slice(0, 2), '#ecf1f6', '#33506b'];
    return `<span aria-hidden="true" class="company-logo" style="--logo-bg:${spec[2]};--logo-fg:${spec[3]}">${esc(spec[1])}</span>`;
  }

  function safeLink(url) {
    return /^https:\/\/[^/]+\//i.test(url || '') ? esc(url) : '#';
  }

  function sourceLink(url, label, cls = '') {
    return `<a class="${cls}" href="${safeLink(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external')}</a>`;
  }

  function markQuery(str) {
    return esc(str).replace(
      /\b(?:physics|math(?:s|ematics)?)\b|(?:应用|理论|计算|工程|半导体)?物理(?:学)?|数学|专业不限|不限专业|专业[、/与及]年级不限/gi,
      (x) => `<mark>${x}</mark>`
    );
  }

  function evidence(j) {
    return `<p class="evidence"><span class="evidence-label">要求原文</span><span lang="${/[\u3400-\u9fff]/.test(j.quote) ? 'zh-CN' : 'en'}">“${markQuery(j.quote)}”</span></p>`;
  }

  function options(list, selected) {
    return list.map((x) => `<option${x === selected ? ' selected' : ''}>${esc(x)}</option>`).join('');
  }

  function isRecentJob(j) {
    const refDay = lastRun || '2026-12-06';
    const baseMs = Date.parse(refDay);
    const addedMs = Date.parse(j.addedOn || j.checkedOn || '');
    if (Number.isNaN(baseMs) || Number.isNaN(addedMs)) return false;
    return baseMs - addedMs <= 4 * 86400000;
  }

  function values(j, k) {
    if (k === 'mode') return j.workMode ? [workModeLabels[j.workMode]] : [];
    if (k === 'employer') return getCompanyTypes(j).map((item) => COMPANY_TYPE_LABELS[item.type]);
    if (k !== 'major') return Array.isArray(j[k]) ? j[k] : j[k] ? [j[k]] : [];
    const fit = getFit(j);
    return Object.keys(majorLabels)
      .filter((key) => fit[key])
      .map((key) => majorLabels[key]);
  }

  function orderedOptions(k) {
    if (k === 'mode') return Object.values(workModeLabels);
    if (k === 'employer') return Object.values(COMPANY_TYPE_LABELS);
    return [
      ...new Set(
        jobs
          .filter((j) => j.status !== 'closed')
          .flatMap((j) => values(j, k))
      ),
    ].sort((a, b) => Number(b === '上海') - Number(a === '上海') || a.localeCompare(b, 'zh-CN'));
  }

  function computeStats() {
    const active = jobs.filter((j) => j.status !== 'closed');
    return {
      active: active.length,
      closed: jobs.length - active.length,
      shanghai: active.filter((j) => j.cities.includes('上海')).length,
      remoteOrHybrid: active.filter((j) => j.workMode === 'remote' || j.workMode === 'hybrid').length,
      companies: new Set(active.map((j) => j.company)).size,
    };
  }

  function activeFilterCount() {
    let n = FILTER_DEFS.reduce((sum, [k]) => sum + state.filters[k].length, 0);
    if (state.filters.remoteOnly) n++;
    if (state.filters.salaryOnly) n++;
    if (state.filters.recentOnly) n++;
    return n;
  }

  function filtered() {
    const base = showClosed ? jobs : jobs.filter((j) => j.status !== 'closed');
    let out = base.filter((j) => {
      if (!FILTER_DEFS.every(([k]) => !state.filters[k].length || state.filters[k].some((v) => values(j, k).includes(v)))) {
        return false;
      }
      if (state.filters.remoteOnly && j.workMode !== 'remote' && j.workMode !== 'hybrid') return false;
      if (state.filters.salaryOnly && !j.salary) return false;
      if (state.filters.recentOnly && !isRecentJob(j)) return false;
      return true;
    });

    const words = state.filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      out = out.filter((j) => {
        const hay = [
          j.title,
          j.original,
          j.company,
          j.companyAlias,
          j.field,
          j.quote,
          j.summary,
          j.salary,
          j.fitReason,
          ...values(j, 'major'),
          ...values(j, 'employer'),
          ...values(j, 'mode'),
          ...j.cities,
          ...j.skills,
        ]
          .join(' ')
          .toLocaleLowerCase();
        return words.every((w) => hay.includes(w));
      });
    }

    return [...out].sort((a, b) => {
      const closedDiff = Number(a.status === 'closed') - Number(b.status === 'closed');
      if (closedDiff) return closedDiff;
      if (state.filters.sort === '公司名称') return a.company.localeCompare(b.company, 'zh-CN');
      if (state.filters.sort === '最新发布') {
        return (b.published || b.addedOn || '').localeCompare(a.published || a.addedOn || '');
      }
      return (
        Number(b.cities.includes('上海')) - Number(a.cities.includes('上海')) ||
        Number(isRecentJob(b)) - Number(isRecentJob(a)) ||
        (b.published || b.addedOn || '').localeCompare(a.published || a.addedOn || '')
      );
    });
  }

  function fitTags(j) {
    return Object.entries(getFit(j))
      .map(
        ([key, basis]) =>
          `<span class="tag fit-tag" title="${esc(basisLabels[basis])}">${esc(majorLabels[key])}${basis === 'skills' ? ' · 技能匹配' : ''}</span>`
      )
      .join('');
  }

  function employerTags(j) {
    return values(j, 'employer')
      .map((label) => `<span class="tag employer-tag">${esc(label)}</span>`)
      .join('');
  }

  function cardTier(j) {
    if (j.workMode === 'remote' || j.workMode === 'hybrid') return 'remote';
    if (isRecentJob(j)) return 'new';
    if (getCompanyTypes(j).some((item) => item.type === 'fortune500')) return 'fortune';
    return '';
  }

  function card(j) {
    const stage = state.stages[j.id];
    const saved = state.saved.includes(j.id);
    const tier = cardTier(j);
    const note = state.notes[j.id];
    const isNew = isRecentJob(j);
    return `<article class="card"${tier ? ` data-tier="${tier}"` : ''}>
      <div class="card-top">
        ${logo(j.company)}
        <div class="card-id">
          <div class="company-row">
            <span class="company">${esc(j.company)}${j.companyAlias ? ` · ${esc(j.companyAlias)}` : ''}</span>
            ${isNew ? '<span class="badge-new">NEW</span>' : ''}
            ${stage ? `<span class="state-pill">· ${esc(stage)}</span>` : ''}
          </div>
          <h3><button type="button" class="title-btn" data-detail="${esc(j.id)}">${esc(j.title)}</button></h3>
        </div>
        <div class="card-actions">
          <button type="button" class="icon-btn" aria-label="分享${esc(j.title)}" title="分享此岗位" data-share-job="${esc(j.id)}">${icon('share')}</button>
          <button type="button" class="icon-btn${saved ? ' on' : ''}" aria-pressed="${saved}" aria-label="${saved ? '取消收藏' : '收藏'}${esc(j.title)}" title="${saved ? '取消收藏' : '收藏岗位'}" data-save="${esc(j.id)}">${icon('saved')}</button>
        </div>
      </div>
      <div class="info-line">
        <span>${icon('pin')}${esc(j.cities.join(' / '))}</span>
        <span>${icon('degree')}${esc(j.degree)}</span>
        <span>${icon('clock')}${esc(j.attendance === '官网未注明' ? '出勤未注明' : j.attendance)}</span>
        ${j.salary ? `<span class="info-salary">${icon('wallet')}${esc(j.salary)}</span>` : ''}
      </div>
      ${evidence(j)}
      ${note ? `<p class="note-preview">备注：${esc(note)}</p>` : ''}
      <div class="card-bottom">
        <div class="tags">
          <span class="tag">${esc(j.field)}</span>
          <span class="tag">${esc(j.type)}</span>
          ${fitTags(j)}
          ${j.workMode ? `<span class="tag mode-tag">${esc(workModeLabels[j.workMode])}</span>` : ''}
          ${employerTags(j)}
          ${j.status === 'closed' ? '<span class="tag">已结束招聘</span>' : ''}
          ${unverified.has(j.id) ? '<span class="tag">待复核</span>' : ''}
        </div>
        <button type="button" class="detail-button" data-detail="${esc(j.id)}">查看详情 →</button>
      </div>
    </article>`;
  }

  function renderNav() {
    const savedCount = state.saved.length;
    const trackCount = Object.keys(state.stages).length;
    $('#nav').innerHTML = Object.entries(VIEWS)
      .map(([key, title]) => {
        const badge = key === 'saved' && savedCount ? savedCount : key === 'track' && trackCount ? trackCount : 0;
        return `<a href="#${key}"${key === view ? ' aria-current="page"' : ''}>${icon(key)}<span>${title}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ''}</a>`;
      })
      .join('');

    $('#mobile-nav').innerHTML = Object.entries(VIEWS)
      .map(([key, title]) => {
        const short = { discover: '发现', saved: '收藏', track: '进度', companies: '官网' }[key];
        const badge = key === 'saved' && savedCount ? savedCount : key === 'track' && trackCount ? trackCount : 0;
        return `<a href="#${key}"${key === view ? ' aria-current="page"' : ''} aria-label="${title}">${icon(key)}<span>${short}</span>${badge ? `<span class="tab-dot">${badge}</span>` : ''}</a>`;
      })
      .join('');
  }

  function updateMetrics() {
    const s = computeStats();
    const cards = [
      ['all', s.active, '收录在招'],
      ['shanghai', s.shanghai, '上海可选'],
      ['remote', s.remoteOrHybrid, '全远程 / 混合'],
      ['companies', s.companies, '覆盖企业'],
    ];
    $('#metrics').innerHTML = cards
      .map(([action, n, label]) => `<button type="button" class="stat-btn" data-metric="${action}"><b>${n}</b><span>${label}</span></button>`)
      .join('');

    const syncDate = lastRun ? lastRun.replaceAll('-', '.') : '2026.12.06';
    const syncLabel = $('#sync-label');
    if (syncLabel) syncLabel.textContent = window.OFFLINE_CATALOG ? `快照 ${syncDate}` : `更新于 ${syncDate}`;
    $('#footnote').textContent = window.OFFLINE_CATALOG
      ? `本地离线预览 · 快照 ${syncDate} · 收藏、进度与备注保存在当前浏览器`
      : `最近巡检 ${syncDate} · 每日 09:00 云端自动更新 · 收藏与进度保存在当前设备`;
  }

  function quickBarHtml() {
    const f = state.filters;
    const pills = [
      ['shanghai', '上海优先', f.cities.includes('上海')],
      ['remote', '全远程 / 混合', f.remoteOnly],
      ['math', '数学适配', f.major.includes('数学适配')],
      ['physics', '物理适配', f.major.includes('物理适配')],
      ['open', '不限专业', f.major.includes('不限专业')],
      ['salary', '已披露薪资', f.salaryOnly],
      ['f500', '世界 500 强', f.employer.includes('世界 500 强')],
      ['vc', '创投被投', f.employer.includes('创投机构被投')],
      ['recent', '近期新增', f.recentOnly, true],
    ];
    return `<div class="quick-bar" aria-label="快捷筛选">${pills
      .map(
        ([id, label, active, hasDot]) =>
          `<button type="button" class="quick-pill" data-quick="${id}" aria-pressed="${active}">${hasDot ? '<span class="dot-new" aria-hidden="true"></span>' : ''}${label}</button>`
      )
      .join('')}</div>`;
  }

  function filterGroupsHtml() {
    const activeJobs = jobs.filter((j) => j.status !== 'closed');
    return FILTER_DEFS.map(
      ([key, label]) => `<section class="group" aria-label="${label}">
        <h3 class="group-title">${label}</h3>
        ${orderedOptions(key)
          .map(
            (val) => `<label class="check-line">
              <input type="checkbox" data-filter="${key}" value="${esc(val)}"${state.filters[key].includes(val) ? ' checked' : ''}>
              <span>${esc(val)}</span>
              <small class="qty">${activeJobs.filter((j) => values(j, key).includes(val)).length}</small>
            </label>`
          )
          .join('')}
      </section>`
    ).join('');
  }

  function filterPanel() {
    return `<aside class="filters" id="filters" aria-label="岗位筛选">
      <div class="filter-heading"><h2>${icon('sliders')}筛选条件</h2><button type="button" class="text-btn" data-action="reset">重置</button></div>
      ${filterGroupsHtml()}
    </aside>`;
  }

  function selectedChipsHtml() {
    const chips = [
      ...FILTER_DEFS.flatMap(([k]) =>
        state.filters[k].map((v) => `<button type="button" class="chip" data-remove="${k}" data-value="${esc(v)}">${esc(v)} <span>×</span></button>`)
      ),
    ];
    if (state.filters.remoteOnly) chips.push('<button type="button" class="chip" data-quick="remote">全远程 / 混合 <span>×</span></button>');
    if (state.filters.salaryOnly) chips.push('<button type="button" class="chip" data-quick="salary">已披露薪资 <span>×</span></button>');
    if (state.filters.recentOnly) chips.push('<button type="button" class="chip" data-quick="recent">近期新增 <span>×</span></button>');
    if (chips.length > 1) chips.push('<button type="button" class="text-btn" data-action="reset">清空全部</button>');
    return chips.join('');
  }

  function emptyStateHtml(kind) {
    const copy = {
      discover: ['没有符合条件的岗位', '可以减少筛选条件，或更换搜索关键词。', '重置筛选'],
      saved: ['还没有收藏岗位', '在岗位卡片或详情页点击书签，即可在这里集中对比。', '去发现岗位'],
      track: ['暂无投递记录', '在岗位详情页底部切换投递进度，即可建立个人进度看板。', '去发现岗位'],
      stage: ['这个阶段还没有岗位', '切换到「全部」可以查看其他投递阶段的记录。', '查看全部进度'],
    }[kind];
    return `<section class="empty">
      ${icon(kind === 'discover' ? 'search' : kind === 'saved' ? 'saved' : 'track')}
      <h3>${copy[0]}</h3>
      <p>${copy[1]}</p>
      ${
        kind === 'discover'
          ? `<button type="button" class="secondary-btn" data-action="reset">${copy[2]}</button>`
          : kind === 'stage'
            ? `<button type="button" class="secondary-btn" data-stagefilter="">${copy[2]}</button>`
            : `<a class="secondary-btn" href="#discover">${copy[2]}</a>`
      }
    </section>`;
  }

  function renderResults() {
    if (view !== 'discover') return;
    if (!loaded && !loadError) {
      $('#result-count').textContent = '…';
      $('#job-list').innerHTML = '<section class="empty"><h3>正在读取最新岗位数据库…</h3><p>每日 09:00 自动更新，马上呈现。</p></section>';
      return;
    }
    if (loadError) {
      $('#result-count').textContent = '0';
      $('#job-list').innerHTML = `<section class="empty"><h3>数据加载失败</h3><p>未能读取岗位数据库，请检查网络后重试。</p><button type="button" class="main-btn" data-action="reload-data">重新加载</button></section>`;
      return;
    }

    const out = filtered();
    $('#result-count').textContent = String(out.length);
    $('#selected').innerHTML = selectedChipsHtml();
    $('#quick-bar-slot').innerHTML = quickBarHtml();
    const clearBtn = $('#clear-query-btn');
    if (clearBtn) clearBtn.hidden = !state.filters.query;

    const closedTotal = jobs.filter((j) => j.status === 'closed').length;
    const closedToggle = closedTotal
      ? `<div class="closed-toggle-wrap"><button type="button" class="ghost-btn" data-action="toggle-closed">${showClosed ? `隐藏已结束岗位（${closedTotal}）` : `查看已下线归档岗位（${closedTotal}）`}</button></div>`
      : '';

    $('#job-list').innerHTML = (out.length ? out.map(card).join('') : emptyStateHtml('discover')) + closedToggle;

    const mfBtn = $('#mobile-filter-btn');
    if (mfBtn) {
      const cnt = activeFilterCount();
      mfBtn.classList.toggle('has-active', cnt > 0);
      mfBtn.innerHTML = `${icon('sliders')}筛选${cnt ? ` (${cnt})` : ''}`;
    }
  }

  function backupBarHtml() {
    return `<div class="backup-bar">
      <span>本地存储 ${state.saved.length} 条收藏 · ${Object.keys(state.stages).length} 条投递进度 · ${Object.keys(state.notes).length} 条备注</span>
      <div class="backup-actions">
        <button type="button" class="ghost-btn" data-action="export-backup">导出进度备份</button>
        <button type="button" class="secondary-btn" data-action="open-backup">导入恢复</button>
      </div>
    </div>`;
  }

  function renderWorkspace() {
    renderNav();
    if (view === 'discover') {
      const cnt = activeFilterCount();
      $('#workspace').innerHTML = `<div class="desk">
        ${filterPanel()}
        <section class="results" aria-labelledby="result-title">
          <div class="result-head">
            <h2 id="result-title">推荐岗位<small id="result-count" aria-live="polite"></small></h2>
            <button type="button" class="audit-btn" data-action="open-log">${icon('verify')}<span>${lastRun ? `巡检 ${lastRun.replaceAll('-', '.')}` : '每日 09:00 自动更新'}</span></button>
          </div>
          <div id="quick-bar-slot">${quickBarHtml()}</div>
          <div class="toolbar">
            <label class="search">
              ${icon('search')}
              <input type="search" id="query" value="${esc(state.filters.query)}" placeholder="搜索岗位、公司、技能或城市" aria-label="搜索岗位、公司或技能">
              <button type="button" id="clear-query-btn" class="clear-search" data-action="clear-query" aria-label="清空搜索"${state.filters.query ? '' : ' hidden'}>×</button>
            </label>
            <div class="select-wrap"><select id="sort" aria-label="岗位排序">${options(SORTS, state.filters.sort)}</select></div>
            <button type="button" id="mobile-filter-btn" class="mobile-filters${cnt ? ' has-active' : ''}" data-action="open-filters">${icon('sliders')}筛选${cnt ? ` (${cnt})` : ''}</button>
          </div>
          <div class="selection" id="selected"></div>
          <div id="job-list" class="list"></div>
        </section>
      </div>`;
      renderResults();
      return;
    }

    if (view === 'companies') {
      const q = dirQuery.trim().toLocaleLowerCase();
      const shownDirs = q
        ? directories.filter((d) => (d.company + ' ' + d.label).toLocaleLowerCase().includes(q))
        : directories;

      $('#workspace').innerHTML = `
        <div class="section-head">
          <div>
            <h2>公司官网与直达通道<small>${shownDirs.length}</small></h2>
            <p class="section-note">核心企业校招与实习官方入口，适合第一时间捡漏或投递人才库。</p>
          </div>
          <label class="search" style="max-width:290px">
            ${icon('search')}
            <input type="search" id="dir-query" value="${esc(dirQuery)}" placeholder="筛选公司官网" aria-label="筛选公司官网">
          </label>
        </div>
        <div class="directory">${shownDirs
          .map(
            (d) => `<a class="directory-card" href="${safeLink(d.url)}" rel="noopener noreferrer" target="_blank">
              ${logo(d.company)}
              <div><strong>${esc(d.company)}</strong><small>${esc(d.label)}</small></div>
              ${icon('external')}
            </a>`
          )
          .join('')}</div>

        <section class="supplier-watch">
          <div class="section-head">
            <div>
              <h2>上游供应链伏击名单<small>${supplierWatch.length}</small></h2>
              <p class="section-note">从世界 500 强官方供应链披露反查的上游专精企业；极契合材料、凝聚态、光学与电子物理背景。</p>
            </div>
          </div>
          <div class="supplier-grid">${supplierWatch
            .map(
              (s) => `<article class="supplier-card">
                ${logo(s.company)}
                <div class="supplier-copy">
                  <div class="supplier-title">
                    <strong>${esc(s.company)}</strong>
                    <span class="watch-badge">${esc(s.upstreamOf || '供应链监控')}</span>
                  </div>
                  ${s.location || s.focus ? `<div class="supplier-meta">${esc([s.location, s.focus].filter(Boolean).join(' · '))}</div>` : ''}
                  <p>${esc(s.note)}</p>
                  <div class="employer-links">
                    ${(s.sources || []).map((src) => sourceLink(src.url, src.label, 'source-policy')).join('')}
                    ${sourceLink(s.career, '官网招聘入口', 'source-policy')}
                  </div>
                </div>
              </article>`
            )
            .join('')}</div>
        </section>

        <section class="sync-sources">
          <div class="sync-panel">
            <div>
              <h3>每日 09:00 云端自动更新机制</h3>
              <p>每天北京时间 09:00 由 GitHub Actions 自动轮询 NVIDIA / KLA / Covestro (Workday)、WorldQuant / Man Group (Greenhouse)、Meshy / Sereact (Ashby)、QIMA (SmartRecruiters) 与 Apple 官方接口，核验在招状态并写入新岗。</p>
            </div>
            <button type="button" class="secondary-btn" data-action="open-log">查看更新日志</button>
          </div>
        </section>
      `;
      return;
    }

    const isSaved = view === 'saved';
    const base = jobs.filter((j) => (isSaved ? state.saved.includes(j.id) : state.stages[j.id]));
    const out = !isSaved && trackStage ? base.filter((j) => state.stages[j.id] === trackStage) : base;
    $('#workspace').innerHTML = `<section class="track-content">
      <div class="section-head">
        <div>
          <h2>${VIEWS[view]}<small>${base.length}</small></h2>
          <p class="section-note">${isSaved ? '你收藏的重点对比岗位。' : '点击岗位详情可更新状态与填写投递备注。'}</p>
        </div>
      </div>
      ${backupBarHtml()}
      ${
        isSaved
          ? ''
          : `<div class="track-tabs">${['', ...STAGES]
              .map(
                (s) =>
                  `<button type="button" data-stagefilter="${s}" aria-pressed="${s === trackStage}">${s || '全部'} · ${s ? base.filter((j) => state.stages[j.id] === s).length : base.length}</button>`
              )
              .join('')}</div>`
      }
      <div class="list">${out.length ? out.map(card).join('') : emptyStateHtml(!isSaved && base.length && trackStage ? 'stage' : view)}</div>
    </section>`;
  }

  function requirementDetails(j) {
    const list = j.requirements?.length
      ? `<ol class="requirement-list">${j.requirements.map((text) => `<li>${esc(text)}</li>`).join('')}</ol>`
      : '<p class="description">现有摘要见下方，逐条要求请点击右侧查看完整招聘原帖。</p>';
    const label = j.requirements?.length
      ? j.requirementsComplete
        ? '岗位要求 · 中文整理'
        : '已核实的岗位要求'
      : '岗位要求';
    return `<section class="requirements"><div class="requirements-head"><h3>${label}</h3>${sourceLink(j.url, '查看完整原帖', 'source-policy')}</div>${list}</section>`;
  }

  function employerDetails(j) {
    const types = getCompanyTypes(j);
    if (!types.length) return '';
    return `<h3>企业类型与依据</h3><ul class="employer-evidence">${types
      .map(
        (item) =>
          `<li><strong>${esc(COMPANY_TYPE_LABELS[item.type])}</strong><p class="description">${esc(item.detail)}</p><div class="employer-links">${item.sources.map((src) => sourceLink(src.url, src.label, 'source-policy')).join('')}</div></li>`
      )
      .join('')}</ul>`;
  }

  function fitDetails(j) {
    const fit = getFit(j);
    const types = Object.entries(fit)
      .map(([key, basis]) => `${majorLabels[key]}（${basisLabels[basis]}）`)
      .join('、');
    return types + (j.fitReason ? '。' + j.fitReason : '。官网专业要求见原文。');
  }

  function shareUrlFor(job) {
    const base = IS_ANDROID_APP
      ? PUBLIC_SITE_URL
      : window.location.origin === 'null'
        ? window.location.href.split('#')[0]
        : window.location.origin + window.location.pathname;
    return job ? `${base}#job/${encodeURIComponent(job.id)}` : base;
  }

  function renderModal() {
    const root = $('#modal-root');
    if (!modal) {
      root.innerHTML = '';
      document.body.classList.remove('modal-open');
      window.AndroidBridge?.setSwipeRefreshEnabled?.(true);
      document.title = DEFAULT_TITLE;
      return;
    }

    document.body.classList.add('modal-open');
    window.AndroidBridge?.setSwipeRefreshEnabled?.(false);

    if (modal.kind === 'job') {
      const j = jobs.find((item) => item.id === modal.jobId);
      if (!j) {
        modal = null;
        renderModal();
        return;
      }
      document.title = `${j.company} · ${j.title} - 数理实习观测站`;
      const saved = state.saved.includes(j.id);
      const stage = state.stages[j.id] || '未投递';
      const note = state.notes[j.id] || '';
      root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop="1">
        <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            ${logo(j.company)}
            <div class="modal-head-title">
              <b>${esc(j.company)}${j.companyAlias ? ` (${esc(j.companyAlias)})` : ''}</b>
              <small>${esc(j.field)} · ${esc(j.type)}</small>
            </div>
            <div class="modal-head-actions">
              <button type="button" class="icon-btn" data-share-job="${esc(j.id)}" title="生成微信分享卡片" aria-label="分享此岗位">${icon('share')}</button>
              <button type="button" class="icon-btn${saved ? ' on' : ''}" data-save="${esc(j.id)}" aria-pressed="${saved}" aria-label="${saved ? '取消收藏' : '收藏'}">${icon('saved')}</button>
              <button type="button" class="close-btn" data-action="close-modal" aria-label="关闭详情">${icon('x')}</button>
            </div>
          </div>
          <div class="modal-body">
            <h2 id="modal-title">${esc(j.title)}</h2>
            <p class="original">${esc(j.original)}</p>
            ${evidence(j)}
            <dl class="facts">
              <dt>工作地点</dt><dd>${esc(j.cities.join(' / '))}</dd>
              <dt>办公方式</dt><dd>${esc(workModeLabels[j.workMode] || '原帖未注明')}${j.workLocationTerms ? ' · ' + esc(j.workLocationTerms) : ''}</dd>
              <dt>学历要求</dt><dd>${esc(j.degree)}</dd>
              <dt>毕业届别</dt><dd>${esc(j.cohort)} ${j.policyUrl ? sourceLink(j.policyUrl, j.policyLabel || '项目说明', 'source-policy') : ''}</dd>
              <dt>出勤时长</dt><dd>${esc(j.attendance)}</dd>
              <dt>薪资参考</dt><dd>${j.salary ? esc(j.salary) + ' ' + sourceLink(j.salaryUrl, '薪资来源', 'source-policy') : '官网未披露'}</dd>
              ${j.published ? `<dt>官网发布</dt><dd>${esc(j.published)}</dd>` : ''}
            </dl>
            ${requirementDetails(j)}
            ${employerDetails(j)}
            <h3>专业适配</h3>
            <p class="description">${esc(fitDetails(j))}</p>
            <h3>岗位内容</h3>
            <p class="description">${esc(j.summary)}</p>
            <h3>核心技能</h3>
            <div class="tags">${j.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
            <div class="note-box">
              <label for="job-note">我的投递备注（仅保存在本机）</label>
              <textarea id="job-note" data-note-id="${esc(j.id)}" placeholder="可记录内推人、投递时间、笔试/面试要点…">${esc(note)}</textarea>
            </div>
            <p class="stamp">收录于 ${esc(j.addedOn || '2026-12-03')} · 最近核验 ${esc(j.checkedOn || lastRun || '2026-12-06')}${j.status === 'closed' ? ' · 官网已结束招聘' : ''}${unverified.has(j.id) ? ' · 本次海外节点未取得页面证据' : ''}</p>
          </div>
          <div class="modal-foot">
            <label class="stage-control">进度<span class="select-wrap"><select id="stage-select">${options(['未投递', ...STAGES], stage)}</select></span></label>
            <div class="modal-foot-btns">
              <button type="button" class="ghost-btn" data-copy-job-link="${esc(j.id)}">复制链接</button>
              <a class="main-btn" href="${safeLink(j.url)}" target="_blank" rel="noopener noreferrer">${j.status === 'closed' ? '查看原帖' : '前往官网投递'} ${icon('external')}</a>
            </div>
          </div>
        </div>
      </div>`;
      return;
    }

    if (modal.kind === 'filters') {
      const count = filtered().length;
      root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop="1">
        <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            <div class="modal-head-title"><b id="modal-title">全部筛选条件</b><small>勾选后实时刷新匹配数量</small></div>
            <button type="button" class="close-btn" data-action="close-modal" aria-label="关闭筛选">${icon('x')}</button>
          </div>
          <div class="modal-body">${filterGroupsHtml()}</div>
          <div class="modal-foot">
            <button type="button" class="secondary-btn" data-action="reset">重置全部</button>
            <button type="button" class="main-btn" data-action="close-modal" style="margin-left:auto">查看 ${count} 个岗位</button>
          </div>
        </div>
      </div>`;
      return;
    }

    if (modal.kind === 'share') {
      const targetJob = modal.jobId ? jobs.find((item) => item.id === modal.jobId) : null;
      const shareJob = targetJob && modal.shareScope !== 'site' ? targetJob : null;
      const stats = computeStats();
      const url = shareUrlFor(shareJob);
      const text = window.ShareCard.buildShareText(shareJob, stats, url);

      root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop="1">
        <div class="modal-sheet compact" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            <div class="modal-head-title">
              <b id="modal-title">${shareJob ? '分享岗位到微信' : '分享数理实习观测站'}</b>
              <small>支持微信直接打开链接或保存海报图转发</small>
            </div>
            <button type="button" class="close-btn" data-action="close-modal" aria-label="关闭分享">${icon('x')}</button>
          </div>
          <div class="modal-body">
            ${
              targetJob
                ? `<div class="track-tabs" style="margin-bottom:12px">
                    <button type="button" data-share-scope="job" aria-pressed="${Boolean(shareJob)}">分享当前岗位</button>
                    <button type="button" data-share-scope="site" aria-pressed="${!shareJob}">分享整个观测站</button>
                  </div>`
                : ''
            }
            <div class="share-box">
              <div class="share-copy-card">
                <pre id="share-text-preview">${esc(text)}</pre>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button type="button" class="main-btn" data-copy-share="text">一键复制微信分享文案</button>
                  <button type="button" class="secondary-btn" data-copy-share="url">仅复制链接</button>
                  ${IS_ANDROID_APP ? '<button type="button" class="secondary-btn" data-action="native-share-text">系统转发给微信</button>' : ''}
                </div>
                ${
                  !IS_ANDROID_APP && !window.OFFLINE_CATALOG
                    ? `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                        <span style="font-size:12px;color:var(--muted)">安卓手机可安装独立 App（离线可用＋每日同步）</span>
                        <a class="secondary-btn" href="${APK_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">${icon('download')}下载安卓 App (.apk)</a>
                      </div>`
                    : ''
                }
              </div>
              <div class="poster-wrap">
                <img id="share-poster-img" class="poster-img" alt="微信分享海报预览">
                <p class="poster-tip">${IS_ANDROID_APP ? '可保存海报到相册或直接通过系统分享发到微信' : '微信内可直接长按上方海报图转发给好友或保存相册'}</p>
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <a id="poster-download" class="secondary-btn" download="数理实习观测站-分享海报.png" href="#">${icon('download')}${IS_ANDROID_APP ? '存相册' : '下载海报图'}</a>
            ${IS_ANDROID_APP ? '<button type="button" class="secondary-btn" data-action="native-share-poster">发微信海报</button>' : ''}
            <button type="button" class="main-btn" data-action="close-modal" style="margin-left:auto">完成</button>
          </div>
        </div>
      </div>`;

      const offscreen = document.createElement('canvas');
      const dataUrl = window.ShareCard.renderPosterDataUrl(offscreen, { job: shareJob, stats, url, lastRun });
      const img = $('#share-poster-img');
      const dl = $('#poster-download');
      if (img) img.src = dataUrl;
      if (dl) dl.href = dataUrl;
      return;
    }

    if (modal.kind === 'log') {
      root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop="1">
        <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            <div class="modal-head-title">
              <b id="modal-title">每日 09:00 自动更新日志</b>
              <small>GitHub Actions 每天北京时间 09:00 自动巡检官方招聘接口</small>
            </div>
            <button type="button" class="close-btn" data-action="close-modal" aria-label="关闭日志">${icon('x')}</button>
          </div>
          <div class="modal-body">
            <div class="log-list">${
              updateLog.length
                ? updateLog
                    .map(
                      (entry) => `<article class="log-item">
                        <div class="log-item-head">
                          <span class="log-date">${esc(entry.date)}</span>
                          <span class="watch-badge">${entry.trigger === 'scheduled' ? '09:00 自动巡检' : entry.trigger === 'initial-sync' ? '版本基线同步' : '手动触发更新'}</span>
                        </div>
                        <div class="log-stats">
                          <span class="tag">在招 ${entry.totalActive ?? '-'}</span>
                          <span class="tag fit-tag">新增 +${entry.addedCount ?? 0}</span>
                          <span class="tag">核验 ${entry.verifiedCount ?? 0}</span>
                          ${entry.closedCount ? `<span class="tag">下线 -${entry.closedCount}</span>` : ''}
                          ${entry.unverifiedCount ? `<span class="tag">待复核 ${entry.unverifiedCount}</span>` : ''}
                        </div>
                        ${entry.notes ? `<p class="description" style="margin-bottom:8px">${esc(entry.notes)}</p>` : ''}
                        ${
                          entry.added?.length
                            ? `<div class="log-jobs">${entry.added
                                .map((item) => `<button type="button" class="log-job-btn" data-detail="${esc(item.id)}">+ ${esc(item.company)} · ${esc(item.title)}</button>`)
                                .join('')}</div>`
                            : ''
                        }
                      </article>`
                    )
                    .join('')
                : '<p class="description">暂无更新记录。</p>'
            }</div>
          </div>
          <div class="modal-foot">
            <button type="button" class="main-btn" data-action="close-modal" style="margin-left:auto">知道了</button>
          </div>
        </div>
      </div>`;
      return;
    }

    if (modal.kind === 'backup') {
      root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop="1">
        <div class="modal-sheet compact" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            <div class="modal-head-title"><b id="modal-title">导入进度与收藏备份</b><small>将其他设备或浏览器导出的 JSON 粘贴到下方即可恢复</small></div>
            <button type="button" class="close-btn" data-action="close-modal" aria-label="关闭备份">${icon('x')}</button>
          </div>
          <div class="modal-body">
            <div class="note-box" style="margin-top:0">
              <label for="backup-input">备份 JSON 内容</label>
              <textarea id="backup-input" style="min-height:140px;font-family:var(--mono);font-size:12px" placeholder='{"saved":[...],"stages":{...},"notes":{...}}'></textarea>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="secondary-btn" data-action="close-modal">取消</button>
            <button type="button" class="main-btn" data-action="apply-backup" style="margin-left:auto">确认导入并合并</button>
          </div>
        </div>
      </div>`;
    }
  }

  function closeModal() {
    const wasJob = modal?.kind === 'job';
    modal = null;
    renderModal();
    if (wasJob && location.hash.startsWith('#job/')) {
      history.replaceState(null, '', '#discover');
    }
  }

  function openJob(id) {
    if (!jobs.some((j) => j.id === id)) return;
    modal = { kind: 'job', jobId: id };
    if (location.hash !== `#job/${id}`) {
      history.replaceState(null, '', `#job/${encodeURIComponent(id)}`);
    }
    renderModal();
  }

  function toggleQuick(key) {
    const f = state.filters;
    const toggleArr = (arrKey, val) => {
      const idx = f[arrKey].indexOf(val);
      if (idx >= 0) f[arrKey].splice(idx, 1);
      else f[arrKey].push(val);
    };
    if (key === 'shanghai') toggleArr('cities', '上海');
    else if (key === 'remote') f.remoteOnly = !f.remoteOnly;
    else if (key === 'math') toggleArr('major', '数学适配');
    else if (key === 'physics') toggleArr('major', '物理适配');
    else if (key === 'open') toggleArr('major', '不限专业');
    else if (key === 'salary') f.salaryOnly = !f.salaryOnly;
    else if (key === 'f500') toggleArr('employer', '世界 500 强');
    else if (key === 'vc') toggleArr('employer', '创投机构被投');
    else if (key === 'recent') f.recentOnly = !f.recentOnly;
    persist();
    renderWorkspace();
  }

  function toggleFilter(k, v) {
    const arr = state.filters[k];
    state.filters[k] = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
    persist();
    renderWorkspace();
    if (modal?.kind === 'filters') {
      const top = document.querySelector('#modal-root .modal-body')?.scrollTop || 0;
      renderModal();
      const body = document.querySelector('#modal-root .modal-body');
      if (body) body.scrollTop = top;
    }
  }

  function resetFilters() {
    state.filters = defaultFilters();
    persist();
    renderWorkspace();
    if (modal?.kind === 'filters') {
      const top = document.querySelector('#modal-root .modal-body')?.scrollTop || 0;
      renderModal();
      const body = document.querySelector('#modal-root .modal-body');
      if (body) body.scrollTop = top;
    }
    toast('已重置全部筛选条件');
  }

  function applyHash() {
    const rawHash = location.hash.slice(1);
    if (rawHash.startsWith('job/')) {
      const targetId = decodeURIComponent(rawHash.slice(4));
      view = 'discover';
      renderWorkspace();
      if (loaded) openJob(targetId);
      else modal = { kind: 'job', jobId: targetId };
      return;
    }

    const [route, queryStr] = rawHash.split('?');
    view = Object.hasOwn(VIEWS, route) ? route : 'discover';
    if (queryStr && view === 'discover') {
      const params = new URLSearchParams(queryStr);
      if (params.has('city')) state.filters.cities = params.getAll('city');
      if (params.has('mode')) state.filters.mode = params.getAll('mode');
      if (params.has('q')) state.filters.query = params.get('q') || '';
    }
    modal = null;
    renderModal();
    updateMetrics();
    renderWorkspace();
  }

  function readRemoteCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(REMOTE_CACHE_KEY) || 'null');
      return parsed && parsed.catalog && Array.isArray(parsed.catalog.jobs) ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeRemoteCache(catalog, logData) {
    try {
      localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify({ catalog, logData, fetchedAt: Date.now() }));
    } catch {}
  }

  function applyCatalogAndRender(catalog, logData) {
    const activeEl = document.activeElement;
    const focusedId = activeEl?.id || '';
    const selStart = typeof activeEl?.selectionStart === 'number' ? activeEl.selectionStart : null;
    hydrateCatalog(catalog, logData);
    for (const [key] of FILTER_DEFS) {
      const opts = orderedOptions(key);
      state.filters[key] = state.filters[key].filter((v) => opts.includes(v));
    }
    updateMetrics();
    renderWorkspace();
    if (focusedId === 'query' || focusedId === 'dir-query') {
      const nextInput = $(`#${focusedId}`);
      if (nextInput) {
        nextInput.focus({ preventScroll: true });
        if (selStart !== null && typeof nextInput.setSelectionRange === 'function') {
          nextInput.setSelectionRange(selStart, selStart);
        }
      }
    }
    if (modal?.kind === 'job') {
      renderModal();
    } else if (!modal && location.hash.startsWith('#job/')) {
      openJob(decodeURIComponent(location.hash.slice(5)));
    }
  }

  async function fetchPairWithTimeout(base, bustCache, timeoutMs) {
    const suffix = bustCache ? `?t=${Date.now()}` : '';
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const opts = { cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}) };
      const [catRes, logRes] = await Promise.all([
        fetch(`${base}catalog.json${suffix}`, opts),
        fetch(`${base}update-log.json${suffix}`, opts).catch(() => null),
      ]);
      if (!catRes.ok) throw new Error('HTTP ' + catRes.status);
      const catalog = await catRes.json();
      const logData = logRes && logRes.ok ? await logRes.json().catch(() => null) : null;
      return { catalog, logData };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function loadData(forceRemote = false) {
    if (window.OFFLINE_CATALOG) {
      updateMetrics();
      applyHash();
      return;
    }
    try {
      if (!IS_ANDROID_APP) {
        const { catalog, logData } = await fetchPairWithTimeout('./data/', false, 15000);
        applyCatalogAndRender(catalog, logData);
        return;
      }

      if (!forceRemote) {
        const cached = readRemoteCache();
        if (cached) {
          applyCatalogAndRender(cached.catalog, cached.logData);
        } else {
          try {
            const localPair = await fetchPairWithTimeout('./data/', false, 5000);
            applyCatalogAndRender(localPair.catalog, localPair.logData);
          } catch {}
        }
      }

      try {
        const remotePair = await fetchPairWithTimeout(REMOTE_DATA_BASE, true, 10000);
        writeRemoteCache(remotePair.catalog, remotePair.logData);
        applyCatalogAndRender(remotePair.catalog, remotePair.logData);
        if (forceRemote) {
          toast(`已同步云端最新岗位（${computeStats().active} 个在招）`);
        }
      } catch {
        if (!loaded) {
          loadError = true;
          renderResults();
        } else if (forceRemote) {
          toast('当前网络不可用，已展示本地缓存数据');
        }
      }
    } catch {
      if (!loaded) {
        loadError = true;
        renderResults();
      }
    } finally {
      window.AndroidBridge?.onRefreshDone?.();
    }
  }

  function currentShareContext() {
    const targetJob = modal?.jobId ? jobs.find((item) => item.id === modal.jobId) : null;
    const shareJob = targetJob && modal.shareScope !== 'site' ? targetJob : null;
    const url = shareUrlFor(shareJob);
    return { shareJob, url, text: window.ShareCard.buildShareText(shareJob, computeStats(), url) };
  }

  document.addEventListener('click', async (e) => {
    if (e.target.dataset?.modalBackdrop) {
      closeModal();
      return;
    }
    const posterDl = e.target.closest('#poster-download');
    if (posterDl && IS_ANDROID_APP && window.AndroidBridge?.savePosterBase64) {
      e.preventDefault();
      const href = posterDl.getAttribute('href') || '';
      const b64 = href.includes('base64,') ? href.split('base64,')[1] : '';
      if (b64) {
        const ok = window.AndroidBridge.savePosterBase64(b64, '数理实习观测站-分享海报.png');
        toast(ok ? '海报已保存到相册（Pictures/数理实习观测站）' : '保存失败，请使用「发微信海报」直接转发');
      }
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;

    if (d.detail) {
      openJob(d.detail);
      return;
    }
    if (d.save) {
      const was = state.saved.includes(d.save);
      state.saved = was ? state.saved.filter((x) => x !== d.save) : [...state.saved, d.save];
      const ok = persist();
      renderWorkspace();
      const modalSaveBtn = document.querySelector(`#modal-root [data-save="${CSS.escape(d.save)}"]`);
      if (modalSaveBtn) {
        modalSaveBtn.classList.toggle('on', !was);
        modalSaveBtn.setAttribute('aria-pressed', String(!was));
        modalSaveBtn.setAttribute('aria-label', !was ? '取消收藏' : '收藏');
      }
      toast(ok ? (was ? '已取消收藏' : '已加入我的收藏') : '已更新（浏览器限制写入本地存储）');
      return;
    }
    if (d.shareJob) {
      modal = { kind: 'share', jobId: d.shareJob, shareScope: 'job' };
      renderModal();
      return;
    }
    if (d.shareScope && modal?.kind === 'share') {
      modal.shareScope = d.shareScope;
      renderModal();
      return;
    }
    if (d.copyJobLink) {
      const job = jobs.find((item) => item.id === d.copyJobLink);
      const ok = await window.ShareCard.copyText(shareUrlFor(job));
      toast(ok ? '已复制岗位直达链接，可粘贴到微信' : '复制失败，请手动复制浏览器地址栏');
      return;
    }
    if (d.copyShare) {
      const { url, text } = currentShareContext();
      const payload = d.copyShare === 'url' ? url : text;
      const ok = await window.ShareCard.copyText(payload);
      toast(ok ? (d.copyShare === 'url' ? '已复制直达链接' : '已复制微信分享文案与链接') : '复制失败，请长按文本手动复制');
      return;
    }
    if (d.action === 'native-share-text' && window.AndroidBridge?.shareText) {
      const { text } = currentShareContext();
      window.AndroidBridge.shareText(text);
    }
    if (d.action === 'native-share-poster' && window.AndroidBridge?.sharePosterBase64) {
      const { text } = currentShareContext();
      const src = $('#share-poster-img')?.getAttribute('src') || '';
      const b64 = src.includes('base64,') ? src.split('base64,')[1] : '';
      if (b64) window.AndroidBridge.sharePosterBase64(b64, text);
    }
    if (d.quick) {
      toggleQuick(d.quick);
      return;
    }
    if (d.metric) {
      if (d.metric === 'companies') {
        location.hash = '#companies';
        return;
      }
      state.filters = defaultFilters();
      if (d.metric === 'shanghai') state.filters.cities = ['上海'];
      if (d.metric === 'remote') state.filters.remoteOnly = true;
      persist();
      if (view !== 'discover') location.hash = '#discover';
      else renderWorkspace();
      return;
    }
    if ('stagefilter' in d) {
      trackStage = d.stagefilter;
      renderWorkspace();
      return;
    }
    if (d.remove) {
      toggleFilter(d.remove, d.value);
      return;
    }
    if (d.action === 'close-modal') closeModal();
    if (d.action === 'reset') resetFilters();
    if (d.action === 'clear-query') {
      state.filters.query = '';
      persist();
      renderResults();
      const qEl = $('#query');
      if (qEl) {
        qEl.value = '';
        qEl.focus();
      }
    }
    if (d.action === 'open-filters') {
      modal = { kind: 'filters' };
      renderModal();
    }
    if (d.action === 'open-share') {
      modal = { kind: 'share', shareScope: 'site' };
      renderModal();
    }
    if (d.action === 'open-log') {
      modal = { kind: 'log' };
      renderModal();
    }
    if (d.action === 'open-backup') {
      modal = { kind: 'backup' };
      renderModal();
    }
    if (d.action === 'toggle-closed') {
      showClosed = !showClosed;
      renderResults();
    }
    if (d.action === 'reload-data') {
      loadError = false;
      renderResults();
      loadData();
    }
    if (d.action === 'export-backup') {
      const payload = JSON.stringify({ saved: state.saved, stages: state.stages, notes: state.notes }, null, 2);
      const copied = await window.ShareCard.copyText(payload);
      toast(copied ? '已复制个人收藏与进度备份 JSON' : '导出失败');
    }
    if (d.action === 'apply-backup') {
      try {
        const raw = JSON.parse($('#backup-input')?.value || '{}');
        if (Array.isArray(raw.saved)) state.saved = [...new Set([...state.saved, ...raw.saved.filter((x) => typeof x === 'string')])];
        if (raw.stages && typeof raw.stages === 'object') {
          for (const [id, st] of Object.entries(raw.stages)) if (STAGES.includes(st)) state.stages[id] = st;
        }
        if (raw.notes && typeof raw.notes === 'object') {
          for (const [id, txt] of Object.entries(raw.notes)) if (typeof txt === 'string' && txt.trim()) state.notes[id] = txt;
        }
        persist();
        closeModal();
        renderWorkspace();
        toast('已成功恢复并合并个人进度');
      } catch {
        toast('备份格式无效，请检查是否完整复制了 JSON');
      }
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'query') {
      state.filters.query = el.value;
      persist();
      renderResults();
    }
    if (el.id === 'dir-query') {
      dirQuery = el.value;
      renderWorkspace();
      const input = $('#dir-query');
      if (input) {
        input.focus();
        input.setSelectionRange(dirQuery.length, dirQuery.length);
      }
    }
    if (el.id === 'job-note' && el.dataset.noteId) {
      const id = el.dataset.noteId;
      if (el.value.trim()) state.notes[id] = el.value;
      else delete state.notes[id];
      persist();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.filter) {
      const k = el.dataset.filter;
      const v = el.value;
      const inModal = Boolean(el.closest('#modal-root'));
      toggleFilter(k, v);
      const scope = inModal ? '#modal-root ' : '#filters ';
      document.querySelector(`${scope}[data-filter="${k}"][value="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
    }
    if (el.id === 'sort') {
      state.filters.sort = el.value;
      persist();
      renderResults();
    }
    if (el.id === 'stage-select' && modal?.kind === 'job') {
      const id = modal.jobId;
      if (el.value === '未投递') delete state.stages[id];
      else state.stages[id] = el.value;
      persist();
      renderWorkspace();
      toast('投递进度已更新');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal) closeModal();
  });

  window.addEventListener('hashchange', applyHash);
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = readState();
      renderWorkspace();
      if (modal) renderModal();
    }
  });

  window.__appHandleBack = function () {
    if (modal) {
      closeModal();
      return true;
    }
    const isTabSubRoute = view !== 'discover' || (location.hash && location.hash !== '#discover' && !location.hash.startsWith('#job/'));
    if (isTabSubRoute) {
      history.replaceState(null, '', '#discover');
      applyHash();
      return true;
    }
    return false;
  };
  window.__appRefreshData = function () {
    loadData(true);
  };

  applyHash();
  loadData();
})();
