#!/usr/bin/env python3
"""Daily 09:00 Asia/Shanghai internship database updater.

Polls official ATS endpoints (Workday, Greenhouse, Ashby, SmartRecruiters, Apple),
verifies existing active roles with anti-false-positive hysteresis, discovers
newly published math/physics/STEM/open-major internships, and updates
public/data/catalog.json + public/data/update-log.json.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

import requests
from bs4 import BeautifulSoup

SHANGHAI_TZ = dt.timezone(dt.timedelta(hours=8))
HTTP_TIMEOUT = (6, 10)
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
}

MATH_RE = re.compile(r"数学|\bmath(?:s|ematics)?\b", re.I)
PHYSICS_RE = re.compile(r"物理|\bphysics\b", re.I)
OPEN_RE = re.compile(
    r"专业不限|不限专业|不限制专业|专业[、/与及]年级不限|any (?:degree discipline|major|discipline)|all majors",
    re.I,
)
INTERN_RE = re.compile(r"\bintern(?:ship)?\b|实习", re.I)
EXCLUDE_TITLE_RE = re.compile(r"\b(?:principal|staff|director|senior manager)\b", re.I)

SKILL_KEYWORDS = [
    ("Python", re.compile(r"\bpython\b", re.I)),
    ("C++", re.compile(r"\bc\+\+\b", re.I)),
    ("SQL", re.compile(r"\bsql\b", re.I)),
    ("机器学习", re.compile(r"machine learning|机器学习|\bml\b", re.I)),
    ("深度学习", re.compile(r"deep learning|深度学习|pytorch|tensorflow", re.I)),
    ("科学仿真", re.compile(r"simulation|仿真|数值|finite element|cfd|cae", re.I)),
    ("光学工程", re.compile(r"optics|optical|laser|光学|激光|zemax", re.I)),
    ("半导体/芯片", re.compile(r"semiconductor|vlsi|wafer|chip|半导体|芯片|晶圆", re.I)),
    ("数据分析", re.compile(r"data analysis|analytics|statistics|数据分析|统计", re.I)),
    ("量化/建模", re.compile(r"quant|quantitative|modeling|kalman|优化|建模", re.I)),
]

RELEVANT_LOC_RE = re.compile(
    r"shanghai|beijing|shenzhen|wuhan|hangzhou|suzhou|chengdu|china|remote|home office|"
    r"上海|北京|深圳|武汉|杭州|苏州|成都|中国|远程",
    re.I,
)

CLOSED_TEXT_RE = re.compile(
    r"position has been filled|no longer accepting applications|"
    r"the job you are looking for is no longer available|"
    r"this job has expired|该职位已下线|职位已关闭|停止招聘|该职位不存在",
    re.I,
)


def now_shanghai() -> dt.datetime:
    return dt.datetime.now(SHANGHAI_TZ)


def canonical_url_key(url: str) -> str:
    parsed = urlparse(url)
    path = parsed.path.rstrip("/")
    if "myworkdayjobs.com" in parsed.netloc:
        m = re.search(r"(/job/[^?#]+)$", path, re.I)
        if m:
            path = m.group(1)
    qs = parse_qs(parsed.query)
    suffix = "?jobId=" + qs["jobId"][0] if "jobId" in qs and qs["jobId"] else ""
    return f"{parsed.scheme}://{parsed.netloc}{path}{suffix}".lower()


def slugify_id(prefix: str, raw: str) -> str:
    cleaned = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-") or "role"
    return f"{prefix}-{cleaned}"[:110].strip("-")


def normalize_cities(text: str) -> list[str]:
    cities = []
    mapping = [
        ("上海", re.compile(r"shanghai|上海", re.I)),
        ("北京", re.compile(r"beijing|北京", re.I)),
        ("深圳", re.compile(r"shenzhen|深圳", re.I)),
        ("武汉", re.compile(r"wuhan|武汉", re.I)),
        ("杭州", re.compile(r"hangzhou|杭州", re.I)),
        ("苏州", re.compile(r"suzhou|苏州", re.I)),
        ("成都", re.compile(r"chengdu|成都", re.I)),
        ("广州", re.compile(r"guangzhou|广州", re.I)),
        ("远程", re.compile(r"\bremote\b|远程", re.I)),
    ]
    for cname, cre in mapping:
        if cre.search(text) and cname not in cities:
            cities.append(cname)
    if not cities:
        if re.search(r"stuttgart", text, re.I):
            cities.append("斯图加特（德国）")
        elif re.search(r"china|中国", text, re.I):
            cities.append("中国")
        else:
            cities.append("待官网确认")
    return cities[:12]


def infer_field(title: str, desc: str, default_field: str = "AI 与科学计算") -> str:
    blob = f"{title} {desc[:500]}"
    if re.search(r"quant|trading|portfolio|量化", blob, re.I):
        return "量化研究"
    if re.search(r"semiconductor|vlsi|wafer|chip|optics|laser|gnss|hardware|芯片|光学|激光|硬件", blob, re.I):
        return "芯片与半导体" if re.search(r"semiconductor|vlsi|wafer|chip|芯片|半导体", blob, re.I) else "光学与硬件"
    if re.search(r"data scientist|data analyst|analytics|bi\b|数据分析|数据科学", blob, re.I):
        return "数据科学"
    if re.search(r"product manager|product intern|产品", blob, re.I):
        return "产品"
    if re.search(r"operations|sourcing|supply chain|marketing|运营|供应链|采购", blob, re.I):
        return "运营与项目"
    if re.search(r"\bqa\b|quality|lab|实验室|质量", blob, re.I):
        return "实验与质量"
    return default_field


def extract_quote(desc_lines: list[str], title: str) -> str:
    for line in desc_lines:
        if OPEN_RE.search(line) or MATH_RE.search(line) or PHYSICS_RE.search(line):
            return line[:680]
    for line in desc_lines:
        if re.search(r"pursuing|enrolled|bachelor|master|phd|degree|major|本科|硕士|博士|在读|专业", line, re.I):
            return line[:680]
    return (desc_lines[0] if desc_lines else title)[:680]


def infer_fit(quote: str, skills: list[str], title: str, desc: str) -> tuple[dict[str, str], str]:
    fit: dict[str, str] = {}
    if OPEN_RE.search(quote):
        fit["general"] = "open"
        return fit, "招聘原文写明不限专业，数理背景与科研数据处理能力可直接迁移。"
    if MATH_RE.search(quote):
        fit["math"] = "official"
    if PHYSICS_RE.search(quote):
        fit["physics"] = "official"
    if fit:
        matched = "、".join("数学" if k == "math" else "物理" for k in fit)
        return fit, f"招聘原文明确列出{matched}及相关方向，可直接对应数理研究生培养背景。"

    blob = f"{title}\n{desc[:1500]}"
    math_hit = bool(re.search(r"algorithm|model|python|sql|data|stat|optim|kalman|quant|机器学习|算法|建模|统计", blob, re.I))
    phys_hit = bool(re.search(r"physics|optics|laser|hardware|simulat|sensor|gnss|semiconductor|物理|光学|仿真|硬件|信号", blob, re.I))
    if math_hit:
        fit["math"] = "skills"
    if phys_hit or not fit:
        fit["physics"] = "skills"
    skill_str = "、".join(skills[:4]) or "定量分析与编程"
    return fit, f"岗位关注 {skill_str} 等定量与工程能力，具备相关科研或项目经历的数理研究生可投递。"


def extract_requirements(soup: BeautifulSoup, lines: list[str]) -> list[str]:
    bullets: list[str] = []
    for li in soup.find_all("li"):
        txt = re.sub(r"\s+", " ", li.get_text(" ", strip=True))
        if 12 <= len(txt) <= 520 and txt not in bullets:
            bullets.append(txt)
        if len(bullets) >= 10:
            break
    if not bullets:
        for line in lines:
            if 18 <= len(line) <= 480 and line not in bullets:
                bullets.append(line)
            if len(bullets) >= 6:
                break
    return bullets


def extract_skills(blob: str) -> list[str]:
    found = [label for label, pat in SKILL_KEYWORDS if pat.search(blob)]
    return (found or ["定量分析", "科研迁移能力"])[:8]


def infer_work_mode(loc_text: str, desc: str) -> str | None:
    blob = f"{loc_text} {desc[:600]}"
    if re.search(r"\bfully remote\b|\b100% remote\b|全远程|远程实习|可远程", blob, re.I):
        return "remote"
    if re.search(r"\bhybrid\b|home office:\s*yes|混合办公|弹性办公", blob, re.I):
        return "hybrid"
    if re.search(r"\bonsite\b|\bon-site\b|现场办公", blob, re.I):
        return "onsite"
    return None


def is_math_physics_relevant(title: str, desc: str) -> bool:
    blob = f"{title}\n{desc[:2500]}"
    if MATH_RE.search(blob) or PHYSICS_RE.search(blob) or OPEN_RE.search(blob):
        return True
    if re.search(
        r"\b(?:quantitative|machine learning|deep learning|data science|optics|laser|semiconductor|vlsi|gnss|simulation)\b",
        blob,
        re.I,
    ):
        return True
    return False


def build_candidate(
    *,
    job_id: str,
    company: str,
    company_alias: str | None,
    raw_title: str,
    loc_text: str,
    desc_html: str,
    url: str,
    published: str | None,
    today: str,
    default_field: str,
    company_types: list[dict[str, Any]] | None = None,
) -> dict[str, Any] | None:
    if not INTERN_RE.search(raw_title) or EXCLUDE_TITLE_RE.search(raw_title):
        return None
    if not RELEVANT_LOC_RE.search(loc_text):
        return None

    soup = BeautifulSoup(desc_html or "", "html.parser")
    text = soup.get_text("\n", strip=True)
    lines = [re.sub(r"\s+", " ", l).strip() for l in text.splitlines() if l.strip()]
    if not is_math_physics_relevant(raw_title, text):
        return None

    quote = extract_quote(lines, raw_title)
    skills = extract_skills(f"{raw_title}\n{text}")
    fit, fit_reason = infer_fit(quote, skills, raw_title, text)
    requirements = extract_requirements(soup, lines)
    summary = (lines[0] if lines else raw_title)[:640]
    work_mode = infer_work_mode(loc_text, text)

    degree = "本科或研究生在读"
    if re.search(r"ph\.?d|博士", text, re.I) and re.search(r"master|硕士|m\.s\.", text, re.I):
        degree = "硕士或博士在读"
    elif re.search(r"master|硕士|m\.s\.", text, re.I):
        degree = "硕士及以上在读"

    job: dict[str, Any] = {
        "id": job_id,
        "company": company[:120],
        "title": raw_title[:180],
        "original": raw_title[:250],
        "cities": normalize_cities(loc_text),
        "field": infer_field(raw_title, text, default_field)[:60],
        "type": "海外实习" if "德国" in loc_text or "stuttgart" in loc_text.lower() else "企业实习",
        "degree": degree,
        "cohort": "官网未限定毕业届别，请结合在读时间核对。",
        "attendance": "见官网岗位要求",
        "quote": quote[:700],
        "fit": fit,
        "fitReason": fit_reason[:420],
        "skills": skills,
        "summary": summary,
        "url": url[:1400],
        "addedOn": today,
        "checkedOn": today,
        "status": "active",
    }
    if company_alias:
        job["companyAlias"] = company_alias[:160]
    if published and re.match(r"^\d{4}-\d{2}-\d{2}$", published):
        job["published"] = published
    if work_mode:
        job["workMode"] = work_mode
    if requirements:
        job["requirements"] = requirements
        job["requirementsComplete"] = False
    if company_types:
        job["companyTypes"] = company_types
    return job


def maybe_translate_with_llm(candidates: list[dict[str, Any]]) -> list[dict[str, Any]]:
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if not api_key or not candidates:
        return candidates
    base_url = os.environ.get("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
    try:
        prompt_items = [
            {
                "id": c["id"],
                "title": c["title"],
                "summary": c["summary"],
                "fitReason": c["fitReason"],
                "requirements": c.get("requirements", []),
            }
            for c in candidates[:12]
        ]
        resp = requests.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Translate job title, summary, fitReason, and requirements into concise, natural "
                            "Simplified Chinese for graduate math/physics students. Keep technical acronyms "
                            "(Python, C++, SQL, GNSS, VLSI, PyTorch). Return JSON: "
                            "{\"items\":[{\"id\":\"...\",\"title\":\"...\",\"summary\":\"...\",\"fitReason\":\"...\",\"requirements\":[...]}]}."
                        ),
                    },
                    {"role": "user", "content": json.dumps(prompt_items, ensure_ascii=False)},
                ],
            },
            timeout=35,
        )
        resp.raise_for_status()
        parsed = json.loads(resp.json()["choices"][0]["message"]["content"])
        by_id = {item["id"]: item for item in parsed.get("items", []) if isinstance(item, dict) and "id" in item}
        for c in candidates:
            tr = by_id.get(c["id"])
            if not tr:
                continue
            if isinstance(tr.get("title"), str) and tr["title"].strip():
                c["title"] = tr["title"].strip()[:180]
            if isinstance(tr.get("summary"), str) and tr["summary"].strip():
                c["summary"] = tr["summary"].strip()[:650]
            if isinstance(tr.get("fitReason"), str) and tr["fitReason"].strip():
                c["fitReason"] = tr["fitReason"].strip()[:420]
            if isinstance(tr.get("requirements"), list) and tr["requirements"]:
                reqs = [str(r).strip()[:550] for r in tr["requirements"] if str(r).strip()][:40]
                if reqs:
                    c["requirements"] = reqs
                    c["requirementsComplete"] = True
    except Exception as exc:
        print(f"[warn] LLM translation skipped: {exc}", file=sys.stderr)
    return candidates


def _poll_workday(src: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    cands: list[dict[str, Any]] = []
    live: set[str] = set()
    try:
        api_base = f"{src['host']}/wday/cxs/{src['tenant']}/{src['site']}"
        seen_paths: set[str] = set()
        for q in src.get("queries", ["Shanghai Intern"]):
            for offset in range(0, 40, 20):
                r = requests.post(
                    f"{api_base}/jobs",
                    json={"appliedFacets": {}, "limit": 20, "offset": offset, "searchText": q},
                    headers=HEADERS,
                    timeout=HTTP_TIMEOUT,
                )
                if r.status_code != 200:
                    break
                data = r.json()
                for item in data.get("jobPostings", []):
                    ext = item.get("externalPath")
                    title = item.get("title", "")
                    if ext and INTERN_RE.search(title):
                        seen_paths.add(ext)
                        live.add(canonical_url_key(f"{src['host']}/{src['site']}{ext}"))
                if offset + 20 >= data.get("total", 0):
                    break

        new_paths = [
            ext for ext in seen_paths if canonical_url_key(f"{src['host']}/{src['site']}{ext}") not in existing_urls
        ]
        for ext in new_paths[:10]:
            try:
                detail = requests.get(f"{api_base}{ext}", headers=HEADERS, timeout=HTTP_TIMEOUT).json().get("jobPostingInfo", {})
                if not detail or not detail.get("canApply", True):
                    continue
                url = detail.get("externalUrl") or f"{src['host']}/en-US/{src['site']}{ext}"
                live.add(canonical_url_key(url))
                loc = " ".join([detail.get("location", ""), *(detail.get("additionalLocations") or [])])
                req_id = detail.get("jobReqId") or ext.rsplit("_", 1)[-1]
                cand = build_candidate(
                    job_id=slugify_id(src["idPrefix"], str(req_id)),
                    company=src["company"],
                    company_alias=src.get("companyAlias"),
                    raw_title=detail.get("title", ""),
                    loc_text=loc,
                    desc_html=detail.get("jobDescription", ""),
                    url=url,
                    published=detail.get("startDate"),
                    today=today,
                    default_field="芯片与半导体",
                    company_types=src.get("companyTypes"),
                )
                if cand:
                    cands.append(cand)
            except Exception:
                continue
    except Exception as exc:
        print(f"[warn] workday {src['idPrefix']} failed: {exc}", file=sys.stderr)
    return cands, live


def _poll_greenhouse(src: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    cands: list[dict[str, Any]] = []
    live: set[str] = set()
    try:
        r = requests.get(src["api"], headers=HEADERS, timeout=HTTP_TIMEOUT)
        r.raise_for_status()
        for item in r.json().get("jobs", []):
            url = item.get("absolute_url", "")
            if url:
                live.add(canonical_url_key(url))
            if not url or canonical_url_key(url) in existing_urls:
                continue
            cand = build_candidate(
                job_id=slugify_id(src["idPrefix"], str(item.get("id", ""))),
                company=src["company"],
                company_alias=src.get("companyAlias"),
                raw_title=item.get("title", ""),
                loc_text=item.get("location", {}).get("name", ""),
                desc_html=item.get("content", ""),
                url=url,
                published=(item.get("updated_at") or "")[:10] or None,
                today=today,
                default_field=src.get("defaultField", "量化研究"),
                company_types=src.get("companyTypes"),
            )
            if cand:
                cands.append(cand)
    except Exception as exc:
        print(f"[warn] greenhouse {src['idPrefix']} failed: {exc}", file=sys.stderr)
    return cands, live


def _poll_ashby(src: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    cands: list[dict[str, Any]] = []
    live: set[str] = set()
    try:
        r = requests.get(src["api"], headers=HEADERS, timeout=HTTP_TIMEOUT)
        r.raise_for_status()
        for item in r.json().get("jobs", []):
            url = item.get("jobUrl", "")
            if url:
                live.add(canonical_url_key(url))
            if not url or canonical_url_key(url) in existing_urls:
                continue
            loc = item.get("location", "") or ""
            if item.get("isRemote"):
                loc += " Remote"
            if item.get("workplaceType"):
                loc += " " + item["workplaceType"]
            cand = build_candidate(
                job_id=slugify_id(src["idPrefix"], str(item.get("id", ""))[:12]),
                company=src["company"],
                company_alias=src.get("companyAlias"),
                raw_title=item.get("title", ""),
                loc_text=loc,
                desc_html=item.get("descriptionHtml", "") or item.get("descriptionPlain", ""),
                url=url,
                published=(item.get("publishedAt") or "")[:10] or None,
                today=today,
                default_field=src.get("defaultField", "AI 与科学计算"),
                company_types=src.get("companyTypes"),
            )
            if cand:
                cands.append(cand)
    except Exception as exc:
        print(f"[warn] ashby {src['idPrefix']} failed: {exc}", file=sys.stderr)
    return cands, live


def _poll_smartrecruiters(src: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    cands: list[dict[str, Any]] = []
    live: set[str] = set()
    try:
        r = requests.get(src["api"], headers=HEADERS, timeout=HTTP_TIMEOUT)
        r.raise_for_status()
        detail_slug = src["api"].split("/companies/")[1].split("/")[0]
        for item in r.json().get("content", []):
            pid = item.get("id")
            title = item.get("name", "")
            loc_obj = item.get("location", {})
            loc = " ".join(filter(None, [loc_obj.get("city"), loc_obj.get("country")]))
            if not INTERN_RE.search(title) or not RELEVANT_LOC_RE.search(loc):
                continue
            fallback_url = f"https://jobs.smartrecruiters.com/{detail_slug}/{pid}"
            if canonical_url_key(fallback_url) in existing_urls:
                live.add(canonical_url_key(fallback_url))
                continue
            detail_url = f"https://api.smartrecruiters.com/v1/companies/{detail_slug}/postings/{pid}"
            djson = requests.get(detail_url, headers=HEADERS, timeout=HTTP_TIMEOUT).json()
            apply_url = djson.get("postingUrl") or fallback_url
            live.add(canonical_url_key(apply_url))
            if canonical_url_key(apply_url) in existing_urls:
                continue
            sections = djson.get("jobAd", {}).get("sections", {})
            desc_html = "\n".join(
                sec.get("text", "")
                for sec in [sections.get("jobDescription", {}), sections.get("qualifications", {})]
                if isinstance(sec, dict)
            )
            cand = build_candidate(
                job_id=slugify_id(src["idPrefix"], str(pid)),
                company=src["company"],
                company_alias=src.get("companyAlias"),
                raw_title=title,
                loc_text=loc,
                desc_html=desc_html,
                url=apply_url,
                published=(item.get("releasedDate") or "")[:10] or None,
                today=today,
                default_field=src.get("defaultField", "实验与质量"),
                company_types=src.get("companyTypes"),
            )
            if cand:
                cands.append(cand)
    except Exception as exc:
        print(f"[warn] smartrecruiters {src['idPrefix']} failed: {exc}", file=sys.stderr)
    return cands, live


def _poll_apple(apple_cfg: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    cands: list[dict[str, Any]] = []
    live: set[str] = set()
    if not apple_cfg.get("enabled"):
        return cands, live
    try:
        r = requests.post(
            apple_cfg["searchApi"],
            json={"query": "Intern", "filters": {"locations": ["postLocation-SHG"]}, "page": 1, "locale": "en-us"},
            headers={**HEADERS, "Content-Type": "application/json"},
            timeout=HTTP_TIMEOUT,
        )
        if r.status_code != 200:
            return cands, live
        for item in r.json().get("res", {}).get("searchResults", [])[:20]:
            pos_id = str(item.get("positionId", "")).strip()
            raw_title = item.get("postingTitle", "")
            slug = re.sub(r"[^a-z0-9-]+", "-", raw_title.lower()).strip("-") or "intern"
            url = f"https://jobs.apple.com/en-us/details/{pos_id}/{slug}"
            live.add(canonical_url_key(url))
            if not pos_id or not INTERN_RE.search(raw_title) or canonical_url_key(url) in existing_urls:
                continue
            try:
                dr = requests.get(f"{apple_cfg['detailApi']}/{pos_id}?locale=en-us", headers=HEADERS, timeout=HTTP_TIMEOUT)
                if dr.status_code != 200:
                    continue
                detail = dr.json()
                desc_parts = [
                    detail.get("description", ""),
                    detail.get("minimumQualifications", ""),
                    detail.get("preferredQualifications", ""),
                ]
                loc_str = "Shanghai " + ("Home Office: Yes" if detail.get("homeOffice") else "")
                cand = build_candidate(
                    job_id=slugify_id("apple", pos_id.split("-")[0]),
                    company=apple_cfg.get("company", "Apple"),
                    company_alias=None,
                    raw_title=raw_title,
                    loc_text=loc_str,
                    desc_html="\n".join(desc_parts),
                    url=url,
                    published=(detail.get("postingDate") or "")[:10] or None,
                    today=today,
                    default_field="运营与项目",
                    company_types=apple_cfg.get("companyTypes"),
                )
                if cand:
                    cands.append(cand)
            except Exception:
                continue
    except Exception as exc:
        print(f"[warn] apple search skipped: {exc}", file=sys.stderr)
    return cands, live


def poll_sources(sources: dict[str, Any], today: str, existing_urls: dict[str, str]) -> tuple[list[dict[str, Any]], set[str]]:
    tasks = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for src in sources.get("workday", []):
            tasks.append(pool.submit(_poll_workday, src, today, existing_urls))
        for src in sources.get("greenhouse", []):
            tasks.append(pool.submit(_poll_greenhouse, src, today, existing_urls))
        for src in sources.get("ashby", []):
            tasks.append(pool.submit(_poll_ashby, src, today, existing_urls))
        for src in sources.get("smartrecruiters", []):
            tasks.append(pool.submit(_poll_smartrecruiters, src, today, existing_urls))
        tasks.append(pool.submit(_poll_apple, sources.get("apple", {}), today, existing_urls))

        discovered: list[dict[str, Any]] = []
        live_urls: set[str] = set()
        for fut in concurrent.futures.as_completed(tasks):
            try:
                cands, live = fut.result()
                discovered.extend(cands)
                live_urls.update(live)
            except Exception:
                continue
    return discovered, live_urls


def verify_job_http(job: dict[str, Any], live_urls: set[str]) -> tuple[str, str]:
    url_key = canonical_url_key(job["url"])
    if url_key in live_urls:
        return job["id"], "verified"

    try:
        r = requests.get(job["url"], headers=HEADERS, timeout=HTTP_TIMEOUT, allow_redirects=True)
        if r.status_code in (404, 410):
            return job["id"], "not_found"
        if r.status_code >= 400:
            return job["id"], "unverified"
        if CLOSED_TEXT_RE.search(r.text[:25000]):
            return job["id"], "closed_explicit"
        return job["id"], "verified"
    except Exception:
        return job["id"], "unverified"


def main() -> int:
    parser = argparse.ArgumentParser(description="Daily 09:00 internship catalog updater")
    parser.add_argument("--catalog", default="public/data/catalog.json")
    parser.add_argument("--log", default="public/data/update-log.json")
    parser.add_argument("--sources", default="scripts/sources.json")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--skip-discovery", action="store_true")
    parser.add_argument("--skip-verify", action="store_true")
    args = parser.parse_args()

    t0 = time.monotonic()
    now = now_shanghai()
    today = now.strftime("%Y-%m-%d")
    run_at = now.isoformat(timespec="seconds")

    catalog_path = Path(args.catalog)
    log_path = Path(args.log)
    sources_path = Path(args.sources)

    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    sources = json.loads(sources_path.read_text(encoding="utf-8"))
    log_data = json.loads(log_path.read_text(encoding="utf-8")) if log_path.exists() else {"schemaVersion": 1, "entries": []}

    jobs: list[dict[str, Any]] = catalog.get("jobs", [])
    existing_ids = {j["id"] for j in jobs}
    existing_urls = {canonical_url_key(j["url"]): j["id"] for j in jobs}

    discovered: list[dict[str, Any]] = []
    live_urls: set[str] = set()
    if not args.skip_discovery:
        discovered, live_urls = poll_sources(sources, today, existing_urls)
    print(f"[info] discovery finished in {time.monotonic() - t0:.1f}s (live={len(live_urls)}, cands={len(discovered)})", file=sys.stderr)

    t1 = time.monotonic()
    verified_count = 0
    closed_today: list[dict[str, str]] = []
    unverified_ids: list[str] = []

    if not args.skip_verify:
        active_jobs = [j for j in jobs if j.get("status") != "closed"]
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            results = dict(pool.map(lambda j: verify_job_http(j, live_urls), active_jobs))
        for j in active_jobs:
            outcome = results.get(j["id"], "unverified")
            if outcome == "verified":
                j["checkedOn"] = today
                j.pop("failStreak", None)
                verified_count += 1
            elif outcome == "closed_explicit":
                j["status"] = "closed"
                j["closedOn"] = today
                j["checkedOn"] = today
                closed_today.append({"id": j["id"], "company": j["company"], "title": j["title"]})
            elif outcome == "not_found":
                streak = int(j.get("failStreak", 0)) + 1
                j["failStreak"] = streak
                if streak >= 2:
                    j["status"] = "closed"
                    j["closedOn"] = today
                    closed_today.append({"id": j["id"], "company": j["company"], "title": j["title"]})
                else:
                    unverified_ids.append(j["id"])
            else:
                unverified_ids.append(j["id"])
    else:
        unverified_ids = list(catalog.get("unverified", []))
    print(f"[info] verify finished in {time.monotonic() - t1:.1f}s", file=sys.stderr)

    new_candidates: list[dict[str, Any]] = []
    for cand in discovered:
        ckey = canonical_url_key(cand["url"])
        if cand["id"] in existing_ids or ckey in existing_urls:
            continue
        existing_ids.add(cand["id"])
        existing_urls[ckey] = cand["id"]
        new_candidates.append(cand)

    new_candidates = maybe_translate_with_llm(new_candidates)
    jobs.extend(new_candidates)

    active_list = [j for j in jobs if j.get("status") != "closed"]
    catalog["lastRun"] = today
    catalog["lastRunAt"] = run_at
    catalog["unverified"] = sorted(set(unverified_ids))
    catalog["stats"] = {
        "total": len(jobs),
        "active": len(active_list),
        "closed": len(jobs) - len(active_list),
        "shanghai": sum(1 for j in active_list if "上海" in j.get("cities", [])),
        "remoteOrHybrid": sum(1 for j in active_list if j.get("workMode") in ("remote", "hybrid")),
        "companies": len({j.get("company") for j in active_list}),
    }
    catalog["jobs"] = jobs

    trigger = os.environ.get("GITHUB_EVENT_NAME", "manual")
    trigger_label = "scheduled" if trigger == "schedule" else "manual"
    entry = {
        "date": today,
        "runAt": run_at,
        "trigger": trigger_label,
        "totalActive": catalog["stats"]["active"],
        "addedCount": len(new_candidates),
        "closedCount": len(closed_today),
        "verifiedCount": verified_count,
        "unverifiedCount": len(catalog["unverified"]),
        "added": [{"id": j["id"], "company": j["company"], "title": j["title"]} for j in new_candidates],
        "closed": closed_today,
        "notes": (
            f"自动巡检官方招聘接口：核验 {verified_count} 岗，"
            f"新增 {len(new_candidates)} 岗，下线归档 {len(closed_today)} 岗。"
        ),
    }

    entries = [e for e in log_data.get("entries", []) if e.get("date") != today]
    entries.insert(0, entry)
    log_data["entries"] = entries[:60]

    summary = {
        "dryRun": args.dry_run,
        "today": today,
        "elapsedSec": round(time.monotonic() - t0, 2),
        "stats": catalog["stats"],
        "added": len(new_candidates),
        "closed": len(closed_today),
        "verified": verified_count,
        "unverified": len(catalog["unverified"]),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))

    if not args.dry_run:
        catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        log_path.write_text(json.dumps(log_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
