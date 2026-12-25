'use strict';
// Desktop and phone share one trusted Synapse instance across both lenses.
// This frame is a sibling of the two eyes. User HTML runs only in the two
// opaque sandbox previews, which never participate in this bridge.
function connectSynapse({root,eyes,make,control,notice,action,draw,measure,key,block,persist,isMap}){
  let frame=null,app=null,timer=0,failed='',enabled=false,gap=0,inset=0;
  const online=location.protocol==='https:'||location.protocol==='http:';
  const slot=()=>eyes[0].querySelector('.mDock');
  const active=()=>enabled&&isMap()&&!!slot();
  function gone(){
    clearTimeout(timer);
    if(frame){frame.connectMap=null;frame.remove()}
    frame=null;app=null;gap=inset=0;
  }
  function destroy(){enabled=false;gone();failed=''}
  function problem(why){
    gone();failed=why;
    if(active())draw();
  }
  function blocked(reason){
    problem(reason==='refresh'?'Les données ont changé. Ferme les autres onglets Synapse, puis recharge la carte.':'Vérifie le compte ouvert dans Synapse avant de reprendre.');
  }
  function label(title){
    if(active())for(const eye of eyes){
      const n=eye.querySelector('.dName');if(n)n.textContent=title;
    }
  }
  function outside(what){
    if(!active()||!['kaizen','bible','account','jehovah-ateliers','jehovah-hub'].includes(what))return;
    if(what==='jehovah-hub'){
      // Re-read saved state after the VR frame's storage events. The app
      // intentionally blocks edits to a stale copy until a full navigation.
      persist();
      if(window.frameElement?.openStudyBlock?.(what))return;
      const target=new URL('./index.html#jehovah-vr',location.href);
      if(window.top.location.pathname===target.pathname&&!window.top.location.search)target.search='?vue=jehovah';
      window.top.location.assign(target.href);return;
    }
    if(what==='jehovah-ateliers'){
      // The user already confirmed this on the map inside the headset.
      persist();
      if(window.frameElement?.openStudyBlock?.(what))return;
      window.top.location.assign(new URL('./jehovah-ateliers.html?from=vr',location.href).href);
      return;
    }
    const name=what==='account'?'la connexion à Synapse Cloud':what==='kaizen'?'Kaizen':'Bible Canvas';
    if(!window.confirm('Ouvrir '+name+' dans Synapse en quittant la vue du casque ?'))return;
    persist();
    location.assign('./index.html?v=28#'+(what==='account'?'synapse-compte-vr':what==='bible'?'synapse-bible':'kaizen'));
  }
  function create(){
    const f=frame=make(root,'iframe','mNative');
    f.parentAudio=window.frameElement?.id==='synSoftwareWorkspace';
    if(f.parentAudio){f.chooseAudio=id=>window.frameElement.chooseAudio?.(id);f.voiceMusic=action=>window.frameElement.voiceMusic?.(action)}
    f.id='synapseLiveVR';f.title='Synapse · Carte interactive';
    f.referrerPolicy='no-referrer';f.setAttribute('allow',"microphone 'none'; camera 'none'; geolocation 'none'");
    f.style.visibility='hidden';
    f.connectMap=(child,reason)=>{
      if(frame!==f)return null;
      clearTimeout(timer);
      if(!child){blocked(reason);return null}
      app=child;
      if(active()){f.style.visibility='visible';f.hidden=false}
      else child.pause();
      return {
        label,notice,identify:SynapseMapCore.identify,key,outside,
        projects:()=>action('projects'),
        width:()=>slot()?.getBoundingClientRect().width||320,
        touch:block,
        blocked,
        changed:(rebuild,lock)=>{
          if(!active())return;
          if(lock)block();
          if(rebuild)draw();else measure();
        }
      };
    };
    // Fixed same-origin URL, never supplied by a project or an imported file.
    f.src='./index.html?v=33-clarte#synapse';
    timer=setTimeout(()=>{if(f===frame&&!app)problem('Impossible de charger Synapse. Vérifie la connexion.')},18000);
  }
  function place(){
    if(!active()||!frame)return;
    const r=slot().getBoundingClientRect();
    // The child draws at 1/4 and 3/4 of its own viewport. Match those
    // centers to the two physical docks, not to the full phone screen.
    const right=eyes[1].querySelector('.mDock').getBoundingClientRect();
    const base=root.getBoundingClientRect(),eye=eyes[0].getBoundingClientRect();
    const cx=r.left+r.width/2,spacing=right.left+right.width/2-cx;
    const left=cx-spacing/2;
    frame.style.left=(left-base.left)+'px';frame.style.right='auto';
    frame.style.width=Math.max(1,2*spacing)+'px';
    frame.style.top=(r.top-base.top)+'px';frame.style.height=Math.max(1,r.height)+'px';
    inset=left-eye.left;gap=r.top-eye.top;
    if(app){
      frame.style.visibility='visible';
      if(!app.visible)app.resume();
      app?.layout(r.width);
    }
  }
  function show(use){
    enabled=use;
    if(!use){
      if(frame){if(app?.visible)app.pause();frame.hidden=true}
      return;
    }
    if(failed)return;
    if(!frame)create();
    frame.hidden=false;place();
  }
  function pane(content){
    const dock=make(content,'div','mDock');
    if(failed){
      make(dock,'p','',failed);
      control(dock,'syn:retry','Recharger la carte','dMint');
      control(dock,'mapSetup','Changer de carte');return;
    }
    if(!app)make(dock,'span','','Ouverture de Synapse…');
    const row=make(content,'div','dRow mToolbar');
    if(app?.mode==='panel'){
      control(row,'syn:up','↑','','Défiler vers le haut');
      control(row,'syn:down','↓','','Défiler vers le bas');
      control(row,'syn:back',app.editing?'Annuler la saisie':'Retour à la carte','dMint dWide');return;
    }
    if(app?.mode==='arrange'){
      control(row,'syn:done','Terminer le déplacement','dWide dMint');
    }else{
      control(row,'syn:home','Centre');control(row,'syn:fit','Tout','','Tout voir');
      control(row,'syn:near','Autour','dWide','Autour de moi');
    }
    control(row,'syn:minus','−','','Zoom arrière');control(row,'syn:plus','+','','Zoom avant');
  }
  function bar(row){
    if(failed)return;
    if(app?.mode==='panel')return;
    control(row,'syn:list','Liste','dAccent');
    control(row,'syn:note','Note');
    control(row,'syn:menu','Menu','dMint');
  }
  function targets(){
    if(!active()||!app||failed)return [];
    return app.targets().map(t=>({...t,top:t.top+gap,bottom:t.bottom+gap,
      left:t.left+inset,right:t.right+inset,
      x:inset+(t.left+t.right)/2,y:gap+(t.top+t.bottom)/2}));
  }
  function guide(x,y,time){
    return app?.holding?app.guide(x-inset,y-gap,time,1200):null;
  }
  function run(id){
    if(id==='syn:retry'){destroy();draw();return}
    app?.run(id.slice(4));
  }
  function hear(text){return app?.hear(text,SynapseMapCore.command(text))}
  function hearSpeech(h){return app?.hearSpeech(h,t=>SynapseMapCore.command(t))}
  function status(){
    if(failed)return 'Carte indisponible';
    if(!app)return 'Chargement de ta carte…';
    if(app.mode==='arrange')return 'Glisse une bulle pour la placer';
    if(app.editing)return 'OK reprend le formulaire';
    if(app.rewards)return 'Choisis un trophée pour lire son verset';
    if(app.mode==='panel')return 'Défile avec ↑ et ↓';
    return app.holding?'Déplace le viseur pour guider Moi':'Glisse « Moi » sur un lien';
  }
  return {online,show,place,pane,bar,targets,guide,run,hear,hearSpeech,status,destroy,
    get title(){return app?.title||'Synapse'},get active(){return enabled},get dragging(){return !!app?.dragging}};
}

