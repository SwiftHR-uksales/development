'use client';
import {useRef,useState} from 'react';
import {Camera,UploadCloud} from 'lucide-react';
export function FileDrop({label='File (PDF, JPEG or PNG · max 4 MB)',accept='application/pdf,image/jpeg,image/png',name='file',extract=false}:{label?:string;accept?:string;name?:string;extract?:boolean}){
 const input=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null),generation=useRef(0);const [active,setActive]=useState(false),[fileName,setFileName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[text,setText]=useState(''),[message,setMessage]=useState('');
 async function choose(file:File,assign=false){const job=++generation.current;setError('');setText('');if(file.size>4194304||!accept.split(',').includes(file.type)){setError('Choose an accepted file type up to 4 MB.');if(input.current){input.current.value='';input.current.setCustomValidity('');}setFileName('');setBusy(false);return;}
  if(assign&&input.current){const transfer=new DataTransfer();transfer.items.add(file);input.current.files=transfer.files;}
  setFileName(file.name);if(!extract){input.current?.setCustomValidity('');return;}setBusy(true);setMessage('Reading document…');input.current?.setCustomValidity('Wait for document reading to finish.');
  try{const {readScannedDocument}=await import('@/lib/browser-ocr'),result=await readScannedDocument(file,m=>{if(job===generation.current)setMessage(m)});if(job===generation.current){setText(result);setMessage(result.trim()?'Document read. Check extracted details against the source.':'No readable text found. You can enter the details after upload.');}}
  catch{if(job===generation.current)setMessage('Automatic reading was unavailable. Upload and enter the details manually.');}
  finally{if(job===generation.current){setBusy(false);input.current?.setCustomValidity('');}}
 }
 return <div className={'file-drop simple-upload'+(active?' dragging':'')} aria-busy={busy} onDragOver={e=>{e.preventDefault();setActive(true)}} onDragLeave={()=>setActive(false)} onDrop={e=>{e.preventDefault();setActive(false);if(e.dataTransfer.files.length!==1){setError('Choose one file at a time.');return;}void choose(e.dataTransfer.files[0],true);}}>
  <UploadCloud size={27} aria-hidden="true"/><label>{label}<input ref={input} type="file" name={name} accept={accept} required onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file)}}/></label>
  <p className="muted text-xs">{fileName||'Drop a document here or browse files.'}</p>{accept.includes('image/')&&<><button className="document-action" type="button" onClick={()=>camera.current?.click()}><Camera size={16}/>Scan document</button><input ref={camera} className="sr-only" aria-label="Scan document with camera" type="file" accept="image/jpeg,image/png" capture="environment" onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file,true)}}/></>}
  {extract&&<input type="hidden" name="extracted_text" value={text}/>}<p role="status" className="muted text-xs">{message}</p>{error&&<p role="alert" className="text-red-700 text-xs">{error}</p>}
 </div>;
}
