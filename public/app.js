(function () {
  'use strict';

  /* ======================================================================
     数理实习观测站 · App 3.0
     ====================================================================== */

  const APP_VERSION = '2.5.0';
  const DEFAULT_TITLE = '数理实习观测站';
  const STORAGE_KEY = 'physics-intern-atlas.v1';
  const PUBLIC_SITE_URL = 'https://chenxiaocheng0618-ctrl.github.io/math-physics-interns/';
  const REMOTE_DATA_BASE = 'https://chenxiaocheng0618-ctrl.github.io/math-physics-interns/data/';
  const REMOTE_WORKFLOW_URL = 'https://github.com/chenxiaocheng0618-ctrl/math-physics-interns/actions/workflows/daily-update.yml';
  const APK_DOWNLOAD_URL = 'https://github.com/chenxiaocheng0618-ctrl/math-physics-interns/releases/latest/download/math-physics-interns.apk';
  const REMOTE_CACHE_KEY = 'physics-intern-atlas.remote-cache.v1';
  const IS_ANDROID_APP = Boolean(window.AndroidBridge) || location.hostname === 'appassets.androidplatform.net';

  const TABS = [
    ['discover', '发现', 'compass'],
    ['saved', '收藏', 'bookmark'],
    ['track', '投递', 'plane'],
    ['more', '资源', 'grid'],
  ];
  const TAB_KEYS = TABS.map((t) => t[0]);
  const STAGES = ['已投递', '面试中', '已结束'];
  const SORTS = [
    ['上海优先', '推荐'],
    ['最新发布', '最新'],
    ['公司名称', '公司'],
  ];
  const USST_TRACKS = ['光学/光电子', '物理仿真', '应用数学'];
  const FILTER_DEFS = [
    ['tracks', '上理工方向'],
    ['major', '专业适配'],
    ['cities', '工作城市'],
    ['mode', '办公方式'],
    ['employer', '企业类型'],
    ['field', '岗位方向'],
    ['type', '实习类型'],
  ];

  const ICONS = {
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    bookmark: '<path d="M7 3.5h10a1 1 0 0 1 1 1V20.5l-6-4-6 4V4.5a1 1 0 0 1 1-1z"/>',
    plane: '<path d="M21 3 10.6 13.4"/><path d="M21 3 14.4 21l-3.8-7.6L3 9.6z"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    xcircle: '<circle cx="12" cy="12" r="9.5"/><path d="m9 9 6 6m0-6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevR: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    chevD: '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
    share: '<path d="M12 3.5v11"/><path d="m7.5 8 4.5-4.5L16.5 8"/><path d="M6 11.5H5.5a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5H18"/>',
    arrowUR: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
    sliders: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    pin: '<path d="M19 10.2c0 4.9-7 10.3-7 10.3s-7-5.4-7-10.3a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.4"/>',
    cap: '<path d="m2.5 9 9.5-4.5L21.5 9 12 13.5z"/><path d="M6.5 11v4.6c3.6 2.6 7.4 2.6 11 0V11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.2 2"/>',
    building: '<path d="M4 20.5h16M6 20.5V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 15 5v15.5M15 9.5h2.5A1.5 1.5 0 0 1 19 11v9.5"/><path d="M9 7.5h3M9 11h3M9 14.5h3"/>',
    yen: '<circle cx="12" cy="12" r="9"/><path d="m8.5 7 3.5 5 3.5-5M12 12v5.5M9 12.5h6M9 15h6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    sparkles: '<path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.7l-1.6-5.5L5 10.6 10.4 9z"/><path d="M19 3v3M17.5 4.5h3"/>',
    shield: '<path d="M12 3 19.5 6v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.1-1.1"/>',
    copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/>',
    upload: '<path d="M12 15.5v-11"/><path d="M7.5 9 12 4.5 16.5 9"/><path d="M4.5 19.5h15"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 4v4.5H8"/><path d="M12 7.5V12l3 2"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 4.5-4.5 3 3 3-3 5.5 5.5"/>',
    message: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6v.1"/>',
    droplet: '<path d="M12 2.8s6.5 7.2 6.5 11.7a6.5 6.5 0 1 1-13 0C5.5 10 12 2.8 12 2.8z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5"/><path d="M4 3.5v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5"/><path d="M20 20.5v-4h-4"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    wave: '<path d="M3 12c2.2 0 2.2-5 4.5-5s2.2 10 4.5 10 2.2-10 4.5-10S18.8 12 21 12"/>',
  };

  const LOGOS = [
    [/英伟达|NVIDIA/i, 'NV', '#eaf3db', '#4f8a12'],
    [/小红书/i, '小红书', '#ffebed', '#d0283c'],
    [/科磊|KLA/i, 'KLA', '#edf0fb', '#2f4fb4'],
    [/百度/i, 'Bai', '#edf1ff', '#2f5bd6'],
    [/阿斯麦|ASML/i, 'ASML', '#e8f1fa', '#1e5aa8'],
    [/英仕曼|Man Group/i, 'MAN', '#e8f1f8', '#255b8a'],
    [/WorldQuant|世坤/i, 'WQ', '#eceff5', '#3d567a'],
    [/智元/i, 'AGI', '#e5f4ef', '#14806f'],
    [/蔚来/i, 'NIO', '#e7f3fa', '#1a6aa8'],
    [/Optiver/i, 'OPT', '#fff0e6', '#d4581a'],
    [/迪士尼|Disney/i, 'DSN', '#edf1fc', '#3456b0'],
    [/启迈|QIMA/i, 'QIMA', '#eaf3f8', '#1f6a97'],
    [/仙工/i, 'SEER', '#eaeffb', '#3150b0'],
    [/Apple/i, 'Apple', '#eceff3', '#1d1d1f'],
    [/激光/i, '激光', '#eaf4f6', '#177480'],
    [/乐鑫/i, 'ESP', '#ffeceb', '#d0362e'],
    [/杉数/i, '杉数', '#eef1fa', '#3552a3'],
    [/得物/i, '得物', '#eaf7f6', '#0f8079'],
    [/Sereact/i, 'SR', '#efeefc', '#5b45c9'],
    [/它石/i, 'TARS', '#eaf3f9', '#21609b'],
    [/地平线/i, 'HRZ', '#ebf2fc', '#2a58b0'],
    [/MiniMax/i, 'MM', '#f5ecfb', '#7d36b8'],
    [/光启无界|Lumicross/i, '光启', '#e7f6f2', '#0f7a68'],
    [/Meshy/i, 'Me', '#f3edfc', '#6a3fc0'],
    [/石墨/i, '石墨', '#e9f2fb', '#2265ad'],
    [/PicWiz/i, 'PW', '#fff1e8', '#c25a12'],
    [/字节/i, '字节', '#e6f2f8', '#1f6fa8'],
    [/腾讯/i, '腾讯', '#e5f2fc', '#1a66b5'],
    [/美团/i, '美团', '#fbf2d6', '#8a6a08'],
    [/阿里/i, '阿里', '#fff0e3', '#c2630c'],
    [/米哈游/i, 'miH', '#edf1fb', '#4064a8'],
    [/特斯拉|Tesla/i, 'T', '#fdeced', '#c8202b'],
    [/村田/i, '村田', '#eaf1f8', '#2c5f8c'],
    [/纳峰/i, '纳峰', '#eaf4f0', '#17725f'],
    [/赛默飞|Thermo/i, 'TMO', '#fdeced', '#b8252d'],
    [/丹纳赫|Danaher|Leica/i, 'DHR', '#eaf2fb', '#195aa3'],
    [/应用材料|Applied/i, 'AMAT', '#e8f4fa', '#126e9e'],
    [/楷登|Cadence/i, 'CDNS', '#fdeff1', '#b4293d'],
    [/博世|Bosch/i, 'Bosch', '#fdeeed', '#c52b27'],
    [/科思创|Covestro/i, 'COV', '#f1f0fc', '#5244b8'],
    [/Jump/i, 'JUMP', '#e8f3ef', '#14775c'],
    [/Tower/i, 'TRC', '#eef1f8', '#334d8a'],
    [/蔡司|ZEISS/i, 'ZEISS', '#eaf1fa', '#164d91'],
    [/牛津|Oxford/i, 'OXI', '#eaf4f6', '#156d7e'],
    [/COMSOL/i, 'COM', '#edf1fb', '#2a52a8'],
  ];

  /* ---------------- helpers ---------------- */
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const icon = (k, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" aria-hidden="true" viewBox="0 0 24 24">${ICONS[k] || ''}</svg>`;
  const BRAND_SVG = `<svg viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="bm-g" x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d1f45"/><stop offset=".6" stop-color="#14408a"/><stop offset="1" stop-color="#0f8c86"/></linearGradient></defs><rect width="128" height="128" rx="30" fill="url(#bm-g)"/><ellipse cx="64" cy="64" rx="44" ry="17" transform="rotate(-30 64 64)" fill="none" stroke="#d6ecf5" stroke-width="5" stroke-opacity=".9"/><ellipse cx="64" cy="64" rx="44" ry="17" transform="rotate(30 64 64)" fill="none" stroke="#7fe3d3" stroke-width="5" stroke-opacity=".9"/><circle cx="64" cy="64" r="10" fill="#7be0cf"/><circle cx="97" cy="45" r="5" fill="#e5f6fb"/></svg>`;
  const brandMark = (cls = '') => `<span class="brand-mark ${cls}">${BRAND_SVG}</span>`;

  function haptic(kind = 'tap') {
    try {
      window.AndroidBridge?.haptic?.(kind);
    } catch {}
  }

  function fmtDate(d) {
    return d ? d.replaceAll('-', '.') : '';
  }

  function todayEyebrow() {
    const now = new Date();
    const wk = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()];
    return `${now.getMonth() + 1}月${now.getDate()}日 ${wk}`;
  }

  /* ---------------- persisted state ---------------- */
  function defaultFilters() {
    return {
      cities: [],
      tracks: [],
      major: [],
      employer: [],
      mode: [],
      field: [],
      type: [],
      hiddenOnly: false,
      todayOnly: false,
      crackableOnly: false,
      remoteOnly: false,
      salaryOnly: false,
      recentOnly: false,
      query: '',
      sort: '上海优先',
    };
  }

  function clampGlassAlpha(v) {
    const num = parseFloat(v);
    if (Number.isNaN(num)) return 0.62;
    return Math.max(0.15, Math.min(0.95, Math.round(num * 100) / 100));
  }

  function applyGlassAlpha(alpha) {
    const v = clampGlassAlpha(alpha);
    document.documentElement.style.setProperty('--glass-alpha', String(v));
    return v;
  }

  function readState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
      const filters = defaultFilters();
      for (const k of ['cities', 'tracks', 'major', 'employer', 'mode', 'field', 'type']) {
        if (Array.isArray(raw.filters?.[k])) filters[k] = raw.filters[k].filter((x) => typeof x === 'string');
      }
      for (const f of ['hiddenOnly', 'todayOnly', 'crackableOnly', 'remoteOnly', 'salaryOnly', 'recentOnly']) {
        if (typeof raw.filters?.[f] === 'boolean') filters[f] = raw.filters[f];
      }
      if (SORTS.some(([v]) => v === raw.filters?.sort)) filters.sort = raw.filters.sort;
      const saved = Array.isArray(raw.saved) ? raw.saved.filter((x) => typeof x === 'string') : [];
      const stages = Object.fromEntries(Object.entries(raw.stages || {}).filter(([, v]) => STAGES.includes(v)));
      const notes = Object.fromEntries(Object.entries(raw.notes || {}).filter(([, v]) => typeof v === 'string' && v.trim()));
      const glassAlpha = clampGlassAlpha(raw.glassAlpha);
      return { filters, saved, stages, notes, glassAlpha };
    } catch {
      return { filters: defaultFilters(), saved: [], stages: {}, notes: {}, glassAlpha: 0.62 };
    }
  }

  function persist() {
    try {
      const { filters, saved, stages, notes, glassAlpha } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ filters: { ...filters, query: '' }, saved, stages, notes, glassAlpha }));
      return true;
    } catch {
      return false;
    }
  }

  let state = readState();
  applyGlassAlpha(state.glassAlpha);
  let jobs = [];
  let directories = [];
  let supplierWatch = [];
  let companiesMap = {};
  let blacklist = [];
  let unverified = new Set();
  let lastRun = null;
  let lastRunAt = null;
  let updateLog = [];
  let loaded = false;
  let loadError = false;
  let remoteVersion = null;
  let updateBannerDismissed = false;
  let syncing = false;
  let view = 'discover';
  let trackStage = '';
  let dirQuery = '';
  let sheet = null; // { kind, jobId?, scope? }
  let pendingJobId = null;
  let toastTimer = null;
  let titleObserver = null;
  const scrollMemo = {};

  function hydrateCatalog(catalog, logData, compData) {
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
    if (logData && Array.isArray(logData.entries)) updateLog = logData.entries;
    if (compData && compData.companies && typeof compData.companies === 'object') {
      companiesMap = compData.companies;
      blacklist = Array.isArray(compData.blacklist) ? compData.blacklist : [];
    }
  }

  if (window.OFFLINE_CATALOG) hydrateCatalog(window.OFFLINE_CATALOG, window.OFFLINE_UPDATE_LOG, window.OFFLINE_COMPANIES);

  /* ---------------- domain logic ---------------- */
  function logoSpec(name) {
    const spec = LOGOS.find(([re]) => re.test(name || ''));
    if (spec) return { text: spec[1] || String(name).slice(0, 2), bg: spec[2], fg: spec[3] };
    return { text: String(name || '?').slice(0, 2), bg: '#eef1f6', fg: '#3a5573' };
  }

  function mono(name, size = '') {
    const s = logoSpec(name);
    const long = [...s.text].length >= 3 ? ' long' : '';
    return `<span class="mono ${size}${long}" aria-hidden="true" style="--mono-bg:${s.bg};--mono-fg:${s.fg}">${esc(s.text)}</span>`;
  }

  function safeLink(url) {
    return /^https:\/\/[^/]+/i.test(url || '') ? esc(url) : '#';
  }

  function extLink(url, label) {
    return `<a class="link" href="${safeLink(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${icon('arrowUR')}</a>`;
  }

  function markQuery(str) {
    return esc(str).replace(
      /\b(?:physics|math(?:s|ematics)?)\b|(?:应用|理论|计算|工程|半导体)?物理(?:学)?|数学|专业不限|不限专业|专业[、/与及]年级不限/gi,
      (x) => `<mark>${x}</mark>`
    );
  }

  function isRecentJob(j) {
    const baseMs = Date.parse(lastRun || '2026-12-06');
    const addedMs = Date.parse(j.addedOn || j.checkedOn || '');
    if (Number.isNaN(baseMs) || Number.isNaN(addedMs)) return false;
    return baseMs - addedMs <= 4 * 86400000;
  }

  function companyProfile(j) {
    if (!j?.company) return null;
    if (Object.hasOwn(companiesMap, j.company)) return companiesMap[j.company];
    const target = `${j.company} ${j.companyAlias || ''}`.toLocaleLowerCase();
    return Object.values(companiesMap).find(
      (c) => target.includes(c.name.toLocaleLowerCase()) || (c.alias && target.includes(c.alias.toLocaleLowerCase()))
    ) || null;
  }

  function isBlacklistedJob(j) {
    const p = companyProfile(j);
    if (p?.isBlacklisted) return true;
    const hay = `${j.company || ''} ${j.companyAlias || ''}`.toLocaleLowerCase();
    return blacklist.some((kw) => hay.includes(kw.toLocaleLowerCase()));
  }

  function isHiddenChampionJob(j) {
    const p = companyProfile(j);
    return Boolean(p?.isHiddenChampion && !isBlacklistedJob(j));
  }

  function isAddedToday(j) {
    return Boolean(lastRun && j.addedOn === lastRun);
  }

  function isCrackableJob(j) {
    return j.opportunityType === 'crackable';
  }

  function jobTracks(j) {
    if (Array.isArray(j.tracks) && j.tracks.length) return j.tracks;
    const p = companyProfile(j);
    if (p?.tracks?.length) return p.tracks;
    if (j.field === '光学与硬件') return ['光学/光电子'];
    if (j.field === '量化研究' || j.field === '数据科学' || j.field === 'AI 与科学计算') return ['应用数学'];
    return ['物理仿真'];
  }

  function starsText(n) {
    if (n === null || n === undefined) return '待核实';
    const k = Math.max(1, Math.min(5, Number(n) || 1));
    return '★'.repeat(k) + '☆'.repeat(5 - k);
  }

  function clientOutreachFallback(j) {
    if (j.outreach && j.outreach.zh && j.outreach.en && j.outreach.linkedinQuery) return j.outreach;
    const co = j.company || '';
    const enCo = j.companyAlias || co;
    const shortTitle = String(j.title || '').slice(0, 18);
    const tracks = jobTracks(j);
    const pitchZh = tracks.includes('光学/光电子')
      ? 'Zemax光路建模与Python成像处理'
      : tracks.includes('应用数学')
        ? '数值优化、统计建模与Python/C++'
        : '多物理场有限元仿真(COMSOL)与C++/Python';
    const zh = isCrackableJob(j)
      ? `您好！我是上理工物理与数学研一学生，看到${co}在招「${shortTitle}」。我掌握${pitchZh}，想咨询团队能否接纳3-6个月科研实习生协助建模或实验，可随时到岗。`
      : `您好！我是上理工物理与数学研一学生，应聘${co}「${shortTitle}」实习。研究涉及${pitchZh}，已有可复现科研代码，可长期线下到岗，特自荐附简历沟通。`;
    const en = `Hi, I'm a Physics & Math Master's student at USST (Shanghai) reaching out regarding ${j.original || j.title} at ${enCo}. With research experience in scientific modeling and Python/C++, I'd welcome a 3-6 month onsite internship or brief chat with the team lead.`;
    const linkedinQuery = `"${enCo}" ("Engineering" OR "Research" OR "Application") ("Manager" OR "Director" OR "Lead") Shanghai`;
    return { zh: zh.slice(0, 150), en, linkedinQuery };
  }

  function values(j, k) {
    if (k === 'tracks') return jobTracks(j);
    if (k === 'mode') return j.workMode ? [workModeLabels[j.workMode]] : [];
    if (k === 'employer') return getCompanyTypes(j).map((item) => COMPANY_TYPE_LABELS[item.type]);
    if (k !== 'major') return Array.isArray(j[k]) ? j[k] : j[k] ? [j[k]] : [];
    const fit = getFit(j);
    return Object.keys(majorLabels)
      .filter((key) => fit[key])
      .map((key) => majorLabels[key]);
  }

  function orderedOptions(k) {
    if (k === 'tracks') return USST_TRACKS;
    if (k === 'mode') return Object.values(workModeLabels);
    if (k === 'employer') return Object.values(COMPANY_TYPE_LABELS);
    return [...new Set(jobs.filter((j) => j.status !== 'closed').flatMap((j) => values(j, k)))].sort(
      (a, b) => Number(b === '上海') - Number(a === '上海') || a.localeCompare(b, 'zh-CN')
    );
  }

  function computeStats() {
    const active = jobs.filter((j) => j.status !== 'closed');
    return {
      active: active.length,
      shanghai: active.filter((j) => j.cities.includes('上海')).length,
      remoteOrHybrid: active.filter((j) => j.workMode === 'remote' || j.workMode === 'hybrid').length,
      companies: new Set(active.map((j) => j.company)).size,
      recent: active.filter(isRecentJob).length,
      hidden: active.filter(isHiddenChampionJob).length,
      crackable: active.filter(isCrackableJob).length,
      today: active.filter(isAddedToday).length,
    };
  }

  function activeFilterCount() {
    let n = FILTER_DEFS.reduce((sum, [k]) => sum + state.filters[k].length, 0);
    if (state.filters.hiddenOnly) n++;
    if (state.filters.todayOnly) n++;
    if (state.filters.crackableOnly) n++;
    if (state.filters.remoteOnly) n++;
    if (state.filters.salaryOnly) n++;
    if (state.filters.recentOnly) n++;
    return n;
  }

  function matchesFilters(j, f = state.filters) {
    if (j.status === 'closed') return false;
    if (f.hiddenOnly && !isHiddenChampionJob(j)) return false;
    if (f.todayOnly && !isAddedToday(j)) return false;
    if (f.crackableOnly && !isCrackableJob(j)) return false;
    if (!FILTER_DEFS.every(([k]) => !f[k].length || f[k].some((v) => values(j, k).includes(v)))) return false;
    if (f.remoteOnly && j.workMode !== 'remote' && j.workMode !== 'hybrid') return false;
    if (f.salaryOnly && !j.salary) return false;
    if (f.recentOnly && !isRecentJob(j)) return false;
    return true;
  }

  function filtered() {
    let out = jobs.filter((j) => matchesFilters(j));
    const words = state.filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      out = out.filter((j) => {
        const p = companyProfile(j);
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
          p?.miningSource,
          p?.shanghaiPark,
          ...jobTracks(j),
          ...values(j, 'major'),
          ...values(j, 'employer'),
          ...values(j, 'mode'),
          ...j.cities,
          ...(j.skills || []),
        ]
          .join(' ')
          .toLocaleLowerCase();
        return words.every((w) => hay.includes(w));
      });
    }
    return sortJobs(out);
  }

  function sortJobs(list) {
    return [...list].sort((a, b) => {
      if (state.filters.sort === '公司名称') return a.company.localeCompare(b.company, 'zh-CN');
      if (state.filters.sort === '最新发布') return (b.published || b.addedOn || '').localeCompare(a.published || a.addedOn || '');
      return (
        Number(b.cities.includes('上海')) - Number(a.cities.includes('上海')) ||
        Number(isRecentJob(b)) - Number(isRecentJob(a)) ||
        (b.published || b.addedOn || '').localeCompare(a.published || a.addedOn || '')
      );
    });
  }

  function shareUrlFor(job) {
    const base = IS_ANDROID_APP
      ? PUBLIC_SITE_URL
      : window.location.origin === 'null'
        ? window.location.href.split('#')[0]
        : window.location.origin + window.location.pathname;
    return job ? `${base}#job/${encodeURIComponent(job.id)}` : base;
  }

  /* ---------------- toast ---------------- */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------------- components ---------------- */
  function jobTags(j, { withField = true } = {}) {
    const fit = getFit(j);
    const tags = [];
    if (isCrackableJob(j)) tags.push('<span class="tag t-crack">可撕口子</span>');
    if (fit.math) tags.push('<span class="tag t-fit">数学</span>');
    if (fit.physics) tags.push('<span class="tag t-fit">物理</span>');
    if (fit.general) tags.push('<span class="tag t-fit">不限专业</span>');
    if (j.workMode === 'remote' || j.workMode === 'hybrid') tags.push(`<span class="tag t-mode">${esc(workModeLabels[j.workMode])}</span>`);
    if (j.salary) tags.push(`<span class="tag t-pay">${esc(j.salary)}</span>`);
    if (getCompanyTypes(j).some((t) => t.type === 'fortune500')) tags.push('<span class="tag t-badge">世界 500 强</span>');
    if (withField) tags.push(`<span class="tag">${esc(j.field)}</span>`);
    return tags.join('');
  }

  function jobIntelStrip(j) {
    const p = companyProfile(j);
    const tracks = jobTracks(j).slice(0, 2);
    if (p && !isBlacklistedJob(j)) {
      const wlbText = p.scores?.wlb ? `WLB ★${p.scores.wlb}` : 'WLB 待核实';
      const obsText = `冷门 ★${p.scores?.obscurity || 4}`;
      return `<div class="job-intel">
        <span class="intel-pill">${esc(wlbText)}</span>
        <span class="intel-pill">${esc(obsText)}</span>
        <span class="intel-pill src">${esc(p.miningSource)}</span>
        ${tracks.map((t) => `<span class="intel-pill trk">${esc(t)}</span>`).join('')}
      </div>`;
    }
    if (isBlacklistedJob(j)) {
      return `<div class="job-intel"><span class="intel-pill muted">大众大厂 · 点“冷门神仙厂”可屏蔽</span></div>`;
    }
    return '';
  }

  function jobCard(j, idx = 0) {
    const saved = state.saved.includes(j.id);
    const stage = state.stages[j.id];
    const note = state.notes[j.id];
    const meta = [j.cities.join(' / '), j.degree].filter(Boolean).join(' · ');
    const badge = isAddedToday(j)
      ? '<span class="pill-new">今日新增</span>'
      : isRecentJob(j)
        ? '<span class="pill-new">新</span>'
        : '';
    return `<article class="job${j.status === 'closed' ? ' is-closed' : ''}${isCrackableJob(j) ? ' is-crack' : ''}" data-open="${esc(j.id)}" style="--i:${Math.min(idx, 12)}" tabindex="0" role="button" aria-label="${esc(j.company)} ${esc(j.title)}">
      <div class="job-head">
        ${mono(j.company)}
        <div class="job-co"><span class="co-name">${esc(j.company)}</span>${j.companyAlias ? `<span class="co-alias">${esc(j.companyAlias)}</span>` : ''}</div>
        ${badge}
        <button type="button" class="bm${saved ? ' on' : ''}" data-save="${esc(j.id)}" aria-pressed="${saved}" aria-label="${saved ? '取消收藏' : '收藏'}">${icon('bookmark')}</button>
      </div>
      <h3 class="job-title">${esc(j.title)}</h3>
      <p class="job-meta">${icon('pin')}<span>${esc(meta)}</span></p>
      <div class="job-tags">${jobTags(j)}</div>
      ${jobIntelStrip(j)}
      ${
        stage || note
          ? `<div class="job-foot">${stage ? `<span class="stage-pill s-${STAGES.indexOf(stage)}">${esc(stage)}</span>` : ''}${note ? `<span class="note-snip">${esc(note)}</span>` : ''}</div>`
          : ''
      }
    </article>`;
  }

  function largeTitle(title, eyebrow = '', sub = '') {
    return `<header class="lt">
      ${eyebrow ? `<p class="lt-eyebrow">${esc(eyebrow)}</p>` : ''}
      <h1 class="lt-title">${esc(title)}</h1>
      ${sub ? `<p class="lt-sub">${sub}</p>` : ''}
    </header>`;
  }

  function emptyState(kind) {
    const map = {
      discover: ['search', '没有找到匹配的岗位', '试试减少筛选条件，或换一个关键词。', '<button type="button" class="btn btn-tinted sm" data-action="reset">清除全部筛选</button>'],
      saved: ['bookmark', '还没有收藏', '在岗位上轻点书签，把心仪的机会集中到这里对比。', '<a class="btn btn-tinted sm" href="#discover">去发现岗位</a>'],
      track: ['plane', '开始记录你的投递', '在岗位详情中选择「已投递」，这里会自动生成你的投递看板。', '<a class="btn btn-tinted sm" href="#discover">去发现岗位</a>'],
      stage: ['plane', '这个阶段暂无岗位', '切换到「全部」查看其他阶段。', '<button type="button" class="btn btn-tinted sm" data-stagefilter="">查看全部</button>'],
      error: ['wave', '暂时无法读取岗位', '请检查网络连接后重试。', '<button type="button" class="btn btn-primary sm" data-action="reload-data">重新加载</button>'],
    };
    const [ic, title, desc, cta] = map[kind];
    return `<div class="empty"><div class="empty-icon">${icon(ic)}</div><h3>${title}</h3><p>${desc}</p>${cta}</div>`;
  }

  function skeletons(n = 4) {
    return Array.from({ length: n }, () => '<div class="skel" aria-hidden="true"></div>').join('');
  }

  /* ---------------- views ---------------- */
  function todayCardHtml() {
    if (!loaded) return '<div class="skel" style="height:196px;border-radius:26px;margin-bottom:18px" aria-hidden="true"></div>';
    const s = computeStats();
    const timeLabel = lastRunAt ? lastRunAt.slice(11, 16) : '09:00';
    return `<section class="today" aria-label="今日观测">
      <svg class="today-orbit" viewBox="0 0 200 200" aria-hidden="true">
        <ellipse cx="100" cy="100" rx="82" ry="30" transform="rotate(-30 100 100)" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>
        <ellipse cx="100" cy="100" rx="82" ry="30" transform="rotate(30 100 100)" fill="none" stroke="rgba(123,224,207,.75)" stroke-width="1.2"/>
        <ellipse cx="100" cy="100" rx="60" ry="60" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1"/>
        <circle cx="100" cy="100" r="7" fill="rgba(123,224,207,.9)"/>
        <circle cx="160" cy="62" r="3.5" fill="#fff"/>
      </svg>
      <div class="today-top">
        <span class="live"><i></i>今日观测 · 更新于 ${esc(fmtDate(lastRun))} ${esc(timeLabel)}</span>
        <button type="button" class="today-log" data-action="open-log">日志${icon('chevR')}</button>
      </div>
      <h2 class="today-title"><b>${s.active}</b>个数理友好岗位在招</h2>
      <div class="today-stats">
        <button type="button" data-metric="shanghai"><b>${s.shanghai}</b><span>上海可投${icon('chevR')}</span></button>
        <button type="button" data-metric="remote"><b>${s.remoteOrHybrid}</b><span>远程 / 混合${icon('chevR')}</span></button>
        <button type="button" data-metric="recent"><b>${s.recent}</b><span>近期新增${icon('chevR')}</span></button>
      </div>
    </section>`;
  }

  function chipsHtml() {
    const f = state.filters;
    const cnt = activeFilterCount();
    const quick = [
      ['hidden', '仅看冷门神仙厂', f.hiddenOnly, true],
      ['today', '今日新增', f.todayOnly, true],
      ['crackable', '可撕口子', f.crackableOnly, true],
      ['track-optics', '光学/光电子', f.tracks.includes('光学/光电子')],
      ['track-sim', '物理仿真', f.tracks.includes('物理仿真')],
      ['track-math', '应用数学', f.tracks.includes('应用数学')],
      ['shanghai', '上海', f.cities.includes('上海')],
      ['remote', '远程 / 混合', f.remoteOnly],
      ['math', '数学适配', f.major.includes('数学适配')],
      ['physics', '物理适配', f.major.includes('物理适配')],
      ['open', '不限专业', f.major.includes('不限专业')],
      ['recent', '近期新增', f.recentOnly, true],
      ['salary', '已披露薪资', f.salaryOnly],
      ['f500', '世界 500 强', f.employer.includes('世界 500 强')],
      ['vc', '创投被投', f.employer.includes('创投机构被投')],
    ];
    return (
      `<button type="button" class="chip" data-action="open-filters" aria-label="全部筛选条件">${icon('sliders')}筛选${cnt ? `<span class="badge">${cnt}</span>` : ''}</button>` +
      (cnt ? '<button type="button" class="chip" data-action="reset">清除筛选</button>' : '') +
      quick
        .map(
          ([id, label, on, dot]) =>
            `<button type="button" class="chip" data-quick="${id}" aria-pressed="${on}">${dot && !on ? '<span class="dot" aria-hidden="true"></span>' : ''}${label}</button>`
        )
        .join('')
    );
  }

  function sortHtml() {
    return SORTS.map(([v, label]) => `<button type="button" data-sort="${v}" aria-pressed="${state.filters.sort === v}">${label}</button>`).join('');
  }

  function compareSemver(a, b) {
    const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pb[i] || 0) !== (pa[i] || 0)) return (pb[i] || 0) - (pa[i] || 0);
    }
    return 0;
  }

  function hasAppUpdate() {
    return Boolean(remoteVersion?.version && compareSemver(APP_VERSION, remoteVersion.version) > 0);
  }

  function updateBannerHtml() {
    if (!hasAppUpdate() || updateBannerDismissed) return '';
    return `<div class="update-banner" role="region" aria-label="发现新版本">
      <div class="update-banner-ic">${icon('sparkles')}</div>
      <div class="update-banner-main">
        <strong>发现新版本 v${esc(remoteVersion.version)}</strong>
        <span>${esc(remoteVersion.notes || '包含最新功能与岗位数据优化')}</span>
      </div>
      <div class="update-banner-actions">
        <button type="button" class="btn btn-primary sm" data-action="open-update">查看更新</button>
        <button type="button" class="icon-btn plain sm-close" data-action="dismiss-update" aria-label="关闭提醒">${icon('x')}</button>
      </div>
    </div>`;
  }

  function viewDiscover() {
    return `<section class="page">
      ${largeTitle('发现', todayEyebrow())}
      <label class="searchbar">
        ${icon('search')}
        <input id="query" type="search" enterkeyhint="search" autocomplete="off" placeholder="岗位、公司、技能或城市" value="${esc(state.filters.query)}" aria-label="搜索岗位">
        <button type="button" class="search-clear" data-action="clear-query" aria-label="清空搜索"${state.filters.query ? '' : ' hidden'}>${icon('xcircle')}</button>
      </label>
      <div id="update-banner-slot">${updateBannerHtml()}</div>
      <div id="today-slot">${todayCardHtml()}</div>
      <div class="chips-row" id="chips-row" role="toolbar" aria-label="快捷筛选">${chipsHtml()}</div>
      <div class="list-head">
        <h2 class="section-title" id="result-title">岗位<small id="result-count"></small></h2>
        <div class="segmented" id="sort-seg" role="group" aria-label="排序">${sortHtml()}</div>
      </div>
      <div class="job-list" id="job-list" aria-live="polite"></div>
    </section>`;
  }

  function renderResults() {
    const list = $('#job-list');
    if (!list) return;
    const clearBtn = $('.search-clear');
    if (clearBtn) clearBtn.hidden = !state.filters.query;
    $('#chips-row').innerHTML = chipsHtml();
    const seg = $('#sort-seg');
    if (seg) {
      const btns = $$('button[data-sort]', seg);
      if (btns.length) {
        btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === state.filters.sort)));
      } else {
        seg.innerHTML = sortHtml();
      }
      requestAnimationFrame(() => positionSegThumb(seg));
    }
    if (!loaded && !loadError) {
      $('#result-count').textContent = '';
      list.innerHTML = skeletons();
      return;
    }
    if (loadError && !loaded) {
      $('#result-count').textContent = '';
      list.innerHTML = emptyState('error');
      return;
    }
    const out = filtered();
    $('#result-count').textContent = String(out.length);
    list.innerHTML = out.length ? out.map((j, i) => jobCard(j, i)).join('') : emptyState('discover');
  }

  function viewSaved() {
    const list = sortJobs(jobs.filter((j) => state.saved.includes(j.id)));
    return `<section class="page">
      ${largeTitle('收藏', '', list.length ? `${list.length} 个心仪岗位` : '')}
      <div class="job-list">${!loaded ? skeletons(2) : list.length ? list.map((j, i) => jobCard(j, i)).join('') : emptyState('saved')}</div>
    </section>`;
  }

  function viewTrack() {
    const base = jobs.filter((j) => state.stages[j.id]);
    const list = sortJobs(trackStage ? base.filter((j) => state.stages[j.id] === trackStage) : base);
    const tiles = [['', '全部', base.length], ...STAGES.map((s) => [s, s, base.filter((j) => state.stages[j.id] === s).length])];
    return `<section class="page">
      ${largeTitle('投递', '', '记录每一次投递与面试进展')}
      <div class="pipeline" role="group" aria-label="投递阶段">${tiles
        .map(
          ([key, label, n], i) =>
            `<button type="button" class="pipe p-${i}" data-stagefilter="${key}" aria-pressed="${trackStage === key}"><i></i><b>${n}</b><span>${label}</span></button>`
        )
        .join('')}</div>
      <div class="job-list">${!loaded ? skeletons(2) : list.length ? list.map((j, i) => jobCard(j, i)).join('') : emptyState(base.length && trackStage ? 'stage' : 'track')}</div>
    </section>`;
  }

  function dirRowsHtml() {
    const q = dirQuery.trim().toLocaleLowerCase();
    const shown = q ? directories.filter((d) => `${d.company} ${d.label}`.toLocaleLowerCase().includes(q)) : directories;
    if (!shown.length) return `<div class="row"><span class="row-main"><span class="row-sub">没有匹配的公司</span></span></div>`;
    return shown
      .map(
        (d) => `<a class="row" href="${safeLink(d.url)}" target="_blank" rel="noopener noreferrer">
        ${mono(d.company, 'sm')}
        <span class="row-main"><span class="row-title">${esc(d.company)}</span><span class="row-sub">${esc(d.label)}</span></span>
        ${icon('arrowUR', 'row-chev')}
      </a>`
      )
      .join('');
  }

  function viewMore() {
    const nSaved = state.saved.length;
    const nTrack = Object.keys(state.stages).length;
    const nNotes = Object.keys(state.notes).length;
    return `<section class="page">
      ${largeTitle('资源', '', '官方入口 · 供应链线索 · 数据与分享')}

      <h2 class="group-label">官方招聘入口</h2>
      <label class="searchbar sm">${icon('search')}<input id="dir-query" type="search" autocomplete="off" placeholder="搜索公司" value="${esc(dirQuery)}" aria-label="搜索公司官网"></label>
      <div class="group dirs" id="dir-list">${loaded ? dirRowsHtml() : '<div class="row"><span class="row-sub">加载中…</span></div>'}</div>

      ${
        supplierWatch.length
          ? `<h2 class="group-label">供应链伏击名单</h2>
      <div class="supplier-list">${supplierWatch
        .map(
          (s) => `<article class="supplier">
          ${mono(s.company)}
          <div class="supplier-main">
            <div class="supplier-top"><strong>${esc(s.company)}</strong><span class="tag t-badge">${esc(s.upstreamOf || '供应链')}</span></div>
            ${s.location || s.focus ? `<p class="supplier-meta">${esc([s.location, s.focus].filter(Boolean).join(' · '))}</p>` : ''}
            <p class="supplier-note">${esc(s.note)}</p>
            <div class="link-row">${(s.sources || []).map((src) => extLink(src.url, src.label)).join('')}${s.career ? extLink(s.career, '招聘入口') : ''}</div>
          </div>
        </article>`
        )
        .join('')}</div>`
          : ''
      }

      <h2 class="group-label">外观与体验</h2>
      <div class="group">
        <button type="button" class="row" data-action="open-glass">
          <span class="row-icon" style="--c:#32ade6">${icon('droplet')}</span>
          <span class="row-main"><span class="row-title">液态玻璃透明度</span><span class="row-sub">实时调节卡片、导航栏与浮层的磨砂透光度</span></span>
          <span class="row-val" id="glass-row-val">${Math.round(clampGlassAlpha(state.glassAlpha) * 100)}%</span>${icon('chevR', 'row-chev')}
        </button>
      </div>

      <h2 class="group-label">数据与更新</h2>
      <div class="group">
        <button type="button" class="row" data-action="sync-now">
          <span class="row-icon" style="--c:#0a84ff">${icon('refresh')}</span>
          <span class="row-main"><span class="row-title">立即同步最新岗位</span><span class="row-sub">实时拉取最新岗位库与企业验资卡</span></span>
          <span class="row-val">${esc(lastRunAt ? lastRunAt.slice(11, 16) : fmtDate(lastRun))}</span>${icon('chevR', 'row-chev')}
        </button>
        <button type="button" class="row" data-action="check-update">
          <span class="row-icon" style="--c:#ff9f0a">${icon('download')}</span>
          <span class="row-main"><span class="row-title">检查应用更新</span><span class="row-sub">有新版时提示下载与变更说明</span></span>
          <span class="row-val${hasAppUpdate() ? ' has-update' : ''}">${hasAppUpdate() ? `有新版 v${esc(remoteVersion.version)}` : `v${APP_VERSION}`}</span>${icon('chevR', 'row-chev')}
        </button>
        <button type="button" class="row" data-action="open-log">
          <span class="row-icon" style="--c:#0a66ff">${icon('history')}</span>
          <span class="row-main"><span class="row-title">更新日志</span></span>
          <span class="row-val">${esc(fmtDate(lastRun))}</span>${icon('chevR', 'row-chev')}
        </button>
        <a class="row" href="${REMOTE_WORKFLOW_URL}" target="_blank" rel="noopener noreferrer">
          <span class="row-icon" style="--c:#14a38f">${icon('shield')}</span>
          <span class="row-main"><span class="row-title">云端巡检 / 立刻抓新岗</span><span class="row-sub">每日 09:00 自动跑，也可去 GitHub 手动触发</span></span>${icon('arrowUR', 'row-chev')}
        </a>
      </div>
      <p class="group-foot">每天北京时间 09:00 云端自动核验官方招聘接口，你也可以随时点「立即同步最新岗位」获取最新入库职位。</p>

      <h2 class="group-label">我的数据</h2>
      <div class="group">
        <button type="button" class="row" data-action="export-backup">
          <span class="row-icon" style="--c:#5e5ce6">${icon('upload')}</span>
          <span class="row-main"><span class="row-title">导出备份</span><span class="row-sub">复制收藏、进度与备注</span></span>${icon('chevR', 'row-chev')}
        </button>
        <button type="button" class="row" data-action="open-backup">
          <span class="row-icon" style="--c:#ff9f0a">${icon('download')}</span>
          <span class="row-main"><span class="row-title">导入备份</span><span class="row-sub">从其他设备恢复</span></span>${icon('chevR', 'row-chev')}
        </button>
      </div>
      <p class="group-foot">收藏 ${nSaved} · 投递 ${nTrack} · 备注 ${nNotes}。数据只保存在这台设备上。</p>

      <h2 class="group-label">分享</h2>
      <div class="group">
        <button type="button" class="row" data-action="open-share">
          <span class="row-icon" style="--c:#07c160">${icon('message')}</span>
          <span class="row-main"><span class="row-title">分享给同学</span><span class="row-sub">微信文案、链接与海报</span></span>${icon('chevR', 'row-chev')}
        </button>
        ${
          IS_ANDROID_APP
            ? `<a class="row" href="${PUBLIC_SITE_URL}" target="_blank" rel="noopener noreferrer">
          <span class="row-icon" style="--c:#0a84ff">${icon('globe')}</span>
          <span class="row-main"><span class="row-title">网页版</span><span class="row-sub">在浏览器中打开</span></span>${icon('arrowUR', 'row-chev')}
        </a>`
            : window.OFFLINE_CATALOG
              ? ''
              : `<a class="row" href="${APK_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer">
          <span class="row-icon" style="--c:#32ade6">${icon('phone')}</span>
          <span class="row-main"><span class="row-title">下载安卓 App</span><span class="row-sub">离线可用 · 每日自动同步</span></span>${icon('arrowUR', 'row-chev')}
        </a>`
        }
      </div>

      <div class="about">
        ${brandMark()}
        <b>数理实习观测站</b>
        版本 ${APP_VERSION}${IS_ANDROID_APP ? ' · Android' : ''}<br>为 2029 届数学与物理研究生打造
      </div>
    </section>`;
  }

  /* ---------------- shell & spring motion ---------------- */
  let lastActiveTab = null;
  let countedUp = false;

  function placeThumb(el, target, instant = false) {
    if (!el || !target) return;
    if (instant || !el.style.width) {
      el.style.transition = 'none';
      el.style.width = `${target.offsetWidth}px`;
      el.style.transform = `translateX(${target.offsetLeft}px)`;
      void el.offsetWidth;
      el.style.transition = '';
    } else {
      el.style.width = `${target.offsetWidth}px`;
      el.style.transform = `translateX(${target.offsetLeft}px)`;
    }
  }

  function positionTabIndicator(instant = false) {
    const bar = $('#tabbar');
    const active = bar?.querySelector('.tab[aria-current="page"]');
    const ind = bar?.querySelector('.tab-indicator');
    if (ind && active) placeThumb(ind, active, instant);
  }

  function positionSegThumb(container, instant = false) {
    if (!container) return;
    const active = container.querySelector('button[aria-pressed="true"]');
    if (!active) return;
    let thumb = container.querySelector('.seg-thumb');
    const firstMount = !thumb;
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'seg-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      container.prepend(thumb);
      container.classList.add('has-thumb');
    }
    placeThumb(thumb, active, instant || firstMount);
  }

  function countUp(el, to, ms = 700) {
    if (!el) return;
    const target = Number(to) || 0;
    if (!target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(target);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  }

  function animateTodayNumbers() {
    if (!loaded || countedUp) return;
    const titleNum = $('.today-title b');
    const statNums = $$('.today-stats b');
    if (!titleNum) return;
    countedUp = true;
    const s = computeStats();
    countUp(titleNum, s.active, 720);
    [s.shanghai, s.remoteOrHybrid, s.recent].forEach((val, idx) => countUp(statNums[idx], val, 680));
  }

  function renderShell() {
    const savedCount = state.saved.length;
    const trackCount = Object.keys(state.stages).length;
    const badge = (key) => (key === 'saved' && savedCount ? savedCount : key === 'track' && trackCount ? trackCount : 0);

    const tabbar = $('#tabbar');
    const existingTabs = $$('.tab', tabbar);
    if (!existingTabs.length) {
      tabbar.innerHTML =
        TABS.map(([key, label, ic]) => {
          const b = badge(key);
          return `<a class="tab" data-tab="${key}" href="#${key}"${key === view ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${b && key === 'track' ? `<span class="tab-badge">${b}</span>` : ''}</a>`;
        }).join('') + '<span class="tab-indicator" aria-hidden="true"></span>';
    } else {
      existingTabs.forEach((el) => {
        const key = el.dataset.tab;
        const isCurrent = key === view;
        if (isCurrent) {
          el.setAttribute('aria-current', 'page');
          if (lastActiveTab && lastActiveTab !== key) {
            el.classList.remove('pop');
            void el.offsetWidth;
            el.classList.add('pop');
            setTimeout(() => el.classList.remove('pop'), 520);
          }
        } else {
          el.removeAttribute('aria-current');
        }
        const b = key === 'track' ? badge(key) : 0;
        let badgeEl = el.querySelector('.tab-badge');
        if (b) {
          if (!badgeEl) {
            badgeEl = document.createElement('span');
            badgeEl.className = 'tab-badge';
            el.appendChild(badgeEl);
          }
          badgeEl.textContent = String(b);
        } else if (badgeEl) {
          badgeEl.remove();
        }
      });
    }
    lastActiveTab = view;
    requestAnimationFrame(() => positionTabIndicator(false));

    $('#sidebar').innerHTML = `
      <div class="side-brand">${brandMark()}<div><b>数理实习观测站</b><small>2029 届 · 上海优先</small></div></div>
      ${TABS.map(([key, label, ic]) => {
        const b = badge(key);
        return `<a class="side-link" href="#${key}"${key === view ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${b ? `<span class="tab-badge">${b}</span>` : ''}</a>`;
      }).join('')}
      <div class="side-foot"><span class="live"><i></i>每日 09:00 自动更新</span><br>${loaded ? `最近巡检 ${esc(fmtDate(lastRun))} · ${computeStats().active} 个在招` : '正在同步…'}</div>`;

    $('.nav-brand').innerHTML = `${brandMark()}<span>实习观测站</span>`;
    $('#nav-title').textContent = TABS.find((t) => t[0] === view)?.[1] || '';
    $('#nav-actions').innerHTML = `<button type="button" class="icon-btn" data-action="open-glass" aria-label="调节液态玻璃透明度">${icon('droplet')}</button><button type="button" class="icon-btn" data-action="open-share" aria-label="分享">${icon('share')}</button>`;
  }

  window.addEventListener('resize', () => {
    positionTabIndicator(true);
    positionSegThumb($('#sort-seg'), true);
    positionSegThumb($('#stage-seg'), true);
  }, { passive: true });

  function renderView() {
    const html = view === 'saved' ? viewSaved() : view === 'track' ? viewTrack() : view === 'more' ? viewMore() : viewDiscover();
    const host = $('#view');
    host.innerHTML = html;
    host.style.animation = 'none';
    void host.offsetWidth;
    host.style.animation = '';
    if (view === 'discover') {
      renderResults();
      animateTodayNumbers();
    }
    renderShell();
    observeTitle();
  }

  function observeTitle() {
    titleObserver?.disconnect();
    const navbar = $('#navbar');
    const target = $('.lt-title');
    if (!target || !('IntersectionObserver' in window)) return;
    titleObserver = new IntersectionObserver(
      ([entry]) => navbar.classList.toggle('scrolled', !entry.isIntersecting),
      { rootMargin: '-56px 0px 0px 0px', threshold: 0 }
    );
    titleObserver.observe(target);
  }

  function setView(next, { keepScroll = false } = {}) {
    if (!TAB_KEYS.includes(next)) next = 'discover';
    if (next !== view) {
      scrollMemo[view] = window.scrollY;
      view = next;
      renderView();
      window.scrollTo(0, keepScroll ? scrollMemo[next] || 0 : 0);
    } else if (!$('#view').innerHTML) {
      renderView();
    }
  }

  function refreshCurrent() {
    if (view === 'discover' && $('#job-list')) {
      $('#today-slot').innerHTML = todayCardHtml();
      animateTodayNumbers();
      renderResults();
      renderShell();
      return;
    }
    if (view === 'more' && $('#dir-list') && document.activeElement?.id === 'dir-query') {
      $('#dir-list').innerHTML = dirRowsHtml();
      renderShell();
      return;
    }
    const y = window.scrollY;
    renderView();
    window.scrollTo(0, y);
  }

  /* ---------------- sheets ---------------- */
  function sheetFrame({ kind, size = 'auto', head, body, foot = '', compact = false }) {
    return `<div class="sheet-layer" data-kind="${kind}">
      <div class="sheet-backdrop" data-action="close-sheet"></div>
      <section class="sheet${size === 'full' ? ' sheet-full' : ''}${compact ? ' compact' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-grab" aria-hidden="true"></div>
        <header class="sheet-head">${head}</header>
        <div class="sheet-body">${body}</div>
        ${foot ? `<footer class="sheet-foot">${foot}</footer>` : ''}
      </section>
    </div>`;
  }

  function jobSheetHtml(j) {
    const saved = state.saved.includes(j.id);
    const stage = state.stages[j.id] || '未投递';
    const note = state.notes[j.id] || '';
    const fit = getFit(j);
    const fitList = Object.entries(fit);
    const types = getCompanyTypes(j);
    const head = `
      <button type="button" class="icon-btn plain" data-action="close-sheet" aria-label="关闭">${icon('chevD')}</button>
      <span class="sheet-head-title fade" aria-hidden="true">${esc(j.title)}</span>
      <div class="head-actions">
        <button type="button" class="icon-btn" data-share-job="${esc(j.id)}" aria-label="分享岗位">${icon('share')}</button>
        <button type="button" class="icon-btn bm-head${saved ? ' on' : ''}" data-save="${esc(j.id)}" aria-pressed="${saved}" aria-label="${saved ? '取消收藏' : '收藏'}">${icon('bookmark')}</button>
      </div>`;
    const body = `
      <div class="detail-hero">
        ${mono(j.company, 'xl')}
        <p class="detail-co">${esc(j.company)}${j.companyAlias ? ` · ${esc(j.companyAlias)}` : ''}</p>
        <h2 class="detail-title" id="sheet-title">${esc(j.title)}</h2>
        <div style="height:14px"></div>
        <div class="job-tags center">${jobTags(j)}</div>
      </div>

      <div class="facts">
        <div class="fact"><div class="fact-k">${icon('pin')}工作地点</div><div class="fact-v">${esc(j.cities.join(' / '))}</div></div>
        <div class="fact"><div class="fact-k">${icon('building')}办公方式</div><div class="fact-v">${esc(workModeLabels[j.workMode] || '以官网为准')}</div></div>
        <div class="fact"><div class="fact-k">${icon('cap')}学历要求</div><div class="fact-v">${esc(j.degree)}</div></div>
        <div class="fact"><div class="fact-k">${icon('clock')}出勤时长</div><div class="fact-v">${esc(j.attendance)}</div></div>
        ${j.salary ? `<div class="fact wide"><div class="fact-k">${icon('yen')}薪资参考</div><div class="fact-v">${esc(j.salary)}${j.salaryUrl ? extLink(j.salaryUrl, '来源') : ''}</div></div>` : ''}
        ${j.workLocationTerms ? `<div class="fact wide"><div class="fact-k">${icon('info')}办公说明</div><div class="fact-v">${esc(j.workLocationTerms)}</div></div>` : ''}
      </div>

      <section class="card-sec">
        <h4>${icon('sparkles')}专业适配</h4>
        <div class="job-tags">${
          fitList.length
            ? fitList.map(([k, basis]) => `<span class="tag t-fit">${esc(majorLabels[k])} · ${esc(basisLabels[basis])}</span>`).join('')
            : '<span class="tag">以官网原文为准</span>'
        }</div>
        <blockquote class="quote">“${markQuery(j.quote)}”<cite>官网要求原文</cite></blockquote>
        ${j.fitReason ? `<p class="fit-reason">${esc(j.fitReason)}</p>` : ''}
      </section>

      <section class="card-sec">
        <h4>岗位内容</h4>
        <p class="sec-text">${esc(j.summary)}</p>
        ${j.skills?.length ? `<div class="skill-row">${j.skills.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
      </section>

      ${
        j.requirements?.length
          ? `<section class="card-sec">
        <div class="sec-head"><h4>${j.requirementsComplete ? '岗位要求' : '已核实的要求'}</h4>${extLink(j.url, '原帖')}</div>
        <ol class="req">${j.requirements.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      </section>`
          : ''
      }

      ${(() => {
        const p = companyProfile(j);
        if (!p) return '';
        return `<section class="card-sec intel-card">
          <div class="sec-head"><h4>${icon('shield')}企业验资体检卡</h4><span class="tag t-source">${esc(p.miningSource)}</span></div>
          <div class="intel-grid">
            <div class="intel-cell"><span>上海园区</span><b>${esc(p.shanghaiPark)}</b></div>
            <div class="intel-cell"><span>团队性质</span><b>${esc(p.rdNature)}</b></div>
          </div>
          <div class="intel-stars">
            <span>硬核实力 <b>${starsText(p.scores?.strength)}</b></span>
            <span>WLB <b>${p.scores?.wlb ? starsText(p.scores.wlb) : '待面试核实'}</b></span>
            <span>冷门度 <b>${starsText(p.scores?.obscurity)}</b></span>
          </div>
          ${!p.scores?.wlb && p.wlbNote ? `<p class="hint" style="margin-top:6px">WLB 说明：${esc(p.wlbNote)}</p>` : ''}
          <p class="sec-text muted" style="margin-top:8px">${esc(p.summary)}</p>
          ${p.sources?.length ? `<div class="link-row" style="margin-top:8px">${p.sources.map((src) => extLink(src.url, src.label)).join('')}</div>` : ''}
        </section>`;
      })()}

      ${(() => {
        const out = clientOutreachFallback(j);
        return `<section class="card-sec outreach-card">
          <div class="sec-head"><h4>${icon('message')}直连主管 · 破冰私信草稿</h4>${isCrackableJob(j) ? '<span class="tag t-crack">可撕口子团队</span>' : ''}</div>
          ${isCrackableJob(j) ? '<p class="hint" style="margin:0 0 10px">该团队官网未单挂实习岗，但正在招同方向初级全职，可用下方短私信直连上海部门负责人试探 3-6 个月实习坑位。</p>' : ''}
          <div class="outreach-box">
            <div class="outreach-head"><span>中文短私信（${out.zh.length} 字）</span><button type="button" class="outreach-copy" data-copy-outreach="zh">${icon('copy')}复制</button></div>
            <p class="outreach-txt">${esc(out.zh)}</p>
          </div>
          <div class="outreach-box">
            <div class="outreach-head"><span>English Note（${out.en.trim().split(/\s+/).length} words）</span><button type="button" class="outreach-copy" data-copy-outreach="en">${icon('copy')}复制</button></div>
            <p class="outreach-txt">${esc(out.en)}</p>
          </div>
          <div class="outreach-box">
            <div class="outreach-head"><span>LinkedIn 找部门主管搜索词</span><button type="button" class="outreach-copy" data-copy-outreach="linkedin">${icon('copy')}复制</button></div>
            <p class="outreach-txt mono-ln">${esc(out.linkedinQuery)}</p>
          </div>
        </section>`;
      })()}

      ${
        types.length
          ? `<section class="card-sec">
        <h4>${icon('shield')}企业背书</h4>
        <ul class="endorse">${types
          .map(
            (t) => `<li><span class="tag t-badge">${esc(COMPANY_TYPE_LABELS[t.type])}</span><p>${esc(t.detail)}</p><div class="link-row">${(t.sources || [])
              .map((src) => extLink(src.url, src.label))
              .join('')}</div></li>`
          )
          .join('')}</ul>
      </section>`
          : ''
      }

      <section class="card-sec">
        <h4>届别说明</h4>
        <p class="sec-text muted">${esc(j.cohort)}</p>
        ${j.policyUrl ? `<div class="link-row" style="margin-top:8px">${extLink(j.policyUrl, j.policyLabel || '项目说明')}</div>` : ''}
      </section>

      <section class="card-sec">
        <h4>我的进度</h4>
        <div class="segmented full" role="group" aria-label="投递进度" id="stage-seg">${['未投递', ...STAGES]
          .map((s) => `<button type="button" data-stage="${s}" aria-pressed="${s === stage}">${s}</button>`)
          .join('')}</div>
        <textarea class="note-field" id="job-note" data-note-id="${esc(j.id)}" placeholder="记录内推人、投递时间、笔试或面试要点…">${esc(note)}</textarea>
        <p class="hint">备注只保存在这台设备上</p>
      </section>

      <p class="stamp">收录于 ${esc(fmtDate(j.addedOn))} · 最近核验 ${esc(fmtDate(j.checkedOn || lastRun))}${unverified.has(j.id) ? ' · 待复核' : ''}${j.status === 'closed' ? ' · 已结束招聘' : ''}</p>`;
    const foot = `
      <button type="button" class="btn btn-gray square" data-copy-job-link="${esc(j.id)}" aria-label="复制岗位链接">${icon('link')}</button>
      <a class="btn btn-primary grow" href="${safeLink(j.url)}" target="_blank" rel="noopener noreferrer">${j.status === 'closed' ? '查看原帖' : '前往官网投递'}${icon('arrowUR')}</a>`;
    return sheetFrame({ kind: 'job', size: 'full', head, body, foot });
  }

  function filterBodyHtml() {
    const active = jobs.filter((j) => j.status !== 'closed');
    const toggles = [
      ['hidden', '仅看冷门神仙厂（屏蔽大众大厂）', state.filters.hiddenOnly],
      ['today', '仅看今日新增', state.filters.todayOnly],
      ['crackable', '仅看可撕口子团队（未挂实习但招初级全职）', state.filters.crackableOnly],
      ['remote', '仅看远程 / 混合办公', state.filters.remoteOnly],
      ['salary', '仅看已披露薪资', state.filters.salaryOnly],
      ['recent', '仅看近期新增', state.filters.recentOnly],
    ];
    return (
      `<h3 class="group-label">快速条件</h3><div class="group plain">${toggles
        .map(
          ([k, label, on]) =>
            `<button type="button" class="row" data-quick="${k}" aria-pressed="${on}"><span class="row-main"><span class="row-title">${label}</span></span><span class="switch" aria-hidden="true"></span></button>`
        )
        .join('')}</div>` +
      FILTER_DEFS.map(([key, label]) => {
        const opts = orderedOptions(key);
        if (!opts.length) return '';
        return `<h3 class="group-label">${label}</h3><div class="group plain">${opts
          .map((val) => {
            const n = active.filter((j) => values(j, key).includes(val)).length;
            const on = state.filters[key].includes(val);
            return `<button type="button" class="row check" data-fkey="${key}" data-fval="${esc(val)}" aria-pressed="${on}"><span class="row-main"><span class="row-title">${esc(val)}</span></span><span class="row-val">${n}</span>${icon('check', 'check')}</button>`;
          })
          .join('')}</div>`;
      }).join('')
    );
  }

  function filterSheetHtml() {
    const n = filtered().length;
    return sheetFrame({
      kind: 'filters',
      head: `<button type="button" class="text-btn" data-action="reset">重置</button><span class="sheet-head-title" id="sheet-title">筛选</span><button type="button" class="text-btn strong" data-action="close-sheet">完成</button>`,
      body: filterBodyHtml(),
      foot: `<button type="button" class="btn btn-primary block" data-action="close-sheet" id="filter-apply">显示 ${n} 个岗位</button>`,
      compact: true,
    });
  }

  function currentShareContext() {
    const job = sheet?.jobId && sheet.scope !== 'site' ? jobs.find((j) => j.id === sheet.jobId) : null;
    const url = shareUrlFor(job);
    return { job, url, text: window.ShareCard.buildShareText(job, computeStats(), url) };
  }

  function shareSheetHtml() {
    const { job, text } = currentShareContext();
    const hasJob = Boolean(sheet.jobId);
    const actions = [
      `<button type="button" class="share-act primary" data-copy-share="text"><span class="circ">${icon('message')}</span>复制微信文案</button>`,
      `<button type="button" class="share-act" data-copy-share="url"><span class="circ">${icon('link')}</span>复制链接</button>`,
      `<a class="share-act" id="poster-download" href="#" download="数理实习观测站-分享海报.png"><span class="circ">${icon('image')}</span>${IS_ANDROID_APP ? '存到相册' : '保存海报'}</a>`,
    ];
    if (IS_ANDROID_APP) {
      actions.push(`<button type="button" class="share-act" data-action="native-share-poster"><span class="circ">${icon('share')}</span>发送海报</button>`);
      actions.push(`<button type="button" class="share-act" data-action="native-share-text"><span class="circ">${icon('plane')}</span>系统分享</button>`);
    }
    return sheetFrame({
      kind: 'share',
      head: `<span></span><span class="sheet-head-title" id="sheet-title">${job ? '分享岗位' : '分享观测站'}</span><button type="button" class="icon-btn plain" data-action="close-sheet" aria-label="关闭">${icon('x')}</button>`,
      body: `
        ${
          hasJob
            ? `<div class="segmented full share-scope" role="group" aria-label="分享范围"><button type="button" data-share-scope="job" aria-pressed="${sheet.scope !== 'site'}">这个岗位</button><button type="button" data-share-scope="site" aria-pressed="${sheet.scope === 'site'}">整个观测站</button></div>`
            : ''
        }
        <img class="poster" id="share-poster-img" alt="分享海报预览">
        <div class="share-actions">${actions.join('')}</div>
        <pre class="share-text">${esc(text)}</pre>
        ${
          !IS_ANDROID_APP && !window.OFFLINE_CATALOG
            ? `<div class="group" style="margin-top:14px"><a class="row" href="${APK_DOWNLOAD_URL}" target="_blank" rel="noopener noreferrer"><span class="row-icon" style="--c:#32ade6">${icon('phone')}</span><span class="row-main"><span class="row-title">下载安卓 App</span><span class="row-sub">离线可用 · 每日自动同步</span></span>${icon('arrowUR', 'row-chev')}</a></div>`
            : ''
        }`,
      compact: true,
    });
  }

  function logSheetHtml() {
    const kindLabel = (t) => (t === 'scheduled' ? '09:00 自动巡检' : t === 'initial-sync' ? '基线同步' : '手动更新');
    return sheetFrame({
      kind: 'log',
      head: `<span></span><span class="sheet-head-title" id="sheet-title">更新日志</span><button type="button" class="icon-btn plain" data-action="close-sheet" aria-label="关闭">${icon('x')}</button>`,
      body: updateLog.length
        ? `<ol class="timeline">${updateLog
            .map(
              (e) => `<li class="tl-item">
            <span class="tl-date">${esc(fmtDate(e.date))}</span><span class="tl-kind">${kindLabel(e.trigger)}</span>
            <div class="tl-stats">
              <span class="tag">在招 ${e.totalActive ?? '-'}</span>
              <span class="tag t-fit">新增 ${e.addedCount ?? 0}</span>
              <span class="tag t-mode">核验 ${e.verifiedCount ?? 0}</span>
              ${e.closedCount ? `<span class="tag">下线 ${e.closedCount}</span>` : ''}
              ${e.unverifiedCount ? `<span class="tag t-pay">待复核 ${e.unverifiedCount}</span>` : ''}
            </div>
            ${e.notes ? `<p class="tl-note">${esc(e.notes)}</p>` : ''}
            ${
              e.added?.length
                ? `<div class="tl-jobs">${e.added
                    .map((a) => `<button type="button" class="tl-job" data-open="${esc(a.id)}">${mono(a.company, 'sm')}<span>${esc(a.title)}</span>${icon('chevR')}</button>`)
                    .join('')}</div>`
                : ''
            }
          </li>`
            )
            .join('')}</ol>`
        : '<div class="empty"><div class="empty-icon">' + icon('history') + '</div><h3>暂无记录</h3><p>下一次巡检完成后会出现在这里。</p></div>',
      compact: true,
    });
  }

  function backupSheetHtml() {
    return sheetFrame({
      kind: 'backup',
      head: `<button type="button" class="text-btn" data-action="close-sheet">取消</button><span class="sheet-head-title" id="sheet-title">导入备份</span><button type="button" class="text-btn strong" data-action="apply-backup">导入</button>`,
      body: `<p class="group-foot" style="margin:4px 4px 10px">粘贴从其他设备「导出备份」复制的内容，将与当前数据合并。</p>
        <textarea class="note-field backup-field" id="backup-input" placeholder='{"saved":[…],"stages":{…},"notes":{…}}'></textarea>`,
      compact: true,
    });
  }

  function updateSheetHtml() {
    const latest = remoteVersion?.version || APP_VERSION;
    const dlUrl = remoteVersion?.apkUrl || APK_DOWNLOAD_URL;
    return sheetFrame({
      kind: 'update',
      head: `<span></span><span class="sheet-head-title" id="sheet-title">发现新版本</span><button type="button" class="icon-btn plain" data-action="close-sheet" aria-label="关闭">${icon('x')}</button>`,
      body: `<div class="update-sheet-ver">
          <span class="tag">当前 v${APP_VERSION}</span>
          <span class="update-arrow">→</span>
          <span class="tag t-fit">最新 v${esc(latest)}</span>
        </div>
        ${remoteVersion?.releasedAt ? `<p class="hint" style="text-align:center;margin:8px 0 12px">发布日期：${esc(fmtDate(remoteVersion.releasedAt))}</p>` : ''}
        <section class="card-sec" style="margin-top:6px">
          <h4>${icon('sparkles')}本次更新内容</h4>
          <p class="sec-text">${esc(remoteVersion?.notes || '包含新岗位源与界面功能升级。')}</p>
        </section>
        <div class="group" style="margin-top:12px">
          <button type="button" class="row" data-action="export-backup">
            <span class="row-icon" style="--c:#5e5ce6">${icon('upload')}</span>
            <span class="row-main"><span class="row-title">先备份收藏与投递记录</span><span class="row-sub">覆盖或重装 APK 前建议点此复制备份</span></span>${icon('chevR', 'row-chev')}
          </button>
        </div>
        <p class="hint" style="margin-top:10px">安装提示：若由旧版 APK 直接升级遇到签名冲突提示，请先备份后卸载旧版再安装新版。</p>`,
      foot: `<button type="button" class="btn btn-gray" data-action="close-sheet">稍后</button><a class="btn btn-primary grow" href="${safeLink(dlUrl)}" target="_blank" rel="noopener noreferrer">${IS_ANDROID_APP ? '下载新版 APK' : '前往下载新版 APK'}${icon('arrowUR')}</a>`,
      compact: true,
    });
  }

  const GLASS_PRESETS = [
    ['0.28', '极透 28%'],
    ['0.48', '清透 48%'],
    ['0.62', '均衡 62%'],
    ['0.86', '磨砂 86%'],
  ];

  function glassSheetHtml() {
    const cur = clampGlassAlpha(state.glassAlpha);
    const pct = Math.round(cur * 100);
    return sheetFrame({
      kind: 'glass',
      head: `<span></span><span class="sheet-head-title" id="sheet-title">液态玻璃质感</span><button type="button" class="text-btn strong" data-action="close-sheet">完成</button>`,
      body: `<div class="glass-panel">
          <div class="glass-head">
            <strong>全局透明与不透明度</strong>
            <span class="glass-val" id="glass-val">${pct}%</span>
          </div>
          <input class="glass-slider" id="glass-range" type="range" min="0.15" max="0.95" step="0.01" value="${cur}" aria-label="液态玻璃透明度">
          <div class="glass-presets">${GLASS_PRESETS.map(
            ([val, label]) =>
              `<button type="button" class="glass-preset" data-glass-preset="${val}" aria-pressed="${Math.abs(cur - parseFloat(val)) < 0.02}">${label}</button>`
          ).join('')}</div>
        </div>
        <p class="hint" style="margin:10px 4px 0">向左拖动越清透，背景极光流动更明显；向右拖动更磨砂凝实。修改会自动保存。</p>`,
      compact: true,
    });
  }

  function mountSheet(html) {
    const root = $('#sheet-root');
    root.innerHTML = html;
    const layer = $('.sheet-layer', root);
    document.body.classList.add('sheet-open');
    window.AndroidBridge?.setSwipeRefreshEnabled?.(false);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
    bindSheetGestures(layer);
    const body = $('.sheet-body', layer);
    const sheetEl = $('.sheet', layer);
    body?.addEventListener('scroll', () => sheetEl.classList.toggle('scrolled', body.scrollTop > 110), { passive: true });
    setTimeout(() => $('.sheet', layer)?.focus?.({ preventScroll: true }), 60);
  }

  function openSheet(next) {
    const prevKind = sheet?.kind;
    sheet = next;
    let html = '';
    if (next.kind === 'job') {
      const j = jobs.find((x) => x.id === next.jobId);
      if (!j) {
        sheet = null;
        return;
      }
      html = jobSheetHtml(j);
      document.title = `${j.company} · ${j.title} - ${DEFAULT_TITLE}`;
      const hash = `#job/${encodeURIComponent(j.id)}`;
      if (location.hash !== hash) history.replaceState(null, '', hash);
    } else if (next.kind === 'filters') html = filterSheetHtml();
    else if (next.kind === 'share') html = shareSheetHtml();
    else if (next.kind === 'log') html = logSheetHtml();
    else if (next.kind === 'backup') html = backupSheetHtml();
    else if (next.kind === 'update') html = updateSheetHtml();
    else if (next.kind === 'glass') html = glassSheetHtml();

    const layer = $('#sheet-root .sheet-layer');
    if (layer && prevKind) {
      // Swap content with a quick cross-fade instead of re-animating the slide.
      $('#sheet-root').innerHTML = html;
      const nl = $('#sheet-root .sheet-layer');
      nl.classList.add('open');
      bindSheetGestures(nl);
      const body = $('.sheet-body', nl);
      const sheetEl = $('.sheet', nl);
      body?.addEventListener('scroll', () => sheetEl.classList.toggle('scrolled', body.scrollTop > 110), { passive: true });
    } else {
      mountSheet(html);
    }
    if (next.kind === 'share') paintPoster();
    requestAnimationFrame(() => positionSegThumb($('#sheet-root .segmented'), !prevKind));
  }

  function closeSheet({ silent = false } = {}) {
    if (!sheet) return;
    const wasJob = sheet.kind === 'job';
    sheet = null;
    const layer = $('#sheet-root .sheet-layer');
    document.body.classList.remove('sheet-open');
    window.AndroidBridge?.setSwipeRefreshEnabled?.(true);
    document.title = DEFAULT_TITLE;
    if (wasJob && location.hash.startsWith('#job/')) history.replaceState(null, '', `#${view}`);
    if (!layer) return;
    if (silent) {
      layer.remove();
      return;
    }
    layer.classList.remove('open');
    const sheetEl = $('.sheet', layer);
    if (sheetEl) sheetEl.style.transform = '';
    setTimeout(() => {
      if (layer.parentNode && !layer.classList.contains('open')) layer.remove();
    }, 460);
  }

  function updateSheetPartial() {
    if (!sheet) return;
    const layer = $('#sheet-root .sheet-layer');
    if (!layer) return;
    if (sheet.kind === 'filters') {
      const body = $('.sheet-body', layer);
      const top = body.scrollTop;
      body.innerHTML = filterBodyHtml();
      body.scrollTop = top;
      $('#filter-apply').textContent = `显示 ${filtered().length} 个岗位`;
    }
  }

  function bindSheetGestures(layer) {
    const sheetEl = $('.sheet', layer);
    const handles = [$('.sheet-grab', layer), $('.sheet-head', layer)].filter(Boolean);
    if (window.matchMedia('(min-width: 768px)').matches) return;
    let startY = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;
    let dragging = false;
    const onMove = (e) => {
      if (!dragging) return;
      const y = e.clientY;
      const dy = Math.max(0, y - startY);
      const now = performance.now();
      velocity = (y - lastY) / Math.max(1, now - lastT);
      lastY = y;
      lastT = now;
      sheetEl.style.transform = `translateY(${dy}px)`;
      layer.querySelector('.sheet-backdrop').style.opacity = String(Math.max(0.15, 1 - dy / 500));
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      sheetEl.classList.remove('dragging');
      const dy = Math.max(0, e.clientY - startY);
      layer.querySelector('.sheet-backdrop').style.opacity = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (dy > 130 || velocity > 0.6) {
        haptic('tap');
        closeSheet();
      } else {
        sheetEl.style.transform = '';
      }
    };
    handles.forEach((h) =>
      h.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, a, input, textarea')) return;
        dragging = true;
        startY = lastY = e.clientY;
        lastT = performance.now();
        velocity = 0;
        sheetEl.classList.add('dragging');
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      })
    );
  }

  function paintPoster() {
    const { job, url } = currentShareContext();
    try {
      const canvas = document.createElement('canvas');
      const dataUrl = window.ShareCard.renderPosterDataUrl(canvas, { job, stats: computeStats(), url, lastRun });
      const img = $('#share-poster-img');
      const dl = $('#poster-download');
      if (img) img.src = dataUrl;
      if (dl) dl.href = dataUrl;
    } catch {}
  }

  /* ---------------- actions ---------------- */
  function openJob(id) {
    if (!jobs.some((j) => j.id === id)) return;
    openSheet({ kind: 'job', jobId: id });
  }

  function toggleQuick(key) {
    const f = state.filters;
    const toggleArr = (arr, v) => {
      const i = f[arr].indexOf(v);
      if (i >= 0) f[arr].splice(i, 1);
      else f[arr].push(v);
    };
    if (key === 'hidden') f.hiddenOnly = !f.hiddenOnly;
    else if (key === 'today') f.todayOnly = !f.todayOnly;
    else if (key === 'crackable') f.crackableOnly = !f.crackableOnly;
    else if (key === 'track-optics') toggleArr('tracks', '光学/光电子');
    else if (key === 'track-sim') toggleArr('tracks', '物理仿真');
    else if (key === 'track-math') toggleArr('tracks', '应用数学');
    else if (key === 'shanghai') toggleArr('cities', '上海');
    else if (key === 'remote') f.remoteOnly = !f.remoteOnly;
    else if (key === 'math') toggleArr('major', '数学适配');
    else if (key === 'physics') toggleArr('major', '物理适配');
    else if (key === 'open') toggleArr('major', '不限专业');
    else if (key === 'salary') f.salaryOnly = !f.salaryOnly;
    else if (key === 'f500') toggleArr('employer', '世界 500 强');
    else if (key === 'vc') toggleArr('employer', '创投机构被投');
    else if (key === 'recent') f.recentOnly = !f.recentOnly;
    persist();
  }

  function resetFilters() {
    state.filters = { ...defaultFilters(), sort: state.filters.sort };
    persist();
    const q = $('#query');
    if (q) q.value = '';
  }

  function toggleSave(id, btn) {
    const was = state.saved.includes(id);
    state.saved = was ? state.saved.filter((x) => x !== id) : [...state.saved, id];
    persist();
    haptic(was ? 'tap' : 'confirm');
    $$(`[data-save="${CSS.escape(id)}"]`).forEach((el) => {
      el.classList.toggle('on', !was);
      el.setAttribute('aria-pressed', String(!was));
      el.setAttribute('aria-label', !was ? '取消收藏' : '收藏');
      if (!was) {
        el.classList.remove('pop');
        void el.offsetWidth;
        el.classList.add('pop');
      }
    });
    if (view === 'saved') {
      if (sheet) {
        // Defer list refresh until the sheet closes to avoid jarring changes.
        pendingRefresh = true;
      } else refreshCurrent();
    }
    renderShell();
    toast(was ? '已取消收藏' : '已加入收藏');
  }

  let pendingRefresh = false;

  function setStage(id, value) {
    if (value === '未投递') delete state.stages[id];
    else state.stages[id] = value;
    persist();
    haptic('confirm');
    $$('#stage-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stage === value)));
    requestAnimationFrame(() => positionSegThumb($('#stage-seg')));
    pendingRefresh = true;
    renderShell();
    toast(value === '未投递' ? '已清除投递进度' : `已标记为「${value}」`);
  }

  /* ---------------- data loading ---------------- */
  function readRemoteCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(REMOTE_CACHE_KEY) || 'null');
      return parsed && parsed.catalog && Array.isArray(parsed.catalog.jobs) ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeRemoteCache(catalog, logData, compData) {
    try {
      localStorage.setItem(REMOTE_CACHE_KEY, JSON.stringify({ catalog, logData, compData, fetchedAt: Date.now() }));
    } catch {}
  }

  function applyCatalog(catalog, logData, compData) {
    hydrateCatalog(catalog, logData, compData);
    for (const [key] of FILTER_DEFS) {
      const opts = orderedOptions(key);
      state.filters[key] = state.filters[key].filter((v) => opts.includes(v));
    }
    refreshCurrent();
    if (pendingJobId && !sheet) {
      const id = pendingJobId;
      pendingJobId = null;
      openJob(id);
    }
  }

  async function fetchPair(base, bust, timeoutMs) {
    const suffix = bust ? `?t=${Date.now()}` : '';
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const opts = { cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}) };
      const [catRes, logRes, compRes] = await Promise.all([
        fetch(`${base}catalog.json${suffix}`, opts),
        fetch(`${base}update-log.json${suffix}`, opts).catch(() => null),
        fetch(`${base}companies.json${suffix}`, opts).catch(() => null),
      ]);
      if (!catRes.ok) throw new Error('HTTP ' + catRes.status);
      const catalog = await catRes.json();
      const logData = logRes && logRes.ok ? await logRes.json().catch(() => null) : null;
      const compData = compRes && compRes.ok ? await compRes.json().catch(() => null) : null;
      return { catalog, logData, compData };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function checkAppVersion({ manual = false } = {}) {
    if (window.OFFLINE_CATALOG && !manual) return;
    const base = IS_ANDROID_APP || window.OFFLINE_CATALOG ? REMOTE_DATA_BASE : './data/';
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 10000) : null;
    try {
      const res = await fetch(`${base}version.json?t=${Date.now()}`, {
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const ver = await res.json();
      if (ver && typeof ver.version === 'string') {
        remoteVersion = ver;
        const slot = $('#update-banner-slot');
        if (slot) slot.innerHTML = updateBannerHtml();
        if (view === 'more') refreshCurrent();
        if (hasAppUpdate()) {
          if (manual) openSheet({ kind: 'update' });
        } else if (manual) {
          haptic('confirm');
          toast(`当前 v${APP_VERSION} 已是最新版本`);
        }
      }
    } catch {
      if (manual) toast('检查更新失败，请检查网络连接');
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function syncDataNow() {
    if (syncing) return;
    syncing = true;
    const prevLen = jobs.length;
    const prevRunAt = lastRunAt;
    const base = IS_ANDROID_APP || window.OFFLINE_CATALOG ? REMOTE_DATA_BASE : './data/';
    try {
      const remote = await fetchPair(base, true, 12000);
      if (IS_ANDROID_APP) writeRemoteCache(remote.catalog, remote.logData, remote.compData);
      applyCatalog(remote.catalog, remote.logData, remote.compData);
      const diff = jobs.length - prevLen;
      haptic('confirm');
      if (diff > 0) toast(`已同步最新数据 · 新增 ${diff} 个岗位（共 ${computeStats().active} 个在招）`);
      else if (lastRunAt !== prevRunAt) toast(`已同步至最新巡检 · 共 ${computeStats().active} 个在招`);
      else toast(`已是最新岗位数据 · 共 ${computeStats().active} 个在招`);
      checkAppVersion({ manual: false });
    } catch {
      toast('同步失败，请检查网络连接');
    } finally {
      syncing = false;
      window.AndroidBridge?.onRefreshDone?.();
    }
  }

  async function loadData(forceRemote = false) {
    if (window.OFFLINE_CATALOG) {
      refreshCurrent();
      return;
    }
    try {
      if (!IS_ANDROID_APP) {
        const { catalog, logData, compData } = await fetchPair('./data/', forceRemote, 15000);
        applyCatalog(catalog, logData, compData);
        checkAppVersion({ manual: false });
        return;
      }
      if (!forceRemote) {
        const cached = readRemoteCache();
        if (cached) applyCatalog(cached.catalog, cached.logData, cached.compData);
        else {
          try {
            const local = await fetchPair('./data/', false, 5000);
            applyCatalog(local.catalog, local.logData, local.compData);
          } catch {}
        }
      }
      try {
        const remote = await fetchPair(REMOTE_DATA_BASE, true, 10000);
        writeRemoteCache(remote.catalog, remote.logData, remote.compData);
        applyCatalog(remote.catalog, remote.logData, remote.compData);
        if (forceRemote) {
          haptic('confirm');
          toast(`已同步最新数据 · ${computeStats().active} 个在招`);
        }
      } catch {
        if (!loaded) {
          loadError = true;
          refreshCurrent();
        } else if (forceRemote) toast('网络不可用，正在显示本地数据');
      }
      checkAppVersion({ manual: false });
    } catch {
      if (!loaded) {
        loadError = true;
        refreshCurrent();
      }
    } finally {
      window.AndroidBridge?.onRefreshDone?.();
    }
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', async (e) => {
    const t = e.target;

    const posterDl = t.closest('#poster-download');
    if (posterDl) {
      const href = posterDl.getAttribute('href') || '';
      if (!href.startsWith('data:')) {
        e.preventDefault();
        return;
      }
      if (IS_ANDROID_APP && window.AndroidBridge?.savePosterBase64) {
        e.preventDefault();
        const ok = window.AndroidBridge.savePosterBase64(href.split('base64,')[1] || '', '数理实习观测站-分享海报.png');
        haptic(ok ? 'confirm' : 'tap');
        toast(ok ? '海报已保存到相册' : '保存失败，可改用「发送海报」');
      }
      return;
    }

    const saveBtn = t.closest('[data-save]');
    if (saveBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleSave(saveBtn.dataset.save, saveBtn);
      return;
    }

    const openEl = t.closest('[data-open]');
    if (openEl) {
      haptic('tap');
      openJob(openEl.dataset.open);
      return;
    }

    const el = t.closest('button, [data-action]');
    if (!el) return;
    const d = el.dataset;

    if (d.action === 'close-sheet') {
      closeSheet();
      if (pendingRefresh) {
        pendingRefresh = false;
        refreshCurrent();
      }
      return;
    }
    if (d.shareJob) {
      openSheet({ kind: 'share', jobId: d.shareJob, scope: 'job' });
      return;
    }
    if (d.shareScope && sheet?.kind === 'share') {
      sheet.scope = d.shareScope;
      openSheet({ ...sheet });
      return;
    }
    if (d.copyJobLink) {
      const job = jobs.find((x) => x.id === d.copyJobLink);
      const ok = await window.ShareCard.copyText(shareUrlFor(job));
      haptic('confirm');
      toast(ok ? '岗位链接已复制' : '复制失败，请手动复制');
      return;
    }
    if (d.copyOutreach && sheet?.kind === 'job') {
      const job = jobs.find((x) => x.id === sheet.jobId);
      if (job) {
        const out = clientOutreachFallback(job);
        const text = d.copyOutreach === 'zh' ? out.zh : d.copyOutreach === 'en' ? out.en : out.linkedinQuery;
        const ok = await window.ShareCard.copyText(text);
        haptic('confirm');
        toast(ok ? (d.copyOutreach === 'linkedin' ? 'LinkedIn 搜索词已复制' : '破冰私信草稿已复制') : '复制失败，请手动选中复制');
      }
      return;
    }
    if (d.copyShare) {
      const { url, text } = currentShareContext();
      const ok = await window.ShareCard.copyText(d.copyShare === 'url' ? url : text);
      haptic('confirm');
      toast(ok ? (d.copyShare === 'url' ? '链接已复制' : '文案已复制，去微信粘贴吧') : '复制失败，请长按文本手动复制');
      return;
    }
    if (d.stage && sheet?.kind === 'job') {
      setStage(sheet.jobId, d.stage);
      return;
    }
    if (d.fkey) {
      const arr = state.filters[d.fkey];
      state.filters[d.fkey] = arr.includes(d.fval) ? arr.filter((x) => x !== d.fval) : [...arr, d.fval];
      persist();
      haptic('tap');
      updateSheetPartial();
      renderResults();
      return;
    }
    if (d.glassPreset) {
      const next = applyGlassAlpha(d.glassPreset);
      state.glassAlpha = next;
      persist();
      haptic('tap');
      const range = $('#glass-range');
      if (range) range.value = String(next);
      const valEl = $('#glass-val');
      if (valEl) valEl.textContent = `${Math.round(next * 100)}%`;
      const rowVal = $('#glass-row-val');
      if (rowVal) rowVal.textContent = `${Math.round(next * 100)}%`;
      $$('.glass-preset').forEach((b) =>
        b.setAttribute('aria-pressed', String(Math.abs(next - parseFloat(b.dataset.glassPreset)) < 0.02))
      );
      return;
    }
    if (d.quick) {
      toggleQuick(d.quick);
      haptic('tap');
      if (sheet?.kind === 'filters') updateSheetPartial();
      renderResults();
      const popBtn = $(`#chips-row [data-quick="${CSS.escape(d.quick)}"]`);
      if (popBtn) {
        popBtn.classList.add('pop');
        setTimeout(() => popBtn.classList.remove('pop'), 500);
      }
      return;
    }
    if (d.sort) {
      state.filters.sort = d.sort;
      persist();
      haptic('tap');
      renderResults();
      return;
    }
    if (d.metric) {
      state.filters = { ...defaultFilters(), sort: state.filters.sort };
      if (d.metric === 'shanghai') state.filters.cities = ['上海'];
      if (d.metric === 'remote') state.filters.remoteOnly = true;
      if (d.metric === 'recent') state.filters.recentOnly = true;
      persist();
      haptic('tap');
      const q = $('#query');
      if (q) q.value = '';
      renderResults();
      $('#result-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if ('stagefilter' in d) {
      trackStage = d.stagefilter;
      haptic('tap');
      refreshCurrent();
      return;
    }

    switch (d.action) {
      case 'open-filters':
        openSheet({ kind: 'filters' });
        break;
      case 'open-share':
        openSheet({ kind: 'share', scope: 'site' });
        break;
      case 'open-log':
        openSheet({ kind: 'log' });
        break;
      case 'open-backup':
        openSheet({ kind: 'backup' });
        break;
      case 'open-update':
        openSheet({ kind: 'update' });
        break;
      case 'open-glass':
        openSheet({ kind: 'glass' });
        break;
      case 'dismiss-update':
        updateBannerDismissed = true;
        haptic('tap');
        {
          const slot = $('#update-banner-slot');
          if (slot) slot.innerHTML = '';
        }
        break;
      case 'sync-now':
        syncDataNow();
        break;
      case 'check-update':
        checkAppVersion({ manual: true });
        break;
      case 'reset':
        resetFilters();
        haptic('tap');
        if (sheet?.kind === 'filters') updateSheetPartial();
        renderResults();
        toast('已清除全部筛选');
        break;
      case 'clear-query': {
        state.filters.query = '';
        const q = $('#query');
        if (q) {
          q.value = '';
          q.focus();
        }
        renderResults();
        break;
      }
      case 'reload-data':
        loadError = false;
        refreshCurrent();
        loadData();
        break;
      case 'export-backup': {
        const payload = JSON.stringify({ saved: state.saved, stages: state.stages, notes: state.notes }, null, 2);
        const ok = await window.ShareCard.copyText(payload);
        haptic('confirm');
        toast(ok ? '备份已复制，可粘贴保存' : '导出失败');
        break;
      }
      case 'apply-backup':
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
          closeSheet();
          refreshCurrent();
          haptic('confirm');
          toast('已恢复并合并数据');
        } catch {
          toast('格式不正确，请完整粘贴备份内容');
        }
        break;
      case 'native-share-text':
        window.AndroidBridge?.shareText?.(currentShareContext().text);
        break;
      case 'native-share-poster': {
        const src = $('#share-poster-img')?.getAttribute('src') || '';
        if (src.includes('base64,')) window.AndroidBridge?.sharePosterBase64?.(src.split('base64,')[1], currentShareContext().text);
        break;
      }
      default:
        break;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet) {
      closeSheet();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-open]')) {
      e.preventDefault();
      openJob(e.target.dataset.open);
    }
    if (e.key === 'Enter' && e.target.id === 'query') e.target.blur();
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'query') {
      state.filters.query = el.value;
      renderResults();
    } else if (el.id === 'dir-query') {
      dirQuery = el.value;
      $('#dir-list').innerHTML = dirRowsHtml();
    } else if (el.id === 'glass-range') {
      const next = applyGlassAlpha(el.value);
      state.glassAlpha = next;
      const pct = `${Math.round(next * 100)}%`;
      const valEl = $('#glass-val');
      if (valEl) valEl.textContent = pct;
      const rowVal = $('#glass-row-val');
      if (rowVal) rowVal.textContent = pct;
      $$('.glass-preset').forEach((b) =>
        b.setAttribute('aria-pressed', String(Math.abs(next - parseFloat(b.dataset.glassPreset)) < 0.02))
      );
      persist();
    } else if (el.id === 'job-note' && el.dataset.noteId) {
      const id = el.dataset.noteId;
      if (el.value.trim()) state.notes[id] = el.value;
      else delete state.notes[id];
      persist();
      pendingRefresh = true;
    }
  });

  function route() {
    const raw = location.hash.slice(1);
    if (raw.startsWith('job/')) {
      const id = decodeURIComponent(raw.slice(4));
      if (!$('#view').innerHTML) renderView();
      if (loaded) openJob(id);
      else pendingJobId = id;
      return;
    }
    const [r, qs] = raw.split('?');
    const next = r === 'companies' ? 'more' : TAB_KEYS.includes(r) ? r : 'discover';
    if (qs && next === 'discover') {
      const p = new URLSearchParams(qs);
      if (p.has('city')) state.filters.cities = p.getAll('city');
      if (p.has('mode')) state.filters.mode = p.getAll('mode');
      if (p.has('q')) state.filters.query = p.get('q') || '';
    }
    if (sheet) closeSheet({ silent: true });
    setView(next, { keepScroll: true });
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = readState();
      refreshCurrent();
    }
  });

  /* Native hooks (Android shell) */
  window.__appHandleBack = function () {
    if (sheet) {
      closeSheet();
      if (pendingRefresh) {
        pendingRefresh = false;
        refreshCurrent();
      }
      return true;
    }
    const isSubRoute = view !== 'discover' || (location.hash && location.hash !== '#discover' && !location.hash.startsWith('#job/'));
    if (isSubRoute) {
      history.replaceState(null, '', '#discover');
      setView('discover', { keepScroll: true });
      return true;
    }
    return false;
  };
  window.__appRefreshData = function () {
    loadData(true);
  };

  function runSplash() {
    const el = $('#splash');
    const root = document.documentElement;
    if (!el || root.classList.contains('no-splash')) {
      document.body.classList.remove('splashing');
      el?.remove();
      window.AndroidBridge?.splashDone?.();
      return;
    }

    try {
      sessionStorage.setItem('mpi.splash', '1');
    } catch {}
    document.body.classList.add('splashing');

    const lite = root.classList.contains('splash-lite');
    const deepJob = location.hash.startsWith('#job/');
    const stayMs = lite ? 180 : deepJob ? 1200 : 1900;
    const exitMs = lite ? 300 : 760;

    let exited = false;
    let removed = false;
    let mainTimer = 0;
    let cleanTimer = 0;
    let failsafeTimer = 0;

    const revealApp = () => {
      if (!document.body.classList.contains('splashing')) return;
      document.body.classList.remove('splashing');
      if (!lite) {
        document.body.classList.add('splash-revealing');
        setTimeout(() => document.body.classList.remove('splash-revealing'), 780);
      }
      setTimeout(() => {
        countedUp = false;
        animateTodayNumbers();
      }, lite ? 0 : 140);
    };

    const cleanup = () => {
      if (removed) return;
      removed = true;
      clearTimeout(mainTimer);
      clearTimeout(cleanTimer);
      clearTimeout(failsafeTimer);
      el.remove();
      revealApp();
      window.AndroidBridge?.splashDone?.();
    };

    const exit = (early) => {
      if (exited) return;
      exited = true;
      clearTimeout(mainTimer);
      if (!lite) {
        const stage = $('.sp-stage', el);
        const sideMark = $('.side-brand .brand-mark');
        const navMark = $('.nav-brand .brand-mark');
        const sideVisible = sideMark && getComputedStyle($('.sidebar')).display !== 'none' && sideMark.getBoundingClientRect().width > 0;
        const target = sideVisible ? sideMark : navMark;
        if (stage && target) {
          const sr = stage.getBoundingClientRect();
          const tr = target.getBoundingClientRect();
          if (sr.width > 0 && tr.width > 0) {
            const dx = tr.left + tr.width / 2 - (sr.left + sr.width / 2);
            const dy = tr.top + tr.height / 2 - (sr.top + sr.height / 2);
            const sc = Math.max(0.18, Math.min(0.45, tr.width / (sr.width * 0.64)));
            el.style.setProperty('--sp-tx', `${Math.round(dx)}px`);
            el.style.setProperty('--sp-ty', `${Math.round(dy)}px`);
            el.style.setProperty('--sp-sc', sc.toFixed(3));
          }
        }
      }
      el.classList.add('leaving');
      revealApp();
      if (!lite) haptic(early ? 'tap' : 'confirm');
      window.AndroidBridge?.splashDone?.();
      cleanTimer = setTimeout(cleanup, exitMs);
    };

    el.addEventListener('click', () => exit(true), { once: true });
    mainTimer = setTimeout(() => exit(false), stayMs);
    failsafeTimer = setTimeout(cleanup, 4000);
  }

  runSplash();
  renderShell();
  route();
  loadData();
})();
