"""Check the topic folders in data/ and merge them into the files the map reads.

Reads   data/<topic folder>/actors.json and the article files next to it.
Writes  data/events.json, data/links.json, data/actors.json
        docs/checklist-<topic>.md  (the review list for the author)

Run from the repository folder:  python scripts/build_data.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TOPICS = {"pilot-energy": "Energy as influence"}
MEANS = ["energy", "money", "sanctions", "law", "votes", "diplomacy", "media", "military"]
DATE = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")
MONTHS = "January February March April May June July August September October November December".split()


def nice_date(d):
    p = d.split("-")
    if len(p) == 1:
        return p[0]
    if len(p) == 2:
        return f"{MONTHS[int(p[1]) - 1]} {p[0]}"
    return f"{int(p[2])} {MONTHS[int(p[1]) - 1]} {p[0]}"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    articles = {a["id"]: a for a in json.loads((DATA / "articles.json").read_text(encoding="utf-8"))}
    errors, events, links, actors = [], [], [], {}
    for folder, topic in TOPICS.items():
        tdir = DATA / folder
        for a in json.loads((tdir / "actors.json").read_text(encoding="utf-8")):
            if a["id"] in actors:
                errors.append(f"actor twice: {a['id']}")
            actors[a["id"]] = a
        files = [json.loads(f.read_text(encoding="utf-8")) for f in sorted(tdir.glob("[0-9]*.json"))]
        keys = {f["key"]: f["article"] for f in files if "article" in f}
        for k, uuid in keys.items():
            if uuid not in articles:
                errors.append(f"{k}: article {uuid} is not in articles.json")

        def source(uuid):
            a = articles.get(uuid, {})
            return {"id": uuid, "title": a.get("title", ""), "url": a.get("url", ""), "date": a.get("date", "")}

        for f in files:
            for e in f["events"]:
                srcs = [keys.get(k) for k in e.pop("sources", [])] or [f.get("article")]
                if None in srcs:
                    errors.append(f"{e['id']}: unknown source")
                for field in ("date", "end"):
                    if field in e and not DATE.match(e[field]):
                        errors.append(f"{e['id']}: bad {field} {e[field]}")
                if "date" not in e:
                    errors.append(f"{e['id']}: no date")
                for c in e.get("place", []):
                    if not re.match(r"^[A-Z]{2}$", c):
                        errors.append(f"{e['id']}: bad place {c}")
                for x in e["actors"]:
                    if x not in actors:
                        errors.append(f"{e['id']}: unknown actor {x}")
                events.append({**e, "topic": topic, "status": "review", "sources": [source(s) for s in srcs if s]})
            for l in f["links"]:
                for x in (l["from"], l["to"]):
                    if x not in actors:
                        errors.append(f"{l['id']}: unknown actor {x}")
                if l["means"] not in MEANS:
                    errors.append(f"{l['id']}: unknown means {l['means']}")
                for field in ("start", "end"):
                    if field in l and not DATE.match(l[field]):
                        errors.append(f"{l['id']}: bad {field}")
                links.append({**l, "topic": topic, "status": "review", "sources": [source(f["article"])]})

    for kind, rows in (("event", events), ("link", links)):
        ids = [r["id"] for r in rows]
        for i in set(ids):
            if ids.count(i) > 1:
                errors.append(f"{kind} id twice: {i}")
    used = {x for e in events for x in e["actors"]} | {x for l in links for x in (l["from"], l["to"])}
    unused = sorted(set(actors) - used)
    if errors:
        print("\n".join(errors))
        sys.exit(1)

    events.sort(key=lambda e: (e["date"], e["id"]))
    links.sort(key=lambda l: (l.get("start", ""), l["id"]))
    out_actors = [a for a in actors.values() if a["id"] in used]
    for name, rows in (("events", events), ("links", links), ("actors", out_actors)):
        (DATA / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")

    # The review list for the author, one part per article.
    name = lambda i: actors[i]["name"]
    (ROOT / "docs").mkdir(exist_ok=True)
    for folder, topic in TOPICS.items():
        md = [f"# Review list: {topic}", "",
              "Please tick each line that is right. If a line is wrong, leave it open and write a comment below with its code (for example `e-fico-07`).", "",
              "- **Events** are things that happened, with a date.",
              "- **Influence** lines say who puts pressure on whom, and by what means.",
              "- *(est.)* after a date means: the article gives no exact start, the date is our estimate.", ""]
        by_art = {}
        for e in events:
            if e["topic"] == topic:
                by_art.setdefault(e["sources"][0]["id"], {"e": [], "l": []})["e"].append(e)
        for l in links:
            if l["topic"] == topic:
                by_art.setdefault(l["sources"][0]["id"], {"e": [], "l": []})["l"].append(l)
        for uuid, part in sorted(by_art.items(), key=lambda kv: articles[kv[0]]["date"], reverse=True):
            a = articles[uuid]
            md += [f"## {a['title'].strip()}", "", f"Article of {nice_date(a['date'])}: {a['url']}", ""]
            if part["e"]:
                md += ["**Events**", ""]
            for e in part["e"]:
                when = e.get("date_text") or nice_date(e["date"])
                plan = " (planned)" if e.get("planned") else ""
                more = f" Also in: {', '.join(s['title'].strip() for s in e['sources'][1:])}." if len(e["sources"]) > 1 else ""
                md.append(f"- [ ] `{e['id']}` **{when}{plan}** — {e['text']}{more}")
            if part["l"]:
                md += ["", "**Influence**", ""]
            for l in part["l"]:
                est = " (est.)" if l.get("start_estimated") else ""
                since = f"since {nice_date(l['start'])}{est}" if "start" in l else ""
                until = f" until {nice_date(l['end'])}" if "end" in l else ""
                md.append(f"- [ ] `{l['id']}` **{name(l['from'])} → {name(l['to'])}** ({l['means']}, {since}{until}) — {l['text']}")
            md.append("")
        (ROOT / "docs" / f"checklist-{folder}.md").write_text("\n".join(md), encoding="utf-8")

    print(f"{len(events)} events, {len(links)} influence links, {len(out_actors)} actors used")
    print("actors not used:", unused)


if __name__ == "__main__":
    main()
