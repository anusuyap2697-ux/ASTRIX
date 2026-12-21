const HEADERS={'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY',
 'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
const json=(value,status=200)=>Response.json(value,{status,headers:{...HEADERS,'Cache-Control':'private, no-store','Vary':'Cookie'}});
const err=(message,status)=>json({error:message},status);
const columns='id,message,reference,category,priority,status,history,version,created,updated';
const event=(message,at)=>({message,at});
function views(row){return {...row,history:JSON.parse(row.history)};}
function identity(req,env){
 const id=req.headers.get('oai-authenticated-user-id');
 if(!id)return null;
 const email=(req.headers.get('oai-authenticated-user-email')||'').trim().toLowerCase();
 const staffEmails=(env.SITES_STAFF_EMAILS||'').split(',').map(x=>x.trim().toLowerCase());
 return {id,staff:Boolean(email)&&staffEmails.includes(email)};
}
const topics=[
 ['Streetlight',/\b(street\s?lights?|streetlamp|lamp post)\b|தெரு\s?விளக்கு/u],
 ['Water',/\b(water|pipe|leak|sewage|drain|flooding)\b|குடிநீர்|தண்ணீர்|கழிவுநீர்/u],
 ['Waste',/\b(garbage|waste|rubbish|bin|trash|sanitation)\b|குப்பை/u],
 ['Road',/\b(roads?|pothole|footpath|pavement)\b|சாலை|பள்ளம்/u],
];
const kb=[
 {id:'KB-01',title:'Track your complaint',q:/^(?:how (?:do|can) i|how to|where (?:can|do) i)\s+(?:track|check|see)\s+(?:my |the )?(?:complaint|report|ticket)(?: status)?\s*[?.!]?$/iu, a:'Sign in to SEVA AI, open My requests and select the ticket to view its current status and staff updates.'},
 {id:'KB-02',title:'Find your complaint reference',q:/^(?:where (?:do|can) i find|how (?:do|can) i find|where is|how to find)\s+(?:my |the )?(?:complaint|report|ticket) (?:number|id|reference)\s*[?.!]?$/iu,a:'The complaint reference is shown after you submit a report and at the top of its case history in My requests.'},
];
async function classify(message,reference,at,env){
 const clean=message.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 const category=topics.find(([,pattern])=>pattern.test(clean))?.[0]||'General';
 const priority=/\b(danger|sparks|exposed wire|flooding|major leak|urgent)\b|அவசரம்|ஆபத்து/u.test(clean)?'High':category!=='General'||/\b(broken|damaged|blocked|outage)\b|சேதம்/u.test(clean)?'Medium':'Normal';
 const language=/[\u0B80-\u0BFF]/u.test(clean)?'Tamil':/\b(irukku|illa|velai|romba|enna|varala|pannunga)\b/u.test(clean)?'Tanglish':'English or other';
 const tone=/\b(frustrated|angry|fed up|again and again)\b|எரிச்சல்|கோபம்/u.test(clean)?'Frustration indicated':'No strong tone signal';
 const local=reference?undefined:kb.find(a=>a.q.test(clean));
 const articles=local&&vectorReady(env)?await retrieveApprovedFaq(env,local.id):local;
 const events=[event('Request received.',at),event('Agent 1 · Triage: '+language+' · '+category+' · '+priority+' priority · '+tone+'.',at)];
 if(articles){events.push(event('Agent 2 · Help guide '+articles.id+' · '+articles.title+': '+articles.a,at));return {category,priority,status:'Answered',events};}
 events.push(event('Agent 2 · No approved direct answer found.',at),event('Agent 3 · Ticket opened for supervisor review.',at));
 return {category,priority,status:'Open',events};
}
async function readJson(req){
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new Error('content_type');
 const reader=req.body?.getReader(); if(!reader)throw new Error('body');
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,str='';
 for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>16384){await reader.cancel();throw new Error('body_limit');}str+=decoder.decode(chunk.value,{stream:true});}
 const value=JSON.parse(str+decoder.decode());if(!value||Array.isArray(value)||typeof value!=='object')throw new Error('body');return value;
}
const trim=(x,n)=>typeof x==='string'&&x.trim().length<=n?x.trim():null;
export default {async fetch(req,env){
 const url=new URL(req.url), path=url.pathname;
 if((req.method==='GET'||req.method==='HEAD')&&Object.hasOwn(assets,path)){
  const a=assets[path], cfg=firebaseConfig(env);
  const assetHeaders=cfg?{...HEADERS,'Content-Security-Policy':HEADERS['Content-Security-Policy']+"; script-src 'self' https://www.gstatic.com; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://"+cfg.authDomain+"; frame-src https://"+cfg.authDomain}:HEADERS;
  return new Response(req.method==='HEAD'?null:a.body,{headers:{...assetHeaders,'content-type':a.type+'; charset=UTF-8','Cache-Control':'private, no-cache'}});
 }
 if(!path.startsWith('/api/'))return new Response('Not found',{status:404,headers:HEADERS});
 const fireMode=env.AUTH_PROVIDER===FB_MODE||env.SEVA_TRUST_SITES_IDENTITY!=='true', cfg=firebaseConfig(env);
 if(path==='/api/health'&&req.method==='GET')return json({status:env.DB&&(!fireMode||cfg)?'configured':'configuration_required'},env.DB&&(!fireMode||cfg)?200:503);
 if(path==='/api/auth-config'&&req.method==='GET')return fireMode&&!cfg?err('Firebase is not configured.',503):json({provider:fireMode?'firebase':'sites',firebase:cfg});
 if(fireMode&&!cfg)return err('Firebase is not configured.',503);
 let user;
 try{user=fireMode?await firebaseIdentity(req,env,cfg):identity(req,env);}
 catch{return err('Sign-in verification is temporarily unavailable. Please retry.',503);}
 if(!user)return err(fireMode?'Sign in with Google to use the support desk.':'Sign in with the ChatGPT account that has access to this private site.',401);
 if(path==='/api/session'&&req.method==='GET')return json({staff:user.staff,storage:Boolean(env.DB),auth:fireMode?'firebase':'sites',knowledge:vectorReady(env)?'supabase':'built-in FAQ'});
 if(!env.DB)return err('Ticket storage is not available yet.',503);
 try {
  if(req.method==='POST'&&req.headers.get('origin')!==url.origin)return err('This request must come from the SEVA AI website.',403);
  const db=env.DB;
  if(path==='/api/cases'&&req.method==='GET'){
   const queue=url.searchParams.get('view')==='staff';
   if(queue&&!user.staff)return err('Staff access is required.',403);
   const stmt=queue?db.prepare('SELECT '+columns+" FROM cases WHERE status<>'Answered' ORDER BY CASE status WHEN 'Open' THEN 0 WHEN 'In review' THEN 1 ELSE 2 END, CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END, updated DESC LIMIT 60"):db.prepare('SELECT '+columns+' FROM cases WHERE owner=? ORDER BY updated DESC LIMIT 60').bind(user.id);
   return json({cases:(await stmt.all()).results.map(views)});
  }
  if(path==='/api/cases'&&req.method==='POST'){
   let input;try{input=await readJson(req);}catch{return err('Send a valid, short request.',400);}
   const message=trim(input.message,1500),ref=trim(input.reference??'',100),key=trim(input.requestKey,80);
   if(!message||message.length<8||ref===null||!key||!(/^[a-zA-Z0-9-]{12,80}$/).test(key))return err('Enter a message of 8–1500 characters and an optional short reference.',400);
   const existing=await db.prepare('SELECT '+columns+' FROM cases WHERE owner=? AND request_key=?').bind(user.id,key).first();
   if(existing)return json({case:views(existing)});
   const at=new Date().toISOString(),id='SV-'+crypto.randomUUID().toUpperCase();
   const c=await classify(message,ref,at,env);
   const row=await db.prepare('INSERT INTO cases(id,owner,request_key,message,reference,category,priority,status,history,created,updated) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM cases WHERE owner=? AND created>?) < 30 ON CONFLICT(owner,request_key) DO NOTHING RETURNING '+columns).bind(id,user.id,key,message,ref,c.category,c.priority,c.status,JSON.stringify(c.events),at,at,user.id,new Date(Date.now()-3600000).toISOString()).first();
   if(row)return json({case:views(row)},201);
   const retry=await db.prepare('SELECT '+columns+' FROM cases WHERE owner=? AND request_key=?').bind(user.id,key).first();
   return retry?json({case:views(retry)}):err('Too many recent requests. Try again in an hour.',429);
  }
  const route=/^\/api\/staff\/cases\/(SV-[0-9A-F-]{36})$/.exec(path);
  if(route&&req.method==='POST'){
   if(!user.staff)return err('Staff access is required.',403);
   let input;try{input=await readJson(req);}catch{return err('Send a valid, short update.',400);}
   const action=input.action,note=trim(input.note,600),version=input.version;
   if(!['review','open','resolve'].includes(action)||!Number.isSafeInteger(version)||version<1||!note||note.length<8)
    return err('Enter a customer-visible update or verification note (8–600 characters).',400);
   const state={review:'In review',open:'Open',resolve:'Verified & resolved'}[action],at=new Date().toISOString();
   const prefix={review:'Staff review: ',open:'Still open: ',resolve:'Staff verified the resolution: '}[action];
   const sql="UPDATE cases SET status=?, history=json_insert(history,'$[#]',json(?)), updated=?, version=version+1 WHERE id=? AND version=? AND status IN ('Open','In review')"+(action==='resolve'?" AND status='In review'":"")+' RETURNING '+columns;
   const row=await db.prepare(sql).bind(state,JSON.stringify(event(prefix+note,at)),at,route[1],version).first();
   return row?json({case:views(row)}):err('Start staff review before closing, or refresh to load the latest case state.',409);
  }
  return err('Endpoint not found.',404);
 }catch{ return err('The support desk could not complete the request. Please retry.',503);}
}};
