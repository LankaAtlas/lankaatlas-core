import catalogue from '../views/catalogue.json' with { type: 'json' };
import { isValidUrn } from '../src/urn.mjs';
import { conflicts } from '../views/library.mjs';

// Only the CI-verified public snapshot is addressable. No network or user-defined links.
const records = new Map(catalogue.rows.map(row => [row.urn, row]));

export const agentCard = {
  name: 'LankaAtlas Evidence Assistant',
  version: '1.0.0',
  description: 'Check up to three public catalogue URNs, distinguish evidence layers and flag competing regnal dates. Stateless and deterministic.',
  supportedInterfaces: [{ url: 'https://mcp.lankaatlas.org/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0' }],
  capabilities: { streaming: false, pushNotifications: false },
  defaultInputModes: ['text/plain'],
  defaultOutputModes: ['text/plain'],
  skills: [{
    id: 'audit-citations',
    name: 'Audit catalogue citations',
    description: 'Send one to three whitespace-separated URNs. Get labelled references, source digests, shared locators and date disagreements. Catalogue inclusion does not prove historical or doctrinal claims.',
    tags: ['provenance', 'citations', 'history', 'Pali'],
    examples: ['lanka:reign/vasabha', 'dhamma:concept/ahirika dhamma:tipitaka/dhp244'],
  }],
};

function audit(urns) {
  const output = [];
  const locators = new Map();
  const sources = new Set();
  for (const [i, urn] of urns.entries()) {
    const row = records.get(urn);
    if (!row) {
      output.push('Item ' + (i + 1) + ' is absent from this snapshot. This does not establish absence from the sources.');
      continue;
    }
    output.push(row.title + ' (' + row.kind + ') — ' + row.urn);
    sources.add(row.source);
    if (row.atlasDigest) output.push('Upstream atlas file SHA-256 ' + row.atlasDigest);
    if (row.kind === 'Reign') {
      const dates = row.ranges.map(([source, interval]) => source + ' ' + interval);
      if (dates.length < 2) output.push('Insufficient paired estimates to check dates.');
      else output.push((conflicts(row).length ? 'Date disagreement' : 'Matching estimates') + ' — ' + dates.join(' / '));
    }
    for (const ref of row.refs) {
      sources.add(ref.source);
      output.push('[' + ref.layer + '] ' + ref.label + ' — ' + ref.url + ' (' + ref.source + ')');
      const key = JSON.stringify([ref.layer, ref.label, ref.url]);
      if (!locators.has(key)) locators.set(key, new Set());
      locators.get(key).add(urn);
    }
    if (!row.refs.length) output.push('Catalogue entry only. No individual citation is attached.');
    output.push('');
  }
  if (urns.length > 1 && urns.every(urn => records.has(urn))) {
    const shared = [...locators].filter(([, ids]) => ids.size === urns.length);
    output.push('Exact citation locators shared by all requested records: ' + shared.length);
    for (const [key] of shared) {
      const [layer, label, url] = JSON.parse(key);
      output.push('[' + layer + '] ' + label + ' — ' + url);
    }
  }
  if (sources.size) {
    output.push('Snapshot sources (SHA-256 of normalized inputs, not primary editions)');
    for (const id of sources) {
      const { url, sha256 } = catalogue.sources[id];
      output.push(id + ' — ' + url + ' — ' + sha256);
    }
  }
  output.push('Check original editions. Modern estimates, tradition and translations are distinct from canonical evidence.',
    'Find catalogue URNs at https://research.lankaatlas.org/workspace');
  return output.join('\n');
}

export function dispatchAgent(rpc, version) {
  const validId = typeof rpc?.id === 'string' || Number.isSafeInteger(rpc?.id);
  const base = { jsonrpc: '2.0', id: validId ? rpc.id : null };
  const fail = (code, message) => ({ ...base, error: { code, message } });
  if (!validId || rpc.jsonrpc !== '2.0' || typeof rpc.method !== 'string') return fail(-32600, 'Invalid request');
  if (version !== '1.0') return fail(-32009, 'Send A2A-Version: 1.0');
  if (rpc.method === 'GetExtendedAgentCard') return fail(-32007, 'No extended card');
  if (rpc.method.includes('PushNotification')) return fail(-32003, 'Push notifications are disabled');
  if (['GetTask', 'CancelTask'].includes(rpc.method)) return fail(-32001, 'Task not found');
  if (rpc.method === 'ListTasks') return { ...base, result: { tasks: [], totalSize: 0, pageSize: 0, nextPageToken: '' } };
  if (['SendStreamingMessage', 'SubscribeToTask'].includes(rpc.method)) return fail(-32004, 'Streaming is disabled');
  if (rpc.method !== 'SendMessage') return fail(-32601, 'Method not found');
  const { message, configuration } = rpc.params ?? {};
  if (message?.role !== 'ROLE_USER' || typeof message.messageId !== 'string' || !message.messageId.trim() ||
      !Array.isArray(message.parts) || !message.parts.length || message.parts.length > 3) {
    return fail(-32602, 'Expected a user message with an ID and one to three text parts');
  }
  if (message.taskId) return fail(-32001, 'Task not found');
  if (message.contextId != null && (typeof message.contextId !== 'string' || !message.contextId || message.contextId.length > 128)) {
    return fail(-32602, 'Invalid context ID');
  }
  if (configuration?.taskPushNotificationConfig) return fail(-32003, 'Push notifications are disabled');
  const modes = configuration?.acceptedOutputModes;
  if (modes != null && !Array.isArray(modes)) return fail(-32602, 'Invalid output modes');
  if ((modes?.length && !modes.includes('text/plain')) ||
      message.parts.some(p => typeof p?.text !== 'string' || p.url != null || p.raw != null || p.data != null ||
        (p.mediaType && p.mediaType !== 'text/plain'))) return fail(-32005, 'Only plain text is supported');
  const urns = message.parts.map(p => p.text).join(' ').trim().split(/\s+/);
  if (urns.length > 3 || urns.some(u => u.length > 160 || !isValidUrn(u))) {
    return fail(-32602, 'Send up to three catalogue URNs separated by spaces, for example lanka:reign/vasabha');
  }
  return { ...base, result: { message: {
    messageId: crypto.randomUUID(), contextId: message.contextId ?? crypto.randomUUID(),
    role: 'ROLE_AGENT', parts: [{ text: audit([...new Set(urns)]), mediaType: 'text/plain' }],
  } } };
}
