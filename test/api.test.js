import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createApi} from '../src/api.js';
const readCases=async()=>JSON.parse(await readFile(new URL('../data/cases.json',import.meta.url),'utf8'));
const api=createApi(readCases);
const call=async(path,method='GET',body,token='reviewer-demo')=>{
 const r=await api(new Request('http://localhost'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}));
 return {status:r.status,body:await r.json()};
};
test('requires demo login and loads the case file from the server',async()=>{
 assert.equal((await call('/api/cases','GET',undefined,'')).status,401);
 assert.equal((await call('/api/login','POST',{username:'reviewer',password:'wrong'},'')).status,401);
 const login=await call('/api/login','POST',{username:'reviewer',password:'thane-demo-26'},'');
 assert.equal(login.status,200);
 const cases=await call('/api/cases','GET',undefined,login.body.token);
 assert.equal(cases.body.length,6);
 assert.equal(cases.body.find(c=>c.id==='TH-106').assistance.en.issues[0].title,'Self-declaration is missing');
});
test('server validates review actions and reconstructs history without trusting client case fields',async()=>{
 const cases=(await call('/api/cases')).body;
 const c=cases.find(c=>c.id==='TH-106');
 const path='/api/cases/'+c.id+'/decision';
 const blocked=await call(path,'POST',{action:'forward',note:'Move forward',history:c.history});
 assert.equal(blocked.status,400);
 const returned=await call(path,'POST',{action:'return',note:c.assistance.en.draft,history:c.history});
 assert.equal(returned.body.status,'returned');
 assert.ok(returned.body.history.at(-1).noteTranslations.mr);
 const restored=await call('/api/cases/sync','POST',{cases:cases.map(x=>x.id===c.id?{...returned.body,declared:0,status:'approved'}:x)});
 const after=restored.body.find(x=>x.id===c.id);
 assert.equal(after.status,'returned');assert.equal(after.declared,c.declared);
 const corrected=await call(path,'POST',{action:'resubmit',note:'Corrected declaration',history:after.history});
 assert.equal(corrected.body.issueCount,0);assert.equal(corrected.body.step,0);
});
test('server runs all three review stages before approval',async()=>{
 let c=(await call('/api/cases')).body.find(x=>x.id==='TH-112');
 const path='/api/cases/'+c.id+'/decision';
 assert.equal((await call(path,'POST',{action:'approve',note:'Too soon',history:c.history})).status,400);
 for(const action of ['forward','forward','approve']){
  const r=await call(path,'POST',{action,note:'Verified evidence',history:c.history});assert.equal(r.status,200);c=r.body;
 }
 assert.equal(c.status,'approved');
 assert.equal(c.history.length,4);
 assert.deepEqual(c.allowedActions,[]);
});
