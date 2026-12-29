// A topic is a view over received records, never a merged or re-sent pack.
// Keep the original receipt + method pair on every row, including repeats.
function studyKey(value){
  return String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[^\p{L}\d]+/gu,' ').trim().replace(/^(?:le|la|les|l|un|une) /,'');
}

function studyGroup(choices,id,index,defs){
  const current=choices.get(id);
  const rows=[];
  for(const item of choices.values()){
    if(item.user!==current.user)continue;
    for(const k of Object.keys(item.entries).reverse()){
      const entry=item.entries[k];
      const topic=studySubject(item.title,'',+k).title.replace(/\s*[-–—·|]\s*ateliers?\s+\d+(?:\s*(?:à|[-–—])\s*\d+)?\s*$/iu,'');
      const label=studySubject(entry.topic,defs[k][0],+k).title;
      rows.push({key:item.id+'/'+k,item,entry,index:+k,series:item.series?.[k],topic,label});
    }
  }
  const active=rows.find(r=>r.item===current&&r.index===index);
  if(!active.series){
    // Entering from an earlier workshop should open the same topic. Follow
    // only one unambiguous membership and never traverse from link to link.
    const anchors=new Map();
    for(const r of rows)if(r.series)anchors.set(r.series.id,r);
    const matches=[];
    for(const r of anchors.values()){
      const group=studyGroup(choices,r.item.id,r.index,defs);
      if(group.selected.has(active.key))matches.push(group);
    }
    if(matches.length===1)return matches[0];
  }
  const title=active.series?.title||active.topic||active.label;
  const key=studyKey(title);
  const family=rows.filter(r=>active.series?r.series?.id===active.series.id:r.item===current&&!r.series);
  const selected=new Set(family.map(r=>r.key));
  const used=new Set(family.map(r=>r.index));
  // One common title can span individual deliveries. An ambiguous repeat is
  // left separate. The user can adjust any selection without editing a record.
  const same=rows.filter(r=>!r.series&&key&&studyKey(r.topic)===key);
  const byIndex=new Map();
  for(const r of same){
    if(!byIndex.has(r.index))byIndex.set(r.index,[]);
    byIndex.get(r.index).push(r);
  }
  if(!same.some(r=>used.has(r.index)&&!selected.has(r.key))){
    for(const [i,group] of byIndex)if(!used.has(i)&&group.length===1){
      used.add(i);
      selected.add(group[0].key);
    }
  }
  // Older sessions may have a distinct subtitle for every method. Only propose
  // the prefix of a linked series when the ENTIRE uninterrupted run back to 1
  // is present, in order, with full timestamps and corroborating topic text.
  // This changes the reading list only. Prompts always require exact IDs.
  if(active.series&&family.length>1&&key.length>=4){
    const first=family.reduce((a,b)=>a.index<b.index?a:b);
    const recent=Date.parse(first.item.created);
    let last=first.item,expected=first.index-1;
    const prefix=[];
    for(const r of rows.slice(rows.indexOf(first)+1)){
      if(expected<0)break;
      const at=Date.parse(r.item.created);
      if(r.index!==expected||r.series||!r.item.created.includes('T')||
         !Number.isFinite(at)||!Number.isFinite(recent)||
         (r.item!==last&&at>=Date.parse(last.created))||recent-at>4*3600000||
         (used.has(r.index)&&!selected.has(r.key)))break;
      prefix.push(r);
      last=r.item;
      expected--;
    }
    const mentions=r=>(' '+studyKey([r.topic,r.label,...r.entry.answers].join(' '))+' ').includes(' '+key+' ');
    if(expected===-1&&prefix.some(mentions)&&prefix.every(r=>mentions(r)||/^atelier\s+\d+/iu.test(r.item.title))){
      for(const r of prefix)selected.add(r.key);
    }
  }
  rows.sort((a,b)=>a.index-b.index);
  const grouped=selected.size>1&&(!!active.series||selected.size>current.count||
    Object.values(current.entries).some(e=>e.answers.some(s=>/^Question\s*\d+/imu.test(s))));
  return {rows,title,selected,grouped};
}

function studyExcerpt(value,max){
  const line=value.replace(/\s+/gu,' ').trim();
  if(line.length<=max)return line;
  const cut=line.lastIndexOf(' ',max-1);
  return line.slice(0,cut>max*.55?cut:max-1).trimEnd()+'…';
}

