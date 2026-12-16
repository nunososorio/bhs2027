#!/usr/bin/env python3
"""
Fetches all articles from a Nucleic Acids Research (NAR) Web Server Issue
(default: Volume 54, Issue W1 — July 2026) via Europe PMC REST API
(with Crossref API fallback), extracts clean web server names, paper DOIs,
and live web server URLs from abstracts, and updates:
  1. docs/nar-webservers.json
  2. .github/ISSUE_TEMPLATE/webserver-registration.yml (dropdown options)

Usage:
  python3 scripts/fetch_nar_webservers.py
  python3 scripts/fetch_nar_webservers.py --volume 54 --issue W1
  python3 scripts/fetch_nar_webservers.py --volume 53 --issue W1
"""

import argparse
import datetime as dt
import html
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "docs" / "nar-webservers.json"
OUT_TEMPLATE = ROOT / ".github" / "ISSUE_TEMPLATE" / "webserver-registration.yml"

USER_AGENT = "BHS2027-CoursePortal/1.0 (https://nunososorio.github.io/bhs2027/)"

SKIP_TITLE_PATTERNS = [
    r"\bweb server issue\b",
    r"\beditorial\b",
    r"\bcorrection\b",
    r"\bcorrigendum\b",
    r"\berratum\b",
    r"\bretraction\b",
    r"\bexpression of concern\b",
    r"\bpreface\b",
]

SKIP_URL_DOMAINS = (
    "doi.org",
    "dx.doi.org",
    "academic.oup.com",
    "orcid.org",
    "creativecommons.org",
    "pubmed.ncbi.nlm.nih.gov",
    "europepmc.org",
    "ncbi.nlm.nih.gov/pmc",
    "pmc.ncbi.nlm.nih.gov",
    "crossref.org",
)


def http_get_json(url: str, timeout: int = 25) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def clean_text(text: str) -> str:
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def is_non_server_article(title: str, pub_types: list) -> bool:
    tl = title.lower()
    if any(re.search(p, tl) for p in SKIP_TITLE_PATTERNS):
        return True
    pt_joined = " ".join(str(x).lower() for x in (pub_types or []))
    if any(bad in pt_joined for bad in ("editorial", "erratum", "retraction", "published erratum")):
        return True
    return False


def extract_short_name(title: str) -> str:
    t = clean_text(title).rstrip(".")
    # Split on colon or em/en-dash used in almost all NAR Web Server titles
    parts = re.split(r":\s+|\s+[—–-]\s+", t, maxsplit=1)
    candidate = parts[0].strip()
    # If the left side is reasonably short (tool name), use it; otherwise trim cleanly
    if 1 <= len(candidate) <= 64:
        return candidate
    return (t[:61] + "...") if len(t) > 64 else t


def extract_live_server_url(abstract_raw: str) -> str:
    if not abstract_raw:
        return ""
    # Replace tags with spaces so URLs inside/next to XML tags stay separated
    text = html.unescape(re.sub(r"<[^>]+>", " ", abstract_raw))
    raw_urls = re.findall(r"https?://[^\s<>\"'\]\)]+", text, flags=re.I)

    primary = []
    secondary = []  # e.g., GitHub repos if no dedicated web server domain appears
    for u in raw_urls:
        u = u.rstrip(".,;:)]}'\"")
        if len(u) < 10:
            continue
        parsed = urllib.parse.urlparse(u)
        host = (parsed.netloc or "").lower()
        if not host or any(bad in host for bad in SKIP_URL_DOMAINS):
            continue
        if host in ("github.com", "www.github.com", "gitlab.com", "zenodo.org", "figshare.com"):
            secondary.append(u)
        else:
            primary.append(u)

    if primary:
        return primary[0]
    if secondary:
        return secondary[0]
    return ""


def fetch_europepmc(volume: str, issue: str) -> list:
    queries = [
        f'ISSN:1362-4962 AND VOLUME:{volume} AND ISSUE:{issue}',
        f'ISSN:0305-1048 AND VOLUME:{volume} AND ISSUE:{issue}',
        f'JOURNAL:"Nucleic Acids Res" AND VOLUME:{volume} AND ISSUE:{issue}',
    ]
    for q in queries:
        results = []
        cursor = "*"
        seen_cursors = set()
        while cursor and cursor not in seen_cursors:
            seen_cursors.add(cursor)
            params = urllib.parse.urlencode({
                "query": q,
                "resultType": "core",
                "pageSize": 250,
                "cursorMark": cursor,
                "format": "json",
            })
            url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/search?{params}"
            try:
                payload = http_get_json(url)
            except Exception as exc:
                print(f"[WARN] Europe PMC query failed ({q}): {exc}", file=sys.stderr)
                break
            batch = payload.get("resultList", {}).get("result", [])
            if not batch:
                break
            results.extend(batch)
            next_c = payload.get("nextCursorMark")
            if not next_c or next_c == cursor or len(batch) < 250:
                break
            cursor = next_c
        if results:
            print(f"[OK] Europe PMC returned {len(results)} raw records for query: {q}")
            return results
    return []


