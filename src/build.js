import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
// Portable, dependency-free single-module deployment for the hosted preview.
// Source modules use only top-level one-line imports and named declarations.
const modules=['public/labels.js','public/i18n.js','src/workflow.js','src/assist.js','src/suggestions.js','src/api.js'];
const parts=[];
for(const file of modules){
 const source=await readFile(file,'utf8');
 parts.push(source.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,''));
}
const assets={};
for(const file of ['index.html','style.css','app.js','labels.js','i18n.js','api.js']){
 assets['/'+file]=await readFile('public/'+file,'utf8');
}
const seed=JSON.parse(await readFile('data/cases.json','utf8'));
const entry=parts.join('\n')+'\nconst bundledCases='+JSON.stringify(seed)+';\nconst bundledAssets='+JSON.stringify(assets)+';\n'+
`const handleApi=createApi(async()=>structuredClone(bundledCases));
export default {async fetch(request) {
 const apiResponse=await handleApi(request);if(apiResponse)return apiResponse;
 const path=new URL(request.url).pathname;
 const asset=path==='/'?'/index.html':path;
 if(!Object.hasOwn(bundledAssets,asset)||!['GET','HEAD'].includes(request.method))return new Response('Not found',{status:404});
 const type={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'}[asset.split('.').at(-1)];
 return new Response(request.method==='HEAD'?null:bundledAssets[asset],{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff'}});
}};`;
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await writeFile('dist/server/index.js',entry);
try{await mkdir('dist/.openai',{recursive:true});await copyFile('.openai/hosting.json','dist/.openai/hosting.json');}catch(e){if(e.code!=='ENOENT')throw e;}
