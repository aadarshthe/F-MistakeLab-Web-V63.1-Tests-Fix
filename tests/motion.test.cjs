const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/47-motion.js'),'utf8');

function harness({theme='light',reduce=false,mobile=false,route='dashboard'}={}) {
  let frames=new Map(), seq=0, animations=[], observers=[], mutations=[], media=[], handlers={};
  class El {
    constructor(id='',className='',children=[],tagName='DIV') {
      Object.assign(this,{id,className,children,tagName,isConnected:true,dataset:{},displayed:true});
      this.classList={contains:n=>this.className.split(' ').includes(n)};
    }
    matches(selectors) {
      return selectors.split(',').some(selector=>{
        selector=selector.trim().replace(/^:scope > /,'');
        return selector.startsWith('#')?this.id===selector.slice(1):
          selector.startsWith('.')?this.classList.contains(selector.slice(1)):
          this.tagName.toLowerCase()===selector;
      });
    }
    querySelectorAll(sel) {
      if(sel.startsWith(':scope')) return this.children.filter(x=>x.matches(sel));
      return this.children.flatMap(x=>[...(x.matches(sel)?[x]:[]),...x.querySelectorAll(sel)]);
    }
    querySelector(sel) {return this.querySelectorAll(sel)[0] || null;}
    getClientRects() {return this.displayed&&this.isConnected?[{}]:[];}
    getBoundingClientRect(){return {top:200,bottom:250,width:100,height:50,left:0};}
    getAttribute(){return 'false';}
    animate(keyframes,options) {
      const animation={el:this,keyframes,options,cancelled:false,cancel(){this.cancelled=true;this.oncancel?.();}};
      animations.push(animation);return animation;
    }
  }
  class IO {
    constructor(fn,options){this.fn=fn;this.options=options;this.targets=new Set();observers.push(this);}
    observe(el){this.targets.add(el);}
    unobserve(el){this.targets.delete(el);}
    disconnect(){this.targets.clear();}
    enter(el){if(this.targets.has(el))this.fn([{target:el,isIntersecting:true}]);}
  }
  class MO {
    constructor(fn){this.fn=fn;mutations.push(this);}
    observe(){}
    disconnect(){}
  }
  const card=new El('ml26-countdown','panel');
  const hero=new El('','ml-home-welcome',[new El('','tag'),new El('','',[],'H2'),new El('','',[],'P'),new El('','actions')]);
  const days=Array.from({length:7},()=>new El('','',[],'BUTTON'));
  const week=new El('','hours-week',days);
  const hours=new El('daily-hours','hours-card',[new El('','hours-top'),week]);
  const root=new El('dashboard','',[card,hero,hours]);
  const body=new El('',''),html=new El('html','');html.dataset.mlTheme=theme;
  if(theme==='dark')body.className='dark';
  const examHead=new El('','panel'), question=new El('','panel',[new El('','',[],'H3'),
    ...Array.from({length:4},()=>new El('','choice',[],'BUTTON'))]);
  const exam=new El('exam','',[new El('','exam-layout',[question])]);
  exam.querySelector=sel=>sel.includes('exam-layout')?question:El.prototype.querySelector.call(exam,sel);
  question.querySelectorAll=sel=>sel==='button.choice'?question.children.filter(el=>el.className.includes('choice')):El.prototype.querySelectorAll.call(question,sel);
  const planner=new El('dailyPlanner','',[new El('','dp-panel')]);
  const map={dashboard:root,exam,dailyPlanner:planner,smart:exam};
  const doc={body,documentElement:html,hidden:false,getElementById:key=>map[key]||null,
    addEventListener:(name,fn)=>handlers[name]=fn};
  const c=vm.createContext({document:doc,Element:El,IntersectionObserver:IO,MutationObserver:MO,innerHeight:800,tab:route,
    matchMedia:q=>{const m={matches:q.includes('800px')?mobile:reduce,addEventListener:(n,fn)=>m.change=fn};media.push(m);return m;},
    requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id)});
  c.show=id=>c.tab=id;
  vm.runInContext(source.replace(/  queue\(\);\n}\)\(\);\s*$/,'  globalThis.testMotion={numeric,updateNav,studyMotion,startCounters,revisionMotion};\n  queue();\n})();'),c);
  function flush(){let work=[...frames.values()];frames.clear();work.forEach(fn=>fn());}
  flush();
  return {c,card,hero,root,days,week,hours,animations,io:observers[0],mutations,media,flush,body,html,El,doc,handlers,planner,map,question};
}

