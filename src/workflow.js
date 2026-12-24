import { stages, docs, fmtINR, days } from '../public/labels.js';
export function findings(c){
 const out=Object.keys(docs).filter(d=>!c.docs.includes(d)).map(d=>({kind:'missing',title:docs[d]+' उपलब्ध नाही',source:'कागदपत्रांची यादी',detail:'संबंधित कागदपत्राची प्रत मागवा.'}));
 if(c.declared!==c.proof)out.push({kind:'amount',title:'उत्पन्नाच्या रकमेत फरक',source:'अर्ज व उत्पन्नाचा पुरावा',detail:fmtINR(c.declared)+' (अर्ज) · '+fmtINR(c.proof)+' (पुरावा)'});
 if(c.year!==c.proofYear)out.push({kind:'year',title:'आर्थिक वर्ष जुळत नाही',source:'अर्ज व उत्पन्नाचा पुरावा',detail:c.year+' (अर्ज) · '+c.proofYear+' (पुरावा)'});
 return out;
}
export function permitted(c){
 if(c.status==='returned')return ['resubmit'];
 if(c.status!=='review')return [];
 return c.step===2?['approve','return','reject']:['forward','return'];
}
export function transition(c, action, note, at=new Date().toISOString()){
 note=note.trim();
 if(!permitted(c).includes(action))throw Error('या टप्प्यावर ही कृती करता येत नाही.');
 if(note.length<4||note.length>500)throw Error('४ ते ५०० अक्षरांत कारण नोंदवा.');
 if(['forward','approve'].includes(action)&&findings(c).length)throw Error('आधी विसंगती दुरुस्त करा किंवा अर्ज परत पाठवा.');
 const actor=action==='resubmit'?'अर्ज नोंदणी (नमुना)':stages[c.step];
 const next={...c,history:[...c.history,{action,actor,at,note}]};
 if(action==='forward')next.step++;
 if(action==='return')next.status='returned';
 if(action==='resubmit'){next.status='review';next.step=0;next.docs=Object.keys(docs);next.proof=next.declared;next.proofYear=next.year;}
 if(action==='approve')next.status='approved';
 if(action==='reject')next.status='rejected';
 return next;
}
