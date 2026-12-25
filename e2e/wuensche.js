// Wünsche, Kaufplan, Preissuche, Monatsübersicht. Start: node e2e/wuensche.js
const {chromium,dev:dev0,db}=require('./lib');let bad=0;const dev=(b,o={})=>dev0(b,{...o,bad:()=>bad++});
const ok=(n,x,i)=>{if(!x)bad++;console.log(x?'ok    ':'FEHLER',n,x?'':i??'')},wait=ms=>new Promise(r=>setTimeout(r,ms)),tab=(p,t)=>p.click(`nav [data-v=${t}]`),txt=p=>p.innerText('#app');
const T=new Date('2026-06-10T10:00:00'),PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const enc=o=>'FIXUM-P1.'+Buffer.from(JSON.stringify(o)).toString('base64url');
// 5 volle Monate: Gehalt 2000 am 15., Miete 1000 am 1., Lebensmittel 304 im Monat (= 10 am Tag). Letzte Buchung 10.6., Kontostand 500
function file(){const L=['IBAN Auftragskonto;Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag;Saldo nach Buchung'];const a=(d,m,n,v)=>L.push(`DE1234;${String(d).padStart(2,'0')}.${String(m).padStart(2,'0')}.2026;${n};x;${v};500,00`);
  a(10,6,'REWE','-50,00');a(1,6,'Vermietung Meyer','-1000,00');for(let m=5;m>=1;m--){a(20,m,'REWE','-204,00');a(15,m,'Firma AG','2000,00');a(9,m,'dm Drogerie','-100,00');a(1,m,'Vermietung Meyer','-1000,00')}return{name:'u.csv',mimeType:'text/csv',buffer:Buffer.from(L.join('\n'))}}
