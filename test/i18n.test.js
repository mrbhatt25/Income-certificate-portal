import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transition} from '../src/workflow.js';
import {makeSuggestion} from '../src/suggestions.js';
const seed=()=>JSON.parse(readFileSync(new URL('../data/cases.json',import.meta.url),'utf8'));
import {tr,normalizeLanguage,localizedSuggestion,preserveDraftOnSwitch,searchableCase,localizedHistoryNote,localDigits} from '../public/i18n.js';
test('English and Marathi have the same evidence and priority at every step',()=>{
 for(const c of seed()){
  const before=structuredClone(c), mr=makeSuggestion(c,'mr'), en=makeSuggestion(c,'en');
  assert.equal(mr.high,en.high);
  assert.deepEqual(mr.issues.map(x=>x.kind),en.issues.map(x=>x.kind));
  assert.doesNotMatch(en.title,/\p{Script=Devanagari}/u);
  assert.doesNotMatch(en.draft,/\p{Script=Devanagari}/u);
  assert.deepEqual(c,before);
 }
});
test('switches an unedited draft without changing an authored remark',()=>{
 const raw=seed()[0];const c={...raw,assistance:{mr:makeSuggestion(raw,'mr'),en:makeSuggestion(raw,'en')}};const mr=makeSuggestion(c,'mr').draft,en=makeSuggestion(c,'en').draft;
 assert.equal(preserveDraftOnSwitch(c,mr,'mr','en'),en);
 assert.equal(preserveDraftOnSwitch(c,en,'en','mr'),mr);
 assert.equal(preserveDraftOnSwitch(c,'My own reason','en','mr'),'My own reason');
});
test('search works in either language; dates and stored notes are stable',()=>{
 const c=seed()[0];
 assert.ok(searchableCase(c,'Sai Patil'));assert.ok(searchableCase(c,'सई पाटील'));assert.ok(searchableCase(c,'TH-106'));
 assert.equal(localDigits('en',c.year),'2025–26');
 const returned=transition(c,'return','Please attach the document');
 assert.equal(localizedHistoryNote(returned.history.at(-1),'mr'),'Please attach the document');
 assert.equal(localizedHistoryNote(c.history[0],'en'),'Fictional entry for the demo');
 assert.equal(tr('en','कृती इतिहास'),'Audit history');
 assert.equal(normalizeLanguage('unknown'),'mr');
});
