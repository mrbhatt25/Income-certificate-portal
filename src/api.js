import { permitted, transition, findings } from './workflow.js';
import { queue, triage } from './assist.js';
import { makeSuggestion } from './suggestions.js';

const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const loginToken='reviewer-demo';
const error=(message,status=400)=>json({error:message},status);

// The supplied history is a list of demo actions, not authoritative case data.
// Always start from the JSON record and replay valid transitions on the server.
function restore(base,history=[]){
 if(!Array.isArray(history)||history.length>100)throw Error('Invalid case history.');
 let current=structuredClone(base);
 const initialLength=base.history.length;
 if(history.length&&history.length<initialLength)throw Error('Incomplete case history.');
 for(const entry of history.slice(initialLength)){
  if(typeof entry?.note!=='string'||typeof entry.action!=='string'||!Number.isFinite(Date.parse(entry.at)))throw Error('Invalid history entry.');
  const before=current;
  current=transition(before,entry.action,entry.note,new Date(entry.at).toISOString());
  if(entry.note===makeSuggestion(before,'mr').draft||entry.note===makeSuggestion(before,'en').draft){
   current.history.at(-1).noteTranslations={mr:makeSuggestion(before,'mr').draft,en:makeSuggestion(before,'en').draft};
  }
 }
 return current;
}
function decorate(c){
 return {...c,allowedActions:permitted(c),issueCount:findings(c).length,priorityScore:triage(c),
  assistance:{mr:makeSuggestion(c,'mr'),en:makeSuggestion(c,'en')}};
}
async function readBody(request){
 const body=await request.text();
 if(body.length>250000)throw Error('Request too large.');
 return JSON.parse(body);
}
export function createApi(readCases){
 return async function api(request){
  const path=new URL(request.url).pathname;
  if(!path.startsWith('/api/'))return null;
  try{
   if(path==='/api/health'&&request.method==='GET')return json({status:'ok',storage:'json-file'});
   if(path==='/api/login'&&request.method==='POST'){
    const body=await readBody(request);
    if(body.username!=='reviewer'||body.password!=='thane-demo-26')return error('वापरकर्तानाव किंवा संकेतशब्द चुकीचा आहे.',401);
    return json({token:loginToken});
   }
   if(request.headers.get('Authorization')!=='Bearer '+loginToken)return error('Please sign in again.',401);
   const seed=await readCases();
   if(path==='/api/cases'&&request.method==='GET')return json(queue(seed).map(decorate));
   if(path==='/api/cases/sync'&&request.method==='POST'){
    const body=await readBody(request);
    if(!Array.isArray(body.cases)||body.cases.length!==seed.length)throw Error('Invalid case list.');
    const current=seed.map(c=>{
     const received=body.cases.find(v=>v.id===c.id);
     if(!received)throw Error('Unknown case.');
     return restore(c,received.history);
    });
    return json(queue(current).map(decorate));
   }
   const match=path.match(/^\/api\/cases\/([^/]+)\/decision$/);
   if(match&&request.method==='POST'){
    const base=seed.find(c=>c.id===match[1]);
    if(!base)return error('Application not found.',404);
    const body=await readBody(request);
    const before=restore(base,body.history);
    if(typeof body.note!=='string'||typeof body.action!=='string')throw Error('Action and reason are required.');
    const next=transition(before,body.action,body.note);
    if(body.note===makeSuggestion(before,'mr').draft||body.note===makeSuggestion(before,'en').draft){
     next.history.at(-1).noteTranslations={mr:makeSuggestion(before,'mr').draft,en:makeSuggestion(before,'en').draft};
    }
    return json(decorate(next));
   }
   return error('API route not found.',404);
  }catch(e){return error(e.message||'Invalid request.');}
 };
}
