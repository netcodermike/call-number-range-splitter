# Call Number Range Splitter

Split an ordered synthetic shelf index into labeled sections without breaking same-prefix groups.

![Output from the bundled sample run](docs/demo.webp)

## Run

Use Node.js 24 or newer, which runs the TypeScript file directly.

```sh
node app.ts sample.json 3
node app.ts sample.json 3 --tsv
```

The JSON list contains a prefix of one to four uppercase letters and the display label for each item. List each prefix in a single consecutive run, in shelf order. The splitter packs whole groups in order until adding another would exceed the target. An oversized group gets its own section and is flagged. The JSON output gives the front and back labels for each section.

Run `python check.py` with Python 3.11 or newer to verify the sample and invalid-input behavior.

Use `--tsv` for a tab-separated section index that can be opened in a spreadsheet or printed as a shelf-label reference. The input is UTF-8 JSON and can include a UTF-8 byte order mark.
