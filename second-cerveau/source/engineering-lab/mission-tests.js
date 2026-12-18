'use strict';
// Run the actual HTML with the same opaque origin and network policy as
// Preview. The project never runs in the editor's or the map's origin.
const ProjectTests=(()=>{
  function suite(expected){
    const port=new MessageChannel();
    parent.postMessage('synapse:probe','*',[port.port2]);
    const send=port.port1.postMessage.bind(port.port1);
    const check=(pass,why)=>{if(!pass)throw Error(why)};

    let failed=false;
    addEventListener('error',()=>{failed=true});
    addEventListener('unhandledrejection',()=>{failed=true});
    addEventListener('load',()=>setTimeout(()=>{
      try{
        const normalized=s=>s.replace(/\s+/g,' ').trim();
        const visible=normalized(document.body.innerText);
        check(visible||document.querySelector('canvas,svg,img,video'),'La page ne présente aucun contenu.');
        if(expected)check(visible.includes(normalized(expected)),'Texte attendu introuvable dans le rendu.');
        check(!failed,'Une erreur JavaScript empêche la validation.');
        send({passed:true});
      }catch(e){send({passed:false,reason:String(e.message).slice(0,135)})}
    },350),{once:true});
  }
  function run(src,expected,width){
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
      const shim='<script>('+suite.toString()+')('+JSON.stringify(expected).replace(/</g,'\\u003c')+')<'+'/script>';
      f.srcdoc=Projects.preview(src).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,m=>m+shim);
      (document.querySelector('#missionPanel[open]')||document.body).append(f);
    });
  }
  return {run};
})();
