import {WorkspaceShell} from '@/components/premium/shell';
import {session} from '@/lib/auth';
const sections=['Overview','My record','Employees','Documents','Absences','Weekly Rota','Timesheets','Analytics','Finance','Invoices','VAT returns','Compliance','Announcements','Settings'];
export default async function Portal({children}:{children:React.ReactNode}) {
 const {profile,client}=await session();
 const items=(profile.role==='super_admin'?['Overview','Organisations','Administrators','Enquiries','Announcements','Settings']:sections).filter(x=>!(x==='My record'&&!['employee','store_manager'].includes(profile.role))&&!(['employee','store_manager'].includes(profile.role)&&x==='Employees')&&!(profile.role==='employee'&&['Timesheets','Analytics','Finance','Invoices','VAT returns'].includes(x))&&!(profile.role==='store_manager'&&['Finance','Timesheets','VAT returns'].includes(x)));
 let notificationError=false;
 const notifications:{label:string;count:number;href:string}[]=[];
 const inbox=await client.from('notifications').select('label,href',{count:'exact'}).is('read_at',null).order('created_at',{ascending:false}).limit(5);
 notificationError=!!inbox.error;
 if(!inbox.error){notifications.push(...(inbox.data||[]).map(n=>({...n,count:1})));if((inbox.count||0)>5)notifications.push({label:'More unread notifications',count:(inbox.count||0)-5,href:'/portal/notifications'});}
 return <WorkspaceShell name={profile.full_name} organisation={profile.organisations?.name||'Platform administration'} role={profile.role} items={items} notifications={notifications} notificationError={notificationError}>{children}</WorkspaceShell>;
}
