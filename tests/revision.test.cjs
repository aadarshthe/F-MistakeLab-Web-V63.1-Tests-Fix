const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
const root=path.resolve(__dirname,'..'),c=vm.createContext({Intl,Date,console});
for(const f of ['44-exam-goal-model.js','20-pnp-calendar.js','21-revision-engine.js','24-master-schedule.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',f),'utf8'),c);
vm.runInContext('this.S=Study35;this.C=PNP35;this.G=ExamGoal;',c);
const {S,C,G}=c;
const clone=x=>JSON.parse(JSON.stringify(x));
test('Batch 3 only: 108 unique original study blocks, 12 CSAT slots, 13 Sunday notes',()=>{
 const p=S.master();assert.equal(p.start,'2026-12-28');assert.equal(p.rows.length,108);
 assert.equal(new Set(p.rows.map(r=>r.id)).size,108);
 assert.equal(C.slots.length,12);assert.equal(Object.keys(C.weekly).length,13);
 assert.equal(p.rows.at(-1).day,'2027-03-27'); assert.equal(C.end,'2027-03-28');
 assert.equal(Object.keys(p.done).length,0);assert.equal(Object.keys(p.retry).length,0);
 assert.deepEqual(clone(p.rows),clone(C.topics.map(t=>({id:t.id,subject:t.subject,title:t.title,day:t.date}))));
 assert.equal(S.preset(false).rows.length,108);assert.equal(S.preset(true).rows.length,108);
});
test('Exact daily subject pairings and D1 through D30 dates; no invented topics or old tests',()=>{
 const p=S.master(),tasks=S.list(p);
 assert.equal(tasks.length,648);assert.equal(tasks.some(t=>t.stage===0||t.stage>=45),false);
 for(const row of p.rows){
  for(const n of [1,3,5,7,15,30]){
   const t=tasks.find(t=>t.key===row.id+'-'+n);
   assert.equal(t.title,row.title);assert.equal(t.date,S.plus(row.day,n-1));
  }
 }
 const view=S.dayPlan(p,'2026-12-28',tasks);
 assert.deepEqual(clone(view.items.filter(t=>t.stage===1).map(t=>t.subject)),['Geography','Economy']);
 assert.equal(S.dayPlan(p,'2026-12-29',tasks).items.filter(t=>t.stage===1).length,2);
 assert.equal(S.dayPlan(p,'2027-03-01',tasks).items.some(t=>t.stage===1),false);
 assert.equal(S.sourceNotes('2027-03-01',p).length,1);
 assert.match(S.sourceNotes('2027-03-01',p)[0],/No day-wise CSAT topic text is provided/);
 assert.match(S.sourceNotes('2027-03-28',p)[0],/no new topic text added/);
 assert.ok(tasks.every(t=>!t.key.startsWith('block-')&&t.date<S.exam));
});
test('Migration resets old checkpoints once and preserves tests, study hours, execution logs and other goals',()=>{
 const legacy={examGoal:{...G.legacy},mocks:[{id:'mock'}],mistakes:[{id:'wrong'}],files:[{id:'pdf'}],tests:[{id:'test'}],attempts:[{id:'attempt'}],hours41:{goal:660,manual:[{date:'2026-12-22',minutes:600}]},plan35:{start:'2026-12-21',rows:[{id:'P1'}],done:{'P1-1':'2026-12-21'},retry:{},blocks:{}},execution36:{logs:[{id:'performance'}],checks:{'analysis-attempt':true,'2026-12-21-Tomorrow planned':true},statuses:{'P1-1':'Partial'}},prep48:{recalls:{'P1-1':{notes:'old'}},track:[{id:'keep'}]},goalWorkspaces62:[{examGoal:{id:'jee',title:'JEE',date:'2027-04-01'},mocks:[],mistakes:[],files:[],plan35:{rows:[{id:'jee'}]}}]};
 const old=clone(legacy);assert.equal(S.installBatch3(legacy),true);
 assert.equal(legacy.plan35.rows.length,108);assert.deepEqual(clone(legacy.plan35.done),{});
 for(const k of ['mocks','mistakes','files','tests','attempts','hours41','goalWorkspaces62'])assert.deepEqual(clone(legacy[k]),old[k]);
 assert.deepEqual(clone(legacy.execution36),{logs:old.execution36.logs,checks:{'analysis-attempt':true},statuses:{}});
 assert.deepEqual(clone(legacy.prep48),{recalls:{},track:old.prep48.track});
 legacy.plan35.done['B3-001-1']='2026-12-28';const updated=clone(legacy);assert.equal(S.installBatch3(legacy),false);assert.deepEqual(clone(legacy),updated);
 const switched=G.switchTo(legacy,{id:'jee',title:'JEE',date:'2027-04-01'});assert.equal(S.installBatch3(switched),false);assert.deepEqual(clone(switched.plan35),old.goalWorkspaces62[0].plan35);
 const active=G.switchTo(old,{id:'jee',title:'JEE',date:'2027-04-01'});assert.equal(S.installBatch3(active),true);assert.equal(active.goalWorkspaces62.find(w=>w.examGoal.id==='upsc').plan35.rows.length,108);
 assert.equal(S.installBatch3({mocks:[],mistakes:[],files:[],tests:[],attempts:[]}),false);
});
test('Date rollover, independent retry, deletion, invalid dates and optional D2',()=>{
 const p=S.master(),row=p.rows[0];
 assert.equal(S.plus('2027-02-28',1),'2027-03-01');
 for(const d of ['2027-02-29','2027-13-01','2027-05-23',''])assert.equal(S.valid(d),false);
 p.retry[row.id+'-3']='2027-01-01';assert.equal(S.list(p).find(t=>t.key===row.id+'-3').date,'2027-01-01');
 assert.equal(S.list(p).find(t=>t.key===row.id+'-5').date,'2027-01-01');
 p.extra=true;assert.equal(S.list(p).length,756);
 p.done[row.id+'-1']='2026-12-28';p.done[p.rows[1].id+'-1']='2026-12-28';
 S.remove(p,row);assert.equal(p.done[row.id+'-1'],undefined);assert.equal(p.rows.length,107);
 assert.equal(Object.keys(p.done).length,1);
 assert.deepEqual(clone(p),JSON.parse(JSON.stringify({plan35:p})).plan35);
});
test('Original manual scheduling and consolidation still work',()=>{
 const p=S.empty('2026-12-21');S.insert(p,{id:'a',subject:'Polity',title:'A'},'2026-12-21');
 assert.equal(S.list(p).find(t=>t.stage===45).date,'2027-02-03');
 assert.equal(S.list(p).find(t=>t.stage===90).date,'2027-03-20');
 assert.throws(()=>S.insert(p,{id:'x',subject:'Polity',title:'B'},'2026-12-21'));
});
