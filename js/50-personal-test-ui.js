(() => {
  'use strict';
  const M = MLPersonalTestModel;
  const root = document.createElement('section');
  root.id = 'protectedTests';
  root.className = 'hide pt-page';
  document.querySelector('main').append(root);
  tabs.protectedTests = 'Protected Tests';
  navIcons.protectedTests = '<path d="M12 2 4 5v6c0 5.2 3.5 8.8 8 11 4.5-2.2 8-5.8 8-11V5l-8-3Z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 1 1 4 0v2"/>';
  let editing = '';
  let saving = false;
  const schedules = () => Array.isArray(data.personalProtectedTests) ? data.personalProtectedTests : [];
  const testFor = id => (data.tests || []).find(t => t.id === id);
  const scheduleFor = testId => schedules().find(s => s.testId === testId);
  const label = status => ({LOCKED:'Locked',LIVE:'Live',RELEASE_PENDING:'Practice locked',PRACTICE_OPEN:'Practice available',INVALID:'Invalid schedule'})[status] || status;
  const showTime = n => Number.isFinite(Number(n)) ? new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit', hour12:true}).format(new Date(Number(n))) + ' IST' : 'Invalid date';
  function countdown(n) {
    const seconds = Math.max(0, Math.ceil((Number(n)-Date.now())/1000));
    const days = Math.floor(seconds/86400), hours = Math.floor(seconds%86400/3600), min = Math.floor(seconds%3600/60), sec=seconds%60;
    return (days ? days+'d ' : '') + String(hours).padStart(2,'0')+'h '+String(min).padStart(2,'0')+'m '+String(sec).padStart(2,'0')+'s';
  }
  function card(s) {
    const t = testFor(s.testId), state = M.state(s), access = M.access(s);
    const counts = (data.attempts || []).filter(a=>a.test===s.testId);
    const official = counts.filter(a=>a.personalScheduleId===s.id && a.personalMode==='official').length;
    const practice = counts.filter(a=>a.personalScheduleId===s.id && a.personalMode==='practice').length;
    const next = state==='LOCKED'?s.startAt:state==='LIVE'?s.endAt:state==='RELEASE_PENDING'?s.practiceAt:null;
    const nextLabel = state==='LOCKED'?'Opens in':state==='LIVE'?'Official window ends in':'Practice opens in';
    return `<article class="pt-card"><div class="pt-card-top"><div><div class="pt-subject">${esc(t ? ml30Subject(t) : 'Test removed')}</div><h3>${esc(t?.name || s.title || 'Unavailable test')}</h3></div><span class="pt-badge pt-${esc(state.toLowerCase())}">${esc(label(state))}</span></div>
      <p class="pt-meta">${esc(t?.qs?.length ?? 0)} questions · ${esc(s.duration)} min · ${esc(Number((t?.qs?.length || 0)*s.marks).toFixed(2))} marks</p>
      ${s.description ? '<p>'+esc(s.description)+'</p>' : ''}
      <dl class="pt-dates"><div><dt>Opens</dt><dd>${esc(showTime(s.startAt))}</dd></div><div><dt>Closes</dt><dd>${esc(showTime(s.endAt))}</dd></div><div><dt>Practice opens</dt><dd>${esc(showTime(s.practiceAt))}</dd></div></dl>
      ${next!==null?`<p class="pt-count">${nextLabel}: <strong data-pt-count="${esc(next)}">${esc(countdown(next))}</strong></p>`:''}
      ${state==='LIVE' && s.officialAttemptId ? '<p class="pt-note">Your official attempt has already been started. Resume it from the test library if it is unfinished.</p>' : ''}
      ${state==='PRACTICE_OPEN' ? '<p class="pt-note">Practice is open with unlimited retakes.</p>' : ''}
      <p class="pt-note">Official: ${official} completed · Practice: ${practice} completed</p>
      <div class="pt-actions"><button type="button" data-pt="start" data-id="${esc(s.id)}" ${!t||!access.allowed?'disabled':''}>${state==='PRACTICE_OPEN'?'Start practice':'Start official test'}</button>
      <button class="alt" type="button" data-pt="edit" data-id="${esc(s.id)}">Edit schedule</button><button class="alt" type="button" data-pt="remove" data-id="${esc(s.id)}">Remove schedule</button>
      <button class="alt" type="button" data-pt="history" data-id="${esc(s.id)}">Attempt history</button></div></article>`;
  }
  function form() {
    const s=schedules().find(x=>x.id===editing);
    const tests=(data.tests||[]).filter(t=>Array.isArray(t.qs)&&t.qs.length && (!schedules().some(v=>v.testId===t.id)||t.id===s?.testId));
    if (!tests.length) return '<p class="pt-note">Import a test in Test Library first, or remove an existing schedule to reuse its test.</p>';
    const options=tests.map(t=>`<option value="${esc(t.id)}" ${s?.testId===t.id?'selected':''}>${esc(t.name)} · ${t.qs.length} questions</option>`).join('');
    return `<form id="pt-form" class="pt-form"><h3>${s?'Edit schedule':'Schedule a test'}</h3>
      <label>Test from your library<select name="testId" required ${s?'disabled':''}>${options}</select></label>
      <label>Description (optional)<input name="description" maxlength="300" value="${esc(s?.description||'')}"></label>
      <div class="pt-fields"><label>Opens · India time<input name="start" type="datetime-local" required value="${s?esc(M.toKolkata(s.startAt)):''}"></label>
      <label>Closes · India time<input name="end" type="datetime-local" required value="${s?esc(M.toKolkata(s.endAt)):''}"></label></div>
      <label>Practice release method<select name="releaseMode"><option value="delay" ${s?.releaseMode==='delay'?'selected':''}>Hours after closing</option><option value="exact" ${s?.releaseMode!=='delay'?'selected':''}>Exact date and time</option></select></label>
      <div class="pt-fields"><label data-pt-release="delay" ${s?.releaseMode!=='delay'?'hidden':''}>Hours after closing<input name="delayHours" type="number" min="0" max="8760" step="0.25" value="${esc(s?.delayHours??24)}"></label>
      <label data-pt-release="exact" ${s?.releaseMode==='delay'?'hidden':''}>Practice release · India time<input name="practice" type="datetime-local" value="${s?esc(M.toKolkata(s.practiceAt)):''}"></label></div>
      <div class="pt-fields"><label>Duration (minutes)<input name="duration" type="number" min="1" max="600" required value="${esc(s?.duration||60)}"></label>
      <label>Marks per correct answer<input name="marks" type="number" min="0.01" step="any" required value="${esc(s?.marks??2)}"></label>
      <label>Marks deducted per wrong answer<input name="deduction" type="number" min="0" step="any" required value="${esc(s?.deduction??0.66)}"></label></div>
      <p class="pt-note">Choose 0 hours for immediate practice after closing.</p>
      <p id="pt-error" role="alert"></p><div class="pt-actions"><button type="submit">Save schedule</button>${s?'<button type="button" class="alt" data-pt="cancel">Cancel edit</button>':''}</div></form>`;
  }
  function draw() {
    root.innerHTML = `<div class="pt-heading"><div><h2>Protected Tests</h2><p>Plan a personal test window and a later practice release.</p></div><span class="pt-badge">Personal schedule</span></div>
      <div class="pt-disclaimer"><strong>Self-discipline feature</strong><p>This uses your device clock and browser storage. You can change the schedule, and questions may still be accessible elsewhere in your workspace. It is not a secure or supervised exam lock.</p></div>
      ${form()}<div class="pt-list"><h3>Your scheduled tests</h3>${schedules().map(card).join('')||'<p>No tests scheduled yet.</p>'}</div>`;
  }
  const previousRender=render;
  render=function(...args){const result=previousRender.apply(this,args);if(tab==='protectedTests')draw();return result;};
  root.addEventListener('submit',async e=>{
    if(e.target.id!=='pt-form')return;
    e.preventDefault();if(saving)return;
    const formEl=e.target, f=new FormData(formEl), existing=schedules().find(s=>s.id===editing);
    const testId=existing?.testId || String(f.get('testId')||'');
    const test=testFor(testId), errorEl=root.querySelector('#pt-error');
    const endAt=M.fromKolkata(String(f.get('end')||'')),releaseMode=String(f.get('releaseMode')||'exact'),delayHours=Number(f.get('delayHours'));
    const practiceAt=releaseMode==='delay'&&Number.isFinite(delayHours)&&delayHours>=0&&delayHours<=8760 ? endAt+delayHours*3600000 : releaseMode==='exact'?M.fromKolkata(String(f.get('practice')||'')):NaN;
    const next={...(existing||{}),id:existing?.id||uid(),testId,title:test?.name||'',description:String(f.get('description')||'').trim(),
      startAt:M.fromKolkata(String(f.get('start')||'')),endAt,practiceAt,releaseMode,delayHours:releaseMode==='delay'?delayHours:null,
      duration:Number(f.get('duration')),marks:Number(f.get('marks')),deduction:Number(f.get('deduction'))};
    const problem=M.validate(next);
    if(!test || problem){errorEl.textContent=problem||'The selected test is no longer available.';return;}
    if(existing?.officialAttemptId && Number(existing.startAt)!==Number(next.startAt)){
      const liveKey=typeof mlLiveKey==='function'?mlLiveKey():window.__mlLiveKey||'ml-live';
      try {
        const draft=JSON.parse(localStorage.getItem(liveKey)||'null');
        if(draft?.active?.id===existing.officialAttemptId){
          errorEl.textContent='This official attempt is unfinished. Resume or discard it in Test Library before rescheduling.';return;
        }
      } catch(err){errorEl.textContent='Could not check the saved attempt. Export a backup before continuing.';return;}
      if(!await mlConfirm({title:'Change test start?',description:'Changing the start time allows a new official attempt. Existing results remain.',accept:'Continue'}))return;
      delete next.officialAttemptId;
    }
    saving=true;
    const approved=await mlConfirm({title:'Schedule this test?',description:next.title,details:[['Opens',showTime(next.startAt)],['Closes',showTime(next.endAt)],['Practice opens',showTime(next.practiceAt)]],accept:'Yes, schedule test'});
    if(!approved){saving=false;return;}
    const before=data.personalProtectedTests;
    data.personalProtectedTests=[...schedules().filter(s=>s.id!==next.id),next];
    try{await save();editing='';draw();}catch(err){data.personalProtectedTests=before;errorEl.textContent='Could not save the schedule: '+err.message;}finally{saving=false;}
  });
  root.addEventListener('change', e=>{
    if(e.target.name!=='releaseMode')return;
    root.querySelectorAll('[data-pt-release]').forEach(el=>{el.hidden=el.dataset.ptRelease!==e.target.value;});
  });
  root.addEventListener('click', async e=>{
    const b=e.target.closest('[data-pt]');if(!b)return;
    const action=b.dataset.pt, s=schedules().find(x=>x.id===b.dataset.id);
    if(action==='cancel'){editing='';draw();return;}
    if(!s)return;
    if(action==='edit'){editing=s.id;draw();root.querySelector('#pt-form')?.scrollIntoView({block:'start'});return;}
    if(action==='remove'){
      if(!confirm('Remove this personal schedule? The test and its previous attempts will remain.'))return;
      const before=data.personalProtectedTests;data.personalProtectedTests=schedules().filter(x=>x.id!==s.id);
      try{await save();editing='';draw();}catch(err){data.personalProtectedTests=before;alert('Could not remove schedule: '+err.message);}return;
    }
    if(action==='history'){
      const attempts=(data.attempts||[]).filter(a=>a.test===s.testId);
      if(!attempts.length){alert('No completed attempts for this test yet.');return;}
      const list=attempts.map(a=>`<li>${esc(a.date)} · ${esc(a.personalMode||'Earlier attempt')} · ${esc(score(a).toFixed(2))} marks <button type="button" class="alt" data-pt-attempt="${esc(a.id)}">Review</button></li>`).join('');
      let box=root.querySelector('.pt-history');if(!box){box=document.createElement('div');box.className='pt-history';root.append(box);}box.innerHTML='<h3>Attempt history</h3><ul>'+list+'</ul>';box.scrollIntoView({block:'nearest'});return;
    }
    if(action==='start'){
      if(!M.access(s).allowed){draw();return;}
      show('exam');if(tab!=='exam')return;
      startExam(s.testId);
    }
  });
  root.addEventListener('click', e=>{
    const b=e.target.closest('[data-pt-attempt]');if(!b)return;
    show('exam');if(tab==='exam')viewAttempt(b.dataset.ptAttempt);
  });

  // Apply the personal schedule in the existing Test Library entry point too.
  const previousStart=startExam;
  startExam=function(id,...args){
    if(active)return;
    const s=scheduleFor(id);
    if(s){
      const access=M.access(s);
      if(!access.allowed){alert(access.status==='LIVE'?(s.officialAttemptId?'Your official attempt has already been started. Resume it from the library.':'The ten-minute entry window has closed.'):'This personal schedule does not allow a new attempt yet. Open Protected Tests for details.');return;}
      const dur=$('duration-'+id),marks=$('marks-'+id),penalty=$('penalty-'+id);
      if(!dur||!marks||!penalty){alert('Open the test in your library and try again.');return;}
      dur.value=s.duration;marks.value=s.marks;penalty.value=s.deduction;
    }
    previousStart(id,...args);
    if(!active||active.test!==id||!s)return;
    const mode=M.access(s).mode;
    active.personalScheduleId=s.id;active.personalMode=mode;
    if(mode==='official'){
      // A start within the ten-minute entry window receives the full selected duration.
      s.officialAttemptId=active.id;
    }
    persistLive();updateClock();
    Promise.resolve(save()).catch(err=>alert('The attempt started, but the personal schedule could not be saved: '+err.message));
  };
  // Keep scheduled material out of the normal smart-practice pool until practice is released.
  const previousBank=bank;
  bank=function(){return previousBank().filter(q=>{const s=scheduleFor(String(q.uid).split(':')[0]);return !s || M.state(s)==='PRACTICE_OPEN';});};
  const previousCard=ml30Card;
  ml30Card=function(t,...args){
    let html=previousCard.call(this,t,...args);const s=scheduleFor(t.id);
    if(!s)return html;
    const state=M.state(s);
    if(!M.access(s).allowed){
      html=html.replace('onclick="startExam(this.dataset.id)"','disabled title="Check Protected Tests for availability" onclick="startExam(this.dataset.id)"');
      html=html.replaceAll('onclick="ml31Start(this.dataset.id,','disabled title="Check Protected Tests for availability" onclick="ml31Start(this.dataset.id,');
    }
    return html.replace('<div class="ml30-test-info">',`<div class="ml30-test-info"><span class="pt-badge">${esc(label(state))} · Personal schedule</span>`);
  };
  let previousStates='';
  setInterval(()=>{
    if(tab!=='protectedTests')return;
    root.querySelectorAll('[data-pt-count]').forEach(el=>{el.textContent=countdown(el.dataset.ptCount)});
    const states=JSON.stringify(schedules().map(s=>[s.id,M.state(s)]));
    if(previousStates && previousStates!==states){
      if(!editing && !root.querySelector('#pt-form :focus')){draw();previousStates=states;}
    } else previousStates=states;
  },1000);
})();
