import {dir,dependencies} from './build.mjs';
import path from 'node:path';
const {build}=dependencies('esbuild');
const bundle=await build({entryPoints:[path.join(dir,'check_course.js')],nodePaths:[path.resolve(dir,'../cloud_pass/node_modules')],
  bundle:true,write:false,platform:'node',format:'esm',minify:true});
const check=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
try{check.checkCourse();}catch(e){console.error(e.message);process.exitCode=1;}
