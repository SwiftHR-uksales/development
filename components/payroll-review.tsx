'use client';
import {createContext,useContext,useState} from 'react';
import {Submit} from './submit';
const DirtyContext=createContext(false);
export function PayrollReview({children}:{children:React.ReactNode}) {
 const [dirty,setDirty]=useState(false);
 return <DirtyContext.Provider value={dirty}><div onSubmitCapture={event=>{if(event.target instanceof HTMLFormElement&&event.target.querySelector('select[name^=page_]'))setDirty(true)}} onChange={event=>{if(event.target instanceof HTMLSelectElement&&event.target.name.startsWith('page_'))setDirty(true)}}>{dirty&&<p role="status" className="bg-amber-50 text-amber-900 p-4 rounded mb-5">You have unsaved page assignments. Save your review before publishing.</p>}{children}</div></DirtyContext.Provider>;
}
export function PublishPayrollButton({disabled}:{disabled:boolean}) {
 const dirty=useContext(DirtyContext);
 return <Submit disabled={disabled||dirty}>Publish payslips</Submit>;
}

export function PayrollConfirmation() {
 const dirty=useContext(DirtyContext);
 return <label className="flex gap-3 items-center mb-4"><input className="w-auto" name="confirmed" type="checkbox" value="yes" required disabled={dirty}/>I have checked every saved page assignment against the original PDF.</label>;
}
