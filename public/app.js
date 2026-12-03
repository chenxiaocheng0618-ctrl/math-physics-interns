(function(){
'use strict';
let jobs=[...window.HARDWARE_JOBS,...window.INTERNET_JOBS,...window.RESEARCH_JOBS];
let lastRun=null, unverified=new Set();
const views={discover:'岗位发现',saved:'我的收藏',track:'投递进度',companies:'公司官网'};
const icons={
 discover:'<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z"/>',saved:'<path d="M6 20V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15l-6-4z"/>',track:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 5 18 0m-9 1v3"/>',companies:'<path d="M3 21h18M5 21V4l11-1v18m0-12h4v12M8 7h1m3 0h1M8 11h1m3 0h1M8 15h1m3 0h1"/>',sliders:'<path d="M3 6h10m4 0h4M3 12h2m4 0h12M3 18h12m4 0h2"/><circle cx="15" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',degree:'<path d="m2 9 10-5 10 5-10 5zm4 2.5v5q6 4 12 0v-5M22 9v6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',verify:'<path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5z"/><path d="m8.5 11.5 2.4 2.5 4.8-5"/>',external:'<path d="M14 3h7v7m0-7-10 10m-1-8H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 12 5 5L20 6"/>'
};
const icon=k=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${icons[k]}</svg>`;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const defaultFilters=()=>({cities:[],major:[],employer:[],field:[],type:[],query:'',sort:'上海优先'});
const stages=['已投递','面试中','已结束'];
const storageKey='physics-intern-atlas.v1';
const emptyState=()=>({filters:defaultFilters(),saved:[],stages:{}});
function read(){
  try {
    const raw=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};
    const filters=defaultFilters();
    for(const k of ['cities','major','employer','field','type']) if(Array.isArray(raw.filters?.[k])) filters[k]=raw.filters[k].filter(x=>typeof x==='string');
    if(typeof raw.filters?.query==='string')filters.query=raw.filters.query;
    if(['上海优先','公司名称','最新发布'].includes(raw.filters?.sort)) filters.sort=raw.filters.sort;
    const saved=Array.isArray(raw.saved)?raw.saved.filter(x=>typeof x==='string'):[];
    const status=Object.fromEntries(Object.entries(raw.stages||{}).filter(([,v])=>stages.includes(v)));
    return {filters,saved,stages:status};
  } catch {return emptyState();}
}
let state=read(), view='discover', filterOpen=false, trackStage='', activeJob=null, toastTimer;
const logos=[
  [/英伟达|NVIDIA/i,'NV','#eaf3db','#487419'],[/小红书/,'小红书','#ffebed','#bc3444'],[/科磊|KLA/i,'KLA','#edf0fb','#344d99'],[/百度/,'Baidu','#edf1ff','#3457a8'],[/阿斯麦|ASML/i,'ASML','#e8f1fa','#215392'],[/英仕曼|Man Group/i,'MAN','#e8f1f8','#285e8c'],[/WorldQuant|世坤/i,'WQ','#eceff5','#394f6d'],[/智元/,'AGI','#e5f4ef','#236b60'],[/字节/,'字节','#e6f2f8','#2b6790'],[/腾讯/,'腾讯','#e5f2fc','#215f99'],[/美团/,'美团','#fbf2d6','#705918'],[/阿里/,'阿里','#fff0e3','#9d5916'],[/米哈游/,'miH','#edf1fb','#405f93'],[/Apple/,'A','#e9edf0','#384756']
];
function logo(name){
  const spec=logos.find(([r])=>r.test(name)) || [null, name.slice(0,2),'#eceff5','#39536e'];
  return `<span aria-hidden="true" class="company-logo" style="--logo-bg:${spec[2]};--logo-fg:${spec[3]}">${esc(spec[1])}</span>`;
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));return true;}catch{return false;}}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1700);}
function markQuery(str){return esc(str).replace(/\b(?:physics|math(?:s|ematics)?)\b|(?:应用|理论|计算|工程|半导体)?物理(?:学)?|数学|专业不限|不限专业/gi,x=>`<mark>${x}</mark>`);}
function safeLink(url){return /^https:\/\/[^/]+\//i.test(url)?esc(url):'#';}
function evidence(j){return `<p class="evidence"><span class="evidence-label">要求原文</span><span lang="${/[\u3400-\u9fff]/.test(j.quote)?'zh-CN':'en'}">“${markQuery(j.quote)}”</span></p>`;}
function sourceLink(url,label,cls=''){return `<a class="${cls}" href="${safeLink(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external')}</a>`;}
function options(list,selected){return list.map(x=>`<option${x===selected?' selected':''}>${esc(x)}</option>`).join('');}
function goRender(){
  const next=location.hash.slice(1); view=Object.hasOwn(views,next)?next:'discover';
  if($('#detail').open)$('#detail').close();filterOpen=false;
  $('#nav').innerHTML=Object.entries(views).map(([key,title])=>`<a href="#${key}"${key===view?' aria-current="page"':''}>${icon(key)}${title}</a>`).join('');
  updateMetrics();renderWorkspace();
}
function updateMetrics(){
  const active=jobs.filter(j=>j.status!=='closed');
  const ms=[[active.length,'收录岗位'],[active.filter(j=>j.cities.includes('上海')).length,'上海可选'],[new Set(active.map(j=>j.company)).size,'家企业']];
  $('#metrics').innerHTML=ms.map(([n,label])=>`<div class="stat"><b>${n}</b><span>${label}</span></div>`).join('');
  $('#footnote').textContent=(lastRun?'上次后台更新 '+lastRun.replaceAll('-','.'):'首批核验 '+CHECKED_ON.replaceAll('-','.'))+' · 收藏和进度保存在本浏览器';
}
const filterDefs=[['major','专业适配'],['cities','工作城市'],['employer','企业类型'],['field','岗位方向'],['type','实习类型']];
function values(j,k){
  if(k==='employer')return getCompanyTypes(j).map(item=>COMPANY_TYPE_LABELS[item.type]);
  if(k!=='major')return Array.isArray(j[k])?j[k]:[j[k]];
  const fit=getFit(j);
  return Object.keys(majorLabels).filter(key=>fit[key]).map(key=>majorLabels[key]);
}
function fitTags(j){
  return Object.entries(getFit(j)).map(([key,basis])=>`<span class="tag fit-tag" title="${esc(basisLabels[basis])}">${esc(majorLabels[key])}${basis==='skills'?' · 技能匹配':''}</span>`).join('');
}
function employerTags(j){
  return values(j,'employer').map(label=>`<span class="tag employer-tag">${esc(label)}</span>`).join('');
}
function employerDetails(j){
  const types=getCompanyTypes(j);
  if(!types.length)return '';
  return `<h3>企业类型与依据</h3><ul class="employer-evidence">${types.map(item=>`<li><strong>${esc(COMPANY_TYPE_LABELS[item.type])}</strong><p class="description">${esc(item.detail)}</p><div class="employer-links">${item.sources.map(source=>sourceLink(source.url,source.label,'source-policy')).join('')}</div></li>`).join('')}</ul>`;
}
function fitDetails(j){
  const fit=getFit(j);
  const types=Object.entries(fit).map(([key,basis])=>`${majorLabels[key]}（${basisLabels[basis]}）`).join('、');
  return types+(j.fitReason?'。'+j.fitReason:'。官网专业要求见原文。');
}
function orderedOptions(k){if(k==='employer')return Object.values(COMPANY_TYPE_LABELS);return [...new Set(jobs.filter(j=>j.status!=='closed').flatMap(j=>values(j,k)))].sort((a,b)=>Number(b==='上海')-Number(a==='上海')||a.localeCompare(b,'zh-CN'));}
function filterPanel(){
  return `<aside class="filters" id="filters" aria-label="岗位筛选"><div class="filter-heading"><h2>${icon('sliders')}筛选条件</h2><button class="text-btn" data-action="reset">重置</button></div>${filterDefs.map(([key,label])=>`<section class="group" aria-label="${label}"><h3 class="group-title">${label}</h3>${orderedOptions(key).map(val=>`<label class="check-line"><input type="checkbox" data-filter="${key}" value="${esc(val)}"${state.filters[key].includes(val)?' checked':''}><span>${esc(val)}</span><small class="qty">${jobs.filter(j=>j.status!=='closed'&&values(j,key).includes(val)).length}</small></label>`).join('')}</section>`).join('')}<button class="text-btn mobile-close" data-action="filter-toggle">收起筛选</button></aside>`;
}
function filtered(){
  let out=jobs.filter(j=>j.status!=='closed'&&filterDefs.every(([k])=>!state.filters[k].length||state.filters[k].some(v=>values(j,k).includes(v))));
  const words=state.filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if(words.length)out=out.filter(j=>{const s=[j.title,j.original,j.company,j.companyAlias,j.field,j.quote,j.summary,j.salary,j.fitReason,...values(j,'major'),...values(j,'employer'),...j.cities,...j.skills].join(' ').toLocaleLowerCase();return words.every(w=>s.includes(w));});
  return [...out].sort((a,b)=>{
    if(state.filters.sort==='公司名称')return a.company.localeCompare(b.company,'zh-CN');
    if(state.filters.sort==='最新发布')return (b.published||'').localeCompare(a.published||'');
    return Number(b.cities.includes('上海'))-Number(a.cities.includes('上海'));
  });
}
function pills(){return filterDefs.flatMap(([k])=>state.filters[k].map(v=>`<button class="chip" data-remove="${k}" data-value="${esc(v)}" aria-label="移除${esc(v)}筛选">${esc(v)}<span>×</span></button>`)).join('');}
function bookmark(j){const saved=state.saved.includes(j.id);return `<button class="save${saved?' on':''}" aria-pressed="${saved}" aria-label="${saved?'取消收藏':'收藏'}${esc(j.title)}" title="${saved?'取消收藏':'收藏岗位'}" data-save="${esc(j.id)}">${icon('saved')}</button>`;}
function card(j){
  const stage=state.stages[j.id];
  return `<article class="card"><div class="card-top">${logo(j.company)}<div class="card-id"><span class="company">${esc(j.company)}</span><h3><button class="title-btn" data-detail="${esc(j.id)}">${esc(j.title)}</button></h3></div>${bookmark(j)}</div>
+<div class="info-line"><span>${icon('pin')}${esc(j.cities.join(' / '))}</span><span>${icon('degree')}${esc(j.degree)}</span><span>${icon('clock')}${esc(j.attendance==='官网未注明'?'出勤未注明':j.attendance)}</span></div>
+${evidence(j)}<div class="card-bottom"><div class="tags"><span class="tag">${esc(j.field)}</span><span class="tag">${esc(j.type)}</span>${fitTags(j)}${employerTags(j)}${j.salary?`<span class="tag salary-tag">${esc(j.salary)}</span>`:''}${j.status==='closed'?'<span class="tag">已结束招聘</span>':''}${unverified.has(j.id)?'<span class="tag">本次未核验</span>':''}${stage?`<span class="state-pill">· ${esc(stage)}</span>`:''}</div><button class="detail-button" data-detail="${esc(j.id)}">岗位详情</button></div></article>`.replace(/^\+/gm,'');
}
function empty(k){
  const copy={discover:['没有符合条件的岗位','可以减少筛选条件，或换一个关键词。','重置筛选'],saved:['还没有收藏岗位','在岗位卡片上点击书签，可在这里集中比较。','去看岗位'],track:['暂无投递记录','在岗位详情底部选择投递进度，即可在这里追踪。','去看岗位'],stage:['这个阶段还没有岗位','可以切换到全部进度查看其他记录。','全部进度']}[k];
  return `<section class="empty">${icon(k==='discover'?'search':k==='saved'?'saved':'track')}<h3>${copy[0]}</h3><p>${copy[1]}</p>${k==='discover'?`<button class="secondary-btn" data-action="reset">${copy[2]}</button>`:k==='stage'?`<button class="secondary-btn" data-stagefilter="">${copy[2]}</button>`:`<a class="secondary-btn" href="#discover">${copy[2]}</a>`}</section>`;
}
function renderResults(){
  const out=filtered();$('#result-count').textContent=out.length;$('#selected').innerHTML=pills();
  $('#job-list').innerHTML=out.length?out.map(card).join(''):empty('discover');
}
function renderWorkspace(){
  if(view==='discover'){
    $('#workspace').innerHTML=`<div class="desk${filterOpen?' filters-open':''}">${filterPanel()}<section class="results" aria-labelledby="result-title"><div class="result-head"><h2 id="result-title">推荐岗位<small id="result-count" aria-live="polite"></small></h2><span class="audit">${icon('verify')}${lastRun?'后台更新':'首批核验'} ${(lastRun||CHECKED_ON).replaceAll('-','.')}</span></div><div class="toolbar"><label class="search">${icon('search')}<input type="search" id="query" value="${esc(state.filters.query)}" placeholder="搜索岗位、公司或技能" aria-label="搜索岗位、公司或技能"></label><div class="select-wrap"><select id="sort" aria-label="岗位排序">${options(['上海优先','公司名称','最新发布'],state.filters.sort)}</select></div><button class="mobile-filters" aria-controls="filters" aria-expanded="${filterOpen}" data-action="filter-toggle">${icon('sliders')}筛选</button></div><div class="selection" id="selected"></div><div id="job-list" class="list"></div></section></div>`;renderResults();return;
  }
  if(view==='companies'){
    $('#workspace').innerHTML=`<div class="section-head"><h2>公司官网<small>${DIRECTORIES.length}</small></h2><p class="section-note">招聘入口与人才库，可在官网继续查找岗位。</p></div><div class="directory">${DIRECTORIES.map(d=>`<a class="directory-card" href="${safeLink(d.url)}" rel="noopener noreferrer" target="_blank">${logo(d.company)}<div><strong>${esc(d.company)}</strong><small>${esc(d.label)}</small></div>${icon('external')}</a>`).join('')}</div>`;return;
  }
  const isSaved=view==='saved',base=jobs.filter(j=>isSaved?state.saved.includes(j.id):state.stages[j.id]);
  const out=(!isSaved&&trackStage)?base.filter(j=>state.stages[j.id]===trackStage):base;
  $('#workspace').innerHTML=`<section class="track-content"><div class="section-head"><h2>${views[view]}<small>${base.length}</small></h2><p class="section-note">${isSaved?'你在本浏览器收藏的岗位。':'在岗位详情中更新投递进度。'}</p></div>${isSaved?'':`<div class="track-tabs">${['',...stages].map(s=>`<button data-stagefilter="${s}" aria-pressed="${s===trackStage}">${s||'全部'} · ${s?base.filter(j=>state.stages[j.id]===s).length:base.length}</button>`).join('')}</div>`}<div class="list">${out.length?out.map(card).join(''):empty(!isSaved&&base.length&&trackStage?'stage':view)}</div></section>`;
}
function renderDialog(j){
  const stage=state.stages[j.id]||'未投递';
  $('#detail').innerHTML=`<div class="dialog-body"><div class="dialog-head">${logo(j.company)}<b>${esc(j.company)}</b><button class="close" aria-label="关闭详情" data-action="close">${icon('x')}</button></div>
+<h2 id="detail-title">${esc(j.title)}</h2><p class="original">${esc(j.original)}</p>${evidence(j)}
+<dl class="facts"><dt>工作地点</dt><dd>${esc(j.cities.join(' / '))}</dd><dt>学历要求</dt><dd>${esc(j.degree)}</dd><dt>毕业届别</dt><dd>${esc(j.cohort)} ${j.policyUrl?sourceLink(j.policyUrl,j.policyLabel||'项目说明','source-policy'):''}</dd><dt>出勤与时长</dt><dd>${esc(j.attendance)}</dd><dt>薪资</dt><dd>${j.salary?esc(j.salary)+' '+sourceLink(j.salaryUrl,'薪资来源','source-policy'):'未披露'}</dd>${j.published?`<dt>官网发布</dt><dd>${esc(j.published)}</dd>`:''}</dl>
+${employerDetails(j)}<h3>专业适配</h3><p class="description">${esc(fitDetails(j))}</p><h3>岗位内容</h3><p class="description">${esc(j.summary)}</p><h3>相关技能</h3><div class="tags">${j.skills.map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div><p class="stamp">最近成功核验 ${esc(j.checkedOn||CHECKED_ON)} · ${esc(j.type)}${j.status==='closed'?' · 官网已结束招聘':''}${unverified.has(j.id)?' · 本次未取得官网证据':''}</p></div><div class="dialog-actions"><label class="stage-control">我的进度<span class="select-wrap"><select id="stage-select">${options(['未投递',...stages],stage)}</select></span></label>${sourceLink(j.url,j.status==='closed'?'查看原岗位页':'查看招聘原帖','main-btn')}</div>`.replace(/^\+/gm,'');
}
function openDetail(id){
  activeJob=jobs.find(j=>j.id===id);if(!activeJob)return;
  renderDialog(activeJob);$('#detail').showModal();$('#detail .close').focus();
}
function reset(){
  state.filters=defaultFilters();const stored=persist();renderWorkspace();toast(stored?'已重置筛选条件':'已重置，本次浏览未能保存偏好');
}
function toggleFilter(k,v){
  const a=state.filters[k];state.filters[k]=a.includes(v)?a.filter(x=>x!==v):[...a,v];
  if(!persist())toast('筛选已应用，本次浏览未能保存偏好');renderWorkspace();
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button){if(e.target===$('#detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}return;}
  const d=button.dataset;
  if(d.detail){openDetail(d.detail);return;}
  if(d.save){
    const was=state.saved.includes(d.save);
    state.saved=was?state.saved.filter(x=>x!==d.save):[...state.saved,d.save];
    const stored=persist();renderWorkspace();document.querySelector(`[data-save="${CSS.escape(d.save)}"]`)?.focus({preventScroll:true});
    toast(stored?(was?'已取消收藏':'已加入我的收藏'):'本次浏览已更新，浏览器未能保存');return;
  }
  if('stagefilter' in d){trackStage=d.stagefilter;renderWorkspace();return;}
  if(d.remove){toggleFilter(d.remove,d.value);return;}
  if(d.action==='close')$('#detail').close();
  if(d.action==='reset')reset();
  if(d.action==='filter-toggle'){filterOpen=!filterOpen;renderWorkspace();if(filterOpen)$('#filters').scrollIntoView({block:'start'});}
});
document.addEventListener('input',e=>{
  if(e.target.id==='query'){state.filters.query=e.target.value;if(!persist())toast('搜索偏好仅在本次浏览有效');renderResults();}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.filter){toggleFilter(el.dataset.filter,el.value);document.querySelector(`[data-filter="${el.dataset.filter}"][value="${CSS.escape(el.value)}"]`)?.focus({preventScroll:true});}
  if(el.id==='sort'){state.filters.sort=el.value;if(!persist())toast('排序仅在本次浏览有效');renderResults();}
  if(el.id==='stage-select'&&activeJob){if(el.value==='未投递')delete state.stages[activeJob.id];else state.stages[activeJob.id]=el.value;const stored=persist();renderWorkspace();toast(stored?'投递进度已保存':'进度已更新，本次浏览未能保存');}
});
$('#detail').addEventListener('close',()=>{const id=activeJob?.id;activeJob=null;if(id)document.querySelector(`[data-detail="${CSS.escape(id)}"]`)?.focus({preventScroll:true});});
window.addEventListener('hashchange',goRender);
window.addEventListener('storage',e=>{if(e.key===storageKey){state=read();renderWorkspace();if(activeJob)renderDialog(activeJob);}});
goRender();



fetch('/api/catalog',{cache:'no-store'}).then(async response=>{
  if(!response.ok) return;
  const catalog=await response.json();
  if(!Array.isArray(catalog.jobs)) return;
  jobs=catalog.jobs;
  lastRun=catalog.lastRun;
  unverified=new Set(catalog.unverified||[]);
  for(const [key] of filterDefs) state.filters[key]=state.filters[key].filter(value=>orderedOptions(key).includes(value));
  updateMetrics();
  if(!document.querySelector('dialog[open]')&&!document.querySelector('#workspace').contains(document.activeElement)) renderWorkspace();
}).catch(()=>{});
})();
