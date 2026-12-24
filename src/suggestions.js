import { stages, docs } from '../public/labels.js';
import { tr, localDigits, money } from '../public/i18n.js';
import { suggest } from './assist.js';
export function makeSuggestion(c,lang){
 const a=suggest(c);
 if(lang!=='en')return a;
 const issues=a.issues.map(x=>{
  const missingKey=Object.keys(docs).find(k=>x.title===docs[k]+' उपलब्ध नाही');
  return {...x, title:missingKey?tr(lang,docs[missingKey])+' is missing':tr(lang,x.title),
   source:tr(lang,x.source),
   detail:x.kind==='amount'?money(lang,c.declared)+' (declared) · '+money(lang,c.proof)+' (proof)':x.kind==='year'?localDigits(lang,c.year)+' (declared) · '+localDigits(lang,c.proofYear)+' (proof)':tr(lang,x.detail)
  };
 });
 const clean=[
  'All sample documents are attached. Verify the original evidence before forwarding.',
  'The amount and financial year match. Verify the original records before forwarding for final review.',
  'Documents are complete. Declared annual income is '+money(lang,c.declared)+'. The officer must make the final decision.'
 ];
 return {...a,title:tr(lang,a.title),description:tr(lang,a.description),issues,
 draft:c.id+' · '+tr(lang,stages[c.step])+' — '+(issues.length?issues.map(x=>x.title).join('; ')+'. Please attach the correct evidence and resubmit the application.':clean[c.step])};
}
