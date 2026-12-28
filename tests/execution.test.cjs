const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
const c=vm.createContext({Intl,Date});
for(const f of ['20-pnp-calendar.js','21-revision-engine.js','24-master-schedule.js','33-dashboard-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f),'utf8'),c);
vm.runInContext('this.S=Study35;this.M=Master36;this.C=PNP35;this.D=Dashboard47',c);
const {S,M,C,D}=c,p=S.master(),ts=S.list(p);
test('Complete exact Batch 3 master data reaches execution and dashboard',()=>{
 assert.equal(p.rows.length,108);
 for(const r of p.rows){assert.equal(M[r.id].title,r.title);assert.equal(M[r.id].date,r.day);assert.equal(ts.find(t=>t.key===r.id+'-3').date,S.plus(r.day,2));}
 const d={plan35:p};
 for(const date of ['2026-12-28','2026-12-29','2026-12-30','2027-02-24','2027-03-27']){
  const w=D.work(d,date);
  assert.equal(w.fresh.length,p.rows.filter(r=>r.day===date).length);
  assert.equal(JSON.stringify(w.fresh.map(t=>t.title)),JSON.stringify(p.rows.filter(r=>r.day===date).map(r=>r.title)));
 }
 assert.equal(D.testItems('2026-12-28').length,0);
 assert.ok(D.testItems('2027-01-02').some(t=>t.title==='FLT - Syllabus of Test 37 to Test 42'));
 assert.equal(D.testItems('2026-12-22').length,0);
});
