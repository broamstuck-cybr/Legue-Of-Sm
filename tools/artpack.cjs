// Editors regenerate these files with Blender. Pack the real GLBs without network requests.
const fs=require('node:fs'),path=require('node:path');
function readAtelier(){
  const root=path.resolve('assets/models');
  const art={};
  for(const name of fs.readdirSync(root).sort()){
    const match=/^1001-([A-Za-z]+)\.glb$/.exec(name);if(!match)continue;
    const file=fs.readFileSync(path.join(root,name));
    if(file.readUInt32LE(0)!==0x46546c67||file.readUInt32LE(4)!==2||file.readUInt32LE(8)!==file.length)throw Error('Invalid glTF envelope: '+name);
    const doc=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString('utf8'));
    if(doc.buffers.length!==1||doc.buffers[0].uri||doc.images?.some(i=>i.uri))throw Error('External resource in '+name);
    if(!doc.skins?.length||doc.nodes.some(n=>n.mesh!==undefined&&(!n.extras?.joint||n.skin!==0)))throw Error('Missing joint origin: '+name);
    art[match[1]]=file.toString('base64');
  }
  if(!art.Atelier)throw Error('The authored costume GLB is missing');
  return JSON.stringify(art);
}
module.exports={readAtelier};
