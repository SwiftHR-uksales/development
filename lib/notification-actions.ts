'use server';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {session} from './auth';
export async function readNotifications(form:FormData){const {client}=await session();const id=String(form.get('id')||'');const result=await client.rpc('read_notifications',{p_id:id?z.uuid().parse(id):null});if(result.error)throw new Error('Unable to mark notifications as read');revalidatePath('/portal','layout');}
