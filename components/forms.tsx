import {PASSWORD_PATTERN,PASSWORD_HELP} from '@/lib/password-policy.mjs';
import {Button} from './ui/button';
import {DateInput} from './date-input';
export function Field({name,label,type='text',required=true,value,step}:{name:string;label:string;type?:string;required?:boolean;value?:string|number|null;step?:string|number}) {return <div><label>{label}{type==='date'?<DateInput name={name} label={label} value={value?String(value):undefined} required={required}/>:<input name={name} type={type} step={step} required={required} defaultValue={value??undefined} minLength={type==='password'?8:undefined} pattern={type==='password'?PASSWORD_PATTERN:undefined} title={type==='password'?PASSWORD_HELP:undefined}/>}</label>{type==='password'&&<p className="muted text-xs mt-2">{PASSWORD_HELP}</p>}</div>}
export function Hidden({name,value}:{name:string;value:string}){return <input type="hidden" name={name} value={value}/>}
export function EmployeeSelect({employees,required=true}:{employees:{id:string;full_name:string}[];required?:boolean}) {return <label>Employee<select aria-label="Employee" name="employee_id" required={required}><option value="">Select employee</option>{employees.map(e=><option key={e.id} value={e.id}>{e.full_name}</option>)}</select></label>}
export {Submit} from './submit';
export function Empty({children='No records yet.'}:{children?:React.ReactNode}){return <p className="empty-state">{children}</p>}
export function Delete({table,id,action}:{table:string;id:string;action:(f:FormData)=>Promise<void>}){return <form action={action}><Hidden name="table" value={table}/><Hidden name="id" value={id}/><Button variant="outline">Delete</Button></form>}
