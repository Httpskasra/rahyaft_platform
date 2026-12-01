// Run on disposable test deployment. Start with repair in QC; code is read manually from MOCK_SMS logs.
import assert from 'node:assert/strict';
import { createInterface } from 'node:readline/promises';
const {API_URL,ADMIN_ACCESS_TOKEN,TEST_REPAIR_ID,CONFIRM_TEST_ONLY}=process.env;
if(!API_URL||!ADMIN_ACCESS_TOKEN||!TEST_REPAIR_ID||CONFIRM_TEST_ONLY!=='yes') throw Error('Set API_URL, ADMIN_ACCESS_TOKEN, TEST_REPAIR_ID, CONFIRM_TEST_ONLY=yes');
const base=API_URL.replace(/\/$/,'');const path=`/repairs/${TEST_REPAIR_ID}`;
async function call(url,method='GET',body,auth=true){const r=await fetch(base+url,{method,headers:{...(auth?{Authorization:`Bearer ${ADMIN_ACCESS_TOKEN}`} :{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};}
const initial=await call(path);assert.equal(initial.status,200);assert.equal(initial.body.status,'QC');
assert.equal((await call(`${path}/pod/resend`,'POST',{},false)).status,401);
assert.equal((await call(`${path}/pod/resend`,'POST',{})).status,400);
const intake={serialNumber:'DEV-E2E',companySerialNumber:'COMP-E2E',accessories:[{name:'کابل',quantity:2}]};
assert.equal((await call(`${path}/intake`,'PATCH',{...intake,accessories:[{name:'کابل',quantity:0}]})).status,400);
assert.equal((await call(`${path}/intake`,'PATCH',intake)).status,200);
const stored=await call(path);assert.equal(stored.body.companySerialNumber,intake.companySerialNumber);assert.deepEqual(stored.body.accessories,intake.accessories);
assert.equal((await call(`${path}/status`,'PATCH',{status:'READY_FOR_DELIVERY'})).status,200);
assert.equal((await call(`${path}/status`,'PATCH',{status:'DELIVERED'})).status,400);
assert.equal((await call(`${path}/pod/resend`,'POST',{})).status,400);
const rl=createInterface({input:process.stdin,output:process.stdout});
try{
 const code=(await rl.question('Enter six-digit code from MOCK_SMS log: ')).trim();assert.match(code,/^\d{6}$/);
 const wrong=code==='000000'?'000001':'000000';
 assert.equal((await call(`${path}/status`,'PATCH',{status:'DELIVERED',podCode:wrong})).status,400);
 assert.equal((await call(path)).body.status,'READY_FOR_DELIVERY');
 const results=await Promise.all([call(`${path}/status`,'PATCH',{status:'DELIVERED',podCode:code}),call(`${path}/status`,'PATCH',{status:'DELIVERED',podCode:code})]);
 assert.equal(results.filter(x=>x.status===200).length,1);
 assert.equal((await call(path)).body.status,'DELIVERED');
 assert.equal((await call(`${path}/pod/resend`,'POST',{})).status,400);
 assert.equal((await call(`${path}/intake`,'PATCH',intake)).status,400);
 console.log('Live repair delivery checks passed; verify one feedback invitation SMS in logs.');
}finally{rl.close();}
