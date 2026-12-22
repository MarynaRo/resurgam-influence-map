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
KIND = {".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2"}


def read(path):
    with io.open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()


def as_data(path):
    """A picture or a font as text that can stand inside the page."""
    with open(os.path.join(ROOT, path), "rb") as f:
        return "data:%s;base64,%s" % (KIND[os.path.splitext(path)[1]], base64.b64encode(f.read()).decode("ascii"))


def swap(html, tag, new):
    """Replace one tag of the page. Stop when the page no longer has it: then this script must be changed too."""
    if html.count(tag) != 1:
        sys.exit("index.html should have this exactly once, but has it %d times: %s" % (html.count(tag), tag))
    return html.replace(tag, new)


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
    for fn in sorted(os.listdir(os.path.join(ROOT, "vendor", "flags"))):
        name, ext = os.path.splitext(fn)
        if ext in (".svg", ".png"):
            flags[name] = as_data("vendor/flags/" + fn)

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

    # 3. The styles with the fonts, the logo, the two libraries and the page's own script.
    css = re.sub(r"url\(\.\./([^)]+)\)", lambda m: "url(%s)" % as_data(m.group(1)), read("assets/map.css"))
    html = swap(html, '<link rel="stylesheet" href="assets/map.css">', "<style>\n%s\n</style>" % css)
    html = swap(html, 'src="assets/logo.svg"', 'src="%s"' % as_data("assets/logo.svg"))
    html = re.sub(r'<link rel="preload"[^>]*>\n', "", html)
    scripts = ["vendor/d3.min.js", "vendor/topojson-client.min.js", "assets/map.js"]
    for path in scripts:
        code = read(path).replace("</script", "<\\/script")
        before = "<script>window.RESURGAM_BUNDLE = %s;</script>\n" % text if path == scripts[0] else ""
        html = swap(html, '<script src="%s"></script>' % path, "%s<script>/* %s */\n%s\n</script>" % (before, path, code))

    # 4. The licence texts of the parts inside the file travel with it.
    notice = ("Resurgam influence and events map - download copy.\n"
              "Content and logo: resurgamhub.org, used with the permission of the site owner.\n"
              "Inside this file: D3 and topojson-client (ISC licence), country shapes from Natural Earth\n"
              "(public domain), flags from flag-icons (MIT licence), the font Manrope (SIL Open Font License).\n"
              "The licence texts follow.\n\n"
              "== D3 and topojson-client ==\n%s\n\n== flag-icons ==\n%s\n\n== Manrope ==\n%s"
              % (read("vendor/d3-LICENSE.txt").strip(), read("vendor/flags/LICENSE").strip(), read("vendor/fonts/LICENSE").strip()))
    html = swap(html, "<head>", "<head>\n<!--\n%s\n-->" % notice.replace("--", "- -"))

    # 5. Check: nothing may still be loaded from outside the file. (Scripts and data are left out of this check.)
    frame = re.sub(r"<script>.*?</script>|<!--.*?-->", "", html, flags=re.S)
    left = re.findall(r'<script[^>]+src=[^>]*>|<(?:link|img)[^>]+(?:href|src)="(?!data:)[^>]*>|url\((?!data:)[^)]*\)', frame)
    if left:
        sys.exit("The copy still loads outside files: %s" % left)

    out = os.path.join(ROOT, args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with io.open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("%s: %d KB, %d data files, %d flags" % (args.output, os.path.getsize(out) // 1024, len(files), len(flags)))


if __name__ == "__main__":
    main()
