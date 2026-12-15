// Use npm ci dependencies by default. This also lets a shared developer cache run the same suite.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tests=fs.readdirSync('tests').filter(n=>n.endsWith('.test.mjs')).sort().map(n=>path.join('tests',n));
let result;
if(fs.existsSync('node_modules/three')){
  result=spawnSync(process.execPath,['--test',...tests],{stdio:'inherit'});
}else{
  const cache=path.resolve('../build/test/node_modules');
  const {buildSync}=require(require.resolve('esbuild',{paths:[process.cwd(),path.dirname(cache)]}));
  const bundle=buildSync({stdin:{contents:tests.map(f=>'import '+JSON.stringify('./'+f.replaceAll('\\','/'))+';').join('\n'),resolveDir:process.cwd()},bundle:true,platform:'node',target:'node20',format:'cjs',write:false,nodePaths:[cache]}).outputFiles[0].text;
  result=spawnSync(process.execPath,['--input-type=commonjs'],{input:bundle,stdio:['pipe','inherit','inherit']});
}
if(result.error)throw result.error;
process.exitCode=result.status??1;
