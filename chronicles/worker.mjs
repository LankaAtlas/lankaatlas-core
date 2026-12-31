import snapshot from './graph.json' with {type:'json'}
import {readBoundedJsonBody, PROTOCOL_VERSION} from '../worker/federated-mcp-worker.mjs'

const tools = [
  ['search_reigns','Find Mahāvaṃsa monarchs, nullable dates and dynasty IDs'],
  ['list_dynasties','Inspect editorial dynasty groupings'],
  ['chronicle_receipts','Filter relations by ruler, target, BUILT, PATRONIZED or other relation and evidence type']
].map(([name,description],i)=>({name,description,annotations:{readOnlyHint:true},inputSchema:{
  type:'object',additionalProperties:false,properties:{
    query:{type:'string',maxLength:120},offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1,maximum:10},
    ...(i===2?{evidence:{enum:['explicit','inferred']},relation:{type:'string',maxLength:60}}:{})
  }
}}))
function lookup({name,arguments:a={}}={}){
  const index=tools.findIndex(t=>t.name===name)
  if(index<0||!a||Array.isArray(a)||typeof a!=='object') throw Error()
  const schema=tools[index].inputSchema.properties
  for(const [key,value] of Object.entries(a)){
    if(!Object.hasOwn(schema,key)) throw Error()
    const rule=schema[key]
    if(rule.enum?!rule.enum.includes(value):rule.type==='integer'?
      !Number.isSafeInteger(value)||value<rule.minimum||value>(rule.maximum??Number.MAX_SAFE_INTEGER):
      typeof value!=='string'||value.length>rule.maxLength) throw Error()
  }
  const {offset=0,limit=8,query='',evidence,relation}=a
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const rows=[snapshot.reigns,snapshot.dynasties,snapshot.edges][index].filter(({citations,...r})=>
    (!evidence||r.evidence_type===evidence)&&(!relation||r.type===relation)&&fold(Object.values(r).join(' ')).includes(fold(query)))
  return {tier:'commentarial_chronicle',source:snapshot.source,total:rows.length,offset,items:rows.slice(offset,offset+limit)}
}
export default {async fetch(req){
  if(new URL(req.url).pathname!=='/mcp')return new Response(null,{status:404})
  if(req.method!=='POST')return new Response(null,{status:405})
  const {parsed:m,errorResponse}=await readBoundedJsonBody(req)
  if(errorResponse)return errorResponse
  const id=['string','number'].includes(typeof m?.id)?m.id:null
  const error=(code,message)=>Response.json({jsonrpc:'2.0',id,error:{code,message}})
  if(m?.jsonrpc!=='2.0'||typeof m.method!=='string'||(m.id!=null&&id===null))return error(-32600,'Invalid request')
  if(m.id===undefined)return new Response(null,{status:202})
  let result
  switch(m.method){
    case 'initialize':result={protocolVersion:PROTOCOL_VERSION,serverInfo:{name:'mahavamsa-graph-mcp',version:'1.0.0'},capabilities:{tools:{}}};break
    case 'ping':result={};break
    case 'tools/list':result={tools};break
    case 'tools/call':
      try{result={content:[{type:'text',text:JSON.stringify(lookup(m.params))}]}}
      catch{return error(-32602,'Invalid tool or arguments')}
      break
    default:return error(-32601,'Unknown method')
  }
  return Response.json({jsonrpc:'2.0',id,result})
}}
