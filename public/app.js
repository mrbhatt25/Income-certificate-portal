import { stages, docs, labels, actions, demoDate, days, open } from './labels.js';
import { signedIn, signIn, signOut, fetchCases, syncCases, saveDecision } from './api.js';
import { languageKey, normalizeLanguage, tr, locale, localDigits, money, localizedSuggestion, localizedHistoryNote, preserveDraftOnSwitch, searchableCase } from './i18n.js';

const app=document.querySelector('#app'), announce=document.querySelector('#announce');
const key='thane-income-review-demo-v1';
let lang=normalizeLanguage(localStorage.getItem(languageKey));
const t=x=>tr(lang,x);
const num=x=>new Intl.NumberFormat(locale(lang)).format(x);
const date=x=>new Intl.DateTimeFormat(locale(lang),{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(x));
const time=x=>new Intl.DateTimeFormat(locale(lang),{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(x));
const safe=x=>String(x).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const buttonNames={forward:'पुढे पाठवा',return:'दुरुस्तीसाठी परत',resubmit:'नमुना दुरुस्ती प्राप्त',approve:'मंजूर करा',reject:'नामंजूर करा'};
const actionClass=a=>['forward','approve','resubmit'].includes(a)?'primary':a==='reject'?'danger':'';
const load=()=>{try{const data=JSON.parse(localStorage.getItem(key));return Array.isArray(data)&&data.length===6?data:null;}catch{return null;}};
let cases=[], selected=null, text='', filter='review', note='', pending=null, error='', justSaved='', reset=false, signed=signedIn(), busy=false, ready=false, loadError='';
function say(x){announce.textContent=t(x);}
function languageSwitch(){return `<div class="langs" role="group" aria-label="${t('भाषा')}"><button type="button" data-lang="mr" lang="mr" aria-pressed="${lang==='mr'}">मराठी</button><button type="button" data-lang="en" lang="en" aria-pressed="${lang==='en'}">English</button></div>`;}
function focus(selector){requestAnimationFrame(()=>document.querySelector(selector)?.focus());}
function login(){
 app.innerHTML=`<header class="top"><div class="wrap"><div class="brand"><span class="mark" aria-hidden="true">${t('ठा')}</span><div>${t('पडताळणी कक्ष')}<small>${t('ठाणे · संकल्पना प्रात्यक्षिक')}</small></div></div>${languageSwitch()}</div></header>
 <main class="wrap"><section class="login card"><div class="eyebrow">${t('उत्पन्न प्रमाणपत्र')}</div><h1>${t('प्रवेश करा')}</h1><p class="muted">${t('या प्रात्यक्षिकात खऱ्या शासकीय नोंदी नाहीत.')}</p>
 <div class="hint small">${t('नमुना वापरकर्तानाव:')} <code>reviewer</code><br>${t('नमुना संकेतशब्द:')} <code>thane-demo-26</code></div>
 <form id="login"><div class="formline"><label for="user">${t('वापरकर्तानाव')}</label><input id="user" name="user" required autocomplete="username"></div><div class="formline"><label for="password">${t('संकेतशब्द')}</label><input id="password" name="password" type="password" required autocomplete="current-password"></div><p id="login-error" class="error" role="alert"></p><button class="btn primary">${t('प्रवेश करा')}</button></form></section></main>`;
}
const rank=c=>c.status==='review'?0:c.status==='returned'?1:2;
const queue=items=>[...items].sort((a,b)=>rank(a)-rank(b)||b.priorityScore-a.priorityScore||a.date.localeCompare(b.date));
async function loadApplications(reset=false){
 busy=true;ready=false;loadError='';render();
 try {const cached=reset?null:load();cases=cached?await syncCases(cached):await fetchCases();localStorage.setItem(key,JSON.stringify(cases));ready=true;}
 catch(e){loadError=e.message;}
 finally {busy=false;render();}
}
function cards(){
 const normalized=text.trim().toLocaleLowerCase();
 const result=queue(cases).filter(c=>(filter==='all'||(filter==='closed'?!open(c):c.status===filter))&&(!normalized||searchableCase(c,normalized)));
 return result.length?result.map(c=>`<button class="case" type="button" data-case="${c.id}" aria-current="${selected===c.id}"><span class="row"><strong>${safe(t(c.name))}</strong><span class="badge ${c.status}">${(lang==='en'&&c.status==='returned'?'Returned for correction':t(labels[c.status]))}</span></span><span class="small muted">${c.id} · ${safe(t(c.area))} · ${num(days(c))} ${t("दिवस")}</span>${c.status==='review'&&localizedSuggestion(c,lang).high?`<span class="small" style="color:#77460b;font-weight:700">${t('लवकर पाहणी सुचवली')}</span>`:''}</button>`).join(''):`<p class="empty muted">${t('या निकषांशी जुळणारे अर्ज नाहीत.')}</p>`;
}
function detail(c){
 if(!c)return `<div class="pad"><h2>${t('अर्ज निवडा')}</h2><p class="muted">${t('डाव्या यादीतील अर्ज निवडल्यावर त्याचा तपशील इथे दिसेल.')}</p></div>`;
 const a=localizedSuggestion(c,lang), choices=c.allowedActions, issueCount=c.issueCount;
 return `<div class="pad"><button class="btn back" data-op="back">${t('अर्ज यादी')}</button><div class="row"><div><div class="eyebrow">${c.id} · ${safe(t(c.area))}</div><h2 id="case-heading" tabindex="-1">${safe(t(c.name))}</h2></div><span class="badge ${c.status}">${(lang==='en'&&c.status==='returned'?'Returned for correction':t(labels[c.status]))}</span></div>
 <p class="muted small">${t('प्राप्त:')} ${date(c.date)} · ${num(days(c))} ${t("दिवस प्रलंबित/पूर्वी प्राप्त")}</p>
 <ol class="steps" aria-label="${t('पडताळणीचे टप्पे')}">${stages.map((s,i)=>`<li class="${i===c.step?'current':i<c.step?'past':''}" ${i===c.step?'aria-current="step"':''}>${num(i+1)}. ${t(s)}</li>`).join('')}</ol>
 <h3>${t('अर्ज आणि पुरावे')}</h3><div class="facts"><div><small>${t('नमूद वार्षिक उत्पन्न')}</small><strong>${money(lang,c.declared)}</strong> · ${localDigits(lang,c.year)}</div><div><small>${t('पुराव्यातील उत्पन्न')}</small><strong>${money(lang,c.proof)}</strong> · ${localDigits(lang,c.proofYear)}</div></div>
 <div class="doclist">${Object.entries(docs).map(([k,label])=>`<span class="badge ${c.docs.includes(k)?'approved':'high'}">${t(label)}: ${t(c.docs.includes(k)?'जोडले':'नाही')}</span>`).join('')}</div>
 ${c.status==='review'?`<section class="assist"><div class="row"><h3>${t('संगणकीय सहाय्य')} · ${a.title}</h3><span class="badge ${a.high?'high':''}">${t(a.high?'प्राधान्य':'नियमित पाहणी')}</span></div><p class="muted small">${a.description} ${t("हा अंदाज आहे, निर्णय नाही.")}</p>
 ${a.issues.length?`<ul>${a.issues.map(x=>`<li><strong>${x.title}</strong> · ${x.detail} <span class="muted small">(${x.source})</span></li>`).join('')}</ul>`:`<p>${t('नमुना तपासणीत विसंगती आढळली नाही. मूळ पुरावे स्वतंत्रपणे तपासा.')}</p>`}
 <button class="btn" style="margin-top:9px" data-op="use-draft">${t('संपादनासाठी मसुदा वापरा')}</button></section>`:''}
 ${choices.length?`<section><h3>${t('मानवी निर्णय')}</h3>${c.status==='returned'?`<p class="muted small">${t('प्रात्यक्षिकात दुरुस्तीची प्रतिकृती तयार होते आणि अर्ज पुन्हा लिपिकाकडे जातो.')}</p>`:''}
 <div class="formline"><label for="note">${t('निर्णय / कृतीचे कारण')}</label><textarea id="note" maxlength="500" placeholder="${t('तुमच्या शब्दांत कारण लिहा')}">${safe(note)}</textarea></div>
 ${issueCount&&c.status==='review'?`<p class="muted small">${t('पुढे पाठवण्यापूर्वी विसंगती दुरुस्त करा.')}</p>`:''}
 <div class="buttons">${choices.map(k=>`<button class="btn ${actionClass(k)}" data-action="${k}" ${issueCount&&['forward','approve'].includes(k)?'disabled':''}>${t(buttonNames[k])}</button>`).join('')}</div>
 ${pending?`<div class="confirm"><strong>${t(buttonNames[pending])}: ${t("खात्री करा")}</strong><p>${t('ही कृती इतिहासात नोंदवली जाईल.')}</p><div class="buttons"><button class="btn primary" data-op="commit">${t('निर्णय नोंदवा')}</button><button class="btn" data-op="cancel">${t('रद्द करा')}</button></div></div>`:''}
 ${error?`<p class="error" role="alert">${safe(t(error))}</p>`:''}</section>`:''}
 ${justSaved?`<p class="badge approved" role="status">${safe(t(justSaved))}</p>`:''}
 <section class="historybox" aria-labelledby="history-title"><h3 id="history-title">${t('कृती इतिहास')}</h3><ol class="history">${[...c.history].reverse().map(h=>`<li><strong>${t(actions[h.action])}</strong> · ${safe(t(h.actor))} <span class="muted small">· ${time(h.at)}</span><br>${safe(localizedHistoryNote(h,lang))}</li>`).join('')}</ol></section>
 </div>`;
}
function render(){
 document.documentElement.lang=lang; document.title=t('पडताळणी कक्ष')+' · '+t('उत्पन्न प्रमाणपत्र');
 if(!signed){login();return;}
 if(!ready){
  app.innerHTML=`<header class="top"><div class="wrap"><div class="brand"><span class="mark" aria-hidden="true">${t('ठा')}</span><div>${t('पडताळणी कक्ष')}</div></div><div class="header-actions">${languageSwitch()}<button class="btn topbtn" data-op="logout">${t('बाहेर पडा')}</button></div></div></header>
  <main class="wrap shell"><section class="card pad" role="status">${loadError?`<h2>${t('अर्ज लोड झाले नाहीत.')}</h2><p class="muted">${safe(t(loadError))}</p><button class="btn" data-op="retry">${t('पुन्हा प्रयत्न करा')}</button>`:`<p>${t('अर्ज लोड होत आहेत…')}</p>`}</section></main>`;
  return;
 }
 const c=cases.find(v=>v.id===selected);
 app.innerHTML=`<header class="top"><div class="wrap"><div class="brand"><span class="mark" aria-hidden="true">${t('ठा')}</span><div>${t('पडताळणी कक्ष')}<small>${t('ठाणे · संकल्पना प्रात्यक्षिक')}</small></div></div><div class="header-actions">${languageSwitch()}<button class="btn topbtn" data-op="logout">${t('बाहेर पडा')}</button></div></div></header>
 <main class="wrap shell"><div class="intro"><div><div class="eyebrow">${t('अधिकाऱ्यांचे कार्यपटल')}</div><h1>${t('उत्पन्न प्रमाणपत्र अर्ज')}</h1><p class="muted">${t('पाहणी करा, निर्णय नोंदवा आणि इतिहास तपासा.')}</p></div><span class="badge">${t('नमुना दिनांक:')} ${date(demoDate)}</span></div>
 <section class="stats" aria-label="${t('अर्जांचा सारांश')}"><div class="stat"><strong>${num(cases.filter(c=>c.status==='review').length)}</strong>${t('पडताळणी सुरू')}</div><div class="stat"><strong>${num(cases.filter(c=>c.status==='returned').length)}</strong>${lang==='en'?'Returned for correction':t('दुरुस्तीसाठी परत')}</div><div class="stat"><strong>${num(cases.filter(c=>!open(c)).length)}</strong>${t('निकाली अर्ज')}</div></section>
 <div class="layout ${c?'detail-open':''}"><aside class="card queue"><div class="pad cardhead"><h2 id="queue-heading" tabindex="-1">${t('अर्ज यादी')}</h2><p class="small muted">${t('प्राधान्य व अर्जाच्या दिनांकानुसार क्रम.')}</p><div class="controls"><label class="sr" for="search">${t('अर्ज शोधा')}</label><input id="search" placeholder="${t('क्रमांक, नाव किंवा परिसर')}" type="search" value="${safe(text)}"><label class="sr" for="filter">${t('स्थितीनुसार गाळा')}</label><select id="filter">${Object.entries({review:'पडताळणी सुरू',returned:'दुरुस्तीसाठी परत',closed:'निकाली अर्ज',all:'सर्व अर्ज'}).map(([k,v])=>`<option value="${k}" ${filter===k?'selected':''}>${lang==='en'&&k==='returned'?'Returned for correction':t(v)}</option>`).join('')}</select></div></div><div id="cases">${cards()}</div></aside>
 <article class="card detail">${detail(c)}</article></div><footer class="footer"><p>${t('काल्पनिक नोंदी · अधिकृत शासकीय सेवा नाही · बदल या ब्राउझरपुरते.')}</p>
 <div class="buttons">${reset?`<span>${t('सर्व प्रात्यक्षिक बदल पुसायचे?')}</span><button class="btn danger" data-op="reset-yes">${t('बदल पुसा')}</button><button class="btn" data-op="reset-no">${t('रद्द करा')}</button>`:`<button class="btn" data-op="reset">${t('मूळ नमुना पुन्हा सुरू करा')}</button>`}</div></footer></main>`;
}
function resetDraft(){note='';pending=null;error='';justSaved='';}
app.addEventListener('submit',async e=>{
 if(e.target.id!=='login')return;
 e.preventDefault();if(busy)return;
 const fd=new FormData(e.target);busy=true;
 try {await signIn(fd.get('user'),fd.get('password'));signed=true;await loadApplications();focus('#queue-heading');}
 catch(e){document.querySelector('#login-error').textContent=t(e.message);}
 finally{busy=false;}
});
app.addEventListener('input',e=>{
 if(e.target.id==='search'){text=e.target.value;document.querySelector('#cases').innerHTML=cards();}
 if(e.target.id==='note')note=e.target.value;
});
app.addEventListener('change',e=>{
 if(e.target.id==='filter'){filter=e.target.value;document.querySelector('#cases').innerHTML=cards();}
});
app.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const c=cases.find(x=>x.id===selected);
 if(b.dataset.lang){
  const next=normalizeLanguage(b.dataset.lang); if(next===lang)return;
  const user=document.querySelector('#user')?.value, password=document.querySelector('#password')?.value;
  note=preserveDraftOnSwitch(c,note,lang,next); lang=next; localStorage.setItem(languageKey,lang); render();
  if(!signed){document.querySelector('#user').value=user??'';document.querySelector('#password').value=password??'';}
  focus('[data-lang="'+lang+'"]');return;
 }
 if(!signed||busy)return;
 const t=b.dataset;
 if(t.op==='retry'){await loadApplications();return;}
 if(t.case){selected=t.case;resetDraft();render();focus('#case-heading');return;}
 if(t.action){pending=t.action;error='';render();focus('[data-op="commit"]');return;}
 if(t.op==='logout'){signed=false;signOut();ready=false;selected=null;resetDraft();render();focus('#user');}
 if(t.op==='back'){selected=null;resetDraft();render();focus('#queue-heading');}
 if(t.op==='use-draft'&&c){note=localizedSuggestion(c,lang).draft;pending=null;render();focus('#note');}
 if(t.op==='cancel'){pending=null;render();focus('#note');}
 if(t.op==='commit'&&c&&pending){
  busy=true; b.disabled=true;
  try{const next=await saveDecision(c,pending,note);const updated=cases.map(x=>x.id===c.id?next:x);localStorage.setItem(key,JSON.stringify(updated));cases=updated;resetDraft();justSaved='कृती इतिहासात नोंद झाली.';render();say(justSaved);focus('#case-heading');}
  catch(err){error=err.message;pending=null;render();focus('#note');}
  finally{busy=false;}
 }
 if(t.op==='reset'||t.op==='reset-no'){reset=t.op==='reset';render();focus(reset?'[data-op="reset-no"]':'[data-op="reset"]');}
 if(t.op==='reset-yes'){selected=null;text='';filter='review';reset=false;resetDraft();await loadApplications(true);if(ready){say('मूळ नमुना पुन्हा सुरू झाला.');focus('#queue-heading');}}
});
if(signed)loadApplications();else render();
