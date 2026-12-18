'use strict';
// Desktop and phone share one trusted Synapse instance across both lenses.
// This frame is a sibling of the two eyes. User HTML runs only in the two
// opaque sandbox previews, which never participate in this bridge.
function connectSynapse({root,eyes,make,control,notice,action,draw,measure,key,block,persist,isMap}){
  let frame=null,app=null,timer=0,failed='',enabled=false,gap=0;
  const online=location.protocol==='https:'||location.protocol==='http:';
  const slot=()=>eyes[0].querySelector('.mDock');
  const active=()=>enabled&&isMap()&&!!slot();
  function gone(){
    clearTimeout(timer);
    if(frame){frame.connectMap=null;frame.remove()}
    frame=null;app=null;gap=0;
  }
  function destroy(){enabled=false;gone();failed=''}
  function problem(why){
    gone();failed=why;
    if(active())draw();
  }
  function label(title){
    if(active())for(const eye of eyes){
      const n=eye.querySelector('.dName');if(n)n.textContent=title;
    }
  }
  function outside(what){
    if(!active()||!['kaizen','bible'].includes(what))return;
    const name=what==='kaizen'?'Kaizen':'Bible Canvas';
    if(!window.confirm('Ouvrir '+name+' dans Synapse en quittant la vue du casque ?'))return;
    persist();location.assign('./index.html?v=22#'+(what==='bible'?'synapse-bible':'kaizen'));
  }
  function create(){
    const f=frame=make(root,'iframe','mNative');
    f.id='synapseLiveVR';f.title='Synapse · Carte interactive';
    f.referrerPolicy='no-referrer';f.setAttribute('allow',"microphone 'none'; camera 'none'; geolocation 'none'");
    f.style.visibility='hidden';
    f.connectMap=child=>{
      if(frame!==f)return null;
      clearTimeout(timer);
      if(!child){problem('Vérifie le compte et la restauration dans Synapse.');return null}
      app=child;
      if(active()){f.style.visibility='visible';f.hidden=false}
      else child.pause();
      return {
        label,notice,identify:SynapseMapCore.identify,key,outside,
        projects:()=>action('projects'),
        width:()=>slot()?.getBoundingClientRect().width||320,
        touch:block,
        blocked:()=>problem('Vérifie le compte et termine la restauration.'),
        changed:(rebuild,lock)=>{
          if(!active())return;
          if(lock)block();
          if(rebuild)draw();else measure();
        }
      };
    };
    // Fixed same-origin URL, never supplied by a project or an imported file.
    f.src='./index.html?v=22#synapse';
    timer=setTimeout(()=>{if(f===frame&&!app)problem('Impossible de charger Synapse. Vérifie la connexion.')},18000);
  }
  function place(){
    if(!active()||!frame)return;
    const r=slot().getBoundingClientRect();
    gap=r.top;frame.style.top=r.top+'px';frame.style.height=Math.max(1,r.height)+'px';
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
      control(dock,'syn:retry','Réessayer','dMint');
      control(dock,'mapSetup','Changer de carte');return;
    }
    make(dock,'span','','Ouverture de Synapse…');
    const row=make(content,'div','dRow mToolbar');
    if(app?.mode==='panel'){
      control(row,'syn:up','↑','','Défiler vers le haut');
      control(row,'syn:down','↓','','Défiler vers le bas');
      control(row,'syn:back','Retour à la carte','dMint dWide');return;
    }
    if(app?.mode==='arrange'){
      control(row,'syn:done','Terminer le déplacement','dWide dMint');
    }else{
      control(row,'syn:home','Centre');control(row,'syn:fit','Tout voir');
      control(row,'syn:near','Autour de moi','dWide');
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
      x:(t.left+t.right)/2,y:gap+(t.top+t.bottom)/2}));
  }
  function guide(x,y,time){
    return app?.holding?app.guide(x,y-gap,time,1200):null;
  }
  function run(id){
    if(id==='syn:retry'){destroy();draw();return}
    app?.run(id.slice(4));
  }
  function hear(text){return app?.hear(text,SynapseMapCore.command(text))}
  function status(){
    if(failed)return 'Carte indisponible';
    if(!app)return 'Chargement de ta carte…';
    if(app.mode==='arrange')return 'Glisse une bulle pour la placer';
    if(app.editing)return 'OK reprend le formulaire';
    if(app.mode==='panel')return 'Défile avec ↑ et ↓';
    return app.holding?'Déplace le viseur pour guider Moi':'Moi · '+app.title+' · Glisse sur un lien';
  }
  return {online,show,place,pane,bar,targets,guide,run,hear,status,destroy,
    get title(){return app?.title||'Synapse'},get active(){return enabled}};
}
