import { portalDiscovery, wantsMarkdown, serviceSitemap } from './shared-discovery.mjs';
/**
 * Zero-dependency Federated Read-Only MCP Gateway Worker for mcp.lankaatlas.org.
 *
 * Unifies:
 *   - GET  /health, /healthz  -> Unified federated health & route registry
 *   - POST /mcp               -> Core LankaAtlas MCP (URN resolution, Epistemic Envelope validation, EDEL conflict detection)
 *   - POST /lanka/mcp         -> Proxies to Lanka Atlas MCP (100 sites, 18 inscriptions, 3 cascades)
 *   - POST /api/mcp           -> Backward-compatible alias for /lanka/mcp
 *   - POST /dhamma/mcp        -> Proxies to Dhamma Research MCP (Ontology, Tipitaka, Jataka, Historical Atlas)
 */

import { agentCard, dispatchAgent } from './evidence-agent.mjs';
import {
  URN_REGISTRY,
  resolveUrn } from '../src/urn.mjs';
import { EPISTEMIC_TIERS,
  validateEvidenceEnvelope,
  detectEpistemicConflict,
} from '../src/epistemic.mjs';

export const PROTOCOL_VERSION = '2025-03-26';
export const SUPPORTED_PROTOCOL_VERSIONS = Object.freeze(['2025-03-26', '2024-11-05']);
export const SERVER_INFO = Object.freeze({
  name: 'lankaatlas-federated-mcp',
  version: '0.2.0',
});

const MAX_BODY_BYTES = 16 * 1024;
const MAX_RESPONSE_BYTES = 64 * 1024;

const SECURITY_HEADERS = Object.freeze({
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
});

const CORS_HEADERS = Object.freeze({
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, a2a-version, mcp-protocol-version, mcp-session-id',
  'cache-control': 'no-store',
  ...SECURITY_HEADERS,
});

export const EVIDENCE_TAXONOMY = Object.freeze([
  { id: 'primary_source', label: 'Primary source', stratum: 'primary_source', description: 'Direct surviving historical, epigraphic, archival, or canonical witness.' },
  { id: 'canonical_text', label: 'Canonical text', stratum: 'primary_source', description: 'Early canonical Pāli Tipiṭaka text pinned to a verified edition (e.g. BJT).' },
  { id: 'historical_chronicle', label: 'Historical chronicle', stratum: 'commentarial_chronicle', description: 'Traditional Sri Lankan historical chronicle (e.g. Mahāvaṃsa, Dīpavaṃsa).' },
  { id: 'archaeological_evidence', label: 'Archaeological evidence', stratum: 'primary_source', description: 'Material, architectural, hydraulic, or stratigraphic field evidence.' },
  { id: 'inscription', label: 'Inscription', stratum: 'primary_source', description: 'Brāhmī, Sinhala, Tamil, or Sanskrit epigraphic witness.' },
  { id: 'translation', label: 'Translation', stratum: 'translation', description: 'Published translation of a primary or commentarial witness into Sinhala, English, or Tamil.' },
  { id: 'commentary', label: 'Commentary', stratum: 'commentarial_chronicle', description: 'Traditional Aṭṭhakathā, Ṭīkā, or classical exegetical commentary.' },
  { id: 'modern_scholarly_interpretation', label: 'Modern scholarly interpretation', stratum: 'modern_scholarship', description: 'Peer-reviewed or modern academic synthesis, clearly separated from canonical evidence.' },
  { id: 'research_hypothesis', label: 'Research hypothesis', stratum: 'ai_hypothesis', description: 'Provisional research hypothesis requiring primary-source verification.' },
  { id: 'disputed_claim', label: 'Disputed claim', stratum: 'modern_scholarship', description: 'Claim where primary, chronicle, or scholarly sources explicitly disagree.' },
  { id: 'unverified_evidence', label: 'Unverified evidence', stratum: 'ai_hypothesis', description: 'Unpinned or unverified assertion quarantined until provenance is established.' },
]);

