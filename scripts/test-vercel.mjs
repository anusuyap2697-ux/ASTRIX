import assert from 'node:assert/strict';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createApp} from '../src/index.js';
import {d1Http} from '../src/d1-http.js';

const sample = {
  CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  CLOUDFLARE_D1_DATABASE_ID: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  CLOUDFLARE_D1_API_TOKEN: 'test-not-a-real-token',
  AUTH_PROVIDER: 'sites', SEVA_TRUST_SITES_IDENTITY: 'true',
  FIREBASE_PROJECT_ID: 'seva-fixture', FIREBASE_WEB_API_KEY: 'AIza' + 'z'.repeat(30),
  FIREBASE_APP_ID: '1:123:web:abcabc', FIREBASE_STAFF_UIDS: 'staff',
};
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../drizzle/0000_helpdesk.sql', import.meta.url), 'utf8'));
const db = d1Http(sample, async (url, opts) => {
  assert.match(url, /^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\//);
  assert.equal(opts.redirect, 'error');
  const {sql, params} = JSON.parse(opts.body);
  assert(params.every(x => typeof x === 'string'));
  const results = sqlite.prepare(sql).all(...params);
  return Response.json({success: true, result: [{success: true, results}]});
});
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (new URL(url).hostname !== 'identitytoolkit.googleapis.com') return realFetch(url, opts);
  const part = JSON.parse(opts.body).idToken.split('.')[1];
  const {sub} = JSON.parse(Buffer.from(part, 'base64url'));
  return Response.json({users: [{localId: sub, emailVerified: true, providerUserInfo: [{providerId: 'google.com'}]}]});
};
const server = createApp(sample, db).listen(0, '127.0.0.1');
try {
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const token = uid => {
    const now = Math.floor(Date.now()/1000);
    const payload = {aud: sample.FIREBASE_PROJECT_ID, iss: 'https://securetoken.google.com/' + sample.FIREBASE_PROJECT_ID, sub: uid, exp: now+300, iat: now, auth_time: now, firebase: {sign_in_provider: 'google.com'}};
    return 'fixture.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.fixture';
  };
  async function call(path, uid, data, origin = base) {
    const headers = {'oai-authenticated-user-id': 'staff'};
    if (uid) headers.authorization = 'Bearer ' + token(uid);
    if (data) Object.assign(headers, {origin, 'content-type': 'application/json'});
    return realFetch(base+path, {headers, ...(data ? {method:'POST', body:JSON.stringify(data)} : {})});
  }
  let r = await call('/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /SEVA AI/);
  assert.equal((await call('/style.css')).status, 200);
  assert.equal((await call('/api/health')).status, 200);
  assert.equal((await call('/api/session')).status, 401);
  assert.equal((await call('/api/session', 'staff').then(r => r.json())).staff,true);
  const sampleCase = {message:'The streetlight is damaged.', requestKey:'vercel-fixture-1'};
  assert.equal((await call('/api/cases','citizen',sampleCase,'https://elsewhere.example')).status,403);
  r = await call('/api/cases','citizen',sampleCase);
  assert.equal(r.status,201);
  const id = (await r.json()).case.id;
  assert.equal((await call('/api/cases','citizen',sampleCase).then(r => r.json())).case.id,id);
  assert.deepEqual((await call('/api/cases','another').then(r => r.json())).cases,[]);
  assert.equal((await call('/api/cases?view=staff','citizen')).status,403);
  const path = '/api/staff/cases/'+id;
  assert.equal((await call(path,'staff',{action:'review',note:'Review was started.',version:1})).status,200);
  assert.equal((await call(path,'staff',{action:'resolve',note:'Reported fix verified.',version:2})).status,200);
  assert.equal((await call('/api/cases','citizen').then(r => r.json())).cases[0].status,'Verified & resolved');
  const mixed = await call('/api/cases','citizen',{message:'Ward 6: தெரு விளக்கில் தீப்பொறி வருகிறது',requestKey:'vercel-fixture-2'});
  assert.equal(mixed.status,201);
  const classified = (await mixed.json()).case;
  assert.equal(classified.category,'Streetlight');
  assert.equal(classified.priority,'High');
  assert.match(classified.history[1].message,/Tamil \+ English/);
  assert.equal(d1Http({}),undefined);
  const failed = d1Http(sample, async () => Response.json({success:true,result:[{success:false}]}));
  await assert.rejects(failed.prepare('SELECT 1').all(),/Ticket database unavailable/);
  console.log('PASS: Vercel HTTP adapter, Firebase sign-in gate, D1 parameterization, idempotency, citizen isolation, staff review and resolution.');
} finally {
  globalThis.fetch = realFetch;
  await new Promise(resolve => server.close(resolve));
  sqlite.close();
}
