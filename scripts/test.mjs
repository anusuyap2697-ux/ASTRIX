import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0000_helpdesk.sql','utf8'));
const DB={prepare(sql){
 const stmt=db.prepare(sql);
 const withParams=(params)=>({first:async()=>stmt.get(...params),all:async()=>({results:stmt.all(...params)})});
 return {bind:(...params)=>withParams(params),...withParams([])};
}};
const base='https://seva.test';
const owner=['owner','supervisor@example.test'], a=['customer-a','a@example.test'],b=['customer-b','b@example.test'];
async function call(path, who, body, origin=base, env={DB,SEVA_TRUST_SITES_IDENTITY:'true',SITES_STAFF_EMAILS:'supervisor@example.test'}){
 const headers=new Headers();
 if(who){headers.set('oai-authenticated-user-id',who[0]);headers.set('oai-authenticated-user-email',who[1]);}
 if(body){headers.set('content-type','application/json');headers.set('origin',origin);}
 const r=await worker.fetch(new Request(base+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env);
 return [r.status,r.headers.get('content-type')?.includes('json')?await r.json():await r.text()];
}
let r=await call('/');assert.equal(r[0],200);assert.match(r[1],/One request\. Two paths/);assert.match(r[1],/Live support desk/i);assert.doesNotMatch(r[1],/try demo|fill review example|demo\.js/i);assert.equal((await call('/demo.js'))[0],404);
assert.equal((await call('/api/session'))[0],401);
assert.equal((await call('/api/session',owner,undefined,base,{DB}))[0],503);
assert.equal((await call('/api/health',undefined,undefined,base,{DB}))[0],503);
assert.equal((await call('/api/session',a,undefined,base,{SEVA_TRUST_SITES_IDENTITY:'true',SITES_STAFF_EMAILS:'supervisor@example.test'}))[1].storage,false);
assert.equal((await call('/api/session',owner))[1].staff,true);
const payment={message:'Streetlight is not working and an exposed wire is sparking.',reference:'Ward 6',requestKey:'payment-demo-1042'};
assert.equal((await call('/api/cases',a,payment,'https://external.test'))[0],403);
r=await call('/api/cases',a,payment);assert.equal(r[0],201);const t=r[1].case;assert.equal(t.status,'Open');assert.equal(t.priority,'High');
assert.equal((await call('/api/cases',a,payment))[1].case.id,t.id);
assert.deepEqual((await call('/api/cases',b))[1].cases,[]);
assert.equal((await call('/api/cases?view=staff',a))[0],403);
assert.equal((await call('/api/cases?view=staff',owner))[1].cases[0].id,t.id);
const url='/api/staff/cases/'+t.id;
assert.equal((await call(url,a,{action:'review',note:'Checking sample records.',version:1}))[0],403);
assert.equal((await call(url,owner,{action:'resolve',note:'Verified sample record.',version:1}))[0],409);
assert.equal((await call(url,owner,{action:'review',note:'Checking sample records.',version:1}))[1].case.status,'In review');
assert.equal((await call(url,owner,{action:'open',note:'Old version ignored.',version:1}))[0],409);
assert.equal((await call(url,owner,{action:'resolve',note:'ok',version:2}))[0],400);
assert.equal((await call(url,owner,{action:'resolve',note:'Verified sample streetlight repair.',version:2}))[1].case.status,'Verified & resolved');
assert.match((await call('/api/cases',a))[1].cases[0].history.at(-1).message,/Staff verified/);
assert.equal((await call('/api/cases',a,{message:'How can I track my complaint?',requestKey:'faq-demo-1043'}))[1].case.status,'Answered');
assert.equal((await call('/api/cases',a,{message:'How can I track my complaint? Also the streetlight is broken.',requestKey:'faq-demo-1044'}))[1].case.status,'Open');
assert.equal((await call('/api/cases?view=staff',owner))[1].cases.length,2);
console.log('PASS: private session, unauthorized and cross-origin rejection, customer isolation, FAQ retrieval, durable ticket, idempotency, staff review, version check, evidence-required closure, customer history.');
