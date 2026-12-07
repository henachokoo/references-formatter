#!/usr/bin/env python3
"""BL-010 MVP verification: asset refs, offline-only, no paid APIs, node syntax + unit tests."""
import re, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
fails = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m)
    if not c: fails.append(m)

html = (root / "index.html").read_text(encoding="utf-8")
for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
    if ref.startswith(("http://", "https://", "//")):
        ok(False, f"external reference in index.html: {ref}")
    else:
        ok((root / ref).is_file(), f"asset exists: {ref}")
ok('name="viewport"' in html, "mobile viewport meta present")
ok("優先" in html and "SIST 02" in html and "APA" in html, "disclaimer (university rules take priority) present")

banned = re.compile(r'\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?://[^\s"\']*\b(api|openai|anthropic|googleapis)\b|\beval\s*\(|\bimport\s*\(')
for f in ("formatter.js", "app.js"):
    src = (root / f).read_text(encoding="utf-8")
    ok(not banned.search(src), f"{f}: no network/paid API/eval usage")
css = (root / "style.css").read_text(encoding="utf-8")
ok("http" not in css and "@import" not in css, "style.css: no external resources")

for f in ("formatter.js", "app.js", "tests/unit.js"):
    r = subprocess.run(["node", "--check", str(root / f)], capture_output=True, text=True)
    ok(r.returncode == 0, f"node --check {f} {r.stderr.strip()}")
r = subprocess.run(["node", str(root / "tests/unit.js")], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip())
ok(r.returncode == 0, "core formatting unit tests (spec cases 1-4) pass")

r = subprocess.run(["node", "--check", str(root / "tests/ui_regress.js")], capture_output=True, text=True)
ok(r.returncode == 0, "node --check tests/ui_regress.js")
r = subprocess.run(["node", str(root / "tests/ui_regress.js")], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip())
ok(r.returncode == 0 and "SKIP" not in r.stdout, "regression: hidden-field values do not leak (DOI/year/vol/pages), switch-back restores")

print("RESULT:", "FAIL" if fails else "ALL PASS")
sys.exit(1 if fails else 0)
