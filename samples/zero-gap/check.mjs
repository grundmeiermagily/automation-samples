import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function checkedCents(value) {
  if (!Number.isSafeInteger(value)) throw new TypeError('Amounts must be safe integers in cents.');
  return value;
}

function sumCents(values) {
  return values.reduce((total, value) => checkedCents(total + checkedCents(value)), 0);
}

function balanceControl({ openingCents, reportedClosingCents, rows }) {
  const movementCents = sumCents(rows.map(row => row.amountCents));
  const calculatedClosingCents = sumCents([openingCents, movementCents]);
  const residualCents = checkedCents(reportedClosingCents) - calculatedClosingCents;
  return { openingCents, movementCents, calculatedClosingCents, reportedClosingCents,
    residualCents: checkedCents(residualCents) };
}

function compareDocuments(groups, side, rows, seenIds) {
  for (const { sourceId, reference, kind, amountCents } of rows) {
    if (!sourceId || seenIds.has(sourceId)) throw new Error('Source row IDs must be present and unique.');
    seenIds.add(sourceId);
    if (!reference || !['invoice', 'credit', 'payment'].includes(kind)) {
      throw new Error('Each source row needs a reference and a supported document kind.');
    }
    if (!groups.has(reference)) groups.set(reference, { supplier: [], ap: [] });
    groups.get(reference)[side].push({ sourceId, kind, amountCents });
  }
}

function reviewReference(reference, { supplier, ap }) {
  const [statement] = supplier;
  const [ledger] = ap;
  let status = 'MATCHED';
  if (supplier.length > 1 || ap.length > 1) status = 'DUPLICATE_REFERENCE';
  else if (!ledger) status = 'SUPPLIER_ONLY';
  else if (!statement) status = 'AP_ONLY';
  else if (statement.kind !== ledger.kind) status = 'DOCUMENT_KIND_MISMATCH';
  else if (statement.amountCents !== ledger.amountCents) status = 'AMOUNT_MISMATCH';

  const supplierCents = sumCents(supplier.map(row => row.amountCents));
  const apCents = sumCents(ap.map(row => row.amountCents));
  const orderById = (left, right) => {
    if (left.sourceId === right.sourceId) return 0;
    return left.sourceId < right.sourceId ? -1 : 1;
  };
  return {
    reference, status, supplierRows: supplier.sort(orderById), apRows: ap.sort(orderById),
    supplierCents, apCents, differenceCents: checkedCents(supplierCents - apCents),
  };
}

export function reconcile(data) {
  if (data.currency !== 'USD') throw new Error('This example accepts one currency: USD.');
  const supplier = balanceControl(data.supplier);
  const ap = balanceControl(data.ap);
  const groups = new Map();
  const seenIds = new Set();
  compareDocuments(groups, 'supplier', data.supplier.rows, seenIds);
  compareDocuments(groups, 'ap', data.ap.rows, seenIds);
  const documents = [...groups.keys()].sort().map(reference => reviewReference(reference, groups.get(reference)));
  const exceptions = documents.filter(document => document.status !== 'MATCHED');

  // Differences are supplier minus AP. A net zero can contain offsetting exceptions.
  const openingDifferenceCents = checkedCents(supplier.openingCents - ap.openingCents);
  const reportedClosingDifferenceCents = checkedCents(supplier.reportedClosingCents - ap.reportedClosingCents);
  const unresolvedMovementCents = sumCents(exceptions.map(document => document.differenceCents));
  const explainedClosingDifferenceCents = sumCents([openingDifferenceCents, unresolvedMovementCents]);
  const unexplainedClosingDifferenceCents = checkedCents(reportedClosingDifferenceCents - explainedClosingDifferenceCents);
  const controlsPass = supplier.residualCents === 0 && ap.residualCents === 0 && unexplainedClosingDifferenceCents === 0;
  const holdReasons = [];
  if (!controlsPass) holdReasons.push('BALANCE_CONTROL_FAILURE');
  if (openingDifferenceCents !== 0) holdReasons.push('OPENING_DIFFERENCE');
  if (exceptions.length > 0) holdReasons.push('DOCUMENT_EXCEPTIONS');

  return {
    period: data.period, currency: data.currency,
    decision: holdReasons.length ? 'HOLD' : 'CLEAR', holdReasons,
    balances: {
      status: controlsPass ? 'PASS' : 'FAIL', supplier, ap, openingDifferenceCents,
      unresolvedMovementCents, explainedClosingDifferenceCents,
      reportedClosingDifferenceCents, unexplainedClosingDifferenceCents,
    },
    documents, exceptions,
  };
}

