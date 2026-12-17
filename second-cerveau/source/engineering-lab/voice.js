'use strict';
// Dictation edits only the open buffer. No voice command writes a file or publishes code.
const ProjectVoice=(()=>{
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const commands={
    'annule':'undo','annuler':'undo','undo':'undo','retablir':'redo','redo':'redo',
    'apercu':'preview','voir le resultat':'preview','preview':'preview',
    'code':'code','clavier':'keyboard','keyboard':'keyboard',
    'ligne suivante':'next','ligne precedente':'previous','next line':'next','previous line':'previous',
    'effacer la selection':'erase','supprime la selection':'erase','delete selection':'erase',
    'retour arriere':'backspace','backspace':'backspace'
  };
  const symbols={
    'nouvelle ligne':'\n','new line':'\n','a la ligne':'\n','espace':' ','tabulation':'  ',
    'ouvre la parenthese':'(','ferme la parenthese':')','parenthese ouvrante':'(','parenthese fermante':')',
    'ouvre une accolade':'{','ferme une accolade':'}','point virgule':';','deux points':':',
    'virgule':',','point':'.','guillemet':'"','egal':'=','egal strict':'===','vrai':'true','faux':'false'
  };
  function parse(heard){
    const raw=String(heard).trim(),s=fold(raw).replace(/[.!?]$/,'').trim();
    if(Object.hasOwn(commands,s))return {act:commands[s]};
    if(Object.hasOwn(symbols,s))return {act:'insert',arg:symbols[s]};
    let m=s.match(/^(?:(?:va a la |aller a la |go to )?(?:ligne|line))\s+(\d+)$/);
    if(m)return {act:'line',arg:Number(m[1])};
    m=raw.match(/^(?:cherche|chercher|recherche|trouve|find|search for)\s+(.+)$/i);
    if(m)return {act:'find',arg:m[1].trim()};
    m=raw.match(/^(?:remplace(?:r)?(?: la sélection)? par|replace with)\s+(.+)$/i);
    if(m)return {act:'replace',arg:m[1]};
    m=raw.match(/^(?:écris|ecris|écrire|insère|ajoute|write|insert|type)\s+(.+)$/i);
    if(m)return {act:'insert',arg:m[1]};
    return {act:'unknown'};
  }
  return {parse};
})();
if(typeof module!=='undefined')module.exports=ProjectVoice;
