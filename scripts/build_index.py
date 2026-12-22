"""Build data/articles.json: one row per article on resurgamhub.org.

Reads the "All materials" list pages of the site (28 pages, 8 articles each),
slowly, one request every few seconds. It stores only facts about each article
(title, date, format, region, tags, author, languages) in data/articles.json.
For each article it also notes which language versions exist, so that the map can
link to the reader's language and fall back to English where a version is missing.
The full article records go to cache/, which is not put on GitHub.

Run from the repository folder:  python scripts/build_index.py
"""
import json
import re
import sys
import time
import urllib.request
from collections import Counter
from pathlib import Path

SITE = "https://resurgamhub.org"
AGENT = "resurgam-map-index/0.1 (article index for the Resurgam map project)"
PAUSE_SECONDS = 3
MAX_PAGES = 60
ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache" / "stories"
OUT = ROOT / "data" / "articles.json"
LANGS = ["en", "ua", "de", "fr", "es", "sk"]
FORMATS = {"analitics_article": "analytics", "free_people_thoughts_article": "blog", "osint_article": "research"}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "replace")


def stories_in(html):
    """The site is a Next.js page; its data sits in script chunks as JSON text."""
    chunks = re.findall(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', html)
    text = "".join(json.loads(c) for c in chunks)
    dec = json.JSONDecoder()
    found, end = [], 0
    for m in re.finditer(r'\{"name":"', text):
        if m.start() < end:
            continue
        try:
            obj, stop = dec.raw_decode(text, m.start())
        except ValueError:
            continue
        if isinstance(obj, dict) and "full_slug" in obj and isinstance(obj.get("content"), dict):
            found.append(obj)
            end = stop
    return found


def is_article(story):
    slug = story["full_slug"]
    if slug.startswith("authors/") or slug.endswith("/"):
        return False
    return story["content"].get("component") != "author"


def author_of(a):
    c = a.get("content") or {}
    name = ""
    for key in ("name_en", "full_name", "name", "title"):
        if isinstance(c.get(key), str) and c[key].strip():
            name = c[key].strip()
            break
    return {"slug": a.get("slug", ""), "name": name or a.get("name", "")}


def row(story):
    c = story["content"]
    parts = story["full_slug"].split("/")
    # Language versions. The address of a version is SITE/<language>/<path>; English has no language part.
    # The path is nearly always the same as the English one; where it differs it is kept in "lang_paths".
    versions = {t["lang"]: t["path"] for t in story.get("translated_slugs") or [] if t.get("published") and t["lang"] in LANGS}
    langs = ["en"] + list(versions)
    other_paths = {l: p for l, p in versions.items() if p and p != story["full_slug"]}
    authors = [author_of(a) for a in c.get("author") or [] if isinstance(a, dict)]
    r = {
        "id": story["uuid"],
        "url": f"{SITE}/{story['full_slug']}",
        "path": story["full_slug"],
        "title": (c.get("title") or (c.get("seo") or {}).get("title") or story["name"]).strip(),
        "date": story.get("sort_by_date") or (story.get("first_published_at") or "")[:10],
        "format": c.get("content_type") or FORMATS.get(c.get("component"), c.get("component") or ""),
        "section": parts[0],
        "region": parts[1] if parts[0] == "analytics" and len(parts) > 2 else "",
        "subregion": parts[2] if parts[0] == "analytics" and len(parts) > 3 else "",
        "group": parts[1] if parts[0] != "analytics" and len(parts) > 2 else "",
        "countries": c.get("country_keys") or [],
        "tags": story.get("tag_list") or [],
        "authors": authors,
        "minutes": c.get("minutes_to_read"),
        "languages": [l for l in LANGS if l in langs],
        "updated": (story.get("updated_at") or "")[:10],
    }
    if other_paths:
        r["lang_paths"] = other_paths
    return r


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    CACHE.mkdir(parents=True, exist_ok=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    rows = {}
    offline = "--cache" in sys.argv  # rebuild from cache/ without reading the site
    if offline:
        for f in CACHE.glob("*.json"):
            st = json.loads(f.read_text(encoding="utf-8"))
            rows[st["uuid"]] = row(st)
    for page in range(1, 0 if offline else MAX_PAGES + 1):
        url = f"{SITE}/all-materials" if page == 1 else f"{SITE}/all-materials%3Fpage={page}"
        new = 0
        for s in stories_in(fetch(url)):
            if not is_article(s) or s["uuid"] in rows:
                continue
            rows[s["uuid"]] = row(s)
            (CACHE / f"{s['uuid']}.json").write_text(json.dumps(s, ensure_ascii=False), encoding="utf-8")
            new += 1
        print(f"page {page}: {new} new articles, {len(rows)} in total")
        if new == 0:
            break
        time.sleep(PAUSE_SECONDS)

    articles = sorted(rows.values(), key=lambda r: (r["date"], r["path"]), reverse=True)
    OUT.write_text(json.dumps(articles, ensure_ascii=False, indent=1), encoding="utf-8")

    # Check against the sitemap.
    # Category pages (for example /analytics/asia/china) are not articles.
    locs = re.findall(r"<loc>(.*?)</loc>", fetch(f"{SITE}/sitemap.xml"))
    have = {r["url"].rstrip("/") for r in articles}
    site_articles = set()
    for loc in locs:
        p = loc.replace(SITE, "").strip("/").split("/")
        url = loc.rstrip("/")
        is_category = any(h.startswith(url + "/") for h in have)
        if p[0] in ("analytics", "osint", "opinion") and len(p) >= 3 and not is_category:
            site_articles.add(url)
    report = {
        "articles": len(articles),
        "oldest": articles[-1]["date"] if articles else "",
        "newest": articles[0]["date"] if articles else "",
        "by_format": Counter(r["format"] for r in articles).most_common(),
        "by_section": Counter(r["section"] for r in articles).most_common(),
        "by_region": Counter(r["region"] for r in articles).most_common(),
        "by_language": Counter(l for r in articles for l in r["languages"]).most_common(),
        "by_year": sorted(Counter(r["date"][:4] for r in articles).items()),
        "top_tags": Counter(t.lower() for r in articles for t in r["tags"]).most_common(40),
        "sitemap_pages": len(locs),
        "in_sitemap_not_in_index": sorted(site_articles - have),
        "in_index_not_in_sitemap": sorted(have - site_articles),
    }
    (ROOT / "data" / "index-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if not k.startswith("in_")}, ensure_ascii=False))
    print("in sitemap, not in index:", len(report["in_sitemap_not_in_index"]))
    print("in index, not in sitemap:", len(report["in_index_not_in_sitemap"]))


if __name__ == "__main__":
    main()
