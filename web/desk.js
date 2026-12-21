(function(){
'use strict';
const by=id=>document.getElementById(id), list=by('case-list'), form=by('submit-case');
const state=by('desk-state'), msg=by('case-message'), ref=by('case-ref');
let staff=false, queue=false, retryKey=null, retryBody='', loadGeneration=0, auth=null, lastSnapshot='';
function notice(value){state.textContent=value;}
function el(tag,content,classes){const e=document.createElement(tag);if(content)e.textContent=content;if(classes)e.className=classes;return e;}
async function api(path,body){
 const headers=new Headers();
 const token=auth?await auth.token():null;
 if(token)headers.set('Authorization','Bearer '+token);
 if(body)headers.set('Content-Type','application/json');
 const response=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});
 let payload;
 try{payload=await response.json();}catch{payload={error:response.status===401?'Sign in to open the support desk.':'Unexpected response from the support desk.'};}
 if(!response.ok){const error=new Error(payload.error||'Request failed. Please retry.');error.status=response.status;throw error;}
 return payload;
}
function render(row,selected){
 const card=el('details',null,'casecard');card.open=row.id===selected;
 card.append(el('summary',row.category+' · '+row.priority+' · '+row.status));
 card.append(el('p',row.id),el('p',row.message));if(row.reference)card.append(el('p','Reference: '+row.reference));
 const logs=el('ol');for(const log of row.history){
  const time=new Date(log.at);const line=el('li',log.message);
  if(!isNaN(time))line.append(el('small',' · '+time.toLocaleString()));
  logs.append(line);
 }card.append(logs);
 if(queue&&staff&&['Open','In review'].includes(row.status)){
  const editor=el('form',null,'caseform'), label=el('label','Citizen-visible update or evidence'), note=el('textarea');note.required=true;note.minLength=8;note.maxLength=600;note.rows=3;label.htmlFor='note-'+row.id;note.id=label.htmlFor;editor.append(label,note);
  const actions=el('div',null,'case-actions');const buttons=row.status==='Open'?[['Start review','review']]:[['Post review update','review'],['Keep open','open'],['Verify & close','resolve']];
  for(const [title,value] of buttons){const button=el('button',title,value==='resolve'?'cta':'secondary');button.type='submit';button.value=value;actions.append(button);}
  editor.append(actions);editor.addEventListener('submit',async e=>{
   e.preventDefault();if(!e.submitter)return;const btns=[...actions.querySelectorAll('button')];btns.forEach(b=>b.disabled=true);
   try{await api('/api/staff/cases/'+row.id,{action:e.submitter.value,note:note.value,version:row.version});notice('Ticket updated. The note is visible to its owner.');await load(row.id);}catch(error){notice(error.message);}finally{btns.forEach(b=>b.disabled=false);}
  });card.append(editor);
 }
 return card;
}
async function load(selected,{quiet=false}={}){
 if(quiet&&(list.contains(document.activeElement)||[...list.querySelectorAll('textarea')].some(x=>x.value.trim())))return;
 const g=++loadGeneration;if(!quiet)list.setAttribute('aria-busy','true');
 try{const {cases}=await api('/api/cases'+(queue?'?view=staff':''));if(g!==loadGeneration)return;
  const stamp=JSON.stringify([queue,cases.map(x=>[x.id,x.version])]);
  const previous=lastSnapshot;lastSnapshot=stamp;
  if(quiet&&stamp===previous)return;
  if(quiet&&(list.contains(document.activeElement)||[...list.querySelectorAll('textarea')].some(x=>x.value.trim()))){lastSnapshot=previous;return;}
  if(quiet&&previous)notice(queue?'Supervisor queue has updates.':'A case status changed. Open My requests for details.');
  list.replaceChildren(...(cases.length?cases.map(x=>render(x,selected)):[el('p',queue?'No supervisor tickets yet.':'No requests yet.')]));
 }catch(error){if(g===loadGeneration&&!quiet){list.replaceChildren(el('p',error.message));}}
 finally{if(g===loadGeneration)list.removeAttribute('aria-busy');}
}
function view(isQueue,selected){queue=isQueue;by('my-cases').setAttribute('aria-pressed',String(!queue));by('staff-cases').setAttribute('aria-pressed',String(queue));return load(selected);}
by('my-cases').onclick=()=>view(false);by('staff-cases').onclick=()=>view(true);by('desk-refresh').onclick=()=>load();
form.addEventListener('submit',async e=>{
 e.preventDefault();const submit=form.querySelector('button[type=submit]');submit.disabled=true;
 try{
  const signature=JSON.stringify([msg.value.trim(),ref.value.trim()]);
  if(signature!==retryBody||!retryKey){retryKey=crypto.randomUUID();retryBody=signature;}
  const data=await api('/api/cases',{message:msg.value,reference:ref.value,requestKey:retryKey});
  notice(data.case.status==='Answered'?'Answer saved. See your case history.':'Ticket created · '+data.case.id+'. Open My requests to see updates.');
  form.reset();retryKey=null;retryBody='';await view(false,data.case.id);
 }catch(error){notice(error.message);}finally{submit.disabled=false;}
});
const badge=by('flow-signin-state');
function clearDesk(){
 badge.textContent='Sign-in required';lastSnapshot='';
 ++loadGeneration;staff=false;queue=false;form.reset();retryKey=null;retryBody='';
 list.replaceChildren();by('desk-content').hidden=true;by('desk-tabs').hidden=true;
}
async function bootDesk(){
 try{
  const session=await api('/api/session');staff=session.staff;badge.textContent=staff?'Signed in · Staff':'Signed in';
  if(!session.storage){notice('Signed in, but ticket storage is temporarily unavailable. Please try again later.');return;}
  by('desk-google').hidden=true;by('desk-signout').hidden=!auth;by('desk-signin').hidden=true;
  notice(staff?'Signed in · Supervisor access. Select Supervisor queue to review tickets.':'Signed in · You can create and track your own requests.');
  by('desk-tabs').hidden=!staff;by('desk-content').hidden=false;await view(false);
 }catch(error){
  clearDesk();notice(error.message);by('desk-google').hidden=!auth||error.status!==401;
  by('desk-signin').hidden=Boolean(auth)||error.status!==401;by('desk-signout').hidden=true;
 }
}
by('desk-google').onclick=async()=>{const btn=by('desk-google');btn.disabled=true;
 try{await auth.signIn();await bootDesk();}
 catch(e){notice(e?.code==='auth/popup-blocked'?'Allow the Google sign-in popup and try again.':'Google sign-in did not complete. Try again.');}
 finally{btn.disabled=false;}
};
by('desk-signout').onclick=async()=>{const btn=by('desk-signout');btn.disabled=true;
 try{await auth.signOut();clearDesk();await bootDesk();}
 catch{notice('Sign-out did not complete. Try again.');}
 finally{btn.disabled=false;}
};
setInterval(()=>{if(!document.hidden&&!by('desk-content').hidden)void load(undefined,{quiet:true});},12000);
(async()=>{try{
 const cfg=await api('/api/auth-config');
 if(cfg.provider==='firebase'){
  const {setupFirebase}=await import('/firebase-auth.js');
  auth=await setupFirebase(cfg.firebase);
 }
 await bootDesk();
}catch(error){clearDesk();notice(error.message||'Sign-in setup is unavailable.');}})();
}());
