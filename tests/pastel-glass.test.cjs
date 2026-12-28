const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'), theme=read('css/serenity.css'), glass=read('css/pastel-glass.css');
const source=read('js/48-pastel-glass.js');
const url='https://github.com/aadarshthe/-F---MistakeLab-Android-V63.1-Tests-Fix/actions/runs/52364062707/artifacts/18077584176';
test('the six exact reference colors replace the forest palette',()=>{
  for(const color of ['#111111','#F7F3EF','#FFE59A','#EFB5C1','#B7E1D1','#A9D3EF']) assert(theme.includes(color),color);
  for(const old of ['#1F3D2E','#6B7F4E','#A2B5A0','#DCC8A3']) assert(!theme.includes(old),old);
  assert(theme.includes('html[data-ml-theme=light] body:not(.dark)'));
  assert(theme.includes('background:var(--pastel-blue)!important'));
});
test('original cloud control IDs are retained with individual glass tones and icon masks',()=>{
  for(const [id,tone] of [['cloudAccount','yellow'],['cloudLogin','white'],['cloudSync','mint'],['cloudReload','pink'],['ml-sync-check','blue'],['exam-goal-settings','white']]){
    assert(glass.includes('#'+id+' {--liquid-tone:var(--pastel-'+tone+')'),id);
    assert(glass.includes('#'+id+'{--glass-icon:url('),id);
  }
  for(const id of ['cloudAccount','cloudLogin','cloudSync','cloudReload','cloudSignout','cloudStatus']) assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
});
test('weekly days and quiz semantic colors remain distinct and accessible',()=>{
  assert(theme.includes('.hours-week,.m-week)>button:is(.current,.now)'));
  assert(theme.includes('.hours-week,.m-week)>button.hit:not(.current,.now)'));
  assert(theme.includes('button.choice.selected:not(.good,.bad)'));
  assert(theme.includes('button.choice.good'));
  assert(theme.includes('button.choice.bad'));
  assert(read('css/quiz-selection.css').includes('button.choice.selected:not(.good,.bad)::after'));
  assert(read('js/29-daily-hours.js').includes('data-d47="date"'));
});
test('Android link uses exact artifact URL with secure external navigation and accessible icon',()=>{
  assert(html.includes('href="'+url+'" target="_blank" rel="noopener noreferrer"'));
  assert(html.includes('class="android-bot"'));
  assert(html.includes('aria-label="Download MistakeLab for Android via GitHub (opens in a new tab)"'));
  assert.equal((html.match(/id="ml-android-template"/g)||[]).length,1);
  assert(html.includes('class="android-promo"'));
  assert(!html.includes('download="'+url+'"'));
});
function harness({light=true,reduced=false,mobile=true}={}){
  const placed=[],listeners={},animations=[],frames=[];
  const parent=()=>({nodes:[],querySelector(q){const key=q.match(/"([^"]+)"/)?.[1];return this.nodes.find(n=>n.dataset.androidPlacement===key)||null;}});
  const mkAnchor=()=>({parentElement:parent(),after(n){this.parentElement.nodes.push(n);placed.push(n);}});
  const anchors={cloudBar:mkAnchor(),landing:mkAnchor(),mobileLanding:mkAnchor(),home:mkAnchor()};
  const mockTemplate={content:{firstElementChild:{cloneNode:()=>({dataset:{}})}}};
  const dashboard={};
  let schedule;
  class MO{constructor(cb){schedule=cb;}observe(){}}
  const btn={disabled:false,hidden:false,span:null,classList:{add(){},remove(){}},
    getClientRects(){return [{}]},getBoundingClientRect(){return {width:100,height:48,left:10,top:20}},
    querySelector(){return this.span},append(el){this.span=el;el.parent=this;},animate(){}};
  const d={documentElement:{dataset:{mlTheme:light?'light':'dark'}},body:{classList:{contains:()=>!light}},hidden:false,
    getElementById:id=>id==='ml-android-template'?mockTemplate:id==='cloudBar'?anchors.cloudBar:id==='dashboard'?dashboard:null,
    querySelector:q=>q.includes('desktop-landing')?anchors.landing:q.includes('mobile-landing')?anchors.mobileLanding:q.includes('m-home')?anchors.home:null,
    addEventListener:(k,fn)=>listeners[k]=fn,
    createElement:()=>({style:{},dataset:{},setAttribute(){},remove(){if(this.parent?.span===this)this.parent.span=null},animate(frames,options){const a={frames,options};animations.push(a);return a;}})};
  const c=vm.createContext({document:d,matchMedia:q=>({matches:q.includes('max-width')?mobile:reduced,addEventListener(){}}),
    MutationObserver:MO,requestAnimationFrame:fn=>frames.push(fn),Math});
  vm.runInContext(source,c);
  return {placed,anchors,btn,animations,click:()=>listeners.click({target:{closest:()=>btn},detail:1,clientX:30,clientY:40}),redraw:()=>{schedule();while(frames.length)frames.shift()();}};
}
test('promotion mounts below account and landing actions, plus mobile quick actions without duplicates',()=>{
  const h=harness();assert.deepEqual(h.placed.map(n=>n.dataset.androidPlacement),['workspace','landing','mobile-landing','mobile-home']);
  h.redraw();assert.equal(h.placed.length,4);
  h.anchors.home.parentElement.nodes=[];h.redraw();
  assert.equal(h.placed.length,5);assert.equal(h.anchors.home.parentElement.nodes.length,1);
  const desktop=harness({mobile:false});assert.equal(desktop.placed.length,3);
});
test('ripple runs and cleans up without intercepting existing actions',()=>{
  const h=harness();h.click();assert.equal(h.animations.length,1);assert(h.btn.span);
  h.animations[0].onfinish();assert.equal(h.btn.span,null);
  h.btn.disabled=true;h.click();assert.equal(h.animations.length,1);
});
test('ripple runs in dark as well, but is disabled with reduced motion',()=>{
  const dark=harness({light:false});dark.click();assert.equal(dark.animations.length,1);
  const h=harness({reduced:true});h.click();assert.equal(h.animations.length,0);
  assert(glass.includes('prefers-reduced-transparency:reduce'));
  assert(read('css/motion.css').includes('prefers-reduced-motion: reduce'));
});
