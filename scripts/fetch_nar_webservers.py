#!/usr/bin/env python3
"""
Fetches ALL articles from a Nucleic Acids Research (NAR) Web Server Issue
(default: Volume 54, Issue W1 — July 2026) by merging:
  1. NCBI PubMed E-utilities (esearch + efetch XML)
  2. Europe PMC REST API (both print & electronic ISSNs, full cursor pagination)
  3. Crossref REST API (fallback / supplement)

Extracts clean web server names, full titles, paper DOIs, pages, and live web
server URLs from abstracts, then generates:
  - docs/nar-webservers.json
  - .github/ISSUE_TEMPLATE/webserver-registration.yml (simple dropdown + participants)

Usage:
  python3 scripts/fetch_nar_webservers.py
  python3 scripts/fetch_nar_webservers.py --volume 54 --issue W1 --year 2026
"""

import argparse
import datetime as dt
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "docs" / "nar-webservers.json"
OUT_TEMPLATE = ROOT / ".github" / "ISSUE_TEMPLATE" / "webserver-registration.yml"

USER_AGENT = "BHS2027-CoursePortal/2.0 (https://nunososorio.github.io/bhs2027/)"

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


def http_get_bytes(url: str, accept: str = "*/*", timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": accept})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def http_get_json(url: str, timeout: int = 30) -> dict:
    return json.loads(http_get_bytes(url, accept="application/json", timeout=timeout).decode("utf-8"))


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
    parts = re.split(r":\s+|\s+[—–-]\s+", t, maxsplit=1)
    candidate = parts[0].strip()
    if 1 <= len(candidate) <= 64:
        return candidate
    return (t[:61] + "...") if len(t) > 64 else t


def extract_live_server_url(abstract_raw: str) -> str:
    if not abstract_raw:
        return ""
    text = html.unescape(re.sub(r"<[^>]+>", " ", abstract_raw))
    raw_urls = re.findall(r"https?://[^\s<>\"'\]\)]+", text, flags=re.I)

    primary, secondary = [], []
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


def fetch_pubmed(volume: str, issue: str) -> list:
    """Fetch complete article list + abstracts via NCBI PubMed E-utilities."""
    term = f'"Nucleic Acids Res"[ta] AND {volume}[vi] AND {issue}[ip]'
    search_url = (
        "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?"
        + urllib.parse.urlencode({"db": "pubmed", "term": term, "retmax": 500, "retmode": "json"})
    )
    try:
        res = http_get_json(search_url)
        pmids = res.get("esearchresult", {}).get("idlist", [])
        print(f"[OK] PubMed esearch found {len(pmids)} PMIDs for NAR Vol. {volume} Issue {issue}")
    except Exception as exc:
        print(f"[WARN] PubMed esearch failed: {exc}", file=sys.stderr)
        return []

    records = []
    # Fetch in chunks of 100 PMIDs
    for i in range(0, len(pmids), 100):
        chunk = pmids[i:i + 100]
        fetch_url = (
            "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?"
            + urllib.parse.urlencode({"db": "pubmed", "id": ",".join(chunk), "retmode": "xml"})
        )
        try:
            xml_bytes = http_get_bytes(fetch_url, accept="application/xml")
            root = ET.fromstring(xml_bytes)
        except Exception as exc:
            print(f"[WARN] PubMed efetch chunk {i} failed: {exc}", file=sys.stderr)
            continue

        for art in root.findall(".//PubmedArticle"):
            pmid = (art.findtext(".//MedlineCitation/PMID") or "").strip()
            title_el = art.find(".//Article/ArticleTitle")
            title = clean_text("".join(title_el.itertext())) if title_el is not None else ""
            if not title:
                continue
            pub_types = [pt.text or "" for pt in art.findall(".//PublicationTypeList/PublicationType")]
            if is_non_server_article(title, pub_types):
                continue

            doi = ""
            for aid in art.findall(".//PubmedData/ArticleIdList/ArticleId"):
                if aid.attrib.get("IdType") == "doi" and aid.text:
                    doi = aid.text.strip()
                    break
            if not doi:
                for eloc in art.findall(".//Article/ELocationID"):
                    if eloc.attrib.get("EIdType") == "doi" and eloc.text:
                        doi = eloc.text.strip()
                        break

            abs_parts = ["".join(ab.itertext()) for ab in art.findall(".//Article/Abstract/AbstractText")]
            abstract_text = " ".join(abs_parts)
            pages = (art.findtext(".//Article/Pagination/MedlinePgn") or "").strip()

            records.append({
                "title": title,
                "doi": doi,
                "pmid": pmid,
                "pages": pages,
                "abstract": abstract_text,
            })
        if i + 100 < len(pmids):
            time.sleep(0.35)
    return records


def fetch_europepmc(volume: str, issue: str) -> list:
    """Fetch complete article list + abstracts via Europe PMC REST API with full cursor pagination."""
    q = f'(ISSN:1362-4962 OR ISSN:0305-1048) AND VOLUME:{volume} AND ISSUE:{issue}'
    records = []
    cursor = "*"
    seen = set()
    while cursor and cursor not in seen:
        seen.add(cursor)
        params = urllib.parse.urlencode({
            "query": q,
            "resultType": "core",
            "pageSize": 100,
            "cursorMark": cursor,
            "format": "json",
        })
        url = f"https://www.ebi.ac.uk/europepmc/webservices/rest/search?{params}"
        try:
            payload = http_get_json(url)
        except Exception as exc:
            print(f"[WARN] Europe PMC page failed: {exc}", file=sys.stderr)
            break
        batch = payload.get("resultList", {}).get("result", [])
        if not batch:
            break
        for r in batch:
            title = clean_text(r.get("title", ""))
            pub_types = (r.get("pubTypeList") or {}).get("pubType", [])
            if not title or is_non_server_article(title, pub_types):
                continue
            records.append({
                "title": title,
                "doi": (r.get("doi") or "").strip(),
                "pmid": str(r.get("pmid") or "").strip(),
                "pages": (r.get("pageInfo") or "").strip(),
                "abstract": r.get("abstractText") or "",
            })
        next_c = payload.get("nextCursorMark")
        if not next_c or next_c == cursor:
            break
        cursor = next_c
    print(f"[OK] Europe PMC fetched {len(records)} articles for NAR Vol. {volume} Issue {issue}")
    return records


def fetch_crossref(volume: str, issue: str, year: int) -> list:
    """Supplement with Crossref works for NAR electronic ISSN in the target year."""
    records = []
    cursor = "*"
    seen = set()
    for _ in range(8):
        if not cursor or cursor in seen:
            break
        seen.add(cursor)
        params = urllib.parse.urlencode({
            "filter": f"issn:1362-4962,from-pub-date:{year}-05-01,until-pub-date:{year}-09-01,type:journal-article",
            "rows": 200,
            "cursor": cursor,
        })
        url = f"https://api.crossref.org/works?{params}"
        try:
            payload = http_get_json(url)
        except Exception as exc:
            print(f"[WARN] Crossref query failed: {exc}", file=sys.stderr)
            break
        msg = payload.get("message", {})
        items = msg.get("items", [])
        if not items:
            break
        for it in items:
            if str(it.get("volume", "")).strip() != str(volume):
                continue
            if str(it.get("issue", "")).strip().upper() != str(issue).upper():
                continue
            titles = it.get("title") or []
            title = clean_text(titles[0] if titles else "")
            if not title or is_non_server_article(title, []):
                continue
            records.append({
                "title": title,
                "doi": (it.get("DOI") or "").strip(),
                "pmid": "",
                "pages": (it.get("page") or "").strip(),
                "abstract": it.get("abstract") or "",
            })
        next_c = msg.get("next-cursor")
        if not next_c or len(items) < 200:
            break
        cursor = next_c
    print(f"[OK] Crossref fetched {len(records)} articles for NAR Vol. {volume} Issue {issue}")
    return records


def merge_records(*record_lists) -> list:
    """Merge records from PubMed, Europe PMC, and Crossref deduplicating by DOI or normalized title."""
    merged = {}
    for recs in record_lists:
        for r in recs:
            doi = (r.get("doi") or "").strip().lower()
            title = clean_text(r.get("title", ""))
            if not title:
                continue
            norm_title = re.sub(r"[^a-z0-9]", "", title.lower())
            key = f"doi:{doi}" if doi else f"t:{norm_title}"

            # Also check if already stored under title-only key
            if doi and f"t:{norm_title}" in merged and key not in merged:
                merged[key] = merged.pop(f"t:{norm_title}")

            if key not in merged:
                merged[key] = {
                    "title": title,
                    "doi": (r.get("doi") or "").strip(),
                    "pmid": (r.get("pmid") or "").strip(),
                    "pages": (r.get("pages") or "").strip(),
                    "server_url": extract_live_server_url(r.get("abstract", "")),
                }
            else:
                cur = merged[key]
                if not cur["doi"] and r.get("doi"):
                    cur["doi"] = r["doi"].strip()
                if not cur["pmid"] and r.get("pmid"):
                    cur["pmid"] = r["pmid"].strip()
                if not cur["pages"] and r.get("pages"):
                    cur["pages"] = r["pages"].strip()
                if not cur["server_url"]:
                    cur["server_url"] = extract_live_server_url(r.get("abstract", ""))

    servers = []
    seen_names = {}
    for item in merged.values():
        name = extract_short_name(item["title"])
        nk = name.lower()
        if nk in seen_names:
            seen_names[nk] += 1
            name = f"{name} ({item['pages'] or seen_names[nk]})"
        else:
            seen_names[nk] = 1

        paper_url = (
            f"https://doi.org/{item['doi']}" if item["doi"]
            else (f"https://pubmed.ncbi.nlm.nih.gov/{item['pmid']}/" if item["pmid"] else "")
        )
        servers.append({
            "name": name,
            "title": item["title"],
            "paper_url": paper_url,
            "server_url": item["server_url"],
            "doi": item["doi"],
            "pmid": item["pmid"],
            "pages": item["pages"],
        })

    servers.sort(key=lambda s: s["name"].lower())
    return servers


def write_issue_template(servers: list, volume: str, issue: str, year: int, issue_url: str) -> None:
    options_lines = "\n".join(
        f"        - {json.dumps(s['name'], ensure_ascii=False)}"
        for s in servers
    )
    options_lines += '\n        - "Other (not in list)"'

    yml = f"""name: Register Web Server Project Group
description: Pick your NAR Vol. {volume} Issue {issue} ({year}) Web Server and list your 4–5 group participants.
title: "Web Server Claim"
labels: ["webserver-claim"]
body:
  - type: markdown
    attributes:
      value: |
        ### BHS 2027 — Register Your Web Server Group
        Just **choose your Web Server** and **list your 4–5 group participants** below, then click **Create**.
        The paper title, NAR DOI link, live server URL, and issue title are **filled in automatically** by the course bot!
        *(Tip: Check availability first on the [BHS 2027 Web Server Portal](https://nunososorio.github.io/bhs2027/webserver-project.html). Official issue: [NAR Vol. {volume}, Issue {issue} ({year})]({issue_url}) — {len(servers)} web servers listed.)*

  - type: dropdown
    id: server_name
    attributes:
      label: Chosen Web Server
      description: Select your group's paper from NAR Vol. {volume}, Issue {issue} ({year}). Paper & live server URLs are added automatically.
      options:
{options_lines}
    validations:
      required: true

  - type: textarea
    id: members
    attributes:
      label: Group Participants (4–5 members)
      description: List one student per line using First Name + Last Initial (or @github-handle). Do not include student ID numbers or personal emails.
      placeholder: |
        Ana M.
        João S.
        Maria R.
        Tiago F.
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
      required: false
"""
    OUT_TEMPLATE.parent.mkdir(parents=True, exist_ok=True)
    OUT_TEMPLATE.write_text(yml, encoding="utf-8")
    print(f"[OK] Updated {OUT_TEMPLATE.relative_to(ROOT)} ({len(servers)} dropdown options, simplified 2-field form).")


def main():
    parser = argparse.ArgumentParser(description="Fetch all NAR Web Server Issue articles into docs/nar-webservers.json")
    parser.add_argument("--volume", default="54", help="NAR volume number (default: 54 for July 2026)")
    parser.add_argument("--issue", default="W1", help="NAR issue code (default: W1)")
    parser.add_argument("--year", type=int, default=2026, help="Publication year of the NAR issue (default: 2026)")
    args = parser.parse_args()

    issue_url = f"https://academic.oup.com/nar/issue/{args.volume}/{args.issue}"

    pm = fetch_pubmed(args.volume, args.issue)
    epmc = fetch_europepmc(args.volume, args.issue)
    cr = fetch_crossref(args.volume, args.issue, args.year)

    servers = merge_records(pm, epmc, cr)
    if not servers:
        print(f"[ERROR] No articles found for NAR Vol. {args.volume} Issue {args.issue}.", file=sys.stderr)
        sys.exit(1)

    with_live_url = sum(1 for s in servers if s["server_url"])
    payload = {
        "journal": "Nucleic Acids Research",
        "volume": str(args.volume),
        "issue": str(args.issue),
        "year": args.year,
        "label": f"Nucleic Acids Research · Vol. {args.volume}, Issue {args.issue} (July {args.year})",
        "issue_url": issue_url,
        "sources": ["PubMed E-utilities", "Europe PMC", "Crossref"],
        "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(servers),
        "servers": servers,
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[OK] Saved {OUT_JSON.relative_to(ROOT)} ({len(servers)} total web servers, {with_live_url} with live URLs).")

    write_issue_template(servers, str(args.volume), str(args.issue), args.year, issue_url)


if __name__ == "__main__":
    main()
