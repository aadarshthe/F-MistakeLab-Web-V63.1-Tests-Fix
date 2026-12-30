(() => {
  'use strict';
  const M=MLPersonalTestModel;
  const widget=document.createElement('section');
  widget.id='scheduled-home';widget.className='scheduled-home';widget.setAttribute('aria-label','Your scheduled tests');
  let fingerprint='';
  const list=()=>Array.isArray(data.personalProtectedTests)?data.personalProtectedTests:[];
  function pick() {
    const records=list().filter(s=>M.state(s)!=='INVALID' && (data.tests||[]).some(t=>t.id===s.testId));
    const order={LIVE:0,LOCKED:1,RELEASE_PENDING:2,PRACTICE_OPEN:3};
    return records.sort((a,b)=>order[M.state(a)]-order[M.state(b)] || Number(a.startAt)-Number(b.startAt))[0];
  }
  const formatDate=n=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(Number(n)));
  function remaining(n) {
    const sec=Math.max(0,Math.ceil((Number(n)-Date.now())/1000));
    const d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60;
    return (d?d+'d ':'')+String(h).padStart(2,'0')+'h '+String(m).padStart(2,'0')+'m '+String(s).padStart(2,'0')+'s';
  }
  function draw() {
    const s=pick(), t=s&&(data.tests||[]).find(x=>x.id===s.testId);
    if(!s||!t){widget.hidden=true;widget.innerHTML='';fingerprint='';return;}
    const status=M.state(s),available=M.access(s),due=status==='LOCKED'?s.startAt:status==='LIVE'?s.endAt:status==='RELEASE_PENDING'?s.practiceAt:null;
    const names={LOCKED:'Locked',LIVE:'Live',RELEASE_PENDING:'Practice locked',PRACTICE_OPEN:'Practice available'};
    const dueLabel=status==='LOCKED'?'Opens in':status==='LIVE'?'Official window ends in':'Practice opens in';
    const caption=status==='PRACTICE_OPEN'?'Unlimited practice attempts':status==='LIVE'&&s.officialAttemptId?'Official attempt already started':status==='LIVE'&&!available.allowed?'Entry window closed':'';
    widget.hidden=false;
    widget.innerHTML=`<div class="sh-title"><strong>Your scheduled tests</strong><button type="button" data-sh="all">View all →</button></div>
      <div class="sh-body"><div class="sh-row"><span class="sh-subject">${esc(ml30Subject(t))}</span><span class="sh-status sh-${esc(status.toLowerCase())}">${esc(names[status])}</span></div>
      <h3>${esc(t.name||'Untitled test')}</h3><p class="sh-meta">${esc(t.qs?.length||0)} questions · ${esc(s.duration)} min · ${esc(Number((t.qs?.length||0)*s.marks).toFixed(2))} marks</p>
      <dl class="sh-times"><div><dt>Opens</dt><dd>${esc(formatDate(s.startAt))}</dd></div><div><dt>Closes</dt><dd>${esc(formatDate(s.endAt))}</dd></div><div><dt>Practice</dt><dd>${esc(formatDate(s.practiceAt))}</dd></div></dl>
      ${due!==null?`<p class="sh-count">${esc(dueLabel)}: <strong data-sh-count="${esc(due)}">${esc(remaining(due))}</strong></p>`:''}${caption?'<p class="sh-count">'+esc(caption)+'</p>':''}
      <div class="sh-actions"><button type="button" data-sh="start" ${available.allowed?'':'disabled'}>${status==='PRACTICE_OPEN'?'Start practice':'Start official test'}</button><button type="button" data-sh="history" class="alt">Attempt history</button></div></div>`;
    fingerprint=JSON.stringify([s.id,status,available.allowed,s.officialAttemptId,t.name,s.startAt,s.endAt,s.practiceAt,s.duration,s.marks,t.qs?.length]);
  }
  function mount() {
    if(tab!=='dashboard'){widget.hidden=true;return;}
    const mobile=matchMedia('(max-width:800px)').matches;
    const host=mobile?document.querySelector('#m-home'):document.querySelector('body > header');
    if(!host){widget.hidden=true;return;}
    if(widget.parentNode!==host){if(mobile)host.prepend(widget);else host.append(widget);}
    draw();
  }
  widget.addEventListener('click',e=>{
    const action=e.target.closest('[data-sh]')?.dataset.sh;if(!action)return;
    const s=pick();if(!s)return;
    if(action==='all'){show('protectedTests');return;}
    if(action==='history'){
      show('protectedTests');
      if(tab==='protectedTests'){
        const target=[...document.querySelectorAll('#protectedTests [data-pt="history"]')].find(el=>el.dataset.id===s.id);
        target?.click();
      }
      return;
    }
    if(action==='start'){
      if(!M.access(s).allowed){mount();return;}
      show('exam');if(tab==='exam')startExam(s.testId);
    }
  });
  const previousRender=render;
  render=function(...args){const result=previousRender.apply(this,args);mount();return result;};
  setInterval(()=>{
    if(tab!=='dashboard'||widget.hidden)return;
    const s=pick(),t=s&&(data.tests||[]).find(x=>x.id===s.testId);
    const next=s&&t?JSON.stringify([s.id,M.state(s),M.access(s).allowed,s.officialAttemptId,t.name,s.startAt,s.endAt,s.practiceAt,s.duration,s.marks,t.qs?.length]):'';
    if(next!==fingerprint){draw();return;}
    widget.querySelectorAll('[data-sh-count]').forEach(el=>{el.textContent=remaining(el.dataset.shCount);});
  },1000);
  mount();
})();
