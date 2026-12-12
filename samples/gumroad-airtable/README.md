# Gumroad sales into Airtable

**Local acceptance passed.** Two sales from the same buyer produced 2 destination records totaling **USD 52.45**. Each kept its original record ID through replay and recovery.

| Delivery | Destination response | Records after read-back | Sales pending retry |
|---|---|---:|---:|
| First sale | Created | 1 | 0 |
| Replay the first sale | Updated | 1 | 0 |
| Second sale, write fails | HTTP 503 | 1 | 1 |
| Retry, response lost after commit | No acknowledgement | 2 | 1 |
| Retry from the reopened queue | Updated | 2 | 0 |

### Final destination read-back

| Sale ID | Buyer email | Sold at (UTC) | Product ID | Amount (USD) |
|---|---|---|---|---:|
| demo-sale-101 | buyer@example.test | 2026-11-04 09:15:00 | demo-notebook | 19.95 |
| demo-sale-102 | buyer@example.test | 2026-11-06 16:40:00 | demo-templates | 32.50 |

### Reproduce

Run `python verify_sales.py` in this folder (Python 3.9+, standard library). It uses two synthetic Gumroad Sales v2 records, a fresh SQLite retry queue and a local HTTP server. Each step reads the destination back. A failed assertion exits with an error.

The fixture uses USD `price` in cents, `id`, `created_at`, `email` and `product_id`. The sample Airtable table uses a single-line text field named **Gumroad sale ID** as its merge key. The request is a PATCH with `performUpsert.fieldsToMergeOn`. [Gumroad sale fields](https://github.com/antiwork/gumroad/blob/main/app/models/purchase.rb#L970-L1025) · [Airtable upsert contract](https://airtable.com/developers/web/api/update-multiple-records)

**Live acceptance remains open.** A seller-authorized test sale and read-back in the buyer's Airtable base would verify credentials, field types and the live trigger. This run used synthetic records and localhost only.
