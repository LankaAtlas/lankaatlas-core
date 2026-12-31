import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {scanForPrivateBoundaryLeaks} from '../src/ecosystem-audit.mjs'
const digest=s=>createHash('sha256').update(s).digest('hex')
const inputs={
  graph:['mahavamsa-graph','chamarairesh1982/mahavamsa-graph','08cd96704b31bb4ffe8f72df48ccaeda8dab340a','mahavamsa-kg'],
  dhamma:['dhamma-routing','DhammaAtlas/dhamma-research-mcp','79e8676075a6b6884f59ecd90c0f2355c3cb9c46','snapshot'],
  inscriptions:['inscription-knowledge-graph','LankaAtlas/inscription-knowledge-graph','d2ccb36574db8d6eb2d272964732ce6aad0cf38c','inscriptions']
}
for(const name of ['atlas-sites','rulers-index','hydraulic-canals','sri-lanka-districts.geo'])
  inputs[name]=['atlas-routing','chamarairesh1982/lanka-atlas','c22a2e679ca516e0f659b5dd8b1a8d66a6e27e35',name]
const sources={},data={}
if(!process.argv.includes('--all'))for(const k of Object.keys(inputs))if(k!=='graph')delete inputs[k]
for(const [key,[dir,repo,commit,name]] of Object.entries(inputs)){
  const path='data/'+name+'.json'
  const raw=process.argv.includes('--local')?execFileSync('git',['-C','../'+dir,'show',commit+':'+path],{encoding:'utf8',maxBuffer:20000000}):
    await fetch('https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path).then(r=>{if(!r.ok)throw Error(key);return r.text()})
  const lf=raw.replaceAll('\r\n','\n')
  sources[key]={url:'https://github.com/'+repo+'/blob/'+commit+'/'+path,sha256:digest(lf)}
  data[key]=JSON.parse(lf)
}
const {nodes,edges}=data.graph
const project=({id,name_en,name_si,aliases,citations,dynasty_id,reign_start,reign_end})=>({id,name_en,name_si,aliases,citations,dynasty_id,reign_start,reign_end})
const graph={source:sources.graph,reigns:nodes.filter(n=>n.type==='Monarch').map(project),dynasties:nodes.filter(n=>n.type==='Dynasty').map(project),
  edges:edges.map(({id,source,target,type,evidence_type,citations})=>({id,source,target,type,evidence_type,citations}))}
for(const row of [...graph.reigns,...graph.dynasties,...graph.edges]){
  if(row.reign_start!=null)row.date_tier='modern_scholarship'
  for(const c of row.citations)c.epistemic_tier=['Mahavamsa','Culavamsa'].includes(c.work)?'commentarial_chronicle':'modern_scholarship'
}
function emit(path,x){
  const raw=JSON.stringify(x)+'\n'
  if(!scanForPrivateBoundaryLeaks(raw).clean)throw Error('Boundary')
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8').replaceAll('\r\n','\n')!==raw) throw Error('Projection drift '+path)
  }else writeFileSync(path,raw)
}
emit('chronicles/graph.json',graph)
