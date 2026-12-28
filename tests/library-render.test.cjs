/* Execute the production renderer plus the entire downstream strategy module.
 * No cloud credentials, live writes, or fake replacement of the failing wrapper. */
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f),'utf8');
function fixture(){
 const nodes=new Map();
 const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'',querySelectorAll:()=>[],classList:{contains:name=>id==='cloudGate'&&name==='cloud-hidden'},append(){}});return nodes.get(id)};
 const c=vm.createContext({console,Date,Intl,window:{__mlLocalReady:true},document:{getElementById:node,createElement:()=>({}),querySelector:s=>s==='dialog[open]'?null:{append(){}}}});
 const source=read('03-exam-and-reports.js');
 vm.runInContext(`const $=id=>document.getElementById(id),esc=v=>String(v??'');
 const standardMarks=()=>2,standardDeduction=()=>.66,standardPenalty=()=>.33;
 let data={mocks:[],mistakes:[],files:[],tests:[],attempts:[]},active=null,pending=null,tab='dashboard';
 const tabs={smart:'Smart practice'},navIcons={};
 function tickTime(){}function go(){}function drawQuestion(){}function viewAttempt(){}function importPair(){}function saveImport(){}function review(){}
 function render(){if(tab==='exam')drawExam()}function show(route){tab=route;render()}
 function initExam(){data.tests??=[];data.attempts??=[]}`+source.slice(source.indexOf('var ml30State='),source.indexOf('function topicGuess(')),c,{filename:'03-exam-and-reports.js'});
 vm.runInContext(read('18-strategy-lab.js'),c,{filename:'18-strategy-lab.js'});
 const run=s=>vm.runInContext(s,c);
 return {run,node,load:f=>vm.runInContext(read(f),c,{filename:f})};
}
function populate(run){
 run(`data.tests=[{id:'p',name:'Polity Daily 1',paper:'GS I',kind:'Daily',qs:[{subject:'Polity'}]},{id:'e',name:'Economy Weekly 2',paper:'GS I',kind:'Weekly',qs:[{subject:'Economy'}]}];data.attempts=[{id:'old',test:'p',name:'Polity Daily 1'},{id:'latest',test:'p',name:'Polity Daily 1'}]`);
}
test('real library plus Strategy Lab wrapper renders populated synced library and preserves records',()=>{
 const {run,node}=fixture();populate(run);const before=run('JSON.stringify(data)');
 // This is the production drawExam path that previously threw reading attempts.
 run("show('exam')");
 const html=node('exam').innerHTML;
 assert.match(html,/2 of 2 tests/);assert.match(html,/Polity Daily 1/);assert.match(html,/Economy Weekly 2/);
 assert.match(html,/2 completed attempts/);assert.match(html,/data-id="latest"/);assert.match(html,/Not attempted/);
 for(const label of ['Start test','Review latest','Delete test','4-round strategy','Exam simulation','Rename'])assert.ok(html.includes(label),label);
 assert.equal(run('JSON.stringify(data)'),before);
});
test('re-enter Tests after changing the active workspace and receiving synchronized attempts',()=>{
 const {run,node}=fixture();populate(run);run("show('exam');show('dashboard')");
 run("data={mocks:[],mistakes:[],files:[],tests:[{id:'jee',name:'Physics test',qs:[]}],attempts:[]};show('exam')");
 assert.match(node('exam').innerHTML,/Physics test/);assert.doesNotMatch(node('exam').innerHTML,/Polity Daily 1/);
 run("data.attempts.push({id:'new',test:'jee',name:'Physics test'});render()");
 assert.match(node('exam').innerHTML,/1 completed attempt/);assert.match(node('exam').innerHTML,/data-id="new"/);
});
test('filtering after strategy wrapper loads keeps settings, controls, and correct attempt counts',()=>{
 const {run,node}=fixture();populate(run);run("show('exam');ml30State.subject='Polity';ml30Update()");
 assert.match(node('ml30Groups').innerHTML,/Polity Daily 1/);assert.doesNotMatch(node('ml30Groups').innerHTML,/Economy Weekly 2/);
 assert.match(node('ml30Groups').innerHTML,/2 completed attempts/);assert.match(node('ml30Results').textContent,/1 of 2 tests/);
 run("ml30State.subject='All';ml30State.kind='Weekly';ml30Update()");
 assert.match(node('ml30Groups').innerHTML,/Economy Weekly 2/);assert.match(node('ml30Groups').innerHTML,/Not attempted/);
});
test('direct card call without index is backward-compatible, including missing legacy attempts',()=>{
 const {run}=fixture();populate(run);
 assert.match(run('ml30Card(data.tests[0])'),/2 completed attempts/);
 run('delete data.attempts');
 assert.match(run('ml30Card(data.tests[0])'),/Not attempted/);
 assert.match(run('ml30Library()'),/2 of 2 tests/);
});
test('empty workspace remains a proper library view and not an exception',()=>{
 const {run,node}=fixture();run("show('exam')");
 assert.match(node('exam').innerHTML,/No tests imported yet/);
 assert.match(node('exam').innerHTML,/0 of 0 tests/);
});

test('large populated library renders through decorated cards with correct counts',()=>{
 const {run}=fixture();
 run(`data.tests=Array.from({length:500},(_,i)=>({id:'t'+i,name:'Test '+i,kind:i%2?'Daily':'Weekly',qs:Array.from({length:100},()=>({subject:i%2?'History':'Polity'}))}));data.attempts=Array.from({length:1000},(_,i)=>({test:'t'+(i%500),id:'a'+i}));`);
 const html=run('ml30Library()');
 assert.match(html,/500 of 500 tests/);assert.equal((html.match(/2 completed attempts/g)||[]).length,500);assert.equal((html.match(/Start test/g)||[]).length,500);assert.equal((html.match(/4-round strategy/g)||[]).length,500);
});
