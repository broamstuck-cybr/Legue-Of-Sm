"""Fast fixtures for the validator. Test geometry is never a shipped asset."""
from pathlib import Path
import runpy,sys,unittest,json,hashlib
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from validate_assets import topology,ROOT

timing_gate=runpy.run_path(str(ROOT/'tools/rpg-gate.py'))['timing_gate']
class Gate(unittest.TestCase):
    def setUp(self):
        self.p=np.array([[0,0,0],[1,0,0],[0,1,0],[0,0,1]],float)
        self.f=np.array([[0,2,1],[0,1,3],[0,3,2],[1,2,3]])
        self.n=self.p-self.p.mean(0)
        self.m={'package':'x','wasHidden':False,'tier':'Balanced','viewport':{'width':1280,'height':720},
            'renderer':'hardware fixture','lobby':{'seconds':12,'fps':61,'frames':732},
            'battle':{'seconds':30,'fps':61,'frames':1830}}
    def test_closed_and_uv_seams(self):
        topology(self.p,self.f,self.n)
        i=self.f.ravel()
        topology(self.p[i],np.arange(12).reshape(4,3),self.n[i])
    def test_open_shell(self):
        with self.assertRaises(ValueError):topology(self.p,self.f[:-1],self.n)
    def test_inside_out(self):
        with self.assertRaises(ValueError):topology(self.p,self.f[:,::-1],-self.n)
    def test_bad_normals(self):
        with self.assertRaises(ValueError):topology(self.p,self.f,-self.n)
    def test_two_shells_touching_at_vertex(self):
        with self.assertRaisesRegex(ValueError,'split fan'):
            topology(np.concatenate((self.p,-self.p)),np.concatenate((self.f,self.f[:,::-1]+4)),np.concatenate((self.n,-self.n)))
    def test_timing(self):
        timing_gate(self.m,'x')
        self.m['battle'].update(fps=60,frames=1800)
        with self.assertRaises(ValueError):timing_gate(self.m,'x')
    def test_software(self):
        self.m['renderer']='ANGLE llvmpipe'
        with self.assertRaises(ValueError):timing_gate(self.m,'x')
    def test_stale(self):
        with self.assertRaises(ValueError):timing_gate(self.m,'y')
    def test_evidence(self):
        d=ROOT/'artifacts/baseline'
        data=json.loads((d/'metrics.json').read_text())
        self.assertEqual(len(data['captures']),6)
        for item in data['captures']:
            self.assertEqual(hashlib.sha256((d/item['file']).read_bytes()).hexdigest(),item['sha256'])
        self.assertEqual(data['timing']['package'],data['sourceHTML'])
if __name__=='__main__':unittest.main()