test('reveals only when a card intersects, and never uses persistent fill',()=>{
  const h=harness();
  assert.equal(h.animations.length,0);
  h.io.enter(h.card);
  assert.equal(h.animations.length,1);
  assert.equal(h.animations[0].options.fill,'backwards');
  assert(h.animations[0].keyframes[0].opacity>0);
  h.io.enter(h.card);
  assert.equal(h.animations.length,1);
});

test('hero and seven date pills animate in short staggered sequences',()=>{
  const h=harness();
  h.io.enter(h.hero);
  assert.equal(h.animations.length,4);
  assert.equal(h.animations[1].options.delay,60);
  assert(h.animations.every(a=>a.options.delay<=160));
  h.io.enter(h.week);
  const dates=h.animations.slice(4);
  assert.equal(dates.length,7);
  assert.equal(dates[6].options.delay,156);
  assert(dates.every(a=>a.options.duration===300));
});

test('countdown redraw and DOM replacement do not replay the same card',()=>{
  const h=harness();h.io.enter(h.card);
  const replacement=new h.El('ml26-countdown','panel');
  h.root.children[0]=replacement;h.card.isConnected=false;
  h.mutations[0].fn([{type:'childList',addedNodes:[{nodeType:1}],removedNodes:[]}]);
  h.flush();h.io.enter(replacement);
  assert.equal(h.animations.length,1);
  assert(h.animations[0].cancelled);
});

test('dark mode has the same bounded motion; reduced motion disables it',()=>{
  const dark=harness({theme:'dark'});dark.io.enter(dark.card);assert.equal(dark.animations.length,1);
  const h=harness({reduce:true});assert.equal(h.io.targets.size,0);h.io.enter(h.card);assert.equal(h.animations.length,0);
});

test('changing to dark or reduced motion cancels a running animation',()=>{
  const h=harness();h.io.enter(h.card);
  h.html.dataset.mlTheme='dark';h.body.className='dark';
  h.mutations[1].fn([]);assert(h.animations[0].cancelled);
  const r=harness();r.io.enter(r.card);
  r.media[0].matches=true;r.media[0].change();
  assert(r.animations[0].cancelled);
});

test('tests and smart practice do not receive route animation',()=>{
  const h=harness();h.io.enter(h.card);
  h.c.show('exam');h.flush();assert.equal(h.io.targets.size,0);
  assert(h.animations[0].cancelled);
  h.c.show('smart');h.flush();assert.equal(h.io.targets.size,0);
  h.c.show('dailyPlanner');h.flush();assert(h.io.targets.has(h.planner.children[0]));
});

test('hidden content is not observed; expanded content is discovered',()=>{
  const h=harness();
  const hidden=new h.El('d47-insights','d47-card');hidden.displayed=false;
  h.root.children.push(hidden);
  h.mutations[0].fn([{type:'attributes'}]);h.flush();
  assert(!h.io.targets.has(hidden));
  hidden.displayed=true;h.mutations[0].fn([{type:'attributes'}]);h.flush();
  assert(h.io.targets.has(hidden));
});

test('motion CSS covers both themes and respects reduced motion',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../css/motion.css'),'utf8');
  assert(css.includes('prefers-reduced-motion: no-preference'));
  assert(css.includes('prefers-reduced-motion: reduce'));
  assert(css.includes('html[data-ml-theme=light] body:not(.dark)'));
  assert(css.includes('body.dark'));
  assert(css.includes('--ml-spring'));
  assert(!css.includes('animation-iteration-count: infinite'));
});

