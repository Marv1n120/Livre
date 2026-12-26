// Bankverbindung in der App, Server-Funktion nachgebaut (die echte prüft supabase/functions/bank/test.ts). Start: node e2e/bank.js
const {chromium,dev:dev0,db}=require('./lib'),dev=(b,o={})=>dev0(b,{...o,bad:()=>bad++});
let bad=0;const ok=(n,x)=>{if(!x)bad++;console.log(x?'ok    ':'FEHLER',n)};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),tab=(p,t)=>p.click(`nav [data-v=${t}]`),txt=(p,s='#app')=>p.innerText(s);
const T=n=>{const x=new Date(Date.now()-n*864e5);return x.toISOString().slice(0,10)},de=s=>s.split('-').reverse().join('.');
const login=async(p,e='m@x.de',w='passwort1')=>{await tab(p,'konto');await p.fill('#em',e);await p.fill('#pw',w);await p.press('#pw','Enter');await wait(600)};
const APP='11111111-2222-3333-4444-555555555555',PEM='-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----\n';
const f={key:0,sid:'',until:'',err:'',tx:[],bal:900,calls:[],n:0};
const info=()=>({key:!!f.key,bank:f.sid?'Volksbank Musterstadt eG':'',sid:f.sid,until:f.sid?f.until:null,accounts:f.sid?['1234']:[]});
db.bank=async r=>{const q=JSON.parse(r.request().postData()),au=r.request().headers().authorization,j=x=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x)});f.calls.push(q);
  if(q.go!=='cb'&&!au)return j({error:'login'});if(f.err&&q.go!=='status')return j({error:f.err});
  if(q.go==='status')return j(info());if(q.go==='key'){f.key=q;return j(info())}
  if(q.go==='banks')return j({banks:['Sparkasse Test','Volksbank Andernort eG','Volksbank Musterstadt eG']});
  if(q.go==='start')return j({url:'http://fixum.test/?state=abc&code=xyz'});
  if(q.go==='cb'){if(q.state!=='abc')return j({error:'state'});f.sid='s'+(++f.n);f.until=new Date(Date.now()+170*864e5).toISOString();return j({ok:1,n:1})}
  if(q.go==='off'){f.sid='';if(q.all)f.key=0;return j({ok:1,key:!!f.key})}
  if(q.go==='fetch')return j({t:f.tx.filter(x=>!q.from||x.d>=q.from),bals:{k1234:{b:f.bal,d:T(0)}},miss:0,...info()})};
