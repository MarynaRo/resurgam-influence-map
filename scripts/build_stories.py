"""Check data/stories.json and write the review list docs/checklist-stories.md.

A story is a short guided tour: each step sets a date, a view and one item of the map.
The script stops with an error if a step points to an item that does not exist.

Run from the repository folder:  python scripts/build_stories.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
VIEWS = {"map": "world map", "timeline": "timeline"}
# The plain words that the page uses. The author checks these too.
WORDS = [
    ("Show all arrows", "button on the map that shows every influence at once"),
    ("A has influence on B through …", "how every arrow is described in a sentence"),
    ("energy (gas, oil, nuclear)", "kind of influence"),
    ("money and ownership", "kind of influence"),
    ("sanctions", "kind of influence"),
    ("law and courts", "kind of influence"),
    ("votes and vetoes", "kind of influence"),
    ("diplomacy", "kind of influence"),
    ("media and ideas", "kind of influence"),
    ("military force", "kind of influence"),
]


def load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    stories = load("stories")
    events = {e["id"]: e for e in load("events")}
    links = {l["id"]: l for l in load("links")}
    actors = {a["id"]: a for a in load("actors")}
    errors = []
    md = ["# Review list: stories and words on the page", "",
          "Please tick each line that is right. If a line is wrong, leave it open and write a comment below with its code (for example `slovak-gas-2`).", "",
          "A **story** is a short guided tour for readers who are new to the topic. Each step shows a date and one item of the map; the text of the step is new text, written for the map.", ""]
    for s in stories:
        md += [f"## Story: {s['title']}", "", f"- [ ] `{s['id']}-intro` {s['intro']}"]
        for n, st in enumerate(s["steps"], 1):
            y, m = st["date"].split("-")
            sel, shows = st["sel"], ""
            if st["view"] not in VIEWS:
                errors.append(f"{s['id']} step {n}: unknown view {st['view']}")
            if sel["type"] == "link":
                l = links.get(sel["id"])
                if not l:
                    errors.append(f"{s['id']} step {n}: no link {sel['id']}")
                    continue
                shows = f"arrow `{l['id']}` {actors[l['from']]['name']} → {actors[l['to']]['name']}"
                if l.get("start", "0") > st["date"] + "-31":
                    errors.append(f"{s['id']} step {n}: link {l['id']} starts after the step date")
            elif sel["type"] == "event":
                e = events.get(sel["id"])
                if not e:
                    errors.append(f"{s['id']} step {n}: no event {sel['id']}")
                    continue
                shows = f"event `{e['id']}`"
                if e["date"] > st["date"] + "-31":
                    errors.append(f"{s['id']} step {n}: event {e['id']} is after the step date")
            elif sel["type"] == "actor":
                if sel["id"] not in actors:
                    errors.append(f"{s['id']} step {n}: no actor {sel['id']}")
                shows = f"actor {sel['id']}"
            else:
                shows = f"country {sel['id']}"
            month = f"{MONTHS[int(m) - 1]} {y}"  # date_text: what the reader sees when the thing itself is older than the map
            when = f"{st['date_text']} (the map shows {month})" if st.get("date_text") else month
            md.append(f"- [ ] `{s['id']}-{n}` **{when} — {st['title']}** — {st['text']} *(shows: {shows}, in the view \"{VIEWS.get(st['view'], st['view'])}\")*")
        md.append("")
    md += ["## Words on the page", "", "The page uses plain words so that ordinary readers understand it.", ""]
    md += [f"- [ ] **{w}** — {what}" for w, what in WORDS]
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    (ROOT / "docs" / "checklist-stories.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(len(stories), "stories,", sum(len(s["steps"]) for s in stories), "steps, no errors")


if __name__ == "__main__":
    main()
