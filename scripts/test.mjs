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
const triageExamples = [
 ['தெருவிளக்கில் தீப்பொறி வருகிறது', 'Streetlight', 'High', 'Tamil'],
 ['குடிநீர் மூன்று நாளாக வரவில்லை', 'Water', 'Medium', 'Tamil'],
 ['குப்பை எடுக்கவில்லை, ரொம்ப எரிச்சல்', 'Waste', 'Medium', 'Tamil', true],
 ['சாலையில் பள்ளம் இருக்கு', 'Road', 'Medium', 'Tamil'],
 ['8th ward la theru light eriyala', 'Streetlight', 'Medium', 'Tanglish'],
 ['Thanni varala, romba kastam', 'Water', 'Medium', 'Tanglish'],
 ['Road-la pallam irukku', 'Road', 'Medium', 'Tanglish'],
 ['Ward 6: சாலையில் pothole இருக்கு', 'Road', 'Medium', 'Tamil + English'],
 ['The pothole is near a water tank; no flooding or danger.', 'Road', 'Medium','English or other'],
 ['There is no flooding, but a live wire is sparking.', 'General', 'High','English or other'],
 ['The garbage was not collected. I am not angry.', 'Waste', 'Medium','English or other'],
 ['The street light is broken. I am fed up.', 'Streetlight', 'Medium','English or other', true],
 ['There is a public notice board issue, not urgent.', 'General', 'Normal','English or other'],
 ['தெரு விளக்கு எரியல; ஆபத்து இல்லை', 'Streetlight', 'Medium', 'Tamil'],
 ['The ＳＴＲＥＥＴ light is not working.', 'Streetlight', 'Medium', 'English or other'],
];
for (const [i, [message,category,priority,language,frustrated]] of triageExamples.entries()) {
 const [status, result]=await call('/api/cases',a,{message,requestKey:'triage-test-'+String(i).padStart(3,'0')});
 assert.equal(status,201,message);
 const ticket=result.case;
 assert.equal(ticket.status,'Open',message);
 assert.equal(ticket.category,category,message);
 assert.equal(ticket.priority,priority,message);
 assert(ticket.history[1].message.includes('Triage: '+language+' ·'),message);
 assert.equal(ticket.history[1].message.includes('Frustration indicated'),Boolean(frustrated),message);
}
const faqRequests = [
 ['How do I check my ticket status?', 'current status and staff updates', 'KB-01'],
 ['என் டிக்கெட் எண் எங்கே?', 'குறிப்பு எண்', 'KB-02'],
 ['complaint epdi submit panrathu', 'Submit request', 'KB-03'],
 ['புகாரில் என்ன விவரங்கள் சேர்க்க வேண்டும்?', 'என்ன நடந்தது', 'KB-04'],
 ['Can I submit a complaint in Tamil?', 'Tanglish', 'KB-05'],
 ['What does “In review” mean?', 'has started reviewing', 'KB-06'],
 ['Verified & resolved என்றால் என்ன?', 'சரிபார்ப்புக் குறிப்பைப்', 'KB-07'],
 ['Will I get an SMS update?', 'does not send SMS', 'KB-08'],
 ['faq answer illa na enna', 'opens a ticket', 'KB-09'],
 ['Does SEVA AI send reports to the municipality?', 'not directly to a municipality', 'KB-10'],
];
const page = (await call('/'))[1];
assert.match(page, /href="#faq"/);
assert.equal((page.match(/<details class="faq-item"/g)||[]).length,10);
assert.match(page, /<span lang="ta">/);
assert.match(page, /Verified &amp; resolved/);
for (const [i, [message, responseText, id]] of faqRequests.entries()) {
 const [status,result]=await call('/api/cases',b,{message,requestKey:'faq-expansion-'+String(i).padStart(3,'0')});
 assert.equal(status,201,message);
 assert.equal(result.case.status,'Answered',message);
 assert(result.case.history.at(-1).message.includes('Help guide '+id+' ·'),message);
 assert(result.case.history.at(-1).message.includes(responseText),message);
 assert(!result.case.history.some(e=>e.message.includes('Ticket opened')),message);
}
for (const [i,[message,reference]] of [
 ['How do I submit a complaint? There is an exposed wire near my school.',''],
 ['Can I submit a complaint in Tamil?','Ward 9 — power pole'],
 ['புகார் எப்படி சமர்ப்பிப்பது? குடிநீர் வரவில்லை',''],
 ['How do I report a pothole on Gandhi Street?',''],
].entries()) {
 const [,result]=await call('/api/cases',b,{message,reference,requestKey:'faq-escalation-'+String(i).padStart(3,'0')});
 assert.equal(result.case.status,'Open',message);
 assert(result.case.history.at(-1).message.includes('Ticket opened'));
}
console.log('PASS: all 10 FAQ topics, bilingual markup, and specific complaints still escalated.');
console.log('PASS: '+triageExamples.length+' multilingual NLP examples through complaint submission.');
console.log('PASS: private session, unauthorized and cross-origin rejection, customer isolation, FAQ retrieval, durable ticket, idempotency, staff review, version check, evidence-required closure, customer history.');