const months=()=>db.rows.filter(x=>x.u==='u1'&&/^m\//.test(x.k)&&!x.deleted).flatMap(x=>x.data),fetches=()=>f.calls.filter(c=>c.go==='fetch').length;
(async()=>{const b=await chromium.launch(),shot=process.env.SHOT,pic=async(p,n)=>shot&&p.screenshot({path:shot+n+'.png',fullPage:!/d$/.test(n)});
  const a=await dev(b);await tab(a,'konto');ok('abgemeldet: Hinweis',/Melde dich dafür zuerst an/.test(await txt(a,'#bank')));
  // Datei vor der Bank: andere Schreibweise, eine Buchung einen Tag daneben
  const L=['IBAN Auftragskonto;Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag;Saldo nach Buchung',`DE001234;${de(T(2))};REWE MARKT 123;Einkauf;-20,00;950,00`,`DE001234;${de(T(2))};REWE MARKT 123;Einkauf;-20,00;970,00`,`DE001234;${de(T(5))};Netflix International;Abo;-13,99;990,00`,`DE001234;${de(T(40))};Firma;Gehalt;2500,00;1000,00`];
  await login(a);await a.setInputFiles('#csv',{name:'u.csv',mimeType:'text/csv',buffer:Buffer.from(L.join('\n'))});await wait(1700);ok('Datei geladen',months().length===4);
  await tab(a,'konto');ok('noch nicht eingerichtet: Einrichten',/Einrichten/.test(await txt(a,'#bank')));await pic(a,'b1');
  await a.click('[data-a=bkkey]');await pic(a,'b2d');await a.setInputFiles('#bkf',{name:'foto.txt',mimeType:'text/plain',buffer:Buffer.from('hallo')});await wait(200);ok('falsche Datei',/keine Schlüsseldatei/.test(await txt(a,'#bkm')));
  await a.setInputFiles('#bkf',{name:'schluessel.pem',mimeType:'text/plain',buffer:Buffer.from(PEM)});await wait(200);ok('Nummer fehlt',await a.isVisible('#bka')&&!f.key);
  f.err='inactive';await a.setInputFiles('#bkf',{name:APP+' (1).pem',mimeType:'text/plain',buffer:Buffer.from(PEM)});await wait(300);ok('nicht freigeschaltet: Hinweis',/linking accounts/.test(await txt(a,'#bkm')));f.err='';
  await a.setInputFiles('#bkf',{name:APP+' (1).pem',mimeType:'text/plain',buffer:Buffer.from(PEM)});await wait(500);ok('Schlüssel übergeben, Nummer aus dem Dateinamen',f.key.app===APP);
  ok('Schlüssel bleibt nicht auf dem Gerät',!(await a.evaluate(async()=>JSON.stringify([localStorage,await new Promise(r=>{const q=indexedDB.open('fixum',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').getAll();g.onsuccess=()=>r(g.result)}})]))).includes('PRIVATE'));
  await a.fill('#bkq','muster volks');ok('Bank suchen',await a.locator('#bkl .li').count()===1);await pic(a,'b3d');
  f.tx=[{d:T(1),n:'PayPal Europe',a:-9.5,p:'Ihr Einkauf bei Blumenladen, Ref 1'},{d:T(2),n:'REWE',a:-20,p:'Kartenzahlung'},{d:T(2),n:'REWE',a:-20,p:'Kartenzahlung'},{d:T(4),n:'NETFLIX',a:-13.99},{d:T(40),n:'Firma GmbH',a:2500},{d:T(200),n:'Alter Einkauf',a:-5}];
  await a.click('#bkl .li');await wait(2800);ok('Adresse aufgeräumt',await a.evaluate(()=>location.search===''));
  ok('verbunden und abgerufen',/Musterstadt[\s\S]*1234[\s\S]*heute um/.test(await txt(a,'#bank')));await pic(a,'b4');
  ok('Umsätze ergänzt, nichts doppelt',months().length===6);ok('PayPal-Name',months().some(x=>x.n==='Blumenladen (PayPal)'));ok('erster Abruf ohne Startdatum',f.calls.find(c=>c.go==='fetch').from==='');
  await tab(a,'start');ok('Übersicht zeigt Stand',/Bank aktualisiert heute/.test(await txt(a)));ok('Kontostand der Bank',await a.evaluate(()=>document.querySelector('#app').innerText.length>0)&&db.rows.find(x=>x.k==='set').data.bals.k1234.b===900);await pic(a,'b5');
  const n=fetches();await a.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await wait(700);ok('nicht öfter als alle 30 Minuten',fetches()===n);
  await a.click('[data-a=bknow]');await wait(200);ok('Aktualisieren bremst',/Gerade erst/.test(await txt(a,'#msg'))&&fetches()===n);
  // zweites Gerät: Abruf von dort nach 31 Minuten
  const c=await dev(b,{colorScheme:'dark',viewport:{width:320,height:700}});await login(c);await wait(500);ok('zweites Gerät ohne neuen Abruf',fetches()===n&&/Musterstadt/.test(await txt(c,'#bank')));await pic(c,'b6');
  for(const x of['start','konto']){await tab(c,x);ok('320 px '+x,!await c.evaluate(()=>document.documentElement.scrollWidth>innerWidth))}
  f.tx.push({d:T(0),n:'Tankstelle',a:-40});f.bal=860;const d=await dev(b,{clock:new Date(Date.now()+31*6e4)});await login(d);await wait(1900);
  ok('nach 30 Minuten von selbst',fetches()===n+1&&months().length===7);ok('nur die letzten Tage abgefragt',f.calls.filter(c=>c.go==='fetch').at(-1).from===T(10));
  // Datei nach der Bank
  await tab(d,'konto');await d.setInputFiles('#csv',{name:'u.csv',mimeType:'text/csv',buffer:Buffer.from(L.concat(`DE001234;${de(T(0))};ARAL AG;Tanken;-40,00;860,00`).join('\n'))});await wait(1700);ok('Datei nach der Bank: nichts doppelt',months().length===7);
  // Grenze der Bank, abgelaufen, erneuern
  f.err='limit';const g=await dev(b,{clock:new Date(Date.now()+80*6e4)});await login(g);await wait(600);ok('Grenze der Bank erklärt',/erlaubt gerade keine/.test(await txt(g,'#bank')));f.err='';
  f.err='expired';const h=await dev(b,{clock:new Date(Date.now()+80*6e4)});await login(h);await wait(600);await tab(h,'start');ok('abgelaufen: Hinweis auf der Übersicht',/Freigabe deiner Bank ist abgelaufen/.test(await txt(h)));f.err='';await pic(h,'b7');
  await h.click('[data-a=bkpick]');await wait(300);ok('alte Bank vorausgewählt',await h.locator('#bkl .li').count()===1);await h.click('#bkl .li');await wait(2500);ok('erneuert',f.sid==='s2'&&!/abgelaufen/.test(await txt(h,'#bank'))&&months().length===7);
  // iPhone: Rückkehr in einem Fenster ohne Anmeldung
  const i=await dev(b);await i.goto('http://fixum.test/?state=abc&code=1');await wait(700);ok('Rückkehr ohne Anmeldung',/ist verbunden[\s\S]*Startbildschirm/.test(await txt(i,'#dlg'))&&f.sid==='s3');await pic(i,'b8d');
  await i.goto('http://fixum.test/?state=alt&code=1');await wait(700);ok('alte Rückmeldung abgelehnt',/abgelaufen/.test(await txt(i,'#dlg')));
  await i.goto('http://fixum.test/?state=abc&error=access_denied');await wait(700);ok('Abbruch bei der Bank',/abgebrochen/.test(await txt(i,'#msg'))&&f.sid==='s3');
  // trennen, löschen
  await tab(h,'konto');await h.click('[data-a=bkoffask]');await h.click('[data-a=bkoff]:not([data-v])');await wait(1700);ok('getrennt, Umsätze bleiben',!f.sid&&f.key&&months().length===7&&/Bank auswählen/.test(await txt(h,'#bank')));
  await tab(h,'konto');await h.click('[data-a=delask]');ok('Löschen nennt die Bank',/Verbindung zur Bank/.test(await txt(h,'#dlg')));await h.click('[data-a=del]');await wait(1700);ok('alles gelöscht, Schlüssel weg',!f.key&&!months().length);
  delete db.bank;const z=await dev(b);await login(z,'l@x.de','passwort2');ok('Server fehlt: Hinweis statt Fehler',/noch nicht eingerichtet/.test(await txt(z,'#bank')));
  console.log(bad?bad+' Fehler':'Alles in Ordnung');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
