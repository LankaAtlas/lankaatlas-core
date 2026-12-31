import test from 'node:test'
import assert from 'node:assert/strict'
import gateway from '../worker/federated-mcp-worker.mjs'
import worker from '../chronicles/worker.mjs'
import graph from '../chronicles/graph.json' with {type:'json'}
import {resolveUrn} from '../src/urn.mjs'
const send=(method,params,env={CHRONICLE_MCP:worker})=>gateway.fetch(new Request('https://example.org/chronicles/mcp',{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
}),env)
test('binding only, bounded arguments and quote-free receipts',async()=>{
  assert.equal((await send('tools/list',{},{})).status,503)
  assert.equal((await send('tools/list',{x:'a'.repeat(17000)})).status,413)
  assert.equal((await (await send('tools/list')).json()).result.tools.length,3)
  assert.match(resolveUrn('lanka:reign/vasabha').mcpRoute,/chronicles/)
  assert.equal(graph.reigns.length,43)
  assert.equal(graph.edges.length,279)
  assert.ok(graph.edges.every(x=>x.citations.length&&['explicit','inferred'].includes(x.evidence_type)))
  assert.doesNotMatch(JSON.stringify(graph),/quote_summary|bio_en/)
  for(const args of [{limit:11},{evidence:'confirmed'},{offset:-1},{query:1},{write:true}]){
    assert.equal((await (await send('tools/call',{name:'chronicle_receipts',arguments:args})).json()).error.code,-32602)
  }
  for(const [name,args,count] of [['search_reigns',{query:'dhatusena'},1],['list_dynasties',{},4],['chronicle_receipts',{relation:'BUILT',evidence:'explicit'},12]]){
    const r=await (await send('tools/call',{name,arguments:args})).json()
    assert.equal(JSON.parse(r.result.content[0].text).total,count)
  }
})
