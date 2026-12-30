(() => {
'use strict';
const S=Study35;
const dialog=document.createElement('dialog');
dialog.id='custom-topic-dialog';document.body.append(dialog);
const escapeText=esc;
const MAX_TOPIC_TEXT=12000;
const topicKey=t=>String(t).trim().replace(/\s+/g,' ').toLowerCase();
// Only split on explicit multiple-topic mode. PDF/clipboard line wrapping is
// otherwise kept as part of the same topic, never interpreted as a new row.
function parseTopics(value,mode){
 const text=String(value??'').replace(/\r\n?/g,'\n').trim();
 if(text.length>MAX_TOPIC_TEXT)throw Error('Topic text is too long. Enter up to 12,000 characters per submission.');
 if(!text)return [];
 if(mode!=='multiple')return [text];
 const unique=new Map();
 for(const line of text.split('\n').map(t=>t.trim()).filter(Boolean)){
  const key=topicKey(line);if(!unique.has(key))unique.set(key,line);
 }
 if(unique.size>100)throw Error('Add at most 100 separate topics per submission.');
 return [...unique.values()];
}
function open(){
 const p=data.plan35, subjects=[...new Set([...(typeof isUpscGoal==='function'&&!isUpscGoal()?currentExamSubjects():[...S.subjects,'CSAT','Current Affairs','Other']),...(p?.rows||[]).map(r=>r.subject)])];
 dialog.innerHTML=`<form id="custom-topic-form">
 <div class="custom-head"><h2>Add your topics</h2><button type="button" class="alt" id="custom-close">Close</button></div>
 <p>Paste a complete chapter or syllabus as one topic. Commas, subheadings and line breaks stay together.</p>
 <label>Subject<input name="subject" list="custom-subjects" required maxlength="80" placeholder="Subject" value="${esc(subjects[0]||'')}"></label>
 <datalist id="custom-subjects">${subjects.map(s=>`<option value="${escapeText(s)}"></option>`).join('')}</datalist>
 <label>Import mode<select name="mode"><option value="single" selected>One complete topic (keep all text together)</option><option value="multiple">Multiple topics (one per line)</option></select></label>
 <label>Topic text<textarea name="topics" rows="8" required placeholder="Paste the full topic, including subtopics and line breaks"></textarea></label>
 <p class="sr-sub">Up to 12,000 characters per submission. Use multiple-topic mode only if each line should receive its own revision schedule.</p>
 <label>First study date<input name="date" type="date" required min="2000-01-01" max="${S.plus(S.exam,-1)}" value="${S.now()<S.exam?S.now():S.plus(S.exam,-1)}"></label>
 <label>Schedule<select name="spacing"><option value="same">All topics on the first date</option><option value="daily">One topic per day</option></select></label>
 <label class="custom-check"><input name="extra" type="checkbox" ${p?.extra?'checked':''}> Include optional D2 for the whole plan</label>
 <div id="custom-preview" aria-live="polite"></div><p id="custom-error" role="alert"></p>
 <button type="submit">Generate revision schedule</button>
 </form>`;
 const form=dialog.querySelector('form'), f=()=>new FormData(form);
 function preview(){
  const v=f(), day=v.get('date'), multi=v.get('mode')==='multiple', daily=multi&&v.get('spacing')==='daily';
  form.querySelector('[name="spacing"]').disabled=!multi;
  const box=dialog.querySelector('#custom-preview');
  let topics;
  try{topics=parseTopics(v.get('topics'),v.get('mode'));}catch(err){box.textContent=err.message;return;}
  if(!S.valid(day)||!topics.length){box.textContent='Enter a topic and a valid start date to preview.';return;}
  const stages=[1,...(v.has('extra')?[2]:[]),3,5,7,15,30];
  const shown=topics.slice(0,5).map((t,i)=>{
   const d=S.plus(day,daily?i:0);
   const previewTitle=t.length>180?t.slice(0,180)+'… (full text will be saved)':t;
   return previewTitle+' — '+stages.map(n=>'D'+n+' '+(S.plus(d,n-1)<S.exam?S.plus(d,n-1):'after cutoff')).join(' · ');
  });
  box.textContent=topics.length+' topic(s) · '+shown.join('\n')+(topics.length>5?'\nMore topics will follow the same pattern.':'');
 }
 form.addEventListener('input',preview);form.addEventListener('change',preview);
 dialog.querySelector('#custom-close').onclick=()=>dialog.close();
 form.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=f(), subject=String(v.get('subject')??'').trim(), topics=parseTopics(v.get('topics'),v.get('mode')), day=v.get('date');
   if(!subject||!topics.length||!S.valid(day))throw Error('Enter a subject, topic text, and a valid date.');
   const current=data.plan35;
   const next=current?structuredClone(current):S.empty(day,v.has('extra'));
   const existing=new Set(next.rows.filter(r=>topicKey(r.subject)===topicKey(subject)).map(r=>topicKey(r.title)));
   if(topics.some(t=>existing.has(topicKey(t))))throw Error('A topic already exists in this subject. Remove duplicates or use a different title.');
   const daily=v.get('mode')==='multiple'&&v.get('spacing')==='daily';
   if(!S.valid(S.plus(day,daily?topics.length-1:0)))throw Error('The last start date is after the study cutoff.');
   if(v.has('extra'))next.extra=true;
   for(const [i,title] of topics.entries())S.insert(next,{id:'custom-'+uid(),subject,title,custom:true},S.plus(day,daily?i:0));
   const old=data.plan35;data.plan35=next;
   try{await save();}catch(err){data.plan35=old;throw err;}
   dialog.close();show('spaced');
   $('spaced').querySelector('[data-act=tab][data-key=matrix]')?.click();
   const msg=document.createElement('p');msg.className='custom-success';msg.setAttribute('role','status');msg.textContent=topics.length+' topic(s) added with revision dates.';
   $('spaced').prepend(msg);
  }catch(err){dialog.querySelector('#custom-error').textContent=err.message;}
 };
 preview();dialog.showModal();
}
function mount(){
 for(const [id,target] of [['custom-spaced',$('spaced')],['custom-dashboard',$('dashboard')]]){
  if(!target||$(id))continue;
  const b=document.createElement('button');b.id=id;b.type='button';b.className='alt custom-add';b.textContent='+ Add my topics';b.onclick=open;
  target.prepend(b);
 }
}
const prior=render;
render=function(...args){const result=prior.apply(this,args);mount();return result;};
mount();
// The tracker redraws its content when changing dates and views.
const observer=new MutationObserver(()=>{if(!$('custom-spaced'))mount();});
observer.observe($('spaced'),{childList:true});
})();
