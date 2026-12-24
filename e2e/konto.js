// Konto, Speicher und Abgleich mit Supabase-Attrappe. Start: node e2e/konto.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const TY={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',woff2:'font/woff2'};
const db={users:{'m@x.de':{pw:'passwort1',id:'u1'},'l@x.de':{pw:'passwort2',id:'u2'}},rows:[],off:0,none:0};let tk=0;const tick=()=>new Date(tk=Math.max(tk+1,Date.now())).toISOString();
async function dev(b,o={}){const c=await b.newContext({viewport:{width:390,height:844},...o});
  await c.route('http://mock.test/**',async r=>{if(db.off)return r.abort();const p=new URL(r.request().url()).pathname.slice(1),q=JSON.parse(r.request().postData()),j=x=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x)});
    if(p==='login'){const u=db.users[q.email];return j(u&&u.pw===q.password?{session:{user:{id:u.id,email:q.email}}}:{error:{message:'Invalid login credentials'}})}
    if(p==='signup')return j(db.users[q.email]?{error:{message:'User already registered'}}:{});
    if(db.none)return j({data:null,error:{message:"Could not find the table 'public.fixum_records' in the schema cache"}});
    if(p==='select')return j({data:db.rows.filter(x=>x.u===q.uid&&x.updated_at>q.gt).sort((a,b)=>a.updated_at<b.updated_at?-1:1).slice(q.a,q.b+1),error:null});
    if(p==='upsert')return j({data:q.rows.map(w=>{let x=db.rows.find(y=>y.u===q.uid&&y.k===w.k);if(!x)db.rows.push(x={u:q.uid});Object.assign(x,w,{updated_at:tick()});return{k:x.k,updated_at:x.updated_at}}),error:null});j({})});
  await c.route('http://fixum.test/**',r=>{let p=new URL(r.request().url()).pathname.slice(1)||'index.html';
    if(p==='config.js')return r.fulfill({contentType:TY.js,body:'window.FIXUM_CONFIG={supabaseUrl:"http://mock.test",supabaseKey:"x"}'});
    let f=path.join(R,p==='vendor/supabase.js'?'e2e/mock-supabase.js':p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});let t=fs.readFileSync(f);if(p==='index.html')t=String(t).replace('https://oguqbnggfoddmdeeyiym.supabase.co','http://mock.test');r.fulfill({contentType:TY[p.split('.').pop()],body:t})});
  const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('JS-FEHLER',e.message)});p.on('console',m=>{if(/Content Security/i.test(m.text())){bad++;console.log(m.text())}});p.on('dialog',d=>d.accept());await p.goto('http://fixum.test/');await p.waitForSelector('nav button');return p}
