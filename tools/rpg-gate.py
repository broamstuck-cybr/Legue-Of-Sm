"""Preflight and probe an isolated candidate. No commits or removal of user files."""
import hashlib,json,os,shutil,subprocess,sys
from pathlib import Path

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from validate_assets import audit,require

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def timing_gate(sample,sha):
    require(sample['package']==sha and not sample['wasHidden'],'wrong package or hidden page')
    require(sample['tier']=='Balanced' and sample['viewport']=={'width':1280,'height':720},'wrong test preset')
    name=sample['renderer'].lower()
    require(name.strip() and all(x not in name for x in ('llvmpipe','swiftshader','software','lavapipe','softpipe','basic render driver')),'physical GPU required')
    for scene in ('lobby','battle'):
        r=sample[scene]
        require(r['seconds']>=(11.95 if scene=='lobby' else 29.95),'short measurement')
        require(r['fps']>=60 and r['frames']>0 and 1000*r['seconds']/r['frames']<=16.6,scene+' below target')
        require(abs(r['frames']/r['seconds']-r['fps'])<.10,'inconsistent time report')

def preflight(dest):
    dest.mkdir(parents=True,exist_ok=False)
    record={'eligible':False,'gate':'assets','errors':[]}
    def run(args,filename,**env):
        with (dest/filename).open('w') as log:
            subprocess.run(args,check=True,stdout=log,cwd=root,env={**os.environ,**env})
        return dest/filename
    try:
        review=audit(root/'assets/manifest.json',True)
        (dest/'asset_audit.json').write_text(json.dumps(review,ensure_ascii=False,indent=2)+'\n')
        require(review['passed'],'rejected before packaging')
        record['gate']='build'
        run(['node','tools/build.cjs'],'build.log')
        run(['node','tools/verify.cjs','--cpu'],'test.log')
        entry=root/'Legue-Of-Sm.html'
        require(entry.stat().st_size<50000000,'package over 50 MB')
        record['sourceHTML']=digest(entry)
        record['gate']='shaders'
        s=json.loads(run(['node','tools/check-shaders.cjs'],'shaders.json').read_text())
        require(not s['errors'] and s['gpu'],'both shader languages required')
        record['gate']='real_time'
        timing=json.loads(run(['node','tools/benchmark.cjs',str(entry)],'timing.json',QUALITY='Balanced',WIDTH='1280',HEIGHT='720').read_text())
        timing_gate(timing,record['sourceHTML'])
        record['timing']=timing
        record['gate']='replay'
        shots=dest/'probe'
        run(['node','tools/geometry-gate.cjs','--native',str(shots),str(entry)],'probe.log',RPG_PROBES='1',GEOMETRY_RIGHT='0')
        report=json.loads((shots/'report.json').read_text())
        require(report['passed'] and not report['errors'] and report['sourceHTML']==digest(entry)==record['sourceHTML'],'unverified capture')
        record['gate']='wireframe'
        run([os.getenv('BLENDER','blender'),'-b','--factory-startup','-Y','--offline-mode','--python-exit-code','2','--python','tools/view-geometry.py','--',str(shots),str(dest/'wire'),'r-cast:wire:1001'],'wire.log')
        captions=['01_idle_front','02_joint_closeup_wireframe','03_mid_combo_slash','04_wide_arena_gi','05_backlight_rim_silhouette','06_vfx_peak_impact']
        record['captures']=[]
        for name,key in zip(captions,['front','r-cast','two-hit','ready','back','oni'],strict=True):
            wire=key=='r-cast'
            src=dest/'wire/r-cast-wire-1001.png' if wire else shots/(key+'-native.png')
            dst=dest/(name+'.png')
            shutil.copyfile(src,dst)
            path=next(x for x in report['paths'] if x['name']==key)
            record['captures'].append(dict(file=dst.name,sha256=digest(dst),camera=path['s']['camera'],frame=path['frame'],source='Blender wire' if wire else 'WebGL 2'))
        require(len({row['sha256'] for row in record['captures']})==6,'duplicate frame')
        record['gate']='independent_review_pending'
        record['duel']=report['duel']
        return 0
    except Exception as exc:
        record['errors'].append(str(exc))
        return 1
    finally:
        (dest/'metrics.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
        print(record['gate'],record['errors'])

if __name__=='__main__':
    require(len(sys.argv)==2,'provide a new output path outside the trial worktree')
    dest=Path(sys.argv[1]).resolve()
    require(not dest.is_relative_to(root),'output must survive trial rollback')
    sys.exit(preflight(dest))
