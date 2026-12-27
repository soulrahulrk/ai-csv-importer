# ai-csv-importer live backend

[Open the hosted workflow](https://rahul-live-tools.vercel.app/csv/) · [Shared release source](https://github.com/soulrahulrk/rahul-live-tools) · [API details and tests](https://github.com/soulrahulrk/rahul-live-tools/blob/main/API.md)

This directory packages the csv route from the shared Python backend as an independent service. The public deployment runs the shared handler. The original application and its standalone examples are preserved separately.

Run from this directory with Python 3.13. Use `python -m unittest discover` for local tests and `python server.py` to start a loopback server on port 8765. Send JSON to `POST /api/index` on that server. The optional Vercel project root for a standalone API is this directory.

```json
{
  "app": "csv",
  "csv": "Name,Mail\nA,a@example.org\nB,a@example.org"
}
```

This endpoint processes inputs in memory. No database or external API key is required.

The issues array identifies duplicate source records and discarded contact fields. Dates and common ID columns are excluded from automatic phone matching. Review suggestions before exporting.

## Document review

The [hosted CSV importer](https://rahul-live-tools.vercel.app/csv/) also searches text PDFs and CSVs, extracts labeled invoice fields and checks supplier, duplicate numbers, arithmetic and purchase order totals in the browser. See the [format, limitations and tests](https://github.com/soulrahulrk/rahul-live-tools#document-review-in-csv-importer) and [matching logic](https://github.com/soulrahulrk/rahul-live-tools/blob/main/web/invoices.mjs). This standalone Python package handles contact imports. The document panel runs separately on the client.
