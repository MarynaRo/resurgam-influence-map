"""Makes the download copy: one HTML file that holds the whole map.

The copy works after download with a double click. It needs no server and no
internet (only the links to the articles on resurgamhub.org need internet).

Usage:
    python scripts/build_offline.py [output file] [--note TEXT] [--online URL]

    --note    a short text shown next to the date, for example "review version"
    --online  the address of the online map; "Copy link" in the copy uses it
"""
import argparse
import base64
import datetime
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = ["events", "links", "actors", "countries", "articles", "stories"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]


def read(path):
    with io.open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("output", nargs="?", default="dist/resurgam-influence-map.html")
    ap.add_argument("--note", default="")
    ap.add_argument("--online", default="")
    args = ap.parse_args()

    html = read("index.html")

    # 1. The data files and the country shapes.
    files = {}
    for name in DATA:
        path = "data/%s.json" % name
        if os.path.exists(os.path.join(ROOT, path)):
            files[path] = json.loads(read(path))
    files["vendor/countries-110m.json"] = json.loads(read("vendor/countries-110m.json"))

    # 2. The flags, as pictures inside the page.
    flags = {}
    flag_dir = os.path.join(ROOT, "vendor", "flags")
    for fn in sorted(os.listdir(flag_dir)):
        if fn.endswith(".svg"):
            with open(os.path.join(flag_dir, fn), "rb") as f:
                flags[fn[:-4]] = "data:image/svg+xml;base64," + base64.b64encode(f.read()).decode("ascii")

    today = datetime.date.today()
    bundle = {
        "made": "%d %s %d" % (today.day, MONTHS[today.month - 1], today.year),
        "note": args.note,
        "online": args.online,
        "files": files,
        "flags": flags,
    }
    # "</" must not appear inside a script block; the two line separators break old browsers.
    text = json.dumps(bundle, ensure_ascii=False, separators=(",", ":"))
    text = text.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    bundle_tag = "<script>window.RESURGAM_BUNDLE = %s;</script>" % text

    # 3. The two libraries go inside the page too.
    missing = []
    for lib in ["vendor/d3.min.js", "vendor/topojson-client.min.js"]:
        tag = '<script src="%s"></script>' % lib
        if tag not in html:
            missing.append(lib)
            continue
        code = read(lib).replace("</script", "<\\/script")
        html = html.replace(tag, "<script>/* %s */\n%s\n</script>" % (lib, code))
    if missing:
        sys.exit("The page does not load these files as expected: %s" % ", ".join(missing))

    # The bundle comes before the first script of the page.
    first = html.index("<script>")
    html = html[:first] + bundle_tag + "\n" + html[first:]

    # The licence texts of the parts inside the file travel with it.
    notice = ("Resurgam influence and events map - download copy.\n"
              "Content: resurgamhub.org, used with the permission of the site owner.\n"
              "Inside this file: D3 and topojson-client (ISC licence), country shapes from Natural Earth\n"
              "(public domain), flags from flag-icons (MIT licence). The licence texts follow.\n\n"
              "== D3 and topojson-client ==\n%s\n\n== flag-icons ==\n%s"
              % (read("vendor/d3-LICENSE.txt").strip(), read("vendor/flags/LICENSE").strip()))
    html = html.replace("<head>", "<head>\n<!--\n%s\n-->" % notice.replace("--", "- -"), 1)

    # 4. Check: nothing may still be loaded from outside the file.
    left = re.findall(r'<script[^>]+src=|<link[^>]+href=', html)
    if left:
        sys.exit("The copy still loads outside files: %s" % left)

    out = os.path.join(ROOT, args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with io.open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("%s: %d KB, %d data files, %d flags" % (args.output, os.path.getsize(out) // 1024, len(files), len(flags)))


if __name__ == "__main__":
    main()
