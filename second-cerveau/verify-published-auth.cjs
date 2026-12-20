/* Verify published inline Supabase OTP without network or persistent data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const script=html.match(/<script id="cloudSyncV52">([\s\S]*?)<\/script>/)?.[1];
assert.ok(script,'Published cloud authentication script missing');
new vm.Script(script);
for(const marker of ['id="cloudLoginEmailV53"','id="cloudSendCodeV53"','id="cloudOtpCodeV53"','id="cloudVerifyCodeV53"','id="cloudSignOutV52"'])assert.ok(script.includes(marker),marker);
assert.ok(html.includes('id="page-backup"'),'Backup account view missing');
assert.ok(script.includes("shouldCreateUser:false"),'Published login must reuse existing account');
assert.ok(script.includes('hasOtherAccountData()')&&script.includes('refuseOtherAccountSync()'));
assert.ok(script.includes('delete s.provider_token')&&script.includes('delete s.provider_refresh_token'),'Drive credentials must not persist');
const begin=script.indexOf('  function setOtpBusy('),end=script.indexOf('  async function authorizeDrive(',begin);
assert.ok(begin>=0&&end>begin,'OTP handlers missing');
const handlers=script.slice(begin,end);
async function test({email='test@example.invalid',code='123456',owner='original',confirmed='original',repeat=false}={}){
 const calls=[],messages=[],fields={cloudLoginEmailV53:{value:email},cloudOtpCodeV53:{value:code},cloudSendCodeV53:{},cloudVerifyCodeV53:{},cloudOtpVerifyV53:{hidden:true}};
 const context={user:null,otpBusy:false,pendingOtpEmail:null,lastOtpRequestAt:0,REDIRECT_URL:'https://example.invalid/',readMeta:()=>({userId:owner}),$:id=>fields[id],status:m=>messages.push(m),client:{auth:{
  signInWithOtp:async options=>{calls.push(['request',JSON.parse(JSON.stringify(options))]);return {error:null}},
  verifyOtp:async options=>{calls.push(['verify',JSON.parse(JSON.stringify(options))]);return {data:{user:{id:confirmed}},error:null}},
  signOut:async options=>{calls.push(['signout',JSON.parse(JSON.stringify(options))]);return {error:null}}
 }}};
 vm.createContext(context);vm.runInContext(handlers,context);
 await context.requestEmailOtp();if(repeat)await context.requestEmailOtp();await context.verifyEmailOtp();
 assert.equal(context.otpBusy,false,'OTP controls must be released');
 return {calls,messages,fields};
}
(async()=>{
 const valid=await test({repeat:true});
 assert.deepEqual(valid.calls,[['request',{email:'test@example.invalid',options:{shouldCreateUser:false,emailRedirectTo:'https://example.invalid/'}}],['verify',{email:'test@example.invalid',token:'123456',type:'email'}]]);
 assert.ok(valid.messages.some(x=>x.includes('une minute')),'Rate limit missing');
 assert.equal(valid.fields.cloudOtpCodeV53.value,'');
 const bad=await test({email:'bad'});assert.deepEqual(bad.calls,[]);
 const wrongCode=await test({code:'abcd'});assert.equal(wrongCode.calls.length,1);
 const other=await test({confirmed:'different'});assert.deepEqual(other.calls.at(-1),['signout',{scope:'local'}]);assert.ok(other.messages.some(x=>x.includes('Aucune donnée transférée')));
 console.log('Published OTP: existing account only, cooldown, numeric code, wrong-account rejection and local sign-out validated.');
})().catch(e=>{console.error(e);process.exitCode=1});
