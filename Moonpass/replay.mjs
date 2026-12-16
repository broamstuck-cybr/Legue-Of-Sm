// Restore a rejected diagnostic into a new directory. Never overwrite a working project.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const parent=path.dirname(fileURLToPath(import.meta.url))
const dest=path.resolve(process.argv[2]||'LuneRepro')
if(fs.existsSync(dest))throw Error('Choose a new output directory.')
const payload=fs.readFileSync(path.join(parent,'artifacts/iter_3/replay.json'))
if(createHash('sha256').update(payload).digest('hex')!=='d4dbcb9039de901c2b52db9262e805329aff6b6486876c23cf45b424d4f10cbd')throw Error('Review snapshot checksum differs')
const files=JSON.parse(payload)
const target=path.join(dest,'Moonpass')
fs.mkdirSync(dest);fs.mkdirSync(target)
for(const [file,content] of Object.entries(files)){
 const f=path.resolve(target,file)
 if(!f.startsWith(target+path.sep)||typeof content!=='string')throw Error('Unrecognised path')
 fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,content,{flag:'wx'})
}
for(const f of ['public','Notices','artifacts','STATE.json','ART_BIBLE.md','FINAL_REPORT.md','GDD_COMBAT_AND_SYSTEMS.md','ASSET_SPEC.md','OVERNIGHT_DEVLOG.md']){
 fs.cpSync(path.join(parent,f),path.join(target,f),{recursive:true,filter:f=>path.basename(f)!=='replay.json'})
}
for(const f of ['validate_assets.py','TARGET_VISUAL_REF.png','TARGET_VISUAL_REF.sha256','ASSET_SPEC.md','Atelier']){
 const s=path.join(parent,'..',f)
 if(fs.existsSync(s))fs.cpSync(s,path.join(dest,f),{recursive:true,filter:k=>!['cache','Input','__pycache__'].includes(path.basename(k))})
}
console.log('Diagnostic snapshot only. From',target,'run npm ci, npm test, npm run offline and npm run preview.')
