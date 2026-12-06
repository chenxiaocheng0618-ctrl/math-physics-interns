const DATA_KEY = 'catalog-v1.json';
const limits = {
  id: 120,
  company: 120,
  title: 180,
  original: 250,
  field: 60,
  type: 40,
  degree: 160,
  cohort: 300,
  attendance: 260,
  quote: 700,
  summary: 650,
  url: 1400,
};
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml; charset=utf-8',
};
const date = (value) =>
  typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value));
const link = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
};
const str = (v, limit) => typeof v === 'string' && !!v.trim() && v.length <= limit;
const list = (v, max, length) =>
  Array.isArray(v) && v.length > 0 && v.length <= max && v.every((s) => str(s, length));
function validFit(job) {
  if (!job.fit) return physicsMajor.test(job.quote);
  const entries = Object.entries(job.fit);
  return (
    entries.length > 0 &&
    str(job.fitReason, 420) &&
    entries.every(([major, basis]) => {
      if (major === 'general') return basis === 'open' && openMajor.test(job.quote);
      if (major !== 'math' && major !== 'physics') return false;
      return basis === 'skills' || (basis === 'official' && (major === 'math' ? mathMajor : physicsMajor).test(job.quote));
    })
  );
}
function validCompanyTypes(items) {
  return (
    Array.isArray(items) &&
    items.length <= Object.keys(COMPANY_TYPE_LABELS).length &&
    items.every(
      (item) =>
        item &&
        Object.hasOwn(COMPANY_TYPE_LABELS, item.type) &&
        str(item.detail, 550) &&
        Array.isArray(item.sources) &&
        item.sources.length >= (item.type === 'highGrowth' ? 2 : 1) &&
        item.sources.length <= 4 &&
        item.sources.every((source) => source && str(source.label, 100) && str(source.url, 1400) && link(source.url)) &&
        new Set(item.sources.map((source) => source.url)).size === item.sources.length
    ) &&
    new Set(items.map((item) => item.type)).size === items.length
  );
}
function validJob(job, day) {
  return (
    job &&
    Object.entries(limits).every(([k, length]) => str(job[k], length)) &&
    /^[a-z0-9][a-z0-9-]+$/.test(job.id) &&
    link(job.url) &&
    validFit(job) &&
    list(job.cities, 12, 30) &&
    list(job.skills, 10, 60) &&
    ['active', 'closed'].includes(job.status) &&
    job.checkedOn === day &&
    (!job.published || date(job.published)) &&
    (!job.addedOn || date(job.addedOn)) &&
    (!job.companyAlias || str(job.companyAlias, 160)) &&
    (!job.policyUrl || (str(job.policyUrl, 1400) && link(job.policyUrl))) &&
    (!job.policyLabel || str(job.policyLabel, 100)) &&
    (job.workMode === undefined || Object.hasOwn(workModeLabels, job.workMode)) &&
    (job.workLocationTerms === undefined || str(job.workLocationTerms, 420)) &&
    (job.requirements === undefined || list(job.requirements, 40, 550)) &&
    (job.requirementsComplete === undefined || typeof job.requirementsComplete === 'boolean') &&
    (job.companyTypes === undefined || validCompanyTypes(job.companyTypes)) &&
    ((!job.salary && !job.salaryUrl) || (str(job.salary, 140) && str(job.salaryUrl, 1400) && link(job.salaryUrl)))
  );
}
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
function today() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function loadCatalog(env) {
  if (!env?.BUCKET) return { snapshot: JSON.parse(assets['data/catalog.json']), etag: null };
  const stored = await env.BUCKET.get(DATA_KEY);
  return {
    snapshot: stored ? await stored.json() : JSON.parse(assets['data/catalog.json']),
    etag: stored?.etag,
  };
}
const urlKey = (value) => {
  const url = new URL(value);
  return (
    url.origin +
    url.pathname.replace(/\/$/, '') +
    (url.searchParams.has('jobId') ? '?jobId=' + url.searchParams.get('jobId') : '')
  );
};
async function writeCatalog(request, env) {
  if (!request.headers.get('content-type')?.includes('application/json'))
    return json({ error: 'Expected application/json' }, 415);
  const text = await request.text();
  if (text.length > 430000) return json({ error: 'Update too large' }, 413);
  let batch;
  try {
    batch = JSON.parse(text);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const day = today();
  if (
    !batch ||
    batch.day !== day ||
    !Array.isArray(batch.updates) ||
    batch.updates.length > 150 ||
    !batch.updates.every((job) => validJob(job, day)) ||
    new Set(batch.updates.map((j) => j.id)).size !== batch.updates.length ||
    !Array.isArray(batch.unverified) ||
    batch.unverified.length > 150 ||
    !batch.unverified.every((id) => str(id, 120))
  )
    return json({ error: 'Invalid date, update, or duplicate ID', expectedDay: day }, 400);
  const { snapshot, etag } = await loadCatalog(env);
  const jobs = new Map(snapshot.jobs.map((job) => [job.id, job]));
  const urls = new Map(snapshot.jobs.map((job) => [urlKey(job.url), job.id]));
  for (const job of batch.updates) {
    if (
      (!jobs.has(job.id) && job.status === 'closed') ||
      (urls.has(urlKey(job.url)) && urls.get(urlKey(job.url)) !== job.id)
    )
      return json({ error: 'Use the existing ID when updating a role. Archive only existing records.', id: job.id }, 409);
    urls.set(urlKey(job.url), job.id);
    jobs.set(job.id, job);
  }
  if (jobs.size > 1000) return json({ error: 'Catalog capacity reached' }, 409);
  const next = {
    ...snapshot,
    lastRun: day,
    jobs: [...jobs.values()],
    unverified: [...new Set(batch.unverified)].filter((id) => jobs.has(id)),
  };
  const saved = await env.BUCKET.put(DATA_KEY, JSON.stringify(next), {
    onlyIf: etag ? { etagMatches: etag } : { etagDoesNotMatch: '*' },
    httpMetadata: { contentType: 'application/json' },
  });
  if (!saved) return json({ error: 'Concurrent update. Reload the catalog and retry.' }, 409);
  return json({
    lastRun: next.lastRun,
    total: next.jobs.length,
    active: next.jobs.filter((job) => job.status === 'active').length,
    checked: batch.updates.length,
    unverified: next.unverified.length,
  });
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/catalog') {
      try {
        if (request.method === 'GET') return json((await loadCatalog(env)).snapshot);
        if (request.method === 'POST') return await writeCatalog(request, env);
        return json({ error: 'Method not allowed' }, 405);
      } catch {
        return json({ error: 'Catalog storage unavailable' }, 503);
      }
    }
    const path = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!Object.hasOwn(assets, path)) return new Response('页面未找到', { status: 404 });
    return new Response(assets[path], {
      headers: {
        'Content-Type': types[path.split('.').at(-1)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
