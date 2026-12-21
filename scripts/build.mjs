import {readFile,writeFile,mkdir,copyFile,cp} from 'node:fs/promises';
import {faqArticles} from '../worker/faq.js';
const escapeHtml = value => value.replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const faqMarkup = faqArticles.map(([id,en,ta,a,b]) =>
  `<details class="faq-item" id="${id}"><summary>${escapeHtml(en)}<span lang="ta">${escapeHtml(ta)}</span></summary><p>${escapeHtml(a)}</p><p lang="ta">${escapeHtml(b)}</p></details>`
).join('');
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const assets={};
for(const [route,name,type] of [
 ['/', 'index.html','text/html'],
 ['/style.css','style.css','text/css'],
 ['/desk.js','desk.js','text/javascript'],
 ['/firebase-auth.js','firebase-auth.js','text/javascript']
]) {
 const body=await readFile('web/'+name,'utf8');
 assets[route]={type,body:name==='index.html'?body.replace('<!--FAQ_ITEMS-->',faqMarkup):body};
}
const source=(await readFile('worker/providers.js','utf8'))+'\n'+(await readFile('worker/nlp.js','utf8'))+'\n'+(await readFile('worker/faq.js','utf8'))+'\n'+(await readFile('worker/index.js','utf8'));
await writeFile('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+source);
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/drizzle',{recursive:true});
