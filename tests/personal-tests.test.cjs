const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const model = require('../js/49-personal-test-model.js');

const schedule = {id:'s1',testId:'test1',startAt:1000,endAt:2000,practiceAt:5000,duration:60,marks:2,deduction:0.66};
test('personal schedule boundaries and official attempt count',()=>{
  assert.equal(model.state(schedule,999),'LOCKED');
  assert.equal(model.state(schedule,1000),'LIVE');
  assert.equal(model.access(schedule,1999).mode,'official');
  assert.equal(model.access({...schedule,officialAttemptId:'a'},1999).allowed,false);
  assert.equal(model.state(schedule,2000),'RELEASE_PENDING');
  assert.equal(model.access(schedule,4999).allowed,false);
  assert.equal(model.state(schedule,5000),'PRACTICE_OPEN');
  assert.equal(model.access({...schedule,officialAttemptId:'a'},5000).mode,'practice');
});
test('schedule validation rejects invalid dates, scoring and release',()=>{
  assert.match(model.validate({...schedule,endAt:1000}),/closing/);
  assert.match(model.validate({...schedule,practiceAt:1999}),/Practice/);
  assert.match(model.validate({...schedule,startAt:NaN}),/valid/);
  assert.match(model.validate({...schedule,duration:0}),/Duration/);
  assert.match(model.validate({...schedule,deduction:3}),/marking/);
});
test('India time input does not depend on device timezone',()=>{
  const n=model.fromKolkata('2027-01-05T10:00');
  assert.equal(new Date(n).toISOString(),'2027-01-05T04:30:00.000Z');
  assert.equal(model.toKolkata(n),'2027-01-05T10:00');
  assert.ok(Number.isNaN(model.fromKolkata('2027-02-30T10:00')));
});
function harness(status) {
  const now=Date.now();
  const s={...schedule,startAt:now-10000,endAt:now+100000,practiceAt:now+200000};
  if(status==='LOCKED'){s.startAt=now+10000;s.endAt=now+20000;s.practiceAt=now+30000;}
  if(status==='PRACTICE_OPEN'){s.startAt=now-30000;s.endAt=now-20000;s.practiceAt=now-10000;}
  const nodes={};
  for(const k of ['duration-test1','marks-test1','penalty-test1'])nodes[k]={value:''};
  const root={addEventListener(){},querySelectorAll(){return []}};
  const ctx={MLPersonalTestModel:model,document:{createElement(){return root},querySelector(){return {append(){}}}},tabs:{},navIcons:{},
    data:{tests:[{id:'test1',name:'Test',qs:[{}]}],attempts:[],personalProtectedTests:[s]},active:null,tab:'exam',
    render(){},startExam(id){ctx.active={id:'attempt1',test:id,start:Date.now(),limit:3600}},bank(){return [{uid:'test1:1'},{uid:'test2:1'}]},
    ml30Card(){return '<div class="ml30-test-info">';},ml30Subject(){return 'Other'},$:(id)=>nodes[id],alert(msg){ctx.lastAlert=msg},
    persistLive(){},updateClock(){},save(){return Promise.resolve()},setInterval(){},Date,Number,Intl,Promise,console};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/50-personal-test-ui.js'),'utf8'),ctx);
  return {ctx,s,nodes};
}
test('scheduled starts are blocked before opening and smart practice excludes that test',()=>{
  const {ctx}=harness('LOCKED');ctx.startExam('test1');
  assert.equal(ctx.active,null);assert.match(ctx.lastAlert,/does not allow/);
  assert.deepEqual(Array.from(ctx.bank(),q=>q.uid),['test2:1']);
});
test('official attempt is tagged, receives full duration, and cannot start twice',()=>{
  const {ctx,s,nodes}=harness('LIVE');ctx.startExam('test1');
  assert.equal(ctx.active.personalMode,'official');assert.equal(ctx.active.personalScheduleId,'s1');
  assert.equal(ctx.active.limit,3600);assert.equal(s.officialAttemptId,'attempt1');
  assert.equal(nodes['duration-test1'].value,60);
  ctx.active=null;ctx.startExam('test1');assert.equal(ctx.active,null);assert.match(ctx.lastAlert,/already/);
});
test('practice opens after release and permits repeated attempts',()=>{
  const {ctx}=harness('PRACTICE_OPEN');ctx.startExam('test1');
  assert.equal(ctx.active.personalMode,'practice');assert.equal(ctx.active.limit,3600);
  ctx.active=null;ctx.startExam('test1');assert.equal(ctx.active.personalMode,'practice');
  assert.deepEqual(Array.from(ctx.bank(),q=>q.uid),['test1:1','test2:1']);
});

test('entry closes ten minutes after scheduled start',()=>{const s={...schedule,startAt:1000,endAt:2000000,practiceAt:3000000};assert.equal(model.access(s,600999).allowed,true);assert.equal(model.access(s,601000).allowed,false);});
