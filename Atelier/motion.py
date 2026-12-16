"""Bake only local motion deltas from a CC0 humanoid reference. Never transfer its mesh."""
from forge import *
from scipy.spatial.transform import Rotation as R
def retarget(A):
 h=GLB(D/'Input/Motion.glb');G=h.g;g=A.g
 names={'pelvis':'C_Hips','spine_01':'C_Spine','spine_02':'C_Chest','spine_03':'C_UpperChest','neck_01':'C_Neck','Head':'C_Head'}
 for s in 'lr':
  for src,dst in zip('thigh calf foot ball clavicle upperarm lowerarm hand'.split(),'UpperLeg LowerLeg Foot ToeBase Shoulder UpperArm LowerArm Hand'.split()):names[src+'_'+s]=s.upper()+'_'+dst
  for k,l in zip(['thumb','index','middle','ring','pinky'],['Thumb','Index','Middle','Ring','Little']):
   for i in range(1,4):names[f'{k}_0{i}_{s}']=s.upper()+'_'+l+str(i)
 out={n['name']:i for i,n in enumerate(g['nodes'])}
 world={};rot={}
 def walk(i,par):
  n=G['nodes'][i];world[i]=par;rot[i]=R.from_quat(n.get('rotation',[0,0,0,1]))
  for k in n.get('children',[]):walk(k,par*rot[i])
 for r in G['scenes'][0]['nodes']:walk(r,R.identity())
 g['animations']=[]
 clips='Idle_Loop Jog_Fwd_Loop Sprint_Loop Roll Jump_Loop Sword_Regular_A Sword_Regular_B Sword_Regular_C Spell_Simple_Shoot Death01'.split()
 for clip in G['animations']:
  if clip['name'] not in clips:continue
  sam=[];cha=[];tmap={}
  for c in clip['channels']:
   prop=c['target']['path'];i=c['target']['node'];n=G['nodes'][i];name=n['name']
   if name not in names:continue
   o=out['J_Bip_'+names[name]]
   s=clip['samplers'][c['sampler']];time=s['input']
   if time not in tmap:tmap[time]=A.attr(h.read(time,'SCALAR'),'SCALAR')
   if prop=='rotation':
    q=R.from_quat(h.read(s['output'],'VEC4'))
    val=(world[i]*q*rot[i].inv()*world[i].inv()).as_quat()
    for j in range(1,len(val)):
     if np.dot(val[j-1],val[j])<0:val[j]*=-1
   elif name=='pelvis' and prop=='translation':
    val=world[i].apply(h.read(s['output'],'VEC3')-n['translation'])*1.085+g['nodes'][o]['translation']
   else:continue
   cha.append(dict(target=dict(node=o,path=prop),sampler=len(sam)))
   sam.append(dict(input=tmap[time],output=A.attr(val),interpolation='LINEAR'))
  g['animations'].append(dict(name=clip['name'],samplers=sam,channels=cha))
 assert len(g['animations'])==len(clips)
