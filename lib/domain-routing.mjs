// Exact host allowlist: unrecognised hosts retain the existing preview/local routing.
export function brandedDomainRedirect(hostname,pathname,search=''){
 const host=String(hostname).toLowerCase().replace(/:\d+$/,'');
 if(!pathname.startsWith('/')||pathname.startsWith('//'))return null;
 const portal=pathname==='/portal'||pathname.startsWith('/portal/');
 const auth=['/login','/forgot-password','/reset-password','/activate','/setup'].includes(pathname)||pathname==='/auth'||pathname.startsWith('/auth/');
 let destination;
 if(host==='www.swifthr.uk')destination=new URL('https://swifthr.uk');
 else if(host==='swifthr.uk'&&(portal||auth))destination=new URL('https://app.swifthr.uk');
 else if(host==='app.swifthr.uk'&&pathname==='/')destination=new URL('https://app.swifthr.uk/portal/overview');
 else return null;
 if(!(host==='app.swifthr.uk'&&pathname==='/'))destination.pathname=pathname;
 destination.search=search;return destination.href;
}
