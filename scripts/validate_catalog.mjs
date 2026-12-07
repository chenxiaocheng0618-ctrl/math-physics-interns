import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fitCode = await readFile(path.join(root, 'public', 'fit.js'), 'utf8');
const typesCode = await readFile(path.join(root, 'public', 'company-types.js'), 'utf8');
const catalogRaw = await readFile(path.join(root, 'public', 'data', 'catalog.json'), 'utf8');
const logRaw = await readFile(path.join(root, 'public', 'data', 'update-log.json'), 'utf8');
const companiesRaw = await readFile(path.join(root, 'public', 'data', 'companies.json'), 'utf8');
const versionRaw = await readFile(path.join(root, 'public', 'data', 'version.json'), 'utf8');

const sandbox = {};
new Function(
  'exports',
  `${fitCode}\n${typesCode}\nexports.majorLabels=majorLabels;exports.basisLabels=basisLabels;exports.workModeLabels=workModeLabels;exports.mathMajor=mathMajor;exports.physicsMajor=physicsMajor;exports.openMajor=openMajor;exports.COMPANY_TYPE_LABELS=COMPANY_TYPE_LABELS;`
)(sandbox);

const { workModeLabels, mathMajor, physicsMajor, openMajor, COMPANY_TYPE_LABELS } = sandbox;
const catalog = JSON.parse(catalogRaw);
const updateLog = JSON.parse(logRaw);
const companiesData = JSON.parse(companiesRaw);
const versionData = JSON.parse(versionRaw);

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

const isStr = (v, max) => typeof v === 'string' && Boolean(v.trim()) && v.length <= max;
const isList = (v, maxItems, maxLen) => Array.isArray(v) && v.length > 0 && v.length <= maxItems && v.every((s) => isStr(s, maxLen));
const isHttps = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !u.username && !u.password;
  } catch {
    return false;
  }
};
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

function urlKey(v) {
  const u = new URL(v);
  return u.origin + u.pathname.replace(/\/$/, '') + (u.searchParams.has('jobId') ? '?jobId=' + u.searchParams.get('jobId') : '');
}

assert.ok(Array.isArray(catalog.jobs) && catalog.jobs.length > 0, 'catalog.jobs must be a non-empty array');
assert.ok(Array.isArray(catalog.directories) && catalog.directories.length > 0, 'catalog.directories must exist');
assert.ok(Array.isArray(catalog.supplierWatch), 'catalog.supplierWatch must be an array');
assert.ok(isDate(catalog.lastRun), 'catalog.lastRun must be YYYY-MM-DD');
assert.ok(Array.isArray(updateLog.entries) && updateLog.entries.length > 0, 'update-log.json must have entries');

const seenIds = new Set();
const seenUrls = new Set();

for (const job of catalog.jobs) {
  const id = job?.id || '<unknown>';
  for (const [k, max] of Object.entries(limits)) {
    assert.ok(isStr(job[k], max), `${id}: invalid ${k}`);
  }
  assert.match(job.id, /^[a-z0-9][a-z0-9-]+$/, `${id}: invalid id pattern`);
  assert.ok(!seenIds.has(job.id), `${id}: duplicate id`);
  seenIds.add(job.id);

  assert.ok(isHttps(job.url), `${id}: non-https url`);
  const uk = urlKey(job.url);
  assert.ok(!seenUrls.has(uk), `${id}: duplicate canonical url ${uk}`);
  seenUrls.add(uk);

  assert.ok(isList(job.cities, 12, 30), `${id}: invalid cities`);
  assert.ok(isList(job.skills, 10, 60), `${id}: invalid skills`);
  assert.ok(['active', 'closed'].includes(job.status), `${id}: invalid status`);
  assert.ok(isDate(job.checkedOn), `${id}: invalid checkedOn`);
  if (job.published !== undefined) assert.ok(isDate(job.published), `${id}: invalid published`);
  if (job.addedOn !== undefined) assert.ok(isDate(job.addedOn), `${id}: invalid addedOn`);
  if (job.companyAlias !== undefined) assert.ok(isStr(job.companyAlias, 160), `${id}: invalid companyAlias`);
  if (job.policyUrl !== undefined) assert.ok(isStr(job.policyUrl, 1400) && isHttps(job.policyUrl), `${id}: invalid policyUrl`);
  if (job.workMode !== undefined) assert.ok(Object.hasOwn(workModeLabels, job.workMode), `${id}: invalid workMode`);
  if (job.workLocationTerms !== undefined) assert.ok(isStr(job.workLocationTerms, 420), `${id}: invalid workLocationTerms`);
  if (job.requirements !== undefined) assert.ok(isList(job.requirements, 40, 550), `${id}: invalid requirements`);
  if (job.requirementsComplete !== undefined) assert.equal(typeof job.requirementsComplete, 'boolean', `${id}: invalid requirementsComplete`);

  if (!job.fit) {
    assert.ok(physicsMajor.test(job.quote), `${id}: missing fit requires physics quote`);
  } else {
    const entries = Object.entries(job.fit);
    assert.ok(entries.length > 0 && isStr(job.fitReason, 420), `${id}: invalid fit/fitReason`);
    for (const [major, basis] of entries) {
      if (major === 'general') {
        assert.ok(basis === 'open' && openMajor.test(job.quote), `${id}: open-major quote mismatch`);
      } else {
        assert.ok(major === 'math' || major === 'physics', `${id}: invalid fit major ${major}`);
        assert.ok(
          basis === 'skills' || (basis === 'official' && (major === 'math' ? mathMajor : physicsMajor).test(job.quote)),
          `${id}: official fit ${major} does not match quote`
        );
      }
    }
  }

  if (job.companyTypes !== undefined) {
    assert.ok(Array.isArray(job.companyTypes), `${id}: companyTypes must be array`);
    const seenTypes = new Set();
    for (const ct of job.companyTypes) {
      assert.ok(Object.hasOwn(COMPANY_TYPE_LABELS, ct.type), `${id}: unknown companyType ${ct.type}`);
      assert.ok(!seenTypes.has(ct.type), `${id}: duplicate companyType ${ct.type}`);
      seenTypes.add(ct.type);
      assert.ok(isStr(ct.detail, 550), `${id}: invalid companyType detail`);
      assert.ok(Array.isArray(ct.sources) && ct.sources.length >= (ct.type === 'highGrowth' ? 2 : 1) && ct.sources.length <= 4, `${id}: invalid sources count`);
      for (const s of ct.sources) {
        assert.ok(isStr(s.label, 100) && isStr(s.url, 1400) && isHttps(s.url), `${id}: invalid source link`);
      }
    }
  }

  if (job.salary || job.salaryUrl) {
    assert.ok(isStr(job.salary, 140) && isStr(job.salaryUrl, 1400) && isHttps(job.salaryUrl), `${id}: salary & salaryUrl must both be valid`);
  }
  if (job.opportunityType !== undefined) {
    assert.ok(['intern', 'crackable'].includes(job.opportunityType), `${id}: invalid opportunityType`);
  }
  if (job.tracks !== undefined) {
    assert.ok(
      Array.isArray(job.tracks) &&
        job.tracks.length > 0 &&
        job.tracks.every((t) => ['光学/光电子', '物理仿真', '应用数学'].includes(t)),
      `${id}: invalid tracks`
    );
  }
  if (job.outreach !== undefined) {
    assert.ok(isStr(job.outreach.zh, 180), `${id}: outreach.zh must be <= 180 chars`);
    assert.ok(isStr(job.outreach.en, 900) && job.outreach.en.trim().split(/\s+/).length <= 120, `${id}: outreach.en must be <= 120 words`);
    assert.ok(isStr(job.outreach.linkedinQuery, 300), `${id}: outreach.linkedinQuery invalid`);
  }
}

