import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findings, transition, permitted } from '../src/workflow.js';
const seed=()=>JSON.parse(readFileSync(new URL('../data/cases.json',import.meta.url),'utf8'));
import { triage, suggest, queue } from '../src/assist.js';
const get=id=>seed().find(c=>c.id===id);
test('complete case moves through all three stages; only final reviewer can approve',()=>{
 const original=get('TH-112');
 assert.throws(()=>transition(original,'approve','तपासले'));
 let c=transition(original,'forward','पुरावे तपासले'); assert.equal(c.step,1);
 c=transition(c,'forward','रक्कम जुळली'); assert.equal(c.step,2);
 c=transition(c,'approve','अर्ज पूर्ण आहे');assert.equal(c.status,'approved');
 assert.deepEqual(c.history.map(h=>h.actor),['अर्ज नोंदणी','तहसील लिपिक','अव्वल कारकून','नायब तहसीलदार']);
 assert.deepEqual(permitted(c),[]);assert.equal(original.step,0);
});
test('missing declaration blocks forward; a human return and demo resubmission are logged',()=>{
 const c=get('TH-106');assert.equal(findings(c)[0].kind,'missing');
 assert.throws(()=>transition(c,'forward','विनाकारण पुढे'));
 const returned=transition(c,'return','स्वघोषणापत्र जोडा');
 assert.equal(returned.status,'returned');
 const fresh=transition(returned,'resubmit','दुरुस्त कागदपत्र जोडले');
 assert.equal(fresh.step,0);assert.equal(fresh.status,'review');assert.deepEqual(findings(fresh),[]);assert.equal(fresh.history.length,3);
});
test('conflicting year and amount surface source evidence and rank ahead of clean cases',()=>{
 const c=get('TH-108'), clean=get('TH-115');
 assert.deepEqual(suggest(c).issues.map(x=>x.kind),['amount','year']);
 assert.ok(triage(c)>triage(clean));assert.ok(queue([clean,c])[0]===c);
 const corrected=transition(transition(c,'return','दुरुस्ती आवश्यक'),'resubmit','अद्ययावत पुरावा');
 assert.equal(corrected.proofYear,corrected.year);assert.equal(corrected.proof,corrected.declared);
});
test('final rejection requires an explicit reason and closes the case',()=>{
 const c=get('TH-110');assert.throws(()=>transition(c,'reject','  '));
 const result=transition(c,'reject','पडताळणीनंतर अर्ज नामंजूर');assert.equal(result.status,'rejected');
 assert.equal(result.history.at(-1).action,'reject');assert.deepEqual(permitted(result),[]);
});
test('assistant does not mutate the case, and every stage has distinct guidance',()=>{
 const c=get('TH-112'), before=structuredClone(c);
 const titles=[0,1,2].map(step=>suggest({...c,step}).title);
 assert.equal(new Set(titles).size,3);suggest(c);assert.deepEqual(c,before);
});
