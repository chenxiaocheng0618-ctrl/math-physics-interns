const majorLabels = {math:'数学适配', physics:'物理适配', general:'不限专业'};
const basisLabels = {official:'官网明确接受', skills:'按技能判断', open:'官网不限专业'};
const workModeLabels = {remote:'全远程', hybrid:'混合办公', onsite:'现场办公'};
const mathMajor = /数学|\bmath(?:s|ematics)?\b/i;
const physicsMajor = /物理|\bphysics\b/i;
const openMajor = /专业不限|不限专业|不限制专业|专业[、/与及]年级不限|any (?:degree discipline|major|discipline)|all majors/i;
function getFit(job) {
  if (job.fit) return job.fit;
  const fit = {};
  if (mathMajor.test(job.quote)) fit.math = 'official';
  if (physicsMajor.test(job.quote)) fit.physics = 'official';
  return fit;
}
