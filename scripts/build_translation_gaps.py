"""Write docs/missing-translations.md: the articles that the map uses and the languages they miss.

The map links every event and every influence link to its source article. The link
goes to the reader's language when the site has that version, else to the English
article. This list shows the site team where a reader gets the English article because
a translation is missing. The articles that the map uses most come first.

Run from the repository folder:  python scripts/build_translation_gaps.py
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "docs" / "missing-translations.md"
# English is the base version: every article has it.
NAMES = {"ua": "Ukrainian", "de": "German", "fr": "French", "es": "Spanish", "sk": "Slovak"}


def load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    articles = {a["id"]: a for a in load("articles")}
    events, links = load("events"), load("links")
    used_events, used_links, unknown = Counter(), Counter(), set()
    for rows, counter in ((events, used_events), (links, used_links)):
        for row in rows:
            for src in row.get("sources", []):
                if src["id"] in articles:
                    counter[src["id"]] += 1
                else:
                    unknown.add(src["id"])
    if unknown:
        print("sources that are not in data/articles.json:", sorted(unknown))
        sys.exit(1)
    used = sorted(set(used_events) | set(used_links), key=lambda i: (-(used_events[i] + used_links[i]), articles[i]["title"]))
    miss = lambda a: [l for l in NAMES if l not in a["languages"]]

    md = ["# Missing translations of the articles that the map uses", "",
          "This list is made by `scripts/build_translation_gaps.py`. Please do not change it by hand.", "",
          "The map links every event and every influence link to its source article. "
          "The link opens the article in the reader's language when resurgamhub.org has that version. "
          "When it has not, the link opens the English article, with the note \"(in English)\". "
          "Nothing on the map is hidden because a translation is missing.", "",
          "This list shows where readers get the English article. "
          "The articles that the map uses most come first, so these are the most useful ones to translate.", "",
          "## How many of the map's articles miss a language", "",
          f"The map uses {len(used)} articles now. Every one has an English version.", "",
          "| Language | Has a version | Missing |", "|---|---|---|"]
    for l, name in NAMES.items():
        n = sum(1 for i in used if l in articles[i]["languages"])
        md.append(f"| {name} | {n} | {len(used) - n} |")
    md += ["", "## The articles, most used first", "",
           "| Article | Used by | Missing |", "|---|---|---|"]
    for i in used:
        a = articles[i]
        gaps = ", ".join(NAMES[l] for l in miss(a)) or "nothing"
        md.append(f"| [{a['title'].strip()}]({a['url']}) | {used_events[i]} events, {used_links[i]} influence links | {gaps} |")
    md += ["", "## All articles on the site", "",
           f"For comparison: the site has {len(articles)} articles in the list of this project.", "",
           "| Language | Has a version | Missing |", "|---|---|---|"]
    for l, name in NAMES.items():
        n = sum(1 for a in articles.values() if l in a["languages"])
        md.append(f"| {name} | {n} | {len(articles) - n} |")
    OUT.write_text("\n".join(md) + "\n", encoding="utf-8")
    with_gaps = sum(1 for i in used if miss(articles[i]))
    print(f"{len(used)} articles used by the map, {with_gaps} of them miss at least one language")


if __name__ == "__main__":
    main()
