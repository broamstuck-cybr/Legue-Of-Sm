// The release gate never rewrites the package under test or downloads software.
const {execFileSync}=require('node:child_process');
const run=(name,...args)=>execFileSync(process.execPath,['tools/'+name+'.cjs',...args],{stdio:'inherit'});
run('build','--check');
run('bake-gorge','--check');
run('bake-skylight','--check');
run('bake-brow','--check');
run('test');
run('check-skin');
run('check-motion');
if(!process.argv.includes('--cpu')){
  run('check-shaders');
  run('playthrough');
}else console.log('CPU checks only. No rendering route exercised.');
