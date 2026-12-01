// Run only against a test deployment; submits a real feedback on a disposable repair.
import assert from 'node:assert/strict';
const base = process.env.API_URL?.replace(/\/$/, '');
const token = process.env.FEEDBACK_TOKEN;
const jwt = process.env.ADMIN_ACCESS_TOKEN;
const repairId = process.env.TEST_REPAIR_ID;
const customerId = process.env.TEST_CUSTOMER_ID;
if (!base || !token || !jwt || !repairId || !customerId || process.env.CONFIRM_TEST_ONLY !== 'yes') throw new Error('Set API_URL, FEEDBACK_TOKEN, ADMIN_ACCESS_TOKEN, TEST_REPAIR_ID, TEST_CUSTOMER_ID, CONFIRM_TEST_ONLY=yes');
const path = `/repair-feedback/public/${token}`;
async function call(path, method='GET', body, auth=false) {
  const r=await fetch(`${base}${path}`, {method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:`Bearer ${jwt}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,body:await r.json()};
}
assert.equal((await call('/repair-feedback')).status,401);
assert.equal((await call('/repair-feedback/public/invalid')).status,404);
assert.deepEqual(await call(path),{status:200,body:{available:true}});
assert.equal((await call(path,'POST',{rating:6})).status,400);
assert.equal((await call(path,'POST',{rating:2,comment:'a'.repeat(2001)})).status,400);
const marker=`E2E feedback ${Date.now()}`;
const results=await Promise.all([call(path,'POST',{rating:2,comment:marker}),call(path,'POST',{rating:2,comment:marker})]);
assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
assert.equal((await call(path)).status,409);
const list=await call(`/repair-feedback?customerId=${customerId}&rating=2`,'GET',undefined,true);
assert.equal(list.status,200);assert.equal(list.body.items.filter(x=>x.repairId===repairId&&x.comment===marker).length,1);
const customer=await call(`/customers/${customerId}`,'GET',undefined,true);assert.equal(customer.status,200);assert.equal(customer.body.activities.filter(x=>x.relatedRepairId===repairId&&x.body===marker).length,1);
console.log('Live API feedback checks passed');
