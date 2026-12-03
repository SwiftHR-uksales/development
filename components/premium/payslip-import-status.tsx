'use client';
import {useEffect} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
export function PayslipImportStatus({remaining,attention}:{remaining:number;attention:number}){
 const router=useRouter();useEffect(()=>{if(!remaining)return;const timer=setTimeout(()=>router.refresh(),3000);return()=>clearTimeout(timer);},[remaining,router]);
 if(!remaining&&!attention)return null;
 return <div className="premium-notice mb-5" role="status">{remaining>0?<p>Reading {remaining} existing payslip sources automatically. Totals are provisional until this finishes.</p>:<p>{attention} payslip sources have incomplete or conflicting payroll details and are excluded from totals. <Link className="text-action" href="/portal/documents?tab=employee#payslips">Check them in Documents →</Link></p>}</div>;
}
