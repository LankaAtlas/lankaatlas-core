import {createHash} from 'node:crypto'
import {scanForPrivateBoundaryLeaks} from '../src/ecosystem-audit.mjs'
import {readFileSync,lstatSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

function check(file) {
  const stat=lstatSync(file)
  if(stat.isSymbolicLink()) throw Error('Unexpected symlink')
  if(stat.isDirectory()) {
    for(const name of readdirSync(file)) check(join(file,name))
    return
  }
  const raw=readFileSync(file)
  // Previously published portal preview is the sole approved binary.
  if(createHash('sha256').update(raw).digest('hex')==='b0a2e583954b6c969dff5559a5ae683017ed1c0d3c7e0b2f933e86f988d591a4' && /^(?:dist[\\/])?og-card\.png$/.test(file)) return
  if(raw.includes(0) || !new TextDecoder('utf8',{fatal:true}).decode(raw) && raw.length>0) throw Error('Unapproved binary')
  const normalized=(file+'\n'+raw.toString('utf8')).normalize('NFKC')
    .replace(/%([a-f0-9]{2})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)))
    .replace(/\\u([a-f0-9]{4})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)))
  if(/(?:^|[\\/])(?:\.env(?:\.|$)|\.wrangler[\\/])/i.test(file) || !scanForPrivateBoundaryLeaks(normalized).clean ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_[\w]{30,}|gh[pousr]_[\w]{32,}|AKIA[A-Z0-9]{16}|(?:private[-_ ](?:notes|scans|manuscripts)|unpublished[-_ ]archive)/im.test(normalized) ||
    /\.(pdf|tiff?|pem|pfx|key|docx?|sqlite|zip)$/i.test(file)) throw Error('Public boundary check failed. Inspect locally.')
}
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
if(!files.length) throw Error('Missing tracked inputs')
for(const path of [...files,...process.argv.slice(2)]) check(path)
console.log('Public boundary check passed')
