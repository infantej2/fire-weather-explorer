"""Group enum.mjs output so declarators from one statement share a row."""
import json, sys

items = json.load(open(sys.argv[1]))
rows = []
for x in items:
    if (rows and rows[-1]["stmt"] == x["stmt"] and not x["kind"].startswith("statement")
            and not rows[-1]["kinds"][0].startswith("statement")):
        rows[-1]["names"].append(x["name"]); rows[-1]["kinds"].append(x["kind"])
        rows[-1]["endLine"] = max(rows[-1]["endLine"], x["endLine"])
        continue
    rows.append({**x, "names": [x["name"]], "kinds": [x["kind"]]})
json.dump(rows, open(sys.argv[2], "w"))
print(len(rows), "rows")
