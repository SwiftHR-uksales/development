import {pdfTextRows} from './pdf-text-layout.mjs';
import {parseInvoiceFields} from './invoice-extraction.mjs';
// The document and OCR processing stay on the user's device; assets use SwiftHR's origin.
export async function readScannedDocument(file:File,progress:(message:string)=>void){
 const {createWorker}=await import('tesseract.js');let worker:Awaited<ReturnType<typeof createWorker>>|undefined;
 const recognise=async(image:HTMLCanvasElement)=>{
  if(!worker)worker=await createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,logger:m=>progress(m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))});
  const result=await worker.recognize(image,{rotateAuto:true});return result.data.text;
 };
 const canvasFor=(width:number,height:number)=>{const scale=Math.min(2,2000/width,3000/height,Math.sqrt(5000000/(width*height))),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));return canvas;};
 try{
  if(file.type!=='application/pdf'){
   const bitmap=await createImageBitmap(file);const canvas=canvasFor(bitmap.width,bitmap.height),context=canvas.getContext('2d');if(!context){bitmap.close();throw Error('Document canvas unavailable');}
   try{context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);return (await recognise(canvas)).slice(0,100000);}finally{bitmap.close();canvas.width=0;canvas.height=0;}
  }
  const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  try{const pdf=await task.promise;if(pdf.numPages>10)throw Error('Use up to 10 pages per scanned document.');const parts:string[]=[];
   for(let i=1;i<=pdf.numPages;i++){progress('Reading page '+i+' of '+pdf.numPages);const page=await pdf.getPage(i),content=await page.getTextContent();let text=pdfTextRows(content.items);const fields=parseInvoiceFields(text),missing=Object.values(fields).filter(v=>v===null).length;
    if(text.trim().length<40||(/invoice|credit note/i.test(text)&&missing>=3)){const base=page.getViewport({scale:1}),canvas=canvasFor(base.width,base.height),viewport=page.getViewport({scale:canvas.width/base.width}),context=canvas.getContext('2d');if(!context)throw Error('Document canvas unavailable');try{await page.render({canvas,canvasContext:context,viewport}).promise;const scanned=await recognise(canvas);if(!text.trim()||Object.values(parseInvoiceFields(scanned)).filter(v=>v!==null).length>Object.values(fields).filter(v=>v!==null).length)text=scanned;}finally{canvas.width=0;canvas.height=0;}}parts.push(text);page.cleanup();
   }return parts.join('\n').slice(0,100000);
  }finally{await task.destroy();}
 }finally{await worker?.terminate();}
}