let bad=0;const ok=(n,x)=>{if(!x)bad++;console.log(x?'ok    ':'FEHLER',n)};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),tab=(p,t)=>p.click(`nav [data-v=${t}]`);
const D=(m,d)=>{const n=new Date(),x=new Date(n.getFullYear(),n.getMonth()-m,d);return`${String(x.getDate()).padStart(2,'0')}.${String(x.getMonth()+1).padStart(2,'0')}.${x.getFullYear()}`};
const file=(ms,extra=[])=>{const L=['IBAN Auftragskonto;Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag;Saldo nach Buchung'];for(const e of extra)L.push(e);for(const m of ms){L.push(`DE001234;${D(m,3)};Müller Vermietung;Miete;-700,00;1000,00`,`DE001234;${D(m,2)};Netflix;Abo;-13,99;1700,00`,`DE001234;${D(m,1)};Firma;Gehalt;2500,00;1713,99`,`DE001234;${D(m,1)};Kiosk;x;-2,00;1`,`DE001234;${D(m,1)};Kiosk;x;-2,00;1`)}return{name:'u.csv',mimeType:'text/csv',buffer:Buffer.from(L.join('\r\n'),'latin1')}};
const load=async(p,f)=>{await tab(p,'konto');await p.setInputFiles('#csv',f);await wait(250)};
const login=async(p,e,w)=>{await tab(p,'konto');await p.fill('#em',e);await p.fill('#pw',w);await p.press('#pw','Enter');await wait(500)};
const fix=async p=>{await tab(p,'fix');return p.$$eval('.li b',x=>x.map(y=>y.textContent))};const count=()=>db.rows.filter(x=>x.u==='u1'&&/^m/.test(x.k)&&!x.deleted).flatMap(x=>x.data).length;
(async()=>{const b=await chromium.launch(),shot=process.env.SHOT;
  const a=await dev(b);ok('leerer Start',/Noch keine Umsätze/.test(await a.innerText('#app')));if(shot)await a.screenshot({path:shot+'k1.png'});
  await a.click('[data-a=demo]');ok('Beispiel',/Hausverwaltung/.test(await a.innerText('#app')));await a.click('[data-a=demoaus]');ok('Beispiel nicht gespeichert',/Noch keine/.test(await a.innerText('#app')));
  await login(a,'m@x.de','falsch');ok('falsches Passwort',/stimmt nicht/.test(await a.innerText('#acct')));if(shot)await a.screenshot({path:shot+'k2.png',fullPage:true});
  await a.click('[data-v=new]');await a.fill('#pw','passwort9');await a.click('#af .btn');await wait(200);ok('Konto gibt es schon (Lumi/armoire)',/schon ein Konto/.test(await a.innerText('#acct')));
  await load(a,file([1,2,3,4]));ok('ohne Konto geladen',(await fix(a)).length===2);ok('nichts übertragen',!db.rows.length);
  await a.reload();await a.waitForSelector('nav button');await wait(200);ok('nach Neustart noch da',(await fix(a)).length===2);
  await load(a,file([1,2,3,4]));ok('gleiche Datei: nichts doppelt',/Keine neuen/.test(await a.innerText('#msg')));
  await login(a,'m@x.de','passwort1');await wait(300);ok('hochgeladen',count()===20);if(shot)await a.screenshot({path:shot+'k3.png',fullPage:true});
  const c=await dev(b,{colorScheme:'dark'});await login(c,'m@x.de','passwort1');await wait(300);ok('zweites Gerät hat alles',(await fix(c)).length===2);
  db.off=1;await load(a,file([1],[`DE001234;${D(1,9)};Bäcker A;x;-3,00;5`]));await wait(1500);db.off=0;
  await load(c,file([1],[`DE001234;${D(1,10)};Bäcker B;x;-4,00;6`]));await wait(1700);await tab(a,'konto');await a.click('[data-a=sync]');await wait(500);await tab(c,'konto');await c.click('[data-a=sync]');await wait(500);
  ok('gleichzeitig geändert: beide Buchungen da, keine doppelt',count()===22);
  await tab(c,'fix');await c.click('[data-a=new]');await c.fill('#nn','Garage');await c.fill('#na','35');await c.click('#nf .btn');await wait(1700);await tab(a,'konto');await a.click('[data-a=sync]');await wait(500);ok('eigene Kosten auf anderem Gerät',(await fix(a)).includes('Garage'));
  const n=db.rows.length,t=db.rows.map(x=>x.updated_at).join();for(const p of[a,c,a]){await tab(p,'konto');await p.click('[data-a=sync]');await wait(300)}ok('Ruhe nach Abgleich',t===db.rows.map(x=>x.updated_at).join());
  db.none=1;await a.click('[data-a=sync]');await wait(400);ok('Hinweis ohne Tabelle',/noch nicht eingerichtet/.test(await a.innerText('#acct')));db.none=0;await a.click('[data-a=sync]');await wait(400);
  await a.click('[data-a=outask]');if(shot)await a.screenshot({path:shot+'k4.png'});await a.click('[data-v=weg]');await wait(300);await tab(a,'start');ok('Abmelden entfernt lokal',/Noch keine/.test(await a.innerText('#app')));ok('Cloud bleibt',count()===22);
  await login(a,'l@x.de','passwort2');await tab(a,'start');ok('anderes Konto sieht nichts',/Noch keine/.test(await a.innerText('#app')));
  await load(a,file([1,2,3]));await wait(1500);await tab(a,'konto');await a.click('[data-a=outask]');await a.click('[data-a=out]:not([data-v])');await wait(300);
  await login(a,'m@x.de','passwort1');await wait(500);ok('Kontowechsel: Daten nicht vermischt',(await fix(a)).includes('Garage')&&count()===22);
  await tab(a,'konto');await a.click('[data-a=delask]');await a.click('[data-a=del]');await wait(1700);ok('Löschen in der Cloud',count()===0&&db.rows.filter(x=>x.u==='u2'&&!x.deleted).length>0);
  await tab(c,'konto');await c.click('[data-a=sync]');await wait(500);await tab(c,'start');ok('Löschen auf anderem Gerät',/Noch keine/.test(await c.innerText('#app')));
  await tab(c,'konto');await c.click('[data-v=legal]');ok('Datenschutz',/Frankfurt/.test(await c.innerText('#app')));
  for(const w of[320,390,900])for(const x of['start','fix','tx','konto']){await c.setViewportSize({width:w,height:800});await tab(c,x);if(await c.evaluate(()=>document.documentElement.scrollWidth>innerWidth))ok('Breite '+w+x,false)}
  console.log(bad?bad+' Fehler':'Alles in Ordnung');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
