/* Shared V63.1 motion engine. Presentation only; no writes to study or cloud state. */
(() => {
  'use strict';
  if (typeof IntersectionObserver !== 'function' || typeof MutationObserver !== 'function' ||
      typeof Element.prototype.animate !== 'function') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:800px)');
  const html = document.documentElement;
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const seen = new Set(), watching = new Map(), playing = new Map();
  let frame = 0, currentRoute = '', viewFrame = 0;
  function enabled() {
    return !reduced.matches && !document.hidden;
  }
  const visible = el => el && el.isConnected && el.getClientRects().length > 0;
  const timing = Object.freeze({fast:180,card:280,page:360,day:300,bar:520,feedback:240});
  const inView = el => {
    if(!visible(el))return false;
    const r=el.getBoundingClientRect();
    return r.top<innerHeight&&r.bottom>0&&
      (typeof innerWidth!=='number'||r.left+r.width>0&&r.left<innerWidth);
  };
  function animate(el, frames, duration, delay=0) {
    if (!enabled() || !visible(el) || playing.has(el) || playing.size >= 24) return;
    try {
      const animation = el.animate(frames,{duration,delay:Math.min(delay,160),easing:ease,fill:'backwards'});
      playing.set(el,animation);
      const clear=()=>{if(playing.get(el)===animation)playing.delete(el);};
      animation.onfinish=clear;animation.oncancel=clear;
      return animation;
    } catch (_) { /* Static content is always available. */ }
  }
  function play(el, variant='card', delay=0) {
    const variants={
      card:[{opacity:.76,translate:'0 9px'},{opacity:1,translate:'0 0'}],
      heading:[{opacity:.72,translate:'0 12px'},{opacity:1,translate:'0 0'}],
      day:[{opacity:.7,translate:'0 6px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}],
      bar:[{opacity:1,transformOrigin:'left center',scale:'.1 1'},{opacity:1,transformOrigin:'left center',scale:'1 1'}],
      question:[{opacity:.82,translate:'0 5px'},{opacity:1,translate:'0 0'}],
      selection:[{scale:'.985'},{scale:'1'}],
      correct:[{scale:'1'},{scale:'1.012'},{scale:'1'}],
      incorrect:[{translate:'0 0'},{translate:'-3px 0'},{translate:'3px 0'},{translate:'0 0'}]
    };
    return animate(el,variants[variant]||variants.card,
      variant==='bar'?timing.bar:variant==='day'?timing.day:variant==='heading'?timing.page:
      variant==='question'||variant==='selection'?timing.fast:
      variant==='correct'||variant==='incorrect'?timing.feedback:timing.card,delay);
  }
  let counterFrame=0;
  const counters=new Map(), counterSeen=new Set();
  function restoreCounter(el, item) {
    if (item.source.parentNode===el && item.visual.parentNode===el) {
      item.source.replaceWith(...item.source.childNodes);item.visual.remove();
    } else {if(item.source.parentNode===el)item.source.replaceWith(...item.source.childNodes);item.visual.remove();}
    el.classList.remove('ml-counter-host');counters.delete(el);
  }
  function cancelAll() {
    for (const animation of playing.values()) animation.cancel();
    playing.clear();
    if(counterFrame)cancelAnimationFrame(counterFrame);
    counterFrame=0;
    for(const [el,item] of counters)restoreCounter(el,item);
  }
  function numeric(raw) {
    const text=String(raw).trim(), m=text.match(/^(-?\d+(?:\.\d+)?)(%)?$/);
    if(!m||!Number.isFinite(+m[1])||Math.abs(+m[1])>1000000)return null;
    return {value:+m[1],digits:(m[1].split('.')[1]||'').length,suffix:m[2]||''};
  }
  function counterTick(now) {
    counterFrame=0;
    for(const [el,item] of counters) {
      if(!enabled()||!el.isConnected||!visible(el)||item.source.parentNode!==el||item.visual.parentNode!==el) {restoreCounter(el,item);continue;}
      if(item.start===null)item.start=now;
      const t=Math.min(1,(now-item.start)/440);
      item.visual.textContent=(item.value*(1-Math.pow(1-t,3))).toFixed(item.digits)+item.suffix;
      if(t===1)restoreCounter(el,item);
    }
    if(counters.size)counterFrame=requestAnimationFrame(counterTick);
  }
  function startCounters(root,route) {
    if(!document.createElement)return;
    const metrics=[...root.querySelectorAll('.metric strong,.dp-stats strong,.mb-result-grid strong')].slice(0,16);
    metrics.forEach((el,i)=>{
      if(counters.size>=6||!inView(el)||counters.has(el)||el.children.length)return;
      const parsed=numeric(el.textContent), key=route+':metric:'+i+':'+el.textContent;
      if(!parsed||!parsed.value||counterSeen.has(key))return;
      if(counterSeen.size>96)counterSeen.clear();counterSeen.add(key);
      const source=document.createElement('span'), visual=document.createElement('span');
      source.className='ml-counter-source';visual.className='ml-counter-visual';
      visual.setAttribute('aria-hidden','true');visual.dataset.mlDecoration='true';
      source.dataset.mlDecoration='true';
      while(el.firstChild)source.append(el.firstChild);
      visual.textContent=source.textContent;
      el.classList.add('ml-counter-host');el.append(source,visual);
      counters.set(el,{...parsed,source,visual,start:null});
      if(!counterFrame)counterFrame=requestAnimationFrame(counterTick);
    });
  }
  function stopWatching() {
    observer.disconnect();
    watching.clear();
  }
  function keyFor(el, prefix, ordinal) {
    return prefix + ':' + (el.id || el.dataset.homeRole || el.className || el.tagName) + ':' + ordinal;
  }
  // Children animate in sequence, like a layered card reveal. No nested
  // parent transform: this avoids double motion and shifting hit targets.
  function reveal(el, mode) {
    if (mode === 'bar') {play(el,'bar');return;}
    if (mode === 'hero') {
      const parts = [...el.querySelectorAll(':scope > .tag,:scope > h2,:scope > h1,:scope > p,:scope > .actions,:scope > .ml33-eyebrow,:scope > .ml33-hero-actions')];
      if (parts.length) {
        parts.forEach((part,i) => play(part,'heading',i*60));
        return;
      }
    }
    if (mode === 'week') {
      [...el.querySelectorAll(':scope > button,:scope > div')].filter(visible)
        .forEach((day,i) => play(day,'day',i*26));
      return;
    }
    if (mode === 'calendar') {
      [...el.children].filter(visible).slice(0,31).forEach((day,i) =>
        play(day,'day',Math.min(i,6)*26));
      return;
    }
    if (mode === 'hours') {
      const parts = [...el.children].filter(child => !child.matches('.hours-week,.d47-heat'));
      parts.slice(0,6).forEach((part,i) => play(part,'card',i*35));
      // Weekly dates have their own intersection trigger.
      return;
    }
    if (mode === 'grid') {
      const parts = [...el.children].filter(visible);
      if (parts.length && parts.length <= 12) {
        parts.forEach((part,i) => play(part,'card',i*36));
        return;
      }
    }
    play(el);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const el = entry.target, item = watching.get(el);
      if (!entry.isIntersecting || !item) continue;
      observer.unobserve(el);
      watching.delete(el);
      if (!enabled() || !visible(el) || seen.has(item.key)) continue;
      seen.add(item.key);
      reveal(el, item.mode);
      const {root}=resolveRoute();if(root)startCounters(root,currentRoute);
    }
  }, {root:null, rootMargin:'0px 0px -24px 0px', threshold:0});
  function watch(el,key,mode='card') {
    if (!el || seen.has(key) || watching.has(el) || !visible(el)) return;
    watching.set(el,{key,mode});
    observer.observe(el);
  }
  function resolveRoute() {
    const landing = document.getElementById('ml33Landing');
    const login = document.getElementById('ml33LoginView');
    const gate = document.getElementById('cloudGate');
    // Prefer the public page only when its gate is actually displayed.
    if (visible(gate)) {
      if (visible(login)) return {id:'login', root:login};
      if (visible(landing)) return {id:'landing', root:landing};
    }
    const route = typeof tab === 'string' ? tab : 'dashboard';
    return {id:route,root:document.getElementById(route)};
  }
  // The indicator is decorative; the existing aria-current and active styles stay intact.
  const navPositions=new Map();
  function updateNav() {
    if(!document.createElement)return;
    for(const id of ['nav','m-dock']) {
      const root=document.getElementById(id);
      if(!visible(root))continue;
      const target=root.querySelector('[aria-current="page"]');
      if(!visible(target))continue;
      const a=target.getBoundingClientRect(),r=root.getBoundingClientRect();
      if(!a.width||!a.height||!r.width||!r.height)continue;
      const pos=id==='nav'?{x:a.left-r.left+(root.scrollLeft||0)+2,y:a.top-r.top+(root.scrollTop||0)+(a.height-24)/2}
        :{x:a.left-r.left+(root.scrollLeft||0)+(a.width-24)/2,y:a.top-r.top+(root.scrollTop||0)+3};
      const prev=navPositions.get(id);
      let dot=root.querySelector('.ml-nav-indicator');
      if(!dot) {
        dot=document.createElement('span');dot.className='ml-nav-indicator';
        dot.setAttribute('aria-hidden','true');dot.dataset.mlDecoration='true';root.append(dot);
      }
      if(!prev||prev.x!==pos.x||prev.y!==pos.y||dot.style.left==='') {
        dot.style.left=pos.x+'px';dot.style.top=pos.y+'px';
        if(prev&&inView(target))animate(dot,[{translate:(prev.x-pos.x)+'px '+(prev.y-pos.y)+'px'},{translate:'0 0'}],timing.page);
      }
      navPositions.set(id,pos);
    }
  }
  // Read UI state only. Formal exam selections never reveal correctness.
  let lastQuestion=null;
  function questionState(id,root) {
    if(id==='exam'&&typeof active!=='undefined'&&active&&typeof idx==='number')
      return {identity:active,index:idx,answer:active.answers?.[idx],checked:false,correct:null,panel:root.querySelector('.exam-layout > .panel')||root.querySelectorAll(':scope > .panel')[1]};
    if(id==='smart'&&typeof smart!=='undefined'&&smart.step===4&&smart.quiz?.[smart.index])
      return {identity:smart.quiz,index:smart.index,answer:smart.answers?.[smart.index],checked:!!smart.checked?.[smart.index],correct:smart.quiz[smart.index].key,panel:root.querySelector('.exam-layout > .panel')};
    if(id==='mistakes'&&typeof mb!=='undefined'&&mb.mode==='quiz'&&mb.quiz?.[mb.index])
      return {identity:mb.quiz,index:mb.index,answer:mb.answers?.[mb.index],checked:false,correct:null,panel:root.querySelector('#mbQuiz')};
    return null;
  }
  function questionMotion(id,root) {
    const q=questionState(id,root);
    if(!q||!inView(q.panel)){lastQuestion=null;return false;}
    const previous=lastQuestion;lastQuestion=q;
    const choices=[...q.panel.querySelectorAll('button.choice')];
    const same=previous&&previous.identity===q.identity&&previous.index===q.index;
    if(!same) {
      play(q.panel.querySelector('h3')||q.panel,'question');
    } else if(q.checked&&!previous.checked) {
      // Only after actual practice checking. The original UI remains the authority.
      const selected=choices[q.answer], good=choices[q.correct];
      if(selected&&selected.classList.contains('bad'))play(selected,'incorrect');
      if(good&&good.classList.contains('good'))play(good,'correct');
      const explanation=q.panel.querySelector(':scope > .panel');
      if(explanation)play(explanation,'question');
    } else if(!q.checked&&q.answer!==previous.answer&&choices[q.answer]) {
      play(choices[q.answer],'selection');
    }
    return true;
  }
  const revisionState=new Map();
  function studyMotion(root,route) {
    if(!document.createElementNS)return;
    const bar=root.querySelector('.hours-bar[aria-valuenow]'),top=root.querySelector('.hours-top');
    if(!visible(top)||!bar)return;
    const value=Number(bar.getAttribute('aria-valuenow'));
    if(!Number.isFinite(value))return;
    let ring=top.querySelector('.ml-ring-wrap');
    const pct=Math.min(100,Math.max(0,value));
    if(!ring) {
      ring=document.createElement('span');ring.className='ml-ring-wrap';ring.dataset.mlDecoration='true';ring.setAttribute('aria-hidden','true');
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 40 40');svg.setAttribute('fill','none');
      for(const cls of ['ml-ring-bg','ml-ring-value']) {
        const circle=document.createElementNS(ns,'circle');
        for(const [k,v] of Object.entries({cx:20,cy:20,r:16,pathLength:100,'stroke-width':4,class:cls}))circle.setAttribute(k,v);
        svg.append(circle);
      }
      ring.append(svg);top.append(ring);
    }
    const circle=ring.querySelector('.ml-ring-value');
    const previous=revisionState.get(route+':ring');
    circle.setAttribute('stroke-dasharray','100');
    if(circle.getAttribute('stroke-dashoffset')!==String(100-pct))circle.setAttribute('stroke-dashoffset',100-pct);
    if(previous!==pct&&inView(ring)&&pct>0) {
      // Animate only on real value changes, not timer redraws.
      animate(circle,[{strokeDashoffset:100-(previous??0)},{strokeDashoffset:100-pct}],timing.bar);
    }
    revisionState.set(route+':ring',pct);
  }
  function revisionMotion(root,route) {
    [...root.querySelectorAll('input.sr-check[data-tick]')].forEach(el=>{
      const key=route+':'+el.dataset.tick,prev=revisionState.get(key),done=el.checked;
      if(prev!==undefined&&prev!==done&&inView(el))play(el.closest('.sr-task')||el,done?'correct':'selection');
      revisionState.set(key,done);
    });
    root.querySelectorAll('.sr-task').forEach((el,i)=>{
      if(i<40)watch(el,keyFor(el,route+':task',i),'card');
    });
  }
  function decorateHeader() {
    if(!document.createElement)return;
    const header=document.querySelector?.('body > header');
    if(header&&!header.querySelector('.ml-ambient-orb')) {
      const orb=document.createElement('span');orb.className='ml-ambient-orb';orb.dataset.mlDecoration='true';
      orb.setAttribute('aria-hidden','true');header.append(orb);
    }
  }
  function collect() {
    frame = 0;
    if (!enabled()) {stopWatching();cancelAll();lastQuestion=null;return;}
    const {id,root} = resolveRoute();
    const route = id + (mobile.matches ? ':mobile' : ':desktop');
    if (route !== currentRoute) {
      stopWatching();cancelAll();seen.clear();counterSeen.clear();revisionState.clear();lastQuestion=null;currentRoute = route;
    }
    for (const [el] of watching) {
      if (!visible(el)) {observer.unobserve(el);watching.delete(el);}
    }
    for (const [el,animation] of playing) {
      if (!el.isConnected) {animation.cancel();playing.delete(el);}
    }
    decorateHeader();updateNav();
    if(!visible(root))return;
    // No entrance animations over a running test or while importing questions.
    if(questionMotion(id,root)||id==='exam'||id==='smart')return;
    if(id==='spaced')revisionMotion(root,route);
    if(id==='mistakes')root.querySelectorAll('#mistakeList .panel').forEach((el,i)=>{
      if(i<24)watch(el,keyFor(el,route+':mistake',i),'card');
    });
    if(id==='dashboard')studyMotion(root,route);
    startCounters(root,route);
    if (id === 'dashboard') {
      const home = mobile.matches && root.querySelector('#m-home');
      const host = visible(home) ? home : root;
      [...host.children].forEach((el,i) => {
        if (el.matches('#m-home,script,style,button,progress,.m-tabs,.m-row,.m-link')) return;
        let mode = el.matches('.ml-home-welcome') ? 'hero' :
          el.matches('#daily-hours,#d47-insights') ? 'hours' :
          el.matches('.hours-week,.m-week') ? 'week' :
          el.matches('.dash-top,.grid,.m-quick') ? 'grid' : 'card';
        // Stable role/index among like panels handles DOM replacement during sync.
        const signature = el.id || el.dataset.homeRole || el.className || el.tagName;
        const ordinal = [...host.children].slice(0,i).filter(other =>
          (other.id || other.dataset.homeRole || other.className || other.tagName) === signature).length;
        watch(el,keyFor(el,route,ordinal),mode);
      });
      const week = root.querySelector(visible(home) ? '.m-week' : '.hours-week');
      if (week && !visible(home)) watch(week,route+':weekly-dates','week');
      const bar = !visible(home) && root.querySelector('#daily-hours .hours-bar i');
      if (bar) watch(bar,route+':study-progress','bar');
      if (!visible(home)) root.querySelectorAll('#d47-insights .d47-heat').forEach((calendar,i) =>
        watch(calendar,route+':calendar:'+i,'calendar'));
    } else if (id === 'landing' || id === 'login') {
      const hero = root.querySelector('.ml33-hero-copy');
      if (hero) watch(hero,route+':hero','hero');
      root.querySelectorAll('.ml33-feature-grid,.ml33-how > h2,.ml33-motion,.ml33-login-card')
        .forEach((el,i) => watch(el,keyFor(el,route,i),el.matches('.ml33-feature-grid')?'grid':'card'));
    } else {
      // Limited to top-level content surfaces, not individual form inputs or rows.
      [...root.children].slice(0,24).forEach((el,i) => {
        if (el.matches('.panel,.dp-panel,.dp-heading,.dp-overview,.dp-stats,.sr-card,.grid,.d47-card') && !el.querySelector('.sr-task') && !el.querySelector('#mistakeList'))
          watch(el,keyFor(el,route,i),el.matches('.grid,.dp-stats')?'grid':'card');
      });
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(collect);
  }
  const changes = new MutationObserver(records => {
    if (records.some(record => record.type === 'attributes' ||
        [...record.addedNodes,...record.removedNodes].some(node => node.nodeType === 1 && !node.dataset?.mlDecoration))) queue();
  });
  changes.observe(document.body,{childList:true,subtree:true,attributes:true,
    attributeFilter:['data-home-analytics','data-home-outlook','data-home-tools','hidden']});
  const gate = document.getElementById('cloudGate');
  if (gate) changes.observe(gate,{attributes:true,attributeFilter:['class','hidden']});
  let wasEnabled = enabled(), lastTheme=html.dataset.mlTheme;
  const themeWatch = new MutationObserver(() => {
    const now = enabled();
    if (now !== wasEnabled || lastTheme!==html.dataset.mlTheme) {
      wasEnabled = now;lastTheme=html.dataset.mlTheme;stopWatching();cancelAll();queue();
    }
  });
  themeWatch.observe(html,{attributes:true,attributeFilter:['data-ml-theme']});
  themeWatch.observe(document.body,{attributes:true,attributeFilter:['class']});
  const onPreference = () => { stopWatching();cancelAll();seen.clear();lastQuestion=null;queue(); };
  if (reduced.addEventListener) reduced.addEventListener('change',onPreference);
  else reduced.addListener(onPreference);
  if (mobile.addEventListener) mobile.addEventListener('change',queue);
  else mobile.addListener(queue);
  document.addEventListener('visibilitychange',() => {html.classList.toggle('ml-motion-paused',document.hidden);if(document.hidden)cancelAll();else queue();});
  if(typeof window!=='undefined')window.addEventListener?.('resize',queue,{passive:true});
  if (typeof show === 'function') {
    const originalShow = show;
    show = function(...args) {const result=originalShow.apply(this,args);queue();return result;};
  }
  // User-initiated date-tab switches reveal new visible tasks, not every
  // timer update or render. Keep the existing click handlers untouched.
  document.addEventListener('click',event => {
    const button = event.target.closest?.('[data-d47="view"],[data-scope],[data-dp="view"]');
    if (!button || !enabled() || button.getAttribute('aria-pressed') === 'true') return;
    if (viewFrame) cancelAnimationFrame(viewFrame);
    viewFrame = requestAnimationFrame(() => {
      viewFrame = 0;
      if (!enabled()) return;
      const {id,root} = resolveRoute();
      if (id !== 'dashboard' && id !== 'dailyPlanner') return;
      const rows = [...(root?.querySelectorAll('.d47-row,.m-task,.dp-row') || [])]
        .filter(el => visible(el) && el.getBoundingClientRect().top < innerHeight &&
          el.getBoundingClientRect().bottom > 0).slice(0,5);
      rows.forEach((row,i) => play(row,'card',i*45));
    });
  },true);
  queue();
})();
