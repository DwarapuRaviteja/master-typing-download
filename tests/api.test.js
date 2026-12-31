import test from "node:test";
import assert from "node:assert/strict";
import { configured, createApi, validateDetails, validatedReleaseUrl } from "../api.js";
import { config } from "../config.js";
const settings = {...config,supabaseUrl:"https://test-project.supabase.co",supabasePublishableKey:"sb_publishable_mock_test"};
const details = {name:"Test Person",gender:"Prefer not to say",email:"person@example.com",consent:true};
function response(payload, status = 200) { return new Response(JSON.stringify(payload),{status,headers:{"Content-Type":"application/json"}}); }
test("missing or unsafe project/key configuration fails closed", () => {
  assert.equal(configured(config),false);
  assert.equal(configured(settings),true);
  assert.throws(()=>createApi(config),{code:"not_configured"});
  assert.equal(configured({...settings,supabasePublishableKey:"sb_secret_private"}),false);
  assert.equal(configured({...settings,supabaseUrl:"https://untrusted.example.com"}),false);
  assert.equal(configured({...settings,supabaseUrl:"https://test-project.supabase.co/path"}),false);
});
test("registration validation and normalized email", () => {
  assert.deepEqual(validateDetails({...details,email:"  Person@Example.Com  "}),details);
  for (const d of [{...details,name:"x"},{...details,gender:"invalid"},{...details,email:"wrong"},{...details,consent:false}]) assert.throws(()=>validateDetails(d));
});
test("exact GitHub release path required", () => {
  assert.equal(validatedReleaseUrl(settings),config.releaseUrl);
  assert.throws(()=>validatedReleaseUrl({...settings,releaseUrl:"https://example.com/setup.exe"}));
  assert.throws(()=>validatedReleaseUrl({...settings,releaseUrl:"https://github.com/another/project/releases/download/v1/setup.exe"}));
});
test("send, verify and registration RPC use correct endpoints and auth",async()=>{
  const calls=[];
  const api=createApi(settings,async(url,opts)=>{
    calls.push({url,opts,body:JSON.parse(opts.body)});
    if (url.endsWith("/otp")) return response({});
    if (url.endsWith("/verify")) return response({access_token:"test-access-token",user:{email:details.email,email_confirmed_at:"2026-12-31T00:00:00Z"}});
    return response(true);
  });
  await api.send(details.email);
  assert.equal(calls.length,1);
  assert.deepEqual(calls[0].body,{email:details.email,create_user:true});
  assert.equal(calls[0].opts.headers.Authorization,undefined);
  const session=await api.verify(details.email,"123456");
  assert.equal(session.accessToken,"test-access-token");
  assert.deepEqual(calls[1].body,{email:details.email,token:"123456",type:"email"});
  assert.equal(await api.register(session.accessToken,details),true);
  assert.equal(calls[2].url,"https://test-project.supabase.co/rest/v1/rpc/mt_register_download");
  assert.equal(calls[2].opts.headers.Authorization,"Bearer test-access-token");
  assert.equal(calls[2].opts.headers.apikey,settings.supabasePublishableKey);
  assert.deepEqual(calls[2].body,{p_name:details.name,p_gender:details.gender,p_consent_version:settings.consentVersion});
});
test("wrong, expired, or unconfirmed OTP denies verification",async()=>{
  const api=createApi(settings,async()=>response({code:"otp_expired"},403));
  await assert.rejects(()=>api.verify(details.email,"123456"),{code:"otp_expired"});
  await assert.rejects(()=>api.verify(details.email,"abcdef"),{code:"otp_format"});
  const bad=createApi(settings,async()=>response({access_token:"unverified",user:{email:details.email}}));
  await assert.rejects(()=>bad.verify(details.email,"123456"),{code:"missing_verified_session"});
  const mismatch=createApi(settings,async()=>response({access_token:"token",user:{email:"other@example.com",email_confirmed_at:"2026-12-31"}}));
  await assert.rejects(()=>mismatch.verify(details.email,"123456"),{code:"missing_verified_session"});
});
test("failed registration must not produce success",async()=>{
  let calls=0;
  const api=createApi(settings,async()=>{calls++;return response(false);});
  await assert.rejects(()=>api.register("",details),{code:"no_session"});
  assert.equal(calls,0);
  await assert.rejects(()=>api.register("verified-token",details),{code:"save_unconfirmed"});
  const denied=createApi(settings,async()=>response({code:"42501"},403));
  await assert.rejects(()=>denied.register("verified-token",details));
});
test("rate-limit and network failures are user-facing",async()=>{
  const rate=createApi(settings,async()=>response({code:"over_email_send_rate_limit"},429));
  await assert.rejects(()=>rate.send(details.email),/Too many requests/);
  const net=createApi(settings,async()=>{throw Error("network");});
  await assert.rejects(()=>net.send(details.email),{code:"network"});
});
