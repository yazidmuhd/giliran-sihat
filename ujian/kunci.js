// Kunci kata laluan (middleware.js). Kata laluan di sini rekaan untuk ujian sahaja. Jalankan: node ujian/kunci.js
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const FAIL=path.join(__dirname,'../middleware.js'),SITE=path.join(__dirname,'../'),PWA=true,LAMAN=["/"];
const T={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'},KATA='ujian-sahaja-123',bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
(async()=>{
 const mw=(await import('data:text/javascript;base64,'+fs.readFileSync(FAIL).toString('base64'))).default;let kunci=true;
 const s=http.createServer(async(q,r)=>{const b=[];for await(const x of q)b.push(x);
  if(kunci){const o=await mw(new Request('http://localhost:'+s.address().port+q.url,{method:q.method,headers:q.headers,body:b.length?Buffer.concat(b):undefined}));
   if(o.headers.get('x-middleware-next')!=='1'){r.writeHead(o.status,Object.fromEntries(o.headers));return r.end(Buffer.from(await o.arrayBuffer()))}}
  let f=path.join(SITE,new URL(q.url,'http://x').pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)&&fs.existsSync(f+'.html'))f+='.html';if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 await new Promise(d=>s.listen(0,'localhost',d));const U='http://localhost:'+s.address().port,g=(p,o={})=>fetch(U+p,{redirect:'manual',...o}),hantar=(p,k,h={})=>g(p,{method:'POST',body:new URLSearchParams({password:k}),headers:h});
 const semua=[...LAMAN,'/index.html','/index.html?lang=en','/tiada-langsung','/app.js','/middleware.js'];
 delete process.env.DEMO_PASSWORD;
 for(const p of semua)ok((await g(p)).status===401,'tanpa pemboleh ubah mesti terkunci: '+p);
 for(const k of ['','undefined',KATA])ok(!(await hantar('/',k)).headers.get('set-cookie'),'tanpa pemboleh ubah tiada kuki: '+k);
 // Suis DEMO_LOCK: hanya 'off' membuka demo, sama ada kata laluan ditetapkan atau tidak.
 for(const kata of ['',KATA]){process.env.DEMO_PASSWORD=kata;
  process.env.DEMO_LOCK='off';for(const p of LAMAN){const r=await g(p);ok(r.status===200,'suis off mesti membuka: '+p)}
  for(const v of ['','on','OFF','0','false']){process.env.DEMO_LOCK=v;ok((await g('/')).status===401,'hanya off membuka: '+v)}
  delete process.env.DEMO_LOCK;ok((await g('/')).status===401,'tanpa suis mesti terkunci')}
 process.env.DEMO_PASSWORD=KATA;
 for(const p of semua){const r=await g(p),t=await r.text();ok(r.status===401,'terkunci: '+p);ok(!t.includes(KATA),'kata laluan bocor: '+p);ok(r.headers.get('cache-control')==='no-store','tidak boleh disimpan: '+p)}
 for(const k of ['',KATA+'x',KATA.slice(0,-1),KATA.toUpperCase(),'x'.repeat(5000)]){const r=await hantar('/',k);ok(r.status===401&&!r.headers.get('set-cookie'),'kata laluan salah diterima: '+k.slice(0,20))}
 const r=await hantar('/?lang=en',KATA),c=r.headers.get('set-cookie')||'';ok(r.status===303&&r.headers.get('location')==='/?lang=en','balik ke halaman yang sama');
 for(const x of ['HttpOnly','Secure','SameSite=Lax','Path=/'])ok(c.includes(x),'kuki perlu '+x);ok(!c.includes(KATA),'kata laluan dalam kuki');
 ok(!/^(\/\/|\/\\|https?:)/.test((await hantar('//contoh.test/x',KATA)).headers.get('location')||''),'balik ke laman luar');
 const kuki=c.split(';')[0],[nama,nilai]=kuki.split('='),[masa,tanda]=nilai.split('.');
 for(const p of LAMAN)ok((await g(p,{headers:{cookie:'a=1; '+kuki}})).status===200,'terbuka dengan kuki: '+p);
 for(const v of ['1','',(+masa+999)+'.'+tanda,masa+'.'+'0'.repeat(64),'1000000000.'+tanda])ok((await g('/',{headers:{cookie:nama+'='+v}})).status===401,'kuki palsu diterima: '+v.slice(0,20));
 {const asal=Date.now;Date.now=()=>asal()+8*864e5;ok((await g('/',{headers:{cookie:kuki}})).status===401,'kuki lama masih diterima');Date.now=asal}
 process.env.DEMO_PASSWORD='lain-sekali-456';ok((await g('/',{headers:{cookie:kuki}})).status===401,'tukar kata laluan mesti mengunci semula');process.env.DEMO_PASSWORD=KATA;
 const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:800}}),p=await x.newPage();
 // Fon dan ikon luar tidak diperlukan di sini, dan menunggunya melambatkan ujian.
 await x.route(u=>u.hostname!=='localhost',q=>q.abort());
 await p.goto(U+LAMAN[0]+'?lang=en#ujian');ok(await p.getAttribute('html','lang')==='en','Bahasa Inggeris');
 await p.click('#lh');ok(await p.getAttribute('#pw','type')==='text','butang tunjuk');
 await p.fill('#pw','salah');await p.click('.bk');await p.waitForFunction(()=>document.querySelector('#er').textContent);ok(/not right/.test(await p.innerText('#er')),'mesej salah');
 await p.fill('#pw',KATA);await p.press('#pw','Enter');await p.waitForFunction(()=>!document.querySelector('#pw')&&document.body?.innerText.length>50,null,{timeout:15000}).catch(()=>bad.push('demo tidak terbuka'));
 const m=await(await b.newContext({viewport:{width:320,height:640}})).newPage();await m.goto(U+'/');ok(await m.getAttribute('html','lang')==='ms','Melayu dahulu');ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'terkeluar pada 320');await m.click('#bh');await m.waitForURL(/lang=en/);
 const n=await(await b.newContext({javaScriptEnabled:false})).newPage();await n.goto(U+LAMAN[0],{waitUntil:'domcontentloaded'});await n.fill('#pw',KATA);await n.click('.bk',{noWaitAfter:true});await n.waitForSelector('#pw',{state:'detached',timeout:15000}).catch(()=>bad.push('tanpa JavaScript'));
 if(PWA){
  // Pelawat lama: demo pernah dibuka tanpa kunci, jadi satu salinan tersimpan dalam pelayar.
  for(const f of ['/manifest.webmanifest','/icons/icon.svg'])ok((await g(f)).status===200,'ikon dan manifest mesti terbuka: '+f);
  const sw=await(await g('/sw.js')).text();ok(sw.includes('unregister')&&!sw.includes('VERSION'),'sw.js terkunci mesti memadam salinan');
  ok((await(await g('/sw.js',{headers:{cookie:kuki}})).text()).includes('VERSION'),'sw.js sebenar selepas masuk');
  const y=await b.newContext();await y.route(u=>u.hostname!=='localhost',q=>q.abort());const z=await y.newPage(),simpan=()=>z.evaluate(async()=>[(await caches.keys()).length,(await navigator.serviceWorker.getRegistrations()).length].join());
  kunci=false;await z.goto(U+'/',{waitUntil:'domcontentloaded'});await z.waitForFunction(async()=>(await caches.keys()).length&&navigator.serviceWorker.controller,null,{timeout:15000}).catch(()=>bad.push('salinan lama tidak dibuat'));
  kunci=true;await z.goto(U+'/',{waitUntil:'domcontentloaded'});ok(await z.locator('#pw').count(),'salinan lama melepasi kunci');await z.waitForTimeout(1200);ok(await simpan()==='0,0','salinan lama belum dipadam: '+await simpan());
  await y.setOffline(true);await z.goto(U+'/').then(()=>bad.push('salinan lama terbuka tanpa internet')).catch(()=>{});
 }
 await b.close();s.close();console.log(bad.length?bad:'lulus');process.exit(bad.length?1:0)})();
