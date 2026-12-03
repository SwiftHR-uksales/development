'use client';
import {useRef,useState} from 'react';
import {Camera,FolderOpen,RotateCcw,UploadCloud} from 'lucide-react';
export function FileDrop({label='File (PDF, JPEG or PNG · max 4 MB)',accept='application/pdf,image/jpeg,image/png',name='file',extract=false}:{label?:string;accept?:string;name?:string;extract?:boolean}){
 const input=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null),generation=useRef(0),selected=useRef<File|null>(null);
 const [active,setActive]=useState(false),[fileName,setFileName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[text,setText]=useState(''),[message,setMessage]=useState('');
 async function choose(file:File,assign=false){const job=++generation.current;setError('');setText('');selected.current=file;
  if(!file.size||file.size>4194304||!accept.split(',').includes(file.type)){setError('Choose a PDF, JPEG or PNG up to 4 MB.');if(input.current){input.current.value='';input.current.setCustomValidity('');}setFileName('');setBusy(false);return;}
  if(assign&&input.current){const transfer=new DataTransfer();transfer.items.add(file);input.current.files=transfer.files;}
  setFileName(file.name);if(!extract){input.current?.setCustomValidity('');return;}setBusy(true);setMessage('Reading document…');input.current?.setCustomValidity('Wait for document reading to finish.');
  try{const {readScannedDocument}=await import('@/lib/browser-ocr'),result=await readScannedDocument(file,m=>{if(job===generation.current)setMessage(m)});if(job!==generation.current)return;if(!result.trim())throw Error('No readable text');setText(result);setMessage('Document read. Details will be filled automatically for your review.');input.current?.setCustomValidity('');}
  catch{if(job===generation.current){setError('We could not read this scan. Try again, or take a sharp, well-lit photo of the whole document.');setMessage('');input.current?.setCustomValidity('Retry document reading or choose a clearer scan.');}}
  finally{if(job===generation.current)setBusy(false);}
 }
 return <div className={'file-drop simple-upload'+(active?' dragging':'')} aria-busy={busy} onDragOver={e=>{e.preventDefault();setActive(true)}} onDragLeave={()=>setActive(false)} onDrop={e=>{e.preventDefault();setActive(false);if(e.dataTransfer.files.length!==1){setError('Choose one file at a time.');return;}void choose(e.dataTransfer.files[0],true);}}>
  <UploadCloud size={25} aria-hidden="true"/><strong className="upload-label">{label}</strong>
  <input ref={input} className="upload-native-input" aria-label={label} type="file" name={name} accept={accept} required onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file)}}/>
  <p className="upload-filename">{fileName||'Drop a document here, scan it or browse.'}</p><div className="upload-buttons"><button type="button" className="document-action" onClick={()=>input.current?.click()}><FolderOpen size={16}/>Browse files</button>{accept.includes('image/')&&<button className="document-action" type="button" onClick={()=>camera.current?.click()}><Camera size={16}/>Scan document</button>}</div>
  {accept.includes('image/')&&<input ref={camera} className="upload-native-input" aria-label="Scan document with camera" type="file" accept="image/jpeg,image/png" capture="environment" onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file,true)}}/>}
  {extract&&<input type="hidden" name="extracted_text" value={text}/>}<p role="status" className="muted text-xs">{message}</p>{error&&<><p role="alert" className="text-red-700 text-sm">{error}</p>{extract&&selected.current&&<button type="button" className="document-action" disabled={busy} onClick={()=>selected.current&&void choose(selected.current)}><RotateCcw size={15}/>Retry reading</button>}</>}
 </div>;
}
