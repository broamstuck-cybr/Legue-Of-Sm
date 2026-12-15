// Isolated, sandboxed desktop Chromium. No connection to user browser profiles.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),path.resolve('../build/test')]}));
const file=name=>pathToFileURL(path.resolve(name)).href;
function launch(){
  const executablePath=process.env.BROWSER||[chromium.executablePath(),'/opt/brave-bin/brave',
    '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find(p=>fs.existsSync(p));
  if(!executablePath)throw Error('Set BROWSER to an installed Chromium executable. This test does not download browsers.');
  const vulkan=process.platform==='linux'&&process.env.NATIVE_ANGLE!=='0';
  const args=['--enable-gpu',...(vulkan?['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface']:[])];
  return chromium.launch({executablePath,headless:true,chromiumSandbox:true,args});
}
module.exports={file,launch};
