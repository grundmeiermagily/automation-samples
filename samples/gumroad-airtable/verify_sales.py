"""Run a local Gumroad Sales v2 → Airtable upsert acceptance test. Python 3.9+, standard library."""
import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from decimal import Decimal
from http.client import HTTPConnection, RemoteDisconnected
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

TABLE_PATH = "/v0/appDemo/Sales"
KEY = "Gumroad sale ID"
SALES_PAGE = {"success": True, "sales": [
    {"id": "demo-sale-101", "email": "buyer@example.test", "created_at": "2026-11-04T09:15:00Z",
     "product_id": "demo-notebook", "currency": "usd", "price": 1995},
    {"id": "demo-sale-102", "email": "buyer@example.test", "created_at": "2026-11-06T16:40:00Z",
     "product_id": "demo-templates", "currency": "usd", "price": 3250},
]}


def stage(db, sale):
    if sale["currency"].lower() != "usd" or type(sale["price"]) is not int or not sale["id"]:
        raise ValueError("This fixture expects a USD sale with an ID and an integer price in cents.")
    ts = datetime.fromisoformat(sale["created_at"].replace("Z", "+00:00"))
    if ts.tzinfo is None:
        raise ValueError("A timezone is required.")
    fields = {KEY: sale["id"], "Buyer email": sale["email"], "Product ID": sale["product_id"],
              "Sold at": ts.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
              "Sale amount (USD)": float(Decimal(sale["price"]).scaleb(-2))}
    with db:
        db.execute("INSERT OR IGNORE INTO pending VALUES (?,?)", (sale["id"], json.dumps(fields)))


def request(port, method, payload=None):
    with closing(HTTPConnection("127.0.0.1", port, timeout=5)) as client:
        client.request(method, TABLE_PATH, json.dumps(payload) if payload else None,
                       {"Content-Type": "application/json"})
        reply = client.getresponse()
        return reply.status, json.loads(reply.read())


def deliver_one(db, port):
    sale_id, fields = db.execute("SELECT sale_id, fields FROM pending ORDER BY rowid LIMIT 1").fetchone()
    body = {"performUpsert": {"fieldsToMergeOn": [KEY]}, "records": [{"fields": json.loads(fields)}]}
    try:
        code, reply = request(port, "PATCH", body)
    except (RemoteDisconnected, TimeoutError, ConnectionResetError):
        return "No acknowledgement"
    if code >= 500 or code == 429:
        return f"HTTP {code}"
    if code != 200 or len(reply["records"]) != 1:
        raise ValueError(f"Destination rejected the write ({code}).")
    record = reply["records"][0]
    if record["fields"].get(KEY) != sale_id or not record["id"]:
        raise ValueError("Unexpected record acknowledgement.")
    with db:
        db.execute("DELETE FROM pending WHERE sale_id=?", (sale_id,))
    return "Created" if record["id"] in reply["createdRecords"] else "Updated"


class LocalAirtable(BaseHTTPRequestHandler):
    """Independent localhost destination. Implements only the two operations used in the test."""
    def log_message(self, *args):
        pass

    def reply(self, code, body):
        encoded = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        if self.path != TABLE_PATH:
            return self.reply(404, {})
        self.reply(200, {"records": list(self.server.records.values())})

    def do_PATCH(self):
        if self.path != TABLE_PATH:
            return self.reply(404, {})
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if body.get("performUpsert") != {"fieldsToMergeOn": [KEY]} or len(body.get("records", [])) != 1:
            return self.reply(422, {"error": "Expected a single-record sale-ID upsert"})
        fail, self.server.fail = self.server.fail, None
        if fail == "before":
            return self.reply(503, {"error": "Synthetic temporary failure"})
        fields = body["records"][0]["fields"]
        records = self.server.records
        sale_id = fields[KEY]
        fresh = sale_id not in records
        if fresh:
            records[sale_id] = {"id": f"recDemo{len(records) + 1:02d}", "fields": {}}
        record = records[sale_id]
        record["fields"].update(fields)
        if fail == "after":
            self.close_connection = True  # Commit succeeded; caller receives no response.
            return
        self.reply(200, {"records": [record], "createdRecords": [record["id"]] if fresh else [],
                         "updatedRecords": [] if fresh else [record["id"]]})


