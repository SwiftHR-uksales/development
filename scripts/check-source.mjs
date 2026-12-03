import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const ts=require(process.env.RETAILFLOW_TYPESCRIPT_PATH||'typescript');
let files=0;const errors=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 if(['.git','node_modules','.next','playwright-report','test-results'].includes(entry.name))continue;
 const file=path.join(dir,entry.name);
 if(entry.isDirectory()){walk(file);continue;}
 if(!/\.tsx?$/.test(file)||file.endsWith('.d.ts'))continue;
 files++;const source=fs.readFileSync(file,'utf8');
 const result=ts.transpileModule(source,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,isolatedModules:true},reportDiagnostics:true});
 for(const d of result.diagnostics||[])if(d.category===ts.DiagnosticCategory.Error)errors.push(file+': '+ts.flattenDiagnosticMessageText(d.messageText,' '));
 if(/^['"]use client['"]/.test(source)&&/from\s+['"][^'"]*(?:lib\/supabase|lib\/auth)['"]/.test(source))errors.push(file+': server authentication module imported by a client component');
 if(source.includes('NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY'))errors.push(file+': service key must never be public');
}}
walk('.');for(const error of errors)console.error(error);
console.log(`Source checks: ${files} TypeScript/TSX files, ${errors.length} errors. Syntax and client/server boundaries only; run typecheck separately.`);
process.exitCode=errors.length?1:0;
