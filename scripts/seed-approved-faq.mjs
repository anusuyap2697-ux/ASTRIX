import {readFile} from 'node:fs/promises';
const {OPENAI_API_KEY,SUPABASE_SECRET_KEY,SUPABASE_URL}=process.env;
const allowed={'KB-01':'How can I track my complaint?','KB-02':'Where can I find my complaint reference?'};
let url;
try{url=new URL(SUPABASE_URL);}catch{}
if(!url||!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url.href)||!OPENAI_API_KEY||!SUPABASE_SECRET_KEY||!process.argv[2])throw Error('Provide the approved FAQ JSON path and configure the provider secrets in your local environment.');
const records=JSON.parse(await readFile(process.argv[2],'utf8'));
if(!Array.isArray(records)||records.length<1||records.length>2||new Set(records.map(x=>x?.topic)).size!==records.length)throw Error('Use one approved record per supported FAQ topic.');
for(const item of records){
 if(!Object.hasOwn(allowed,item?.topic)||item.approved!==true||typeof item.title!=='string'||!item.title.trim()||item.title.length>160||typeof item.answer!=='string'||!item.answer.trim()||item.answer.length>1200)throw Error('Every FAQ must be reviewed and explicitly approved.');
}
const rows=[];
for(const item of records){
 const r=await fetch('https://api.openai.com/v1/embeddings',{method:'POST',headers:{Authorization:'Bearer '+OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'text-embedding-3-small',input:allowed[item.topic]}),signal:AbortSignal.timeout(10000),redirect:'error'});
 if(!r.ok)throw Error('Embedding request failed: HTTP '+r.status);
 const embedding=(await r.json()).data?.[0]?.embedding;
 if(!Array.isArray(embedding)||embedding.length!==1536||!embedding.every(Number.isFinite))throw Error('Unexpected vector shape.');
 rows.push({topic:item.topic,title:item.title.trim(),answer:item.answer.trim(),approved:true,embedding});
}
const r=await fetch(new URL('/rest/v1/seva_faq?on_conflict=topic',url),{method:'POST',headers:{apikey:SUPABASE_SECRET_KEY,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows),signal:AbortSignal.timeout(10000),redirect:'error'});
if(!r.ok)throw Error('FAQ upsert failed: HTTP '+r.status);
console.log('Published '+rows.length+' approved FAQ record(s) to the configured knowledge base.');
