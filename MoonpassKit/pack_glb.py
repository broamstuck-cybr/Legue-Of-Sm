"""Attach validated offline WebP atlas data to Blender GLB streams."""
from pathlib import Path
import json, struct, sys
D=Path(__file__).resolve().parent
build=D.parent/'Build'
target=D.parent/'Moonpass/public/assets'
def chunk(data,tag,pad):
    data+=pad*((-len(data))%4)
    return struct.pack('<I4s',len(data),tag)+data
def pack(name,dest,maps,meta=None,clips=None):
    raw=(build/(name+'.glb')).read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    g=json.loads(raw[20:20+n])
    for node in g["nodes"]:
        if "scale" in node and max(abs(x-1) for x in node["scale"])<.000003:node.pop("scale")
    data=bytearray(raw[28+n:]);used='EXT_texture_webp'
    g['images']=[];g['textures']=[]
    g['extensionsUsed']=list(set(g.get('extensionsUsed',[])+[used]))
    g['extensionsRequired']=[used]
    g['samplers']=[dict(wrapS=33071,wrapT=33071)]
    for i,f in enumerate(maps):
        im=Path(f).read_bytes()
        data+=bytes(-len(data)%4)
        g['images'].append(dict(mimeType='image/webp',bufferView=len(g['bufferViews'])))
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(im)))
        data+=im
        g['textures'].append(dict(sampler=0,extensions={used:dict(source=i)}))
    g['materials']=[dict(name=name,extras=dict(ILM='AO_SPEC_RAMP',normalConvention='OpenGL',**(meta or {})),
        pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.58),
        normalTexture=dict(index=1),occlusionTexture=dict(index=2),emissiveTexture=dict(index=3),emissiveFactor=[0,0,0])]
    for mesh in g['meshes']:
        for p in mesh['primitives']:p['material']=0
    g['buffers'][0]['byteLength']=len(data)
    if clips:
        for clip in g.get('animations',[]):clip['name']=clips.get(clip['name'],clip['name'])
    stream=chunk(json.dumps(g,separators=(',',':')).encode(),b'JSON',b' ')+chunk(bytes(data),b'BIN\0',b'\0')
    f=target/dest
    f.parent.mkdir(exist_ok=True,parents=True)
    f.write_bytes(struct.pack('<4sII',b'glTF',2,len(stream)+12)+stream)
    print(dest,len(stream)+12,'bytes',len(g.get('animations',[])),'clips')
def maps(folder):
    return [folder/(a+'.webp') for a in ('Silk','NormalGL','ILM','EmissiveMask')]
if __name__=='__main__':
    pack('tail','hero/Tide.glb',maps(build/'Maps512'))
