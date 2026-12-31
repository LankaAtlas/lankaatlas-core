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

import {
  URN_REGISTRY,
  resolveUrn } from '../src/urn.mjs';
import { EPISTEMIC_TIERS,
  validateEvidenceEnvelope,
  detectEpistemicConflict,
} from '../src/epistemic.mjs';

export const PROTOCOL_VERSION = '2024-11-05';
export const SERVER_INFO = Object.freeze({
  name: 'lankaatlas-federated-mcp',
  version: '0.1.0',
});

const MAX_BODY_BYTES = 16 * 1024;
const MAX_RESPONSE_BYTES = 64 * 1024;

const CORS_HEADERS = Object.freeze({
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, mcp-protocol-version',
  'cache-control': 'no-store',
});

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
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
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
      });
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
      return jsonResponse(reply, 200, { 'x-lankaatlas-federated-route': 'core' });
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
