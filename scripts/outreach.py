#!/usr/bin/env python3
"""USST Physics & Math track tagger, LinkedIn search builder, and no-fluff outreach generator."""

from __future__ import annotations

import json
import os
import re
from typing import Any

import requests

USST_TRACKS = ("光学/光电子", "物理仿真", "应用数学")

OPTICS_RE = re.compile(
    r"optic|photonics|laser|lithography|euv|duv|microscop|spectr|metrology|"
    r"coating|lens|illumination|imaging|optical|sensor|lidar|光学|光电子|激光|"
    r"光刻|显微|光谱|镀膜|透镜|成像|量测|光路|雷达",
    re.I,
)
SIM_RE = re.compile(
    r"simulat|finite element|\bfem\b|\bcfd\b|\bcae\b|\btcad\b|multiphysics|"
    r"condensed|solid state|semiconductor|vlsi|plasma|deposition|etch|mems|"
    r"wafer|process|thermal|electromagnet|physics|仿真|有限元|物理|凝聚态|"
    r"半导|晶圆|工艺|薄膜|电磁|热力学|声学|力学",
    re.I,
)
MATH_RE = re.compile(
    r"\bmath(?:s|ematics)?\b|algorithm|optim|solver|linear algebra|numerical|"
    r"pde|stochastic|monte carlo|quant|quantitative|machine learning|"
    r"deep learning|data science|statist|probability|modeling|数学|算法|"
    r"优化|求解器|数值|偏微分|统计|量化|建模|机器学习|深度学习",
    re.I,
)

BANNED_ZH = ("久仰大名", "非常荣幸", "贵司", "诚惶诚恐", "冒昧打扰")
BANNED_EN_RE = re.compile(
    r"\b(?:i hope this (?:message|email) finds you well|passionate|esteemed|prestigious|synergy)\b",
    re.I,
)


def infer_usst_tracks(
    title: str,
    desc: str = "",
    field: str = "",
    company_tracks: list[str] | None = None,
) -> list[str]:
    blob = f"{title}\n{desc[:2200]}"
    found: list[str] = []
    if OPTICS_RE.search(blob):
        found.append("光学/光电子")
    if SIM_RE.search(blob):
        found.append("物理仿真")
    if MATH_RE.search(blob):
        found.append("应用数学")

    if not found and company_tracks:
        for t in company_tracks:
            if t in USST_TRACKS and t not in found:
                found.append(t)

    if not found:
        if "量化" in field or "数据" in field or "AI" in field:
            found.append("应用数学")
        elif "光学" in field:
            found.append("光学/光电子")
        else:
            found.append("物理仿真")
    return found[:3]


def _pick_en_company(company: str, alias: str | None) -> str:
    if alias and re.search(r"[A-Za-z]", alias):
        return alias.split("/")[0].strip()
    if re.search(r"[A-Za-z]", company):
        return company.strip()
    return company.strip()


def build_linkedin_query(
    company: str,
    company_alias: str | None,
    title: str,
    tracks: list[str],
) -> str:
    co = _pick_en_company(company, company_alias)
    terms: list[str] = []
    if "光学/光电子" in tracks:
        terms.extend(["Optical", "Laser", "Metrology", "Application"])
    if "物理仿真" in tracks:
        terms.extend(["Simulation", "Physics", "CAE", "Process"])
    if "应用数学" in tracks:
        terms.extend(["Algorithm", "Quant", "Research", "Modeling"])
    if not terms:
        terms = ["Engineering", "Research", "R&D"]
    uniq_terms = list(dict.fromkeys(terms))[:4]
    domain_clause = " OR ".join(f'"{t}"' for t in uniq_terms)
    return f'"{co}" ({domain_clause}) ("Manager" OR "Director" OR "Lead") Shanghai'


def _skill_pitch_zh(tracks: list[str], skills: list[str]) -> str:
    if "光学/光电子" in tracks:
        return "Zemax光路建模与Python成像处理"
    if "物理仿真" in tracks:
        return "多物理场有限元仿真(COMSOL)与C++/Python"
    if "应用数学" in tracks:
        return "数值优化、统计建模与Python/C++"
    if skills:
        return "、".join(skills[:2])
    return "数理建模与Python/C++科研代码"


def _skill_pitch_en(tracks: list[str]) -> str:
    if "光学/光电子" in tracks:
        return "optical modeling (Zemax), metrology experiment, and Python"
    if "物理仿真" in tracks:
        return "multiphysics FEM/PDE numerical simulation (COMSOL) and C++/Python"
    if "应用数学" in tracks:
        return "numerical optimization, statistical modeling, and C++/Python"
    return "physics modeling and scientific C++/Python development"


def _clean_zh(text: str) -> str:
    out = re.sub(r"\s+", " ", text).strip()
    for bad in BANNED_ZH:
        out = out.replace(bad, "")
    if len(out) > 150:
        out = out[:149].rstrip("，,、；; ") + "。"
    return out


