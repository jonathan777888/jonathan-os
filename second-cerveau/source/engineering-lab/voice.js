'use strict';
// Only translate known phrases into the same actions as the on-screen controls.
const SpeechLab = (() => {
  const clean=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[’',.…]/g,' ').replace(/\s+/g,' ').trim();
  const words={
    'non':'!', 'not':'!', 'inverse':'!', 'negation':'!', 'point d exclamation':'!',
    'et':'&&', 'and':'&&', 'ou':'||', 'or':'||', 'vrai':'true','faux':'false',
    'plus':'+','moins':'-','minus':'-','fois':'*','times':'*','multiplie par':'*',
    'si':'?','if':'?','point d interrogation':'?', 'sinon':':','else':':','deux points':':',
    'ouvre':'(','open':'(', 'ferme':')','close':')','egal':'===','equals':'===',
    'inferieur ou egal':'<=','superieur ou egal':'>=','inferieur':'<','superieur':'>',
    'less than':'<','greater than':'>','at most':'<=','at least':'>=',
    'zero':'0','un':'1','une':'1','one':'1','deux':'2','two':'2','trois':'3','three':'3'
  };
  const actions={
    'tester':'go','teste':'go','lancer les tests':'go','lance les tests':'go','test':'go','run tests':'go',
    'suite':'go','suivant':'go','continuer':'go','continue':'go','next':'go','valider':'go',
    'effacer':'clear','efface':'clear','efface tout':'clear','clear':'clear','erase':'clear',
    'corrige':'del','supprime':'del','backspace':'del','annuler':'reset','reset':'reset',
    'indice':'hint','hint':'hint','lire':'read','read':'read','dicter':'dictate','dictate':'dictate',
    'gauche':'left','left':'left','droite':'right','right':'right','sortir':'exit','exit':'exit'
  };
  // Touch, numbered speech and both headset views use the same order.
  function quickKeys(task){
    return [...task.vars,...task.keys.filter(k=>k!=='('&&k!==')')];
  }
  function parse(raw,task,options){
    const txt=clean(raw).replace(/[?!:]$/,'').trim();
    if(!txt)return null;
    if(Object.hasOwn(actions,txt))return {act:actions[txt]};
    const numbered=txt.match(/^(choix|option|reponse|answer|touche|key)\s+(\w+)$/);
    if(numbered){
      const pos=Number(Object.hasOwn(words,numbered[2])?words[numbered[2]]:numbered[2])-1;
      const key=['touche','key'].includes(numbered[1]),values=key?quickKeys(task):options;
      if(key&&pos===values.length)return {act:'del'};
      if(Number.isInteger(pos)&&pos>=0&&pos<values.length){
        return key?{act:'insert',arg:values[pos]}:{act:'choice',arg:pos};
      }
      return null;
    }
    const aliases=new Map(Object.entries(words));
    for(const k of [...task.vars,...task.keys,...options.map(String)]){
      aliases.set(clean(k),k);
      aliases.set(clean(k.replace(/([a-z])([A-Z])/g,'$1 $2')),k);
    }
    for(const [n,v] of task.vars.entries()){
      for(const a of n?['variable deux','variable 2','variable two','second variable']:['variable','variable un','variable 1','variable one','first variable'])aliases.set(a,v);
    }
    const replace=/^(ecris|ecrire|write|remplace|replace|mets) /.test(txt);
    let tail=txt.replace(/^(ecris|ecrire|write|remplace|replace|mets|ajoute|insert|add|answer|reponse) /,'');
    const keys=[...aliases.keys()].sort((a,b)=>b.length-a.length),out=[];
    while(tail&&out.length<36){
      const k=keys.find(k=>tail===k||tail.startsWith(k+' '));
      if(!k)return null;
      out.push(aliases.get(k));
      tail=tail.slice(k.length).trim();
    }
    if(tail||!out.length)return null;
    if(options.length){
      const index=options.map(String).indexOf(out.join(' '));
      return index===-1?null:{act:'choice',arg:index};
    }
    const allowed=[...task.keys,...task.vars];
    return out.every(v=>allowed.includes(v))?{act:replace?'replace':'insert',arg:out.join(' ')}:null;
  }
  return {parse,quickKeys};
})();
if(typeof module!=='undefined')module.exports=SpeechLab;
