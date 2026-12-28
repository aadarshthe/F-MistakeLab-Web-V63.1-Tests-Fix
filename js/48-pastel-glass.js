/* Presentation only: mount the Android link in each relevant layout, and
   add lightweight local ripples. No auth, storage, cloud or study operations. */
(() => {
  'use strict';
  const template = document.getElementById('ml-android-template');
  const mobile = matchMedia('(max-width:800px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const addPromo = (anchor, key) => {
    if (!template || !anchor || !anchor.parentElement) return;
    if (anchor.parentElement.querySelector('[data-android-placement="'+key+'"]')) return;
    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.androidPlacement = key;
    anchor.after(node);
  };
  function place() {
    addPromo(document.getElementById('cloudBar'),'workspace');
    addPromo(document.querySelector('.web-desktop-landing .ml33-hero-actions'),'landing');
    addPromo(document.querySelector('.web-mobile-landing #m-local'),'mobile-landing');
    if (mobile.matches) addPromo(document.querySelector('#m-home .m-quick'),'mobile-home');
  }
  place();
  // Mobile Home is recreated by the existing render routine. Observe only its
  // parent and schedule a single idempotent mount; never replace the real cards.
  const dashboard = document.getElementById('dashboard');
  if (dashboard && typeof MutationObserver === 'function') {
    let pending = false;
    const schedule = () => {
      if(pending) return;
      pending = true;
      requestAnimationFrame(() => {pending=false;place();});
    };
    new MutationObserver(schedule).observe(dashboard,{childList:true});
    if (mobile.addEventListener) mobile.addEventListener('change',schedule);
    else mobile.addListener(schedule);
  }
  const selector = '#cloudBar button,.hours-week>button,.m-week>button,.hours-actions button,.d47-actions button,.d47-tabs button,.dp-tabs button,.actions button,#ml-pyq-converter,.android-download';
  const isAllowed = () => !reduced.matches && !document.hidden;
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const glossy = '#cloudBar button,.android-download,#ml-pyq-converter,.ml-home-welcome .actions button';
  let magnetic=null, motionFrame=0, point=null;
  const effects=new Map();
  function removeEffect(el) {
    const effect=effects.get(el);if(effect)effect.cancel?.();
    el.remove();effects.delete(el);
  }
  function resetMagnet() {
    if(motionFrame)cancelAnimationFrame(motionFrame);
    motionFrame=0;
    if(magnetic){magnetic.classList.remove('ml-magnetic');magnetic.style.removeProperty('--ml-mx');magnetic.style.removeProperty('--ml-my');}
    magnetic=null;point=null;
  }
  function sweep(button) {
    if(!isAllowed()||!fine.matches||effects.size>=12||button.disabled||typeof button.animate!=='function')return;
    const existing=button.querySelector('.ml-glass-sweep');if(existing)removeEffect(existing);
    const span=document.createElement('span');span.className='ml-glass-sweep';span.dataset.mlDecoration='true';span.setAttribute('aria-hidden','true');
    button.classList.add('ml-sweep-host');button.append(span);
    const finish=()=>{span.remove();effects.delete(span);if(!button.querySelector('.ml-glass-sweep'))button.classList.remove('ml-sweep-host');};
    try{const animation=span.animate([{transform:'translateX(-82%)',opacity:0},{opacity:.7,offset:.35},{transform:'translateX(82%)',opacity:0}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
      effects.set(span,animation);animation.onfinish=finish;animation.oncancel=finish;
    }catch(_){finish();}
  }
  document.addEventListener('pointerover',event=>{
    if(!isAllowed()||!fine.matches)return;
    const button=event.target.closest?.(glossy);
    if(button&&!button.contains(event.relatedTarget))sweep(button);
  });
  document.addEventListener('pointermove',event=>{
    if(!isAllowed()||!fine.matches)return;
    const button=event.target.closest?.(glossy);
    if(button!==magnetic)resetMagnet();
    if(!button||button.disabled)return;
    magnetic=button;point={x:event.clientX,y:event.clientY};
    if(motionFrame)return;
    motionFrame=requestAnimationFrame(()=>{
      motionFrame=0;if(!magnetic||!point||!magnetic.isConnected)return;
      const rect=magnetic.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const clamp=v=>Math.min(2,Math.max(-2,v));
      magnetic.style.setProperty('--ml-mx',clamp((point.x-rect.left-rect.width/2)/rect.width*4)+'px');
      magnetic.style.setProperty('--ml-my',clamp((point.y-rect.top-rect.height/2)/rect.height*4)+'px');
      magnetic.classList.add('ml-magnetic');
    });
  },{passive:true});
  document.addEventListener('pointerout',event=>{if(magnetic&&!magnetic.contains(event.relatedTarget))resetMagnet();});
  const stopEffects=()=>{resetMagnet();for(const [el] of effects)removeEffect(el);};
  reduced.addEventListener?.('change',stopEffects);fine.addEventListener?.('change',stopEffects);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEffects();});
  document.addEventListener('click', event => {
    if (!isAllowed() || effects.size>=12) return;
    const button = event.target.closest?.(selector);
    if (!button || button.disabled || (button.hidden && !button.getClientRects().length) || typeof button.animate !== 'function') return;
    const r = button.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const diameter = Math.hypot(r.width,r.height)*2;
    const ripple = document.createElement('span');
    ripple.className = 'ml-glass-ripple';ripple.dataset.mlDecoration='true';
    ripple.setAttribute('aria-hidden','true');
    const previous=button.querySelector('.ml-glass-ripple');if(previous)removeEffect(previous);
    button.classList.add('ml-ripple-host');
    const x = event.detail ? Math.max(0,Math.min(r.width,event.clientX-r.left)) : r.width/2;
    const y = event.detail ? Math.max(0,Math.min(r.height,event.clientY-r.top)) : r.height/2;
    Object.assign(ripple.style,{width:diameter+'px',height:diameter+'px',left:(x-diameter/2)+'px',top:(y-diameter/2)+'px'});
    button.append(ripple);
    const cleanup = () => {
      ripple.remove();effects.delete(ripple);
      if (!button.querySelector('.ml-glass-ripple')) button.classList.remove('ml-ripple-host');
    };
    try {
      const animation = ripple.animate([{transform:'scale(0)',opacity:.85},{transform:'scale(1)',opacity:0}],
        {duration:530,easing:'cubic-bezier(.16,1,.3,1)'});
      effects.set(ripple,animation);animation.onfinish = cleanup;
      animation.oncancel = cleanup;
    } catch (_) {cleanup();}
  },true); // Never preventDefault, stop propagation or intercept existing events.
})();
