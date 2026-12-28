/* V63.1 homepage-only presentation layer. Does not alter workspace data. */
(() => {
  'use strict';
  const root = document.getElementById('dashboard');
  if (!root) return;
  const desktop = matchMedia('(min-width:801px)');
  const open = { analytics: false, outlook: false, tools: false };
  const sections = {
    analytics: ['Performance analysis', 'Score trends, graph filters, topic and subtopic mastery'],
    outlook: ['Revision outlook', 'Retention, upcoming workload and weekly review'],
    tools: ['Study tools & planning', 'Daily sessions, custom topics, backlog and preparation tools']
  };
  const heading = el => (el.querySelector('h2')?.textContent || '').trim();
  const upsc = () => typeof isUpscGoal !== 'function' || isUpscGoal();
  const action = (label, target, primary = false) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = primary ? 'ml-home-primary' : 'alt';
    button.textContent = label;
    button.addEventListener('click', () => show(target));
    return button;
  };
  function hero() {
    let card = root.querySelector('.hero-glass') ||
      [...root.children].find(el => heading(el) === 'Your preparation command centre');
    if (!card) {
      card = document.createElement('div');
      card.className = 'panel hero-glass';
      const title = document.createElement('h2');
      const copy = document.createElement('p');
      const actions = document.createElement('div');
      actions.className = 'actions';
      for (const [label, target] of [['Take a mock test','exam'],['Smart practice','smart'],['Revise mistakes','revision']])
        actions.append(action(label, target));
      card.append(title, copy, actions);
      root.prepend(card);
    }
    const title = card.querySelector('h2');
    title.replaceChildren(document.createTextNode('Master your mistakes.'));
    const line = document.createElement('em');
    line.textContent = upsc() ? 'Own your Prelims.' : 'Own your exam.';
    title.append(line);
    const copy = card.querySelector('p');
    if (copy) copy.textContent = 'Attempt a mock. Learn from every error. Revise weak topics and practise again.';
    const actions = card.querySelector('.actions');
    if (actions) {
      let book = actions.querySelector('.ml-home-primary');
      if (!book) {
        book = action('Mistake Book', 'mistakes', true);
        actions.prepend(book);
      }
      for (const button of actions.querySelectorAll('button')) {
        if (button === book) continue;
        button.classList.add('alt');
        if (button.textContent.trim() === 'Build smart quiz') button.textContent = 'Smart Practice';
      }
      const smart = [...actions.children].find(el => el.textContent.trim().toLowerCase() === 'smart practice');
      if (smart && book.nextElementSibling !== smart) book.after(smart);
    }
    card.classList.add('ml-home-welcome');
    // Separate the hero from the metrics so the countdown, hero and next
    // action are three consecutive, full-width dashboard panels.
    if (![...root.children].includes(card)) root.prepend(card);
  }
  function mobileMotto() {
    const home = root.querySelector('#m-home');
    const milestone = home?.querySelector('.m-hero');
    if (!milestone) return;
    let motto = home.querySelector('.ml-home-mobile-motto');
    if (!motto) {
      motto = document.createElement('h2');
      motto.className = 'ml-home-mobile-motto';
      milestone.after(motto);
    }
    motto.textContent = upsc() ? 'Master your mistakes. Own your Prelims.' : 'Master your mistakes. Own your exam.';
  }
  function role(el) {
    if (el.classList.contains('ml-home-section')) return 'header-' + el.dataset.section;
    if (el.classList.contains('ml-home-welcome')) return 'welcome';
    if (el.classList.contains('dash-top')) return 'metrics';
    if (el.id === 'ml26-countdown') return 'countdown';
    if (el.id === 'd47-next') return 'next';
    if (el.id === 'ml28-quote') return 'quote';
    if (el.id === 'd47-daily') return 'daily';
    if (el.id === 'daily-hours') return 'hours';
    if (el.id === 'subject-heatmap') return 'heatmap';
    if (el.id === 'd47-insights') return 'outlook';
    if (['dp-launch','custom-dashboard','ex-launch','study-tools-card','p48-launch'].includes(el.id)) return 'tools';
    if (el.classList.contains('dash-graphs') || el.id === 'ml26-visual' ||
        ['Graph analyser','Net score progression','Subject mastery','Topic mastery','Subtopic mastery'].includes(heading(el)))
      return 'analytics';
    if (el.classList.contains('grid')) {
      if (el.querySelector('.metric')) return 'metrics';
      if (['GS I performance','Practice paper performance','CSAT performance'].includes(heading(el))) return 'analytics';
      if (heading(el) === 'Subject-wise mistakes') return 'patterns';
    }
    return 'other'; // Preserve unfamiliar panels visibly.
  }
  const rank = {countdown:0,welcome:1,next:2,metrics:3,quote:4,daily:5,hours:6,
    heatmap:7,patterns:8,'header-analytics':9,analytics:10,
    'header-outlook':11,outlook:12,'header-tools':13,tools:14,other:15};
  function setExpanded(key) {
    root.dataset['home' + key[0].toUpperCase() + key.slice(1)] = open[key] ? 'open' : 'closed';
    const head = root.querySelector('[data-section="' + key + '"]');
    const button = head?.querySelector('button');
    if (button) {
      button.setAttribute('aria-expanded', String(open[key]));
      button.textContent = open[key] ? 'Collapse −' : 'Expand +';
    }
  }
  function sectionHeader(key) {
    let head = root.querySelector('[data-section="' + key + '"]');
    if (!head) {
      head = document.createElement('section');
      head.className = 'ml-home-section';
      head.dataset.section = key;
      const copy = document.createElement('div');
      const h = document.createElement('h2');
      h.textContent = sections[key][0];
      const p = document.createElement('p');
      p.textContent = sections[key][1];
      copy.append(h,p);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'alt';
      button.setAttribute('aria-label', 'Toggle ' + sections[key][0]);
      button.addEventListener('click', () => { open[key] = !open[key]; setExpanded(key); });
      head.append(copy,button);
      root.append(head);
    }
    setExpanded(key);
  }
  // Existing planner controls sometimes redraw only a single card. Keep the
  // homepage order consistent without replacing cards or their event handlers.
  const observer = new MutationObserver(() => arrange());
  function arrange() {
    observer.disconnect();
    try {
      if (typeof tab !== 'undefined' && tab !== 'dashboard') return;
      if (!desktop.matches) {
        root.classList.remove('ml-home-organized');
        for (const el of root.querySelectorAll(':scope > .ml-home-section')) el.remove();
        mobileMotto();
        return;
      }
      if (!root.children.length) return;
      root.classList.add('ml-home-organized');
      hero();
      for (const key of Object.keys(sections)) {
        if ([...root.children].some(el => role(el) === key)) sectionHeader(key);
      }
      const nodes = [...root.children];
      for (const el of nodes) el.dataset.homeRole = role(el);
      const sorted = nodes.slice().sort((a,b) => rank[a.dataset.homeRole] - rank[b.dataset.homeRole]);
      for (let i = 0; i < sorted.length; i++) {
        if (root.children[i] !== sorted[i]) root.insertBefore(sorted[i], root.children[i] || null);
      }
      const list = root.querySelector('#d47-daily > .d47-tabs + div');
      if (list) { list.tabIndex = 0; list.setAttribute('role','region'); list.setAttribute('aria-label','Scheduled study and revision tasks'); }
    } finally {
      observer.observe(root, {childList:true});
    }
  }
  const prior = render;
  render = function(...args) {
    const result = prior.apply(this,args);
    if (tab === 'dashboard') arrange();
    return result;
  };
  // Let the existing mobile adaptation run before rebuilding the normal DOM.
  desktop.addEventListener('change', () => { if (tab === 'dashboard') setTimeout(() => render(),0); });
  arrange();
})();
