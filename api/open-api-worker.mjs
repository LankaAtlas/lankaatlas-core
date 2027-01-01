import { portalDiscovery, wantsMarkdown, serviceSitemap } from '../worker/shared-discovery.mjs';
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

const SECURITY_HEADERS = Object.freeze({
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
});

const CORS_HEADERS = Object.freeze({
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept',
  'cache-control': 'public, max-age=300',
  ...SECURITY_HEADERS,
});

const JSONLD_CONTEXT = Object.freeze({
  prov: 'http://www.w3.org/ns/prov#',
  crm: 'http://www.cidoc-crm.org/cidoc-crm/',
  schema: 'https://schema.org/',
  lanka: 'https://api.lankaatlas.org/ns/lanka#',
  dhamma: 'https://api.lankaatlas.org/ns/dhamma#',
});

const DISCOVERY_LINK_HEADER = [
  '<https://lankaatlas.org/.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"',
  '<https://lankaatlas.org/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '<https://api.lankaatlas.org/v1/openapi.json>; rel="service-desc"; type="application/json"',
  '<https://api.lankaatlas.org/llms.txt>; rel="service-doc"; type="text/plain"',
].join(', ');

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS, link: DISCOVERY_LINK_HEADER, ...extraHeaders },
  });
}

export function createOpenApiHandler() {
  return async function handleRequest(request, env = {}) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const shared = portalDiscovery(request, env, url.pathname);
    if (shared) return shared;
    if (request.method === 'GET' && url.pathname === '/sitemap.xml') {
      return serviceSitemap('api', ['/', '/llms.txt', '/v1/openapi.json', '/urns', '/schema/evidence-envelope/v1.json'], CORS_HEADERS);
    }
    const markdown = request.method === 'GET' && url.pathname === '/' && wantsMarkdown(request);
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

    if (url.pathname === '/' && !markdown) {
      return jsonResponse({
        '@context': JSONLD_CONTEXT,
        service: 'lankaatlas-open-api',
        version: '0.1.0',
        organization: 'LankaAtlas',
        license: 'MIT',
        endpoints: {
          health: 'https://api.lankaatlas.org/health',
          openapi: 'https://api.lankaatlas.org/v1/openapi.json',
          api_catalog: 'https://lankaatlas.org/.well-known/api-catalog',
          evidence_envelope_schema: 'https://api.lankaatlas.org/schema/evidence-envelope/v1.json',
          urn_registry: 'https://api.lankaatlas.org/urns',
          urn_resolver: 'https://api.lankaatlas.org/resolve?urn=lanka:inscription/lk_vallipuram_epigraphy',
          inscriptions: 'https://api.lankaatlas.org/inscriptions',
          federated_mcp: 'https://mcp.lankaatlas.org/mcp',
          mcp_discovery: 'https://mcp.lankaatlas.org/.well-known/mcp.json',
        },
        epistemic_tiers: [...EPISTEMIC_TIERS],
      }, 200, { vary: 'Accept' });
    }

    if (url.pathname === '/v1/openapi.json' || url.pathname === '/openapi.json') {
      return jsonResponse({
        openapi: '3.1.0',
        info: {
          title: 'LankaAtlas Public Open API',
          version: '0.2.0',
          description: 'Read-only, evidence-grounded Open API for LankaAtlas URN resolution, Epistemic Evidence Envelope schemas, and verified Sri Lankan epigraphy.',
          license: { name: 'MIT', url: 'https://opensource.org/licenses/MIT' },
        },
        servers: [{ url: 'https://api.lankaatlas.org' }],
        paths: {
          '/': { get: { summary: 'Open API catalog and discovery links', responses: { '200': { description: 'Catalog JSON-LD document' } } } },
          '/health': { get: { summary: 'Service health check', responses: { '200': { description: 'Health status' } } } },
          '/schema/evidence-envelope/v1.json': { get: { summary: 'JSON Schema Draft 2020-12 Epistemic Evidence Envelope', responses: { '200': { description: 'JSON Schema' } } } },
          '/urns': { get: { summary: 'Complete URN namespace registry', responses: { '200': { description: 'URN registry JSON-LD' } } } },
          '/resolve': {
            get: {
              summary: 'Deterministic URN resolver',
              parameters: [{ name: 'urn', in: 'query', required: true, schema: { type: 'string' } }],
              responses: { '200': { description: 'Resolved URN with PROV-O / CIDOC-CRM context' }, '400': { description: 'Invalid or missing URN' } },
            },
          },
          '/inscriptions': { get: { summary: 'Verified Sri Lankan epigraphy dataset', responses: { '200': { description: 'Inscriptions JSON dataset' } } } },
        },
      });
    }

    if ((url.pathname === '/llms.txt' || markdown)) {
      const txt = [
        '# LankaAtlas Open API (api.lankaatlas.org)',
        '',
        'Read-only JSON-LD API for URN resolution, Epistemic Evidence Envelope schemas, and verified epigraphy.',
        '',
        '- OpenAPI 3.1 Spec: https://api.lankaatlas.org/v1/openapi.json',
        '- URN Registry: https://api.lankaatlas.org/urns',
        '- Evidence Envelope Schema: https://api.lankaatlas.org/schema/evidence-envelope/v1.json',
        '- Federated MCP Discovery: https://mcp.lankaatlas.org/.well-known/mcp.json',
        '',
      ].join('\n');
      return new Response(txt, {
        status: 200,
        headers: { ...CORS_HEADERS, link: DISCOVERY_LINK_HEADER, vary: 'Accept',
          'content-type': markdown ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8' },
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
        headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS, link: DISCOVERY_LINK_HEADER },
      });
    }

    return jsonResponse({ error: 'Not found. Visit GET / for the LankaAtlas Open API catalog.' }, 404);
  };
}

export default {
  fetch: createOpenApiHandler(),
};