def fetch_crossref(volume: str, issue: str) -> list:
    # Fallback via Crossref journal works endpoint
    url = (
        "https://api.crossref.org/journals/1362-4962/works?"
        + urllib.parse.urlencode({
            "filter": f"type:journal-article",
            "query.bibliographic": f"Nucleic Acids Research {volume} {issue}",
            "rows": 250,
        })
    )
    try:
        payload = http_get_json(url)
        items = payload.get("message", {}).get("items", [])
        filtered = [
            it for it in items
            if str(it.get("volume", "")).strip() == str(volume)
            and str(it.get("issue", "")).strip().upper() == str(issue).upper()
        ]
        print(f"[OK] Crossref returned {len(filtered)} records for Vol. {volume} Issue {issue}")
        return filtered
    except Exception as exc:
        print(f"[WARN] Crossref fallback failed: {exc}", file=sys.stderr)
        return []


def parse_europepmc_records(records: list) -> list:
    servers = []
    seen_names = {}
    for r in records:
        title = clean_text(r.get("title", ""))
        if not title:
            continue
        pub_types = (r.get("pubTypeList") or {}).get("pubType", [])
        if is_non_server_article(title, pub_types):
            continue
        doi = (r.get("doi") or "").strip()
        pmid = str(r.get("pmid") or "").strip()
        paper_url = f"https://doi.org/{doi}" if doi else (
            f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else ""
        )
        name = extract_short_name(title)
        server_url = extract_live_server_url(r.get("abstractText", ""))
        pages = (r.get("pageInfo") or "").strip()

        # Disambiguate rare identical short names
        key = name.lower()
        if key in seen_names:
            seen_names[key] += 1
            name = f"{name} ({pages or seen_names[key]})"
        else:
            seen_names[key] = 1

        servers.append({
            "name": name,
            "title": title,
            "paper_url": paper_url,
            "server_url": server_url,
            "doi": doi,
            "pmid": pmid,
            "pages": pages,
        })
    servers.sort(key=lambda s: s["name"].lower())
    return servers


def parse_crossref_records(records: list) -> list:
    servers = []
    seen_names = {}
    for r in records:
        titles = r.get("title") or []
        title = clean_text(titles[0] if titles else "")
        if not title or is_non_server_article(title, []):
            continue
        doi = (r.get("DOI") or "").strip()
        paper_url = f"https://doi.org/{doi}" if doi else (r.get("URL") or "")
        name = extract_short_name(title)
        server_url = extract_live_server_url(r.get("abstract", ""))
        pages = (r.get("page") or "").strip()

        key = name.lower()
        if key in seen_names:
            seen_names[key] += 1
            name = f"{name} ({pages or seen_names[key]})"
        else:
            seen_names[key] = 1

        servers.append({
            "name": name,
            "title": title,
            "paper_url": paper_url,
            "server_url": server_url,
            "doi": doi,
            "pmid": "",
            "pages": pages,
        })
    servers.sort(key=lambda s: s["name"].lower())
    return servers


