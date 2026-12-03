'use client';
import {Button} from '@/components/ui/button';
export default function ErrorPage({reset}:{reset:()=>void}) {return <section className="panel"><h1>We couldn’t complete that request</h1><p className="muted my-5">Check the form values and your connection, then try again. If this continues, contact your administrator.</p><Button onClick={reset}>Try again</Button></section>}
