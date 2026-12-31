/**
 * Zero-dependency Public Open API & URN/Schema Resolver Worker for api.lankaatlas.org.
 *
 * Endpoints:
 *   - GET /                                   -> Open API catalog & discovery links
 *   - GET /health, /healthz                   -> Health status
 *   - GET /schema/evidence-envelope/v1.json   -> JSON Schema Draft 2020-12 Epistemic Envelope
 *   - GET /urns                               -> Complete URN namespace registry
 *   - GET /resolve?urn=<urn>                  -> Deterministic URN resolver with PROV-O / CIDOC-CRM JSON-LD @context
 *   - GET /inscriptions                       -> Verified 18-specimen epigraphy dataset via INSCRIPTION_MCP Service Binding
 */

import evidenceEnvelopeSchema from '../schema/evidence-envelope.schema.json' with { type: 'json' };
import { URN_REGISTRY, resolveUrn } from '../src/urn.mjs';
import { EPISTEMIC_TIERS } from '../src/epistemic.mjs';

const CORS_HEADERS = Object.freeze({
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept',
  'cache-control': 'public, max-age=300',
});

const JSONLD_CONTEXT = Object.freeze({
  prov: 'http://www.w3.org/ns/prov#',
  crm: 'http://www.cidoc-crm.org/cidoc-crm/',
  schema: 'https://schema.org/',
  lanka: 'https://api.lankaatlas.org/ns/lanka#',
  dhamma: 'https://api.lankaatlas.org/ns/dhamma#',
});

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS, ...extraHeaders },
  });
}

export function createOpenApiHandler() {
  return async function handleRequest(request, env = {}) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Public Open API is read-only (GET only).' }, 405, { allow: 'GET, OPTIONS' });
    }

    if (url.pathname === '/health' || url.pathname === '/healthz') {
      return jsonResponse({
        service: 'lankaatlas-open-api',
        version: '0.1.0',
        status: 'ok',
        ok: true,
        inscriptions_binding: Boolean(env.INSCRIPTION_MCP),
      });
    }

    if (url.pathname === '/') {
      return jsonResponse({
        '@context': JSONLD_CONTEXT,
        service: 'lankaatlas-open-api',
        version: '0.1.0',
        organization: 'LankaAtlas',
        license: 'MIT',
        endpoints: {
          health: 'https://api.lankaatlas.org/health',
          evidence_envelope_schema: 'https://api.lankaatlas.org/schema/evidence-envelope/v1.json',
          urn_registry: 'https://api.lankaatlas.org/urns',
          urn_resolver: 'https://api.lankaatlas.org/resolve?urn=lanka:inscription/lk_vallipuram_epigraphy',
          inscriptions: 'https://api.lankaatlas.org/inscriptions',
          federated_mcp: 'https://mcp.lankaatlas.org/mcp',
        },
        epistemic_tiers: [...EPISTEMIC_TIERS],
      });
    }

    if (url.pathname === '/schema/evidence-envelope/v1.json') {
      return jsonResponse(evidenceEnvelopeSchema, 200, {
        'content-type': 'application/schema+json; charset=utf-8',
      });
    }

    if (url.pathname === '/urns') {
      const registry = {};
      for (const [key, spec] of Object.entries(URN_REGISTRY)) {
        registry[key] = {
          namespace: spec.namespace,
          kind: spec.kind,
          domain: spec.domain,
          repo: spec.repo,
          mcpRoute: spec.mcpRoute,
        };
      }
      return jsonResponse({ '@context': JSONLD_CONTEXT, count: Object.keys(registry).length, registry });
    }

    if (url.pathname === '/resolve') {
      const urn = url.searchParams.get('urn');
      if (!urn) {
        return jsonResponse({ error: 'Missing required query parameter "urn".' }, 400);
      }
      try {
        const resolved = resolveUrn(urn);
        return jsonResponse({
          '@context': JSONLD_CONTEXT,
          '@id': resolved.urn,
          ...resolved,
        });
      } catch (err) {
        return jsonResponse({ error: String(err?.message ?? err) }, 400);
      }
    }

    if (url.pathname === '/inscriptions') {
      if (!env.INSCRIPTION_MCP) {
        return jsonResponse({ error: 'INSCRIPTION_MCP Service Binding is not configured.' }, 503);
      }
      const resp = await env.INSCRIPTION_MCP.fetch(new Request('https://inscriptions.internal/inscriptions'));
      const text = await resp.text();
      return new Response(text, {
        status: resp.status,
        headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS },
      });
    }

    return jsonResponse({ error: 'Not found. Visit GET / for the LankaAtlas Open API catalog.' }, 404);
  };
}

export default {
  fetch: createOpenApiHandler(),
};
