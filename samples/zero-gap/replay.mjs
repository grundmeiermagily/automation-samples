// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reconcile } from './check.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const cli = join(root, 'node_modules', '@knolo', 'cli', 'bin', 'knolo.mjs');
const path = name => join(root, 'evidence', name);
const load = file => JSON.parse(readFileSync(file, 'utf8'));
const digest = data => createHash('sha256').update(data).digest('hex');
const image = readFileSync(path('skills.v5'));
const pin = load(path('pin.json'));
assert.equal(digest(image), pin.sha256);
const report = reconcile(load(join(root, 'case.json')));
assert.equal(report.decision, 'HOLD');
assert.equal(report.balances.status, 'PASS');
assert.equal(report.balances.reportedClosingDifferenceCents, 0);
const routes = {
  'DUPLICATE_REFERENCE': ['collision', 'duphold'],
  'SUPPLIER_ONLY': ['credit', 'credittrace'],
};

// A valid receipt for another question must never clear this review.
function bind(bundle, term) {
  const {receipt:r} = bundle;
  assert.equal(r.query, term, 'Wrong review question');
  assert.deepEqual(r.queryResult.plan.textQuery.terms, [{text:term,phrase:false}]);
  assert.equal(r.hitCount, 1);
  assert.equal(r.returned.length, 1);
  assert.equal(r.returned[0].objectId, r.queryResult.hits[0].objectId);
  assert.equal(r.authorization.decision, 'allow');
  assert.deepEqual(bundle.pack, {byteSha256:pin.sha256, stateRoot:pin.stateRoot});
  assert.equal(bundle.redacted.caller,true);
  return r.returned[0].objectId;
}

const questions = [['bridge','balancebridge','Closing balances']];
for (const exception of report.exceptions) {
  const route = routes[exception.status];
  assert(route, 'Unexpected exception in synthetic case');
  questions.push([...route, exception.reference + ' ' + exception.differenceCents + ' cents']);
}
assert.equal(questions.length, 3);
const objects = new Set();
for (const [name, term, label] of questions) {
  const file = path(name + '.receipt.json');
  const bundle = load(file);
  const note = readFileSync(join(root,'notes',name+'.md'), 'utf8').trim();
  assert(note.toLowerCase().includes(term) && image.includes(note), 'Note differs from pinned image');
  const verify = op => {
    const actual = JSON.parse(execFileSync(process.execPath,[cli,'receipt',op,file,'--pack',path('skills.v5')],
      {encoding:'utf8',timeout:20000}));
    assert.deepEqual(actual,load(path(name + '.' + op + '.json')));
    return actual;
  };
  const verified = verify('verify');
  assert.equal(verified.ok, true);
  assert.equal(verified.receiptId, bundle.receipt.receiptId);
  assert.equal(verified.integrity, 'record-and-replay');
  assert.equal(verified.decision, 'allow');
  const citation = verify('cite');
  assert.equal(citation.bundleSha256,'sha256-' + digest(readFileSync(file)));
  objects.add(bind(bundle,term));
  console.log(label, '->', term, '->', citation.bundleSha256);
}
assert.equal(objects.size, 3);
assert.throws(() => bind(load(path('credit.receipt.json')), 'duphold'), /Wrong review question/);
console.log('PASS: 3 separate rule hits. A valid credit receipt was rejected for the invoice check.');
console.log('HOLD: equal totals still leave two unresolved document groups.');
