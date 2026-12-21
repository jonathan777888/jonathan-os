'use strict';

// Installed inside the app's existing cloud closure. Observe the already
// authorized read; never restore, publish, or write the device snapshot.
function mountLevel(readStatus, retry) {
  const host = document.querySelector('#page-jesus-relation .rel-hero');
  const tab = document.querySelector('button.tab[data-page="jesus-relation"]');
  if (!host || !tab) return null;
  const style = document.createElement('style');
  style.textContent = [
    '#page-jesus-relation .rel-shell{grid-template-columns:minmax(0,1fr)}',
    '#page-jesus-relation .rel-shell>*{min-width:0}',
    '.sb-estimate{scroll-margin:12px;margin-top:14px;background:#f2f9f3;color:#183c2a;border-radius:14px;padding:15px;overflow-wrap:anywhere;position:relative}',
    '.sb-estimate h3{font:inherit;font-weight:750;font-size:14px;margin:0;color:#385e48}',
    '.sb-estimate strong{display:block;font-size:clamp(22px,5vw,29px);line-height:1.2;margin:6px 0}',
    '.sb-estimate .progression{display:block;font-size:16px;line-height:1.4;font-weight:650}',
    '.sb-estimate small{display:block;font-size:13px;line-height:1.5;margin-top:5px;color:#42604e}',
    '.sb-estimate button{margin-top:10px;min-height:44px;background:#24543b;color:white;border:0;border-radius:10px;padding:10px 15px;font-weight:bold;cursor:pointer}',
    '.sb-estimate button[hidden]{display:none}',
    '#page-synapse .syn-private-progress{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0;max-width:44%;min-width:0}',
    '#page-synapse .syn-private-phase{border:1px solid #a58b51;background:#2a2930;color:#f5dfa9;border-radius:10px;padding:5px 8px;text-align:right;font-size:11px;line-height:1.25;overflow-wrap:anywhere;font-weight:750}',
    '#page-synapse .syn-private-phase[hidden]{display:none!important}',
    '#spiritualLadderCard{margin-top:16px;scroll-margin-top:12px;min-width:0}',
    '#spiritualLadderCard h2{font-size:clamp(19px,4vw,23px);margin:0;line-height:1.25}',
    '#ladder-estimate{border:1px solid #c9e0d0}',
    '#spiritualLadderCard .level-more{display:inline-flex;align-items:center;min-height:44px;padding:0;margin:6px 0 -6px;color:#24543b;background:none;border:0;font:inherit;font-weight:700;cursor:pointer}',
    '@media(max-width:700px){#page-jesus-relation .rel-toolbar>div{min-width:0;flex-wrap:wrap}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-table{min-width:0}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap :is(tbody,tr,td){display:block;min-width:0;width:100%;box-sizing:border-box}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap thead{display:none}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-answer{box-sizing:border-box;font-size:16px}}'
  ].join('');
  document.head.appendChild(style);
  // Both views use one assessment from the existing authenticated read.
  function makeCard(id) {
    const card = document.createElement('section');
    card.id = id;
    card.className = 'sb-estimate';
    card.tabIndex = -1;
    card.setAttribute('aria-labelledby',id+'-title');
    card.innerHTML = '<h3 id="'+id+'-title">Mon niveau estimé</h3>'+
      '<div aria-live="polite"><strong></strong><span class="progression"></span><small></small></div>'+
      '<button type="button" hidden></button>';
    return {card,title:card.querySelector('strong'),detail:card.querySelector('span'),
      info:card.querySelector('small'),button:card.querySelector('button')};
  }
  const relation = makeCard('relation-estimate');
  const ladder = makeCard('ladder-estimate');
  host.querySelector('h2').after(relation.card);
  const section = document.createElement('section');
  section.className = 'card section-card';
  section.id = 'spiritualLadderCard';
  section.tabIndex = -1;
  section.setAttribute('aria-labelledby','level-map-heading');
  section.innerHTML = '<h2 id="level-map-heading">Échelle de progression spirituelle et personnelle</h2>';
  section.appendChild(ladder.card);
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'level-more';
  more.textContent = 'Ma relation avec Jésus →';
  more.onclick = () => reveal(relation);
  section.appendChild(more);
  let returning = null;
  const frame = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
  function reveal(view) {
    const map = view === ladder;
    const destination = map ? document.querySelector('button.tab[data-page="map"]') : tab;
    destination?.click();
    frame(() => {
      const target = map ? section : relation.card;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center',behavior:'instant'});
    });
  }
  function login(view) {
    returning = view;
    document.querySelector('button.tab[data-page="backup"]')?.click();
    frame(() => {
      const field = document.getElementById('cloudLoginEmailV53');
      field?.scrollIntoView({block:'center',behavior:'instant'});
      field?.focus({preventScroll:true});
    });
  }
  function draw(value, next, message, action, handler) {
    for (const view of [relation,ladder]) {
      view.title.textContent = value;
      view.detail.textContent = next;
      view.info.textContent = message;
      view.button.textContent = action || '';
      view.button.hidden = !action;
      view.button.onclick = handler ? () => handler(view) : null;
    }
  }
  function again() {
    draw('','','Lecture de ta sauvegarde privée…');
    retry().catch(() => status(true));
  }
  // Use only the already authenticated map read. Never expose private values in the build.
  let phase = '';
  let phaseAccount = null;
  function renderPhase() {
    const state = readStatus();
    const heading = document.querySelector('#page-synapse .syn-min-heading');
    const level = heading?.querySelector('[data-min-level]');
    if (!level) return false;
    let badge = heading.querySelector('.syn-private-phase');
    if (!badge) {
      const group = document.createElement('div');
      group.className = 'syn-private-progress';
      badge = document.createElement('span');
      badge.className = 'syn-private-phase';
      badge.title = 'Phase du bilan personnel, distincte du niveau des missions';
      badge.hidden = true;
      level.before(group);
      group.append(badge,level);
    }
    const visible = !!phase && !!state.id && state.id === phaseAccount && !state.blocked;
    badge.textContent = visible ? phase : '';
    badge.hidden = !visible;
    return true;
  }
  const observer = new MutationObserver(() => { if (renderPhase()) observer.disconnect(); });
  if (!renderPhase()) observer.observe(document.documentElement,{childList:true,subtree:true});
  let owner;
  function status(failed = false) {
    const state = readStatus();
    if (state.blocked || !state.id || state.id !== phaseAccount || failed) {
      phase = '';
      phaseAccount = null;
    }
    renderPhase();
    if (state.blocked) {
      owner = null;
      draw('','','Recharge la page avec le compte associé à cet appareil.', 'Recharger', () => location.reload());
    } else if (!state.id) {
      owner = null;
      draw('','','Connecte-toi à Second Cerveau pour voir ton niveau privé.', 'Se connecter', login);
    } else {
      if (failed || owner !== state.id) {
        owner = state.id;
        draw('','',failed ? 'Lecture impossible. Vérifie ta connexion.' : 'Lecture de ta sauvegarde privée…','Actualiser',again);
      }
      if (returning) { const target = returning; returning = null; frame(() => reveal(target)); }
    }
  }
  function receive(id, raw, mapRaw) {
    const state = readStatus();
    if (!id || id !== state.id || state.blocked) { status(); return; }
    owner = id;
    phaseAccount = id;
    phase = extractPhase(mapRaw);
    renderPhase();
    const entry = extractRow(raw);
    if (!entry) {
      draw('','','Aucun niveau estimé dans cette sauvegarde.', 'Actualiser', again);
      return;
    }
    const [when, grade, progress] = entry;
    draw(grade, progress, 'Évaluation du '+when);
  }
  window.addEventListener('secondbrain:auth-change', () => status());
  window.addEventListener('storage', () => status());
  window.addEventListener('pageshow', () => status());
  function navigate(initial) {
    if (location.hash === '#mon-echelle' || location.hash === '#spiritualLadderCard') return reveal(ladder);
    if (location.hash === '#mon-niveau') return reveal(relation);
    if (!initial || location.hash) return;
    if (location.pathname.endsWith('/echelle.html')) reveal(ladder);
    if (location.pathname.endsWith('/mon-niveau.html')) reveal(relation);
  }
  window.addEventListener('hashchange', () => navigate(false));
  status();
  function installMap() {
    const grid = document.querySelector('#page-map .grid');
    if (grid) grid.after(section);
    else document.getElementById('page-map')?.appendChild(section);
    navigate(true);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', installMap, {once:true});
  else installMap();
  return {receive,failed:() => status(true)};
}

function extractRow(raw) {
  try {
    const rows = JSON.parse(raw)?.nutriments?.rows;
    if (!Array.isArray(rows)) return null;
    for (const entry of rows) {
      if (!Array.isArray(entry) || typeof entry[0] !== 'string' || typeof entry[1] !== 'string') continue;
      const date = /^Mon niveau estimé le (\d{1,2} [a-zéûôèî]+ \d{4})$/iu.exec(entry[0].trim());
      const value = entry[1].trim();
      if (!date || !value || value.length > 160) continue;
      const [grade, ...rest] = value.split(/\s+[—–-]\s+/u);
      const progress = rest.join(' — ');
      return [date[1], grade, progress.charAt(0).toUpperCase() + progress.slice(1)];
    }
  } catch { /* Unreadable snapshots are never rendered. */ }
  return null;
}

function extractPhase(raw) {
  try {
    const tree = JSON.parse(raw)?.tree;
    const queue = tree ? [tree] : [];
    let phase = '';
    while (queue.length) {
      const node = queue.pop();
      if (!node || typeof node !== 'object') continue;
      if (typeof node.title === 'string' && node.title.trim().toLowerCase() === 'la foi' && typeof node.body === 'string') {
        for (const line of node.body.split(/\r?\n/)) {
          const match = /^Phase de progression\s*:\s*(.{1,120})$/u.exec(line.trim());
          if (!match) continue;
          const label = match[1].replace(/\s*\([^)]*\)\.?\s*$/u,'').replace(/\.\s*$/u,'').trim();
          if (label && label.length <= 80) phase = label;
        }
      }
      if (Array.isArray(node.children)) queue.push(...node.children);
    }
    return phase;
  } catch { return ''; }
}

