import test from 'node:test';
import assert from 'node:assert/strict';
import { createFederatedMcpHandler, CORE_TOOLS } from '../worker/federated-mcp-worker.mjs';
import { scanForPrivateBoundaryLeaks } from '../src/ecosystem-audit.mjs';

const VALID_SHA = 'b'.repeat(64);

test('federated MCP Worker serves 200 OK on both /health and /healthz', async () => {
  const handler = createFederatedMcpHandler();
  for (const path of ['/', '/health', '/healthz']) {
    const res = await handler(new Request(`https://mcp.lankaatlas.org${path}`, { method: 'GET' }), {
      LANKA_MCP_UPSTREAM: 'https://example.invalid/lanka',
      DHAMMA_MCP_UPSTREAM: 'https://example.invalid/dhamma',
    });
    assert.equal(res.status, 200, `Expected 200 on ${path}`);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.ok, true);
    assert.equal(body.core_tool_count, CORE_TOOLS.length);
    assert.equal(body.upstreams_configured.lanka, true);
    assert.equal(body.upstreams_configured.dhamma, true);
  }
});

test('federated /mcp handles initialize, tools/list, resolve_urn, and validate_evidence_envelope', async () => {
  const handler = createFederatedMcpHandler();

  const listRes = await handler(
    new Request('https://mcp.lankaatlas.org/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
  );
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.result.tools.length, CORE_TOOLS.length);
  assert.ok(listJson.result.tools.some((t) => t.name === 'get_evidence_taxonomy'));
  assert.equal(listRes.headers.get('x-content-type-options'), 'nosniff');
  assert.match(listRes.headers.get('strict-transport-security') || '', /max-age=31536000/);

  const wellKnown = await handler(new Request('https://mcp.lankaatlas.org/.well-known/mcp.json', { method: 'GET' }));
  assert.equal(wellKnown.status, 200);
  const manifest = await wellKnown.json();
  assert.equal(manifest.name, 'org.lankaatlas/lankaatlas-federated-mcp');
  assert.equal(manifest.serverInfo.name, 'lankaatlas-federated-mcp');
  assert.equal(manifest.transport, 'streamable-http');
  assert.equal(manifest.authentication.required, false);
  assert.equal(manifest.endpoints.length, 5);
  assert.match(wellKnown.headers.get('link') || '', /rel="api-catalog"/);
  assert.equal(scanForPrivateBoundaryLeaks(JSON.stringify(manifest)).clean, true);

  const serverCard = await handler(new Request('https://mcp.lankaatlas.org/.well-known/mcp/server-card.json', { method: 'GET' }));
  assert.equal(serverCard.status, 200);
  const card = await serverCard.json();
  assert.equal(card.name, manifest.name);
  assert.equal(card.version, manifest.serverInfo.version);
  assert.equal(card.remotes[0].url, manifest.endpoints[0].url);
  assert.ok(!JSON.stringify(manifest).toLowerCase().includes('puredhamma'));
  assert.deepEqual(await (await handler(new Request('https://mcp.lankaatlas.org/mcp/server-card'))).json(), card);

  const taxRes = await handler(
    new Request('https://mcp.lankaatlas.org/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 20,
        method: 'tools/call',
        params: { name: 'get_evidence_taxonomy', arguments: {} },
      }),
    })
  );
  assert.equal(taxRes.status, 200);
  const taxPayload = JSON.parse((await taxRes.json()).result.content[0].text);
  assert.equal(taxPayload.evidence_classes.length, 11);

  const urnRes = await handler(
    new Request('https://mcp.lankaatlas.org/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'resolve_urn', arguments: { urn: 'lanka:inscription/lk_vallipuram' } },
      }),
    })
  );
  assert.equal(urnRes.status, 200);
  const urnPayload = JSON.parse((await urnRes.json()).result.content[0].text);
  assert.equal(urnPayload.domain, 'maps.lankaatlas.org');
  assert.equal(urnPayload.mcpRoute, 'https://mcp.lankaatlas.org/inscriptions/mcp');

  const envRes = await handler(
    new Request('https://mcp.lankaatlas.org/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'validate_evidence_envelope',
          arguments: {
            envelope: {
              schema_version: 1,
              claim_id: 'claim:test-mcp-01',
              subject_urn: 'lanka:inscription/lk_vallipuram',
              predicate: 'script_period',
              object_value: 'Later Brahmi (1st-2nd c. CE)',
              epistemic_tier: 'primary_source',
              verification_status: 'verified',
              quote_free: true,
              source_receipts: [
                {
                  edition_id: 'siddham-ob03160',
                  locator: 'OB03160',
                  source_url: 'https://lankaatlas.org/',
                  sha256: VALID_SHA,
                  witness_tier: 'primary_source',
                },
              ],
            },
          },
        },
      }),
    })
  );
  assert.equal(envRes.status, 200);
  const envPayload = JSON.parse((await envRes.json()).result.content[0].text);
  assert.equal(envPayload.valid, true);
});

