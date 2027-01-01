import { test } from 'node:test';
import assert from 'node:assert/strict';
import gateway from '../worker/federated-mcp-worker.mjs';
import { dispatchAgent } from '../worker/evidence-agent.mjs';
import catalogue from '../views/catalogue.json' with { type: 'json' };

const origin = 'https://mcp.lankaatlas.org';
function rpc(text) {
  return { jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {
    message: { messageId: 'test', role: 'ROLE_USER', parts: [{ text }] },
  } };
}
function post(body, version = '1.0') {
  return gateway.fetch(new Request(origin + '/a2a', { method: 'POST',
    headers: { 'content-type': 'application/json', 'a2a-version': version }, body: JSON.stringify(body) }));
}

test('A2A card examples work with anonymous SendMessage and no state', async () => {
  const card = await (await gateway.fetch(new Request(origin + '/.well-known/agent-card.json'))).json();
  assert.equal(card.supportedInterfaces[0].url, origin + '/a2a');
  for (const text of card.skills[0].examples) {
    const res = await post(rpc(text));
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const { result: { message } } = await res.json();
    assert.equal(message.role, 'ROLE_AGENT');
    assert.match(message.parts[0].text, /SHA-256/);
    assert.ok(message.messageId && message.contextId);
  }
});

test('Compare pinned sources without merging conflicting estimates or canon and translation', () => {
  const audit = text => dispatchAgent(rpc(text), '1.0').result.message.parts[0].text;
  assert.match(audit('lanka:reign/vasabha'), /Date disagreement.*66–110 CE.*67–111 CE/);
  assert.match(audit('lanka:reign/mahasena'), /Matching estimates/);
  assert.match(audit('lanka:reign/vijaya'), /Insufficient paired/);
  const shared = audit('dhamma:concept/ahirika dhamma:tipitaka/dhp244');
  assert.match(shared, /shared by all requested records: [1-9]/);
  assert.match(shared, /\[Canon\]/);
  assert.match(shared, /\[Translation\]/);
  assert.doesNotMatch(audit('lanka:site/unknown_id'), /unknown_id|https?:\/\/maps/);
});

test('Every catalogue URN resolves to a bounded citation receipt', () => {
  for (const row of catalogue.rows) {
    const text = dispatchAgent(rpc(row.urn), '1.0').result.message.parts[0].text;
    assert.ok(text.includes(row.urn) && text.includes(catalogue.sources[row.source].sha256));
    assert.ok(Buffer.byteLength(text) < 12000);
    assert.doesNotMatch(text, /waha\x72aka|\.internal\b|undefined/i);
  }
});

test('A2A rejects unsafe input, oversized bodies, unsupported versions and streaming', async () => {
  const code = async (body, version) => (await (await post(body, version)).json()).error.code;
  assert.equal(await code(rpc('x'), '0.3'), -32009);
  assert.equal(await code({ ...rpc('x'), method: 'SendStreamingMessage' }), -32004);
  assert.equal(await code(rpc('https://example.com')), -32602);
  assert.equal(await code(rpc('lanka:site/../../test')), -32602);
  assert.equal(await code(rpc('lanka:site/a '.repeat(4))), -32602);
  const request = rpc('lanka:reign/vasabha');
  request.params.message.parts[0].url = 'https://example.com';
  assert.equal(await code(request), -32005);
  assert.equal((await post(rpc('a'.repeat(17000)))).status, 413);
  assert.equal((await gateway.fetch(new Request(origin + '/a2a'))).status, 405);
});
