import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const variants = cva('inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-[background-color,border-color,transform,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2', {variants:{variant:{default:'bg-[#10B981] text-[#0F172A] hover:bg-[#047857] hover:text-white active:bg-[#065F46]',outline:'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 hover:border-slate-400'}},defaultVariants:{variant:'default'}});
export function Button({className,variant,...props}:React.ComponentProps<'button'> & VariantProps<typeof variants>) { return <button className={cn(variants({variant}),className)} {...props}/>; }
