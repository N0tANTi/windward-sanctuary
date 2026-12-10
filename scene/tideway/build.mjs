import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
export const dir=path.dirname(fileURLToPath(import.meta.url)),out=path.resolve(dir,'../../output/tideway/sideslip');
export const deps=createRequire(path.resolve(dir,'../cloud_pass/package.json'));
export async function build(){
  const modules=path.resolve(dir,'../cloud_pass/node_modules');
  const bundle=await deps('esbuild').build({nodePaths:[modules],entryPoints:[path.join(dir,'main.js')],bundle:true,write:false,minify:true,format:'iife',target:'es2022'});
  const [tmpl,music,license]=await Promise.all([readFile(path.join(dir,'page.html'),'utf8'),readFile(path.join(out,'tideway.wav')),readFile(path.join(modules,'three/LICENSE'),'utf8')]);
  const code='/*\n'+license+'\n*/\n'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  await mkdir(out,{recursive:true});await writeFile(path.join(out,'index.html'),tmpl.replace('@@SOUND@@',()=>music.toString('base64')).replace('/*@@SCRIPT@@*/',()=>code));
}
if(pathToFileURL(process.argv[1]).href===import.meta.url)await build();