test('federated Worker proxies /lanka/mcp, /api/mcp, and /dhamma/mcp and fails closed when unconfigured', async () => {
  const seen = [];
  const mockFetch = async (url, init) => {
    seen.push({ url, body: init.body });
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 9, result: { upstream: url } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  const handler = createFederatedMcpHandler({ fetchImpl: mockFetch });
  const env = {
    LANKA_MCP_UPSTREAM: 'https://upstream.local/lanka',
    DHAMMA_MCP_UPSTREAM: 'https://upstream.local/dhamma',
  };

  for (const [path, expectedRoute, expectedUrl] of [
    ['/lanka/mcp', 'lanka', 'https://upstream.local/lanka'],
    ['/api/mcp', 'lanka', 'https://upstream.local/lanka'],
    ['/dhamma/mcp', 'dhamma', 'https://upstream.local/dhamma'],
  ]) {
    const res = await handler(
      new Request(`https://mcp.lankaatlas.org${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/list' }),
      }),
      env
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-lankaatlas-federated-route'), expectedRoute);
    const data = await res.json();
    assert.equal(data.result.upstream, expectedUrl);
  }
  assert.equal(seen.length, 3);

  // Unconfigured upstream fails closed with 503
  const missing = await handler(
    new Request('https://mcp.lankaatlas.org/dhamma/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    }),
    {}
  );
  assert.equal(missing.status, 503);

  // Oversized body (>16 KiB) rejected with 413
  const oversized = await handler(
    new Request('https://mcp.lankaatlas.org/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'x', params: { pad: 'a'.repeat(17000) } }),
    })
  );
  assert.equal(oversized.status, 413);
});

test('federated Worker prefers Cloudflare Service Bindings when configured', async () => {
  const handler = createFederatedMcpHandler();
  const bindingCalls = [];
  const env = {
    LANKA_MCP: {
      fetch: async (req) => {
        bindingCalls.push(new URL(req.url).pathname);
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { via: 'lanka_binding' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      },
    },
    DHAMMA_MCP: {
      fetch: async (req) => {
        bindingCalls.push(new URL(req.url).pathname);
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: 2, result: { via: 'dhamma_binding' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      },
    },
  };

  const health = await (await handler(new Request('https://mcp.lankaatlas.org/health'), env)).json();
  assert.deepEqual(health.transport_mode, {
    lanka: 'service_binding',
    dhamma: 'service_binding',
    inscriptions: 'unconfigured', chronicles: 'unconfigured',
  });

  const lankaRes = await (
    await handler(
      new Request('https://mcp.lankaatlas.org/api/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      }),
      env
    )
  ).json();
  assert.equal(lankaRes.result.via, 'lanka_binding');

  const dhammaRes = await (
    await handler(
      new Request('https://mcp.lankaatlas.org/dhamma/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      }),
      env
    )
  ).json();
  assert.equal(dhammaRes.result.via, 'dhamma_binding');
  assert.deepEqual(bindingCalls, ['/api/mcp', '/mcp']);
});
