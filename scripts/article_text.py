"""Print the plain text of cached articles. Usage: python scripts/article_text.py <word in path> ..."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

def text(node, out):
    if isinstance(node, dict):
        if node.get("type") == "text":
            out.append(node.get("text", ""))
        for child in node.get("content") or []:
            text(child, out)
        if node.get("type") in ("paragraph", "heading", "list_item", "blockquote"):
            out.append("\n")
    elif isinstance(node, list):
        for n in node:
            text(n, out)

sys.stdout.reconfigure(encoding="utf-8")
stories = [json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "cache" / "stories").glob("*.json")]
for key in sys.argv[1:]:
    for s in stories:
        if key in s["full_slug"]:
            out = []
            for item in s["content"].get("items") or []:
                text(item.get("body"), out)
            body = "".join(out)
            print(f"\n===== {s['uuid']} | {s.get('sort_by_date')} | {s['full_slug']}\n{s['content'].get('title')}\n")
            print("\n".join(l.strip() for l in body.split("\n") if l.strip()))
