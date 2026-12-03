import localFont from 'next/font/local';
import './globals.css';
import './premium.css';
const inter=localFont({src:'../public/fonts/inter.woff2',variable:'--font-inter',display:'swap',weight:'100 900'});
const jakarta=localFont({src:'../public/fonts/plus-jakarta-sans.woff2',variable:'--font-jakarta',display:'swap',weight:'200 800'});
export const metadata={title:'SwiftHR | Workforce & Rota Management',description:'HR made simple. Business made better. Manage your people in one connected platform.'};
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><body className={`${inter.variable} ${jakarta.variable}`}>{children}</body></html>; }
