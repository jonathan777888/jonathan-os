'use strict';
const Projects = (() => {
  const vr = Object.freeze({
    name:'Synapse VR 2D', repo:'jonathan777888/jonathan-os',
    branch:'feature/synapse-vr-2d', path:'second-cerveau/vr-2d/index.html'
  });
  const LIMIT=1024*1024;
  const key=p=>JSON.stringify([p.repo,p.branch,p.path]);
  const base=s=>s.split('/').pop();
  const parent=s=>s.split('/').slice(0,-1).join('/');
  const esc=s=>s.split('/').map(encodeURIComponent).join('/');
  const html=path=>/\.html?$/i.test(path);
  const valid=s=>typeof s==='string'&&s.length<1500&&!/[\x00-\x1f\\]/.test(s)&&
    (!s||s.split('/').every(x=>x&&x!=='.'&&x!=='..'));
  function checked(p){
    if(!p||!/^[-\w.]+\/[-\w.]+$/.test(p.repo)||!valid(p.repo)||!valid(p.branch)||!valid(p.path))
      throw Error('Vérifie le dépôt, la branche et le fichier.');
    return {repo:p.repo,branch:p.branch,path:p.path,name:String(p.name||base(p.repo)).slice(0,100)};
  }
  function parse(input,ref=''){
    const err='Colle le lien GitHub public d’un dépôt ou d’un fichier.';
    let url;
    try{url=new URL(input.trim())}catch{throw Error(err)}
    if(url.origin!=='https://github.com'||url.username||url.password||url.search)throw Error(err);
    const [owner,repo,type,...tail]=url.pathname.replace(/\/+$/,'').slice(1).split('/').map(decodeURIComponent);
    if(!owner||!repo||(type&&type!=='blob'))throw Error(err);
    const rest=tail.join('/');
    let branch=ref.trim(),path='';
    if(type==='blob'){
      branch=branch||tail[0]||'';
      if(!rest.startsWith(branch+'/'))throw Error('Précise le nom complet de la branche.');
      path=rest.slice(branch.length+1);
      if(!path)throw Error(err);
      // A public file URL can include unescaped slashes in the branch name.
      if(!ref&&owner+'/'+repo===vr.repo&&rest===vr.branch+'/'+vr.path)return vr;
    }
    return checked({repo:owner+'/'+repo.replace(/\.git$/,''),branch,path});
  }
  const site=p=>'https://github.com/'+esc(p.repo)+(p.path?'/blob/'+esc(p.branch||'HEAD')+'/'+esc(p.path):
    p.branch?'/tree/'+esc(p.branch):'');
  const raw=p=>'https://raw.githubusercontent.com/'+esc(p.repo)+'/'+esc(p.branch||'HEAD')+'/'+esc(p.path);
  const contents=(p,path)=>'https://api.github.com/repos/'+esc(p.repo)+'/contents/'+esc(path)+
    (p.branch?'?ref='+encodeURIComponent(p.branch):'');
  function checkText(t){
    if(typeof t!=='string'||t.includes('\0'))throw Error('Choisis un fichier texte en UTF-8.');
    if(new TextEncoder().encode(t).length>LIMIT)throw Error('Choisis un fichier texte de 1 Mo ou moins.');
    return t;
  }
  async function readBytes(stream){
    if(stream.size>LIMIT||Number(stream.headers?.get('content-length'))>LIMIT)throw Error('Ce fichier dépasse 1 Mo.');
    const reader=(typeof stream.stream==='function'?stream.stream():stream.body).getReader();
    const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
    let text='',size=0;
    try{
      for(;;){
        const {value,done}=await reader.read();
        if(done)break;
        size+=value.length;
        if(size>LIMIT)throw Error('Ce fichier dépasse 1 Mo.');
        text+=decoder.decode(value,{stream:true});
      }
      return checkText(text+decoder.decode());
    }catch(e){
      try{await reader.cancel()}catch{}
      if(e instanceof TypeError)throw Error('Choisis un fichier texte en UTF-8.');
      throw e;
    }
  }
  async function request(url,signal,headers={}){
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal,headers});
    if(!r.ok)throw Error([403,429].includes(r.status)?'Limite GitHub atteinte. Réessaie plus tard.':
      'Fichier introuvable. Vérifie le lien et la branche du dépôt public.');
    return r;
  }
  async function directory(p,path,signal){
    checked(p);
    if(!valid(path))throw Error('Dossier introuvable.');
    const entries=await (await request(contents(p,path),signal)).json();
    if(!Array.isArray(entries))throw Error('Ce lien ne désigne pas un dossier.');
    return entries.filter(e=>['file','dir'].includes(e.type)&&valid(e.path)&&parent(e.path)===path)
      .sort((a,b)=>a.type.localeCompare(b.type)||a.name.localeCompare(b.name,'fr'));
  }
  async function source(p,signal){
    const file=checked(p);
    let response;
    try{response=await request(raw(file),signal)}
    catch(error){
      if(signal.aborted)throw error;
      // Some networks block the raw host. Read the same file via the Contents API.
      response=await request(contents(file,file.path),signal,{Accept:'application/vnd.github.raw+json'});
    }
    return readBytes(response);
  }
  const normal=t=>t.replace(/\r\n?/g,'\n');
  function encodeEdited(original,edit){
    if(normal(original)===edit)return original;
    return original.includes('\r\n')?edit.replace(/\n/g,'\r\n'):edit;
  }
  function find(text,term,start){
    if(!term)return null;
    const clean=term.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
    const re=new RegExp(clean,'gi');
    re.lastIndex=start;
    const m=re.exec(text)||re.exec(text);
    return m?[m.index,m.index+m[0].length]:null;
  }
  function line(text,n){
    const lines=text.split('\n');
    if(!Number.isInteger(n)||n<1||n>lines.length)return null;
    const start=n===1?0:lines.slice(0,n-1).join('\n').length+1;
    return [start,start+lines[n-1].length];
  }
  function preview(text){
    const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'";
    return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+
      text.replace(/^\s*<!doctype html\s*>/i,'');
  }
  return {vr,key,parse,checked,base,parent,site,raw,contents,html,source,directory,readBytes,checkText,
    normal,encodeEdited,find,line,preview,LIMIT};
})();
if(typeof module!=='undefined')module.exports=Projects;
