// Artwork catalogue only. Award eligibility and all account data stay with Synapse.
(()=>{
 'use strict';
 const art=[
  'Cubes entre accolades','Casque de réalité virtuelle','Coureur en direction d’une étoile','Main qui sème',
  'Enveloppe et stylo','Poignée de main','Premiers pas','Sablier',
  'Escalier en spirale','Bouclier au lion','Sommet et drapeau','Livre ouvert',
  'Épi de blé','Engrenages','Boussole','Arbre aux feuilles d’or'
 ];
 // Short excerpts from the French New World Translation. Each link opens the source chapter.
 const texts=[
  ['Proverbes 21:5','Assurément, les projets de l’homme appliqué mènent à la réussite','proverbes/21',20021005],
  ['Galates 5:22-23','le fruit de l’esprit est amour, joie, paix, patience, bienveillance, bonté, foi, douceur, maîtrise de soi','galates/5',48005022],
  ['Philippiens 3:14','je poursuis ma course vers le but pour recevoir le prix','philippiens/3',50003014],
  ['Ecclésiaste 11:6','Sème tes graines le matin et ne laisse pas reposer ta main jusqu’au soir','Ecclésiaste/11',21011006],
  ['Proverbes 14:23','Tout travail soutenu procure des bienfaits','proverbes/14',20014023],
  ['Ecclésiaste 4:9','Deux valent mieux qu’un parce qu’ils ont une belle récompense pour leur dur travail.','Ecclésiaste/4',21004009],
  ['Zacharie 4:10','Car qui a méprisé l’époque où les choses ont commencé modestement ?','zacharie/4',38004010],
  ['Galates 6:9','Ne renonçons donc pas à faire ce qui est excellent','galates/6',48006009],
  ['1 Timothée 4:15','pour que tes progrès soient évidents pour tous.','1-Timothée/4',54004015],
  ['Jacques 1:4','Mais laissez l’endurance accomplir son travail','jacques/1',59001004],
  ['Proverbes 2:6','Car Jéhovah lui-même donne la sagesse','proverbes/2',20002006],
  ['Proverbes 22:4','Le résultat de l’humilité et de la crainte de Jéhovah, ce sont la richesse, la gloire et la vie.','proverbes/22',20022004],
  ['Proverbes 14:15','l’homme prudent surveille chacun de ses pas','proverbes/14',20014015],
  ['Luc 16:10','Celui qui est fidèle dans les toutes petites choses est fidèle aussi dans les grandes','luc/16',42016010],
  ['Philippiens 2:4','et ne recherchez pas seulement vos propres intérêts, mais aussi les intérêts des autres','philippiens/2',50002004]
 ];
 const milestones={1:[9,1],5:[10,9],10:[11,10],20:[12,11],30:[13,0]};
 const local=new Map([['Premier petit pas',[6,6]],['Régularité',[7,7]],['Amélioration continue',[8,8]],['Discernement',[14,12]],['Souci du détail',[15,13]],['Prévenance',[3,14]],['Amélioration vérifiée',[13,0]]]);
 function match(row){
  if(row.required)return milestones[row.required]||null;
  if(local.has(row.name))return local.get(row.name);
  const ref=String(row.verse||row.ref||'').trim().replace(/[–—]/g,'-');
  const i=texts.findIndex(([key])=>ref===key||ref.startsWith(key+' '));
  return i<0?null:[i<=8?i:14,i];
 }
 function photo(row){
  const pair=match(row);
  if(!pair)return null;
  const [i]=pair,el=document.createElement('span');
  el.className='st-art';el.setAttribute('role','img');el.setAttribute('aria-label',art[i]);
  el.style.backgroundPosition=(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';
  if(row.name==='Amélioration vérifiée'||row.name==='Prévenance'){
   let hue=49;for(const c of String(row.title||''))hue=(hue*31+c.codePointAt(0))%307;
   el.style.filter='hue-rotate('+hue+'deg)';
  }
  return el;
 }
 function decorate(card,row,old,vr=false){
  const pair=match(row);if(!pair||card.dataset.artwork)return;
  const image=photo(row),[ref,excerpt,path,verse]=texts[pair[1]];
  const group=document.createElement('div'),copy=document.createElement('div');
  const link=document.createElement(vr?'strong':'a'),words=document.createElement('div');
  group.className='st-pair';copy.className='st-copy';
  link.textContent=ref+' · TMN';
  if(!vr){
   const version=[3,5,6,8,9].includes(pair[1])?'nwt':'bible-d-etude';
   link.href='https://www.jw.org/fr/bibliothèque/bible/'+version+'/livres/'+path+'/#v'+verse;
   link.target='_blank';link.rel='noopener noreferrer';link.title='Lire le passage dans la Traduction du monde nouveau';
  }
  words.textContent='« '+excerpt+' »';copy.append(link,words);group.append(image,copy);
  if(old)old.replaceWith(group);else card.append(group);
  card.dataset.artwork=String(pair[0]);
 }
 window.SynapseArt={decorate,photo,match};
})();
