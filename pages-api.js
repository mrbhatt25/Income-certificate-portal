import {createApi} from './src/api.js';
const localApi=createApi(async()=>{const response=await fetch(new URL('./data/cases.json',import.meta.url));if(!response.ok)throw Error('Unable to load demo records.');return response.json();});
const session='thane-income-review-demo-session';
let token=sessionStorage.getItem(session)==='ok'?'reviewer-demo':sessionStorage.getItem(session);
async function request(path,method='GET',body){
 const r=await localApi(new Request(new URL(path,location.origin),{method,headers:{'Content-Type':'application/json',...(token?{'Authorization':'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}));
 const value=await r.json();
 if(!r.ok)throw Error(value.error||'Request failed.');
 return value;
}
export const signedIn=()=>Boolean(token);
export async function signIn(username,password){
 const result=await request('/api/login','POST',{username,password});token=result.token;
 sessionStorage.setItem(session,token);
}
export function signOut(){token=null;sessionStorage.removeItem(session);}
export const fetchCases=()=>request('/api/cases');
export const syncCases=cases=>request('/api/cases/sync','POST',{cases:cases.map(({id,history})=>({id,history}))});
export const saveDecision=(c,action,note)=>request('/api/cases/'+encodeURIComponent(c.id)+'/decision','POST',{history:c.history,action,note});