test('timed exam question changes and selection animate without correctness feedback',()=>{
  const h=harness();h.c.active={answers:{}};h.c.idx=0;h.c.show('exam');h.flush();
  assert.equal(h.animations.length,1);assert.equal(h.animations[0].options.duration,180);
  h.c.active.answers[0]=2;
  h.mutations[0].fn([{type:'childList',addedNodes:[{nodeType:1}],removedNodes:[]}]);h.flush();
  assert.equal(h.animations.length,2);assert.equal(h.animations[1].el,h.question.children[3]);
  assert.equal(h.animations[1].keyframes[0].scale,'.985');
  assert.equal(h.c.active.answers[0],2);
  h.mutations[0].fn([{type:'childList',addedNodes:[{nodeType:1}],removedNodes:[]}]);h.flush();
  assert.equal(h.animations.length,2);
});
test('actual Smart Practice checked state triggers correct and incorrect feedback once',()=>{
  const h=harness();h.c.smart={step:4,quiz:[{key:1}],index:0,answers:{0:2},checked:{}};
  h.c.show('smart');h.flush();
  h.question.children[2].className='choice good';h.question.children[3].className='choice bad';
  h.c.smart.checked[0]=true;
  h.mutations[0].fn([{type:'childList',addedNodes:[{nodeType:1}],removedNodes:[]}]);h.flush();
  assert.equal(h.animations.length,3);
  assert(h.animations.some(a=>a.keyframes.some(f=>f.translate==='-3px 0')));
  assert(h.animations.some(a=>a.keyframes.some(f=>f.scale==='1.012')));
  h.mutations[0].fn([{type:'childList',addedNodes:[{nodeType:1}],removedNodes:[]}]);h.flush();
  assert.equal(h.animations.length,3);
});

test('numeric animation parser never reinterprets timers, dates, placeholder or mixed content',()=>{
  const h=harness(),n=h.c.testMotion.numeric;
  assert.equal(n('45.25%').value,45.25);assert.equal(n('45.25%').digits,2);
  assert.equal(n('-2').value,-2);
  for(const value of ['—','145 days','11h 00m','4/9','NaN','Q1','May 23, 2027'])assert.equal(n(value),null);
});
test('decorative active-nav indicator moves from actual aria-current coordinates',()=>{
  const h=harness(),nav=new h.El('nav',''),link=new h.El('','wn-link');
  let dot=null,offset=200;
  nav.scrollLeft=0;nav.scrollTop=0;nav.getBoundingClientRect=()=>({top:0,bottom:800,width:250,height:800,left:0});
  link.getBoundingClientRect=()=>({top:offset,bottom:offset+40,width:220,height:40,left:15});
  nav.querySelector=q=>q.includes('aria-current')?link:dot;
  nav.append=el=>{dot=el;};h.map.nav=nav;
  h.doc.createElement=()=>Object.assign(new h.El(),{style:{left:''},setAttribute(name,val){this[name]=val;}});
  h.c.testMotion.updateNav();assert.equal(dot['aria-hidden'],'true');assert.equal(dot.style.top,'208px');
  offset=290;h.c.testMotion.updateNav();assert.equal(dot.style.top,'298px');
  assert(h.animations.some(a=>a.el===dot&&a.keyframes[0].translate==='0px -90px'));
});
test('study ring uses real aria-valuenow and preserves original progress source',()=>{
  const h=harness(),top=new h.El('','hours-top'),bar=new h.El('','hours-bar');
  let pct=45,ring=null;
  bar.getAttribute=k=>k==='aria-valuenow'?String(pct):null;
  top.querySelector=()=>ring;top.append=el=>{ring=el;};
  class Node extends h.El {
    constructor(){super();this.attrs={};this.style={};}
    setAttribute(k,v){this.attrs[k]=String(v);}
    getAttribute(k){return this.attrs[k]??null;}
    append(...els){this.children.push(...els);}
    querySelector(q){if(q==='.ml-ring-value')return this.children[0].children[1];return super.querySelector(q);}
  }
  h.doc.createElement=()=>new Node();h.doc.createElementNS=()=>new Node();
  const root={querySelector:q=>q.includes('hours-bar')?bar:top};
  h.c.testMotion.studyMotion(root,'dashboard');
  assert.equal(ring.getAttribute('aria-hidden'),'true');
  assert.equal(ring.querySelector('.ml-ring-value').getAttribute('stroke-dashoffset'),'55');
  assert.equal(bar.getAttribute('aria-valuenow'),'45');
  assert.equal(h.animations[0].keyframes[1].strokeDashoffset,55);
  h.animations[0].onfinish();pct=100;h.c.testMotion.studyMotion(root,'dashboard');
  assert.equal(ring.querySelector('.ml-ring-value').getAttribute('stroke-dashoffset'),'0');
  assert.equal(h.animations[1].keyframes[0].strokeDashoffset,55);
});
