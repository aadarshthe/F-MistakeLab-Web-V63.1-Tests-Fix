const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
const root=path.resolve(__dirname,'..');
function setup(){
 const nodes={};let writes=0,fail=false;
 function el(id=''){
  return {id,innerHTML:'',className:'',dataset:{},open:false,inert:false,handlers:{},attributes:{},value:'',textContent:'',
   addEventListener(n,f){this.handlers[n]=f},append(n){nodes[n.id]=n},querySelector(){return null},querySelectorAll(){return []},
   setAttribute(k,v){this.attributes[k]=v},removeAttribute(k){delete this.attributes[k]},
   showModal(){this.open=true},close(){this.open=false},scrollIntoView(){},focus(){this.focused=true}};
 }
 const main=el('main'),body=el('body');
 const c=vm.createContext({Intl,Date,console,structuredClone,window:{},setInterval:()=>0,document:{createElement:()=>el(),body,querySelector:()=>main,addEventListener:()=>{}},nodes,write:()=>{writes++;if(fail)throw Error('Storage unavailable')}});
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
 Study35.now=()=> '2026-12-31';
 `,c);
 vm.runInContext(fs.readFileSync(path.join(root,'js','23-spaced-revision.js'),'utf8'),c);
 vm.runInContext('render()',c);
 for(const id of ['sr-edit-title','sr-edit-error','sr-edit-save','sr-edit-form'])nodes[id]=el(id);
 const dialog=nodes['sr-modal'],field=nodes['sr-edit-title'],error=nodes['sr-edit-error'];
 const click=(act,key='B3-001')=>nodes.spaced.handlers.click({target:{closest:()=>({dataset:{act,key}})}});
 const value=expr=>JSON.parse(vm.runInContext('JSON.stringify('+expr+')',c));
 return {click,value,dialog,field,error,spaced:nodes.spaced,run:code=>vm.runInContext(code,c),submit:()=>nodes['sr-edit-form'].onsubmit({preventDefault(){}}),cancel:()=>dialog.onclick({target:{closest:()=>({})}}),fail:()=>{fail=true},get writes(){return writes}};
}
test('day and backlog cards place Edit below Study; tracker also exposes Edit',async()=>{
 const x=setup();await x.click('date','2026-12-28');
 assert.match(x.spaced.innerHTML,/class="sr-study-actions"><button[^>]*data-act="study" data-key="B3-001">Study<\/button><button[^>]*data-act="edit" data-key="B3-001">Edit<\/button>/);
 await x.click('tab','late');assert.match(x.spaced.innerHTML,/class="sr-study-actions"><button[^>]*>Study<\/button><button[^>]*data-act="edit"/);
 await x.click('tab','matrix');assert.match(x.spaced.innerHTML,/data-act="edit" data-key="B3-001"/);
});
test('editor preloads full text, preserves date, ID, subject, checks, retries and unrelated data',async()=>{
 const x=setup(), before=x.value('data'), dates=x.value('Study35.list(data.plan35).filter(t=>t.id==="B3-001").map(t=>[t.key,t.date,t.original])');
 await x.click('edit');assert.equal(x.dialog.open,true);assert.equal(x.field.value,before.plan35.rows[0].title);assert.match(x.dialog.innerHTML,/Save changes/);
 const edited='Microeconomics:\n'+('Demand, supply, consumer theory.\n'.repeat(90))+'<literal> & equilibrium';
 x.field.value=edited;await x.submit();assert.equal(x.dialog.open,false);assert.equal(x.writes,1);
 before.plan35.rows[0].title=edited;assert.deepEqual(x.value('data'),before);
 assert.deepEqual(x.value('Study35.list(data.plan35).filter(t=>t.id==="B3-001").map(t=>[t.key,t.date,t.original])'),dates);
 assert.equal(x.value('Study35.list(data.plan35).filter(t=>t.id==="B3-001").every(t=>t.title===data.plan35.rows[0].title)'),true);
});
test('cancel, blank, too long and unchanged submissions do not write anything',async()=>{
 const x=setup(), before=x.value('data');await x.click('edit');x.field.value='Unsaved';x.cancel();assert.equal(x.dialog.open,false);assert.deepEqual(x.value('data'),before);
 await x.click('edit');x.field.value='   ';await x.submit();assert.match(x.error.textContent,/Enter the topic text/);assert.equal(x.dialog.open,true);
 x.field.value='X'.repeat(12001);await x.submit();assert.match(x.error.textContent,/12,000/);
 x.field.value=before.plan35.rows[0].title;await x.submit();assert.equal(x.dialog.open,false);assert.equal(x.writes,0);assert.deepEqual(x.value('data'),before);
});
test('the editor refuses a stale title and does not overwrite more recent data',async()=>{
 const x=setup();await x.click('edit');x.run('data.plan35.rows[0].title="Newer title"');x.field.value='Stale edit';await x.submit();assert.match(x.error.textContent,/changed/);assert.equal(x.value('data.plan35.rows[0].title'),'Newer title');assert.equal(x.writes,0);
});
test('failed persistence restores original data and leaves edit dialog available',async()=>{
 const x=setup(),before=x.value('data');await x.click('edit');x.field.value='New title';x.fail();await x.submit();assert.equal(x.dialog.open,true);assert.match(x.error.textContent,/Could not save/);assert.deepEqual(x.value('data'),before);
});
