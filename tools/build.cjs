// No runtime requests: use the existing studio dependency cache or a project npm install.
const fs=require('node:fs'), path=require('node:path');
const resolve=name=>require.resolve(name,{paths:[process.cwd(),path.resolve('../build/test')]});
const esbuild=require(resolve('esbuild'));
const read=(file)=>fs.readFileSync(file,'utf8');
const inline=(file)=>fs.readFileSync(file).toString('base64');
const fonts=['noto-serif-display','be-vietnam-pro'].flatMap((name,i)=>['latin','vietnamese'].map(region=>
  `@font-face{font-family:${i?'Sans':'Inscription'};font-weight:${i?500:400};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,${inline('vendor/'+name+'-'+region+'.woff2')}) format('woff2');${region==='vietnamese'?'unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB;':''}}`)).join('\n');
// Resolve the pinned package's source barrel so esbuild can omit the
// unused Three.js renderer in both math-only bundles.
const opts={alias:{three:'three/src/Three.Core.js'},bundle:true,format:'iife',target:'es2021',legalComments:'inline',write:false,minify:true,charset:'utf8',nodePaths:[path.resolve('../build/test/node_modules')]};
const worker=esbuild.buildSync({...opts,entryPoints:['src/materials.worker.js'],define:{STONE_PACK:require('./stonepack.cjs').readStone(),COURT_SKY:require('./bake-skylight.cjs').readSky(),GORGE_LIGHT:require('./bake-gorge.cjs').readGorge()}}).outputFiles[0].text;
const reserve=esbuild.buildSync({...opts,entryPoints:['src/reserve.worker.js']}).outputFiles[0].text;
const code=esbuild.buildSync({...opts,entryPoints:['src/main.js'],define:{MATERIAL_WORKER:JSON.stringify(worker),RESERVE_WORKER:JSON.stringify(reserve),ATELIER_GLB:require('./artpack.cjs').readAtelier()}}).outputFiles[0].text;
const licenses=fs.readdirSync('vendor').filter(n=>n.endsWith('txt')).map(n=>read('vendor/'+n)).join('\n');
const page=read('src/page.html').replace('/*INLINE_STYLE*/',()=>fonts+'\n'+read('src/ui.css')).replace('/*INLINE_SCRIPT*/',()=>code.replace(/<\/script/gi,'<\\/script'));
const target='Legue-Of-Sm.html';
const result=page.replace(/[ \t]+(?=\r?\n)/g,'')+'\n<!--\n'+licenses.replaceAll('--','—')+'\n-->\n';
if(process.argv.includes('--check')){
  if(!fs.existsSync(target)||read(target)!==result)throw Error('Standalone build is not current. Run npm run build first.');
}else fs.writeFileSync(target,result);
console.log(target,Buffer.byteLength(result),'bytes',require('node:crypto').createHash('sha256').update(result).digest('hex'));
