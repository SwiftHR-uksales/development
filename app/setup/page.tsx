import {Brand} from '@/components/brand';
import {SetupForm} from './setup-form';
export const dynamic='force-dynamic';
export const metadata={title:'Initial setup | SwiftHR',robots:{index:false,follow:false}};
export default function Setup(){return <main className="min-h-screen flex items-center justify-center p-6"><section className="panel w-full max-w-lg"><div className="mb-8"><Brand/></div><SetupForm/></section></main>}