export const MCP_DISCOVERY_MANIFEST = Object.freeze({
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  version: SERVER_INFO.version,
  schema_version: '1.0',
  protocolVersion: PROTOCOL_VERSION,
  protocol_versions: SUPPORTED_PROTOCOL_VERSIONS,
  name: 'org.lankaatlas/' + SERVER_INFO.name,
  serverInfo: {
    name: SERVER_INFO.name,
    title: 'LankaAtlas & DhammaAtlas Federated MCP',
    version: SERVER_INFO.version,
  },
  organization: 'LankaAtlas & DhammaAtlas',
  website: 'https://lankaatlas.org/',
  description: 'Resolve research URNs, inspect evidence classes and check scholarly claims for conflicts.',
  documentationUrl: 'https://lankaatlas.org/llms.txt',
  authDocumentationUrl: 'https://lankaatlas.org/auth.md',
  policy: 'Read-only, evidence-grounded MCP endpoints for approved Category A (LankaAtlas) and Category B (DhammaAtlas) public datasets. Private/quarantined research is strictly excluded.',
  transport: 'streamable-http',
  remotes: [{
    type: 'streamable-http',
    url: 'https://mcp.lankaatlas.org/mcp',
    supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
  }],
  authentication: {
    required: false,
    type: 'none',
    documentation: 'https://lankaatlas.org/auth.md',
  },
  capabilities: {
    tools: {},
  },
  endpoints: [
    {
      id: 'core',
      name: 'LankaAtlas Federated Core MCP',
      category: 'A',
      url: 'https://mcp.lankaatlas.org/mcp',
      description: 'URN resolution, 11-class evidence taxonomy, Epistemic Envelope validation, and EDEL contradiction detection.',
    },
    {
      id: 'lanka',
      name: 'Lanka Atlas Historical Geography MCP',
      category: 'A',
      url: 'https://mcp.lankaatlas.org/lanka/mcp',
      description: '100 verified Sri Lankan historical sites, routes, epigraphy, and hydraulic cascades.',
    },
    {
      id: 'dhamma',
      name: 'DhammaAtlas Research MCP',
      category: 'B',
      url: 'https://mcp.lankaatlas.org/dhamma/mcp',
      description: 'Dhamma Ontology, Tipiṭaka Cosmos, Jātaka Cosmos, Buddhist Historical Atlas, and quote verification.',
    },
    {
      id: 'inscriptions',
      name: 'Sri Lankan Inscriptions MCP',
      category: 'A',
      url: 'https://mcp.lankaatlas.org/inscriptions/mcp',
      description: 'Verified Sri Lankan epigraphic corpus (lanka:inscription/*).',
    },
    {
      id: 'chronicles',
      name: 'Mahāvaṃsa & Chronicles MCP',
      category: 'A',
      url: 'https://mcp.lankaatlas.org/chronicles/mcp',
      description: 'Mahāvaṃsa monarchs, dynasties, nullable dates, and chronicle provenance receipts.',
    },
  ],
});

const DISCOVERY_LINK_HEADER = [
  '<https://lankaatlas.org/.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json"',
  '<https://lankaatlas.org/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '<https://mcp.lankaatlas.org/.well-known/mcp.json>; rel="service-desc"; type="application/json"',
  '<https://mcp.lankaatlas.org/llms.txt>; rel="service-doc"; type="text/plain"',
].join(', ');

