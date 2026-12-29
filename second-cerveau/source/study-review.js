// Read-only projection of a workshop. The four source fields and interactive
// activities remain the editor's source of truth. Never use a question as a key.
function studySubject(topic,method,index){
  const value=String(topic||'').trim().replace(/^atelier\s+(?:n[°º]\s*)?\d{1,2}(?:\s*\/\s*20)?\s*[-–—:·]\s*/iu,'');
  const isQuestion=/^(?:question|q)\s*\d*\s*[:.\-–—]|\?\s*$/iu.test(value);
  return {title:!value||isQuestion?method:value,question:isQuestion?value:'',number:index+1};
}

// Optional question-only supplements are delivered through the same private
// feed. Match by account (already checked), exact receipt AND method. Never
// associate records by text, date, position in the feed or workshop number alone.
function studyPrompts(item){
  if(!item.title.startsWith('Questions d’origine · '))return null;
  const title=item.title.slice('Questions d’origine · '.length)
    .replace(/\s*·\s*Ateliers?\s+\d+(?:\s*(?:à|[-–—])\s*\d+)?\s*$/iu,'').trim();
  const links=[];
  for(const [index,entry] of Object.entries(item.entries)){
    const fields=entry.answers.map(s=>s.replace(/\r\n?/g,'\n').trim());
    const header=fields[0].match(/^Envoi lié ([a-f0-9-]{36})(?:\n|$)/i);
    if(!header)return null;
    fields[0]=fields[0].slice(header[0].length).trim();
    const prompts=fields.map(()=>[]);
    for(const [i,field] of fields.entries()){
      if(!field)continue;
      for(const line of field.split(/\n(?=Question \d+)/u)){
        const match=line.match(/^Question (\d{1,2})(?: \(phrase ([2-9])\)| \((relance|sans réponse)\))?\n([^\n]+\?)$/u);
        if(!match)return null;
        prompts[i].push({number:Number(match[1]),start:Number(match[2]||1),kind:match[3],text:match[4]});
      }
    }
    if(!prompts.some(group=>group.length))return null;
    links.push({target:header[1],index,prompts,series:{id:item.id,title,user:item.user}});
  }
  return links;
}

function studyInbox(parsed){
  const studies=new Map(),links=[];
  for(const item of parsed){
    const supplement=studyPrompts(item);
    if(supplement)links.push(...supplement);
    else studies.set(item.id,item);
  }
  for(const {target,index,prompts,series} of links){
    const source=studies.get(target);
    if(!source?.entries[index]||source.user!==series.user)continue;
    // Newest valid supplement wins. The received answers are immutable.
    source.annotations??={};
    source.annotations[index]??=prompts;
    source.series??={};
    source.series[index]??=series;
  }
  return studies;
}

// New studies use lines of plain text. Older, unlabelled answers are still
// readable. Only explicit headings start a new block, never punctuation in prose.
function studyLines(value){
  const blocks=[];
  const marker=/^(Question|Réponse|Références(?: bibliques)?|Conclusion(?: proposée)?|Précision|Sujet|[QR](?=\d))(?:[ \t]*(\d{1,3}))?[ \t]*(?:[:：][ \t]*(.*)|[.][ \t]+(.+)|)$/iu;
  for(const line of value.replace(/\r\n?/g,'\n').split('\n')){
    const m=line.match(marker);
    if(m){
      const name=m[1].toLocaleLowerCase('fr').split(' ')[0];
      const tag=name==='q'?'question':name==='r'?'réponse':name;
      blocks.push({tag,number:Number(m[2]||0),label:m[1],text:m[3]||m[4]||''});
    }else if(blocks.length)blocks[blocks.length-1].text+='\n'+line;
    else blocks.push({tag:'note',text:line});
  }
  return blocks.map(b=>({...b,text:b.text.trim()})).filter(b=>b.text||b.tag==='réponse');
}