function topicUnit(row,defs,title){
  const {item,index,entry}=row;
  const def=defs[index];
  const model=studyReview(entry,index,def,item.annotations?.[index]);
  // A flashcard is a reference answer, never presented as a personal answer.
  for(const card of entry.interactiveV44?.cards||[]){
    if(!model.sections.some(q=>q.question===card.q&&q.answers.includes(card.a))){
      model.sections.push({question:card.q,answers:[card.a],reference:true});
    }
  }
  const questions=model.sections.filter(s=>s.question);
  const notes=model.sections.filter(s=>s.text&&s.label!=='Précision');
  const named=label=>notes.find(s=>s.label===label)?.text;
  const personal=named('Synthèse personnelle')||named('Synthèse du thème')||named('Liens et réponses');
  const answered=questions.filter(q=>q.answers.length&&!q.reference);
  const pair=answered[0]||questions.find(q=>q.answers.length);
  const subtitle=[model.subject.title,row.label].find(s=>s&&
    studyKey(s)!==studyKey(title)&&studyKey(s)!==studyKey(def[0])&&!s.endsWith('?'));
  const note=personal||notes[0]?.text;
  const answer=pair?pair.answers.join(' '):note;
  const cue=pair?.question||subtitle||notes.find(n=>n.text===note)?.label||questions[0]?.question||def[0];
  const takeaway=personal||answered.at(-1)?.answers.join(' ')||note;
  const leaf=subtitle||takeaway||questions[0]?.question||model.refs[0]||def[0];
  return {row,model,questions,category:def[1],cue,answer,leaf,takeaway,personal,reference:pair?.reference};
}