def run(folder, server):
    path, port = Path(folder) / "outbox.sqlite", server.server_port
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE pending(sale_id TEXT PRIMARY KEY, fields TEXT NOT NULL)")
    checks = [
        ("First sale", 0, None, "Created", 1, 0),
        ("Replay the first sale", 0, None, "Updated", 1, 0),
        ("Second sale, write fails", 1, "before", "HTTP 503", 1, 1),
        ("Retry, response lost after commit", None, "after", "No acknowledgement", 2, 1),
        ("Retry from the reopened queue", None, None, "Updated", 2, 0),
    ]
    steps, known_ids = [], {}
    for label, event, fault, expected, expected_rows, expected_pending in checks:
        # Reopen the disk-backed queue every step. A retry receives no new source event.
        with closing(sqlite3.connect(path)) as db:
            if event is not None:
                stage(db, SALES_PAGE["sales"][event])
            server.fail = fault
            outcome = deliver_one(db, port)
            pending = db.execute("SELECT count(*) FROM pending").fetchone()[0]
        code, snapshot = request(port, "GET")
        rows = snapshot["records"]
        ids = {r["fields"][KEY]: r["id"] for r in rows}
        if (outcome, len(rows), pending, code) != (expected, expected_rows, expected_pending, 200):
            raise AssertionError((label, outcome, rows, pending))
        if len(ids) != len(rows) or any(ids.get(k) != v for k, v in known_ids.items()):
            raise AssertionError("Record identity changed during replay or retry.")
        known_ids = ids
        steps.append((label, outcome, len(rows), pending))

    expected_fields = [
        ("demo-sale-101", "buyer@example.test", "2026-11-04T09:15:00.000Z", "demo-notebook", Decimal("19.95")),
        ("demo-sale-102", "buyer@example.test", "2026-11-06T16:40:00.000Z", "demo-templates", Decimal("32.50")),
    ]
    observed = [(f[KEY], f["Buyer email"], f["Sold at"], f["Product ID"], Decimal(str(f["Sale amount (USD)"])))
                for f in (r["fields"] for r in rows)]
    if sorted(observed) != expected_fields:
        raise AssertionError("Source-to-destination field comparison failed.")
    return steps, sorted(observed)


def report(steps, records):
    total = sum(r[-1] for r in records)
    lines = ["# Gumroad sales into Airtable", "",
             f"**Local acceptance passed.** Two sales from the same buyer produced {len(records)} destination records "
             f"totaling **USD {total:.2f}**. Each kept its original record ID through replay and recovery.", "",
             "| Delivery | Destination response | Records after read-back | Sales pending retry |",
             "|---|---|---:|---:|"]
    lines += [f"| {label} | {outcome} | {rows} | {pending} |" for label, outcome, rows, pending in steps]
    lines += ["", "### Final destination read-back", "",
              "| Sale ID | Buyer email | Sold at (UTC) | Product ID | Amount (USD) |", "|---|---|---|---|---:|"]
    lines += [f"| {sid} | {email} | {date[:10]} {date[11:19]} | {product} | {amount:.2f} |"
              for sid, email, date, product, amount in records]
    lines += ["", "### Reproduce", "",
              "Run `python verify_sales.py` in this folder (Python 3.9+, standard library). "
              "It uses two synthetic Gumroad Sales v2 records, a fresh SQLite retry queue and a local HTTP server. "
              "Each step reads the destination back. A failed assertion exits with an error.", "",
              "The fixture uses USD `price` in cents, `id`, `created_at`, `email` and `product_id`. "
              "The sample Airtable table uses a single-line text field named **Gumroad sale ID** as its merge key. "
              "The request is a PATCH with `performUpsert.fieldsToMergeOn`. "
              "[Gumroad sale fields](https://github.com/antiwork/gumroad/blob/main/app/models/purchase.rb#L970-L1025) "
              "· [Airtable upsert contract](https://airtable.com/developers/web/api/update-multiple-records)", "",
              "**Live acceptance remains open.** A seller-authorized test sale and read-back in the buyer's Airtable base "
              "would verify credentials, field types and the live trigger. This run used synthetic records and localhost only.", ""]
    return "\n".join(lines)


if __name__ == "__main__":
    with TemporaryDirectory(dir=Path(__file__).resolve().parent) as tmp, HTTPServer(("127.0.0.1", 0), LocalAirtable) as server:
        server.records, server.fail = {}, None
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            print(report(*run(tmp, server)))
        finally:
            server.shutdown()
            worker.join()
