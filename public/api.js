const session='thane-income-review-demo-session';
let token=sessionStorage.getItem(session)==='ok'?'reviewer-demo':sessionStorage.getItem(session);
async function request(path,method='GET',body){
 const r=await fetch(path,{method,headers:{'Content-Type':'application/json',...(token?{'Authorization':'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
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
