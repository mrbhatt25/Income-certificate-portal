export const stages=['तहसील लिपिक','अव्वल कारकून','नायब तहसीलदार'];
export const docs={identity:'ओळख पुरावा',address:'रहिवास पुरावा',income:'उत्पन्नाचा पुरावा',declaration:'स्वघोषणापत्र'};
export const labels={review:'पडताळणी सुरू',returned:'दुरुस्तीसाठी परत',approved:'मंजूर',rejected:'नामंजूर'};
export const actions={received:'अर्ज प्राप्त',forward:'पुढील टप्प्यावर पाठवला',return:'दुरुस्तीसाठी परत पाठवला',resubmit:'दुरुस्ती मिळाली',approve:'मंजूर केला',reject:'नामंजूर केला'};
export const open=c=>c.status==='review'||c.status==='returned';
export const fmtINR=n=>new Intl.NumberFormat('mr-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
export const demoDate='2026-12-19';
export function days(c){return Math.max(0,Math.floor((Date.parse(demoDate)-Date.parse(c.date))/86400000));}
