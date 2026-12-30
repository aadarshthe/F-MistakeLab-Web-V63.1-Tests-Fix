(() => {
  let opened = null;
  window.mlConfirm = options => new Promise(resolve => {
    if (opened) { resolve(false); return; }
    const previous = document.activeElement;
    const overlay = document.createElement('div'); overlay.className='ml-confirm-backdrop';
    if(options.danger) overlay.className+=' ml-confirm-backdrop--danger';
    const dialog = document.createElement('div'); dialog.className='ml-confirm'; dialog.setAttribute('role','dialog'); dialog.setAttribute('aria-modal','true'); dialog.setAttribute('aria-labelledby','ml-confirm-title');
    if(options.danger) dialog.className+=' ml-confirm--danger';
    const title=document.createElement('h2'); title.id='ml-confirm-title'; title.textContent=options.title;
    const description=document.createElement('p'); description.id='ml-confirm-description'; description.textContent=options.description||'';
    dialog.setAttribute('aria-describedby',description.id);
    const summary=document.createElement('div'); summary.className='ml-confirm-summary';
    (options.details||[]).forEach(([label,value])=>{const item=document.createElement('div'); const small=document.createElement('small'); small.textContent=label; const strong=document.createElement('strong'); strong.textContent=String(value); item.append(small,strong); summary.append(item);});
    let preview=null;
    if(options.topicPreview!==undefined){
      preview=document.createElement('div'); preview.className='ml-confirm-topic'; preview.tabIndex=0;
      preview.setAttribute('role','region'); preview.setAttribute('aria-label','Topic and subtopics');
      const label=document.createElement('small'); label.textContent='Topic and subtopics';
      const content=document.createElement('div'); content.textContent=String(options.topicPreview);
      preview.append(label,content);
    }
    const warning=document.createElement('p'); warning.className='ml-confirm-warning'; warning.textContent=options.warning||'';
    const actions=document.createElement('div'); actions.className='ml-confirm-actions';
    const cancel=document.createElement('button'); cancel.type='button'; cancel.className='alt'; cancel.textContent='Cancel';
    const accept=document.createElement('button'); accept.type='button'; accept.textContent=options.accept||'Confirm';
    if(options.danger) accept.className='danger';
    actions.append(cancel,accept); dialog.append(title,description,summary);
    if(preview) dialog.append(preview);
    dialog.append(warning,actions); overlay.append(dialog); document.body.append(overlay); opened=overlay;
    const close=value=>{if(!opened)return; document.removeEventListener('keydown',keyboard,true); overlay.remove(); opened=null; previous?.focus(); resolve(value);};
    const keyboard=e=>{if(e.key==='Escape'){e.preventDefault();close(false)} else if(e.key==='Tab'){const list=preview?[preview,cancel,accept]:[cancel,accept]; if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list[list.length-1].focus()}else if(!e.shiftKey&&document.activeElement===list[list.length-1]){e.preventDefault();list[0].focus()}}};
    document.addEventListener('keydown',keyboard,true); cancel.onclick=()=>close(false); accept.onclick=()=>{accept.disabled=true;accept.textContent='Please wait…';close(true)}; cancel.focus();
  });
  window.mlCloseConfirm=()=>{if(opened) opened.querySelector('button')?.click()};
})();