assert.ok(Array.isArray(companiesData.blacklist), 'companies.json blacklist must be an array');
assert.ok(companiesData.companies && typeof companiesData.companies === 'object', 'companies.json companies must be an object');
for (const [cname, card] of Object.entries(companiesData.companies)) {
  assert.ok(isStr(card.name, 120), `company ${cname}: missing name`);
  assert.equal(typeof card.isHiddenChampion, 'boolean', `company ${cname}: invalid isHiddenChampion`);
  assert.equal(typeof card.isBlacklisted, 'boolean', `company ${cname}: invalid isBlacklisted`);
  assert.ok(isStr(card.miningSource, 40), `company ${cname}: missing miningSource`);
  assert.ok(isStr(card.shanghaiPark, 240), `company ${cname}: missing shanghaiPark`);
  assert.ok(isStr(card.rdNature, 60), `company ${cname}: missing rdNature`);
  assert.ok(card.scores && card.scores.strength >= 1 && card.scores.strength <= 5, `company ${cname}: invalid strength score`);
  assert.ok(card.scores.obscurity >= 1 && card.scores.obscurity <= 5, `company ${cname}: invalid obscurity score`);
  assert.ok(card.scores.wlb === null || (card.scores.wlb >= 1 && card.scores.wlb <= 5), `company ${cname}: invalid wlb score`);
  assert.ok(Array.isArray(card.sources), `company ${cname}: sources must be array`);
  for (const src of card.sources) {
    assert.ok(isStr(src.label, 100) && isHttps(src.url), `company ${cname}: invalid source link`);
  }
}

assert.match(versionData.version || '', /^\d+\.\d+\.\d+$/, 'version.json invalid semver');
assert.ok(Number.isInteger(versionData.versionCode) && versionData.versionCode >= 1, 'version.json invalid versionCode');
assert.ok(isDate(versionData.releasedAt), 'version.json invalid releasedAt');
assert.ok(isHttps(versionData.apkUrl) && isHttps(versionData.latestUrl), 'version.json invalid apkUrl/latestUrl');
assert.ok(isStr(versionData.notes, 400), 'version.json invalid notes');

const active = catalog.jobs.filter((j) => j.status !== 'closed');
console.log(
  JSON.stringify({
    valid: true,
    total: catalog.jobs.length,
    active: active.length,
    shanghai: active.filter((j) => j.cities.includes('上海')).length,
    remoteOrHybrid: active.filter((j) => j.workMode === 'remote' || j.workMode === 'hybrid').length,
    companies: new Set(active.map((j) => j.company)).size,
    companiesVerified: Object.keys(companiesData.companies).length,
    crackable: active.filter((j) => j.opportunityType === 'crackable').length,
    directories: catalog.directories.length,
    supplierWatch: catalog.supplierWatch.length,
  })
);
