#!/usr/bin/env python3
"""Engine A (Slow-Loop): Hidden champion discovery, blacklist gate, and single-shot due-diligence cache."""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests

MISSING = "公开信息缺失，待面试核实"
VALID_SOURCES = {
    "单一来源采购",
    "上海外资研发中心",
    "光博会/SEMICON展商",
    "标杆同梯队关联厂",
    "现有库名企",
}
VALID_TRACKS = ("光学/光电子", "物理仿真", "应用数学")
SHANGHAI_TZ = dt.timezone(dt.timedelta(hours=8))


def is_https_url(url: Any) -> bool:
    if not isinstance(url, str):
        return False
    try:
        u = urlparse(url.strip())
        return u.protocol == "https:" if hasattr(u, "protocol") else (u.scheme == "https" and bool(u.netloc))
    except Exception:
        return False


def matches_blacklist(name: str, alias: str | None, blacklist: list[str]) -> bool:
    hay = f"{name} {alias or ''}".lower()
    for kw in blacklist:
        if kw.lower() in hay:
            return True
    return False


def _clamp_score(val: Any, default: int | None) -> int | None:
    if val is None:
        return default
    try:
        num = int(val)
        return max(1, min(5, num))
    except (TypeError, ValueError):
        return default


def sanitize_card(name: str, raw: dict[str, Any], blacklist: list[str], today: str) -> dict[str, Any]:
    alias = (raw.get("alias") or "").strip() or None
    blacklisted = bool(raw.get("isBlacklisted")) or matches_blacklist(name, alias, blacklist)
    hidden = False if blacklisted else bool(raw.get("isHiddenChampion", not blacklisted))

    source_kind = raw.get("miningSource")
    if source_kind not in VALID_SOURCES:
        source_kind = "标杆同梯队关联厂" if hidden else "现有库名企"

    tracks = [t for t in (raw.get("tracks") or []) if t in VALID_TRACKS]
    if not tracks:
        tracks = ["物理仿真"]

    park = str(raw.get("shanghaiPark") or "").strip() or MISSING
    rd_nature = str(raw.get("rdNature") or "").strip() or MISSING

    raw_scores = raw.get("scores") or {}
    wlb = _clamp_score(raw_scores.get("wlb"), None)
    wlb_note = str(raw.get("wlbNote") or "").strip() or (MISSING if wlb is None else "来自公开披露评价")

    sources: list[dict[str, str]] = []
    for s in raw.get("sources") or []:
        if isinstance(s, dict) and is_https_url(s.get("url")) and str(s.get("label") or "").strip():
            sources.append({"label": str(s["label"]).strip()[:80], "url": str(s["url"]).strip()[:1000]})

    summary = str(raw.get("summary") or "").strip()
    if not summary:
        summary = f"{name}暂无公开研发团队详述，{MISSING}。"

    card: dict[str, Any] = {
        "name": name,
        "isHiddenChampion": hidden,
        "isBlacklisted": blacklisted,
        "miningSource": source_kind,
        "tracks": tracks,
        "shanghaiPark": park,
        "rdNature": rd_nature,
        "scores": {
            "strength": _clamp_score(raw_scores.get("strength"), 3) or 3,
            "wlb": wlb,
            "obscurity": _clamp_score(raw_scores.get("obscurity"), 1 if blacklisted else 4) or 4,
        },
        "wlbNote": wlb_note,
        "summary": summary[:400],
        "sources": sources,
        "verifiedAt": str(raw.get("verifiedAt") or today),
    }
    if alias:
        card["alias"] = alias[:120]
    return card


