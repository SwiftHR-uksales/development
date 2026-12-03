import {copyFile,mkdir} from 'node:fs/promises';
// Keep PDF rendering code on SwiftHR's origin and matched to the installed PDF.js version.
await mkdir('public',{recursive:true});
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','public/pdf.worker.min.mjs');
