const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),test=require('node:test');
const root=path.resolve(__dirname,'..');
const sample='Microeconomics: Basics of Economics, scarcity, choice, marginal utility, basic economic problem, factors of production, PPC, Law of demand and its determinants, types of goods, elasticities, law of supply, determinants, supply & demand diagram, government interventions, types of markets Consumer Theory: Utility (cardinal and ordinal), Budget set and budget line, Indifference curves, Optimal choice of the consumer Demand: Demand curve, Normal and inferior goods, Substitutes and complements, Shifts vs movements along the curve, Market demand. Price elasticity of demand and its determinants, Elasticity and total expenditure, Income and cross elasticity Supply and Equilibrium: Firm and market supply, Price elasticity of supply, Equilibrium, excess demand and excess supply, Price ceiling and price floor Production and Costs: Production function, Short run and long run, Total, average and marginal product, Law of diminishing marginal product, Returns to scale, Short run and long run costs Market Structures: Perfect competition (profit maximisation, shut down point, break-even), Monopoly, Monopolistic competition, Oligopoly';
function setup(){
 const nodes={}, values={subject:'Economy',mode:'single',topics:'',date:'2026-12-31',spacing:'same'};
 let writes=0,id=0;
 function el(){return {id:'',textContent:'',innerHTML:'',handlers:{},append(n){if(n.id)nodes[n.id]=n},prepend(n){if(n.id)nodes[n.id]=n},setAttribute(){},close(){this.open=false},showModal(){this.open=true},querySelector(){return null},addEventListener(n,h){this.handlers[n]=h}}}
 const form=el(), spacing={disabled:false}, preview=el(), error=el(), close=el();
 form.querySelector=()=>spacing;
 const body=el(), dialog=el(); dialog.querySelector=s=>({'form':form,'#custom-preview':preview,'#custom-error':error,'#custom-close':close}[s]);
 nodes.spaced=el();nodes.dashboard=el();
 const c=vm.createContext({Intl,Date,console,structuredClone,document:{body,createElement:t=>t==='dialog'?dialog:el()},MutationObserver:class{observe(){}},FormData:class{get(k){return values[k]??null}has(k){return k in values}},nodes,write:()=>writes++,newId:()=>String(++id)});
 for(const f of ['44-exam-goal-model.js','20-pnp-calendar.js','21-revision-engine.js','24-master-schedule.js'])vm.runInContext(fs.readFileSync(path.join(root,'js',f),'utf8'),c);
 vm.runInContext(`const $=id=>nodes[id],esc=s=>String(s??'');let data={plan35:Study35.empty('2026-12-31')}; function render(){} function show(){} async function save(){write()} function uid(){return newId()} function isUpscGoal(){return true;} Study35.now=()=> '2026-12-31';`,c);
 vm.runInContext(fs.readFileSync(path.join(root,'js','26-custom-topics.js'),'utf8'),c);
 const open=()=>nodes['custom-spaced'].onclick();
 const submit=()=>form.onsubmit({preventDefault(){}});
 const get=expr=>JSON.parse(vm.runInContext('JSON.stringify('+expr+')',c));
 return {open,values,submit,get,preview,error,spacing,form,dialog,get writes(){return writes}};
}
test('single-topic default preserves the entire pasted chapter with clipboard wrapping, one six-stage series',async()=>{
 const x=setup();x.open();assert.match(x.dialog.innerHTML,/value="single" selected/);
 const lines=sample.match(/.{1,80}(?:\s|$)/g).map(s=>s.trim()).join('\n');
 x.values.topics=lines.replace(/\n/g,'\r\n');x.values.spacing='daily';
 x.form.handlers.input();assert.match(x.preview.textContent,/^1 topic\(s\)/);assert.equal(x.spacing.disabled,true);
 await x.submit();assert.equal(x.writes,1);
 const rows=x.get('data.plan35.rows');assert.equal(rows.length,1);assert.equal(rows[0].title,lines);assert.equal(rows[0].day,'2026-12-31');
 assert.deepEqual(x.get('Study35.list(data.plan35).filter(t=>t.id===data.plan35.rows[0].id).map(t=>t.stage)'),[1,3,5,7,15,30]);
});
test('explicit multiple mode respects one topic per line, not commas, and removes duplicate lines',async()=>{
 const x=setup();x.open();Object.assign(x.values,{mode:'multiple',topics:'Demand, supply\nSupply, equilibrium\n demand,  supply ',spacing:'daily'});
 x.form.handlers.change();assert.equal(x.spacing.disabled,false);assert.match(x.preview.textContent,/^2 topic\(s\)/);await x.submit();
 assert.deepEqual(x.get('data.plan35.rows.map(r=>[r.title,r.day])'),[['Demand, supply','2026-12-31'],['Supply, equilibrium','2027-01-01']]);
});
test('oversized input and duplicate topics fail without persisting truncated or duplicate rows',async()=>{
 const x=setup();x.open();x.values.topics='a'.repeat(12001);x.form.handlers.input();assert.match(x.preview.textContent,/12,000/);await x.submit();assert.equal(x.writes,0);assert.match(x.error.textContent,/12,000/);
 x.values.topics=sample;await x.submit();assert.equal(x.writes,1);x.open();await x.submit();assert.equal(x.writes,1);assert.match(x.error.textContent,/already exists/);assert.equal(x.get('data.plan35.rows[0].title'),sample);
});