function studyReview(record,index,def,annotations){
  const subject=studySubject(record.topic,def[0],index);
  const fields=def[4].split('|');
  const sections=[],end=[],refs=[];
  const add=(label,text)=>{if(text)sections.push({label,text})};
  const ask=(text,number,field)=>{
    const q={question:text,number,field,answers:[]};
    sections.push(q);
    return q;
  };
  const separate=[1,11,18].includes(index);
  let pending=subject.question&&!annotations?ask(subject.question,0,0):null;
  for(let i=0;i<4;i++){
    const value=record.answers[i].trim();
    const hints=annotations?.[i];
    const blocks=studyLines(value);
    if(hints?.length){
      // A few summaries contain two consecutive answers. A sentence boundary
      // is used only when it was explicitly identified in the supplement.
      const answer=separate&&i===0&&value.endsWith('?')?record.answers[++i].trim():
        value.replace(/^Question\s*[:：]\s*[^?]+\?\s+/iu,'');
      const starts=[0,...Array.from(answer.matchAll(/[.!?]\s+(?=\p{Lu})/gu),m=>m.index+m[0].length)];
      const prompts=hints.filter(h=>!h.kind);
      let last;
      if(!prompts.length)add(fields[i],answer);
      for(const h of hints){
        if(h.kind==='relance'&&last){(last.followups??=[]).push(h.text);continue}
        last=ask(h.text,h.number,i);
        if(h.kind==='sans réponse')continue;
        const start=starts[h.start-1];
        const next=prompts.find(p=>p.start>h.start);
        const result=start==null?'':answer.slice(start,next?starts[next.start-1]:undefined).trim();
        if(result)last.answers.push(result);
      }
      pending=null;
      continue;
    }
    for(const b of blocks){
      if(b.tag==='sujet'&&!b.text.endsWith('?')){subject.title=b.text;continue}
      if(b.tag==='références'){refs.push(b.text);continue}
      if(b.tag==='conclusion'){end.push({label:b.label,text:b.text});continue}
      if(b.tag==='précision'){add('Précision',b.text);continue}
      if(b.tag==='question'){
        // Some older notes put a prompt and its answer on the very same line.
        const pair=b.text.match(/^([\s\S]*?\?)\s+((?:\p{Lu}[\p{L}-]+ répond\b|Réponse\s*[:：]|Je\s)[\s\S]+)$/u);
        const question=pair?.[1]||b.text;
        if(pending?.question===question&&!pending.number)pending.number=b.number;
        else pending=ask(question,b.number,i);
        if(pair&&pending){pending.answers.push(pair[2]);pending=null}
        continue;
      }
      if(b.tag==='réponse'){
        const target=b.number?sections.find(q=>q.question&&q.number===b.number):pending;
        if(target){if(b.text)target.answers.push(b.text);if(target===pending)pending=null}
        else add(b.number?'Réponse '+b.number:fields[i],b.text);
        continue;
      }
      // The first fields of recall, self-evaluation and pre-test contain a
      // question followed by the answer in field 2. Do not infer other pairs.
      if(i===0&&separate&&b.text.endsWith('?')){
        if(pending?.question!==b.text)pending=ask(b.text,0,i);
      }else if(pending&&(pending.field===i||(pending.field===0&&i===1&&separate))){
        pending.answers.push(b.text);pending=null;
      }else add(fields[i],b.text);
    }
    if(pending&&!(i===0&&separate))pending=null;
  }
  // Keep references inside the original notes as well, including their context.
  const recorded=record.interactiveV44?.bibleReferences;
  if(typeof recorded==='string'&&recorded.trim())refs.push(recorded.trim());
  if(!refs.length){
    const verses=/(?:^|[^\p{L}\d])((?:[123]\s+)?[A-ZÉÈÊÀÎÔÇ][\p{L}’\-]+\s+\d{1,3}:\d{1,3}(?:\s*[-–,]\s*\d{1,3})*)\b/gu;
    for(const value of record.answers)for(const match of value.matchAll(verses))refs.push(match[1]);
  }
  const numbered=sections.filter(s=>s.question&&s.number);
  if(numbered.length>1&&numbered.length===sections.filter(s=>s.question).length){
    numbered.sort((a,b)=>a.number-b.number);
    let k=0;
    sections.forEach((s,i)=>{if(s.question)sections[i]=numbered[k++]});
  }
  return {subject,sections,refs:[...new Set(refs)],end,restored:!!annotations};
}

function showStudyReview(container,model,sequence){
  const fragment=document.createDocumentFragment();
  function el(parent,tag,text,css){
    const node=document.createElement(tag);
    if(css)node.className=css;
    if(text)node.textContent=text;
    parent.append(node);
    return node;
  }
  let n=0;
  if(!sequence&&model.restored)el(fragment,'p','Questions d’origine et réponses résumées lors de l’envoi.','srInfo');
  for(const part of model.sections){
    if(part.question){
      const block=el(fragment,'section','','srQuestion');
      n++;
      el(block,'span','Question '+(sequence?++sequence.count:n),'srKicker');
      el(block,'h4',part.question);
      for(const followup of part.followups||[])el(block,'h4',followup);
      el(block,'span',part.reference?'Réponse de référence':part.answers.length?'Réponse':'Réponse non enregistrée','srKicker');
      for(const text of part.answers)el(block,'p',text);
    }else{
      const note=el(fragment,'section','','srNote');
      el(note,'h4',part.label);
      el(note,'p',part.text);
    }
  }
  if(!sequence&&!n)el(fragment,'p','Les questions d’origine ne figurent pas dans cet envoi. Les notes sont conservées dans leur ordre.','srInfo');
  if(model.refs.length){
    const verses=el(fragment,'section','','srReferences');
    el(verses,'h4','Références bibliques');
    el(verses,'p',model.refs.join(' · '));
  }
  for(const c of model.end){
    const conclusion=el(fragment,'section','','srEnd');
    el(conclusion,'h4',c.label);
    el(conclusion,'p',c.text);
  }
  container.replaceChildren(fragment);
}