def write_issue_template(servers: list, volume: str, issue: str, year: int, issue_url: str) -> None:
    options_lines = "\n".join(
        f"        - {json.dumps(s['name'], ensure_ascii=False)}"
        for s in servers
    )
    options_lines += '\n        - "Other (specify in Notes below)"'

    yml = f"""name: Register Web Server Project Team
description: Claim a published NAR Vol. {volume} Issue {issue} ({year}) Web Server paper for your BHS 2027 group (4–5 members).
title: "[WS Claim] <Web Server Name> — <Team Name>"
labels: ["webserver-claim"]
body:
  - type: markdown
    attributes:
      value: |
        ### BHS 2027 — Web Server Project Registration
        1. Best workflow: select your paper on the **[BHS 2027 Web Server Picker](https://nunososorio.github.io/bhs2027/webserver-project.html)** first so availability is checked and the **Web Server Name**, **NAR Paper URL**, and **Live Server URL** are prefilled automatically.
        2. Official issue: **[NAR Vol. {volume}, Issue {issue} ({year})]({issue_url})** ({len(servers)} web servers listed).
        3. **Privacy note:** Because this is a public repository, list team members using **First Name + Last Initial** or **@github-handle** (no student ID numbers or personal emails).

  - type: dropdown
    id: server_name
    attributes:
      label: Web Server Name
      description: Choose a published web server from NAR Vol. {volume}, Issue {issue} ({year}). Prefilled automatically when launched from the BHS 2027 portal.
      options:
{options_lines}
    validations:
      required: true

  - type: input
    id: nar_url
    attributes:
      label: NAR Paper URL or DOI
      description: Auto-prefilled from the BHS 2027 portal (or auto-resolved from the official list if left blank).
      placeholder: https://doi.org/10.1093/nar/...
    validations:
      required: false

  - type: input
    id: server_url
    attributes:
      label: Live Web Server URL
      description: Auto-prefilled from the paper abstract when available. Please verify it opens in your browser before claiming.
      placeholder: https://...
    validations:
      required: false

  - type: input
    id: team_name
    attributes:
      label: Team Name
      description: Give your group a short, memorable name.
      placeholder: e.g., Team Alpha / SeqExplorers
    validations:
      required: true

  - type: dropdown
    id: track
    attributes:
      label: Degree Track
      options:
        - Master (MSc)
        - PhD
        - Mixed (Master + PhD)
    validations:
      required: true

  - type: textarea
    id: members
    attributes:
      label: Team Members (4–5 members)
      description: List one member per line using First Name + Last Initial (or @github-handle).
      placeholder: |
        Ana M. (@anam)
        João S.
        Maria R.
        Tiago F.
    validations:
      required: true

  - type: textarea
    id: novel_data
    attributes:
      label: Planned Novel Dataset (Not from the Tutorial)
      description: Briefly describe which public database (NCBI, UniProt, TCGA, etc.) or own dataset you plan to test.
      placeholder: e.g., BRCA1 variants retrieved from ClinVar / UniProt
    validations:
      required: false
"""
    OUT_TEMPLATE.parent.mkdir(parents=True, exist_ok=True)
    OUT_TEMPLATE.write_text(yml, encoding="utf-8")
    print(f"[OK] Updated {OUT_TEMPLATE.relative_to(ROOT)} with {len(servers)} dropdown options.")


def main():
    parser = argparse.ArgumentParser(description="Fetch NAR Web Server Issue articles into docs/nar-webservers.json")
    parser.add_argument("--volume", default="54", help="NAR volume number (default: 54 for July 2026)")
    parser.add_argument("--issue", default="W1", help="NAR issue code (default: W1)")
    parser.add_argument("--year", type=int, default=2026, help="Publication year of the NAR issue (default: 2026)")
    args = parser.parse_args()

    issue_url = f"https://academic.oup.com/nar/issue/{args.volume}/{args.issue}"

    raw = fetch_europepmc(args.volume, args.issue)
    if raw:
        servers = parse_europepmc_records(raw)
        source = "Europe PMC REST API"
    else:
        print("[INFO] Falling back to Crossref API...")
        raw_cr = fetch_crossref(args.volume, args.issue)
        servers = parse_crossref_records(raw_cr)
        source = "Crossref REST API"

    if not servers:
        print(
            f"[ERROR] No articles found for NAR Vol. {args.volume} Issue {args.issue}. "
            "Check connectivity or try --volume 53 --issue W1.",
            file=sys.stderr,
        )
        sys.exit(1)

    with_live_url = sum(1 for s in servers if s["server_url"])
    payload = {
        "journal": "Nucleic Acids Research",
        "volume": str(args.volume),
        "issue": str(args.issue),
        "year": args.year,
        "label": f"Nucleic Acids Research · Vol. {args.volume}, Issue {args.issue} (July {args.year})",
        "issue_url": issue_url,
        "source": source,
        "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(servers),
        "servers": servers,
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[OK] Saved {OUT_JSON.relative_to(ROOT)} ({len(servers)} web servers, {with_live_url} with extracted live URLs).")

    write_issue_template(servers, str(args.volume), str(args.issue), args.year, issue_url)


if __name__ == "__main__":
    main()