function checkExamples() {
  const data = JSON.parse(readFileSync(new URL('./case.json', import.meta.url), 'utf8'));
  const result = reconcile(data);
  assert.equal(result.balances.status, 'PASS');
  assert.equal(result.balances.supplier.calculatedClosingCents, 113000);
  assert.equal(result.balances.ap.calculatedClosingCents, 113000);
  assert.equal(result.balances.reportedClosingDifferenceCents, 0);
  assert.equal(result.balances.unexplainedClosingDifferenceCents, 0);
  assert.equal(result.balances.unresolvedMovementCents, 0);
  assert.equal(result.decision, 'HOLD');
  assert.deepEqual(result.holdReasons, ['DOCUMENT_EXCEPTIONS']);
  assert.deepEqual(result.exceptions.map(item => [item.reference, item.status, item.differenceCents]), [
    ['CR-06', 'SUPPLIER_ONLY', -23000], ['INV-17', 'DUPLICATE_REFERENCE', 23000],
  ]);
  const duplicate = result.exceptions[1];
  assert.deepEqual(duplicate.supplierRows.map(row => row.sourceId), ['ST-01', 'ST-02']);
  assert.deepEqual(duplicate.apRows.map(row => row.sourceId), ['AP-01']);
  assert.equal(result.documents.find(item => item.reference === 'PAY-22').status, 'MATCHED');

  const clean = structuredClone(data);
  clean.supplier.rows = clean.supplier.rows.filter(row => ['ST-01', 'ST-04'].includes(row.sourceId));
  const cleanResult = reconcile(clean);
  assert.equal(cleanResult.decision, 'CLEAR');
  assert.equal(cleanResult.balances.status, 'PASS');
  assert.deepEqual(cleanResult.documents.map(item => item.status), ['MATCHED', 'MATCHED']);
  assert.deepEqual(cleanResult.exceptions, []);

  const badControl = structuredClone(clean);
  badControl.supplier.reportedClosingCents += 1;
  const failed = reconcile(badControl);
  assert.equal(failed.decision, 'HOLD');
  assert.equal(failed.balances.status, 'FAIL');
  assert.equal(failed.balances.supplier.residualCents, 1);
  assert.equal(failed.balances.unexplainedClosingDifferenceCents, 1);
  badControl.ap.reportedClosingCents += 1;
  const equalButWrong = reconcile(badControl);
  assert.equal(equalButWrong.balances.unexplainedClosingDifferenceCents, 0);
  assert.equal(equalButWrong.balances.status, 'FAIL');
  assert.equal(equalButWrong.decision, 'HOLD');

  const reversed = structuredClone(data);
  reversed.supplier.rows.reverse();
  reversed.ap.rows.reverse();
  assert.deepEqual(reconcile(reversed), result);

  const opening = structuredClone(clean);
  opening.supplier.openingCents += 500;
  opening.supplier.reportedClosingCents += 500;
  const openingResult = reconcile(opening);
  assert.equal(openingResult.balances.status, 'PASS');
  assert.equal(openingResult.balances.openingDifferenceCents, 500);
  assert.equal(openingResult.balances.explainedClosingDifferenceCents, 500);
  assert.equal(openingResult.balances.unexplainedClosingDifferenceCents, 0);
  assert.equal(openingResult.decision, 'HOLD');
  assert.deepEqual(openingResult.holdReasons, ['OPENING_DIFFERENCE']);

  const duplicateBoth = structuredClone(clean);
  duplicateBoth.supplier.rows.push({ ...duplicateBoth.supplier.rows[0], sourceId: 'ST-05' });
  duplicateBoth.ap.rows.push({ ...duplicateBoth.ap.rows[0], sourceId: 'AP-03' });
  duplicateBoth.supplier.reportedClosingCents += 23000;
  duplicateBoth.ap.reportedClosingCents += 23000;
  const duplicateResult = reconcile(duplicateBoth);
  assert.equal(duplicateResult.balances.status, 'PASS');
  assert.equal(duplicateResult.decision, 'HOLD');
  assert.equal(duplicateResult.exceptions.length, 1);
  assert.equal(duplicateResult.exceptions[0].status, 'DUPLICATE_REFERENCE');
  assert.equal(duplicateResult.exceptions[0].differenceCents, 0);
  assert.equal(duplicateResult.exceptions[0].supplierRows.length, 2);
  assert.equal(duplicateResult.exceptions[0].apRows.length, 2);

  console.log('PASS: six scenarios (zero-gap hold, clean match, bad controls, row order, opening gap, equal duplicates).');
  console.log(`${result.period} ${result.currency}: balance controls ${result.balances.status}, decision ${result.decision}.`);
  console.log(`Reported closings: supplier ${result.balances.supplier.reportedClosingCents} cents, AP ${result.balances.ap.reportedClosingCents} cents. Unexplained difference: ${result.balances.unexplainedClosingDifferenceCents} cents.`);
  for (const { reference, status, differenceCents } of result.exceptions) {
    console.log(`${reference}: ${status}, difference ${differenceCents} cents.`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) checkExamples();