const add=async(p,t)=>{await tab(p,'wish');await p.fill('#wn',t);await p.press('#wn','Enter');await wait(250)};
(async()=>{const b=await chromium.launch(),SH=process.env.SHOT;
 const A=async()=>{const p=await dev(b,{clock:T});await p.addInitScript(()=>{let t='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>{t=x},readText:async()=>t}})});await p.reload();const reqs=[];p.on('request',r=>reqs.push(r.url()));
  await add(p,'Nike Socken');ok('ohne Umsätze: Eintrag da',/Nike Socken/.test(await txt(p))&&/Preis fehlt/.test(await txt(p)));
  const h=await p.getAttribute('[data-a=such]','href');ok('Suche enthält nur den Namen',JSON.parse(Buffer.from(h.split('#s-')[1],'hex')).length===1&&/Nike Socken/.test(Buffer.from(h.split('#s-')[1],'hex')));
  const id=JSON.parse(Buffer.from(h.split('#s-')[1],'hex'))[0][0];
  await p.evaluate(t=>navigator.clipboard.writeText(t),enc({r:[{id,n:'Nike Socken',up:20,tip:'Warten <b>lohnt</b> nicht.',o:[{n:'Nike Everyday 3er',p:15.99,s:'Shop A',u:'https://a.example/x'},{n:'Nike <img src=x onerror=alert(1)>',p:13.5,s:'Shop B',u:'javascript:alert(1)'},{n:'kaputt',p:'abc'}]}]}));
  await p.click('[data-a=paste]');await wait(200);ok('Preis übernommen, Angebot gegen üblichen Preis',/15,99/.test(await txt(p))&&/20 % günstiger/.test(await txt(p)));
  await p.click('.w1');const d=await p.innerText('#dlg');ok('Angebote und Tipp',/Shop B/.test(d)&&/<b>lohnt/.test(d)&&await p.$$eval('#dlg img',x=>x.length)===0&&!(await p.innerHTML('#dlg')).includes('javascript:'));if(SH)await p.screenshot({path:SH+'w1.png'});
  await p.click('[data-a=offer][data-v="1"]');ok('anderes Angebot gewählt',/13,50/.test(await p.innerText('#dlg .big')));await p.click('#dlg [data-a=close]');
  await tab(p,'konto');await p.setInputFiles('#csv',file());await wait(300);await tab(p,'wish');
  // 500 Kontostand - 100 Puffer - 5 Tage Alltag zu 10 = 350 bis 15.6.; danach je Monat +2000 -1000 -10*Tage (30, 31, …)
  ok('übrig bis zum Gehalt = 350',/350,00/.test(await p.innerText('.num')),await p.innerText('.num'));
  await add(p,'Jacke 300 €');await add(p,'Laptop 900 Euro');await add(p,'Auto 20000 €');let t=await p.$$eval('.w1',x=>x.map(y=>y.innerText.replace(/\s+/g,' ')));
  ok('Socken und Jacke jetzt',/jetzt/.test(t[0])&&/jetzt/.test(t[1]),t);
  // nach 13,50 und 300: 36,50 übrig; ab 15.6. +700 = 736,50; ab 15.7. +690 = 1426,50 -> Laptop ab 15. Juli
  ok('Laptop ab 15. Juli',/15\. Juli/.test(t[2]),t[2]);ok('Auto passt nicht',/nicht ins Budget/.test(t[3]),t[3]);if(SH)await p.screenshot({path:SH+'w2.png',fullPage:true});
  await p.click('.w1:nth-child(3)');ok('Fehlbetrag stimmt (163,50)',/163,50/.test(await p.innerText('#dlg')),await p.innerText('#dlg'));await p.click('#dlg [data-a=close]');
  await p.click('.w1:nth-child(2)');await p.click('[data-a=bought]');await wait(100);ok('Gekauftes zählt weiter als ausgegeben',/50,00/.test(await p.innerText('.num')),await p.innerText('.num'));
  await p.click('[data-a=undo]');await p.click('.w1:nth-child(4)');await p.click('[data-a=wdel]');ok('gelöscht',!/Auto/.test(await txt(p)));await p.click('[data-a=undo]');ok('Rückgängig',/Auto/.test(await txt(p)));
  await p.click('.w1:nth-child(1)');await p.selectOption('#wr','0');await p.fill('#wp','0');await p.click('#we .btn');ok('Preis 0 abgelehnt',/über 0/.test(await p.innerText('#wm')));await p.fill('#wp','14,50');await p.click('#we .btn');ok('kann warten: ans Ende',/Nike/.test(await p.innerText('.w1:nth-child(4)')));
  await p.click('[data-a=res]');await p.fill('#rp','0');await p.click('#rf .btn');ok('Puffer 0: 450 übrig',/450,00/.test(await p.innerText('.num')));
  await p.reload();await p.waitForSelector('nav button');await wait(200);await tab(p,'start');ok('Übersicht nennt Wünsche',/jetzt ins Budget/.test(await txt(p))&&/4 Wünsche/.test(await txt(p)));
  await tab(p,'tx');await p.click('[data-a=mon][data-v="-1"]');t=await txt(p);ok('Mai: Ausgaben je Kategorie',/1\.304,00/.test(t)&&/Wohnen[\s\S]*77 %/.test(t)&&/Lebensmittel[\s\S]*16 %/.test(t)&&/Drogerie[\s\S]*8 %/.test(t)&&/696,00/.test(t),t);if(SH)await p.screenshot({path:SH+'w3.png',fullPage:true});
  await p.click('[data-a=cat][data-v=Lebensmittel]');t=await txt(p);ok('Kategorie einzeln',/204,00/.test(t)&&!/Vermietung/.test(t),t);await p.click('[data-a=mset][data-v="0"]');ok('Monat über Säule',/50,00/.test(await p.innerText('.num')));if(SH)await p.screenshot({path:SH+'w4.png',fullPage:true});
  await p.click('[data-a=cat]:not([data-v=x])');ok('zurück',/Wohnen/.test(await txt(p)));
  ok('keine fremden Anfragen',reqs.every(u=>/^(http:\/\/(fixum|mock)\.test|data:|blob:)/.test(u)),reqs.filter(u=>!/test/.test(u)));
  for(const w of[320,390,900])for(const x of['start','fix','tx','wish','konto']){await p.setViewportSize({width:w,height:800});await tab(p,x);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('nav button')].some(b=>b.scrollWidth>b.clientWidth+1)))ok('Breite '+w+x,false);if(w===320&&SH&&x==='wish')await p.screenshot({path:SH+'w5.png'})}};
 const B=async()=>{let mode='nofn',price=15.99,calls=0;db.fn=async r=>{const q=JSON.parse(r.request().postData()),h={'access-control-allow-origin':'*'};if(mode==='nofn')return r.fulfill({status:404,headers:h,body:'{}'});if(!q.img)calls++;if(q.img)return r.fulfill({headers:h,contentType:'image/png',body:PNG});r.fulfill({headers:h,contentType:'application/json',body:JSON.stringify(mode==='blocked'?{error:'blocked'}:{name:'Nike Everyday',price,currency:'EUR',host:'nike.com',url:q.url,images:['https://i.example/a.png']})})};
  const p=await dev(b),c=await dev(b,{colorScheme:'dark'});for(const x of[p,c]){await tab(x,'konto');await x.fill('#em','m@x.de');await x.fill('#pw','passwort1');await x.press('#pw','Enter');await wait(400)}
  await add(p,'Schau mal https://www.nike.com/de/t/everyday-cushioned-socken-x12?a=1');await wait(300);ok('Funktion fehlt: Hinweis',/noch nicht eingerichtet/.test(await p.innerText('#msg')),await p.innerText('#msg'));
  mode='ok';await add(p,'https://www.nike.com/de/t/everyday-cushioned-socken-x12');await wait(600);ok('Link: Name, Preis, Bild',/Nike Everyday/.test(await txt(p))&&/15,99/.test(await txt(p))&&await p.$$eval('.w1 img',x=>x.length&&x[0].naturalWidth>0),await txt(p));
  // Preis fällt über Nacht: Verlauf in der Cloud um 3 Tage zurückdatieren, App neu öffnen
  const back=()=>{const v=new Date(Date.now()-3*864e5).toISOString().slice(0,10);for(const r of db.rows)if(/^w\//.test(r.k)&&r.data?.h){const w=r.data=JSON.parse(JSON.stringify(r.data));w.h=[[v,w.h.at(-1)[1]]];w.chk=w.ac=v;r.updated_at=new Date(Date.now()+5).toISOString()}};
  const re=async x=>{await x.reload();await x.waitForSelector('nav button');await wait(900)};
  await wait(3500);price=12.79;await back(p);await re(p);let t=await txt(p);ok('Angebot auf der Übersicht',/Im Angebot/.test(t)&&(t.match(/20 % günstiger, vorher 15,99/g)||[]).length===2&&/12,79/.test(t),t);if(SH)await p.screenshot({path:SH+'d1.png'});
  let n=calls;await re(p);ok('nur einmal am Tag geprüft',calls===n,[calls,n]);
  await p.click('.li.c[data-a=wish]');t=await p.innerText('#dlg');ok('Preisverlauf, idealo',/Preisverlauf[\s\S]*12,79[\s\S]*15,99/.test(t)&&/idealo\.de/.test(await p.innerHTML('#dlg')),t);if(SH)await p.screenshot({path:SH+'d2.png'});await p.click('#dlg [data-a=close]');
  await wait(1400);price=.99;await back(p);await re(p);t=await txt(p);ok('unglaubwürdiger Preis verworfen',!/0,99/.test(t.replace(/\d0,99/g,''))&&!/Im Angebot/.test(t),t);price=18;await wait(1400);await back(p);await re(p);ok('teurer ist kein Angebot',!/Im Angebot/.test(await txt(p)));await tab(p,'wish');ok('neuer Preis da',/18,00/.test(await txt(p)));
  mode='blocked';await add(p,'https://shop.example/rote-winter-jacke');await wait(400);ok('gesperrter Shop',/erlaubt kein/.test(await p.innerText('#msg'))&&/rote winter jacke/.test(await txt(p)));
  await wait(1500);await tab(c,'konto');await c.click('[data-a=sync]');await wait(500);await tab(c,'wish');ok('auf zweitem Gerät',(await c.$$('.w1')).length===3);if(SH)await c.screenshot({path:SH+'w6.png'});
  await add(c,'Lampe 20 €');await add(p,'Tasse 8 €');await wait(1700);for(const x of[c,p,c]){await tab(x,'konto');await x.click('[data-a=sync]');await wait(400)}await tab(c,'wish');await tab(p,'wish');ok('gleichzeitig ergänzt: beide da',(await c.$$('.w1')).length===5&&(await p.$$('.w1')).length===5);
  await c.click('.w1');await c.click('[data-a=wdel]');await wait(1700);await tab(p,'konto');await p.click('[data-a=sync]');await wait(500);await tab(p,'wish');ok('Löschen kommt an',(await p.$$('.w1')).length===4);
  await tab(p,'konto');await p.click('[data-a=outask]');await p.click('[data-v=weg]');await wait(300);await tab(p,'wish');ok('Abmelden leert Wünsche',(await p.$$('.w1')).length===0);
  await tab(p,'start');await p.click('[data-a=demo]');await tab(p,'wish');ok('Beispiel',/Winterjacke/.test(await txt(p)));if(SH)await p.screenshot({path:SH+'w7.png',fullPage:true})};
 const C=async()=>{const f=process.env.SUCHE;if(!f)return;const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();p.on('pageerror',e=>{bad++;console.log(e.message)});
  await p.addInitScript(()=>{window.claude={use:async()=>Object.assign(async(q,o)=>{(window.Q??=[]).push([q,o]);if(/Fehler/.test(q))throw{code:'rate_limited'};return{text:'Hier: {"o":[{"n":"A <i>x</i>","p":15.99,"s":"S","u":"https://www.a.de/p/"},{"n":"B","p":9,"s":"T","u":"https://erfunden.de/x"}],"up":19.5,"tip":"ok"}',sources:[{url:'https://a.de/p?utm=1',title:''}]}},{limits:async()=>({webSearch:true})})}});
  await p.route('http://s.test/**',r=>r.fulfill({contentType:'text/html',path:f}));await p.goto('http://s.test/#s-'+Buffer.from(JSON.stringify([['w1','Nike Socken größe 42'],['w2','Fehler']])).toString('hex'));
  ok('Seite: Liste übernommen',await p.inputValue('#in')==='Nike Socken größe 42\nFehler');await p.click('#go');await wait(400);const t=await p.innerText('main');
  ok('Seite: Preis, erfundener Link gesperrt, Fehler gezeigt',/15,99/.test(t)&&/A <i>x/.test(t)&&/nicht bestätigt/.test(t)&&/zu viele/.test(t)&&(await p.$$('.of a')).length===1);ok('Seite: Internetsuche an',await p.evaluate(()=>window.Q[0][1].webSearch));
  await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.X=t}}})});await p.click('#copy');const o=JSON.parse(Buffer.from((await p.evaluate(()=>window.X)).slice(9),'base64url'));ok('Seite: Ergebnis mit Kennung',o.r[0].id==='w1'&&o.r[0].up===19.5&&o.r[0].o[0].p===15.99&&o.r.length===1);if(SH)await p.screenshot({path:SH+'s1.png',fullPage:true})};
 for(const f of await Promise.allSettled([A(),B(),C()]))if(f.reason){bad++;console.log(f.reason)}
 console.log(bad?bad+' Fehler':'Alles in Ordnung');await b.close();process.exit(bad?1:0)})();
