import test from 'node:test';
import assert from 'node:assert/strict';
import { createOpenApiHandler } from '../api/open-api-worker.mjs';

test('api.lankaatlas.org Open API Worker serves catalog, JSON Schema, URN resolver, and inscriptions', async () => {
  const handler = createOpenApiHandler();
  const mockEnv = {
    INSCRIPTION_MCP: {
      fetch: async () =>
        new Response(JSON.stringify({ count: 18, inscriptions: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    },
  };

  const rootRes = await handler(new Request('https://api.lankaatlas.org/'), mockEnv);
  assert.equal(rootRes.status, 200);
  const rootBody = await rootRes.json();
  assert.equal(rootBody.service, 'lankaatlas-open-api');
  assert.ok(rootBody['@context'].prov);
  assert.ok(rootBody['@context'].crm);

  const schemaRes = await handler(
    new Request('https://api.lankaatlas.org/schema/evidence-envelope/v1.json'),
    mockEnv
  );
  assert.equal(schemaRes.status, 200);
  const schemaBody = await schemaRes.json();
  assert.equal(schemaBody.title, 'LankaAtlas Epistemic Evidence Envelope (v1)');

  const resolveRes = await handler(
    new Request('https://api.lankaatlas.org/resolve?urn=lanka:inscription/lk_vallipuram_epigraphy'),
    mockEnv
  );
  assert.equal(resolveRes.status, 200);
  const resolved = await resolveRes.json();
  assert.equal(resolved['@id'], 'lanka:inscription/lk_vallipuram_epigraphy');
  assert.equal(resolved.domain, 'maps.lankaatlas.org');

  const insRes = await handler(new Request('https://api.lankaatlas.org/inscriptions'), mockEnv);
  assert.equal(insRes.status, 200);
  const insBody = await insRes.json();
  assert.equal(insBody.count, 18);

  // Rejects POST (read-only)
  const postRes = await handler(new Request('https://api.lankaatlas.org/', { method: 'POST' }), mockEnv);
  assert.equal(postRes.status, 405);
});

test('REST discovery links match the public OpenAPI and retain CORS', async () => {
  for (const path of ['/', '/v1/openapi.json', '/llms.txt']) {
    const res = await createOpenApiHandler()(new Request('https://api.lankaatlas.org' + path));
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    for (const rel of ['api-catalog', 'service-desc', 'service-doc']) {
      assert.ok(res.headers.get('link').includes('rel="' + rel + '"'));
    }
  }
});
