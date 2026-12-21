const FB_MODE='firebase';
function firebaseConfig(env){
 if(env.AUTH_PROVIDER!==FB_MODE)return null;
 const projectId=env.FIREBASE_PROJECT_ID||'', apiKey=env.FIREBASE_WEB_API_KEY||'', appId=env.FIREBASE_APP_ID||'';
 if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)||!/^AIza[A-Za-z0-9_-]{20,60}$/.test(apiKey)||!/^1:\d+:web:[a-f0-9]+$/i.test(appId))return null;
 return {projectId,apiKey,appId,authDomain:projectId+'.firebaseapp.com'};
}
async function firebaseIdentity(req,env,cfg,send=fetch){
 const h=req.headers.get('authorization')||'';
 const token=/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(h)?.[1];
 if(!token||token.length>8192)return null;
 // Claims below are only preliminary checks. Identity Toolkit must first verify the token.
 let claims;
 try{const segment=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');claims=JSON.parse(atob(segment));}catch{return null;}
 const now=Math.floor(Date.now()/1000);
 if(!claims||claims.aud!==cfg.projectId||claims.iss!=='https://securetoken.google.com/'+cfg.projectId||
    typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128||
    !Number.isSafeInteger(claims.exp)||claims.exp<=now||!Number.isSafeInteger(claims.iat)||claims.iat>now+30||
    !Number.isSafeInteger(claims.auth_time)||claims.auth_time>now+30||
    claims.firebase?.sign_in_provider!=='google.com'||claims.firebase?.tenant)return null;
 const url=new URL('https://identitytoolkit.googleapis.com/v1/accounts:lookup');url.searchParams.set('key',cfg.apiKey);
 const r=await send(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(5000),redirect:'error'});
 if([400,401,403].includes(r.status))return null;
 if(!r.ok)throw new Error('identity_unavailable');
 const result=await r.json(), member=result?.users?.[0];
 if(result?.users?.length!==1||member?.localId!==claims.sub||member.disabled===true||member.emailVerified!==true||
    !member.providerUserInfo?.some(p=>p.providerId==='google.com')||
    (member.validSince!==undefined&&(!Number.isFinite(Number(member.validSince))||claims.auth_time<Number(member.validSince))))return null;
 const staffUids=(env.FIREBASE_STAFF_UIDS||'').split(',').map(s=>s.trim()).filter(Boolean);
 return {id:'firebase:'+cfg.projectId+':'+member.localId,staff:staffUids.includes(member.localId)};
}
function vectorReady(env){
 if(env.KNOWLEDGE_PROVIDER!=='supabase'||!env.OPENAI_API_KEY||!env.SUPABASE_SECRET_KEY)return false;
 try{const u=new URL(env.SUPABASE_URL);return u.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.origin===u.href.replace(/\/$/,'');}catch{return false;}
}
const faqQueries=Object.freeze({'KB-01':'How can I track my complaint?','KB-02':'Where can I find my complaint reference?'});
async function retrieveApprovedFaq(env,topic,send=fetch){
 if(!Object.hasOwn(faqQueries,topic)||!vectorReady(env))return null;
 // Only a predefined public FAQ string leaves the Worker; never forward the customer text or order reference.
 try{
  const er=await send('https://api.openai.com/v1/embeddings',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'text-embedding-3-small',input:faqQueries[topic]}),signal:AbortSignal.timeout(5500),redirect:'error'});
  if(!er.ok)return null;
  const vector=(await er.json()).data?.[0]?.embedding;
  if(!Array.isArray(vector)||vector.length!==1536||!vector.every(Number.isFinite))return null;
  const sr=await send(new URL('/rest/v1/rpc/seva_match_faq',env.SUPABASE_URL),{method:'POST',headers:{apikey:env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'},body:JSON.stringify({requested_topic:topic,query_embedding:vector}),signal:AbortSignal.timeout(3500),redirect:'error'});
  if(!sr.ok)return null;
  const rows=await sr.json(), m=Array.isArray(rows)?rows[0]:null;
  if(m?.topic!==topic||typeof m.similarity!=='number'||m.similarity<0.72||typeof m.answer!=='string'||!m.answer.trim()||m.answer.length>1200||typeof m.title!=='string'||m.title.length>160)return null;
  return {id:topic,title:m.title,a:m.answer};
 }catch{return null;}
}
export {firebaseConfig,firebaseIdentity,vectorReady,retrieveApprovedFaq};
