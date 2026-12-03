import {WorkspaceShell} from '@/components/premium/shell';
import {session} from '@/lib/auth';
const sections=['Overview','My record','Employees','Documents','Absences','Weekly Rota','Timesheets','Analytics','Finance','Invoices','VAT returns','Compliance','Announcements','Settings'];
export default async function Portal({children}:{children:React.ReactNode}) {
 const {profile,client}=await session();
 const items=(profile.role==='super_admin'?['Overview','Organisations','Administrators','Announcements','Settings']:sections).filter(x=>!(x==='My record'&&!['employee','store_manager'].includes(profile.role))&&!(['employee','store_manager'].includes(profile.role)&&x==='Employees')&&!(profile.role==='employee'&&['Compliance','Timesheets','Analytics','Finance','Invoices','VAT returns'].includes(x))&&!(profile.role==='store_manager'&&['Finance','Timesheets','VAT returns'].includes(x)));
 let notificationError=false;
 const notifications:{label:string;count:number;href:string}[]=[];
 if(profile.role!=='super_admin'){const [holidays,absences]=await Promise.all([client.from('holidays').select('id',{count:'exact',head:true}).eq('status','pending'),client.from('absences').select('id',{count:'exact',head:true}).eq('status','pending')]);notificationError=!!(holidays.error||absences.error);if(!holidays.error)notifications.push({label:profile.role==='employee'?'Your pending holidays':'Holiday requests',count:holidays.count||0,href:'/portal/absences'});if(!absences.error)notifications.push({label:profile.role==='employee'?'Your pending absences':'Absence requests',count:absences.count||0,href:'/portal/absences#history'});}
 return <WorkspaceShell name={profile.full_name} organisation={profile.organisations?.name||'Platform administration'} role={profile.role} items={items} notifications={notifications} notificationError={notificationError}>{children}</WorkspaceShell>;
}
