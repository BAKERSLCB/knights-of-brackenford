// Usage from the checkout: node scripts/stud-review/build.mjs /path/to/Knights-of-Brackenford.html
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url)), root=resolve(here,'../..');
const dest=resolve(process.argv[2] ?? 'e2e-output/stud-book/Knights-of-Brackenford.html');
// Recreate the week eleven fixture at build time. The bots and their test dependencies stay out of the game.
const reader=await createServer({root,configFile:false,appType:'custom',
  server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
let monday;
try {
  const {lastMonday}=await reader.ssrLoadModule('/tests/knights/lastMonday.ts');
  monday=lastMonday();
} finally {
  await reader.close();
}
const report=await build({
  configFile:false,root,base:'./',publicDir:false,logLevel:'error',
  define:{__NRL_PLATFORM__:JSON.stringify('web'),__LAST_MONDAY__:JSON.stringify(monday)},
  build:{
    target:'es2020',assetsInlineLimit:50000000,write:false,minify:'esbuild',cssCodeSplit:false,
    // Library mode inlines the font and art and leaves the main game entry points alone.
    lib:{entry:resolve(root,'src/labs/knights/stud-review/morning.ts'),formats:['iife'],name:'Brackenford'},
    rollupOptions:{output:{inlineDynamicImports:true}},
  },
});
const items=(Array.isArray(report)?report:[report]).flatMap(r=>r.output);
if (items.filter(i=>i.type==='chunk').length!==1 || items.some(i=>i.type==='asset' && !i.fileName.endsWith('.css')))
  throw Error('The review needs another file. Inspect '+items.map(i=>i.fileName));
const app=items.find(i=>i.type==='chunk').code, css=items.filter(i=>i.type==='asset').map(i=>i.source).join('\n');
const licence=await readFile(resolve(root,'src/art/knights/assets/type/OFL-Jersey-10.txt'),'utf8');
const markup=`<!doctype html><html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#141b2d"><title>Knights of Brackenford · The Stud Book</title>
<style>body{margin:0;background:#121a2b;color:#fff6dc;font:16px system-ui}${css}</style></head>
<body><main id="morning">Opening the stable…</main><div id="house"></div><noscript>Open this file in your browser with JavaScript enabled.</noscript>
<script type="text/plain" id="jersey-10-licence">${licence}</script>
<script>${app.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
await mkdir(dirname(dest),{recursive:true});
await writeFile(dest,markup);
console.log(`Single file · ${Buffer.byteLength(markup)} bytes · ${dest}`);