function integrate(html) {
  // The two pinned builds include the old exercise panel inline. Keep its
  // journal on the device and leave the calendar and other modules alone.
  const marker = '/* Second Cerveau — Échelle de progression spirituelle et personnelle.';
  const at = html.indexOf(marker);
  const from = html.lastIndexOf('<script>', at);
  const to = html.indexOf('</script>', at);
  if (at < 0 || from < 0 || to < at || html.slice(from+8,at).trim() ||
      !html.slice(at,to).includes('spiritual-ladder-local-v1') ||
      !html.slice(at,to).includes('ladderFinish')) throw Error('Legacy ladder module missing');
  html = html.slice(0,from)+html.slice(to+9);
  const start = html.indexOf('<script id="cloudSyncV52">');
  const end = html.indexOf('</script>',start);
  if (start < 0 || end <= start) throw Error('Cloud module missing');
  const script = html.slice(start,end);
  function once(body, before, after) {
    if (body.split(before).length !== 2) throw Error('Unexpected level integration anchor');
    return body.replace(before, () => after);
  }
  const anchor = '  window.SecondBrainCloudV52={';
  const install = extractRow.toString()+'\n'+extractPhase.toString()+'\n'+mountLevel.toString()+
    '\n  let levelView;\n  try { levelView=mountLevel(() => ({id:user?.is_anonymous ? null : user?.id, blocked:hasOtherAccountData()||restorePending}), fetchRemote); } catch { /* Keep cloud sync independent of presentation. */ }\n';
  let updated = once(script,anchor,install+anchor);
  const checked = 'assertAccount(id,version);if(r.error)throw r.error;return r.data||null;';
  updated = once(updated,checked,
    "assertAccount(id,version);\n    try { if (r.error) levelView?.failed(); else levelView?.receive(id,r.data?.payload?.['second-brain-relation-jesus-v1'],r.data?.payload?.['second-brain-current']); } catch {}\n    if(r.error)throw r.error;return r.data||null;");
  new (require('node:vm').Script)(updated.slice(updated.indexOf('>')+1));
  // Opening the level is a read. It must not mark an unchanged sheet dirty.
  return once(html.slice(0,start)+updated+html.slice(end),
    "relState.activeSheet=kind;saveRel('');",
    "if(relState.activeSheet!==kind){relState.activeSheet=kind;saveRel('')}");
}
module.exports = {integrate, extractRow, extractPhase, mountLevel};
