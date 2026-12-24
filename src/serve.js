import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createApi } from './api.js';

const api=createApi(async()=>JSON.parse(await readFile(new URL('../data/cases.json',import.meta.url),'utf8')));
const allowed=new Set(['/index.html','/style.css','/app.js','/labels.js','/i18n.js','/api.js']);
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
const flag=process.argv.indexOf('--port');
const port=Number(flag>=0?process.argv[flag+1]:(process.env.PORT??5173));
createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 try{
  if(pathname.startsWith('/api/')){
   let body;
   if(!['GET','HEAD'].includes(req.method)){
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>250000){res.writeHead(413).end();return;}chunks.push(chunk);}
    body=Buffer.concat(chunks);
   }
   const response=await api(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body}));
   res.writeHead(response.status,Object.fromEntries(response.headers));
   res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  const path=pathname==='/'?'/index.html':pathname;
  if(!allowed.has(path)||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return;}
  const content=await readFile(new URL('../public'+path,import.meta.url));
  res.writeHead(200,{'Content-Type':mime[path.split('.').at(-1)],'X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:content);
 }catch{res.writeHead(500).end();}
}).listen(port,'0.0.0.0',()=>console.log('Review desk: http://localhost:'+port));
