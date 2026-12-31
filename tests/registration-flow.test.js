// Executes the real registration page controller using small fake DOM objects and a mocked API.
// This exercises gating and ordering without sending real email or requesting an actual EXE.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { validateDetails, PortalError } from "../api.js";
const source=(await readFile(new URL("../register.js",import.meta.url),"utf8")).replace(/^import .*;\n/gm,"");
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function env({unconfigured=false,failSave=false}={}) {
  let saves=0, verifies=0, sends=0, clicks=0, signsOut=0;
  let saveFail=failSave;
  const elements=new Map();
  const get=id=>{
    if(!elements.has(id))elements.set(id,{id,hidden:true,disabled:false,value:"",checked:false,textContent:"",className:"",href:null,handlers:{},attributes:{},addEventListener(t,f){this.handlers[t]=f},setAttribute(k,v){this.attributes[k]=v},removeAttribute(k){delete this.attributes[k]},reset(){},focus(){},click(){clicks++}});
    return elements.get(id);
  };
  const api={async send(){sends++},async verify(email,code){verifies++;if(code!=="123456")throw new PortalError("Invalid code","invalid");return {accessToken:"verified",email};},async register(token,r){saves++;assert.equal(token,"verified");assert.equal(r.name,"Test Person");if(saveFail)throw new PortalError("Registration failed","failed");return true;},async signOut(){signsOut++}};
  const launch=()=>{
    const context=vm.createContext({document:{getElementById:get},Date,setInterval:()=>1,clearInterval:()=>{},config:{},PortalError,validateDetails,validatedReleaseUrl:()=>"https://github.com/DwarapuRaviteja/MASTER-TYPING/releases/download/v0.9.0/MASTER-TYPING-Setup-0.9.0-x64.exe",createApi:()=>{if(unconfigured)throw new PortalError("Not configured","not_configured");return api;}});
    vm.runInContext(source,context);
  };
  const submit=async(id)=>{get(id).handlers.submit({preventDefault(){}});await flush();await flush();};
  const click=async(id)=>{get(id).handlers.click();await flush();await flush();};
  const fill=()=>{get("full-name").value="Test Person";get("gender").value="Other";get("email").value="test@example.com";get("consent").checked=true;};
  return {get,launch,submit,click,fill,clearFailure:()=>saveFail=false,counts:()=>({saves,verifies,sends,clicks,signsOut})};
}
test("unconfigured portal cannot send or expose download",async()=>{
 const x=env({unconfigured:true});x.launch();x.fill();await x.submit("details-form");
 assert.equal(x.get("send-button").disabled,true);
 assert.equal(x.get("manual-download").href,null);
 assert.equal(x.counts().sends,0);
});
test("send alone and incorrect OTP do not store details or reveal download",async()=>{
 const x=env();x.launch();x.fill();await x.submit("details-form");
 assert.equal(x.get("verify-panel").hidden,false);
 assert.equal(x.counts().sends,1);assert.equal(x.counts().saves,0);
 x.get("otp").value="000000";await x.submit("verify-form");
 assert.equal(x.counts().saves,0);assert.equal(x.counts().clicks,0);
 assert.equal(x.get("manual-download").href,null);
});
test("verified OTP then confirmed DB save automatically requests installer exactly once",async()=>{
 const x=env();x.launch();x.fill();await x.submit("details-form");
 x.get("otp").value="123456";await x.submit("verify-form");
 assert.equal(x.counts().saves,1);assert.equal(x.counts().verifies,1);
 assert.equal(x.get("success-panel").hidden,false);
 assert.equal(x.counts().clicks,1);
 assert.match(x.get("manual-download").href,/\.exe$/);
 assert.equal(x.counts().signsOut,1);
 await x.submit("verify-form");assert.equal(x.counts().clicks,1);
});
test("database failure keeps download hidden; verified retry succeeds",async()=>{
 const x=env({failSave:true});x.launch();x.fill();await x.submit("details-form");
 x.get("otp").value="123456";await x.submit("verify-form");
 assert.equal(x.get("save-panel").hidden,false);
 assert.equal(x.get("manual-download").href,null);assert.equal(x.counts().clicks,0);
 x.clearFailure();await x.click("retry-button");
 assert.equal(x.counts().verifies,1);assert.equal(x.counts().saves,2);assert.equal(x.counts().clicks,1);
});
