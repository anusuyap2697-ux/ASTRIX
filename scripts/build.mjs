import {readFile,writeFile,mkdir,copyFile,cp} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const assets={};
for(const [route,name,type] of [
 ['/', 'index.html','text/html'],
 ['/style.css','style.css','text/css'],
 ['/desk.js','desk.js','text/javascript'],
 ['/firebase-auth.js','firebase-auth.js','text/javascript']
]) assets[route]={type,body:await readFile('web/'+name,'utf8')};
const source=(await readFile('worker/providers.js','utf8'))+'\n'+(await readFile('worker/nlp.js','utf8'))+'\n'+(await readFile('worker/index.js','utf8'));
await writeFile('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+source);
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/drizzle',{recursive:true});
