"""Find every country (and the European Union) that the articles mention and write data/countries.json.

It reads the full article records in cache/ (made by build_index.py) and looks for
country names in the title, the text, the tags and the site's own country field.
The names and centre points come from vendor/country-names.json (Natural Earth).

Run from the repository folder:  python scripts/build_countries.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Natural Earth name -> (name we show, names to look for in the text)
SPECIAL = {
    "United States of America": ("United States", ["United States", "USA", "U.S.A.", "U.S.", "US"]),
    "United Kingdom": ("United Kingdom", ["United Kingdom", "UK", "U.K.", "Great Britain", "Britain", "England", "Scotland", "Wales", "Northern Ireland"]),
    "Russia": ("Russia", ["Russia", "Russian Federation", "Moscovia", "Muscovy"]),
    "Turkey": ("Türkiye", ["Turkey", "Türkiye", "Turkiye"]),
    "Czechia": ("Czech Republic", ["Czech Republic", "Czechia"]),
    "South Korea": ("South Korea", ["South Korea", "Republic of Korea"]),
    "North Korea": ("North Korea", ["North Korea", "DPRK"]),
    "Bosnia and Herz.": ("Bosnia and Herzegovina", ["Bosnia and Herzegovina", "Bosnia"]),
    "Macedonia": ("North Macedonia", ["North Macedonia", "Macedonia"]),
    "Dem. Rep. Congo": ("DR Congo", ["Democratic Republic of the Congo", "Democratic Republic of Congo", "DR Congo", "DRC"]),
    "Congo": ("Republic of the Congo", ["Republic of the Congo", "Congo-Brazzaville"]),
    "Central African Rep.": ("Central African Republic", ["Central African Republic"]),
    "S. Sudan": ("South Sudan", ["South Sudan"]),
    "Eq. Guinea": ("Equatorial Guinea", ["Equatorial Guinea"]),
    "Dominican Rep.": ("Dominican Republic", ["Dominican Republic"]),
    "Côte d'Ivoire": ("Côte d'Ivoire", ["Côte d'Ivoire", "Cote d'Ivoire", "Ivory Coast"]),
    "eSwatini": ("Eswatini", ["Eswatini", "Swaziland"]),
    "United Arab Emirates": ("United Arab Emirates", ["United Arab Emirates", "UAE"]),
    "Myanmar": ("Myanmar", ["Myanmar", "Burma"]),
    "Vatican": ("Vatican", ["Vatican", "Holy See"]),
    "Cabo Verde": ("Cabo Verde", ["Cabo Verde", "Cape Verde"]),
    "Timor-Leste": ("Timor-Leste", ["Timor-Leste", "East Timor"]),
    "Netherlands": ("Netherlands", ["Netherlands", "Holland"]),
    "China": ("China", ["China", "PRC"]),
    "Solomon Is.": ("Solomon Islands", ["Solomon Islands"]),
    "Marshall Is.": ("Marshall Islands", ["Marshall Islands"]),
    "Faeroe Is.": ("Faroe Islands", ["Faroe Islands", "Faeroe Islands"]),
    "Falkland Is.": ("Falkland Islands", ["Falkland Islands", "Falklands"]),
    "Cook Is.": ("Cook Islands", ["Cook Islands"]),
    "Antigua and Barb.": ("Antigua and Barbuda", ["Antigua and Barbuda"]),
    "St. Vin. and Gren.": ("Saint Vincent and the Grenadines", ["Saint Vincent and the Grenadines"]),
    "St. Kitts and Nevis": ("Saint Kitts and Nevis", ["Saint Kitts and Nevis"]),
    "São Tomé and Principe": ("São Tomé and Príncipe", ["São Tomé", "Sao Tome"]),
    "W. Sahara": ("Western Sahara", ["Western Sahara"]),
    "N. Cyprus": ("Northern Cyprus", ["Northern Cyprus"]),
    "Fr. Polynesia": ("French Polynesia", ["French Polynesia"]),
}
# Small territories and map artefacts that we do not look for.
SKIP = {"S. Geo. and the Is.", "Br. Indian Ocean Ter.", "Indian Ocean Ter.", "Heard I. and McDonald Is.",
        "Ashmore and Cartier Is.", "Siachen Glacier", "Fr. S. Antarctic Lands", "St-Martin", "St-Barthélemy",
        "Sint Maarten", "Wallis and Futuna Is.", "St. Pierre and Miquelon", "N. Mariana Is.", "U.S. Virgin Is.",
        "British Virgin Is.", "Turks and Caicos Is.", "Pitcairn Is.", "Cayman Is.", "Norfolk Island", "Saint Helena"}
# Phrases that contain a country name but are not that country.
NOT_A_COUNTRY = ["New Mexico", "New Jersey", "British Columbia", "District of Columbia", "Columbia University",
                 "Gulf of Guinea", "Gulf of Mexico"]
# "Georgia" is also a US state. We count the country only when the text has one of these words too.
GEORGIA_PROOF = ["Tbilisi", "Georgian", "Caucasus", "Abkhazia", "Ossetia", "Georgian Dream"]
# The site's own tag spellings.
TAGS = {"columbia": "Colombia", "usa": "United States of America", "moscovia": "Russia", "great britain": "United Kingdom",
        "republic of korea": "South Korea", "turkey": "Turkey", "czech republic": "Czechia",
        "bosnia and herzegovina": "Bosnia and Herz.", "eu": "European Union"}
# The European Union has its own flag on the map, so its articles are counted by the same rule. It has no shape.
UNION = {"key": "EU", "name": "European Union", "lon": 4.35, "lat": 50.85, "shape": False}


def texts(node, out):
    if isinstance(node, dict):
        if node.get("type") == "text" and isinstance(node.get("text"), str):
            out.append(node["text"])
        for v in node.values():
            if isinstance(v, (dict, list)):
                texts(v, out)
    elif isinstance(node, list):
        for v in node:
            texts(v, out)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ref = json.loads((ROOT / "vendor" / "country-names.json").read_text(encoding="utf-8"))
    ids = {a["id"] for a in json.loads((ROOT / "data" / "articles.json").read_text(encoding="utf-8"))}
    countries, patterns = {}, []
    for r in ref:
        if r["name"] in SKIP:
            continue
        show, names = SPECIAL.get(r["name"], (r["name"], [r["name"]]))
        countries[r["name"]] = {"key": r["key"], "name": show, "lon": r["lon"], "lat": r["lat"], "shape": r["shape"], "articles": []}
        patterns += [(n, r["name"]) for n in names]
    countries["European Union"] = {**UNION, "articles": []}
    patterns += [("European Union", "European Union"), ("EU", "European Union")]
    patterns.sort(key=lambda p: -len(p[0]))  # longest first: "South Sudan" before "Sudan"
    compiled = [(re.compile(r"(?<![A-Za-z])" + re.escape(n) + r"(?![A-Za-z])"), c) for n, c in patterns]
    by_show = {v["name"].lower(): k for k, v in countries.items()}

    samples = {}
    for f in sorted((ROOT / "cache" / "stories").glob("*.json")):
        s = json.loads(f.read_text(encoding="utf-8"))
        if s["uuid"] not in ids:
            continue
        c = s["content"]
        parts = [c.get("title") or "", c.get("short_description") or ""]
        texts(c.get("items"), parts)
        text = "\n".join(parts)
        for phrase in NOT_A_COUNTRY:
            text = text.replace(phrase, " " * len(phrase))
        if not any(w in text for w in GEORGIA_PROOF):
            text = text.replace("Georgia", "       ")
        found = set()
        for rx, country in compiled:
            hit = rx.search(text)
            if hit:
                found.add(country)
                samples.setdefault(country, text[max(0, hit.start() - 40):hit.end() + 40].replace("\n", " "))
                text = rx.sub(lambda m: " " * len(m.group()), text)
        for tag in (s.get("tag_list") or []) + (c.get("country_keys") or []):
            t = tag.strip().lower()
            k = TAGS.get(t) or by_show.get(t) or next((n for n in countries if n.lower() == t), None)
            if k:
                found.add(k)
        for k in found:
            countries[k]["articles"].append(s["uuid"])

    out = sorted((v for v in countries.values() if v["articles"]), key=lambda v: -len(v["articles"]))
    (ROOT / "data" / "countries.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print(len(out) - 1, "countries and territories are mentioned, and the European Union;", sum(1 for v in out if not v["shape"] and v["key"] != "EU"), "of them are too small for a shape on the map")
    print("most mentioned:", ", ".join(f"{v['name']} {len(v['articles'])}" for v in out[:15]))
    print("least mentioned:", ", ".join(f"{v['name']} {len(v['articles'])}" for v in out[-25:]))
    for k in ("Georgia", "Jordan", "Chad", "Niger", "Guinea", "Dominica", "Mali", "Togo", "Jersey", "Guam", "Oman", "Macao", "Congo"):
        if k in samples and countries[k]["articles"]:
            print(f"  check {k} ({len(countries[k]['articles'])}): …{samples[k]}…")


if __name__ == "__main__":
    main()
