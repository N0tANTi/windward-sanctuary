import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

export const dir=path.dirname(fileURLToPath(import.meta.url));
export const out=path.resolve(dir,'../../output/vane_pass/cloudrift');
// Use the project's pinned Three.js, bundler and browser driver.
export const dependencies=createRequire(path.resolve(dir,'../cloud_pass/package.json'));
const {build}=dependencies('esbuild');
const modules=path.resolve(dir,'../cloud_pass/node_modules');
const config={nodePaths:[modules],bundle:true,write:false,minify:true,format:'iife',target:'es2022'};
const worker=await build({...config,entryPoints:[path.join(dir,'score-worker.js')]});
const bundle=await build({...config,entryPoints:[path.join(dir,'main.js')],
  define:{__SCORE_WORKER__:JSON.stringify(worker.outputFiles[0].text)}});
const template=await readFile(path.join(dir,'page.html'),'utf8');
const license=await readFile(path.join(modules,'three/LICENSE'),'utf8');
const script=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await mkdir(out,{recursive:true});
await writeFile(path.join(out,'index.html'),template.replace('/*__FLIGHT__*/',()=> '/*\n'+license+'\n*/\n'+script));
