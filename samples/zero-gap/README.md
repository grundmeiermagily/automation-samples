# Both statements close at $1,130. Can the agent sign off?

**Hold for two documents.** The supplier lists a second $230 invoice line and a $230 credit missing from accounts payable (AP). A bot that checks only the closing difference will miss both. This fictional January exercise pairs a rule lookup with each exception so a reviewer can ask for the right evidence.

| Supplier minus AP, USD | Supplier | AP | Gap | What to check | Knolo search |
| --- | ---: | ---: | ---: | --- | --- |
| Opening | 1,000 | 1,000 | 0 | Prior close | [balancebridge](notes/bridge.md) |
| INV-17 | 460 | 230 | +230 | Keep all three rows until the invoices and receipts identify the charges | [duphold](notes/collision.md) |
| CR-06 | −230 | 0 | −230 | Find the credit memo and check the posting period | [credittrace](notes/credit.md) |
| PAY-22 | −100 | −100 | 0 | One matching payment | |
| **Closing** | **1,130** | **1,130** | **0** | **HOLD** | |

For CR-06 the AP column shows the contribution of an absent row. No zero-dollar credit was posted. Repeated references alone cannot establish which charge, if any, is wrong.

## Try the two checks

Run from this directory with Node.js 22 or 24. The first command uses only built-in modules.

```sh
node check.mjs
pnpm install --ignore-scripts --frozen-lockfile
node replay.mjs
```

1. **Check the rows.** [Six source rows](case.json) use signed integer cents for one supplier, period and currency. [check.mjs](check.mjs) keeps source IDs and tests six cases, including a clean control, a broken closing total, and duplicate references on both sides with identical amounts. Only the clean control clears. The matching rules are specific to this exercise.
2. **Check the citations.** [replay.mjs](replay.mjs) routes each exception to a rule. It runs the official CLI on all three saved receipts and checks their query plans, returned objects, receipt IDs and citation digests. It also tries a genuine credit receipt for the invoice question. That lookup verifies on its own but fails the question check.

The receipts establish which rules were retrieved from these bytes. The numerical result comes from the fixture and code. Neither establishes that any invoice is payable.

## Inspect or reproduce the lookup

The [pinned V5 image](evidence/skills.v5) contains only the three original rule notes. All queries ran through a local stdio MCP server. Caller information was removed on export.

| Rule | Exported bundle | CLI verify | CLI cite |
| --- | --- | --- | --- |
| Closing | [receipt](evidence/bridge.receipt.json) | [verify](evidence/bridge.verify.json) | [cite](evidence/bridge.cite.json) |
| Repeated invoice | [receipt](evidence/collision.receipt.json) | [verify](evidence/collision.verify.json) | [cite](evidence/collision.cite.json) |
| Missing credit | [receipt](evidence/credit.receipt.json) | [verify](evidence/credit.verify.json) | [cite](evidence/credit.cite.json) |

```text
sha256     1d8e68ed30e4b8997540d009c57e42504636c0a53f04c5ce5394a0bd42f73fc0
stateRoot  sha256-f37f188d591b4ba8bd4667fb380fd29119a584e5232f0e1e8c1842815a364ada
```

To verify one receipt or run the three searches again after installation:

```sh
pnpm exec knolo receipt verify evidence/bridge.receipt.json --pack evidence/skills.v5
pnpm exec knolo receipt cite evidence/bridge.receipt.json --pack evidence/skills.v5
node build.mjs
```

[build.mjs](build.mjs) copies only the three named notes into a fresh temporary directory. It builds and exports an image, pins a separate receiver, searches over MCP and runs receipt export, verify and cite. The path to the new evidence is printed. Fresh queries have new IDs and timestamps. The committed bundle remains available for exact replay. No model, hosted index or financial account is needed.

## Provenance

Created for [Knolo challenge #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). OpenAI Codex generated the fictional data, wrote the notes and code, and ran the tests for the entrant. The entrant authorized publication and takes responsibility for this contribution. [Apache-2.0](LICENSE) covers this directory only. Other repository samples are outside this grant.
