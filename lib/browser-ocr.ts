// Recognition stays in the browser. Only reviewed uploads/extracted text are sent to SwiftHR.
export async function readScannedDocument(file:File,progress:(message:string)=>void){
 const {createWorker}=await import('tesseract.js');let worker:Awaited<ReturnType<typeof createWorker>>|undefined;
 const recognise=async(image:File|HTMLCanvasElement)=>{if(!worker)worker=await createWorker('eng',1,{logger:m=>progress(m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))});return (await worker.recognize(image)).data.text;};
 try{
  if(file.type!=='application/pdf')return await recognise(file);
  const pdfjs=await import('pdfjs-dist');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  try{const pdf=await task.promise;if(pdf.numPages>10)throw new Error('Use up to 10 pages per scanned document.');const parts:string[]=[];
   for(let i=1;i<=pdf.numPages;i++){progress('Reading page '+i+' of '+pdf.numPages);const page=await pdf.getPage(i),content=await page.getTextContent();let text='',lastY:number|undefined;for(const item of content.items)if('str' in item){const y=item.transform[5];if(lastY!==undefined&&y!==lastY)text+='\n';text+=item.str+(item.hasEOL?'\n':' ');lastY=y;}
    if(text.trim().length<40){const viewport=page.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;const context=canvas.getContext('2d');if(!context)throw new Error('Document canvas unavailable');await page.render({canvas,canvasContext:context,viewport}).promise;text=await recognise(canvas);canvas.width=0;canvas.height=0;}parts.push(text);page.cleanup();
   }return parts.join('\n').slice(0,100000);
  }finally{await task.destroy();}
 }finally{await worker?.terminate();}
}
