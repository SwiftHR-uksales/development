import {Brand} from '@/components/brand';import {ActivationForm} from './activation-form';
export const maxDuration=60;
export const metadata={title:'Activate account | SwiftHR',robots:{index:false,follow:false}};
export default function Activate(){return <main className="auth-panel"><div className="mb-7"><Brand/></div><ActivationForm/></main>}
