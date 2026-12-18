'use strict';
// Run the actual HTML with the same opaque origin and network policy as
// Preview. The project never runs in the editor's or the map's origin.
const MissionTests=(()=>{
  function suite(id){
    const port=new MessageChannel();
    parent.postMessage('synapse:probe','*',[port.port2]);
    const send=port.port1.postMessage.bind(port.port1);
    const check=(pass,why)=>{if(!pass)throw Error(why)};
    const byId=k=>document.getElementById(k);
    let failed=false;
    addEventListener('error',()=>{failed=true});
    addEventListener('unhandledrejection',()=>{failed=true});
    addEventListener('load',()=>setTimeout(()=>{
      try{
        if(id==='access'){
          const first=document.querySelector('a[href],button,input:not([type=hidden]),select,textarea,[tabindex="0"]');
          const main=document.querySelector('main');
          check(first?.matches('a[href^="#"]')&&first.textContent.trim()&&main?.id&&
            first.hash==='#'+main.id&&first.getClientRects().length,'Le premier lien doit viser l’identifiant de <main>.');
          check(main.tabIndex===-1&&main.hasAttribute('tabindex'),'Ajoute tabindex="-1" sur <main>.');
          first.focus();check(document.activeElement===first,'Le lien doit recevoir le focus.');
          first.click();
          check(document.activeElement===main,'Le lien doit déplacer le focus vers <main>.');
        }else{
          const button=byId('vr'),right=byId('right'),left=byId('left');
          byId('demo').click();
          check(left.querySelector('[data-moi]')&&right.querySelector('[data-moi]'),'La carte de démonstration doit charger Moi dans les deux vues.');
          const stereo=on=>{
            check(button.getAttribute('aria-pressed')===String(on)&&right.getAttribute('aria-hidden')===String(!on)&&
              (getComputedStyle(right).display!=='none')===on,'Vérifie la vue droite et aria-pressed.');
            const label=on?'Quitter la VR':'Activer la VR';
            check(button.textContent.trim()===label,'Libellé attendu '+(on?'en VR':'en vue simple')+' → '+label);
          };
          stereo(false);button.click();stereo(true);button.click();stereo(false);
          check(left.getAttribute('viewBox')===right.getAttribute('viewBox'),'Les deux cartes doivent être identiques.');
          if(id==='zoom'){
            const width=()=>left.viewBox.baseVal.width;
            const initial=width();
            const zoom=()=>initial/width();
            const near=n=>Math.abs(zoom()-n)<.001;
            byId('plus').click();check(near(1.25),'Garde le premier pas de zoom ×1,25.');
            for(let i=0;i<14;i++)byId('plus').click();
            check(near(3),'Le zoom doit plafonner à ×3.');
            for(let i=0;i<18;i++)byId('minus').click();
            check(near(.75),'Le zoom doit rester à ×0,75 au minimum.');
            byId('fit').click();check(near(1),'« Fit map » doit rétablir ×1.');
          }
        }
        check(!failed,'Une erreur JavaScript empêche la validation.');
        send({passed:true});
      }catch(e){send({passed:false,reason:String(e.message).slice(0,135)})}
    },35),{once:true});
  }
  function run(src,id,width){
    return new Promise((resolve,reject)=>{
      const f=document.createElement('iframe');
      f.setAttribute('sandbox','allow-scripts');
      f.setAttribute('allow',"microphone 'none'; camera 'none'; geolocation 'none'");
      f.referrerPolicy='no-referrer';f.tabIndex=-1;f.setAttribute('aria-hidden','true');
      f.style.cssText='position:fixed;top:0;left:-3000px;height:640px;border:0;width:'+width+'px';
      let channel;
      const timer=setTimeout(()=>end('Délai de test dépassé. Vérifie le script.'),5500);
      function end(error){
        clearTimeout(timer);removeEventListener('message',connect);
        channel?.close();f.remove();
        if(error)reject(Error(error));else resolve();
      }
      function connect(e){
        if(e.source!==f.contentWindow||e.origin!=='null'||e.data!=='synapse:probe'||!e.ports[0])return;
        removeEventListener('message',connect);
        channel=e.ports[0];
        channel.onmessage=({data})=>end(data?.passed===true?'':String(data?.reason||'Échec du test').slice(0,135));
      }
      addEventListener('message',connect);
      const shim='<script>('+suite.toString()+')('+JSON.stringify(id)+')<'+'/script>';
      f.srcdoc=Projects.preview(src).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,m=>m+shim);
      (document.querySelector('#missionPanel[open]')||document.body).append(f);
    });
  }
  async function hash(text){
    if(!crypto.subtle)throw Error('Le calcul SHA-256 nécessite HTTPS ou localhost.');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }
  return {run,hash};
})();
