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
    '#relation-estimate{scroll-margin:12px;margin-top:14px;background:#f2f9f3;color:#183c2a;border-radius:14px;padding:15px;overflow-wrap:anywhere;position:relative}',
    '#relation-estimate h3{font:inherit;font-weight:750;font-size:14px;margin:0;color:#385e48}',
    '#relation-estimate strong{display:block;font-size:clamp(22px,5vw,29px);line-height:1.2;margin:6px 0}',
    '#relation-estimate .progression{display:block;font-size:16px;line-height:1.4;font-weight:650}',
    '#relation-estimate small{display:block;font-size:13px;line-height:1.5;margin-top:5px;color:#42604e}',
    '#relation-estimate button{margin-top:10px;min-height:44px;background:#24543b;color:white;border:0;border-radius:10px;padding:10px 15px;font-weight:bold;cursor:pointer}',
    '#relation-estimate button[hidden]{display:none}',
    '@media(max-width:700px){#page-jesus-relation .rel-toolbar>div{min-width:0;flex-wrap:wrap}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-table{min-width:0}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap :is(tbody,tr,td){display:block;min-width:0;width:100%;box-sizing:border-box}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap thead{display:none}',
    '#page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-answer{box-sizing:border-box;font-size:16px}}'
  ].join('');
  document.head.appendChild(style);
  const card = document.createElement('section');
  card.id = 'relation-estimate';
  card.tabIndex = -1;
  card.setAttribute('aria-labelledby','relation-estimate-title');
  card.innerHTML = '<h3 id="relation-estimate-title">Mon niveau estimé</h3>'+
    '<div aria-live="polite"><strong></strong><span class="progression"></span><small></small></div>'+
    '<button type="button" hidden></button>';
  host.querySelector('h2').after(card);
  const title = card.querySelector('strong'), detail = card.querySelector('span');
  const info = card.querySelector('small'), button = card.querySelector('button');
  let returning = false;
  const frame = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
  function reveal() {
    tab.click();
    frame(() => {
      card.focus({preventScroll:true});
      card.scrollIntoView({block:'center',behavior:'instant'});
    });
  }
  function login() {
    returning = true;
    document.querySelector('button.tab[data-page="backup"]')?.click();
    frame(() => {
      const field = document.getElementById('cloudLoginEmailV53');
      field?.scrollIntoView({block:'center',behavior:'instant'});
      field?.focus({preventScroll:true});
    });
  }
  function draw(value, next, message, action, handler) {
    title.textContent = value;
    detail.textContent = next;
    info.textContent = message;
    button.textContent = action || '';
    button.hidden = !action;
    button.onclick = handler || null;
  }
  function again() {
    draw('','','Lecture de ta sauvegarde privée…');
    retry().catch(() => status(true));
  }
  let owner;
  function status(failed = false) {
    const state = readStatus();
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
      if (returning) { returning = false; frame(reveal); }
    }
  }
  function receive(id, raw) {
    const state = readStatus();
    if (!id || id !== state.id || state.blocked) { status(); return; }
    owner = id;
    const entry = extractRow(raw);
    if (!entry) {
      draw('','','Aucun niveau estimé dans cette sauvegarde.', 'Actualiser', again);
      return;
    }
    const [when, grade, progress] = entry;
    draw(grade, progress, 'Évaluation du '+when+' · Suivi des exercices séparé');
  }
  window.addEventListener('secondbrain:auth-change', () => status());
  window.addEventListener('storage', () => status());
  window.addEventListener('pageshow', () => status());
  window.addEventListener('hashchange', () => { if (location.hash === '#mon-niveau') reveal(); });
  status();
  window.addEventListener('DOMContentLoaded', () => {
    const heading = document.querySelector('#spiritualLadderCard .ladder-head');
    if (heading) {
      const jump = document.createElement('button');
      jump.className = 'ladder-secondary';
      jump.type = 'button';
      jump.textContent = 'Voir mon niveau estimé';
      jump.onclick = reveal;
      heading.appendChild(jump);
    }
    if (location.hash === '#mon-niveau' || location.pathname.endsWith('/mon-niveau.html')) reveal();
  }, {once:true});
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

function integrate(html) {
  const start = html.indexOf('<script id="cloudSyncV52">');
  const end = html.indexOf('</script>',start);
  if (start < 0 || end <= start) throw Error('Cloud module missing');
  const script = html.slice(start,end);
  function once(body, before, after) {
    if (body.split(before).length !== 2) throw Error('Unexpected level integration anchor');
    return body.replace(before, () => after);
  }
  const anchor = '  window.SecondBrainCloudV52={';
  const install = extractRow.toString()+'\n'+mountLevel.toString()+
    '\n  let levelView;\n  try { levelView=mountLevel(() => ({id:user?.is_anonymous ? null : user?.id, blocked:hasOtherAccountData()||restorePending}), fetchRemote); } catch { /* Keep cloud sync independent of presentation. */ }\n';
  let updated = once(script,anchor,install+anchor);
  const checked = 'assertAccount(id,version);if(r.error)throw r.error;return r.data||null;';
  updated = once(updated,checked,
    "assertAccount(id,version);\n    try { if (r.error) levelView?.failed(); else levelView?.receive(id,r.data?.payload?.['second-brain-relation-jesus-v1']); } catch {}\n    if(r.error)throw r.error;return r.data||null;");
  new (require('node:vm').Script)(updated.slice(updated.indexOf('>')+1));
  // Opening the level is a read. It must not mark an unchanged sheet dirty.
  return once(html.slice(0,start)+updated+html.slice(end),
    "relState.activeSheet=kind;saveRel('');",
    "if(relState.activeSheet!==kind){relState.activeSheet=kind;saveRel('')}");
}
module.exports = {integrate, extractRow, mountLevel};
