#!/usr/bin/env python3
"""Quick checks before a change is merged (also run automatically on every pull request).
   - every content/*.json file is valid JSON
   - every page links only to files and folders that exist
   - every page loads site.js and has the prototype noindex tag
Run from the project folder:  python3 tools/check.py"""
import json, re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
problems = []

for f in sorted((root / "content").glob("*.json")):
    try:
        json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        problems.append(f"{f.relative_to(root)}: not valid JSON ({e})")

pages = sorted(p for p in root.rglob("*.html") if ".git" not in p.parts)
for page in pages:
    html = page.read_text(encoding="utf-8")
    rel = page.relative_to(root)
    if "assets/js/site.js" not in html:
        problems.append(f"{rel}: doesn't load assets/js/site.js")
    if 'name="robots" content="noindex"' not in html:
        problems.append(f"{rel}: missing the prototype noindex tag")
    for ref in re.findall(r'(?:href|src)="([^"]+)"', html):
        if re.match(r"^(https?:|mailto:|tel:|#|data:)", ref):
            continue
        target = (root / ref.lstrip("/")) if ref.startswith("/") else (page.parent / ref)
        target = target.resolve()
        if ref.endswith("/") or target.is_dir():
            target = target / "index.html"
        if not target.exists():
            problems.append(f"{rel}: link to {ref} goes nowhere")

if problems:
    print("Problems found:\n  " + "\n  ".join(problems))
    sys.exit(1)
print(f"All good: {len(pages)} pages and {len(list((root / 'content').glob('*.json')))} content files checked.")