def _clean_en(text: str) -> str:
    out = re.sub(r"\s+", " ", text).strip()
    out = BANNED_EN_RE.sub("", out)
    out = re.sub(r"\s{2,}", " ", out).strip()
    words = out.split()
    if len(words) > 100:
        out = " ".join(words[:99]).rstrip(",;:") + "."
    return out


def _template_outreach(job: dict[str, Any], card: dict[str, Any] | None) -> dict[str, str]:
    co = job.get("company", "")
    alias = job.get("companyAlias") or (card.get("alias") if card else None)
    en_co = _pick_en_company(co, alias)
    title = job.get("title") or job.get("original") or "研发岗"
    orig = job.get("original") or title
    cities = job.get("cities") or ["上海"]
    loc_city = "上海" if "上海" in cities else ("远程" if "远程" in cities else cities[0])
    en_city = "Shanghai" if loc_city == "上海" else ("China" if loc_city != "远程" else "remote")
    tracks = job.get("tracks") or infer_usst_tracks(title, job.get("summary", ""), job.get("field", ""))
    pitch_zh = _skill_pitch_zh(tracks, job.get("skills") or [])
    pitch_en = _skill_pitch_en(tracks)
    is_crack = job.get("opportunityType") == "crackable"

    short_title = title[:18].rstrip(" (-_（—")
    short_orig = orig[:44].rstrip(" (-_")

    if is_crack:
        zh = (
            f"您好！我是上理工物理与数学研一学生，看到{co}{loc_city}团队在招「{short_title}」。"
            f"我研究方向匹配，掌握{pitch_zh}。"
            f"想咨询团队能否接纳3-6个月科研实习生协助实验或仿真项目，可近期到岗，愿发简历沟通。"
        )
        en = (
            f"Hi, I noticed your {en_city} team at {en_co} is hiring for {short_orig}. "
            f"I'm a Master's student in Physics & Mathematics at USST (Shanghai) working with {pitch_en}. "
            f"While full-time roles require graduates, could your team use a hands-on research/engineering intern for 3-6 months on modeling, data analysis, or lab work? Happy to share my CV."
        )
    else:
        zh = (
            f"您好！我是上理工物理与数学研一学生，应聘{co}{loc_city}「{short_title}」实习。"
            f"研究课题涉及{pitch_zh}，已有可复现科研代码，可长期线下到岗，特自荐附简历请查收。"
        )
        en = (
            f"Hi, I'm a graduate student in Physics & Mathematics at USST in Shanghai applying for {short_orig} at {en_co}. "
            f"My research covers {pitch_en}, and I can join {en_city} onsite for 4-6 months. Would appreciate a quick chat or referral to the team lead."
        )

    return {
        "zh": _clean_zh(zh),
        "en": _clean_en(en),
        "linkedinQuery": build_linkedin_query(co, alias, orig, tracks),
    }


def generate_outreach(
    job: dict[str, Any],
    company_card: dict[str, Any] | None = None,
    *,
    use_llm: bool = False,
) -> dict[str, str]:
    base = _template_outreach(job, company_card)
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if not use_llm or not api_key:
        return base

    base_url = os.environ.get("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
    try:
        prompt_payload = {
            "company": job.get("company"),
            "companyAlias": job.get("companyAlias"),
            "role": job.get("original") or job.get("title"),
            "isCrackableFullTime": job.get("opportunityType") == "crackable",
            "tracks": job.get("tracks") or [],
            "skills": job.get("skills") or [],
            "quote": (job.get("quote") or "")[:240],
        }
        resp = requests.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "temperature": 0.3,
                "response_format": {"type": "json_object"},
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Write a direct, zero-fluff cold DM for a Shanghai Master's student at USST (Physics & Mathematics) "
                            "to a hiring manager. Rules: 1) zh <= 145 Chinese chars, en <= 95 words. "
                            "2) NO flattery phrases ('久仰大名', '贵司', '非常荣幸', 'I hope this message finds you well', 'passionate'). "
                            "3) If isCrackableFullTime=true, acknowledge the junior full-time role and concisely ask for a 3-6 month intern slot. "
                            "Return JSON: {\"zh\":\"...\",\"en\":\"...\"}."
                        ),
                    },
                    {"role": "user", "content": json.dumps(prompt_payload, ensure_ascii=False)},
                ],
            },
            timeout=25,
        )
        resp.raise_for_status()
        parsed = json.loads(resp.json()["choices"][0]["message"]["content"])
        zh = _clean_zh(str(parsed.get("zh", "")))
        en = _clean_en(str(parsed.get("en", "")))
        if len(zh) >= 30 and len(en.split()) >= 20:
            return {"zh": zh, "en": en, "linkedinQuery": base["linkedinQuery"]}
    except Exception:
        pass
    return base
