const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/03-exam-and-reports.js'), 'utf8');
const timer = source.slice(source.indexOf('// Whole-test countdown reminders.'), source.indexOf('const originalShow=show;'));
function setup(limit=1800) {
  let now=1000000, notices=[], submitted=0, intervals=0;
  function element(tag) {
    return {tag, children:[], attrs:{}, textContent:'', style:{},
      append(...children){this.children.push(...children);},
      setAttribute(k,v){this.attrs[k]=v;},
      addEventListener(k,fn){this[k]=fn;},
      remove(){notices=notices.filter(n=>n!==this);}};
  }
  const document={hidden:false,createElement:element,
    getElementById:id=>notices.find(n=>n.id===id),
    body:{append(n){notices.push(n);}}};
  const attempt={start:now,limit,times:{},answers:{0:2}};
  const fields=Object.fromEntries(['remaining','timebar','qtime'].map(id=>[id,element('div')]));
  const ctx=vm.createContext({active:attempt,idx:0,entered:now,document,
    Date:{now:()=>now},$:(id)=>fields[id],fmt:s=>String(Math.floor(s)),
    setInterval:()=>intervals++,finishExam:auto=>{assert.equal(auto,true);submitted++;ctx.active=null;}});
  vm.runInContext(timer,ctx);
  return {ctx,document,attempt,fields,
    setLeft(left){now=ctx.active.start+(ctx.active.limit-left)*1000;ctx.updateClock();},
    tick(){ctx.updateClock();},
    notice:()=>notices[0],count:()=>notices.length,submitted:()=>submitted,intervals:()=>intervals};
}
const heading=s=>s.notice().children[0].children[0].textContent;
const dismiss=s=>s.notice().children[1].click();
test('five and one minute messages fire once each; answering and question timer continue',()=>{
  const s=setup();
  s.setLeft(301);assert.equal(s.count(),0);
  s.setLeft(300);assert.match(heading(s),/5 minutes left/);
  assert.equal(s.notice().children[0].attrs.role,'alert');
  const first=s.notice();
  s.setLeft(299);assert.equal(s.notice(),first);
  assert.equal(s.fields.remaining.textContent,'299');
  assert.deepEqual(s.attempt.answers,{0:2});
  dismiss(s);s.setLeft(298);assert.equal(s.count(),0);
  s.setLeft(61);assert.equal(s.count(),0);
  s.setLeft(60);assert.match(heading(s),/1 minute left/);
  assert.match(s.notice().className,/urgent/);
  s.setLeft(59);assert.equal(s.count(),1);
  dismiss(s);s.setLeft(30);assert.equal(s.count(),0);
  assert.equal(s.intervals(),1);
});
test('one minute replaces an undismissed five minute reminder; expiry clears and submits',()=>{
  const s=setup();
  s.setLeft(300);s.setLeft(60);
  assert.equal(s.count(),1);assert.match(heading(s),/1 minute/);
  s.setLeft(0);assert.equal(s.count(),0);assert.equal(s.submitted(),1);
  s.tick();assert.equal(s.submitted(),1);
});
test('resume preserves seen flags and a fresh test can show its own reminders',()=>{
  const s=setup();s.setLeft(300);dismiss(s);
  s.ctx.active=JSON.parse(JSON.stringify(s.attempt));
  s.setLeft(299);assert.equal(s.count(),0);
  s.setLeft(60);assert.match(heading(s),/1 minute/);
  s.ctx.active={start:0,limit:1800,times:{}};
  s.setLeft(300);assert.match(heading(s),/5 minutes/);
});
test('returning from a hidden tab below one minute shows only the urgent reminder',()=>{
  const s=setup();s.document.hidden=true;
  s.setLeft(300);s.setLeft(59);assert.equal(s.count(),0);
  s.document.hidden=false;s.setLeft(40);
  assert.match(heading(s),/Less than 1 minute/);assert.equal(s.count(),1);
  s.setLeft(0);assert.equal(s.submitted(),1);
});
test('short quizzes do not display an inaccurate five-minute alert',()=>{
  const s=setup(180);s.setLeft(179);assert.equal(s.count(),0);
  s.setLeft(60);assert.match(heading(s),/1 minute/);
});
test('manual submission clears the popup on the next existing timer tick',()=>{
  const s=setup();s.setLeft(300);assert.equal(s.count(),1);
  s.ctx.active=null;s.tick();assert.equal(s.count(),0);
});
