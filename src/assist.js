import { days, stages, fmtINR } from '../public/labels.js';
import { findings } from './workflow.js';
// Bernoulli Naive Bayes, trained on explicitly synthetic examples only.
// Outputs are triage signals, never approval probabilities.
const training=[
 [1,0,0,0,1],[1,1,0,0,1],[0,1,0,0,1],[0,1,1,0,1],[0,0,1,0,1],
 [0,0,0,1,1],[1,0,0,1,1],[0,1,0,1,1],[0,0,1,1,1],[1,1,1,1,1],
 [0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],
 [0,0,0,0,0],[0,0,0,1,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]
];
export function triage(c){
 const f=findings(c);
 const vector=['missing','amount','year'].map(k=>Number(f.some(i=>i.kind===k))).concat(Number(days(c)>=10));
 const scores=[0,1].map(label=>{
  const rows=training.filter(r=>r[4]===label);
  return Math.log(rows.length/training.length)+vector.reduce((score,v,i)=>{
   const p=(rows.reduce((sum,r)=>sum+r[i],0)+1)/(rows.length+2);
   return score+Math.log(v?p:1-p);
  },0);
 });
 return 1/(1+Math.exp(scores[0]-scores[1]));
}
export function queue(cases){return [...cases].sort((a,b)=>((a.status==='review'?0:a.status==='returned'?1:2)-(b.status==='review'?0:b.status==='returned'?1:2))||triage(b)-triage(a)||a.date.localeCompare(b.date));}
export function suggest(c){
 const issues=findings(c), prefix=c.id+' · '+stages[c.step];
 const messages=[
  ['कागदपत्रांची प्राथमिक तपासणी','जोडलेल्या कागदपत्रांची यादी तपासा.','सर्व नमुना कागदपत्रे जोडलेली आहेत. मूळ पुरावे पाहून पुढे पाठवा.'],
  ['रक्कम व वर्षाची तुलना','अर्जातील आणि पुराव्यातील माहितीची तुलना करा.','रक्कम आणि आर्थिक वर्ष जुळतात. मूळ नोंदी तपासून अंतिम पडताळणीस पाठवा.'],
  ['अंतिम पाहणीसाठी सारांश','कागदपत्रे, उत्पन्न आणि मागील नोंदी एकत्र पहा.','कागदपत्रे पूर्ण आहेत. नमूद वार्षिक उत्पन्न '+fmtINR(c.declared)+' आहे; अंतिम निर्णय अधिकाऱ्याने घ्यावा.']
 ];
 const [title, description, clean]=messages[c.step];
 return {title,description,issues,high:triage(c)>=0.55,draft:issues.length?prefix+' — '+issues.map(x=>x.title).join('; ')+'. कृपया योग्य पुरावा जोडून अर्ज पुन्हा सादर करा.':prefix+' — '+clean};
}