export const CORE_TOOLS = Object.freeze([
  {
    name: 'federated_overview',
    description: 'Return verified LankaAtlas federated MCP routes, supported URN namespaces, and 5-tier epistemic strata.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'resolve_urn',
    description: 'Deterministically parse and resolve any registered dhamma:* or lanka:* URN to its canonical URL, repository, and MCP route.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      required: ['urn'],
      properties: {
        urn: { type: 'string', description: 'Stable URN, e.g. dhamma:concept/nibbana or lanka:inscription/lk_vallipuram' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'validate_evidence_envelope',
    description: 'Validate a LankaAtlas v1 Epistemic Evidence Envelope against schema parity and scientific-integrity separation rules.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      required: ['envelope'],
      properties: {
        envelope: { type: 'object' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'detect_epistemic_conflicts',
    description: 'Run deterministic EDEL contradiction detection across an array of active claim envelopes without overwriting any claim.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: {
      type: 'object',
      required: ['envelopes'],
      properties: {
        envelopes: { type: 'array', items: { type: 'object' } },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_evidence_taxonomy',
    description: 'Return the standardized 11-class LankaAtlas & DhammaAtlas evidence taxonomy mapped to the 5 epistemic strata and separation rules.',
    annotations: { readOnlyHint: true, idempotentHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
]);

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) {
    return new Response(
      JSON.stringify({ error: 'Response exceeds 64 KiB ceiling; narrow your query.' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8', ...CORS_HEADERS },
      }
    );
  }
  return new Response(body, {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function callCoreTool(name, args = {}) {
  if (name === 'federated_overview') {
    return {
      service: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocolVersion: PROTOCOL_VERSION,
      routes: {
        unified_core: '/mcp',
        lanka_atlas: '/lanka/mcp',
        lanka_atlas_legacy_alias: '/api/mcp',
        dhamma_research: '/dhamma/mcp',
        inscriptions: '/inscriptions/mcp',
        chronicles: '/chronicles/mcp',
        health: ['/health', '/healthz'],
      },
      urn_kinds: Object.keys(URN_REGISTRY),
      epistemic_tiers: [...EPISTEMIC_TIERS],
    };
  }
  if (name === 'resolve_urn') {
    return resolveUrn(args?.urn);
  }
  if (name === 'validate_evidence_envelope') {
    return validateEvidenceEnvelope(args?.envelope);
  }
  if (name === 'detect_epistemic_conflicts') {
    return { conflicts: detectEpistemicConflict(args?.envelopes) };
  }
  if (name === 'get_evidence_taxonomy') {
    return {
      epistemic_strata: [...EPISTEMIC_TIERS],
      evidence_classes: EVIDENCE_TAXONOMY,
      separation_rules: [
        'Never present a modern interpretation as canonical evidence.',
        'Preserve distinctions between canonical Pāli, Sinhala translations, traditional commentaries, and modern expositions.',
        'Where sources disagree, expose the disagreement rather than silently resolving it.',
      ],
    };
  }
  throw new Error(`Unknown core tool: "${name}"`);
}

function dispatchCoreJsonRpc(req) {
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return { jsonrpc: '2.0', id: req?.id ?? null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request.' } };
  }
  const { id, method, params } = req;
  if (method === 'notifications/initialized') {
    return null;
  }
  if (method === 'initialize') {
    const requestedVersion = params?.protocolVersion;
    const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
      ? requestedVersion
      : PROTOCOL_VERSION;
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: negotiated,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: CORE_TOOLS } };
  }
  if (method === 'tools/call') {
    try {
      const data = callCoreTool(params?.name, params?.arguments);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: String(err?.message ?? err) },
      };
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}

export async function readBoundedJsonBody(request) {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return { errorResponse: jsonResponse({ error: 'Expected Content-Type: application/json.' }, 415) };
  }
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let rawText = '', size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > MAX_BODY_BYTES) {
      await reader.cancel();
      return { errorResponse: jsonResponse({error:'Request too large'},413) };
    }
    rawText += decoder.decode(value,{stream:true});
  }
  rawText += decoder.decode();
  if (new TextEncoder().encode(rawText).byteLength > MAX_BODY_BYTES) {
    return { errorResponse: jsonResponse({ error: 'Request body exceeds 16 KiB limit.' }, 413) };
  }
  try {
    return { rawText, parsed: JSON.parse(rawText) };
  } catch {
    return {
      errorResponse: jsonResponse(
        { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
        400
      ),
    };
  }
}

export function createFederatedMcpHandler({ fetchImpl = fetch } = {}) {
  return async function handleRequest(request, env = {}) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/a2a') {
      if (request.method !== 'POST') return jsonResponse({ error: 'Use POST' }, 405, { allow: 'POST, OPTIONS' });
      const body = await readBoundedJsonBody(request);
      if (body.errorResponse) return body.errorResponse;
      return jsonResponse(dispatchAgent(body.parsed, request.headers.get('a2a-version')), 200, {
        link: '<https://mcp.lankaatlas.org/.well-known/agent-card.json>; rel="service-desc"; type="application/json"',
      });
    }
    if (request.method === 'GET' && url.pathname === '/.well-known/agent-card.json') {
      return jsonResponse(agentCard, 200, { 'cache-control': 'public, max-age=300' });
    }

    if (request.method === 'GET' && ['/mcp/server-card', '/.well-known/mcp/server-card.json'].includes(url.pathname)) {
      const { $schema, name, description, version, remotes, website } = MCP_DISCOVERY_MANIFEST;
      return jsonResponse({ $schema, name, description, version, remotes, websiteUrl: website }, 200, {
        'content-type': 'application/mcp-server-card+json',
        'cache-control': 'public, max-age=300',
        link: DISCOVERY_LINK_HEADER,
      });
    }

    if (request.method === 'GET' && url.pathname === '/.well-known/mcp.json') {
      return jsonResponse({ ...MCP_DISCOVERY_MANIFEST, tools: CORE_TOOLS }, 200, {
        'cache-control': 'public, max-age=300',
        link: DISCOVERY_LINK_HEADER,
      });
    }

    const shared = portalDiscovery(request, env, url.pathname);
    if (shared) return shared;
    if (request.method === 'GET' && url.pathname === '/sitemap.xml') {
      return serviceSitemap('mcp', ['/', '/llms.txt', '/.well-known/mcp.json', '/.well-known/agent-card.json'], CORS_HEADERS);
    }
    const markdown = request.method === 'GET' && url.pathname === '/' && wantsMarkdown(request);
    if (request.method === 'GET' && (url.pathname === '/llms.txt' || markdown)) {
      const llmsText = [
        '# LankaAtlas & DhammaAtlas Federated MCP Gateway (mcp.lankaatlas.org)',
        '',
        'Read-only Streamable HTTP Model Context Protocol (MCP) endpoints supporting evidence-grounded retrieval and citation verification.',
        '',
        '## Approved Public MCP Endpoints (Category A & B)',
        '- Core (URN, taxonomy, epistemic validation, conflict detection): https://mcp.lankaatlas.org/mcp',
        '- Lanka Atlas (100 Sri Lankan historical sites, routes, cascades): https://mcp.lankaatlas.org/lanka/mcp',
        '- DhammaAtlas (Ontology, Tipiṭaka, Jātaka, Historical Atlas, quote verification): https://mcp.lankaatlas.org/dhamma/mcp',
        '- Inscriptions (Sri Lankan epigraphic corpus): https://mcp.lankaatlas.org/inscriptions/mcp',
        '- Chronicles (Mahāvaṃsa monarchs, dynasties, receipts): https://mcp.lankaatlas.org/chronicles/mcp',
        '',
        '## Machine-Readable Discovery',
        '- MCP manifest: https://mcp.lankaatlas.org/.well-known/mcp.json',
        '- Health & route status: https://mcp.lankaatlas.org/health',
        '- Open API: https://api.lankaatlas.org/',
        '- Main Portal: https://lankaatlas.org/',
        '',
      ].join('\n');
      return new Response(llmsText, {
        status: 200,
        headers: {
          'content-type': markdown ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8',
          vary: 'Accept', link: DISCOVERY_LINK_HEADER,
          ...CORS_HEADERS,
          'cache-control': 'public, max-age=300',
        },
      });
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health' || url.pathname === '/healthz')) {
      return jsonResponse({
        service: SERVER_INFO.name,
        version: SERVER_INFO.version,
        status: 'ok',
        ok: true,
        protocolVersion: PROTOCOL_VERSION,
        routes: {
          core: '/mcp',
          lanka: '/lanka/mcp',
          lanka_legacy: '/api/mcp',
          dhamma: '/dhamma/mcp',
          inscriptions: '/inscriptions/mcp',
        chronicles: '/chronicles/mcp',
        },
        upstreams_configured: {
          chronicles: Boolean(env.CHRONICLE_MCP),
          lanka: Boolean(env.LANKA_MCP || env.LANKA_MCP_UPSTREAM),
          dhamma: Boolean(env.DHAMMA_MCP || env.DHAMMA_MCP_UPSTREAM),
          inscriptions: Boolean(env.INSCRIPTION_MCP || env.INSCRIPTION_MCP_UPSTREAM),
        },
        transport_mode: {
          chronicles: env.CHRONICLE_MCP ? 'service_binding' : 'unconfigured',
          lanka: env.LANKA_MCP ? 'service_binding' : (env.LANKA_MCP_UPSTREAM ? 'http_proxy' : 'unconfigured'),
          dhamma: env.DHAMMA_MCP ? 'service_binding' : (env.DHAMMA_MCP_UPSTREAM ? 'http_proxy' : 'unconfigured'),
          inscriptions: env.INSCRIPTION_MCP ? 'service_binding' : (env.INSCRIPTION_MCP_UPSTREAM ? 'http_proxy' : 'unconfigured'),
        },
        core_tool_count: CORE_TOOLS.length,
      }, 200, { link: DISCOVERY_LINK_HEADER, vary: 'Accept' });
    }

    // Core federated MCP endpoint
    if (url.pathname === '/mcp') {
      if (request.method !== 'POST') {
        return jsonResponse(
          { error: 'Stateless Streamable HTTP MCP requires POST with application/json.' },
          405,
          { allow: 'POST, OPTIONS' }
        );
      }
      const body = await readBoundedJsonBody(request);
      if (body.errorResponse) return body.errorResponse;
      const reply = dispatchCoreJsonRpc(body.parsed);
      if (reply === null) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return jsonResponse(reply, 200, { link: DISCOVERY_LINK_HEADER, 'x-lankaatlas-federated-route': 'core' });
    }

    // Proxied domain MCP routes (prefers zero-hop Cloudflare Service Bindings, falls back to HTTPS URL)
    const routeMap = {
      '/lanka/mcp': {
        name: 'lanka',
        binding: env.LANKA_MCP,
        bindingUrl: 'https://lanka-atlas-mcp.internal/api/mcp',
        upstream: env.LANKA_MCP_UPSTREAM,
      },
      '/api/mcp': {
        name: 'lanka',
        binding: env.LANKA_MCP,
        bindingUrl: 'https://lanka-atlas-mcp.internal/api/mcp',
        upstream: env.LANKA_MCP_UPSTREAM,
      },
      '/dhamma/mcp': {
        name: 'dhamma',
        binding: env.DHAMMA_MCP,
        bindingUrl: 'https://dhamma-research-mcp.internal/mcp',
        upstream: env.DHAMMA_MCP_UPSTREAM,
      },
      '/chronicles/mcp': { name: 'chronicles', binding: env.CHRONICLE_MCP, bindingUrl: 'https://chronicles.internal/mcp' },
      '/inscriptions/mcp': {
        name: 'inscriptions',
        binding: env.INSCRIPTION_MCP,
        bindingUrl: 'https://lankaatlas-inscription-mcp.internal/mcp',
        upstream: env.INSCRIPTION_MCP_UPSTREAM,
      },
    };
    const target = routeMap[url.pathname];
    if (target) {
      if (request.method !== 'POST') {
        return jsonResponse(
          { error: 'Stateless Streamable HTTP MCP requires POST with application/json.' },
          405,
          { allow: 'POST, OPTIONS' }
        );
      }
      if (!target.binding && !target.upstream) {
        return jsonResponse(
          { error: `Upstream MCP backend for route "${target.name}" is not configured.` },
          503,
          { 'x-lankaatlas-federated-route': target.name }
        );
      }
      const body = await readBoundedJsonBody(request);
      if (body.errorResponse) return body.errorResponse;

      const upstreamInit = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: body.rawText,
      };
      const upstreamResp = target.binding
        ? await target.binding.fetch(new Request(target.bindingUrl, upstreamInit))
        : await fetchImpl(target.upstream, upstreamInit);
      const respText = await upstreamResp.text();
      return new Response(respText, {
        status: upstreamResp.status,
        headers: {
          'content-type': upstreamResp.headers.get('content-type') || 'application/json; charset=utf-8',
          ...CORS_HEADERS,
          link: DISCOVERY_LINK_HEADER,
          'x-lankaatlas-federated-route': target.name,
        },
      });
    }

    return jsonResponse(
      { error: 'Not found. Use POST /mcp, /lanka/mcp, /api/mcp, /dhamma/mcp, or GET /health.' },
      404
    );
  };
}

const defaultHandler = createFederatedMcpHandler();

export default {
  fetch: defaultHandler,
};
