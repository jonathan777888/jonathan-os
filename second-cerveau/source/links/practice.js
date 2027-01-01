// Shared by the map, the private hub and the legacy links. No text field is
// read by an observer or included in a link, draft, backup or proof.
// The state describes a voluntary gesture, never a judgement about the person.
const gestureSteps=['Principe à méditer','Geste choisi','Geste confirmé aujourd’hui'];
function gestureStage(chosen,confirmed){return confirmed?2:chosen?1:0}
function practiceLandmark(parent,key,chosen,confirmed,compact=false){
  const box=element(parent,'div',null,'practiceLandmark');
  element(box,'strong','Ce qui plaît à Jéhovah');
  const g=own(gestures,key)?gestures[key]:null;
  if(g)element(box,'p',g.title+' · '+g.verse,'practiceFocus');
  element(box,'p',g?.why||'Selon Hébreux 13:16, Dieu prend plaisir à nous voir faire le bien et partager.');
  const steps=element(box,'ol');
  steps.setAttribute('aria-label','Mon geste du jour');
  const current=gestureStage(chosen,confirmed);
  gestureSteps.forEach((label,index)=>{
    const step=element(steps,'li',label);
    if(index===current)step.setAttribute('aria-current','step');
  });
  if(g){
    if(!compact)element(box,'p',confirmed?g.result:g.action);
  }else if(!chosen){
    element(box,'p','Quel bien aimerais-tu faire, même si personne ne le remarquait ?','practiceFocus');
    element(box,'small','Méditation d’après Matthieu 6:1-4');
  }
  element(box,'small','Ce repère suit ton geste. Jéhovah voit le cœur (1 Samuel 16:7).');
  return box;
}
const practiceView=(()=>{
  let root,profile,signature;
  const resetNote=()=>{
    const field=root?.querySelector('textarea');
    if(field)field.value='';
  };
  function mountPractice(){
    const host=byId('spiritualLadderCard')?.querySelector('[data-practice]');
    if(!host||root)return;
    root=host.attachShadow({mode:'open'});
    element(root,'style',css);
    element(root,'div',null,'practice');
    const page=byId('page-map');
    new MutationObserver(()=>{
      if(!page.classList.contains('active')){resetNote();signature=null;render()}
    }).observe(page,{attributes:true,attributeFilter:['class']});
    window.addEventListener('pagehide',resetNote);
    window.addEventListener('secondbrain:auth-change',resetNote);
    render();
  }
  function render(){
    if(!root)return;
    const now=Date.now(),done=applied(latest,now);
    const sign=JSON.stringify([activeKey,problem,latest.paused,latest.aim,latest.anchor,latest.appliedAt,done]);
    if(sign===signature)return;
    const box=root.querySelector('.practice');
    const changed=profile!==activeKey;
    const last=changed?null:box.querySelector('[data-lesson]')?.value;
    profile=activeKey;signature=sign;
    box.replaceChildren();
    if(!activeKey||problem||latest.paused){
      element(box,'p',problem||(latest.paused?'Les liens sont suspendus. Reprends-les dans Welson pour choisir un geste.':'Ouvre ton profil pour choisir un geste.'),'alert');
      if(activeKey&&latest.paused&&!problem)button(box,'Reprendre les liens',()=>commit(s=>({...s,paused:false})));
      return;
    }
    const valid=()=>sign===signature&&activeKey===storageKey()&&profile===activeKey;
    const started=practicing(latest);
    const heading=element(box,'div',null,'practiceHead');
    const intro=element(heading,'div');
    element(intro,'small','MÉDITATION BIBLIQUE');
    element(intro,'h2','Mettre en pratique');
    const topic=element(heading,'select');
    topic.dataset.lesson='';topic.setAttribute('aria-label','Choisir un thème biblique');
    for(const [key,g] of Object.entries(gestures)){
      const o=element(topic,'option',g.title);o.value=key;
    }
    topic.value=started?latest.aim:last||latest.aim||'kindness';
    const body=element(box,'div',null,'practiceBody');
    function preview(){
      const key=topic.value,g=gestures[key],selected=started&&latest.aim===key;
      const completed=selected&&done;
      body.replaceChildren();
      const meditation=element(body,'section',null,'practiceText');
      practiceLandmark(meditation,key,selected,completed,true);
      element(meditation,'p',g.thought);
      element(meditation,'strong',completed?g.result:g.question);
      if(g.example&&!completed)element(meditation,'p',g.example,'example');
      const draft=element(meditation,'details');
      element(draft,'summary','Écrire ma réflexion');
      const field=element(draft,'textarea');
      field.setAttribute('aria-label','Ma réflexion privée');
      field.addEventListener('keydown',e=>e.stopPropagation());
      field.rows=2;field.maxLength=1000;field.autocomplete='off';field.spellcheck=false;
      field.placeholder='Ma réflexion, si je le souhaite…';
      element(draft,'small','Brouillon temporaire. Il s’efface quand tu quittes cette page, changes de thème ou valides un choix.');
      const panel=element(body,'section',null,'practicePlan');
      element(panel,'strong',completed?'Geste confirmé aujourd’hui':selected?'Mon geste du jour':'Geste proposé','verse');
      element(panel,'p',g.action,'tip');
      const status=element(panel,'div',null,'note');
      status.setAttribute('role','status');
      function say(msg){status.textContent=msg}
      function change(fn){
        if(!valid())return refresh();
        let outdated=false;
        const ok=commit(s=>{
          if(s.paused||s.aim!==latestAim||s.anchor!==previousAnchor||s.appliedAt!==previousDate){
            outdated=true;return s;
          }
          return fn(s);
        });
        if(!ok){say('Enregistrement impossible. Vérifie le stockage de ton navigateur.');return}
        if(outdated){refresh();return}
        root.querySelector('[data-primary]')?.focus({preventScroll:true});
      }
      const latestAim=latest.aim,previousAnchor=latest.anchor,previousDate=latest.appliedAt;
      const timing=element(panel,'label','Routine du lundi au vendredi');
      const when=element(timing,'select');
      for(const [id,text] of Object.entries({'':'Sans horaire',...anchors})){
        const o=element(when,'option',text);o.value=id;
      }
      when.value=latest.anchor;
      const act=element(panel,'div',null,'planActions');
      const main=button(act,'',null,'primary');main.dataset.primary='';
      const update=()=>{
        const plan=!selected||when.value!==previousAnchor;
        main.textContent=plan?(selected?'Enregistrer l’horaire':'Choisir ce geste'):completed?'Annuler ma confirmation':'Je l’ai fait aujourd’hui';
        main.onclick=event=>{
          if(event.detail>1)return;
          change(s=>plan?planGesture(s,key,when.value):confirmGesture(s,!completed));
        };
        if(plan)say(latest.aim&&latest.aim!==key?'Ce choix remplacera ton repère « '+aims[latest.aim][0]+' » et sa routine.':'Ce geste guidera Welson dans Tâches, le bilan et Kaizen.');
        else say(completed?'Ton bilan te permet de revenir sur ce geste.':'Confirme seulement après avoir accompli ce geste.');
      };
      when.onchange=update;update();
      if(selected){
        button(act,'Retirer le geste',()=>change(s=>choose(s,'')),'quiet');
        const links=element(panel,'div',null,'planActions');
        for(const dest of completed?['review','kaizen']:['tasks','schedule']){
          if(dest==='schedule'&&!latest.anchor)continue;
          button(links,scopes[dest][0]+' →',()=>{
            if(!valid())return refresh();
            if(byId('page-'+mainTabs[dest])?.hasAttribute('data-link-draft'))return say('Un brouillon est ouvert. Termine-le dans son onglet.');
            visit(dest);
          });
        }
      }else if(started)button(act,'Revoir mon geste',()=>{topic.value=latest.aim;preview()},'quiet');
      element(panel,'small','Choix conservé dans ce navigateur pour cette version. Aucune note spirituelle.');
    }
    topic.onchange=preview;
    preview();
  }
  function previewKey(key,expected){
    if(!expected||profile!==expected||activeKey!==expected||storageKey()!==expected||
      latest.paused||problem||!own(gestures,key)||root?.querySelector('textarea')?.value)return;
    const topic=root?.querySelector('[data-lesson]');
    if(topic&&topic.value!==key){topic.value=key;topic.onchange()}
  }
  return {mount:mountPractice,render,previewKey};
})();
