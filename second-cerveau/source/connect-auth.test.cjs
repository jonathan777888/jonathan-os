'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function consentTests(browser,root){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(6000);
 const site='https://jonathan777888.github.io/jonathan-os/';
 const html=fs.readFileSync(path.join(root,'synapse-connect.html'),'utf8');
 const base=html.match(/name="jh-auth" content="([^"]+)"/)[1];
 const issuer=base+'/functions/v1/synapse-connect';
 const app=issuer+'/mcp';
 const entry=site+'synapse-connect.html';
 const errors=[],writes=[];
 const account='00000000-0000-4000-8000-000000000011';
 page.on('pageerror',e=>errors.push(e.message));
 const CORS={'access-control-allow-origin':new URL(site).origin,'access-control-allow-headers':'authorization, apikey, content-type','access-control-allow-methods':'GET, POST, OPTIONS'};
 await page.route('**/*',r=>{
  const req=r.request(),url=req.url();
  if(url.startsWith(entry))return r.fulfill({body:html,contentType:'text/html'});
  if(url.startsWith(site+'synapse-consent.js'))return r.fulfill({path:path.join(root,'synapse-consent.js'),contentType:'application/javascript'});
  if(req.method()==='OPTIONS')return r.fulfill({headers:CORS,status:204});
  if(url===base+'/auth/v1/user'&&req.headers().authorization==='Bearer DEMO')return r.fulfill({headers:CORS,json:{id:account,email:'sample@example.org',is_anonymous:false,email_confirmed_at:'test'}});
  if(url===issuer+'/approve'){
   writes.push(req.postDataJSON());
   return r.fulfill({headers:CORS,json:{redirect:'https://chatgpt.com/connector_platform_oauth_redirect?state=demo&code=test&iss='+encodeURIComponent(issuer)}});
  }
  if(url.startsWith('https://chatgpt.com/connector_platform_oauth_redirect?'))return r.fulfill({contentType:'text/html',body:'<p>Test</p>'});
  return r.abort();
 });
 try{
  await page.goto(entry);assert.equal(await page.locator('#server').inputValue(),app);
  await page.evaluate(({account,base})=>{
    localStorage.setItem('sb-'+new URL(base).hostname.split('.')[0]+'-auth-token',JSON.stringify({access_token:'DEMO',user:{id:account}}))
  },{account,base});
  const params=new URLSearchParams({response_type:'code',client_id:'https://chatgpt.com/oauth/client.json',scope:'studies:append offline_access',
   redirect_uri:'https://chatgpt.com/connector_platform_oauth_redirect',resource:app,state:'demo',code_challenge_method:'S256',code_challenge:'x'.repeat(43)});
  await page.goto(entry+'?'+params);
  await page.locator('#identity:visible').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('second-brain-sync-meta-v52')),null);
  await page.evaluate(()=>localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:'other'})));
  await page.reload();
  await page.locator('#check:visible').waitFor();
  assert.ok(await page.locator('#approve').isDisabled());
  await page.evaluate(account=>localStorage.setItem('second-brain-sync-meta-v52',JSON.stringify({userId:account})),account);
  await page.reload();
  await page.locator('#identity:visible').waitFor();
  assert.equal(writes.length,0);
  await page.locator('#approve').click();
  await page.waitForURL('https://chatgpt.com/connector_platform_oauth_redirect?*');
  assert.equal(writes.length,1);assert.equal(writes[0].account,account);
  assert.equal(new URL(page.url()).searchParams.get('state'),'demo');
  params.set('redirect_uri','https://example.org');
  await page.goto(entry+'?'+params);
  assert.ok(await page.locator('#confirm').isHidden());
  assert.equal(writes.length,1);
  assert.deepEqual(errors,[]);
  console.log('OK Synapse Connect: simulated consent requires a click and an authorized redirect.');
 }finally{await page.close()}
};
