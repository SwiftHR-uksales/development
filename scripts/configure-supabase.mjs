// One-use loopback-only secret transfer. Never prints or returns the server key.
// Explicit user approval is required before copying the existing project key here.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {writeFile,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const projectURL='https://gffjhjaomxtujpgxyvrd.supabase.co';
const publishableKey='sb_publishable_J5GbU8NYDYHE0r5T7CNXmA_-U0Bk1AC';
const destination=fileURLToPath(new URL('../.env.local',import.meta.url));
try {await access(destination);throw new Error('Existing .env.local found; refusing to overwrite secrets.');}catch(e){if(e.code!=='ENOENT')throw e;}
const token=randomBytes(32).toString('base64url');let origin;let used=false;
const server=createServer(async(req,res)=>{
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"};
 const respond=(status,body)=>{res.writeHead(status,headers);res.end(body);};
 if(req.headers.host!==new URL(origin).host||req.url!==`/${token}`||used)return respond(404,'Not found');
 if(req.method==='GET')return respond(200,`<!doctype html><html lang="en"><meta charset="utf-8"><title>Connect RetailFlow</title><style>body{font:16px Arial;background:#f6f8fb;color:#142d50;max-width:560px;margin:10vh auto;padding:24px}label,input,button{display:block;margin:16px 0}input{width:100%;padding:12px;border:1px solid #aaa;border-radius:6px}button{background:#142d50;color:white;padding:12px 24px;border:0;border-radius:6px}</style><h1>Connect RetailFlow</h1><p>This one-time local form saves this project's existing server key into the ignored .env.local file. It does not create or rotate a key.</p><p>Project: gffjhjaomxtujpgxyvrd</p><form method="post"><input type="hidden" name="csrf" value="${token}"><label>Existing Supabase server key<input name="key" type="password" autocomplete="off" required pattern="sb_secret_[A-Za-z0-9_-]+"></label><button>Save backend connection</button></form></html>`);
 if(req.method!=='POST'||(req.headers.origin&&req.headers.origin!=='null'&&req.headers.origin!==origin)||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')){console.log('Rejected setup request metadata:',JSON.stringify({method:req.method,origin:req.headers.origin||'absent',contentType:req.headers['content-type']||'absent'}));return respond(403,'Forbidden');}
 let body='';for await(const chunk of req){body+=chunk;if(body.length>8192)return respond(413,'Too large');}
 const fields=new URLSearchParams(body);if(fields.get('csrf')!==token)return respond(403,'Invalid request token');const key=fields.get('key')||'';
 if(!/^sb_secret_[A-Za-z0-9_-]{20,200}$/.test(key))return respond(400,'Invalid server key format');
 used=true;
 try {await writeFile(destination,`NEXT_PUBLIC_SUPABASE_URL=${projectURL}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${publishableKey}\nSUPABASE_SERVICE_ROLE_KEY=${key}\nSUPER_ADMIN_EMAIL=${process.env.SUPER_ADMIN_EMAIL||''}\nRETAILFLOW_SETUP_TOKEN=${randomBytes(32).toString('base64url')}\n`,{mode:0o600,flag:'wx'});respond(200,'<h1>Connection saved securely</h1><p>The server key was saved locally without appearing in logs or source control. This setup endpoint is now closed.</p>');console.log('Backend configuration saved securely. No key was logged.');server.close();}catch {respond(500,'Unable to save configuration.');server.close();}
});
server.listen(0,'127.0.0.1',()=>{origin=`http://127.0.0.1:${server.address().port}`;console.log(`Open setup: ${origin}/${token}`);});
const timeout=setTimeout(()=>server.close(),15*60*1000);timeout.unref();
