// Accept a temporary Vercel access URL over hidden stdin, never command arguments.
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
if(process.stdin.isTTY)process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');
console.log('Ready for protected preview access JSON on hidden stdin.');
const input=await new Promise((resolve,reject)=>{
 let buffer='';
 process.stdin.on('data',chunk=>{
  buffer+=chunk;
  if(buffer.length>16384){reject(new Error('Input too large'));return;}
  const end=buffer.indexOf('\n');
  if(end<0)return;
  process.stdin.pause();
  if(process.stdin.isTTY)process.stdin.setRawMode(false);
  try{resolve(JSON.parse(buffer.slice(0,end)));}
  catch{reject(new Error('Invalid setup input'));}
 });
});
const url=new URL(input.url);
if(url.protocol!=='https:'||url.hostname!=='retailflow-59xx1z9qp-mitul428-5381.vercel.app'||!url.searchParams.has('_vercel_share'))throw new Error('Unexpected preview destination');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext();const page=await context.newPage();await page.goto(url.href);await page.goto(url.origin+'/login');await page.waitForURL(url.origin+'/login',{timeout:60000});await page.getByRole('heading',{name:'Welcome back',exact:true}).waitFor();
 const state=await context.storageState();state.cookies=state.cookies.filter(cookie=>cookie.domain===url.hostname||cookie.domain==='.'+url.hostname);state.origins=state.origins.filter(item=>item.origin===url.origin);
 if(!state.cookies.length)throw new Error('No origin-scoped preview access cookie was created');
 await mkdir('.vercel',{recursive:true,mode:0o700});await writeFile('.vercel/preview-auth.json',JSON.stringify(state),{mode:0o600});
 console.log('Protected preview access saved privately for browser verification.');
}catch{console.error('Private preview access was not accepted. Verify deployment access before retrying.');process.exitCode=1;}finally{await browser.close();}
