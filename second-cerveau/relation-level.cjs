'use strict';

// Installed inside the app's existing cloud closure. Faith is never scored:
// no grade, step or phase is read or displayed. Stored content is left as is.
function mountLevel() {
  const section = document.createElement('section');
  section.className = 'card section-card';
  section.id = 'spiritualLadderCard';
  section.tabIndex = -1;
  section.setAttribute('aria-label','Mettre en pratique');
  section.innerHTML = '<div data-practice></div>';
  const style = document.createElement('style');
  style.textContent = `
    #spiritualLadderCard {grid-column:1/-1;min-width:0;padding:0;margin:14px auto;max-width:900px;width:100%;background:transparent;border:0;box-shadow:none}
    #page-map.jhIsolated:has(#spiritualLadderCard.jhFocus)>[data-welson-links]{display:none!important}
    body:has(#page-map.active.jhIsolated #spiritualLadderCard.jhFocus) :is(#pomoMiniV49,.sb-zoom-controls){display:none!important}
    @media(max-width:760px){
      #page-map.jhIsolated:has(#spiritualLadderCard.jhFocus) .jhReturn{position:static}
      #spiritualLadderCard.jhFocus{margin-bottom:90px}
    }
    #page-jesus-relation .rel-shell{grid-template-columns:minmax(0,1fr)}
    #page-jesus-relation .rel-shell>*{min-width:0}
    @media(max-width:700px){
      #page-jesus-relation .rel-toolbar>div{min-width:0;flex-wrap:wrap}
      #page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-table{min-width:0}
      #page-jesus-relation .rel-nutrient-head+.rel-table-wrap :is(tbody,tr,td){display:block;min-width:0;width:100%;box-sizing:border-box}
      #page-jesus-relation .rel-nutrient-head+.rel-table-wrap thead{display:none}
      #page-jesus-relation .rel-nutrient-head+.rel-table-wrap .rel-answer{box-sizing:border-box;font-size:16px}
    }`;
  document.head.appendChild(style);
  const button = (label, action) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.onclick = action;
    b.style.cssText = 'min-height:44px;margin:6px 6px 0 0';
    section.appendChild(b);
    return b;
  };

  // The former ladder journal stays on this device and can be saved to a file.
  const legacyKey='spiritual-ladder-local-v1';
  const readable=()=>{
    try {
      const cloud=window.SecondBrainCloudV52;
      return cloud&&!cloud.getAccountId?.()&&!cloud.hasOtherAccountData?.()&&!cloud.isRestorePending?.()&&
        !document.documentElement.hasAttribute('data-syn-lock')&&localStorage.getItem(legacyKey);
    } catch {return null}
  };
  const legacy=button('Exporter mon ancien journal local', () => {
    const old=readable();
    if (!old) return;
    const url = URL.createObjectURL(new Blob([old], {type:'application/json'}));
    const a = document.createElement('a');
    a.href = url; a.download = 'mon-ancien-journal.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  legacy.hidden=true;
  const update=()=>{ legacy.hidden=!readable() };
  window.addEventListener('secondbrain:auth-change',update);
  window.addEventListener('storage',update);
  function installMap() {
    update();
    const grid = document.querySelector('#page-map .grid');
    if (grid) grid.after(section);
    else document.getElementById('page-map')?.appendChild(section);
    if (['#mon-echelle','#spiritualLadderCard','#mon-niveau'].includes(location.hash) ||
        /\/(echelle|mon-niveau)\.html$/.test(location.pathname)) {
      document.querySelector('button.tab[data-page="map"]')?.click();
      requestAnimationFrame(() => section.scrollIntoView({block:'center'}));
    }
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', installMap, {once:true});
  else installMap();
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
  const install = mountLevel.toString()+
    '\n  try { mountLevel(); } catch { /* Keep cloud sync independent of presentation. */ }\n';
  const updated = once(script,anchor,install+anchor);
  new (require('node:vm').Script)(updated.slice(updated.indexOf('>')+1));
  // Opening the level is a read. It must not mark an unchanged sheet dirty.
  return once(html.slice(0,start)+updated+html.slice(end),
    "relState.activeSheet=kind;saveRel('');",
    "if(relState.activeSheet!==kind){relState.activeSheet=kind;saveRel('')}");
}
module.exports = {integrate, mountLevel};
