import {test,expect} from '@playwright/test';
test('branded hosts route website, portal and recovery without requiring live DNS',async({request})=>{
 const cases=[{host:'app.swifthr.uk',path:'/',location:'https://app.swifthr.uk/portal/overview'},{host:'swifthr.uk',path:'/login',location:'https://app.swifthr.uk/login'},{host:'swifthr.uk',path:'/activate?token=fictional-domain-token',location:'https://app.swifthr.uk/activate?token=fictional-domain-token'},{host:'www.swifthr.uk',path:'/?from=domain-test',location:'https://swifthr.uk/?from=domain-test'}];
 for(const c of cases){const r=await request.get(c.path,{headers:{host:c.host},maxRedirects:0});expect(r.status(),c.host+c.path).toBe(307);expect(r.headers().location).toBe(c.location);}
 const site=await request.get('/',{headers:{host:'swifthr.uk'},maxRedirects:0});expect(site.status()).toBe(200);expect(await site.text()).toContain('HR made simple.');
 const portal=await request.get('/portal/overview',{headers:{host:'app.swifthr.uk'},maxRedirects:0});expect(portal.status()).toBe(307);expect(portal.headers().location).toMatch(/\/login$/);
});
