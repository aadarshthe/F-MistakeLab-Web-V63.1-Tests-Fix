const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
const root=path.resolve(__dirname,'..');
function setup(modal){
  const nodes={}; let allowed=false, message='', writes=0;
  function element(id=''){
    return {id,innerHTML:'',className:'',dataset:{},open:false,inert:false,handlers:{},
      addEventListener(n,f){this.handlers[n]=f}, append(el){nodes[el.id]=el},
      querySelector(){return null},querySelectorAll(){return []},
      showModal(){this.open=true},close(){this.open=false},scrollIntoView(){}}
  }
  const main=element('main'),body=element('body');
  const c=vm.createContext({Intl,Date,console,structuredClone,window:{...(modal?{mlConfirm:modal}:{})},setInterval:()=>0,
    document:{createElement:()=>element(),body,querySelector:()=>main,addEventListener:()=>{}},
    confirm:m=>{message=m;return allowed},nodes,write:()=>{writes++}});
  for(const f of ['44-exam-goal-model.js','20-pnp-calendar.js','21-revision-engine.js','24-master-schedule.js'])
    vm.runInContext(fs.readFileSync(path.join(root,'js',f),'utf8'),c);
  vm.runInContext(`
    const tabs={revision:'Revision'},navIcons={};
    const $=id=>nodes[id],esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
    let tab='spaced',data={examGoal:{...ExamGoal.legacy},plan35:Study35.master(),batch3Schedule2027:true,tests:[{id:'keep'}],attempts:[{id:'keep-attempt'}]};
    function currentExamGoal(){return ExamGoal.get(data)} function isUpscGoal(){return true;}
    function show(t){tab=t;render()} function render(){} async function save(){write();render()}
    data.plan35.done['B3-001-2']='2026-12-29';
    data.plan35.retry['B3-001-3']='2026-12-31';
    data.plan35.done['B3-002-1']='2026-12-28';
  `,c);
  vm.runInContext("Study35.now=()=> '2026-12-31'",c);
  vm.runInContext(fs.readFileSync(path.join(root,'js','23-spaced-revision.js'),'utf8'),c);
  vm.runInContext('render()',c);
  const spaced=nodes.spaced;
  const click=(act,key)=>spaced.handlers.click({target:{closest:()=>({dataset:{act,key}})}});
  const value=expr=>JSON.parse(vm.runInContext('JSON.stringify('+expr+')',c));
  return {spaced,click,value,allow:()=>allowed=true, get message(){return message},get writes(){return writes}};
}
test('daily cards show Delete below Revision activity, cancel is non-destructive, confirm removes only the topic series',async()=>{
 const x=setup();
 await x.click('date','2026-12-28');
 assert.match(x.spaced.innerHTML,/class="sr-checkpoint-actions"><button[^>]*>Revision activity<\/button><button[^>]*data-act="delete" data-key="B3-001">Delete<\/button>/);
 await x.click('delete','B3-001');
 assert.match(x.message,/ALL of its scheduled revision checkpoints/);
 assert.equal(x.value('data.plan35.rows.length'),108);
 assert.equal(x.writes,0);
 x.allow(); await x.click('delete','B3-001');
 assert.equal(x.writes,1);
 assert.equal(x.value('data.plan35.rows.length'),107);
 assert.equal(x.value("Study35.list(data.plan35).some(t=>t.id==='B3-001')"),false);
 assert.equal(x.value("Object.keys(data.plan35.done).some(k=>k.startsWith('B3-001-'))"),false);
 assert.equal(x.value("Object.keys(data.plan35.retry).some(k=>k.startsWith('B3-001-'))"),false);
 assert.equal(x.value("data.plan35.done['B3-002-1']"),'2026-12-28');
 assert.deepEqual(x.value('data.tests'),[{id:'keep'}]);
 assert.deepEqual(x.value('data.attempts'),[{id:'keep-attempt'}]);
 assert.equal(x.value('Study35.installBatch3(data)'),false);
 assert.doesNotMatch(x.spaced.innerHTML,/data-act="delete" data-key="B3-001"/);
 await x.click('delete','B3-001');assert.equal(x.writes,1); // stale click is safe
});
test('backlog and Tracker reuse the same confirmed topic deletion',async()=>{
 const x=setup();
 await x.click('tab','late');
 assert.match(x.spaced.innerHTML,/data-act="delete" data-key="B3-001"/);
 await x.click('tab','matrix');
 assert.match(x.spaced.innerHTML,/data-act="delete" data-key="B3-001"/);
 x.allow();await x.click('delete','B3-001');
 assert.equal(x.value('data.plan35.rows.length'),107);
});

test('custom Delete topic dialog passes the full title and does not delete until confirmed',async()=>{
 let approved=false,options;
 const x=setup(async value=>{options=value;return approved});
 const title=x.value("data.plan35.rows.find(r=>r.id==='B3-001').title");
 await x.click('delete','B3-001');assert.equal(x.writes,0);assert.equal(options.topicPreview,title);assert.equal(options.danger,true);assert.equal(options.accept,'Delete topic');
 approved=true;await x.click('delete','B3-001');assert.equal(x.writes,1);assert.equal(x.value("data.plan35.rows.some(r=>r.id==='B3-001')"),false);
});
