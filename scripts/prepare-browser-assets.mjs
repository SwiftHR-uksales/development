import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
await mkdir('public/ocr',{recursive:true});
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','public/pdf.worker.min.mjs');
await copyFile('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
await copyFile('node_modules/tesseract.js/LICENSE.md','public/ocr/engine-LICENSE.txt');
await copyFile('node_modules/tesseract.js-core/LICENSE','public/ocr/core-LICENSE.txt');
for(const variant of ['','-simd','-relaxedsimd'])await copyFile(`node_modules/tesseract.js-core/tesseract-core${variant}-lstm.wasm.js`,`public/ocr/tesseract-core${variant}-lstm.wasm.js`);
// Official Apache-2.0 English LSTM model; pinned and verified before use.
const model='public/ocr/eng.traineddata.gz',sha='7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2';
const verified=data=>createHash('sha256').update(data).digest('hex')===sha;
let cached=false;try{cached=verified(gunzipSync(await readFile(model)));}catch{}
if(!cached){const response=await fetch('https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/923915d4ced2a7235221788285785a29c4a42d4a/eng.traineddata',{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Unable to download pinned OCR model');const data=new Uint8Array(await response.arrayBuffer());if(!verified(data))throw Error('OCR model checksum mismatch');await writeFile(model,gzipSync(data,{level:9}));}
console.log('Prepared same-origin PDF/OCR workers, browser cores and verified English model.');
