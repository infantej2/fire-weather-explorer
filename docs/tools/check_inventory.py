"""Pass/fail check for docs/legacy-inventory.md.

1. Every declaration line found by a plain regex scan (no parser) in the EN copy is a row in the inventory:
   - app core: lines indented 2 spaces starting with const/let/var/function/async function
   - modules: lines indented 4 spaces inside floor/lab/explore/fmap
   - shared prologue data blocks MAPVEC, HOTSPOTS, FWIGRID, FIRES2026 and the CFFDRS bundle
2. Every table row in the inventory has exactly one of the four tags.
3. Every name the parser found (items.json) appears in the inventory.
Exit code 0 = pass.
"""
import re, sys, json

legacy, inv_path, items_path = sys.argv[1:4]
L = open(legacy, encoding="utf8").read().split("\n")
inv = open(inv_path, encoding="utf8").read()
items = json.load(open(items_path))
fail = []

def section(title):
    m = re.search(r"### " + re.escape(title) + r"\n(.*?)(?=\n### |\n## )", inv, re.S)
    return m.group(1) if m else ""

def start_lines(text, col):
    out = set()
    for row in text.split("\n"):
        if not row.startswith("| ") or row.startswith("| Name") or row.startswith("|---"): continue
        cells = [c.strip() for c in row.strip("|").split("|")]
        v = cells[col]
        if v and v != "—": out.add(int(v.split("–")[0]))
    return out

DECL = re.compile(r"^(?:const|let|var|function|async function)\b")

def regex_scan(a, b, indent):
    found = []
    for i in range(a - 1, b):
        line = L[i]
        if line.startswith(" " * indent) and not line.startswith(" " * (indent + 1)) and DECL.match(line[indent:]):
            found.append(i + 1)
    return found

# EN copy core: 4076..5791 but excluding module bodies (which are 4-space)
core_rows = start_lines(section("App core"), 2)
core_decls = regex_scan(4076, 5791, 2)
miss = [n for n in core_decls if n not in core_rows]
if miss: fail.append(f"app core declarations missing: {miss}")
print(f"app core: {len(core_decls)} declaration lines by regex, all present: {not miss}")

for name, title in [("floor", "Module `floor` (Season scene)"), ("lab", "Module `lab` (Fire lab)"),
                    ("explore", "Module `explore` (What drives what)"), ("fmap", "Module `fmap` (Fire map, Danger vs fires)")]:
    start = next(i for i in range(4075, 5792) if re.match(r"  const " + name + r"=\(function\(\)\{", L[i])) + 1
    end = next(i for i in range(start, 5792) if L[i].startswith("  })();")) + 1
    rows = start_lines(section(title), 2)
    decls = regex_scan(start + 1, end - 1, 4)
    miss = [n for n in decls if n not in rows]
    if miss: fail.append(f"{name}: declarations missing: {miss}")
    print(f"{name}: lines {start}-{end}, {len(decls)} declaration lines by regex, all present: {not miss}")

for blk in ["MAPVEC", "HOTSPOTS", "FWIGRID", "FIRES2026", "CFFDRS"]:
    if f"`{blk}`" not in inv: fail.append(f"data block {blk} missing")
print("data blocks present:", all(f"`{b}`" in inv for b in ["MAPVEC", "HOTSPOTS", "FWIGRID", "FIRES2026", "CFFDRS"]))

# tags
bad = []
nrows = 0
for sec in re.findall(r"### .*?\n(.*?)(?=\n### |\n## )", inv, re.S) + [re.search(r"## Script 1.*?\n(.*?)\n## ", inv, re.S).group(1)]:
    for row in sec.split("\n"):
        if not row.startswith("| ") or row.startswith("| Name") or row.startswith("|---"): continue
        nrows += 1
        tag = [c.strip() for c in row.strip("|").split("|")][1]
        if tag not in ("engine", "data", "renderer", "UI"): bad.append(row[:80])
if bad: fail.append(f"rows with a bad or missing tag: {bad}")
print(f"tagged rows: {nrows}, bad tags: {len(bad)}")

# every parsed name appears
names = {n for it in items if it["copy"] in ("", "en") or it["name"] in ("dn", "MLAB")
         for n in it["name"].split(",") if it["kind"] not in ("wrapper",) and not it["kind"].startswith("statement")}
missing = sorted(n for n in names if f"`{n}`" not in inv)
if missing: fail.append(f"parsed names missing: {missing}")
print(f"parsed names: {len(names)}, missing from inventory: {len(missing)}")

print("PASS" if not fail else "FAIL\n" + "\n".join(fail))
sys.exit(1 if fail else 0)
