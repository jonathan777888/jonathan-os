// Build the existing full V52 app from its source fragments without replacing it.
const fs=require('node:fs'),path=require('node:path');
const root=__dirname,out=path.join(root,'dist');fs.mkdirSync(out,{recursive:true});
const dir=path.join(root,'source');
const parts=fs.readdirSync(dir).filter(x=>/^part-.*\.txt$/.test(x)).sort();
let html=parts.map(p=>fs.readFileSync(path.join(dir,p),'utf8')).join('');
if(!html.includes('</body></html>')||!html.includes('cloudSyncV52'))throw Error('Incomplete V52 app');
html=html.replace("const REDIRECT_URL='https://jonathan777888.github.io/jonathan-os/';","const REDIRECT_URL=location.origin+'/';");
html=html.replace('</body></html>', '<script src="./spiritual-ladder.js?v=chemin1" defer><\\/script></body></html>'.replace('<\\/script>','</script>'));
// Keep the original V52 app as the home page, without any extra login gate.
fs.writeFileSync(path.join(out,'index.html'),html);
fs.writeFileSync(path.join(out,'app.html'),html);
fs.writeFileSync(path.join(out,'local.html'),html);
fs.copyFileSync(path.join(root,'transfer.html'),path.join(out,'transfer.html'));
for(const file of ['challenge-40-days.js','spiritual-ladder.js'])fs.copyFileSync(path.join(root,file),path.join(out,file));
console.log('Built original Second Cerveau V52:',parts.length,'parts,',html.length,'bytes');

const cheminTargets=new Set([out]);
if(process.argv[2]==='public')cheminTargets.add(path.resolve('public'));
for(const dest of cheminTargets){
 fs.mkdirSync(dest,{recursive:true});
 fs.copyFileSync(path.join(root,'mon-chemin.html'),path.join(dest,'mon-chemin.html'));
 const home=path.join(dest,'index.html');
 if(!fs.existsSync(home))continue;
 const link=`<script>(()=>{function mount(){
 const card=document.getElementById('spiritualLadderCard')||document.getElementById('combatDaysCard');
 if(!card||document.getElementById('monCheminLink'))return;
 const a=document.createElement('a');a.id='monCheminLink';a.href='./mon-chemin.html';
 a.textContent='Mon chemin  ›  Journal personnel';
 a.style.cssText='display:block;background:#15584e;color:white;padding:16px;border-radius:16px;margin:14px 0;font:600 17px system-ui';
 card.insertAdjacentElement(card.id==='combatDaysCard'?'afterend':'beforebegin',a);
 }mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true})})();</script>`;
 const page=fs.readFileSync(home,'utf8');
 fs.writeFileSync(home,page.replace(/<\/body>\s*<\/html>\s*$/i,()=>link+'</body></html>'));
}
