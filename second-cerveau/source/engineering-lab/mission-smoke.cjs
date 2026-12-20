// Browser regression test for the generated lab. Only serve the test and the
// self-contained workspace on a disposable loopback origin, never user data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const http=require('node:http'),{spawn,spawnSync}=require('node:child_process');
module.exports=function smoke(lab,synapse){
  const chrome=['google-chrome','chromium','chromium-browser'].find(bin=>
    spawnSync(bin,['--version'],{timeout:3000}).status===0);
  if(!chrome){console.log('Browser check skipped: no Chrome available');return}
  const page=fs.readFileSync(path.join(__dirname,'mission-smoke.html'));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'synapse-smoke-'));
  let browser,timer,finished=false,started=false;
  const server=http.createServer((req,res)=>{
    const pathname=req.url.split('?')[0];
    if(req.method==='POST'&&['/pass','/fail'].includes(pathname)){
      let output='';
      req.on('data',chunk=>{if(output.length<1800)output+=chunk});
      req.on('end',()=>{res.end();end(pathname==='/pass',output)});
      return;
    }
    res.setHeader('Content-Type','text/html; charset=utf-8');
    if(pathname==='/'){started=true;res.end(page)}
    else if(pathname==='/mes-projets.html')res.end(lab);
    else if(pathname==='/map.js'){res.setHeader('Content-Type','text/javascript');res.end(synapse)}
    else if(pathname==='/index.html')res.end(`<!doctype html><meta charset="utf-8">
      <div class="app"><nav class="tabs"><button data-page="learning" class="tab">Apprentissage</button></nav>
      <section class="page" id="page-learning"><input id="learnTopic"><textarea id="learnPractice"></textarea></section></div>
      <script>
      document.querySelector('.tab').onclick=()=>{
        document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-learning'));
      };
      </script><script src="/map.js" defer></script>`);
    else if(pathname==='/blank')res.end('<!doctype html><title>Test</title>');
    else{res.statusCode=404;res.end()}
  });
  function end(ok,message){
    if(finished)return;
    finished=true;clearTimeout(timer);server.close();server.closeAllConnections();
    console.log('Desk browser check:',message);
    if(!started&&!ok)console.warn('::warning::Project browser test unavailable. Node checks ran separately.');
    if(started&&!ok)process.exitCode=1;
    // Kill only the isolated Chrome process group started by this test.
    if(browser?.pid){try{process.kill(-browser.pid,'SIGTERM')}catch(e){if(e.code!=='ESRCH')browser.kill()}}
  }
  server.listen(0,'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/';
    browser=spawn(chrome,['--headless=new','--autoplay-policy=no-user-gesture-required','--disable-gpu','--no-first-run','--disable-background-networking',
      '--disable-dev-shm-usage','--user-data-dir='+dir,url],{stdio:'ignore',detached:true});
    browser.on('error',()=>end(false,'Chrome unavailable'));
    browser.on('close',(code,signal)=>{
      end(false,'Chrome stopped before results · '+(signal||code));
      // Chrome subprocesses can flush the disposable profile just after the parent closes.
      // A disposable CI profile is not part of the application or test verdict.
      // Keep actual test failures fatal; a runner-only cleanup race is a warning.
      try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:6,retryDelay:100})}catch(e){if(!['ENOTEMPTY','EBUSY','EPERM'].includes(e.code))throw e;console.warn('::warning::Disposable Chromium profile cleanup deferred to runner: '+e.code)}
    });
    timer=setTimeout(()=>end(false,'Timeout'),35000);
  });
};
