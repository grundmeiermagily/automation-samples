// SPDX-License-Identifier: Apache-2.0
// Build a separate copy from exactly three notes. No account or external model is needed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const base = mkdtempSync(join(tmpdir(), 'supplier-demo-'));
const output = join(base, 'evidence');
console.log('Output directory:', output);
const bin = (name, file) => join(root, 'node_modules', '@knolo', name, 'bin', file + '.mjs');
const box = bin('box','knolo-box'), cli = bin('cli','knolo'), mcp = bin('mcp','knolo-mcp');
const env = { HOME: base, USERPROFILE: base, TMPDIR: base, TEMP: base, TMP: base };
if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
const run = (tool, ...args) => execFileSync(process.execPath, [tool, ...args], {
  cwd: base, env, timeout: 30000, encoding: 'utf8'
});
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const queries = {bridge:'balancebridge', collision:'duphold', credit:'credittrace'};

for (const dir of ['inputs','empty','audit','evidence']) mkdirSync(join(base, dir));
for (const name of Object.keys(queries)) {
  const dir = join(base, 'inputs', name);
  mkdirSync(dir);
  copyFileSync(join(root, 'notes', name + '.md'), join(dir, 'SKILL.md'));
}
const config = join(base, 'box.config.json');
run(box,'init','--config',config,'--skills',join(base,'inputs'),'--managed-skills',join(base,'empty'),'--agent','publisher');
run(box,'build','--config',config);
const boxDir = join(base,'.knolo','box');
const pin = json(join(boxDir, 'pins.json')).scopes.skills;
run(box,'export','--config',config,'--out',output,'--license','Apache-2.0');
const image = join(output, 'skills.v5');
const bytes = readFileSync(image);
assert.equal(sha(bytes), pin.sha256);
for (const forbidden of [base, root, homedir()]) {
  for (const s of [forbidden, forbidden.replaceAll('\\','/')]) {
    if (s.length > 3) assert(!bytes.includes(s), 'Local path in image');
  }
}
run(cli,'verify',image);
save(join(output, 'pin.json'), {sha256:pin.sha256, stateRoot:pin.stateRoot});
const mount = join(base, 'receiver.json');
run(cli,'mount','add','sha256:' + pin.sha256,'--path',image,'--policy',join(boxDir,'policy.json'),
    '--config',mount,'--id','skills','--agent','reviewer','--audit-dir',join(base,'audit'));
const server = spawn(process.execPath,[mcp,'--config',mount],{cwd:base,env,stdio:['pipe','pipe','inherit']});
const channel = createInterface({input:server.stdout});
const replies = channel[Symbol.asyncIterator]();
const send = value => server.stdin.write(JSON.stringify({jsonrpc:'2.0',...value})+'\n');
let id=0;
async function rpc(method, params) {
  send({id:++id,method,params});
  while (true) {
    const line = await replies.next();
    assert(!line.done, 'MCP closed without a result');
    const response = JSON.parse(line.value);
    if (response.id !== id) continue;
    assert(!response.error,JSON.stringify(response.error));
    assert(!response.result.isError,JSON.stringify(response.result.content));
    return response.result;
  }
}
const timer = setTimeout(()=>server.kill(),60000);
try {
  await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'supplier-review',version:'1.0.0'}});
  send({method:'notifications/initialized'});
  for (const [name, query] of Object.entries(queries)) {
    const {structuredContent: result} = await rpc('tools/call',{name:'knolo_search',arguments:{query,limit:3}});
    assert.equal(result.hits.length,1);
    const hit = result.hits[0];
    assert.equal(result.receipts.length, 1);
    assert.match(hit.receiptId,/^qr_[a-z0-9]+$/);
    assert.equal(result.receipts[0].receiptId, hit.receiptId);
    assert.equal(hit.stateRoot, pin.stateRoot);
    assert(hit.excerpt.toLowerCase().includes(query));
    const bundle = join(output,name+'.receipt.json');
    run(cli,'receipt','export',hit.receiptId,'--config',mount,'--out',bundle,'--redact');
    for (const operation of ['verify','cite']) {
      const text = run(cli,'receipt',operation,bundle,'--pack',image);
      writeFileSync(join(output,name+'.'+operation+'.json'),text,{flag:'wx'});
    }
    console.log(query, '1 hit, verified and cited');
  }
} finally {
  clearTimeout(timer);
  channel.close();
  server.stdin.end();
  server.kill();
}
