# Inventory tools

Scripts that generate and check `docs/legacy-inventory.md` from `legacy/index.html`.

```sh
cd docs/tools
npm install
node enum.mjs ../../legacy/index.html items.json
python3 group_rows.py items.json rows.json
python3 inventory.py ../../legacy/index.html rows.json ../legacy-inventory.md
python3 check_inventory.py ../../legacy/index.html ../legacy-inventory.md items.json   # exits 0 on pass
```

- `enum.mjs` parses both inline scripts with acorn and lists every top-level declaration and statement, including module-level members of `floor`, `lab`, `explore` and `fmap`, for both language copies.
- `group_rows.py` groups declarators that share one statement.
- `inventory.py` tags each row (engine, data, renderer, UI) and writes the Markdown.
- `check_inventory.py` is the chunk 0 pass/fail check. It uses a plain regex scan, independent of the parser, to confirm no declaration is missing, and that every row has one of the four tags.

`items.json` and `rows.json` are build outputs and are not committed.
