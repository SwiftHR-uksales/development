'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
export function DocumentTabs({company,employee,initialTab}:{company:ReactNode;employee:ReactNode;initialTab:0|1}){
 const [active,setActive]=useState<number>(initialTab);const tabs=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{const sync=()=>setActive(['#employee-files','#payslips'].includes(window.location.hash)?1:window.location.hash==='#company'?0:initialTab);sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);},[initialTab]);
 useEffect(()=>{if(active===1&&window.location.hash==='#payslips')document.getElementById('payslips')?.scrollIntoView({block:'start'});},[active]);
 function select(index:number,focus=false){setActive(index);window.history.replaceState(null,'',index===0?'?tab=company#company':'?tab=employee#employee-files');if(focus)tabs.current[index]?.focus();}
 return <><div role="tablist" aria-label="Document categories" className="document-tabs">{['Company documents','Employee documents'].map((label,index)=><button key={label} ref={el=>{tabs.current[index]=el;}} id={'document-tab-'+index} type="button" role="tab" aria-selected={active===index} aria-controls={'document-panel-'+index} tabIndex={active===index?0:-1} onClick={()=>select(index)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();select(e.key==='Home'?0:e.key==='End'?1:1-index,true);}}}>{label}</button>)}</div><div id="document-panel-0" role="tabpanel" aria-labelledby="document-tab-0" hidden={active!==0} tabIndex={0}>{company}</div><div id="document-panel-1" role="tabpanel" aria-labelledby="document-tab-1" hidden={active!==1} tabIndex={0}>{employee}</div></>;
}
