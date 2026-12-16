"""Studio gate. Fail closed on altered geometry, unknown sources, or interrupted exports."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parent))
from validate_assets import audit,GLB
assets=root/'public/assets'
def verify():
 report=audit(assets/'manifest.json')
 err=report['failures']
 units={r['id']:r for r in report['units']}
 required={'Lotus','Cuff','Stream','Wing','Minaret','Course','Steps','Beacon','Rail','Lintel','Oracle'}
 if set(units)!=required:err.append('Asset allowlist mismatch')
 total=sum(units[k]['triangles']*n for k,n in [('Lotus',1),('Wing',1),('Stream',2),('Cuff',2)])
 report['outfit_triangles']=total
 if total>30000:err.append('Assembled character over 30000')
 if units['Oracle']['triangles']>12000:err.append('Boss over budget')
 for f in (root/'public').rglob('*'):
  if not f.is_file():continue
  if f.is_symlink() or f.suffix not in ['.glb','.webp','.json']:err.append('Invalid input '+f.name)
  if f.suffix!='.glb':continue
  h=GLB(f);g=h.g
  for m in g['meshes']:
   for p in m['primitives']:
    a=p['attributes']
    if 'COLOR_0' in a:
     vals=h.read(a['COLOR_0'],'VEC3')
     if vals.min()<0 or vals.max()>1 or len(np.unique(vals,axis=0))>12:err.append('Unexpected vertex paint '+f.name)
    for morph in p.get('targets',[]):
     if h.read(morph['POSITION'],'VEC3').shape!=h.read(a['POSITION'],'VEC3').shape:err.append('Face topology mismatch')
  if f.stem=='Lotus':
   names={a['name'] for a in g['animations']}
   if not {'Idle_Loop','Jog_Fwd_Loop','Sprint_Loop','Roll','Jump_Loop','Sword_Regular_A','Sword_Regular_B','Sword_Regular_C','Spell_Simple_Shoot','Death01'}<=names:err.append('Missing action')
   if not {'J_Bip_C_Neck','J_Bip_R_Hand','J_Bip_L_Foot','J_Bip_R_Index3'}<={n['name'] for n in g['nodes']}:err.append('Missing rig')
   for a in g['animations']:
    for c in a['channels']:
     t=c['target'];s=a['samplers'][c['sampler']]
     k=h.read(s['input'],'SCALAR').ravel()
     v=h.read(s['output'],'VEC4' if t['path']=='rotation' else 'VEC3')
     if len(k)!=len(v) or (np.diff(k)<=0).any() or t['node']>=len(g['nodes']):err.append('Bad clip '+a['name'])
     if v.shape[1]==4 and not np.allclose(np.linalg.norm(v,axis=1),1,atol=.0001):err.append('Invalid rotation')
  if f.parent.name=='env':
   mat=g['materials'][0];idx=mat['pbrMetallicRoughness']['baseColorTexture']['index']
   src=g['textures'][idx]['extensions']['EXT_texture_webp']['source']
   import io
   pixels=np.asarray(Image.open(io.BytesIO(h.view(g['images'][src]['bufferView'])[0])).convert('RGB'),dtype=float)
   for axis in (0,1):
    seam=np.abs(pixels.take(0,axis)-pixels.take(-1,axis)).mean()
    if seam>np.abs(np.diff(pixels,axis=axis)).mean()*3+4:err.append('High contrast seam '+f.name)
 sky=root/'public/sky/Night.webp'
 with Image.open(sky) as im:
  if im.size!=(2048,1024) or im.format!='WEBP':err.append('Night sky dimensions')
  im.load()
 report['stage_bytes']=sum(p.stat().st_size for p in (root/'public').rglob('*') if p.is_file())
 if report['stage_bytes']>=50000000:err.append('Stage exceeds budget')
 report['passed']=not err
 return report
if __name__=='__main__':
 try:r=verify()
 except Exception as e:r=dict(passed=False,failures=[repr(e)])
 print(json.dumps(r,indent=2));sys.exit(int(not r['passed']))