// Render with text nodes only. All content and navigation stay inside the
// verified page. The optional selection lasts for this reading session.
function showStudyTopic(root,group,defs,apply,concealed=false){
  const units=group.rows.filter(r=>group.selected.has(r.key)).map(r=>topicUnit(r,defs,group.title));
  const el=(parent,tag,text,css)=>{
    const n=document.createElement(tag);
    if(css)n.className=css;
    if(text)n.textContent=text;
    parent.append(n);
    return n;
  };
  const button=(parent,text,handler,css='a44-btn')=>{
    const b=el(parent,'button',text,css);
    b.type='button';
    b.onclick=handler;
    return b;
  };
  const jump=target=>{
    if(target.matches('details'))target.open=true;
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
  const body=document.createDocumentFragment();
  const top=el(body,'header');
  const count=el(top,'p','','srKicker');
  const heading=el(top,'h2',group.title);
  heading.id='scTopicTitle';
  heading.tabIndex=-1;
  const menu=el(top,'nav','','scLine stNav');
  menu.setAttribute('aria-label','Parcourir le sujet');
  const picker=el(top,'details','','stPicker');
  el(picker,'summary','Choisir les ateliers du sujet');
  el(picker,'p','Cette sélection ne modifie pas les envois. Elle reste active jusqu’à la fermeture de cette lecture.');
  const picks=[];
  for(const row of group.rows){
    const label=el(picker,'label');
    const check=el(label,'input');
    check.type='checkbox';
    check.checked=group.selected.has(row.key);
    const line=el(label,'span',(row.index+1)+' · '+row.label);
    el(line,'small',defs[row.index][0]+(row.item.when?' · '+row.item.when:''));
    picks.push({key:row.key,check});
  }
  const submit=button(picker,'Afficher la sélection',()=>{
    const selected=new Set(picks.filter(p=>p.check.checked).map(p=>p.key));
    if(selected.size)apply(selected);
  });
  picker.onchange=()=>{submit.disabled=!picks.some(p=>p.check.checked)};
  if(units.some(u=>u.model.restored))el(top,'p','Les questions rétablies sont accompagnées des réponses résumées lors de l’envoi.','srInfo');
  const main=el(body,'section','','srThread');
  main.id='scQuestions';
  el(main,'h3','Questions et réponses');
  if(units.some(u=>!u.questions.length))el(main,'p','Quand la question d’origine manque, tu peux ouvrir les notes de l’atelier.','srInfo');
  const sequence={count:0};
  for(const unit of units){
    const n=unit.row.index+1;
    const section=el(main,unit.questions.length?'div':'details','','stUnit');
    unit.target=section;
    el(section,unit.questions.length?'p':'summary',
      (unit.questions.length?'Atelier ':'Notes de l’atelier ')+n+' · '+defs[n-1][0],'stSource');
    showStudyReview(el(section,'div'),unit.model,sequence);
  }
  count.textContent=units.length+' atelier'+(units.length>1?'s':'')+' · '+sequence.count+' question'+(sequence.count>1?'s':'');
  const cornell=el(body,'section','','stRecap');
  cornell.id='scCornell';
  el(cornell,'h3','Fiche Cornell');
  el(cornell,'p','Une idée par atelier. Cache les notes pour te rappeler la réponse, puis vérifie-la.','srInfo');
  function hideNotes(hide){
    cornell.classList.toggle('stHidden',hide);
    toggle.textContent=hide?'Afficher les notes':'Masquer les notes';
    toggle.setAttribute('aria-expanded',String(!hide));
  }
  const toggle=button(cornell,'',()=>hideNotes(!cornell.classList.contains('stHidden')));
  toggle.id='scRecall';
  hideNotes(concealed);
  const table=el(cornell,'table');
  table.setAttribute('aria-label','Questions, notes et références');
  const head=el(el(table,'thead'),'tr');
  for(const t of ['Questions et mots-clés','Notes et références'])el(head,'th',t).scope='col';
  const tbody=el(table,'tbody');
  for(const u of units){
    const tr=el(tbody,'tr');
    const cue=el(tr,'th');
    cue.scope='row';
    button(cue,studyExcerpt(u.cue,120),()=>jump(u.target),'stLink');
    const notes=el(tr,'td');
    if(u.reference)el(notes,'small','Réponse de référence');
    el(notes,'span',u.answer?studyExcerpt(u.answer,215):'Voir les notes d’origine.');
    if(u.model.refs.length)el(notes,'small',studyExcerpt(u.model.refs.join(' · '),110));
  }
  const recap=el(cornell,'div','','stSummary');
  el(recap,'h4','Synthèse du sujet');
  // Reuse the saved synthesis and cumulative review in priority. Otherwise
  // sample the beginning, middle and end. Never infer a missing answer.
  let ideas=[12,5,19].map(i=>units.find(u=>u.row.index===i))
    .map(u=>u?.personal||(u?.row.index===19?u.takeaway:null)).filter(Boolean);
  if(!ideas.length){
    const available=units.map(u=>u.takeaway).filter(Boolean);
    ideas=[available[0],available[Math.floor(available.length/2)],available.at(-1)].filter(Boolean);
  }
  if(!ideas.length)el(recap,'p','Aucune synthèse ou réponse personnelle enregistrée.');
  else{
    el(recap,'small','Extraits des réponses et des notes enregistrées');
    for(const item of new Set(ideas))el(recap,'p',studyExcerpt(item,360));
  }
  const map=el(body,'section','','stRecap');
  map.id='scMindMap';
  el(map,'h3','Carte mentale finale');
  el(map,'p','Sélectionne une idée pour retrouver le passage de l’étude.','srInfo');
  const diagram=el(map,'div','','stDiagram');
  el(diagram,'div',group.title,'stRoot');
  const branches=el(diagram,'div','','stBranches');
  const names={'Comprendre':'Les idées clés','Pratiquer':'Dans ma vie','Organiser':'Les liens','Mémoriser':'À retenir','S’évaluer':'Mes progrès'};
  for(const category of new Set(units.map(u=>u.category))){
    const branch=el(branches,'section','','stBranch');
    el(branch,'h4',names[category]||category);
    const list=el(branch,'ul');
    for(const u of units.filter(u=>u.category===category)){
      const leaf=el(list,'li');
      const link=button(leaf,'',()=>jump(u.target),'stLink');
      el(link,'span',studyExcerpt(u.leaf,74));
      el(link,'small','Atelier '+(u.row.index+1)+(u.model.refs[0]?' · '+studyExcerpt(u.model.refs[0],54):''));
    }
  }
  button(map,'↑ Revenir au début',()=>jump(heading));
  for(const [title,target] of [['Questions',main],['Fiche Cornell',cornell],['Carte mentale',map]]){
    button(menu,title,()=>jump(target));
  }
  root.replaceChildren(body);
}
