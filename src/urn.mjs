/**
 * Unified Cross-Domain URN Parser, Validator, and Canonical Resolver
 * for the LankaAtlas & DhammaAtlas public knowledge ecosystem.
 */

export const URN_REGISTRY = Object.freeze({
  'dhamma:concept': {
    namespace: 'dhamma',
    kind: 'concept',
    domain: 'dhamma.lankaatlas.org',
    repo: 'https://github.com/DhammaAtlas/dhamma-ontology',
    mcpRoute: 'https://mcp.lankaatlas.org/dhamma/mcp',
    buildUrl: (id) => `https://dhamma.lankaatlas.org/?q=${encodeURIComponent(id)}`,
  },
  'dhamma:tipitaka': {
    namespace: 'dhamma',
    kind: 'tipitaka',
    domain: 'tipitaka.lankaatlas.org',
    repo: 'https://github.com/DhammaAtlas/tipitaka-knowledge-graph',
    mcpRoute: 'https://mcp.lankaatlas.org/dhamma/mcp',
    buildUrl: (id) => `https://tipitaka.lankaatlas.org/?ref=${encodeURIComponent(id)}`,
  },
  'dhamma:jataka': {
    namespace: 'dhamma',
    kind: 'jataka',
    domain: 'jataka.lankaatlas.org',
    repo: 'https://github.com/DhammaAtlas/jataka-knowledge-graph',
    mcpRoute: 'https://mcp.lankaatlas.org/dhamma/mcp',
    buildUrl: (id) => `https://jataka.lankaatlas.org/?jataka=${encodeURIComponent(id)}`,
  },
  'dhamma:place': {
    namespace: 'dhamma',
    kind: 'place',
    domain: 'history.lankaatlas.org',
    repo: 'https://github.com/DhammaAtlas/buddhist-historical-atlas',
    mcpRoute: 'https://mcp.lankaatlas.org/dhamma/mcp',
    buildUrl: (id) => `https://history.lankaatlas.org/?place=${encodeURIComponent(id)}`,
  },
  'lanka:site': {
    namespace: 'lanka',
    kind: 'site',
    domain: 'maps.lankaatlas.org',
    repo: 'https://github.com/chamarairesh1982/lanka-atlas',
    mcpRoute: 'https://mcp.lankaatlas.org/lanka/mcp',
    buildUrl: (id) => `https://maps.lankaatlas.org/?site=${encodeURIComponent(id)}`,
  },
  'lanka:inscription': {
    namespace: 'lanka',
    kind: 'inscription',
    domain: 'maps.lankaatlas.org',
    repo: 'https://github.com/LankaAtlas/inscription-knowledge-graph',
    mcpRoute: 'https://mcp.lankaatlas.org/inscriptions/mcp',
    buildUrl: (id) => `https://maps.lankaatlas.org/?inscription=${encodeURIComponent(id)}`,
  },
  'lanka:reign': {
    namespace: 'lanka',
    kind: 'reign',
    domain: 'history.lankaatlas.org',
    repo: 'https://github.com/chamarairesh1982/mahavamsa-graph',
    mcpRoute: 'https://mcp.lankaatlas.org/chronicles/mcp',
    buildUrl: (id) => `https://history.lankaatlas.org/?reign=${encodeURIComponent(id)}`,
  },
  'lanka:chronicle': {
    namespace: 'lanka',
    kind: 'chronicle',
    domain: 'history.lankaatlas.org',
    repo: 'https://github.com/chamarairesh1982/mahavamsa-graph',
    mcpRoute: 'https://mcp.lankaatlas.org/chronicles/mcp',
    buildUrl: (id) => `https://history.lankaatlas.org/?chronicle=${encodeURIComponent(id)}`,
  },
  'lanka:manuscript': {
    namespace: 'lanka',
    kind: 'manuscript',
    domain: 'manuscripts.lankaatlas.org',
    repo: 'https://github.com/DhammaAtlas/manuscript-intelligence-platform',
    mcpRoute: 'https://mcp.lankaatlas.org/mcp',
    buildUrl: (id) => `https://manuscripts.lankaatlas.org/?witness=${encodeURIComponent(id)}`,
  },
  'lanka:claim': {
    namespace: 'lanka',
    kind: 'claim',
    domain: 'api.lankaatlas.org',
    repo: 'https://github.com/LankaAtlas/lankaatlas-core',
    mcpRoute: 'https://mcp.lankaatlas.org/mcp',
    buildUrl: (id) => `https://api.lankaatlas.org/claims/${encodeURIComponent(id)}`,
  },
});

const URN_PATTERN = /^(dhamma|lanka):([a-z_]+)\/([A-Za-z0-9._:/-]+)$/;

/**
 * Parse and validate a LankaAtlas/DhammaAtlas URN strictly (no implicit whitespace trimming).
 * Throws an explicit Error on malformed syntax, traversal segments, or unregistered namespace:kind.
 */
export function parseUrn(urn) {
  if (typeof urn !== 'string') {
    throw new Error('URN must be a string.');
  }
  const match = urn.match(URN_PATTERN);
  if (!match) {
    throw new Error(`Invalid URN format: "${urn}". Expected "<dhamma|lanka>:<kind>/<id>".`);
  }
  const [, namespace, kind, rawId] = match;
  const segments = rawId.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    throw new Error(`Invalid URN identifier segment in "${urn}".`);
  }
  const key = `${namespace}:${kind}`;
  const spec = URN_REGISTRY[key];
  if (!spec) {
    throw new Error(
      `Unregistered URN kind "${key}". Supported kinds: ${Object.keys(URN_REGISTRY).join(', ')}.`
    );
  }
  return {
    urn: `${key}/${rawId}`,
    namespace,
    kind,
    id: rawId,
    registryKey: key,
  };
}

/**
 * Check whether a string is a valid registered LankaAtlas/DhammaAtlas URN.
 */
export function isValidUrn(urn) {
  try {
    parseUrn(urn);
    return true;
  } catch {
    return false;
  }
}

/**
 * Deterministically resolve a URN to its canonical public URL, owning repo, and MCP route.
 */
export function resolveUrn(urn) {
  const parsed = parseUrn(urn);
  const spec = URN_REGISTRY[parsed.registryKey];
  return {
    ...parsed,
    domain: spec.domain,
    canonicalUrl: spec.buildUrl(parsed.id),
    repo: spec.repo,
    mcpRoute: spec.mcpRoute,
  };
}