def verify_new_candidate_single_shot(
    cand: dict[str, Any],
    blacklist: list[str],
    today: str,
) -> dict[str, Any]:
    """Verify a first-seen company once; never fabricate unverified fields."""
    name = str(cand["name"]).strip()
    alias = cand.get("alias")
    if matches_blacklist(name, alias, blacklist):
        return sanitize_card(
            name,
            {
                **cand,
                "isBlacklisted": True,
                "isHiddenChampion": False,
                "miningSource": "现有库名企",
                "scores": {"strength": 4, "wlb": None, "obscurity": 1},
                "summary": "命中反内卷折叠名单（大厂或外包机构），默认仅在关闭“冷门神仙厂”过滤时展示。",
            },
            blacklist,
            today,
        )

    evidence_text = ""
    src_url = cand.get("url")
    if is_https_url(src_url):
        try:
            r = requests.get(
                src_url,
                headers={"User-Agent": "Mozilla/5.0"},
                timeout=(5, 8),
            )
            if r.status_code == 200:
                clean = re.sub(r"<[^>]+>", " ", r.text[:20000])
                evidence_text = re.sub(r"\s+", " ", clean)[:3500]
                if not cand.get("sources"):
                    cand["sources"] = [{"label": "公开官网链接", "url": src_url}]
        except Exception:
            pass

    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if api_key and evidence_text:
        base_url = os.environ.get("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        model = os.environ.get("LLM_MODEL", "gpt-4o-mini")
        try:
            resp = requests.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": model,
                    "temperature": 0.0,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {
                            "role": "system",
                            "content": (
                                "Extract ONLY verified facts from the snippet for this company. "
                                f"For any detail NOT explicitly stated (shanghaiPark, rdNature, wlb), output literally '{MISSING}' (or null for wlb). "
                                "Never guess addresses or WLB scores. Return JSON: "
                                "{\"shanghaiPark\":\"...\",\"rdNature\":\"真研发/应用工程|研发与业务并重|纯销售/职能|公开信息缺失，待面试核实\","
                                "\"wlb\":null,\"summary\":\"...\"}."
                            ),
                        },
                        {"role": "user", "content": f"Company: {name}\nSnippet:\n{evidence_text}"},
                    ],
                },
                timeout=25,
            )
            resp.raise_for_status()
            parsed = json.loads(resp.json()["choices"][0]["message"]["content"])
            cand.setdefault("shanghaiPark", parsed.get("shanghaiPark") or MISSING)
            cand.setdefault("rdNature", parsed.get("rdNature") or MISSING)
            if parsed.get("summary"):
                cand.setdefault("summary", parsed["summary"])
        except Exception as exc:
            print(f"[warn] LLM due-diligence fallback for {name}: {exc}", file=sys.stderr)

    return sanitize_card(name, cand, blacklist, today)


def main() -> int:
    parser = argparse.ArgumentParser(description="Engine A: hidden champion discovery & due-diligence cache")
    parser.add_argument("--companies", default="public/data/companies.json")
    parser.add_argument("--sources", default="scripts/sources.json")
    parser.add_argument("--candidates", default="")
    parser.add_argument("--force-company", default="")
    parser.add_argument("--sync-existing", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    today = dt.datetime.now(SHANGHAI_TZ).strftime("%Y-%m-%d")
    comp_path = Path(args.companies)
    data = json.loads(comp_path.read_text(encoding="utf-8"))
    blacklist: list[str] = data.get("blacklist", [])
    companies: dict[str, dict[str, Any]] = data.get("companies", {})

    newly_verified: list[str] = []
    skipped_cached: list[str] = []

    candidates: list[dict[str, Any]] = []
    if args.candidates:
        cand_path = Path(args.candidates)
        raw_cands = json.loads(cand_path.read_text(encoding="utf-8"))
        if isinstance(raw_cands, list):
            candidates.extend(raw_cands)

    if args.sync_existing and Path(args.sources).exists():
        sources = json.loads(Path(args.sources).read_text(encoding="utf-8"))
        for bucket in ("workday", "greenhouse", "ashby", "smartrecruiters", "lever"):
            for src in sources.get(bucket, []):
                candidates.append(
                    {
                        "name": src["company"],
                        "alias": src.get("companyAlias"),
                        "miningSource": "标杆同梯队关联厂",
                        "tracks": ["光学/光电子", "物理仿真"] if "光学" in src.get("defaultField", "") or "芯片" in src.get("defaultField", "") else ["应用数学"],
                        "sources": src.get("companyTypes", [{}])[0].get("sources", []) if src.get("companyTypes") else [],
                    }
                )

    for cand in candidates:
        name = str(cand.get("name") or "").strip()
        if not name:
            continue
        if name in companies and args.force_company != name:
            skipped_cached.append(name)
            continue
        card = verify_new_candidate_single_shot(cand, blacklist, today)
        companies[name] = card
        newly_verified.append(name)

    # Re-sanitize existing entries deterministically without any network calls
    for cname in list(companies.keys()):
        companies[cname] = sanitize_card(cname, companies[cname], blacklist, today)

    data["updatedAt"] = today
    data["missingPlaceholder"] = MISSING
    data["companies"] = companies

    if not args.dry_run:
        comp_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    summary = {
        "dryRun": args.dry_run,
        "totalCompanies": len(companies),
        "hiddenChampions": sum(1 for c in companies.values() if c.get("isHiddenChampion") and not c.get("isBlacklisted")),
        "blacklisted": sum(1 for c in companies.values() if c.get("isBlacklisted")),
        "newlyVerified": newly_verified,
        "skippedCachedCount": len(skipped_cached),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
