'use strict';
const assert=require('node:assert/strict');
// Metadata and unauthenticated discovery only. No account is used in CI.
module.exports=async function checkPublic(){
 const issuer='https://wuhbalxjpcfemsxdnggp.supabase.co/functions/v1/synapse-connect';
 const mcp=issuer+'/mcp';
 const get=(url,config={})=>fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),...config});
 const [challenge,r,a]=await Promise.all([
  get(mcp,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{}})}),
  get(issuer+'/.well-known/oauth-protected-resource'),get(issuer+'/.well-known/openid-configuration')
 ]);
 console.log('Synapse Connect live HTTP status:',challenge.status,r.status,a.status);
 assert.equal(challenge.status,401);
 assert.ok(challenge.headers.get('www-authenticate')?.includes(issuer+'/.well-known/oauth-protected-resource'));
 const resource=await r.json(),server=await a.json();
 assert.equal(resource.resource,mcp);assert.deepEqual(resource.authorization_servers,[issuer]);assert.equal(server.issuer,issuer);
 assert.equal(server.token_endpoint,issuer+'/token');
 assert.equal(server.authorization_endpoint,'https://jonathan777888.github.io/jonathan-os/synapse-connect.html');
 assert.ok(server.code_challenge_methods_supported.includes('S256')&&server.client_id_metadata_document_supported);
 console.log('OK Synapse Connect live metadata and authorization challenge.');
};
